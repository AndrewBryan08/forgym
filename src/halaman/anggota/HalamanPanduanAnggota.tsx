import { useEffect, useMemo, useState } from 'react';
import { Dumbbell, AlertCircle, RefreshCcw, ListOrdered, Gauge, X, Search } from 'lucide-react';
import { ambilPanduanAktif, type BarisPanduan } from '@/lib/ModelPanduan';

const warnaTingkat: Record<string, string> = {
  Pemula: 'bg-emerald/10 text-emerald-dark',
  Menengah: 'bg-amber-100 text-amber-700',
  Mahir: 'bg-red-100 text-red-600',
};

function daftarLangkah(langkah: string): string[] {
  return langkah
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

export default function HalamanPanduanAnggota() {
  const [daftar, setDaftar] = useState<BarisPanduan[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [kataCari, setKataCari] = useState('');
  const [dipilih, setDipilih] = useState<BarisPanduan | null>(null);

  const muat = async () => {
    try {
      const data = await ambilPanduanAktif();
      setDaftar(data);
      setKesalahan(null);
    } catch {
      setKesalahan('Gagal memuat panduan latihan. Silakan muat ulang halaman.');
    } finally {
      setMemuat(false);
    }
  };

  useEffect(() => {
    muat();
  }, []);

  const terfilter = useMemo(() => {
    const kata = kataCari.trim().toLowerCase();
    if (!kata) return daftar;
    return daftar.filter(
      (p) =>
        p.judul.toLowerCase().includes(kata) ||
        p.kategori.toLowerCase().includes(kata) ||
        p.tingkat.toLowerCase().includes(kata)
    );
  }, [daftar, kataCari]);

  return (
    <div className="space-y-4">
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
            <h2 className="text-base font-bold text-navy">Panduan Latihan</h2>
            <p className="text-sm text-sekunder">Panduan latihan aktif untuk mendampingi sesi gym Anda.</p>
          </div>
        </div>
        <button onClick={muat} className="self-start rounded-lg p-2 text-sekunder hover:bg-slate-100" aria-label="Muat ulang">
          <RefreshCcw className="h-4 w-4" />
        </button>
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

      {memuat ? (
        <p className="text-sm text-sekunder">Memuat panduan latihan...</p>
      ) : terfilter.length === 0 ? (
        <div className="kartu flex flex-col items-center gap-2 px-5 py-12 text-center">
          <Dumbbell className="h-8 w-8 text-slate-300" />
          <p className="text-sm text-sekunder">Belum ada panduan latihan yang tersedia saat ini.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {terfilter.map((p) => (
            <div key={p.id} className="kartu flex flex-col p-6 transition-shadow hover:shadow-md">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge bg-navy/5 text-navy">{p.kategori}</span>
                <span className={`badge ${warnaTingkat[p.tingkat] ?? 'bg-slate-100 text-sekunder'}`}>{p.tingkat}</span>
              </div>
              <h3 className="mt-3 text-lg font-bold leading-snug text-navy">{p.judul}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-sekunder">
                {p.deskripsi.length > 120 ? `${p.deskripsi.slice(0, 120)}...` : p.deskripsi}
              </p>
              <button onClick={() => setDipilih(p)} className="tombol-utama mt-5 w-full">
                Lihat Detail
              </button>
            </div>
          ))}
        </div>
      )}

      {dipilih && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/50 px-4 py-8" onClick={() => setDipilih(null)}>
          <div className="kartu w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge bg-navy/5 text-navy">{dipilih.kategori}</span>
                  <span className={`badge ${warnaTingkat[dipilih.tingkat] ?? 'bg-slate-100 text-sekunder'}`}>{dipilih.tingkat}</span>
                </div>
                <h3 className="mt-2 text-xl font-bold text-navy">{dipilih.judul}</h3>
              </div>
              <button type="button" onClick={() => setDipilih(null)} className="rounded-lg p-1.5 text-sekunder hover:bg-slate-100" aria-label="Tutup">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5">
              <h4 className="text-sm font-bold uppercase tracking-wide text-sekunder">Deskripsi Lengkap</h4>
              <p className="mt-2 text-sm leading-relaxed text-navy">{dipilih.deskripsi}</p>
            </div>

            <div className="mt-5 flex items-center gap-2">
              <Gauge className="h-4 w-4 text-emerald-dark" />
              <span className="text-sm text-sekunder">Tingkat kesulitan:</span>
              <span className={`badge ${warnaTingkat[dipilih.tingkat] ?? 'bg-slate-100 text-sekunder'}`}>{dipilih.tingkat}</span>
            </div>

            <div className="mt-5">
              <h4 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-sekunder">
                <ListOrdered className="h-4 w-4" /> Langkah-Langkah Latihan
              </h4>
              <ol className="mt-3 space-y-2">
                {daftarLangkah(dipilih.langkah).map((l, i) => (
                  <li key={i} className="flex items-start gap-3 rounded-lg bg-slate-50 px-4 py-3 text-sm text-navy">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald/10 text-xs font-bold text-emerald-dark">
                      {i + 1}
                    </span>
                    {l}
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setDipilih(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-navy hover:bg-slate-50"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
