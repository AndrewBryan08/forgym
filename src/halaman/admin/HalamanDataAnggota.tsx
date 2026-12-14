import { useEffect, useMemo, useState } from 'react';
import { Search, UserPlus, Pencil, Trash2, Eye, RefreshCcw, AlertCircle, Users } from 'lucide-react';
import LencanaStatus from '@/komponen/ui/LencanaStatus';
import DialogKonfirmasi from '@/komponen/ui/DialogKonfirmasi';
import ModalFormulirAnggota, { type HasilFormulirAnggota } from '@/komponen/anggota/ModalFormulirAnggota';
import ModalDetailAnggota from '@/komponen/anggota/ModalDetailAnggota';
import {
  ambilSemuaAnggota,
  tambahAnggota,
  ubahAnggota,
  hapusAnggota,
  type BarisAnggota,
} from '@/lib/ModelAnggotaPaket';

type FilterStatus = 'semua' | 'aktif' | 'menunggu' | 'kedaluwarsa';

const petaFilter: Record<FilterStatus, string> = {
  semua: 'Semua Status',
  aktif: 'Aktif',
  menunggu: 'Menunggu',
  kedaluwarsa: 'Kedaluwarsa',
};

export default function HalamanDataAnggota() {
  const [anggota, setAnggota] = useState<BarisAnggota[]>([]);
  const [kataCari, setKataCari] = useState('');
  const [filter, setFilter] = useState<FilterStatus>('semua');
  const [memuat, setMemuat] = useState(true);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [pesanSukses, setPesanSukses] = useState<string | null>(null);

  const [bukaFormulir, setBukaFormulir] = useState(false);
  const [anggotaUbah, setAnggotaUbah] = useState<BarisAnggota | null>(null);
  const [anggotaDetail, setAnggotaDetail] = useState<BarisAnggota | null>(null);
  const [anggotaHapus, setAnggotaHapus] = useState<BarisAnggota | null>(null);
  const [sedangHapus, setSedangHapus] = useState(false);

  const muat = async () => {
    try {
      const data = await ambilSemuaAnggota();
      setAnggota(data);
      setKesalahan(null);
    } catch {
      setKesalahan('Gagal memuat data anggota. Silakan muat ulang halaman.');
    } finally {
      setMemuat(false);
    }
  };

  useEffect(() => {
    muat();
  }, []);

  const hasilCari = useMemo(() => {
    const kata = kataCari.trim().toLowerCase();
    return anggota.filter((a) => {
      if (filter !== 'semua' && a.status_keanggotaan !== filter) return false;
      if (!kata) return true;
      return (
        a.nama_lengkap.toLowerCase().includes(kata) ||
        a.nama_pengguna.toLowerCase().includes(kata) ||
        (a.kode_anggota ?? '').toLowerCase().includes(kata) ||
        a.nomor_telepon.includes(kata)
      );
    });
  }, [anggota, kataCari, filter]);

  const simpan = async (data: HasilFormulirAnggota): Promise<string | null> => {
    if (anggotaUbah) {
      const hasil = await ubahAnggota(anggotaUbah.id, {
        namaLengkap: data.namaLengkap,
        jenisKelamin: data.jenisKelamin,
        tanggalLahir: data.tanggalLahir,
        nomorTelepon: data.nomorTelepon,
        alamat: data.alamat,
        statusKeanggotaan: data.statusKeanggotaan,
      });
      if (!hasil) {
        setPesanSukses('Data anggota berhasil diperbarui.');
        setBukaFormulir(false);
        setAnggotaUbah(null);
        await muat();
        setTimeout(() => setPesanSukses(null), 4000);
      }
      return hasil;
    }
    const hasil = await tambahAnggota(data);
    if (!hasil) {
      setPesanSukses('Anggota baru berhasil ditambahkan.');
      setBukaFormulir(false);
      await muat();
      setTimeout(() => setPesanSukses(null), 4000);
    }
    return hasil;
  };

  const konfirmasiHapus = async () => {
    if (!anggotaHapus) return;
    setSedangHapus(true);
    const hasil = await hapusAnggota(anggotaHapus.id);
    setSedangHapus(false);
    if (!hasil) {
      setPesanSukses('Anggota berhasil dihapus.');
      setAnggotaHapus(null);
      await muat();
      setTimeout(() => setPesanSukses(null), 4000);
    } else {
      setKesalahan(hasil);
      setAnggotaHapus(null);
    }
  };

  return (
    <div className="space-y-4">
      {pesanSukses && (
        <div className="rounded-lg bg-emerald/10 px-4 py-3 text-sm font-medium text-emerald-dark">{pesanSukses}</div>
      )}
      {kesalahan && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {kesalahan}
        </div>
      )}

      <div className="kartu p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              className="kolom-form pl-9"
              placeholder="Cari nama, kode, atau telepon..."
              value={kataCari}
              onChange={(e) => setKataCari(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              className="kolom-form w-auto"
              value={filter}
              onChange={(e) => setFilter(e.target.value as FilterStatus)}
            >
              {Object.entries(petaFilter).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <button
              onClick={() => { setAnggotaUbah(null); setBukaFormulir(true); }}
              className="tombol-utama shrink-0"
            >
              <UserPlus className="h-4 w-4" />
              Tambah Anggota
            </button>
          </div>
        </div>
      </div>

      <div className="kartu">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-navy">Data Anggota</h2>
          <div className="flex items-center gap-3">
            <span className="text-xs text-sekunder">{hasilCari.length} anggota</span>
            <button onClick={muat} className="rounded-lg p-2 text-sekunder hover:bg-slate-100" aria-label="Muat ulang">
              <RefreshCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {memuat ? (
          <p className="px-5 py-10 text-center text-sm text-sekunder">Memuat data anggota...</p>
        ) : hasilCari.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <Users className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-sekunder">Tidak ada anggota yang cocok dengan pencarian atau filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-sekunder">
                  <th className="px-5 py-3 font-medium">Kode Anggota</th>
                  <th className="px-5 py-3 font-medium">Nama</th>
                  <th className="px-5 py-3 font-medium">Jenis Kelamin</th>
                  <th className="px-5 py-3 font-medium">Nomor Telepon</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {hasilCari.map((a) => (
                  <tr key={a.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-navy">{a.kode_anggota ?? '-'}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-navy">{a.nama_lengkap}</p>
                      <p className="text-xs text-sekunder">@{a.nama_pengguna}</p>
                    </td>
                    <td className="px-5 py-3.5 text-sekunder">{a.jenis_kelamin}</td>
                    <td className="px-5 py-3.5 text-sekunder">{a.nomor_telepon}</td>
                    <td className="px-5 py-3.5">
                      {a.status_keanggotaan ? <LencanaStatus status={a.status_keanggotaan} /> : '-'}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => setAnggotaDetail(a)}
                          className="rounded-lg p-2 text-sekunder hover:bg-slate-100 hover:text-navy"
                          aria-label="Lihat detail"
                          title="Lihat detail"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => { setAnggotaUbah(a); setBukaFormulir(true); }}
                          className="rounded-lg p-2 text-sekunder hover:bg-slate-100 hover:text-navy"
                          aria-label="Ubah anggota"
                          title="Ubah"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setAnggotaHapus(a)}
                          className="rounded-lg p-2 text-sekunder hover:bg-red-50 hover:text-red-600"
                          aria-label="Hapus anggota"
                          title="Hapus"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {bukaFormulir && (
        <ModalFormulirAnggota
          anggota={anggotaUbah}
          onSimpan={simpan}
          onTutup={() => { setBukaFormulir(false); setAnggotaUbah(null); }}
        />
      )}

      {anggotaDetail && (
        <ModalDetailAnggota anggota={anggotaDetail} onTutup={() => setAnggotaDetail(null)} />
      )}

      {anggotaHapus && (
        <DialogKonfirmasi
          judul="Hapus Anggota"
          pesan={`Apakah Anda yakin ingin menghapus anggota "${anggotaHapus.nama_lengkap}" (${anggotaHapus.kode_anggota ?? '-'})? Tindakan ini tidak dapat dibatalkan.`}
          berjalan={sedangHapus}
          onKonfirmasi={konfirmasiHapus}
          onBatal={() => setAnggotaHapus(null)}
        />
      )}
    </div>
  );
}
