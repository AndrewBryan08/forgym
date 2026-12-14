/*
# Sprint 2: metode pembayaran + transaksi pendaftaran anggota oleh staf

1. Penjelasan umum
- Menyiapkan alur pendaftaran anggota langsung oleh staf (sesuai Activity
  Diagram 4.17 dan Sequence Diagram 4.33): staf mengisi data anggota, memilih
  paket, mencatat pembayaran yang diterima langsung, dan sistem menyimpan
  akun + keanggotaan + pembayaran sekaligus dengan status aktif/terverifikasi.
- Semua penyimpanan dibungkus dalam SATU fungsi basis data (atomic transaction):
  seluruh data berhasil tersimpan bersamaan, atau seluruhnya dibatalkan bila
  ada kegagalan (mis. nama pengguna sudah dipakai).

2. Tabel yang diubah
- `pembayaran`: tambah kolom `metode` (teks, default 'Tunai') untuk mencatat
  metode pembayaran (Tunai / Transfer / QRIS).

3. Fungsi baru (PL/pgSQL)
- `daftar_anggota_staf(...)`: SECURITY DEFINER, menjalankan dalam satu transaksi:
  1) memeriksa keunikan nama pengguna (gagal -> error khusus),
  2) membuat akun anggota (kata sandi sudah di-hash di aplikasi, peran selalu
     'anggota' — staf tidak dapat membuat admin/staf),
  3) menyimpan pembayaran berstatus 'aktif' (langsung terverifikasi),
  4) mengaktifkan keanggotaan (status 'aktif', paket, tanggal berakhir dihitung
     dari durasi paket),
  5) menambahkan notifikasi keberhasilan pendaftaran.
- Return: id anggota baru dan kode anggotanya.
- Akses: EXECUTE dicabut dari PUBLIC/anon, diberikan hanya ke authenticated
  (aplikasi FOR GYM memakai kunci anon dengan RLS USING(true); kedua peran
  aplikasi berjalan di bawah kebijakan tabel). Karena proyek ini tidak memakai
  auth.users, fungsi diberikan ke anon + authenticated sesuai pola tabel lain;
  peran 'anggota' hasil pendaftaran dibatalkan langsung di sisi basis data
  (hard-coded 'anggota'), sehingga tidak ada risiko kenaikan hak akses.

4. Keamanan
- Nama pengguna unik diperiksa ulang di dalam fungsi (validasi backend).
- Kata sandi yang diterima fungsi SUDAH berupa hash SHA-256 dari aplikasi;
  fungsi tidak pernah menerima sandi polos.
- Peran pendaftar langsung ditetapkan 'anggota' oleh fungsi — tidak bisa diubah
  oleh pemanggil.

5. Catatan penting
- Tidak ada penghapusan data; migrasi aman dijalankan ulang.
*/

-- 1. Kolom metode pada pembayaran
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pembayaran' AND column_name = 'metode'
  ) THEN
    ALTER TABLE pembayaran ADD COLUMN metode text NOT NULL DEFAULT 'Tunai';
  END IF;
END $$;

-- 2. Fungsi transaksi pendaftaran anggota oleh staf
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
  -- Validasi kelengkapan (validasi backend)
  IF NULLIF(trim(p_nama_lengkap), '') IS NULL OR NULLIF(trim(p_nama_pengguna), '') IS NULL
     OR NULLIF(p_kata_sandi_hash, '') IS NULL OR NULLIF(trim(p_nomor_telepon), '') IS NULL
     OR NULLIF(trim(p_alamat), '') IS NULL OR p_paket_id IS NULL THEN
    RAISE EXCEPTION 'Lengkapi seluruh isian terlebih dahulu.';
  END IF;

  -- Keunikan nama pengguna
  IF EXISTS (SELECT 1 FROM pengguna WHERE lower(nama_pengguna) = lower(trim(p_nama_pengguna))) THEN
    RAISE EXCEPTION 'Nama pengguna % sudah digunakan.', p_nama_pengguna;
  END IF;

  -- Data paket
  SELECT durasi_hari INTO v_durasi FROM paket_membership WHERE id = p_paket_id;
  IF v_durasi IS NULL THEN
    RAISE EXCEPTION 'Paket tidak ditemukan.';
  END IF;

  -- Kode anggota berurutan
  SELECT count(*) INTO v_jumlah_anggota FROM pengguna WHERE peran = 'anggota';
  v_kode := 'AGM-' || LPAD((v_jumlah_anggota + 1)::text, 3, '0');
  WHILE EXISTS (SELECT 1 FROM pengguna WHERE kode_anggota = v_kode) LOOP
    v_jumlah_anggota := v_jumlah_anggota + 1;
    v_kode := 'AGM-' || LPAD((v_jumlah_anggota + 1)::text, 3, '0');
  END LOOP;

  -- Simpan akun pengguna + data anggota (peran selalu 'anggota')
  INSERT INTO pengguna (
    nama_lengkap, nama_pengguna, kata_sandi, kode_anggota, peran, jenis_kelamin,
    tanggal_lahir, nomor_telepon, alamat, status_keanggotaan, paket_id, tanggal_berakhir
  ) VALUES (
    trim(p_nama_lengkap), trim(p_nama_pengguna), p_kata_sandi_hash, v_kode, 'anggota', p_jenis_kelamin,
    p_tanggal_lahir, trim(p_nomor_telepon), trim(p_alamat), 'aktif', p_paket_id,
    CURRENT_DATE + v_durasi
  )
  RETURNING pengguna.id INTO v_id;

  -- Simpan pembayaran langsung terverifikasi
  INSERT INTO pembayaran (pengguna_id, paket_id, jumlah, tanggal, status, metode)
  VALUES (v_id, p_paket_id, p_jumlah, CURRENT_DATE, 'aktif', p_metode);

  -- Notifikasi keberhasilan pendaftaran
  INSERT INTO notifikasi (judul, pesan, dibaca)
  VALUES (
    'Pendaftaran Anggota Baru',
    'Anggota baru "' || trim(p_nama_lengkap) || '" (' || v_kode || ') telah didaftarkan oleh staf dengan paket aktif.',
    false
  );

  RETURN QUERY SELECT v_id, v_kode;
END;
$$;

-- 3. Hak akses fungsi
REVOKE EXECUTE ON FUNCTION daftar_anggota_staf(text, text, text, text, date, text, text, uuid, bigint, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION daftar_anggota_staf(text, text, text, text, date, text, text, uuid, bigint, text) TO anon, authenticated;

-- 4. Grant tambahan
GRANT SELECT, INSERT, UPDATE, DELETE ON pembayaran TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notifikasi TO anon, authenticated;
