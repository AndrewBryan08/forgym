import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck, CreditCard, ShieldCheck, Package, AlertCircle,
  RefreshCw, Clock, CalendarPlus, AlertTriangle,
} from 'lucide-react';
import KartuStatistik from '@/komponen/ui/KartuStatistik';
import LencanaStatus from '@/komponen/ui/LencanaStatus';
import { formatRupiah } from '@/utils/formatRupiah';
import { formatTanggal } from '@/utils/formatTanggal';
import { gunakanAuth } from '@/konteks/KonteksAuth';
import { supabase } from '@/lib/supabase';
import { jalankanPemeriksaanHarian, type BarisPresensiHariIni } from '@/lib/ModelPresensi';
import type { BarisPaket, BarisPembayaran } from '@/lib/KueriDb';

interface InfoKeanggotaan {
  status: 'aktif' | 'menunggu' | 'kedaluwarsa' | null;
  tanggalMulai: string | null;
  tanggalBerakhir: string | null;
  sisaHari: number | null;
}

function zonaJakarta(): Date {
  const s = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta' }).format(new Date());
  return new Date(s);
}

function hitungInfoKeanggotaan(baris: {
  status_keanggotaan: 'aktif' | 'menunggu' | 'kedaluwarsa' | null;
  tanggal_mulai: string | null;
  tanggal_berakhir: string | null;
}): InfoKeanggotaan {
  const hariIni = zonaJakarta();
  hariIni.setHours(0, 0, 0, 0);
  let sisaHari: number | null = null;
  if (baris.tanggal_berakhir) {
    const akhir = new Date(baris.tanggal_berakhir + 'T00:00:00');
    sisaHari = Math.round((akhir.getTime() - hariIni.getTime()) / 86400000);
  }
  return {
    status: baris.status_keanggotaan,
    tanggalMulai: baris.tanggal_mulai,
    tanggalBerakhir: baris.tanggal_berakhir,
    sisaHari,
  };
}

export default function DasborAnggota() {
  const { pengguna } = gunakanAuth();
  const [info, setInfo] = useState<InfoKeanggotaan | null>(null);
  const [paket, setPaket] = useState<BarisPaket | null>(null);
  const [pembayaranSaya, setPembayaranSaya] = useState<BarisPembayaran[]>([]);
  const [kunjunganSaya, setKunjunganSaya] = useState<BarisPresensiHariIni[]>([]);
  const [pengingat, setPengingat] = useState<string | null>(null);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    if (!pengguna) return;
    const muat = async () => {
      try {
        // Pemeriksaan harian: kedaluwarsa otomatis + buat pengingat bila perlu
        try {
          await jalankanPemeriksaanHarian();
        } catch {
          // Penjadwal harian tetap berjalan di basis data; abaikan bila gagal
        }

        const { data: barisSaya, error: galatSaya } = await supabase
          .from('pengguna')
          .select('status_keanggotaan, tanggal_mulai, tanggal_berakhir')
          .eq('id', pengguna.id)
          .maybeSingle();
        if (galatSaya) throw galatSaya;

        const [dataPembayaran, dataPresensi] = await Promise.all([
          supabase
            .from('pembayaran')
            .select('*, paket:paket_id(nama)')
            .eq('pengguna_id', pengguna.id)
            .order('dibuat_pada', { ascending: false }),
          supabase
            .from('presensi')
            .select('id, pengguna_id, tanggal, waktu_masuk')
            .eq('pengguna_id', pengguna.id)
            .order('tanggal', { ascending: false })
            .order('waktu_masuk', { ascending: false })
            .limit(5),
        ]);
        if (dataPembayaran.error) throw dataPembayaran.error;
        if (dataPresensi.error) throw dataPresensi.error;

        setPembayaranSaya((dataPembayaran.data as unknown as BarisPembayaran[]) ?? []);
        setKunjunganSaya((dataPresensi.data as unknown as BarisPresensiHariIni[]) ?? []);

        if (barisSaya) {
          const hasil = hitungInfoKeanggotaan(barisSaya as never);
          setInfo(hasil);

          // Pesan pengingat sesuai kondisi (dihitung dari tanggal sebenarnya)
          if (hasil.status === 'aktif' && hasil.sisaHari !== null) {
            if (hasil.sisaHari < 0) {
              setPengingat('Masa keanggotaan Anda telah kedaluwarsa. Segera lakukan perpanjangan.');
            } else if (hasil.sisaHari <= 7) {
              setPengingat(
                `Keanggotaan Anda akan berakhir dalam ${hasil.sisaHari} hari (${formatTanggal(hasil.tanggalBerakhir!)}). Segera lakukan perpanjangan.`
              );
            }
          } else if (hasil.status === 'kedaluwarsa') {
            setPengingat('Masa keanggotaan Anda telah kedaluwarsa. Segera lakukan perpanjangan.');
          }
        }

        const paketIdRef = pengguna.paketId;
        if (paketIdRef) {
          const { data: dataPaket, error: galatPaket } = await supabase
            .from('paket_membership')
            .select('*')
            .eq('id', paketIdRef)
            .maybeSingle();
          if (galatPaket) throw galatPaket;
          setPaket((dataPaket as unknown as BarisPaket) ?? null);
        }
        setKesalahan(null);
      } catch {
        setKesalahan('Gagal memuat data dasbor. Silakan muat ulang halaman.');
      } finally {
        setMemuat(false);
      }
    };
    muat();
  }, [pengguna]);

  if (memuat) {
    return <p className="text-sm text-sekunder">Memuat dasbor...</p>;
  }

  const warnaSisa = (() => {
    if (!info || info.status !== 'aktif' || info.sisaHari === null) return null;
    if (info.sisaHari <= 7) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-emerald/10 text-emerald-dark border-emerald/20';
  })();

  return (
    <div className="space-y-6">
      {kesalahan && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {kesalahan}
        </div>
      )}

      {pengingat && (
        <div
          className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm font-medium ${
            info?.status === 'aktif' && (info.sisaHari ?? 99) > 7
              ? 'border-emerald/20 bg-emerald/10 text-emerald-dark'
              : 'border-amber-200 bg-amber-50 text-amber-700'
          }`}
        >
          {info?.status === 'aktif' && (info.sisaHari ?? 99) > 7
            ? <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
          {pengingat}
        </div>
      )}

      <div className="kartu flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy">Selamat datang, {pengguna?.namaLengkap}!</h2>
          <p className="mt-1 text-sm text-sekunder">
            Pantau status keanggotaan dan aktivitas latihan Anda di sini.
          </p>
        </div>
        {info?.status && <LencanaStatus status={info.status} />}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KartuStatistik
          judul="Status Keanggotaan"
          nilai={info?.status === 'aktif' ? 'Aktif' : info?.status === 'menunggu' ? 'Menunggu' : 'Kedaluwarsa'}
          ikon={ShieldCheck}
          warnaKelas="bg-emerald/10 text-emerald-dark"
        />
        <KartuStatistik judul="Paket" nilai={paket?.nama ?? 'Belum ada'} ikon={Package} warnaKelas="bg-sky-100 text-sky-600" catatan={paket ? `${paket.durasi_hari} hari` : undefined} />
        <KartuStatistik judul="Total Pembayaran" nilai={formatRupiah(pembayaranSaya.filter((t) => t.status === 'aktif').reduce((j, t) => j + t.jumlah, 0))} ikon={CreditCard} warnaKelas="bg-violet-100 text-violet-600" />
        <KartuStatistik judul="Kunjungan Terakhir" nilai={String(kunjunganSaya.length)} ikon={CalendarCheck} warnaKelas="bg-amber-100 text-amber-600" catatan="5 kunjungan terakhir" />
      </div>

      <div className={`kartu border p-5 ${warnaSisa ?? 'border-slate-200'}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-sekunder">Status</p>
              <p className="mt-1.5">
                {info?.status
                  ? <LencanaStatus status={info.status} />
                  : <span className="text-sm text-sekunder">-</span>}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-sekunder">Tanggal Mulai</p>
              <p className="mt-1 text-sm font-semibold text-navy">
                {info?.tanggalMulai ? formatTanggal(info.tanggalMulai) : '-'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-sekunder">Tanggal Berakhir</p>
              <p className="mt-1 text-sm font-semibold text-navy">
                {info?.tanggalBerakhir ? formatTanggal(info.tanggalBerakhir) : '-'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-sekunder">Sisa Masa Aktif</p>
              <p className={`mt-1 text-sm font-bold ${
                info?.status === 'aktif' && info.sisaHari !== null && info.sisaHari <= 7
                  ? 'text-amber-600'
                  : info?.status === 'aktif'
                    ? 'text-emerald-dark'
                    : 'text-red-600'
              }`}>
                {info?.status === 'aktif' && info.sisaHari !== null
                  ? info.sisaHari >= 0 ? `${info.sisaHari} hari` : 'Kedaluwarsa'
                  : info?.status === 'kedaluwarsa' ? 'Kedaluwarsa' : '-'}
              </p>
            </div>
          </div>
          <Link to="/anggota/perpanjang" className="tombol-utama shrink-0">
            <RefreshCw className="h-4 w-4" />
            Perpanjang Keanggotaan
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="kartu">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-navy">Riwayat Pembayaran</h2>
          </div>
          {pembayaranSaya.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-sekunder">Belum ada pembayaran.</p>
          ) : (
            <ul className="divide-y divide-slate-50">
              {pembayaranSaya.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="text-sm font-medium text-navy">{t.paket?.nama ?? '-'}</p>
                    <p className="text-xs text-sekunder">{formatTanggal(t.tanggal)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-navy">{formatRupiah(t.jumlah)}</p>
                    <LencanaStatus status={t.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="kartu">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-navy">Kunjungan Terakhir</h2>
            <CalendarPlus className="h-4 w-4 text-sekunder" />
          </div>
          {kunjunganSaya.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-sekunder">Belum ada kunjungan tercatat.</p>
          ) : (
            <ul className="divide-y divide-slate-50">
              {kunjunganSaya.map((k) => (
                <li key={k.id} className="flex items-center justify-between px-5 py-4">
                  <p className="text-sm font-medium text-navy">{formatTanggal(k.tanggal)}</p>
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
