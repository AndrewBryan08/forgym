import { useEffect, useState, type FormEvent } from 'react';
import {
  Dumbbell, Search, AlertCircle, CheckCircle2, Plus, Pencil, Trash2, Power, RefreshCcw, X,
} from 'lucide-react';
import DialogKonfirmasi from '@/komponen/ui/DialogKonfirmasi';
import {
  ambilSemuaPanduan,
  tambahPanduan,
  ubahPanduan,
  hapusPanduan,
  ubahStatusPanduan,
  type BarisPanduan,
  type DataFormulirPanduan,
} from '@/lib/ModelPanduan';

const TINGKATAN: Array<'Pemula' | 'Menengah' | 'Mahir'> = ['Pemula', 'Menengah', 'Mahir'];

const warnaTingkat: Record<string, string> = {
  Pemula: 'bg-emerald/10 text-emerald-dark',
  Menengah: 'bg-amber-100 text-amber-700',
  Mahir: 'bg-red-100 text-red-600',
};

interface IsiFormulir {
  judul: string;
  kategori: string;
  tingkat: 'Pemula' | 'Menengah' | 'Mahir';
  deskripsi: string;
  langkah: string;
  aktif: boolean;
}

const formulirKosong: IsiFormulir = {
  judul: '',
  kategori: '',
  tingkat: 'Pemula',
  deskripsi: '',
  langkah: '',
  aktif: true,
};

export default function HalamanKelolaPanduan() {
  const [daftar, setDaftar] = useState<BarisPanduan[]>([]);
  const [kataCari, setKataCari] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [pesanSukses, setPesanSukses] = useState<string | null>(null);

  const [formulirTerbuka, setFormulirTerbuka] = useState(false);
  const [sedangUbah, setSedangUbah] = useState<BarisPanduan | null>(null);
  const [isi, setIsi] = useState<IsiFormulir>(formulirKosong);
  const [menyimpan, setMenyimpan] = useState(false);
  const [galatFormulir, setGalatFormulir] = useState<string | null>(null);

  const [hapusTarget, setHapusTarget] = useState<BarisPanduan | null>(null);
  const [menghapus, setMenghapus] = useState(false);

  const tampilPesan = (pesan: string) => {
    setPesanSukses(pesan);
    setTimeout(() => setPesanSukses(null), 5000);
  };

  const muat = async () => {
    try {
      const data = await ambilSemuaPanduan();
      setDaftar(data);
      setKesalahan(null);
    } catch {
      setKesalahan('Gagal memuat data panduan. Silakan muat ulang halaman.');
    } finally {
      setMemuat(false);
    }
  };

  useEffect(() => {
    muat();
  }, []);

  const bukaTambah = () => {
    setSedangUbah(null);
    setIsi(formulirKosong);
    setGalatFormulir(null);
    setFormulirTerbuka(true);
  };

  const bukaUbah = (p: BarisPanduan) => {
    setSedangUbah(p);
    setIsi({
      judul: p.judul,
      kategori: p.kategori,
      tingkat: p.tingkat,
      deskripsi: p.deskripsi,
      langkah: p.langkah,
      aktif: p.aktif,
    });
    setGalatFormulir(null);
    setFormulirTerbuka(true);
  };

  const simpan = async (e: FormEvent) => {
    e.preventDefault();
    if (!isi.judul.trim() || !isi.kategori.trim() || !isi.deskripsi.trim() || !isi.langkah.trim()) {
      setGalatFormulir('Judul, kategori, deskripsi, dan langkah latihan wajib diisi.');
      return;
    }
    setMenyimpan(true);
    try {
      const data: DataFormulirPanduan = {
        judul: isi.judul.trim(),
        kategori: isi.kategori.trim(),
        tingkat: isi.tingkat,
        deskripsi: isi.deskripsi.trim(),
        langkah: isi.langkah.trim(),
        aktif: isi.aktif,
      };
      if (sedangUbah) {
        await ubahPanduan(sedangUbah.id, data);
        tampilPesan(`Panduan "${data.judul}" berhasil diubah.`);
      } else {
        await tambahPanduan(data);
        tampilPesan(`Panduan "${data.judul}" berhasil ditambahkan.`);
      }
      setFormulirTerbuka(false);
      await muat();
    } catch {
      setGalatFormulir('Gagal menyimpan panduan. Silakan coba lagi.');
    } finally {
      setMenyimpan(false);
    }
  };

  const konfirmasiHapus = async () => {
    if (!hapusTarget) return;
    setMenghapus(true);
    try {
      await hapusPanduan(hapusTarget.id);
      tampilPesan(`Panduan "${hapusTarget.judul}" berhasil dihapus.`);
      setHapusTarget(null);
      await muat();
    } catch {
      setKesalahan('Gagal menghapus panduan. Silakan coba lagi.');
      setHapusTarget(null);
    } finally {
      setMenghapus(false);
    }
  };

  const alihkanStatus = async (p: BarisPanduan) => {
    try {
      await ubahStatusPanduan(p.id, !p.aktif);
      tampilPesan(`Panduan "${p.judul}" ${p.aktif ? 'dinonaktifkan' : 'diaktifkan'}.`);
      await muat();
    } catch {
      setKesalahan('Gagal mengubah status panduan. Silakan coba lagi.');
    }
  };

  const terfilter = daftar.filter((p) => {
    const kata = kataCari.trim().toLowerCase();
    if (!kata) return true;
    return (
      p.judul.toLowerCase().includes(kata) ||
      p.kategori.toLowerCase().includes(kata) ||
      p.tingkat.toLowerCase().includes(kata)
    );
  });

  return (
    <div className="space-y-4">
      {pesanSukses && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald/10 px-4 py-3 text-sm font-medium text-emerald-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {pesanSukses}
        </div>
      )}
      {kesalahan && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {kesalahan}
        </div>
      )}

      <div className="kartu flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald/10">
            <Dumbbell className="h-5 w-5 text-emerald-dark" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy">Kelola Panduan Latihan</h2>
            <p className="text-sm text-sekunder">Tambah, ubah, hapus, aktifkan/nonaktifkan panduan latihan.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button onClick={muat} className="rounded-lg p-2 text-sekunder hover:bg-slate-100" aria-label="Muat ulang">
            <RefreshCcw className="h-4 w-4" />
          </button>
          <button onClick={bukaTambah} className="tombol-utama px-4 py-2 text-sm">
            <Plus className="h-4 w-4" /> Tambah Panduan
          </button>
        </div>
      </div>

      <div className="kartu p-4 sm:p-5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            className="kolom-form pl-9"
            placeholder="Cari judul, kategori, atau tingkat latihan..."
            value={kataCari}
            onChange={(e) => setKataCari(e.target.value)}
          />
        </div>
      </div>

      <div className="kartu">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-navy">Daftar Panduan ({terfilter.length})</h3>
        </div>
        {memuat ? (
          <p className="px-5 py-10 text-center text-sm text-sekunder">Memuat data panduan...</p>
        ) : terfilter.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <Dumbbell className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-sekunder">Tidak ada panduan yang cocok dengan pencarian.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-sekunder">
                  <th className="px-5 py-3 font-medium">Judul</th>
                  <th className="px-5 py-3 font-medium">Kategori</th>
                  <th className="px-5 py-3 font-medium">Tingkat</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {terfilter.map((p) => (
                  <tr key={p.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-navy">{p.judul}</p>
                      <p className="max-w-xs truncate text-xs text-sekunder">{p.deskripsi}</p>
                    </td>
                    <td className="px-5 py-3.5 text-sekunder">{p.kategori}</td>
                    <td className="px-5 py-3.5">
                      <span className={`badge ${warnaTingkat[p.tingkat] ?? 'bg-slate-100 text-sekunder'}`}>{p.tingkat}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      {p.aktif ? (
                        <span className="badge bg-emerald/10 text-emerald-dark">Aktif</span>
                      ) : (
                        <span className="badge bg-red-100 text-red-600">Nonaktif</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => alihkanStatus(p)}
                          className={`rounded-lg p-2 transition-colors ${
                            p.aktif
                              ? 'text-amber-600 hover:bg-amber-50'
                              : 'text-emerald-dark hover:bg-emerald/10'
                          }`}
                          title={p.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => bukaUbah(p)}
                          className="rounded-lg p-2 text-navy hover:bg-slate-100"
                          title="Ubah"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setHapusTarget(p)}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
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

      {formulirTerbuka && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/50 px-4 py-8" onClick={() => setFormulirTerbuka(false)}>
          <form
            onSubmit={simpan}
            className="kartu w-full max-w-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-navy">
                  {sedangUbah ? 'Ubah Panduan' : 'Tambah Panduan'}
                </h3>
                <p className="mt-0.5 text-xs text-sekunder">Lengkapi data panduan latihan di bawah ini.</p>
              </div>
              <button type="button" onClick={() => setFormulirTerbuka(false)} className="rounded-lg p-1.5 text-sekunder hover:bg-slate-100" aria-label="Tutup">
                <X className="h-4 w-4" />
              </button>
            </div>

            {galatFormulir && (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {galatFormulir}
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <label className="label-formulir">Judul Panduan</label>
                <input
                  type="text"
                  className="kolom-form"
                  value={isi.judul}
                  onChange={(e) => setIsi({ ...isi, judul: e.target.value })}
                  placeholder="cth. Latihan Kekuatan Dasar"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-formulir">Kategori Latihan</label>
                  <input
                    type="text"
                    className="kolom-form"
                    value={isi.kategori}
                    onChange={(e) => setIsi({ ...isi, kategori: e.target.value })}
                    placeholder="cth. Kekuatan, Kardio, Peregangan"
                  />
                </div>
                <div>
                  <label className="label-formulir">Tingkat Latihan</label>
                  <select
                    className="kolom-form"
                    value={isi.tingkat}
                    onChange={(e) => setIsi({ ...isi, tingkat: e.target.value as IsiFormulir['tingkat'] })}
                  >
                    {TINGKATAN.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="label-formulir">Deskripsi</label>
                <textarea
                  className="kolom-form min-h-20"
                  value={isi.deskripsi}
                  onChange={(e) => setIsi({ ...isi, deskripsi: e.target.value })}
                  placeholder="Jelaskan manfaat dan tujuan panduan ini..."
                />
              </div>
              <div>
                <label className="label-formulir">Langkah Latihan (satu langkah per baris)</label>
                <textarea
                  className="kolom-form min-h-32"
                  value={isi.langkah}
                  onChange={(e) => setIsi({ ...isi, langkah: e.target.value })}
                  placeholder={'cth.\nPemanasan 5 menit.\nSquat 3 set x 12 pengulangan.'}
                />
              </div>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg bg-slate-50 px-4 py-3">
                <input
                  type="checkbox"
                  checked={isi.aktif}
                  onChange={(e) => setIsi({ ...isi, aktif: e.target.checked })}
                  className="h-4 w-4 accent-emerald-500"
                />
                <span className="text-sm font-medium text-navy">Status aktif (tampil untuk anggota)</span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setFormulirTerbuka(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-navy hover:bg-slate-50"
              >
                Batal
              </button>
              <button type="submit" disabled={menyimpan} className="tombol-utama px-4 py-2 text-sm">
                {menyimpan ? 'Menyimpan...' : sedangUbah ? 'Simpan Perubahan' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {hapusTarget && (
        <DialogKonfirmasi
          judul="Hapus Panduan?"
          pesan={`Panduan "${hapusTarget.judul}" akan dihapus permanen dan tidak dapat dikembalikan.`}
          teksKonfirmasi="Ya, Hapus"
          berjalan={menghapus}
          onKonfirmasi={konfirmasiHapus}
          onBatal={() => setHapusTarget(null)}
        />
      )}
    </div>
  );
}
