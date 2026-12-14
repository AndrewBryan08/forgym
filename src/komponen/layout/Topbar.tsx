import { useState, useRef, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Menu, Bell, ChevronDown, User } from 'lucide-react';
import { gunakanAuth } from '@/konteks/KonteksAuth';
import { ambilNotifikasi, type BarisNotifikasi } from '@/lib/KueriDb';

function namaHalaman(jalur: string): string {
  const bagian = jalur.split('/').filter(Boolean);
  if (bagian.length <= 1) return 'Dasbor';
  const peta: Record<string, string> = {
    anggota: 'Data Anggota',
    paket: 'Paket Membership',
    pembayaran: 'Pembayaran',
    laporan: 'Laporan Bulanan',
    panduan: 'Panduan Latihan',
    pendaftaran: 'Pendaftaran Anggota',
    verifikasi: 'Verifikasi Pembayaran',
    presensi: 'Presensi Harian',
    perpanjang: 'Perpanjang Keanggotaan',
    status: 'Status Keanggotaan',
    kunjungan: 'Riwayat Kunjungan',
  };
  return peta[bagian[1]] ?? 'Dasbor';
}

function formatTanggalPendek(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export default function Topbar({ bukaSidebar }: { bukaSidebar: () => void }) {
  const { pengguna } = gunakanAuth();
  const lokasi = useLocation();
  const [bukaNotif, setBukaNotif] = useState(false);
  const [bukaProfil, setBukaProfil] = useState(false);
  const [notifikasi, setNotifikasi] = useState<BarisNotifikasi[]>([]);
  const acuan = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ambilNotifikasi()
      .then(setNotifikasi)
      .catch(() => setNotifikasi([]));
  }, []);

  useEffect(() => {
    const klik = (e: MouseEvent) => {
      if (acuan.current && !acuan.current.contains(e.target as Node)) {
        setBukaNotif(false);
        setBukaProfil(false);
      }
    };
    document.addEventListener('mousedown', klik);
    return () => document.removeEventListener('mousedown', klik);
  }, []);

  const belumDibaca = notifikasi.filter((n) => !n.dibaca).length;
  const nama = namaHalaman(lokasi.pathname);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 lg:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={bukaSidebar}
          className="rounded-lg p-2 text-navy hover:bg-slate-100 lg:hidden"
          aria-label="Buka menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="text-[11px] text-sekunder truncate">
            Beranda <span className="mx-1">/</span> {nama}
          </p>
          <h1 className="text-base lg:text-lg font-bold text-navy truncate leading-tight">{nama}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2" ref={acuan}>
        <div className="relative">
          <button
            onClick={() => { setBukaNotif(!bukaNotif); setBukaProfil(false); }}
            className="relative rounded-lg p-2 text-navy hover:bg-slate-100"
            aria-label="Notifikasi"
          >
            <Bell className="h-5 w-5" />
            {belumDibaca > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                {belumDibaca}
              </span>
            )}
          </button>
          {bukaNotif && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-lg">
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="text-sm font-semibold text-navy">Notifikasi</p>
              </div>
              <ul className="max-h-80 overflow-y-auto">
                {notifikasi.length === 0 && (
                  <li className="px-4 py-6 text-center text-sm text-sekunder">Belum ada notifikasi.</li>
                )}
                {notifikasi.map((n) => (
                  <li key={n.id} className={`border-b border-slate-50 px-4 py-3 ${!n.dibaca ? 'bg-emerald/5' : ''}`}>
                    <p className="text-sm font-medium text-navy">{n.judul}</p>
                    <p className="text-xs text-sekunder mt-0.5">{n.pesan}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{formatTanggalPendek(n.dibuat_pada)}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => { setBukaProfil(!bukaProfil); setBukaNotif(false); }}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-100"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-white">
              <User className="h-4 w-4" />
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-sm font-semibold text-navy leading-tight">{pengguna?.namaLengkap}</p>
              <p className="text-[11px] text-sekunder leading-tight capitalize">{pengguna?.peran}</p>
            </div>
            <ChevronDown className="h-4 w-4 text-sekunder" />
          </button>
          {bukaProfil && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white shadow-lg p-2">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-sm font-semibold text-navy">{pengguna?.namaLengkap}</p>
                <p className="text-xs text-sekunder">@{pengguna?.namaPengguna}</p>
              </div>
              <Link to="/keluar" className="mt-1 block rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                Keluar
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
