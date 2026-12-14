import { type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Properti {
  judul: string;
  pesan: string;
  teksKonfirmasi?: string;
  berjalan?: boolean;
  children?: ReactNode;
  onKonfirmasi: () => void;
  onBatal: () => void;
}

export default function DialogKonfirmasi({
  judul,
  pesan,
  teksKonfirmasi = 'Hapus',
  berjalan = false,
  children,
  onKonfirmasi,
  onBatal,
}: Properti) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 px-4" onClick={onBatal}>
      <div className="kartu w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
            <AlertTriangle className="h-5 w-5 text-red-600" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-navy">{judul}</h3>
            <p className="mt-1 text-sm text-sekunder">{pesan}</p>
          </div>
        </div>

        {children}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onBatal}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-navy hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onKonfirmasi}
            disabled={berjalan}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {berjalan ? 'Memproses...' : teksKonfirmasi}
          </button>
        </div>
      </div>
    </div>
  );
}
