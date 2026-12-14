/*
# Sprint 3: Presensi Harian (Staf) dan Pengingat Masa Aktif (Anggota)

1. Penjelasan umum
- Implementasi Activity Diagram 4.8/4.18 dan Sequence Diagram 4.24/4.34:
  - Staf mencatat presensi anggota di resepsionis dengan seluruh pemeriksaan
    dilakukan di BACKEND (fungsi basis data), bukan hanya di frontend:
    anggota ditemukan -> status 'aktif' -> tanggal_berakhir belum terlewati ->
    belum presensi pada tanggal yang sama.
  - Pemeriksaan harian otomatis: keanggotaan aktif yang tanggal_berakhir-nya
    sudah terlewati otomatis menjadi 'kedaluwarsa', dan dibuat SATU notifikasi
    pengingat per periode membership bila sisa masa berlaku <= 7 hari
    (tidak berulang setiap hari untuk periode yang sama).

2. Tabel yang diubah
- `presensi`: kolom baru `pencatat_id` (uuid, merujuk pengguna staf yang
  mencatat presensi) + indeks unik (pengguna_id, tanggal) sehingga larangan
  presensi ganda dijaga langsung oleh basis data.

3. Fungsi baru (PL/pgSQL, SECURITY DEFINER)
- `catat_presensi(p_pengguna_id uuid, p_pencatat_id uuid) RETURNS uuid`:
  seluruh aturan wajib diperiksa di sini; menyimpan id anggota, id staf
  pencatat, tanggal (zona Asia/Jakarta), dan jam masuk. Kesalahan dilempar
  sebagai exception berbahasa Indonesia.
- `jalankan_pemeriksaan_harian() RETURNS integer`:
  - status 'aktif' dengan tanggal_berakhir < hari ini (Asia/Jakarta) menjadi
    'kedaluwarsa' + notifikasi kedaluwarsa.
  - anggota aktif dengan sisa masa <= 7 hari mendapat pengingat; dedup
    berdasarkan isi pesan (nama + tanggal berakhir) sehingga satu periode
    membership hanya satu pengingat.
  - mengembalikan jumlah pengingat baru dibuat.
- Tanggal presensi/pemeriksaan memakai zona Asia/Jakarta (WIB).

4. Penjadwal harian
- Ekstensi pg_cron diaktifkan; tugas "pengingat-harian-forgym" berjalan
  setiap pukul 07.00 WIB (00.00 UTC) memanggil jalankan_pemeriksaan_harian().
- Aplikasi juga memanggil fungsi yang sama saat dasbor dibuka sebagai
  pengaman tambahan (fungsi aman dijalankan berulang).

5. Keamanan
- RLS tabel tetap aktif; EXECUTE fungsi dicabut dari PUBLIC dan diberikan
  ke anon + authenticated sesuai pola aplikasi.
- Tidak ada penghapusan data; migrasi aman dijalankan ulang.
*/

-- 1. Kolom pencatat pada presensi
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'presensi' AND column_name = 'pencatat_id'
  ) THEN
    ALTER TABLE presensi ADD COLUMN pencatat_id uuid REFERENCES pengguna(id);
  END IF;
END $$;

-- 2. Larangan presensi ganda di tingkat basis data
CREATE UNIQUE INDEX IF NOT EXISTS presensi_unik_harian
ON presensi (pengguna_id, tanggal);

-- 3. Fungsi catat presensi (seluruh aturan diperiksa di backend)
CREATE OR REPLACE FUNCTION catat_presensi(
  p_pengguna_id uuid,
  p_pencatat_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_id uuid;
  v_tanggal date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
  v_waktu text := to_char(now() AT TIME ZONE 'Asia/Jakarta', 'HH24:MI');
BEGIN
  IF p_pengguna_id IS NULL OR p_pencatat_id IS NULL THEN
    RAISE EXCEPTION 'Data presensi tidak lengkap.';
  END IF;

  -- Pemeriksaan 1: anggota harus ditemukan (dan berperan anggota)
  IF NOT EXISTS (
    SELECT 1 FROM pengguna WHERE id = p_pengguna_id AND peran = 'anggota'
  ) THEN
    RAISE EXCEPTION 'Anggota tidak ditemukan.';
  END IF;

  -- Pemeriksaan 2: keanggotaan harus berstatus aktif
  IF NOT EXISTS (
    SELECT 1 FROM pengguna
    WHERE id = p_pengguna_id AND status_keanggotaan = 'aktif'
  ) THEN
    RAISE EXCEPTION 'Keanggotaan belum aktif. Presensi ditolak.';
  END IF;

  -- Pemeriksaan 3: tanggal berakhir belum kedaluwarsa
  IF NOT EXISTS (
    SELECT 1 FROM pengguna
    WHERE id = p_pengguna_id
      AND tanggal_berakhir IS NOT NULL
      AND tanggal_berakhir >= v_tanggal
  ) THEN
    RAISE EXCEPTION 'Masa keanggotaan sudah kedaluwarsa. Presensi ditolak.';
  END IF;

  -- Pemeriksaan 4: belum presensi pada tanggal yang sama
  IF EXISTS (
    SELECT 1 FROM presensi
    WHERE pengguna_id = p_pengguna_id AND tanggal = v_tanggal
  ) THEN
    RAISE EXCEPTION 'Anggota sudah melakukan presensi hari ini.';
  END IF;

  -- Semua pemeriksaan berhasil: simpan presensi
  INSERT INTO presensi (pengguna_id, pencatat_id, tanggal, waktu_masuk)
  VALUES (p_pengguna_id, p_pencatat_id, v_tanggal, v_waktu)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- 4. Fungsi pemeriksaan harian: kedaluwarsa otomatis + pengingat <= 7 hari
CREATE OR REPLACE FUNCTION jalankan_pemeriksaan_harian()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_hari date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
  v_baru integer := 0;
  v_baris record;
  v_pesan text;
BEGIN
  -- (a) Tanggal berakhir terlewati -> status menjadi kedaluwarsa
  UPDATE pengguna
  SET status_keanggotaan = 'kedaluwarsa'
  WHERE peran = 'anggota'
    AND status_keanggotaan = 'aktif'
    AND tanggal_berakhir IS NOT NULL
    AND tanggal_berakhir < v_hari;

  -- (b) Pengingat: sisa masa berlaku 7 hari atau kurang (masih aktif)
  FOR v_baris IN
    SELECT p.id, p.nama_lengkap, p.tanggal_berakhir
    FROM pengguna p
    WHERE p.peran = 'anggota'
      AND p.status_keanggotaan = 'aktif'
      AND p.tanggal_berakhir IS NOT NULL
      AND p.tanggal_berakhir >= v_hari
      AND p.tanggal_berakhir <= v_hari + 7
  LOOP
    v_pesan := 'Pengingat: keanggotaan "' || v_baris.nama_lengkap
      || '" akan berakhir pada ' || to_char(v_baris.tanggal_berakhir, 'DD Month YYYY')
      || '. Segera lakukan perpanjangan keanggotaan.';

    -- Dedup: satu periode membership hanya satu pengingat (pesan sama persis)
    IF NOT EXISTS (SELECT 1 FROM notifikasi WHERE pesan = v_pesan) THEN
      INSERT INTO notifikasi (judul, pesan, dibaca)
      VALUES ('Pengingat Masa Aktif', v_pesan, false);
      v_baru := v_baru + 1;
    END IF;
  END LOOP;

  RETURN v_baru;
END;
$$;

REVOKE EXECUTE ON FUNCTION catat_presensi(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION catat_presensi(uuid, uuid) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION jalankan_pemeriksaan_harian() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION jalankan_pemeriksaan_harian() TO anon, authenticated;

-- 5. Penjadwal harian (pg_cron) — aman dijalankan ulang
CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'pengingat-harian-forgym') THEN
    PERFORM cron.schedule(
      'pengingat-harian-forgym',
      '0 0 * * *',
      $job$ SELECT jalankan_pemeriksaan_harian(); $job$
    );
  END IF;
EXCEPTION WHEN OTHERS THEN
  -- Bila penjadwal tidak tersedia, aplikasi tetap memanggil fungsi harian
  -- lewat dasbor; jangan gagalkan migrasi.
  NULL;
END $$;
