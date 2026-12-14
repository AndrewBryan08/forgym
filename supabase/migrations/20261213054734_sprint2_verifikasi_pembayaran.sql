/*
# Sprint 2: transaksi verifikasi pembayaran (aktivasi keanggotaan)

1. Penjelasan umum
- Melengkapi alur registrasi mandiri (Activity Diagram 4.5 / Sequence 4.21):
  setelah anggota mengajukan pembayaran berstatus "menunggu", staf memverifikasi.
  Jika disetujui, pembayaran menjadi "aktif" dan keanggotaan anggota langsung
  aktif dengan masa berlaku dihitung dari durasi paket.
- Seluruh perubahan (status pembayaran + status keanggotaan + notifikasi)
  dibungkus dalam SATU fungsi basis data: berhasil bersamaan atau batal semua.

2. Fungsi baru (PL/pgSQL)
- `verifikasi_pembayaran(p_pembayaran_id uuid, p_setujui boolean)`:
  - bila p_setujui true: status pembayaran -> 'aktif'; anggota terkait
    diaktifkan (status 'aktif', paket_id sesuai paket pembayaran,
    tanggal_berakhir = CURRENT_DATE + durasi paket).
  - bila p_setujui false: status pembayaran -> 'ditolak' (status anggota tidak
    berubah; masih "menunggu" sehingga bisa mengajukan ulang).
  - hanya pembayaran berstatus 'menunggu' yang boleh diproses; jika sudah
    diproses, fungsi menolak dengan pesan kesalahan.
  - menambahkan notifikasi untuk staf/admin atas hasil verifikasi.
- Return: tidak ada (void); kesalahan dilempar sebagai exception berbahasa
  Indonesia.

3. Keamanan
- SECURITY DEFINER dengan EXECUTE dicabut dari PUBLIC, diberikan ke
  anon + authenticated sesuai pola akses aplikasi (RLS tabel tetap aktif).
- Status anggota dan pembayaran tidak dapat diubah langsung melewati fungsi
  lain; verifikasi adalah satu-satunya jalur aktivasi.

4. Catatan penting
- Tidak ada penghapusan data; migrasi aman dijalankan ulang.
*/

CREATE OR REPLACE FUNCTION verifikasi_pembayaran(
  p_pembayaran_id uuid,
  p_setujui boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_pengguna_id uuid;
  v_paket_id uuid;
  v_durasi integer;
  v_nama text;
  v_status_baru text;
BEGIN
  -- Ambil data pembayaran
  SELECT pengguna_id, paket_id, status INTO v_pengguna_id, v_paket_id, v_status_baru
  FROM pembayaran WHERE id = p_pembayaran_id;

  IF v_pengguna_id IS NULL THEN
    RAISE EXCEPTION 'Pembayaran tidak ditemukan.';
  END IF;

  IF v_status_baru <> 'menunggu' THEN
    RAISE EXCEPTION 'Pembayaran ini sudah diproses sebelumnya.';
  END IF;

  IF p_setujui THEN
    -- Data paket untuk masa berlaku
    SELECT durasi_hari INTO v_durasi FROM paket_membership WHERE id = v_paket_id;
    IF v_durasi IS NULL THEN
      RAISE EXCEPTION 'Paket tidak ditemukan.';
    END IF;

    -- Pembayaran terverifikasi
    UPDATE pembayaran SET status = 'aktif' WHERE id = p_pembayaran_id;

    -- Keanggotaan aktif
    UPDATE pengguna
    SET status_keanggotaan = 'aktif',
        paket_id = v_paket_id,
        tanggal_berakhir = CURRENT_DATE + v_durasi
    WHERE id = v_pengguna_id;

    SELECT nama_lengkap INTO v_nama FROM pengguna WHERE id = v_pengguna_id;

    INSERT INTO notifikasi (judul, pesan, dibaca)
    VALUES (
      'Pembayaran Terverifikasi',
      'Pembayaran anggota "' || v_nama || '" telah diverifikasi dan keanggotaannya kini aktif.',
      false
    );
  ELSE
    -- Pembayaran ditolak; anggota tetap menunggu dan bisa mengajukan ulang
    UPDATE pembayaran SET status = 'ditolak' WHERE id = p_pembayaran_id;

    SELECT nama_lengkap INTO v_nama FROM pengguna WHERE id = v_pengguna_id;

    INSERT INTO notifikasi (judul, pesan, dibaca)
    VALUES (
      'Pembayaran Ditolak',
      'Pembayaran anggota "' || v_nama || '" ditolak oleh staf.',
      false
    );
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION verifikasi_pembayaran(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION verifikasi_pembayaran(uuid, boolean) TO anon, authenticated;
