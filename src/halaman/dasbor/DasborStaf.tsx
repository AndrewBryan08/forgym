import { useEffect, useState } from 'react';
import { UserPlus, ShieldCheck, ClipboardCheck, Users, AlertCircle } from 'lucide-react';
import KartuStatistik from '@/komponen/ui/KartuStatistik';
import LencanaStatus from '@/komponen/ui/LencanaStatus';
import { formatTanggal } from '@/utils/formatTanggal';
import { formatRupiah } from '@/utils/formatRupiah';
import {
  ambilPembayaranDenganRelasi,
  ambilPresensiDenganNama,
  type BarisPembayaran,
  type BarisPresensi,
} from '@/lib/KueriDb';

export default function DasborStaf() {
  const [pembayaran, setPembayaran] = useState<BarisPembayaran[]>([]);
  const [presensi, setPresensi] = useState<BarisPresensi[]>([]);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    const muat = async () => {
      try {
        const [dataPembayaran, dataPresensi] = await Promise.all([
          ambilPembayaranDenganRelasi(),
          ambilPresensiDenganNama(5),
        ]);
        setPembayaran(dataPembayaran);
        setPresensi(dataPresensi);
        setKesalahan(null);
      } catch {
        setKesalahan('Gagal memuat data dasbor. Silakan muat ulang halaman.');
      } finally {
        setMemuat(false);
      }
    };
    muat();
  }, []);

  const menunggu = pembayaran.filter((t) => t.status === 'menunggu').length;
  const hariIni = presensi.filter((k) => k.tanggal === new Date().toISOString().slice(0, 10)).length;

  if (memuat) {
    return <p className="text-sm text-sekunder">Memuat dasbor...</p>;
  }

  return (
    <div className="space-y-6">
      {kesalahan && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {kesalahan}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KartuStatistik judul="Kehadiran Hari Ini" nilai={String(hariIni)} ikon={ClipboardCheck} warnaKelas="bg-emerald/10 text-emerald-dark" />
        <KartuStatistik judul="Menunggu Verifikasi" nilai={String(menunggu)} ikon={ShieldCheck} warnaKelas="bg-amber-100 text-amber-600" catatan="Pembayaran perlu diperiksa" />
        <KartuStatistik judul="Total Transaksi" nilai={String(pembayaran.length)} ikon={UserPlus} warnaKelas="bg-sky-100 text-sky-600" />
        <KartuStatistik judul="Kunjungan Terakhir" nilai={String(presensi.length)} ikon={Users} warnaKelas="bg-violet-100 text-violet-600" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="kartu">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-navy">Presensi Terakhir</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-sekunder">
                  <th className="px-5 py-3 font-medium">Nama Anggota</th>
                  <th className="px-5 py-3 font-medium">Tanggal</th>
                  <th className="px-5 py-3 font-medium">Waktu Masuk</th>
                </tr>
              </thead>
              <tbody>
                {presensi.map((k) => (
                  <tr key={k.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-medium text-navy">{k.pengguna?.nama_lengkap ?? '-'}</td>
                    <td className="px-5 py-3.5 text-sekunder">{formatTanggal(k.tanggal)}</td>
                    <td className="px-5 py-3.5 text-sekunder">{k.waktu_masuk} WIB</td>
                  </tr>
                ))}
                {presensi.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-sekunder">Belum ada presensi.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="kartu">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-navy">Pembayaran Terbaru</h2>
          </div>
          {pembayaran.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-sekunder">Belum ada pembayaran.</p>
          ) : (
            <ul className="divide-y divide-slate-50">
              {pembayaran.slice(0, 5).map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-navy">{t.pengguna?.nama_lengkap ?? '-'}</p>
                    <p className="text-xs text-sekunder">{t.paket?.nama ?? '-'} · {formatTanggal(t.tanggal)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-navy">{formatRupiah(t.jumlah)}</p>
                    <LencanaStatus status={t.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
