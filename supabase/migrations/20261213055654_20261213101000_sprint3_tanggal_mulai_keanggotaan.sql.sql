/*
# Sprint 3: kolom tanggal mulai keanggotaan + pembaruan fungsi terkait

1. Penjelasan umum
- Tampilan anggota (Pengingat Masa Aktif) menampilkan TANGGAL MULAI masa
  keanggotaan. Tanggal ini kini disimpan langsung pada tabel pengguna agar
  selalu konsisten dengan tanggal berakhir dan tanggal sebenarnya.

2. Tabel yang diubah
- `pengguna`: kolom baru `tanggal_mulai` (date, nullable) — tanggal mulai masa
  keanggotaan berjalan. Diisi mundur (backfill) untuk anggota aktif lama
  dari tanggal_berakhir dikurangi durasi paket + 1 hari.

3. Fungsi yang diperbarui (perilaku lama tetap, tambahan tanggal_mulai)
- `daftar_anggota_staf(...)`: saat mengaktifkan keanggotaan, tanggal_mulai =
  CURRENT_DATE.
- `verifikasi_pembayaran(...)`: saat disetujui, tanggal_mulai = tanggal mulai
  periode baru (satu hari setelah masa lama bila masih aktif, atau hari ini).

4. Keamanan
- Tidak ada perubahan hak akses; RLS tetap aktif. Migrasi aman dijalankan ulang.
*/

-- 1. Kolom tanggal_mulai
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pengguna' AND column_name = 'tanggal_mulai'
  ) THEN
    ALTER TABLE pengguna ADD COLUMN tanggal_mulai date;
  END IF;
END $$;

-- 2. Backfill anggota aktif lama dari durasi paket
UPDATE pengguna pu
SET tanggal_mulai = pu.tanggal_berakhir - pm.durasi_hari + 1
FROM paket_membership pm
WHERE pu.paket_id = pm.id
  AND pu.status_keanggotaan = 'aktif'
  AND pu.tanggal_berakhir IS NOT NULL
  AND pu.tanggal_mulai IS NULL;

-- 3. daftar_anggota_staf: catat tanggal mulai
CREATE OR REPLACE FUNCTION daftar_anggota_staf(
  p_nama_lengkap text,
  p_nama_pengguna text,
  p_kata_sandi_hash text,
  p_jenis_kelamin text,
  p_tanggal_lahir date,
  p_nomor_telepon text,
  p_alamat text,
  p_paket_id uuid,
  p_jumlah bigint,
  p_metode text
)
RETURNS TABLE (id uuid, kode_anggota text)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_id uuid;
  v_kode text;
  v_durasi integer;
  v_jumlah_anggota integer;
BEGIN
  IF NULLIF(trim(p_nama_lengkap), '') IS NULL OR NULLIF(trim(p_nama_pengguna), '') IS NULL
     OR NULLIF(p_kata_sandi_hash, '') IS NULL OR NULLIF(trim(p_nomor_telepon), '') IS NULL
     OR NULLIF(trim(p_alamat), '') IS NULL OR p_paket_id IS NULL THEN
    RAISE EXCEPTION 'Lengkapi seluruh isian terlebih dahulu.';
  END IF;

  IF EXISTS (SELECT 1 FROM pengguna WHERE lower(nama_pengguna) = lower(trim(p_nama_pengguna))) THEN
    RAISE EXCEPTION 'Nama pengguna % sudah digunakan.', p_nama_pengguna;
  END IF;

  SELECT durasi_hari INTO v_durasi FROM paket_membership WHERE id = p_paket_id;
  IF v_durasi IS NULL THEN
    RAISE EXCEPTION 'Paket tidak ditemukan.';
  END IF;

  SELECT count(*) INTO v_jumlah_anggota FROM pengguna WHERE peran = 'anggota';
  v_kode := 'AGM-' || LPAD((v_jumlah_anggota + 1)::text, 3, '0');
  WHILE EXISTS (SELECT 1 FROM pengguna WHERE kode_anggota = v_kode) LOOP
    v_jumlah_anggota := v_jumlah_anggota + 1;
    v_kode := 'AGM-' || LPAD((v_jumlah_anggota + 1)::text, 3, '0');
  END LOOP;

  INSERT INTO pengguna (
    nama_lengkap, nama_pengguna, kata_sandi, kode_anggota, peran, jenis_kelamin,
    tanggal_lahir, nomor_telepon, alamat, status_keanggotaan, paket_id,
    tanggal_mulai, tanggal_berakhir
  ) VALUES (
    trim(p_nama_lengkap), trim(p_nama_pengguna), p_kata_sandi_hash, v_kode, 'anggota', p_jenis_kelamin,
    p_tanggal_lahir, trim(p_nomor_telepon), trim(p_alamat), 'aktif', p_paket_id,
    CURRENT_DATE, CURRENT_DATE + v_durasi
  )
  RETURNING pengguna.id INTO v_id;

  INSERT INTO pembayaran (pengguna_id, paket_id, jumlah, tanggal, status, metode)
  VALUES (v_id, p_paket_id, p_jumlah, CURRENT_DATE, 'aktif', p_metode);

  INSERT INTO notifikasi (judul, pesan, dibaca)
  VALUES (
    'Pendaftaran Anggota Baru',
    'Anggota baru "' || trim(p_nama_lengkap) || '" (' || v_kode || ') telah didaftarkan oleh staf dengan paket aktif.',
    false
  );

  RETURN QUERY SELECT v_id, v_kode;
END;
$$;

-- 4. verifikasi_pembayaran: catat tanggal mulai periode baru
CREATE OR REPLACE FUNCTION verifikasi_pembayaran(
  p_pembayaran_id uuid,
  p_setujui boolean,
  p_alasan text,
  p_verifikator_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_pengguna_id uuid;
  v_paket_id uuid;
  v_status text;
  v_durasi integer;
  v_mulai date;
  v_nama text;
BEGIN
  SELECT pengguna_id, paket_id, status INTO v_pengguna_id, v_paket_id, v_status
  FROM pembayaran WHERE id = p_pembayaran_id;

  IF v_pengguna_id IS NULL THEN
    RAISE EXCEPTION 'Pembayaran tidak ditemukan.';
  END IF;
  IF v_status <> 'menunggu' THEN
    RAISE EXCEPTION 'Pembayaran ini sudah diproses sebelumnya.';
  END IF;

  IF p_setujui THEN
    SELECT durasi_hari INTO v_durasi FROM paket_membership WHERE id = v_paket_id;
    IF v_durasi IS NULL THEN
      RAISE EXCEPTION 'Paket tidak ditemukan.';
    END IF;

    IF EXISTS (
      SELECT 1 FROM pengguna
      WHERE id = v_pengguna_id
        AND status_keanggotaan = 'aktif'
        AND tanggal_berakhir IS NOT NULL
        AND tanggal_berakhir >= CURRENT_DATE
    ) THEN
      SELECT (tanggal_berakhir + 1) INTO v_mulai FROM pengguna WHERE id = v_pengguna_id;
    ELSE
      v_mulai := CURRENT_DATE;
    END IF;

    UPDATE pembayaran
    SET status = 'aktif',
        alasan_penolakan = NULL,
        diverifikasi_oleh = p_verifikator_id,
        diverifikasi_pada = now()
    WHERE id = p_pembayaran_id;

    UPDATE pengguna
    SET status_keanggotaan = 'aktif',
        paket_id = v_paket_id,
        tanggal_mulai = v_mulai,
        tanggal_berakhir = v_mulai + v_durasi - 1
    WHERE id = v_pengguna_id;

    SELECT nama_lengkap INTO v_nama FROM pengguna WHERE id = v_pengguna_id;
    INSERT INTO notifikasi (judul, pesan, dibaca)
    VALUES ('Pembayaran Terverifikasi',
            'Pembayaran anggota "' || v_nama || '" telah diverifikasi dan keanggotaannya aktif hingga ' || to_char(v_mulai + v_durasi - 1, 'DD Month YYYY') || '.', false);
  ELSE
    IF NULLIF(trim(coalesce(p_alasan, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Alasan penolakan wajib diisi.';
    END IF;

    UPDATE pembayaran
    SET status = 'ditolak',
        alasan_penolakan = trim(p_alasan),
        diverifikasi_oleh = p_verifikator_id,
        diverifikasi_pada = now()
    WHERE id = p_pembayaran_id;

    SELECT nama_lengkap INTO v_nama FROM pengguna WHERE id = v_pengguna_id;
    INSERT INTO notifikasi (judul, pesan, dibaca)
    VALUES ('Pembayaran Ditolak',
            'Pembayaran anggota "' || v_nama || '" ditolak. Alasan: ' || trim(p_alasan), false);
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION daftar_anggota_staf(text, text, text, text, date, text, text, uuid, bigint, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION daftar_anggota_staf(text, text, text, text, date, text, text, uuid, bigint, text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION verifikasi_pembayaran(uuid, boolean, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION verifikasi_pembayaran(uuid, boolean, text, uuid) TO anon, authenticated;
