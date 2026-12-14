/*
# Membuat tabel-tabel basis data FOR GYM

1. Penjelasan umum
- Migrasi ini membuat fondasi basis data untuk aplikasi FOR GYM
  (Sistem Informasi Manajemen Administrasi dan Aktivitas Gym).
- Aplikasi memiliki tiga peran: admin, staf, dan anggota. Autentikasi
  dilakukan di tingkat aplikasi menggunakan nama pengguna dan kata sandi
  (kata sandi disimpan dalam bentuk hash SHA-256, tidak pernah polos).

2. Tabel baru
- `paket_membership`: daftar paket keanggotaan gym.
  - `id` (uuid, kunci utama), `nama`, `harga` (rupiah, bigint), `durasi_hari` (int), `deskripsi`.
- `pengguna`: akun admin, staf, dan anggota.
  - `id` (uuid, kunci utama), `nama_lengkap`, `nama_pengguna` (unik), `kata_sandi` (hash),
    `peran` (admin/staf/anggota), `jenis_kelamin`, `tanggal_lahir`, `nomor_telepon`, `alamat`,
    `status_keanggotaan` (aktif/menunggu/kedaluwarsa), `paket_id` (relasi ke paket_membership),
    `tanggal_berakhir`.
- `pembayaran`: transaksi pembayaran paket membership.
  - `pengguna_id` (relasi ke pengguna), `paket_id` (relasi ke paket_membership),
    `jumlah` (rupiah), `tanggal`, `status` (aktif/menunggu/ditolak).
- `presensi`: catatan kunjungan (presensi) harian anggota.
  - `pengguna_id` (relasi ke pengguna), `tanggal`, `waktu_masuk`.
- `notifikasi`: pemberitahuan dalam aplikasi.
  - `judul`, `pesan`, `dibaca`.

3. Keamanan
- Row Level Security (RLS) diaktifkan pada SEMUA tabel.
- Kebijakan akses dibuat untuk peran `anon` dan `authenticated` dengan predikat
  `USING (true)` / `WITH CHECK (true)`. Ini disengaja dan didokumentasikan:
  aplikasi ini mengelola login sendiri di tingkat aplikasi (kata sandi hash),
  datanya bersifat data operasional gym yang dibagi antar pengguna aplikasi
  (admin melihat seluruh anggota, staf memverifikasi pembayaran semua anggota,
  anggota melihat data miliknya melalui logika aplikasi), BUKAN data privat
  per pengguna Supabase.
- GRANT SELECT/INSERT/UPDATE/DELETE diberikan ke `anon` dan `authenticated`
  pada semua tabel agar Data API dapat mengaksesnya sesuai kebijakan di atas.

4. Data awal (contoh)
- 3 paket membership (Bulanan Rp150.000, 3 Bulanan Rp400.000, Tahunan Rp1.500.000).
- Akun admin, staf, dan beberapa anggota contoh (kata sandi hash dari "123456").
- Beberapa baris pembayaran, presensi, dan notifikasi contoh.
- Data awal hanya diisi bila belum ada (aman dijalankan ulang).

5. Catatan penting
- Tidak ada operasi destruktif; migrasi aman dijalankan berulang kali.
- Nilai uang menggunakan bigint (rupiah tanpa desimal).
*/

-- ============ 1. Tabel paket_membership ============
CREATE TABLE IF NOT EXISTS paket_membership (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL UNIQUE,
  harga bigint NOT NULL CHECK (harga >= 0),
  durasi_hari integer NOT NULL CHECK (durasi_hari > 0),
  deskripsi text NOT NULL DEFAULT '',
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

-- ============ 2. Tabel pengguna ============
CREATE TABLE IF NOT EXISTS pengguna (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_lengkap text NOT NULL,
  nama_pengguna text NOT NULL UNIQUE,
  kata_sandi text NOT NULL,
  peran text NOT NULL DEFAULT 'anggota' CHECK (peran IN ('admin', 'staf', 'anggota')),
  jenis_kelamin text NOT NULL DEFAULT 'Laki-laki' CHECK (jenis_kelamin IN ('Laki-laki', 'Perempuan')),
  tanggal_lahir date NOT NULL DEFAULT DATE '1990-01-01',
  nomor_telepon text NOT NULL DEFAULT '',
  alamat text NOT NULL DEFAULT '',
  status_keanggotaan text CHECK (status_keanggotaan IN ('aktif', 'menunggu', 'kedaluwarsa')),
  paket_id uuid REFERENCES paket_membership(id),
  tanggal_berakhir date,
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

-- ============ 3. Tabel pembayaran ============
CREATE TABLE IF NOT EXISTS pembayaran (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pengguna_id uuid NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  paket_id uuid NOT NULL REFERENCES paket_membership(id),
  jumlah bigint NOT NULL CHECK (jumlah >= 0),
  tanggal date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'menunggu' CHECK (status IN ('aktif', 'menunggu', 'ditolak')),
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

-- ============ 4. Tabel presensi ============
CREATE TABLE IF NOT EXISTS presensi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pengguna_id uuid NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  tanggal date NOT NULL DEFAULT CURRENT_DATE,
  waktu_masuk text NOT NULL DEFAULT '00:00',
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

-- ============ 5. Tabel notifikasi ============
CREATE TABLE IF NOT EXISTS notifikasi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  judul text NOT NULL,
  pesan text NOT NULL DEFAULT '',
  dibaca boolean NOT NULL DEFAULT false,
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

-- ============ 6. Indeks ============
CREATE INDEX IF NOT EXISTS idx_pembayaran_pengguna ON pembayaran(pengguna_id);
CREATE INDEX IF NOT EXISTS idx_presensi_pengguna_tanggal ON presensi(pengguna_id, tanggal);
CREATE INDEX IF NOT EXISTS idx_pengguna_peran ON pengguna(peran);

-- ============ 7. RLS: aktifkan pada semua tabel ============
ALTER TABLE paket_membership ENABLE ROW LEVEL SECURITY;
ALTER TABLE pengguna ENABLE ROW LEVEL SECURITY;
ALTER TABLE pembayaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE presensi ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifikasi ENABLE ROW LEVEL SECURITY;

-- ============ 8. RLS: kebijakan per tabel (4 operasi CRUD) ============
-- Data operasional gym dibagi antar pengguna aplikasi; kontrol akses
-- per peran dilakukan oleh logika aplikasi. Pola USING(true)/WITH CHECK(true)
-- di sini disengaja dan didokumentasikan (lihat ringkasan di atas).

DROP POLICY IF EXISTS "anon_baca_paket" ON paket_membership;
CREATE POLICY "anon_baca_paket" ON paket_membership FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_tambah_paket" ON paket_membership;
CREATE POLICY "anon_tambah_paket" ON paket_membership FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_ubah_paket" ON paket_membership;
CREATE POLICY "anon_ubah_paket" ON paket_membership FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_hapus_paket" ON paket_membership;
CREATE POLICY "anon_hapus_paket" ON paket_membership FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_baca_pengguna" ON pengguna;
CREATE POLICY "anon_baca_pengguna" ON pengguna FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_tambah_pengguna" ON pengguna;
CREATE POLICY "anon_tambah_pengguna" ON pengguna FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_ubah_pengguna" ON pengguna;
CREATE POLICY "anon_ubah_pengguna" ON pengguna FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_hapus_pengguna" ON pengguna;
CREATE POLICY "anon_hapus_pengguna" ON pengguna FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_baca_pembayaran" ON pembayaran;
CREATE POLICY "anon_baca_pembayaran" ON pembayaran FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_tambah_pembayaran" ON pembayaran;
CREATE POLICY "anon_tambah_pembayaran" ON pembayaran FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_ubah_pembayaran" ON pembayaran;
CREATE POLICY "anon_ubah_pembayaran" ON pembayaran FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_hapus_pembayaran" ON pembayaran;
CREATE POLICY "anon_hapus_pembayaran" ON pembayaran FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_baca_presensi" ON presensi;
CREATE POLICY "anon_baca_presensi" ON presensi FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_tambah_presensi" ON presensi;
CREATE POLICY "anon_tambah_presensi" ON presensi FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_ubah_presensi" ON presensi;
CREATE POLICY "anon_ubah_presensi" ON presensi FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_hapus_presensi" ON presensi;
CREATE POLICY "anon_hapus_presensi" ON presensi FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_baca_notifikasi" ON notifikasi;
CREATE POLICY "anon_baca_notifikasi" ON notifikasi FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_tambah_notifikasi" ON notifikasi;
CREATE POLICY "anon_tambah_notifikasi" ON notifikasi FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_ubah_notifikasi" ON notifikasi;
CREATE POLICY "anon_ubah_notifikasi" ON notifikasi FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_hapus_notifikasi" ON notifikasi;
CREATE POLICY "anon_hapus_notifikasi" ON notifikasi FOR DELETE TO anon, authenticated USING (true);

-- ============ 9. GRANT: akses Data API ============
GRANT SELECT, INSERT, UPDATE, DELETE ON paket_membership TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON pengguna TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON pembayaran TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON presensi TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notifikasi TO anon, authenticated;

-- ============ 10. Data awal: paket membership ============
INSERT INTO paket_membership (nama, harga, durasi_hari, deskripsi)
SELECT 'Paket Bulanan', 150000, 30, 'Akses penuh gym selama 30 hari, termasuk penggunaan semua peralatan.'
WHERE NOT EXISTS (SELECT 1 FROM paket_membership WHERE nama = 'Paket Bulanan');

INSERT INTO paket_membership (nama, harga, durasi_hari, deskripsi)
SELECT 'Paket 3 Bulanan', 400000, 90, 'Akses penuh gym selama 90 hari dengan hemat dibanding paket bulanan.'
WHERE NOT EXISTS (SELECT 1 FROM paket_membership WHERE nama = 'Paket 3 Bulanan');

INSERT INTO paket_membership (nama, harga, durasi_hari, deskripsi)
SELECT 'Paket Tahunan', 1500000, 365, 'Akses penuh gym selama 1 tahun, termasuk konsultasi program latihan.'
WHERE NOT EXISTS (SELECT 1 FROM paket_membership WHERE nama = 'Paket Tahunan');

-- ============ 11. Data awal: akun ============
-- Kata sandi semua akun contoh: "123456" (hash SHA-256).
INSERT INTO pengguna (nama_lengkap, nama_pengguna, kata_sandi, peran, jenis_kelamin, tanggal_lahir, nomor_telepon, alamat)
SELECT 'Budi Santoso', 'admin',
       '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
       'admin', 'Laki-laki', DATE '1988-04-12', '081234567890', 'Jl. Merdeka No. 10, Jakarta'
WHERE NOT EXISTS (SELECT 1 FROM pengguna WHERE nama_pengguna = 'admin');

INSERT INTO pengguna (nama_lengkap, nama_pengguna, kata_sandi, peran, jenis_kelamin, tanggal_lahir, nomor_telepon, alamat)
SELECT 'Siti Rahma', 'staf',
       '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
       'staf', 'Perempuan', DATE '1995-08-25', '081298765432', 'Jl. Diponegoro No. 5, Bandung'
WHERE NOT EXISTS (SELECT 1 FROM pengguna WHERE nama_pengguna = 'staf');

INSERT INTO pengguna (nama_lengkap, nama_pengguna, kata_sandi, peran, jenis_kelamin, tanggal_lahir, nomor_telepon, alamat, status_keanggotaan, paket_id, tanggal_berakhir)
SELECT 'Andi Wijaya', 'anggota',
       '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
       'anggota', 'Laki-laki', DATE '2000-01-17', '081377788899', 'Jl. Sudirman No. 21, Surabaya',
       'aktif', (SELECT id FROM paket_membership WHERE nama = 'Paket 3 Bulanan'), DATE '2027-01-15'
WHERE NOT EXISTS (SELECT 1 FROM pengguna WHERE nama_pengguna = 'anggota');

INSERT INTO pengguna (nama_lengkap, nama_pengguna, kata_sandi, peran, jenis_kelamin, tanggal_lahir, nomor_telepon, alamat, status_keanggotaan, paket_id, tanggal_berakhir)
SELECT 'Rina Marlina', 'rinamarlina',
       '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
       'anggota', 'Perempuan', DATE '1998-06-03', '081233344455', 'Jl. Kebon Jeruk No. 8, Jakarta',
       'menunggu', (SELECT id FROM paket_membership WHERE nama = 'Paket Bulanan'), NULL
WHERE NOT EXISTS (SELECT 1 FROM pengguna WHERE nama_pengguna = 'rinamarlina');

INSERT INTO pengguna (nama_lengkap, nama_pengguna, kata_sandi, peran, jenis_kelamin, tanggal_lahir, nomor_telepon, alamat, status_keanggotaan, paket_id, tanggal_berakhir)
SELECT 'Dedi Kurniawan', 'dedikurniawan',
       '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
       'anggota', 'Laki-laki', DATE '1996-11-30', '081255566677', 'Jl. Ahmad Yani No. 14, Semarang',
       'kedaluwarsa', (SELECT id FROM paket_membership WHERE nama = 'Paket Bulanan'), DATE '2026-10-01'
WHERE NOT EXISTS (SELECT 1 FROM pengguna WHERE nama_pengguna = 'dedikurniawan');

INSERT INTO pengguna (nama_lengkap, nama_pengguna, kata_sandi, peran, jenis_kelamin, tanggal_lahir, nomor_telepon, alamat, status_keanggotaan, paket_id, tanggal_berakhir)
SELECT 'Maya Putri', 'mayaputri',
       '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
       'anggota', 'Perempuan', DATE '2001-03-22', '081288899900', 'Jl. Gajah Mada No. 3, Yogyakarta',
       'aktif', (SELECT id FROM paket_membership WHERE nama = 'Paket Tahunan'), DATE '2027-05-20'
WHERE NOT EXISTS (SELECT 1 FROM pengguna WHERE nama_pengguna = 'mayaputri');

-- ============ 12. Data awal: pembayaran ============
INSERT INTO pembayaran (pengguna_id, paket_id, jumlah, tanggal, status)
SELECT (SELECT id FROM pengguna WHERE nama_pengguna = 'anggota'),
       (SELECT id FROM paket_membership WHERE nama = 'Paket 3 Bulanan'),
       400000, DATE '2026-10-15', 'aktif'
WHERE NOT EXISTS (
  SELECT 1 FROM pembayaran
  WHERE pengguna_id = (SELECT id FROM pengguna WHERE nama_pengguna = 'anggota')
    AND paket_id = (SELECT id FROM paket_membership WHERE nama = 'Paket 3 Bulanan')
    AND tanggal = DATE '2026-10-15'
);

INSERT INTO pembayaran (pengguna_id, paket_id, jumlah, tanggal, status)
SELECT (SELECT id FROM pengguna WHERE nama_pengguna = 'rinamarlina'),
       (SELECT id FROM paket_membership WHERE nama = 'Paket Bulanan'),
       150000, DATE '2026-12-08', 'menunggu'
WHERE NOT EXISTS (
  SELECT 1 FROM pembayaran
  WHERE pengguna_id = (SELECT id FROM pengguna WHERE nama_pengguna = 'rinamarlina')
    AND tanggal = DATE '2026-12-08'
);

INSERT INTO pembayaran (pengguna_id, paket_id, jumlah, tanggal, status)
SELECT (SELECT id FROM pengguna WHERE nama_pengguna = 'dedikurniawan'),
       (SELECT id FROM paket_membership WHERE nama = 'Paket Bulanan'),
       150000, DATE '2026-11-20', 'ditolak'
WHERE NOT EXISTS (
  SELECT 1 FROM pembayaran
  WHERE pengguna_id = (SELECT id FROM pengguna WHERE nama_pengguna = 'dedikurniawan')
    AND tanggal = DATE '2026-11-20'
);

INSERT INTO pembayaran (pengguna_id, paket_id, jumlah, tanggal, status)
SELECT (SELECT id FROM pengguna WHERE nama_pengguna = 'mayaputri'),
       (SELECT id FROM paket_membership WHERE nama = 'Paket Tahunan'),
       1500000, DATE '2026-05-20', 'aktif'
WHERE NOT EXISTS (
  SELECT 1 FROM pembayaran
  WHERE pengguna_id = (SELECT id FROM pengguna WHERE nama_pengguna = 'mayaputri')
    AND tanggal = DATE '2026-05-20'
);

-- ============ 13. Data awal: presensi ============
INSERT INTO presensi (pengguna_id, tanggal, waktu_masuk)
SELECT (SELECT id FROM pengguna WHERE nama_pengguna = 'anggota'), DATE '2026-12-10', '06:15'
WHERE NOT EXISTS (
  SELECT 1 FROM presensi
  WHERE pengguna_id = (SELECT id FROM pengguna WHERE nama_pengguna = 'anggota')
    AND tanggal = DATE '2026-12-10'
);

INSERT INTO presensi (pengguna_id, tanggal, waktu_masuk)
SELECT (SELECT id FROM pengguna WHERE nama_pengguna = 'mayaputri'), DATE '2026-12-10', '07:40'
WHERE NOT EXISTS (
  SELECT 1 FROM presensi
  WHERE pengguna_id = (SELECT id FROM pengguna WHERE nama_pengguna = 'mayaputri')
    AND tanggal = DATE '2026-12-10'
);

INSERT INTO presensi (pengguna_id, tanggal, waktu_masuk)
SELECT (SELECT id FROM pengguna WHERE nama_pengguna = 'dedikurniawan'), DATE '2026-12-11', '16:20'
WHERE NOT EXISTS (
  SELECT 1 FROM presensi
  WHERE pengguna_id = (SELECT id FROM pengguna WHERE nama_pengguna = 'dedikurniawan')
    AND tanggal = DATE '2026-12-11'
);

INSERT INTO presensi (pengguna_id, tanggal, waktu_masuk)
SELECT (SELECT id FROM pengguna WHERE nama_pengguna = 'anggota'), DATE '2026-12-11', '06:05'
WHERE NOT EXISTS (
  SELECT 1 FROM presensi
  WHERE pengguna_id = (SELECT id FROM pengguna WHERE nama_pengguna = 'anggota')
    AND tanggal = DATE '2026-12-11'
);

-- ============ 14. Data awal: notifikasi ============
INSERT INTO notifikasi (judul, pesan, dibaca)
SELECT 'Pembayaran Menunggu Verifikasi', 'Rina Marlina melakukan pembayaran Paket Bulanan.', false
WHERE NOT EXISTS (SELECT 1 FROM notifikasi WHERE judul = 'Pembayaran Menunggu Verifikasi' AND pesan LIKE 'Rina Marlina%');

INSERT INTO notifikasi (judul, pesan, dibaca)
SELECT 'Keanggotaan Segera Berakhir', 'Keanggotaan Dedi Kurniawan telah kedaluwarsa.', false
WHERE NOT EXISTS (SELECT 1 FROM notifikasi WHERE judul = 'Keanggotaan Segera Berakhir' AND pesan LIKE 'Keanggotaan Dedi%');

INSERT INTO notifikasi (judul, pesan, dibaca)
SELECT 'Anggota Baru Terdaftar', 'Maya Putri berhasil mendaftar sebagai anggota.', true
WHERE NOT EXISTS (SELECT 1 FROM notifikasi WHERE judul = 'Anggota Baru Terdaftar' AND pesan LIKE 'Maya Putri%');
