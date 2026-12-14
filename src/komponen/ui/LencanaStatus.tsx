import type { Pembayaran, Pengguna } from '@/tipe/Tipe';

const peta: Record<string, { label: string; kelas: string }> = {
  aktif: { label: 'Aktif', kelas: 'bg-emerald/10 text-emerald-dark' },
  menunggu: { label: 'Menunggu', kelas: 'bg-amber-100 text-amber-700' },
  ditolak: { label: 'Ditolak', kelas: 'bg-red-100 text-red-600' },
  kedaluwarsa: { label: 'Kedaluwarsa', kelas: 'bg-red-100 text-red-600' },
  nonaktif: { label: 'Nonaktif', kelas: 'bg-red-100 text-red-600' },
};

type Status =
  | Pembayaran['status']
  | NonNullable<Pengguna['statusKeanggotaan']>
  | 'nonaktif';

export default function LencanaStatus({ status }: { status: Status }) {
  const p = peta[status] ?? { label: status, kelas: 'bg-slate-100 text-sekunder' };
  return <span className={`badge ${p.kelas}`}>{p.label}</span>;
}
