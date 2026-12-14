/*
# Sprint 1: kolom pendukung kelola anggota dan paket membership

1. Penjelasan umum
- Migrasi ini menyiapkan kolom yang dibutuhkan fitur Sprint 1:
  kelola data anggota (admin) dan kelola paket membership (admin),
  serta info paket untuk anggota.

2. Tabel yang diubah
- `pengguna`:
  - tambah kolom `kode_anggota` (teks, unik, boleh kosong) — kode tampil di
    tabel Data Anggota, hanya diisi untuk peran anggota (format AGM-001 dst).
- `paket_membership`:
  - tambah kolom `aktif` (boolean, default true) — untuk mengaktifkan /
    menonaktifkan paket. Anggota hanya melihat paket dengan `aktif = true`.

3. Keamanan
- Tidak ada perubahan pada RLS; kebijakan yang ada tetap berlaku.
- GRANT: kolom baru otomatis tercakup GRANT tabel yang sudah ada, namun kita
  pastikan grant SELECT/INSERT/UPDATE tetap tersedia.

4. Catatan penting
- Tidak ada penghapusan data; perubahan bersifat menambah kolom (aman).
- Kode anggota untuk anggota yang sudah ada diisi otomatis berurutan.
*/

-- 1. Kolom kode_anggota pada pengguna
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pengguna' AND column_name = 'kode_anggota'
  ) THEN
    ALTER TABLE pengguna ADD COLUMN kode_anggota text;
  END IF;
END $$;

-- Isi kode untuk anggota yang belum punya kode, urut berdasarkan tanggal dibuat
WITH urutan AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY dibuat_pada) AS no
  FROM pengguna
  WHERE peran = 'anggota' AND kode_anggota IS NULL
)
UPDATE pengguna p
SET kode_anggota = 'AGM-' || LPAD(u.no::text, 3, '0')
FROM urutan u
WHERE p.id = u.id;

-- Unik bila sudah terisi
CREATE UNIQUE INDEX IF NOT EXISTS idx_pengguna_kode_anggota ON pengguna(kode_anggota) WHERE kode_anggota IS NOT NULL;

-- 2. Kolom aktif pada paket_membership
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'paket_membership' AND column_name = 'aktif'
  ) THEN
    ALTER TABLE paket_membership ADD COLUMN aktif boolean NOT NULL DEFAULT true;
  END IF;
END $$;

-- 3. Pastikan grant tetap tersedia
GRANT SELECT, INSERT, UPDATE, DELETE ON pengguna TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON paket_membership TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON pembayaran TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON presensi TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notifikasi TO anon, authenticated;

-- 4. Paket contoh tambahan (harga berbeda, kategori lengkap)
INSERT INTO paket_membership (nama, harga, durasi_hari, deskripsi, aktif)
SELECT 'Paket Mingguan', 50000, 7, 'Akses gym selama 7 hari untuk mencoba latihan di FOR GYM.', true
WHERE NOT EXISTS (SELECT 1 FROM paket_membership WHERE nama = 'Paket Mingguan');

INSERT INTO paket_membership (nama, harga, durasi_hari, deskripsi, aktif)
SELECT 'Paket 6 Bulanan', 750000, 180, 'Akses penuh gym selama 180 hari dengan harga lebih hemat.', true
WHERE NOT EXISTS (SELECT 1 FROM paket_membership WHERE nama = 'Paket 6 Bulanan');
