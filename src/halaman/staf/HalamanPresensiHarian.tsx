import { useEffect, useState } from 'react';
import {
  Search, ClipboardCheck, RefreshCcw, AlertCircle, CheckCircle2, Clock, Users,
} from 'lucide-react';
import LencanaStatus from '@/komponen/ui/LencanaStatus';
import DialogKonfirmasi from '@/komponen/ui/DialogKonfirmasi';
import { formatTanggal } from '@/utils/formatTanggal';
import { gunakanAuth } from '@/konteks/KonteksAuth';
import {
  cariAnggotaUntukPresensi,
  ambilPresensiHariIni,
  catatPresensi,
  type BarisAnggotaPresensi,
  type BarisPresensiHariIni,
} from '@/lib/ModelPresensi';

export default function HalamanPresensiHarian() {
  const { pengguna } = gunakanAuth();
  const [kataCari, setKataCari] = useState('');
  const [hasil, setHasil] = useState<BarisAnggotaPresensi[]>([]);
  const [presensiHariIni, setPresensiHariIni] = useState<BarisPresensiHariIni[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [pesanSukses, setPesanSukses] = useState<string | null>(null);
  const [dipilih, setDipilih] = useState<BarisAnggotaPresensi | null>(null);
  const [memproses, setMemproses] = useState(false);

  const tampilPesan = (pesan: string) => {
    setPesanSukses(pesan);
    setTimeout(() => setPesanSukses(null), 5000);
  };

  const muat = async () => {
    try {
      const [daftar, presensi] = await Promise.all([
        cariAnggotaUntukPresensi(kataCari),
        ambilPresensiHariIni(),
      ]);
      setHasil(daftar);
      setPresensiHariIni(presensi);
      setKesalahan(null);
    } catch {
      setKesalahan('Gagal memuat data presensi. Silakan muat ulang halaman.');
    } finally {
      setMemuat(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(muat, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kataCari]);

  const konfirmasiPresensi = async () => {
    if (!dipilih || !pengguna) return;
    setMemproses(true);
    const hasil = await catatPresensi(dipilih.id, pengguna.id);
    setMemproses(false);
    setDipilih(null);
    if (hasil) {
      setKesalahan(hasil);
      return;
    }
    tampilPesan(`Presensi "${dipilih.nama_lengkap}" berhasil dicatat.`);
    await muat();
  };

  const tombolPresensi = (a: BarisAnggotaPresensi) => {
    if (a.status_keanggotaan !== 'aktif') {
      return (
        <button disabled className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-400 cursor-not-allowed">
          Presensi Ditolak
        </button>
      );
    }
    if (a.sudah_presensi_hari_ini) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald/10 px-3 py-2 text-xs font-semibold text-emerald-dark">
          <CheckCircle2 className="h-3.5 w-3.5" /> Sudah Presensi
        </span>
      );
    }
    return (
      <button onClick={() => setDipilih(a)} className="tombol-utama px-3 py-2 text-xs">
        <ClipboardCheck className="h-3.5 w-3.5" /> Catat Presensi
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {pesanSukses && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald/10 px-4 py-3 text-sm font-medium text-emerald-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {pesanSukses}
        </div>
      )}
      {kesalahan && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {kesalahan}
        </div>
      )}

      <div className="kartu p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald/10">
            <ClipboardCheck className="h-5 w-5 text-emerald-dark" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy">Presensi Harian</h2>
            <p className="text-sm text-sekunder">
              Catat kehadiran anggota. {formatTanggal(new Date().toISOString())}
            </p>
          </div>
        </div>
        <button onClick={muat} className="rounded-lg p-2 text-sekunder hover:bg-slate-100 self-start" aria-label="Muat ulang">
          <RefreshCcw className="h-4 w-4" />
        </button>
      </div>

      <div className="kartu p-4 sm:p-5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            className="kolom-form pl-9"
            placeholder="Cari nama atau kode anggota..."
            value={kataCari}
            onChange={(e) => setKataCari(e.target.value)}
          />
        </div>
      </div>

      <div className="kartu">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-navy">Daftar Anggota ({hasil.length})</h3>
          <p className="text-xs text-sekunder mt-0.5">
            Presensi hanya dapat dicatat untuk anggota aktif dengan masa berlaku belum kedaluwarsa dan belum presensi hari ini.
          </p>
        </div>
        {memuat ? (
          <p className="px-5 py-10 text-center text-sm text-sekunder">Memuat data anggota...</p>
        ) : hasil.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <Users className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-sekunder">Tidak ada anggota yang cocok dengan pencarian.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-sekunder">
                  <th className="px-5 py-3 font-medium">Nama / Kode</th>
                  <th className="px-5 py-3 font-medium">Status Membership</th>
                  <th className="px-5 py-3 font-medium">Paket</th>
                  <th className="px-5 py-3 font-medium">Tanggal Berakhir</th>
                  <th className="px-5 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {hasil.map((a) => (
                  <tr key={a.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-navy">{a.nama_lengkap}</p>
                      <p className="font-mono text-xs text-sekunder">{a.kode_anggota ?? '-'} · @{a.nama_pengguna}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      {a.status_keanggotaan ? <LencanaStatus status={a.status_keanggotaan} /> : '-'}
                    </td>
                    <td className="px-5 py-3.5 text-sekunder">{a.paket_nama ?? '-'}</td>
                    <td className="px-5 py-3.5 text-sekunder">
                      {a.tanggal_berakhir ? formatTanggal(a.tanggal_berakhir) : '-'}
                    </td>
                    <td className="px-5 py-3.5 text-right">{tombolPresensi(a)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="kartu">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-navy">Presensi Hari Ini ({presensiHariIni.length})</h3>
        </div>
        {memuat ? (
          <p className="px-5 py-10 text-center text-sm text-sekunder">Memuat daftar presensi...</p>
        ) : presensiHariIni.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <Clock className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-sekunder">Belum ada presensi yang tercatat hari ini.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-50">
            {presensiHariIni.map((p) => (
              <li key={p.id} className="flex items-center justify-between px-5 py-3.5">
                <div>
                  <p className="text-sm font-medium text-navy">{p.pengguna?.nama_lengkap ?? '-'}</p>
                  <p className="font-mono text-xs text-sekunder">{p.pengguna?.kode_anggota ?? '-'}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-dark">
                  <Clock className="h-4 w-4" />
                  {p.waktu_masuk} WIB
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {dipilih && (
        <DialogKonfirmasi
          judul="Catat Presensi?"
          pesan={`Catat kehadiran "${dipilih.nama_lengkap}" (${dipilih.kode_anggota ?? '-'}) hari ini? Pastikan anggota benar-benar hadir di tempat.`}
          teksKonfirmasi="Ya, Catat"
          berjalan={memproses}
          onKonfirmasi={konfirmasiPresensi}
          onBatal={() => setDipilih(null)}
        />
      )}
    </div>
  );
}
