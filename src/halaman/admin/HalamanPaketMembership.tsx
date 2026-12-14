import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, Power, RefreshCcw, AlertCircle, Package, X } from 'lucide-react';
import LencanaStatus from '@/komponen/ui/LencanaStatus';
import DialogKonfirmasi from '@/komponen/ui/DialogKonfirmasi';
import { formatRupiah } from '@/utils/formatRupiah';
import {
  ambilSemuaPaketLengkap,
  tambahPaket,
  ubahPaket,
  ubahStatusPaket,
  hapusPaket,
  type BarisPaketLengkap,
} from '@/lib/ModelAnggotaPaket';

interface FormulirPaket {
  nama: string;
  harga: string;
  durasiHari: string;
  deskripsi: string;
  aktif: boolean;
}

const formulirKosong: FormulirPaket = { nama: '', harga: '', durasiHari: '', deskripsi: '', aktif: true };

export default function HalamanPaketMembership() {
  const [paket, setPaket] = useState<BarisPaketLengkap[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [pesanSukses, setPesanSukses] = useState<string | null>(null);

  const [bukaFormulir, setBukaFormulir] = useState(false);
  const [paketUbah, setPaketUbah] = useState<BarisPaketLengkap | null>(null);
  const [f, setF] = useState<FormulirPaket>(formulirKosong);
  const [galat, setGalat] = useState<Partial<Record<keyof FormulirPaket, string>>>({});
  const [memproses, setMemproses] = useState(false);

  const [paketHapus, setPaketHapus] = useState<BarisPaketLengkap | null>(null);
  const [sedangHapus, setSedangHapus] = useState(false);

  const tampilPesan = (pesan: string) => {
    setPesanSukses(pesan);
    setTimeout(() => setPesanSukses(null), 4000);
  };

  const muat = async () => {
    try {
      const data = await ambilSemuaPaketLengkap();
      setPaket(data);
      setKesalahan(null);
    } catch {
      setKesalahan('Gagal memuat data paket. Silakan muat ulang halaman.');
    } finally {
      setMemuat(false);
    }
  };

  useEffect(() => {
    muat();
  }, []);

  const bukaTambah = () => {
    setPaketUbah(null);
    setF(formulirKosong);
    setGalat({});
    setBukaFormulir(true);
  };

  const bukaUbah = (p: BarisPaketLengkap) => {
    setPaketUbah(p);
    setF({ nama: p.nama, harga: String(p.harga), durasiHari: String(p.durasi_hari), deskripsi: p.deskripsi, aktif: p.aktif });
    setGalat({});
    setBukaFormulir(true);
  };

  const validasi = (): boolean => {
    const g: Partial<Record<keyof FormulirPaket, string>> = {};
    if (!f.nama.trim()) g.nama = 'Nama paket wajib diisi.';
    const harga = Number(f.harga);
    if (!f.harga || Number.isNaN(harga) || harga <= 0) g.harga = 'Harga harus berupa angka lebih dari 0.';
    const durasi = Number(f.durasiHari);
    if (!f.durasiHari || Number.isNaN(durasi) || durasi <= 0) g.durasiHari = 'Durasi harus berupa angka hari lebih dari 0.';
    if (!f.deskripsi.trim()) g.deskripsi = 'Keterangan wajib diisi.';
    setGalat(g);
    return Object.keys(g).length === 0;
  };

  const kirim = async (e: FormEvent) => {
    e.preventDefault();
    if (!validasi()) return;
    setMemproses(true);
    const data = {
      nama: f.nama,
      harga: Number(f.harga),
      durasiHari: Number(f.durasiHari),
      deskripsi: f.deskripsi,
      aktif: f.aktif,
    };
    const hasil = paketUbah ? await ubahPaket(paketUbah.id, data) : await tambahPaket(data);
    setMemproses(false);
    if (hasil) {
      setKesalahan(hasil);
      return;
    }
    setBukaFormulir(false);
    tampilPesan(paketUbah ? 'Paket berhasil diperbarui.' : 'Paket baru berhasil ditambahkan.');
    await muat();
  };

  const gantiStatus = async (p: BarisPaketLengkap) => {
    const hasil = await ubahStatusPaket(p.id, !p.aktif);
    if (hasil) {
      setKesalahan(hasil);
      return;
    }
    tampilPesan(p.aktif ? `Paket "${p.nama}" dinonaktifkan.` : `Paket "${p.nama}" diaktifkan.`);
    await muat();
  };

  const konfirmasiHapus = async () => {
    if (!paketHapus) return;
    setSedangHapus(true);
    const hasil = await hapusPaket(paketHapus.id);
    setSedangHapus(false);
    if (hasil) {
      setKesalahan(hasil);
      setPaketHapus(null);
      return;
    }
    tampilPesan('Paket berhasil dihapus.');
    setPaketHapus(null);
    await muat();
  };

  const galatField = (kolom: keyof FormulirPaket) =>
    galat[kolom] ? <p className="mt-1 text-xs text-red-600">{galat[kolom]}</p> : null;

  return (
    <div className="space-y-4">
      {pesanSukses && (
        <div className="rounded-lg bg-emerald/10 px-4 py-3 text-sm font-medium text-emerald-dark">{pesanSukses}</div>
      )}
      {kesalahan && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {kesalahan}
        </div>
      )}

      <div className="kartu p-4 sm:p-5 flex items-center justify-between gap-3">
        <p className="text-sm text-sekunder">Kelola paket membership yang ditawarkan kepada anggota.</p>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={muat} className="rounded-lg p-2 text-sekunder hover:bg-slate-100" aria-label="Muat ulang">
            <RefreshCcw className="h-4 w-4" />
          </button>
          <button onClick={bukaTambah} className="tombol-utama">
            <Plus className="h-4 w-4" />
            Tambah Paket
          </button>
        </div>
      </div>

      <div className="kartu">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-navy">Paket Membership</h2>
        </div>

        {memuat ? (
          <p className="px-5 py-10 text-center text-sm text-sekunder">Memuat data paket...</p>
        ) : paket.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <Package className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-sekunder">Belum ada paket. Tambahkan paket pertama Anda.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-sekunder">
                  <th className="px-5 py-3 font-medium">Nama Paket</th>
                  <th className="px-5 py-3 font-medium">Durasi</th>
                  <th className="px-5 py-3 font-medium">Harga</th>
                  <th className="px-5 py-3 font-medium">Keterangan</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paket.map((p) => (
                  <tr key={p.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-medium text-navy">{p.nama}</td>
                    <td className="px-5 py-3.5 text-sekunder">{p.durasi_hari} hari</td>
                    <td className="px-5 py-3.5 font-semibold text-navy">{formatRupiah(p.harga)}</td>
                    <td className="px-5 py-3.5 text-sekunder max-w-xs">{p.deskripsi}</td>
                    <td className="px-5 py-3.5">
                      <LencanaStatus status={p.aktif ? 'aktif' : 'nonaktif'} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => gantiStatus(p)}
                          className={`rounded-lg p-2 hover:bg-slate-100 ${p.aktif ? 'text-emerald-dark' : 'text-slate-400'}`}
                          aria-label={p.aktif ? 'Nonaktifkan paket' : 'Aktifkan paket'}
                          title={p.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => bukaUbah(p)}
                          className="rounded-lg p-2 text-sekunder hover:bg-slate-100 hover:text-navy"
                          aria-label="Ubah paket"
                          title="Ubah"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setPaketHapus(p)}
                          className="rounded-lg p-2 text-sekunder hover:bg-red-50 hover:text-red-600"
                          aria-label="Hapus paket"
                          title="Hapus"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {bukaFormulir && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/50 px-4 py-8" onClick={() => setBukaFormulir(false)}>
          <div className="kartu w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-navy">{paketUbah ? 'Ubah Paket' : 'Tambah Paket Baru'}</h3>
              <button onClick={() => setBukaFormulir(false)} className="rounded-lg p-1.5 text-sekunder hover:bg-slate-100" aria-label="Tutup">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={kirim} className="mt-4 space-y-4" noValidate>
              <div>
                <label className="label-form">Nama Paket</label>
                <input type="text" className="kolom-form" placeholder="Contoh: Paket Bulanan" value={f.nama}
                  onChange={(e) => setF((s) => ({ ...s, nama: e.target.value }))} />
                {galatField('nama')}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-form">Harga (Rupiah)</label>
                  <input type="number" min="0" step="1000" className="kolom-form" placeholder="Contoh: 150000" value={f.harga}
                    onChange={(e) => setF((s) => ({ ...s, harga: e.target.value }))} />
                  {galatField('harga')}
                  {f.harga && !galat.harga && (
                    <p className="mt-1 text-xs text-emerald-dark">{formatRupiah(Number(f.harga))}</p>
                  )}
                </div>
                <div>
                  <label className="label-form">Durasi (hari)</label>
                  <input type="number" min="1" className="kolom-form" placeholder="Contoh: 30" value={f.durasiHari}
                    onChange={(e) => setF((s) => ({ ...s, durasiHari: e.target.value }))} />
                  {galatField('durasiHari')}
                </div>
              </div>

              <div>
                <label className="label-form">Keterangan</label>
                <textarea rows={3} className="kolom-form resize-none" placeholder="Jelaskan manfaat paket ini" value={f.deskripsi}
                  onChange={(e) => setF((s) => ({ ...s, deskripsi: e.target.value }))} />
                {galatField('deskripsi')}
              </div>

              <label className="flex items-center gap-2 text-sm text-navy">
                <input type="checkbox" checked={f.aktif}
                  onChange={(e) => setF((s) => ({ ...s, aktif: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-emerald focus:ring-emerald" />
                Paket aktif (tampil kepada anggota)
              </label>

              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setBukaFormulir(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-navy hover:bg-slate-50">
                  Batal
                </button>
                <button type="submit" className="tombol-utama" disabled={memproses}>
                  {memproses ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {paketHapus && (
        <DialogKonfirmasi
          judul="Hapus Paket"
          pesan={`Apakah Anda yakin ingin menghapus paket "${paketHapus.nama}"? Tindakan ini tidak dapat dibatalkan.`}
          berjalan={sedangHapus}
          onKonfirmasi={konfirmasiHapus}
          onBatal={() => setPaketHapus(null)}
        />
      )}
    </div>
  );
}
