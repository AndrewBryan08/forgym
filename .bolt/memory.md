# Project memory

## Product intent & audience

- **FOR GYM** — Sistem Informasi Manajemen Administrasi dan Aktivitas Gym; implementasi laporan penelitian (Use Case, Activity, Sequence, Class Diagram, Agile). Tiga peran: Admin, Staf, Anggota dengan dasbor dan hak akses masing-masing.
- Dibangun bertahap per sprint. Selesai:
  - Sprint 1: autentikasi tiga aktor, Kelola Data Anggota (CRUD, cari, filter status), Kelola Paket Membership (CRUD + aktif/nonaktif), Info Paket Anggota.
  - Sprint 2: registrasi mandiri (akun status Menunggu, aktif setelah verifikasi pembayaran pertama); pendaftaran oleh Staf (satu transaksi atomik, langsung aktif); Verifikasi Pembayaran Staf; Perpanjang Keanggotaan Anggota; Kelola Pembayaran Admin.
  - Sprint 3: Presensi Harian (Staf) dan Pengingat Masa Aktif.
  - Sprint 4 (terakhir): Riwayat Pembayaran Anggota (tabel + detail transaksi), Riwayat Kunjungan Anggota (tabel + rincian presensi), Kelola Panduan Latihan (admin & staf: tambah/ubah/hapus/aktifkan/nonaktifkan/cari; field: judul, kategori, tingkat, deskripsi, langkah, status), Panduan Latihan Anggota (kartu, hanya status aktif, tombol Lihat Detail dengan deskripsi lengkap, tingkat kesulitan, langkah bernomor). Empat panduan contoh diisi otomatis.
- Jangan menambah fitur di luar ruang lingkup laporan; jangan membuat ulang proyek atau mengubah desain utama.

## Brand personality & voice

- Modern, elegan, profesional, minimalis.
- Antarmuka 100% Bahasa Indonesia; istilah Inggris dilarang (Dasbor, Keluar, dsb.).
- Semua uang dalam Rupiah via satu fungsi `formatRupiah` (Intl.NumberFormat id-ID/IDR).

## Visual design & UX direction

- Palet: navy gelap #111827 (utama/sidebar), emerald #10B981 (akses), latar #F8FAFC, kartu putih, teks #111827 / sekunder #64748B.
- Status: hijau = aktif/terverifikasi, kuning = menunggu/segera berakhir (sisa ≤7 hari), merah = ditolak/kedaluwarsa. Lencana paket nonaktif: "Nonaktif".
- Font Inter; ikon Lucide konsisten.
- Sidebar kiri navy dengan aksen emerald (bisa dibuka-tutup); bilah atas: nama halaman, breadcrumb, notifikasi, menu profil.
- Pola UI: kartu statistik, tabel rapi (baris dapat diklik untuk detail/modal), modal tambah/ubah, dialog konfirmasi hapus, kartu status berwarna, pratinjau Rupiah real-time, notifikasi keberhasilan, alur multi-langkah, kartu panduan menarik dengan tingkat kesulitan.
- Responsif: komputer, tablet, HP.

## Decisions, constraints & rationale

- Stack: React + TypeScript + Vite + Tailwind + lucide-react + React Router; impor dengan alias `@/` (per `.bolt/prompt`).
- **Basis data: Supabase (PostgreSQL), bukan MySQL** — pengguna meminta MySQL; dipakai Supabase yang tersedia, struktur tabel dirancang agar mudah dipindah ke MySQL. Komitmen pengguna belum dikonfirmasi. Tanggal diambil dari basis data (zona WIB).
- **MVC tanpa Express terpisah**: logika data di lapisan model; otorisasi via RLS Supabase. Operasi multi-tabel memakai transaksi/prosedur tersimpan agar atomik.
- **Keamanan data riwayat**: riwayat pembayaran/kunjungan selalu disaring berdasarkan akun masuk di sisi aplikasi DAN tabel dilindungi di tingkat basis data (RLS) — manipulasi URL/parameter tidak bisa membuka data anggota lain.
- **Presensi Harian**: validasi di backend/basis data — anggota aktif, tanggal berakhir belum lewat, belum presensi hari yang sama (aturan unik di tabel). Simpan ID anggota, ID staf pencatat, tanggal, jam masuk.
- **Pengingat masa aktif**: penjadwal harian basis data (07.00 WIB) mengubah keanggotaan kedaluwarsa dan membuat pengingat bila sisa ≤7 hari; sekali per periode membership; pemeriksaan tambahan saat dasbor anggota dibuka.
- **Aturan tanggal perpanjangan**: periode baru mulai satu hari setelah masa lama jika masih aktif; hari itu juga jika kedaluwarsa. Kolom tanggal mulai keanggotaan diperbarui di fungsi terkait.
- **Panduan latihan**: tabel baru dengan migrasi; status aktif/nonaktif; anggota hanya melihat yang aktif; tingkat: Pemula/Menengah/Mahir; langkah latihan tersimpan sebagai daftar bernomor.
- Nominal pembayaran tersimpan sebagai angka, bukan string berformat. Tidak ada payment gateway / integrasi pihak ketiga.
- Keamanan: kata sandi di-hash, nama pengguna unik, validasi backend, perlindungan halaman + RLS; pendaftaran mandiri selalu berperan anggota. Hapus paket yang dipakai anggota otomatis ditolak.
- Akun demo: `admin`, `staf`, `anggota` (kata sandi tidak dicatat di memori); login diarahkan ke dasbor sesuai peran.

## Open questions & assumptions

- Status komitmen MySQL vs Supabase untuk laporan penelitian masih menunggu konfirmasi; pengguna perlu diberi tahu bahwa lingkungan memakai Supabase.
- Notifikasi masih statis/demo selain pengingat masa aktif; sumber notifikasi nyata belum didefinisikan.
- Laporan Bulanan (admin) belum dibangun; prioritas belum dikonfirmasi.
- Belum ada pengujian browser dari sisi asisten; pengguna diminta verifikasi lewat pratinjau (terakhir: modul Sprint 4 — uji riwayat sebagai `anggota`, kelola panduan sebagai `admin`/`staf`).