import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Package,
  FileText,
  Dumbbell,
  UserPlus,
  ClipboardCheck,
  RefreshCw,
  ShieldCheck,
  History,
  LogOut,
  type LucideIcon,
} from 'lucide-react';
import type { Peran } from '@/tipe/Tipe';

export interface ButirNavigasi {
  label: string;
  ke: string;
  ikon: LucideIcon;
}

export const navigasi: Record<Peran, ButirNavigasi[]> = {
  admin: [
    { label: 'Dasbor', ke: '/admin', ikon: LayoutDashboard },
    { label: 'Data Anggota', ke: '/admin/anggota', ikon: Users },
    { label: 'Paket Membership', ke: '/admin/paket', ikon: Package },
    { label: 'Pembayaran', ke: '/admin/pembayaran', ikon: CreditCard },
    { label: 'Laporan Bulanan', ke: '/admin/laporan', ikon: FileText },
    { label: 'Panduan Latihan', ke: '/admin/panduan', ikon: Dumbbell },
  ],
  staf: [
    { label: 'Dasbor', ke: '/staf', ikon: LayoutDashboard },
    { label: 'Pendaftaran Anggota', ke: '/staf/pendaftaran', ikon: UserPlus },
    { label: 'Verifikasi Pembayaran', ke: '/staf/verifikasi', ikon: ShieldCheck },
    { label: 'Presensi Harian', ke: '/staf/presensi', ikon: ClipboardCheck },
    { label: 'Panduan Latihan', ke: '/staf/panduan', ikon: Dumbbell },
  ],
  anggota: [
    { label: 'Dasbor', ke: '/anggota', ikon: LayoutDashboard },
    { label: 'Info Paket', ke: '/anggota/paket', ikon: Package },
    { label: 'Perpanjang Keanggotaan', ke: '/anggota/perpanjang', ikon: RefreshCw },
    { label: 'Status Keanggotaan', ke: '/anggota/status', ikon: ShieldCheck },
    { label: 'Riwayat Pembayaran', ke: '/anggota/pembayaran', ikon: History },
    { label: 'Riwayat Kunjungan', ke: '/anggota/kunjungan', ikon: ClipboardCheck },
    { label: 'Panduan Latihan', ke: '/anggota/panduan', ikon: Dumbbell },
  ],
};

const butirKeluar: ButirNavigasi = { label: 'Keluar', ke: '/keluar', ikon: LogOut };

interface PropertiSidebar {
  peran: Peran;
  terbuka: boolean;
  tutup: () => void;
}

export default function Sidebar({ peran, terbuka, tutup }: PropertiSidebar) {
  const butir = navigasi[peran];

  return (
    <>
      {terbuka && (
        <div
          className="fixed inset-0 z-30 bg-navy/50 lg:hidden"
          onClick={tutup}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy text-white transition-transform duration-300 lg:static lg:translate-x-0 ${
          terbuka ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald">
            <Dumbbell className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-base font-bold leading-tight tracking-wide">FOR GYM</p>
            <p className="text-[11px] leading-tight text-slate-400">Sistem Manajemen Gym</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {butir.map((b) => (
              <li key={b.ke}>
                <NavLink
                  to={b.ke}
                  onClick={tutup}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald text-white'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <b.ikon className="h-5 w-5 shrink-0" />
                  {b.label}
                </NavLink>
              </li>
            ))}
            <li className="pt-16">
              <NavLink
                to="/keluar"
                onClick={tutup}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-red-500/20 hover:text-red-300"
              >
                <butirKeluar.ikon className="h-5 w-5 shrink-0" />
                {butirKeluar.label}
              </NavLink>
            </li>
          </ul>
        </nav>
      </aside>
    </>
  );
}
