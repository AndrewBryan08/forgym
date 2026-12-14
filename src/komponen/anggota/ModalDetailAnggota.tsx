import { X } from 'lucide-react';
import LencanaStatus from '@/komponen/ui/LencanaStatus';
import { formatTanggal } from '@/utils/formatTanggal';
import type { BarisAnggota } from '@/lib/ModelAnggotaPaket';

interface Properti {
  anggota: BarisAnggota;
  onTutup: () => void;
}

export default function ModalDetailAnggota({ anggota, onTutup }: Properti) {
  const baris: { label: string; nilai: string }[] = [
    { label: 'Kode Anggota', nilai: anggota.kode_anggota ?? '-' },
    { label: 'Nama Lengkap', nilai: anggota.nama_lengkap },
    { label: 'Nama Pengguna', nilai: `@${anggota.nama_pengguna}` },
    { label: 'Jenis Kelamin', nilai: anggota.jenis_kelamin },
    { label: 'Tanggal Lahir', nilai: formatTanggal(anggota.tanggal_lahir) },
    { label: 'Nomor Telepon', nilai: anggota.nomor_telepon },
    { label: 'Alamat', nilai: anggota.alamat },
    { label: 'Berlaku Sampai', nilai: anggota.tanggal_berakhir ? formatTanggal(anggota.tanggal_berakhir) : '-' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/50 px-4 py-8" onClick={onTutup}>
      <div className="kartu w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-navy">Detail Anggota</h3>
          <div className="flex items-center gap-3">
            {anggota.status_keanggotaan && <LencanaStatus status={anggota.status_keanggotaan} />}
            <button onClick={onTutup} className="rounded-lg p-1.5 text-sekunder hover:bg-slate-100" aria-label="Tutup">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <dl className="mt-4 divide-y divide-slate-100">
          {baris.map((b) => (
            <div key={b.label} className="flex justify-between gap-4 py-2.5 text-sm">
              <dt className="text-sekunder shrink-0">{b.label}</dt>
              <dd className="text-right font-medium text-navy break-words">{b.nilai}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 flex justify-end">
          <button onClick={onTutup} className="tombol-utama">Tutup</button>
        </div>
      </div>
    </div>
  );
}
