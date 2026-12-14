import { useEffect, useState } from 'react';
import { Users, CreditCard, Package, TrendingUp, AlertCircle } from 'lucide-react';
import KartuStatistik from '@/komponen/ui/KartuStatistik';
import LencanaStatus from '@/komponen/ui/LencanaStatus';
import { formatRupiah } from '@/utils/formatRupiah';
import { formatTanggal } from '@/utils/formatTanggal';
import { supabase } from '@/lib/supabase';
import {
  ambilPembayaranDenganRelasi,
  ambilPresensiDenganNama,
  type BarisPembayaran,
  type BarisPresensi,
} from '@/lib/KueriDb';

export default function DasborAdmin() {
  const [jumlahAnggota, setJumlahAnggota] = useState<number | null>(null);
  const [jumlahAktif, setJumlahAktif] = useState<number | null>(null);
  const [pembayaran, setPembayaran] = useState<BarisPembayaran[]>([]);
  const [presensi, setPresensi] = useState<BarisPresensi[]>([]);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    const muat = async () => {
      try {
        const [dataPembayaran, dataPresensi, hitungSemua, hitungAktif] = await Promise.all([
          ambilPembayaranDenganRelasi(),
          ambilPresensiDenganNama(5),
          supabase.from('pengguna').select('id', { count: 'exact', head: true }).eq('peran', 'anggota'),
          supabase
            .from('pengguna')
            .select('id', { count: 'exact', head: true })
            .eq('peran', 'anggota')
            .eq('status_keanggotaan', 'aktif'),
        ]);
        setPembayaran(dataPembayaran);
        setPresensi(dataPresensi);
        setJumlahAnggota(hitungSemua.count);
        setJumlahAktif(hitungAktif.count);
        setKesalahan(null);
      } catch {
        setKesalahan('Gagal memuat data dasbor. Silakan muat ulang halaman.');
      } finally {
        setMemuat(false);
      }
    };
    muat();
  }, []);

  const pendapatanBulanIni = pembayaran
    .filter((t) => t.status === 'aktif' && t.tanggal.startsWith(new Date().toISOString().slice(0, 7)))
    .reduce((j, t) => j + t.jumlah, 0);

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
        <KartuStatistik judul="Total Anggota" nilai={String(jumlahAnggota ?? '-')} ikon={Users} warnaKelas="bg-emerald/10 text-emerald-dark" />
        <KartuStatistik judul="Anggota Aktif" nilai={String(jumlahAktif ?? '-')} ikon={Users} warnaKelas="bg-sky-100 text-sky-600" />
        <KartuStatistik judul="Pendapatan Bulan Ini" nilai={formatRupiah(pendapatanBulanIni)} ikon={CreditCard} warnaKelas="bg-amber-100 text-amber-600" />
        <KartuStatistik judul="Kehadiran Terakhir" nilai={String(presensi.length)} ikon={TrendingUp} warnaKelas="bg-violet-100 text-violet-600" catatan="Kunjungan tercatat terbaru" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="kartu xl:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-navy">Transaksi Terbaru</h2>
            <span className="text-xs text-sekunder">{pembayaran.length} transaksi</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-sekunder">
                  <th className="px-5 py-3 font-medium">Nama Anggota</th>
                  <th className="px-5 py-3 font-medium">Paket</th>
                  <th className="px-5 py-3 font-medium">Jumlah</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {pembayaran.slice(0, 5).map((t) => (
                  <tr key={t.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-medium text-navy">{t.pengguna?.nama_lengkap ?? '-'}</td>
                    <td className="px-5 py-3.5 text-sekunder">{t.paket?.nama ?? '-'}</td>
                    <td className="px-5 py-3.5 text-sekunder">{formatRupiah(t.jumlah)}</td>
                    <td className="px-5 py-3.5"><LencanaStatus status={t.status} /></td>
                  </tr>
                ))}
                {pembayaran.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-sekunder">Belum ada transaksi.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="kartu xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-navy">Kunjungan Terakhir</h2>
            <Package className="h-4 w-4 text-sekunder" />
          </div>
          {presensi.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-sekunder">Belum ada kunjungan tercatat.</p>
          ) : (
            <ul className="divide-y divide-slate-50">
              {presensi.map((k) => (
                <li key={k.id} className="flex items-center justify-between px-5 py-4">
                  <div>
                    <p className="text-sm font-medium text-navy">{k.pengguna?.nama_lengkap ?? '-'}</p>
                    <p className="text-xs text-sekunder">{formatTanggal(k.tanggal)}</p>
                  </div>
                  <p className="text-sm text-sekunder">{k.waktu_masuk} WIB</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
