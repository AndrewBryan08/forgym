import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { BarisAnggota } from '@/lib/ModelAnggotaPaket';

export interface HasilFormulirAnggota {
  namaLengkap: string;
  namaPengguna: string;
  kataSandi: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  tanggalLahir: string;
  nomorTelepon: string;
  alamat: string;
  statusKeanggotaan: 'aktif' | 'menunggu' | 'kedaluwarsa';
}

interface Properti {
  anggota: BarisAnggota | null;
  onSimpan: (data: HasilFormulirAnggota) => Promise<string | null>;
  onTutup: () => void;
}

const labelStatus: Record<string, string> = {
  aktif: 'Aktif',
  menunggu: 'Menunggu',
  kedaluwarsa: 'Kedaluwarsa',
};

export default function ModalFormulirAnggota({ anggota, onSimpan, onTutup }: Properti) {
  const [f, setF] = useState<HasilFormulirAnggota>({
    namaLengkap: anggota?.nama_lengkap ?? '',
    namaPengguna: anggota?.nama_pengguna ?? '',
    kataSandi: '',
    jenisKelamin: anggota?.jenis_kelamin ?? 'Laki-laki',
    tanggalLahir: anggota?.tanggal_lahir ?? '',
    nomorTelepon: anggota?.nomor_telepon ?? '',
    alamat: anggota?.alamat ?? '',
    statusKeanggotaan: anggota?.status_keanggotaan ?? 'menunggu',
  });
  const [galat, setGalat] = useState<Partial<Record<keyof HasilFormulirAnggota, string>>>({});
  const [pesanKesalahan, setPesanKesalahan] = useState<string | null>(null);
  const [memproses, setMemproses] = useState(false);

  const ubah = (kolom: keyof HasilFormulirAnggota, nilai: string) =>
    setF((s) => ({ ...s, [kolom]: nilai }));

  const validasi = (): boolean => {
    const g: Partial<Record<keyof HasilFormulirAnggota, string>> = {};
    if (!f.namaLengkap.trim()) g.namaLengkap = 'Nama lengkap wajib diisi.';
    if (!anggota) {
      if (!f.namaPengguna.trim()) g.namaPengguna = 'Nama pengguna wajib diisi.';
      else if (f.namaPengguna.trim().length < 4) g.namaPengguna = 'Nama pengguna minimal 4 karakter.';
      if (!f.kataSandi) g.kataSandi = 'Kata sandi wajib diisi.';
      else if (f.kataSandi.length < 6) g.kataSandi = 'Kata sandi minimal 6 karakter.';
    }
    if (!f.tanggalLahir) g.tanggalLahir = 'Tanggal lahir wajib diisi.';
    if (!f.nomorTelepon.trim()) g.nomorTelepon = 'Nomor telepon wajib diisi.';
    else if (!/^08\d{8,11}$/.test(f.nomorTelepon.trim())) g.nomorTelepon = 'Nomor telepon tidak valid (contoh: 081234567890).';
    if (!f.alamat.trim()) g.alamat = 'Alamat wajib diisi.';
    setGalat(g);
    return Object.keys(g).length === 0;
  };

  const kirim = async (e: FormEvent) => {
    e.preventDefault();
    setPesanKesalahan(null);
    if (!validasi()) return;
    setMemproses(true);
    const hasil = await onSimpan(f);
    setMemproses(false);
    if (hasil) setPesanKesalahan(hasil);
  };

  const galatField = (kolom: keyof HasilFormulirAnggota) =>
    galat[kolom] ? <p className="mt-1 text-xs text-red-600">{galat[kolom]}</p> : null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/50 px-4 py-8" onClick={onTutup}>
      <div className="kartu w-full max-w-2xl p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-navy">
            {anggota ? 'Ubah Data Anggota' : 'Tambah Anggota Baru'}
          </h3>
          <button onClick={onTutup} className="rounded-lg p-1.5 text-sekunder hover:bg-slate-100" aria-label="Tutup">
            <X className="h-5 w-5" />
          </button>
        </div>

        {pesanKesalahan && (
          <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{pesanKesalahan}</div>
        )}

        <form onSubmit={kirim} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
          <div className="sm:col-span-2">
            <label className="label-form">Nama Lengkap</label>
            <input type="text" className="kolom-form" value={f.namaLengkap}
              onChange={(e) => ubah('namaLengkap', e.target.value)} />
            {galatField('namaLengkap')}
          </div>

          {!anggota && (
            <>
              <div>
                <label className="label-form">Nama Pengguna</label>
                <input type="text" className="kolom-form" value={f.namaPengguna}
                  onChange={(e) => ubah('namaPengguna', e.target.value)} />
                {galatField('namaPengguna')}
              </div>
              <div>
                <label className="label-form">Kata Sandi</label>
                <input type="password" className="kolom-form" placeholder="Minimal 6 karakter" value={f.kataSandi}
                  onChange={(e) => ubah('kataSandi', e.target.value)} />
                {galatField('kataSandi')}
              </div>
            </>
          )}

          <div>
            <label className="label-form">Jenis Kelamin</label>
            <select className="kolom-form" value={f.jenisKelamin}
              onChange={(e) => ubah('jenisKelamin', e.target.value)}>
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
          </div>

          <div>
            <label className="label-form">Tanggal Lahir</label>
            <input type="date" className="kolom-form" value={f.tanggalLahir}
              onChange={(e) => ubah('tanggalLahir', e.target.value)} />
            {galatField('tanggalLahir')}
          </div>

          <div>
            <label className="label-form">Nomor Telepon</label>
            <input type="tel" className="kolom-form" placeholder="Contoh: 081234567890" value={f.nomorTelepon}
              onChange={(e) => ubah('nomorTelepon', e.target.value)} />
            {galatField('nomorTelepon')}
          </div>

          <div>
            <label className="label-form">Status Keanggotaan</label>
            <select className="kolom-form" value={f.statusKeanggotaan}
              onChange={(e) => ubah('statusKeanggotaan', e.target.value)}>
              {Object.entries(labelStatus).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="label-form">Alamat</label>
            <textarea rows={2} className="kolom-form resize-none" value={f.alamat}
              onChange={(e) => ubah('alamat', e.target.value)} />
            {galatField('alamat')}
          </div>

          <div className="sm:col-span-2 flex justify-end gap-3">
            <button type="button" onClick={onTutup}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-navy hover:bg-slate-50">
              Batal
            </button>
            <button type="submit" className="tombol-utama" disabled={memproses}>
              {memproses ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
