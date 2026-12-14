import { useEffect, useState, type FormEvent } from 'react';
import { UserPlus, AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';
import { formatRupiah } from '@/utils/formatRupiah';
import { formatTanggal } from '@/utils/formatTanggal';
import { ambilPaketAktif, type BarisPaketLengkap } from '@/lib/ModelAnggotaPaket';
import { daftarAnggotaOlehStaf } from '@/lib/ModelPendaftaranStaf';

interface Formulir {
  namaLengkap: string;
  namaPengguna: string;
  kataSandi: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  tanggalLahir: string;
  nomorTelepon: string;
  alamat: string;
  paketId: string;
  metode: string;
}

const kosong: Formulir = {
  namaLengkap: '',
  namaPengguna: '',
  kataSandi: '',
  jenisKelamin: 'Laki-laki',
  tanggalLahir: '',
  nomorTelepon: '',
  alamat: '',
  paketId: '',
  metode: 'Tunai',
};

const metodePembayaran = ['Tunai', 'Transfer', 'QRIS'];

export default function HalamanPendaftaranAnggota() {
  const [f, setF] = useState<Formulir>(kosong);
  const [paket, setPaket] = useState<BarisPaketLengkap[]>([]);
  const [galat, setGalat] = useState<Partial<Record<keyof Formulir, string>>>({});
  const [pesanKesalahan, setPesanKesalahan] = useState<string | null>(null);
  const [memproses, setMemproses] = useState(false);
  const [sukses, setSukses] = useState<{ kodeAnggota: string; paket: string; berlakuSampai: string } | null>(null);
  const [memuatPaket, setMemuatPaket] = useState(true);

  useEffect(() => {
    ambilPaketAktif()
      .then(setPaket)
      .catch(() => setPesanKesalahan('Gagal memuat daftar paket. Silakan muat ulang halaman.'))
      .finally(() => setMemuatPaket(false));
  }, []);

  const paketTerpilih = paket.find((p) => p.id === f.paketId) ?? null;

  const ubah = (kolom: keyof Formulir, nilai: string) => setF((s) => ({ ...s, [kolom]: nilai }));

  const validasi = (): boolean => {
    const g: Partial<Record<keyof Formulir, string>> = {};
    if (!f.namaLengkap.trim()) g.namaLengkap = 'Nama lengkap wajib diisi.';
    if (!f.namaPengguna.trim()) g.namaPengguna = 'Nama pengguna wajib diisi.';
    else if (f.namaPengguna.trim().length < 4) g.namaPengguna = 'Nama pengguna minimal 4 karakter.';
    if (!f.kataSandi) g.kataSandi = 'Kata sandi wajib diisi.';
    else if (f.kataSandi.length < 6) g.kataSandi = 'Kata sandi minimal 6 karakter.';
    if (!f.tanggalLahir) g.tanggalLahir = 'Tanggal lahir wajib diisi.';
    if (!f.nomorTelepon.trim()) g.nomorTelepon = 'Nomor telepon wajib diisi.';
    else if (!/^08\d{8,11}$/.test(f.nomorTelepon.trim())) g.nomorTelepon = 'Nomor telepon tidak valid (contoh: 081234567890).';
    if (!f.alamat.trim()) g.alamat = 'Alamat wajib diisi.';
    if (!f.paketId) g.paketId = 'Pilih paket membership.';
    setGalat(g);
    return Object.keys(g).length === 0;
  };

  const kirim = async (e: FormEvent) => {
    e.preventDefault();
    setPesanKesalahan(null);
    if (!validasi() || !paketTerpilih) return;
    setMemproses(true);
    const hasil = await daftarAnggotaOlehStaf({
      namaLengkap: f.namaLengkap,
      namaPengguna: f.namaPengguna,
      kataSandi: f.kataSandi,
      jenisKelamin: f.jenisKelamin,
      tanggalLahir: f.tanggalLahir,
      nomorTelepon: f.nomorTelepon,
      alamat: f.alamat,
      paketId: f.paketId,
      jumlah: paketTerpilih.harga,
      metode: f.metode,
    });
    setMemproses(false);

    if (typeof hasil === 'string') {
      setPesanKesalahan(hasil);
      return;
    }

    setSukses({
      kodeAnggota: hasil.kodeAnggota,
      paket: paketTerpilih.nama,
      berlakuSampai: formatTanggal(new Date(Date.now() + paketTerpilih.durasi_hari * 86400000).toISOString()),
    });
    setF(kosong);
  };

  const galatField = (kolom: keyof Formulir) =>
    galat[kolom] ? <p className="mt-1 text-xs text-red-600">{galat[kolom]}</p> : null;

  if (sukses) {
    return (
      <div className="max-w-xl mx-auto">
        <div className="kartu p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald/10">
            <CheckCircle2 className="h-7 w-7 text-emerald-dark" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-navy">Pendaftaran Berhasil</h2>
          <p className="mt-1 text-sm text-sekunder">Anggota baru telah terdaftar dan langsung aktif.</p>

          <div className="mt-6 space-y-2 rounded-xl bg-latar px-5 py-4 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-sekunder">Kode Anggota</span>
              <span className="font-mono font-bold text-navy">{sukses.kodeAnggota}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sekunder">Paket</span>
              <span className="font-semibold text-navy">{sukses.paket}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sekunder">Berlaku Sampai</span>
              <span className="font-semibold text-navy">{sukses.berlakuSampai}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sekunder">Status Keanggotaan</span>
              <span className="badge bg-emerald/10 text-emerald-dark">Aktif</span>
            </div>
          </div>

          <button onClick={() => setSukses(null)} className="tombol-utama mt-6 w-full">
            <RotateCcw className="h-4 w-4" />
            Daftarkan Anggota Lain
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {pesanKesalahan && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {pesanKesalahan}
        </div>
      )}

      <div className="kartu p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald/10">
            <UserPlus className="h-5 w-5 text-emerald-dark" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy">Pendaftaran Anggota Baru</h2>
            <p className="text-sm text-sekunder">
              Pembayaran diterima langsung oleh staf, sehingga keanggotaan langsung aktif tanpa verifikasi ulang.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={kirim} className="space-y-4" noValidate>
        <div className="kartu p-5">
          <h3 className="text-sm font-bold text-navy mb-4">Data Anggota</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-form">Nama Lengkap</label>
              <input type="text" className="kolom-form" placeholder="Contoh: Andi Wijaya" value={f.namaLengkap}
                onChange={(e) => ubah('namaLengkap', e.target.value)} />
              {galatField('namaLengkap')}
            </div>

            <div>
              <label className="label-form">Nama Pengguna</label>
              <input type="text" className="kolom-form" placeholder="Masukkan nama pengguna" value={f.namaPengguna}
                onChange={(e) => ubah('namaPengguna', e.target.value)} />
              {galatField('namaPengguna')}
            </div>

            <div>
              <label className="label-form">Kata Sandi Awal</label>
              <input type="password" className="kolom-form" placeholder="Minimal 6 karakter" value={f.kataSandi}
                onChange={(e) => ubah('kataSandi', e.target.value)} />
              {galatField('kataSandi')}
            </div>

            <div>
              <label className="label-form">Jenis Kelamin</label>
              <select className="kolom-form" value={f.jenisKelamin} onChange={(e) => ubah('jenisKelamin', e.target.value)}>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>

            <div>
              <label className="label-form">Tanggal Lahir</label>
              <input type="date" className="kolom-form" value={f.tanggalLahir}
                onChange={(e) => ubah('tanggalLahir', e.target.value)} />
              {galatField('tanggalLahir')}
            </div>

            <div>
              <label className="label-form">Nomor Telepon</label>
              <input type="tel" className="kolom-form" placeholder="Contoh: 081234567890" value={f.nomorTelepon}
                onChange={(e) => ubah('nomorTelepon', e.target.value)} />
              {galatField('nomorTelepon')}
            </div>

            <div className="sm:col-span-2">
              <label className="label-form">Alamat</label>
              <textarea rows={2} className="kolom-form resize-none" placeholder="Masukkan alamat lengkap" value={f.alamat}
                onChange={(e) => ubah('alamat', e.target.value)} />
              {galatField('alamat')}
            </div>
          </div>
        </div>

        <div className="kartu p-5">
          <h3 className="text-sm font-bold text-navy mb-4">Paket Membership &amp; Pembayaran</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-form">Paket Membership</label>
              <select className="kolom-form" value={f.paketId} onChange={(e) => ubah('paketId', e.target.value)}>
                <option value="">{memuatPaket ? 'Memuat paket...' : 'Pilih paket'}</option>
                {paket.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama} — {formatRupiah(p.harga)} ({p.durasi_hari} hari)
                  </option>
                ))}
              </select>
              {galatField('paketId')}
            </div>

            <div>
              <label className="label-form">Metode Pembayaran</label>
              <select className="kolom-form" value={f.metode} onChange={(e) => ubah('metode', e.target.value)}>
                {metodePembayaran.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="label-form">Nominal Pembayaran</label>
              <div className="rounded-lg bg-latar border border-slate-200 px-4 py-3">
                {paketTerpilih ? (
                  <p className="text-2xl font-bold text-emerald-dark">{formatRupiah(paketTerpilih.harga)}</p>
                ) : (
                  <p className="text-sm text-sekunder">Pilih paket untuk melihat harga.</p>
                )}
              </div>
              <p className="mt-1 text-xs text-sekunder">
                Nominal mengikuti harga paket yang dipilih dan otomatis tercatat sebagai pembayaran diterima.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="submit" className="tombol-utama" disabled={memproses}>
            <UserPlus className="h-4 w-4" />
            {memproses ? 'Memproses...' : 'Daftarkan Anggota'}
          </button>
        </div>
      </form>
    </div>
  );
}
