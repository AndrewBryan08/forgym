/*
# Sprint 4: tabel panduan_latihan

1. Penjelasan umum
- Menyiapkan modul Panduan Latihan sesuai Use Case dan Activity Diagram 4.16:
  Admin dan Staf mengelola panduan (tambah, ubah, hapus, aktif/nonaktif,
  cari); anggota hanya melihat panduan berstatus aktif dalam kartu menarik
  dengan detail lengkap.

2. Tabel baru
- `panduan_latihan`:
  - `id` (uuid, kunci utama)
  - `judul` (teks) — judul panduan
  - `kategori` (teks) — kategori latihan (mis. Kekuatan, Kardio, Peregangan)
  - `tingkat` (teks: Pemula/Menengah/Mahir) — tingkat kesulitan
  - `deskripsi` (teks) — deskripsi singkat/panjang
  - `langkah` (teks) — langkah-langkah latihan, satu langkah per baris
  - `aktif` (boolean, default true) — status aktif/nonaktif
  - `dibuat_pada` (waktu)

3. Keamanan
- RLS aktif; kebijakan pola aplikasi (anon + authenticated, data panduan
  bersifat konten bersama). Penyaringan status aktif untuk anggota dilakukan
  di aplikasi; pengelolaan penuh untuk admin/staf.
- GRANT CRUD ke anon + authenticated sesuai pola tabel lain.

4. Data awal
- 4 panduan contoh (Pemula-Menengah) bila belum ada (idempoten).

5. Catatan
- Tidak ada perubahan destruktif; aman dijalankan ulang.
*/

CREATE TABLE IF NOT EXISTS panduan_latihan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  judul text NOT NULL,
  kategori text NOT NULL,
  tingkat text NOT NULL CHECK (tingkat IN ('Pemula', 'Menengah', 'Mahir')),
  deskripsi text NOT NULL DEFAULT '',
  langkah text NOT NULL DEFAULT '',
  aktif boolean NOT NULL DEFAULT true,
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE panduan_latihan ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_baca_panduan" ON panduan_latihan;
CREATE POLICY "anon_baca_panduan" ON panduan_latihan FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_tambah_panduan" ON panduan_latihan;
CREATE POLICY "anon_tambah_panduan" ON panduan_latihan FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_ubah_panduan" ON panduan_latihan;
CREATE POLICY "anon_ubah_panduan" ON panduan_latihan FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_hapus_panduan" ON panduan_latihan;
CREATE POLICY "anon_hapus_panduan" ON panduan_latihan FOR DELETE TO anon, authenticated USING (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON panduan_latihan TO anon, authenticated;

-- Data awal (idempoten berdasarkan judul)
INSERT INTO panduan_latihan (judul, kategori, tingkat, deskripsi, langkah, aktif)
SELECT 'Pemanasan Sebelum Latihan', 'Pemanasan', 'Pemula',
  'Pemanasan wajib dilakukan 5-10 menit sebelum latihan untuk menyiapkan otot dan sendi serta mengurangi risiko cedera.',
  E'Berjalan cepat atau lari ringan di tempat selama 3 menit.\nPutar leher, bahu, dan pinggang masing-masing 10 kali.\nRegangan paha dan lengan, tahan 15 detik tiap sisi.\nLakukan peregangan dinamis lengan 10 kali.', true
WHERE NOT EXISTS (SELECT 1 FROM panduan_latihan WHERE judul = 'Pemanasan Sebelum Latihan');

INSERT INTO panduan_latihan (judul, kategori, tingkat, deskripsi, langkah, aktif)
SELECT 'Latihan Kekuatan Dasar', 'Kekuatan', 'Pemula',
  'Latihan kekuatan dasar dengan berat badan untuk membangun fondasi otot tubuh bagian atas dan bawah.',
  E'Squat 3 set x 12 pengulangan, istirahat 60 detik antar set.\nPush-up 3 set x 10 pengulangan, lutut boleh menyentuh lantai.\nPlank 3 set x 20 detik.\nLunge 3 set x 10 pengulangan tiap kaki.\nAkhiri dengan peregangan ringan 5 menit.', true
WHERE NOT EXISTS (SELECT 1 FROM panduan_latihan WHERE judul = 'Latihan Kekuatan Dasar');

INSERT INTO panduan_latihan (judul, kategori, tingkat, deskripsi, langkah, aktif)
SELECT 'Kardio Interval (HIIT)', 'Kardio', 'Menengah',
  'Latihan kardio interval intensitas tinggi untuk membakar kalori lebih banyak dalam waktu singkat.',
  E'Pemanasan jalan cepat 3 menit.\nLari cepat 30 detik.\nJalan santai 60 detik.\nUlangi sprint-jalan 8 kali.\nPendinginan jalan lambat 3 menit.', true
WHERE NOT EXISTS (SELECT 1 FROM panduan_latihan WHERE judul = 'Kardio Interval (HIIT)');

INSERT INTO panduan_latihan (judul, kategori, tingkat, deskripsi, langkah, aktif)
SELECT 'Program Beban Tingkat Lanjut', 'Kekuatan', 'Mahir',
  'Program angkat beban lanjutan dengan fokus progresif untuk pembentukan massa otot.',
  E'Deadlift 4 set x 8 pengulangan dengan beban progresif.\nBench press 4 set x 8 pengulangan.\nBarbell row 4 set x 10 pengulangan.\nShoulder press 3 set x 10 pengulangan.\nIstirahat 90 detik antar set; gunakan pendamping saat mengangkat beban berat.', true
WHERE NOT EXISTS (SELECT 1 FROM panduan_latihan WHERE judul = 'Program Beban Tingkat Lanjut');
