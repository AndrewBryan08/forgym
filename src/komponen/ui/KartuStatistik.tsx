import type { LucideIcon } from 'lucide-react';

interface Properti {
  judul: string;
  nilai: string;
  ikon: LucideIcon;
  warnaKelas: string;
  catatan?: string;
}

export default function KartuStatistik({ judul, nilai, ikon: Ikon, warnaKelas, catatan }: Properti) {
  return (
    <div className="kartu p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-sekunder">{judul}</p>
          <p className="mt-2 text-2xl font-bold text-navy">{nilai}</p>
          {catatan && <p className="mt-1 text-xs text-sekunder">{catatan}</p>}
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${warnaKelas}`}>
          <Ikon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
