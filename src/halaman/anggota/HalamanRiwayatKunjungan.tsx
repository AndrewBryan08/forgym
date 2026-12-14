import { useEffect, useState } from 'react';
import { ClipboardCheck, AlertCircle, RefreshCcw, Clock, CalendarDays, MapPin } from 'lucide-react';
import { formatTanggal } from '@/utils/formatTanggal';
import { gunakanAuth } from '@/konteks/KonteksAuth';
import { ambilKunjunganMilikSendiri, type BarisKunjungan } from '@/lib/ModelRiwayatAnggota';

function teksWaktuPenuh(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(iso));
}

export default function HalamanRiwayatKunjungan() {
  const { pengguna } = gunakanAuth();
  const [daftar, setDaftar] = useState<BarisKunjungan[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [dipilih, setDipilih] = useState<BarisKunjungan | null>(null);

  const muat = async () => {
    if (!pengguna) return;
    try {
      const data = await ambilKunjunganMilikSendiri(pengguna.id);
      setDaftar(data);
      setKesalahan(null);
    } catch {
      setKesalahan('Gagal memuat riwayat kunjungan. Silakan muat ulang halaman.');
    } finally {
      setMemuat(false);
    }
  };

  useEffect(() => {
    muat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
            <ClipboardCheck className="h-5 w-5 text-emerald-dark" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy">Riwayat Kunjungan</h2>
            <p className="text-sm text-sekunder">Seluruh kunjungan (presensi) milik Anda di FOR GYM.</p>
          </div>
        </div>
        <button onClick={muat} className="self-start rounded-lg p-2 text-sekunder hover:bg-slate-100" aria-label="Muat ulang">
          <RefreshCcw className="h-4 w-4" />
        </button>
      </div>

      <div className="kartu">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-navy">Daftar Kunjungan ({daftar.length})</h3>
          <p className="mt-0.5 text-xs text-sekunder">Pilih salah satu kunjungan untuk melihat rincian presensi.</p>
        </div>
        {memuat ? (
          <p className="px-5 py-10 text-center text-sm text-sekunder">Memuat riwayat kunjungan...</p>
        ) : daftar.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <CalendarDays className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-sekunder">Anda belum memiliki kunjungan tercatat. Lakukan presensi di staf saat datang berlatih.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-sekunder">
                  <th className="px-5 py-3 font-medium">Tanggal Kunjungan</th>
                  <th className="px-5 py-3 font-medium">Jam Masuk</th>
                </tr>
              </thead>
              <tbody>
                {daftar.map((k) => (
                  <tr
                    key={k.id}
                    onClick={() => setDipilih(k)}
                    className="cursor-pointer border-b border-slate-50 last:border-0 hover:bg-slate-50"
                  >
                    <td className="px-5 py-3.5 font-medium text-navy">{formatTanggal(k.tanggal)}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-dark">
                        <Clock className="h-4 w-4" />
                        {k.waktu_masuk} WIB
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {dipilih && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 px-4" onClick={() => setDipilih(null)}>
          <div className="kartu w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald/10">
                <MapPin className="h-5 w-5 text-emerald-dark" />
              </div>
              <h3 className="text-base font-bold text-navy">Rincian Presensi</h3>
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-sekunder">Tanggal Kunjungan</dt>
                <dd className="text-right font-medium text-navy">{formatTanggal(dipilih.tanggal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sekunder">Jam Masuk</dt>
                <dd className="text-right font-semibold text-emerald-dark">{dipilih.waktu_masuk} WIB</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sekunder">Dicatat Pada</dt>
                <dd className="text-right font-medium text-navy">{teksWaktuPenuh(dipilih.dibuat_pada)}</dd>
              </div>
            </dl>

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
