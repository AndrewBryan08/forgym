/*
# Sprint 2: perpanjangan keanggotaan, bukti pembayaran, dan kelola pembayaran

1. Penjelasan umum
- Menyiapkan modul perpanjangan keanggotaan (anggota) dan kelola pembayaran
  (admin) sesuai Activity Diagram 4.7/4.19 dan Sequence Diagram 4.23/4.35.
- Anggota bisa mengajukan perpanjangan: pilih paket -> lihat harga Rupiah ->
  pilih metode (Tunai/Transfer) -> unggah bukti bila transfer -> simpan
  berstatus Menunggu verifikasi staf.

2. Tabel yang diubah
- `pembayaran`:
  - `bukti_url` (text, kosong bila tidak ada) — tautan gambar bukti pembayaran.
  - `alasan_penolakan` (text, kosong bila disetujui) — ditampilkan ke anggota.
  - `diverifikasi_oleh` (uuid, merujuk pengguna staf yang memverifikasi).
  - `diverifikasi_pada` (timestamptz) — tanggal & waktu verifikasi.

3. Storage
- Bucket "bukti-pembayaran" (publik dibaca lewat URL berperingkat? TIDAK —
  dipakai bucket publik agar mudah ditampilkan di halaman verifikasi; hanya
  upload yang diotorisasi lewat kebijakan tulis).

4. Fungsi baru (PL/pgSQL, SECURITY DEFINER)
- `ajukan_perpanjangan(p_pengguna_id, p_paket_id, p_metode, p_bukti_url)`:
  membuat pembayaran berstatus 'menunggu' dengan nominal = harga paket.
  Metode 'Tunai' tanpa bukti; 'Transfer' WAJIB bukti.
- `verifikasi_pembayaran(uuid, boolean, p_alasan text)` — diperbarui:
  - setujui: pembayaran 'aktif' + tercatat siapa & kapan memverifikasi;
    keanggotaan diaktifkan dengan ATURAN TANGGAL: bila membership lama masih
    aktif (tanggal_berakhir >= hari ini), periode baru mulai satu hari setelah
    tanggal berakhir lama (sisa masa aktif tidak hilang); bila sudah
    kedaluwarsa/belum aktif, mulai hari ini.
  - tolak: pembayaran 'ditolak' + simpan alasan penolakan (wajib diisi).
  - hanya pembayaran 'menunggu' yang bisa diproses.

5. Keamanan
- EXECUTE dicabut dari PUBLIC, diberikan ke anon + authenticated (pola RLS
  aplikasi tetap aktif).
- Tidak ada penghapusan data; migrasi aman dijalankan ulang.
*/

-- 1. Kolom tambahan pembayaran
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='pembayaran' AND column_name='bukti_url') THEN
    ALTER TABLE pembayaran ADD COLUMN bukti_url text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='pembayaran' AND column_name='alasan_penolakan') THEN
    ALTER TABLE pembayaran ADD COLUMN alasan_penolakan text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='pembayaran' AND column_name='diverifikasi_oleh') THEN
    ALTER TABLE pembayaran ADD COLUMN diverifikasi_oleh uuid REFERENCES pengguna(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='pembayaran' AND column_name='diverifikasi_pada') THEN
    ALTER TABLE pembayaran ADD COLUMN diverifikasi_pada timestamptz;
  END IF;
END $$;

-- 2. Bucket storage bukti pembayaran
INSERT INTO storage.buckets (id, name, public)
VALUES ('bukti-pembayaran', 'bukti-pembayaran', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "publik_baca_bukti" ON storage.objects;
CREATE POLICY "publik_baca_bukti" ON storage.objects
FOR SELECT TO anon, authenticated USING (bucket_id = 'bukti-pembayaran');

DROP POLICY IF EXISTS "publik_unggah_bukti" ON storage.objects;
CREATE POLICY "publik_unggah_bukti" ON storage.objects
FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'bukti-pembayaran');

-- 3. Fungsi pengajuan perpanjangan
CREATE OR REPLACE FUNCTION ajukan_perpanjangan(
  p_pengguna_id uuid,
  p_paket_id uuid,
  p_metode text,
  p_bukti_url text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_harga bigint;
  v_metode text := p_metode;
  v_id uuid;
BEGIN
  IF p_pengguna_id IS NULL OR p_paket_id IS NULL THEN
    RAISE EXCEPTION 'Data tidak lengkap.';
  END IF;
  IF v_metode NOT IN ('Tunai', 'Transfer') THEN
    RAISE EXCEPTION 'Metode pembayaran harus Tunai atau Transfer.';
  END IF;

  SELECT harga INTO v_harga FROM paket_membership WHERE id = p_paket_id AND aktif = true;
  IF v_harga IS NULL THEN
    RAISE EXCEPTION 'Paket tidak ditemukan atau tidak aktif.';
  END IF;
  IF v_metode = 'Transfer' AND NULLIF(trim(p_bukti_url), '') IS NULL THEN
    RAISE EXCEPTION 'Bukti pembayaran wajib diunggah untuk metode Transfer.';
  END IF;

  INSERT INTO pembayaran (pengguna_id, paket_id, jumlah, tanggal, status, metode, bukti_url)
  VALUES (p_pengguna_id, p_paket_id, v_harga, CURRENT_DATE, 'menunggu', v_metode,
          NULLIF(trim(p_bukti_url), ''))
  RETURNING id INTO v_id;

  INSERT INTO notifikasi (judul, pesan, dibaca)
  VALUES ('Pengajuan Pembayaran Baru',
          'Anggota mengajukan pembayaran ' || v_metode || ' dan menunggu verifikasi staf.', false);

  RETURN v_id;
END;
$$;

-- 4. Fungsi verifikasi diperbarui (dengan alasan + verifikator + aturan tanggal)
DROP FUNCTION IF EXISTS verifikasi_pembayaran(uuid, boolean);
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

    -- Aturan tanggal: sisa masa aktif tidak hilang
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

REVOKE EXECUTE ON FUNCTION ajukan_perpanjangan(uuid, uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ajukan_perpanjangan(uuid, uuid, text, text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION verifikasi_pembayaran(uuid, boolean, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION verifikasi_pembayaran(uuid, boolean, text, uuid) TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON pembayaran TO anon, authenticated;
