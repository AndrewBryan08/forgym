import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Dumbbell, Eye, EyeOff, UserPlus, AlertCircle } from 'lucide-react';
import { gunakanAuth } from '@/konteks/KonteksAuth';

interface Formulir {
  namaLengkap: string;
  namaPengguna: string;
  kataSandi: string;
  konfirmasiSandi: string;
  jenisKelamin: '' | 'Laki-laki' | 'Perempuan';
  tanggalLahir: string;
  nomorTelepon: string;
  alamat: string;
}

const kosong: Formulir = {
  namaLengkap: '',
  namaPengguna: '',
  kataSandi: '',
  konfirmasiSandi: '',
  jenisKelamin: '',
  tanggalLahir: '',
  nomorTelepon: '',
  alamat: '',
};

export default function HalamanDaftar() {
  const { daftar } = gunakanAuth();
  const navigate = useNavigate();
  const [f, setF] = useState<Formulir>(kosong);
  const [tampilSandi, setTampilSandi] = useState(false);
  const [galat, setGalat] = useState<Partial<Record<keyof Formulir, string>>>({});
  const [pesanKesalahan, setPesanKesalahan] = useState<string | null>(null);
  const [memproses, setMemproses] = useState(false);

  const ubah = (kolom: keyof Formulir, nilai: string) => {
    setF((s) => ({ ...s, [kolom]: nilai }));
  };

  const validasi = (): boolean => {
    const g: Partial<Record<keyof Formulir, string>> = {};
    if (!f.namaLengkap.trim()) g.namaLengkap = 'Nama lengkap wajib diisi.';
    if (!f.namaPengguna.trim()) g.namaPengguna = 'Nama pengguna wajib diisi.';
    else if (f.namaPengguna.trim().length < 4) g.namaPengguna = 'Nama pengguna minimal 4 karakter.';
    if (!f.kataSandi) g.kataSandi = 'Kata sandi wajib diisi.';
    else if (f.kataSandi.length < 6) g.kataSandi = 'Kata sandi minimal 6 karakter.';
    if (f.konfirmasiSandi !== f.kataSandi) g.konfirmasiSandi = 'Konfirmasi kata sandi tidak sama.';
    if (!f.jenisKelamin) g.jenisKelamin = 'Pilih jenis kelamin.';
    if (!f.tanggalLahir) g.tanggalLahir = 'Tanggal lahir wajib diisi.';
    if (!f.nomorTelepon.trim()) g.nomorTelepon = 'Nomor telepon wajib diisi.';
    else if (!/^08\d{8,11}$/.test(f.nomorTelepon.trim()))
      g.nomorTelepon = 'Nomor telepon tidak valid (contoh: 081234567890).';
    if (!f.alamat.trim()) g.alamat = 'Alamat wajib diisi.';
    setGalat(g);
    return Object.keys(g).length === 0;
  };

  const kirim = async (e: FormEvent) => {
    e.preventDefault();
    setPesanKesalahan(null);
    if (!validasi()) return;
    setMemproses(true);
    const hasil = await daftar({
      namaLengkap: f.namaLengkap.trim(),
      namaPengguna: f.namaPengguna.trim(),
      kataSandi: f.kataSandi,
      jenisKelamin: f.jenisKelamin as 'Laki-laki' | 'Perempuan',
      tanggalLahir: f.tanggalLahir,
      nomorTelepon: f.nomorTelepon.trim(),
      alamat: f.alamat.trim(),
    });
    setMemproses(false);
    if (hasil) {
      setPesanKesalahan(hasil);
      return;
    }
    navigate('/dasbor');
  };

  const galatField = (kolom: keyof Formulir) =>
    galat[kolom] ? <p className="mt-1 text-xs text-red-600">{galat[kolom]}</p> : null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-latar px-4 py-10">
      <div className="w-full max-w-2xl">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy">
            <Dumbbell className="h-7 w-7 text-emerald" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-navy">FOR GYM</h1>
          <p className="mt-1 text-sm text-sekunder">Buat akun baru untuk menjadi anggota gym</p>
        </div>

        <div className="kartu p-6 sm:p-8">
          <h2 className="text-lg font-bold text-navy">Daftar Akun</h2>
          <p className="mt-1 text-sm text-sekunder">
            Lengkapi seluruh data berikut dengan benar.
          </p>

          {pesanKesalahan && (
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {pesanKesalahan}
            </div>
          )}

          <form onSubmit={kirim} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
            <div className="sm:col-span-2">
              <label htmlFor="namaLengkap" className="label-form">Nama Lengkap</label>
              <input id="namaLengkap" type="text" className="kolom-form" placeholder="Contoh: Andi Wijaya"
                value={f.namaLengkap} onChange={(e) => ubah('namaLengkap', e.target.value)} />
              {galatField('namaLengkap')}
            </div>

            <div>
              <label htmlFor="namaPengguna" className="label-form">Nama Pengguna</label>
              <input id="namaPengguna" type="text" className="kolom-form" placeholder="Masukkan nama pengguna"
                value={f.namaPengguna} onChange={(e) => ubah('namaPengguna', e.target.value)} />
              {galatField('namaPengguna')}
            </div>

            <div>
              <label htmlFor="telepon" className="label-form">Nomor Telepon</label>
              <input id="telepon" type="tel" className="kolom-form" placeholder="Contoh: 081234567890"
                value={f.nomorTelepon} onChange={(e) => ubah('nomorTelepon', e.target.value)} />
              {galatField('nomorTelepon')}
            </div>

            <div>
              <label htmlFor="sandi" className="label-form">Kata Sandi</label>
              <div className="relative">
                <input id="sandi" type={tampilSandi ? 'text' : 'password'} className="kolom-form pr-11"
                  placeholder="Minimal 6 karakter"
                  value={f.kataSandi} onChange={(e) => ubah('kataSandi', e.target.value)} />
                <button type="button" onClick={() => setTampilSandi(!tampilSandi)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-sekunder hover:text-navy"
                  aria-label={tampilSandi ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
                  {tampilSandi ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {galatField('kataSandi')}
            </div>

            <div>
              <label htmlFor="konfirmasi" className="label-form">Konfirmasi Kata Sandi</label>
              <input id="konfirmasi" type={tampilSandi ? 'text' : 'password'} className="kolom-form"
                placeholder="Ulangi kata sandi"
                value={f.konfirmasiSandi} onChange={(e) => ubah('konfirmasiSandi', e.target.value)} />
              {galatField('konfirmasiSandi')}
            </div>

            <div>
              <label htmlFor="jk" className="label-form">Jenis Kelamin</label>
              <select id="jk" className="kolom-form" value={f.jenisKelamin}
                onChange={(e) => ubah('jenisKelamin', e.target.value)}>
                <option value="">Pilih jenis kelamin</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
              {galatField('jenisKelamin')}
            </div>

            <div>
              <label htmlFor="ttl" className="label-form">Tanggal Lahir</label>
              <input id="ttl" type="date" className="kolom-form" value={f.tanggalLahir}
                onChange={(e) => ubah('tanggalLahir', e.target.value)} />
              {galatField('tanggalLahir')}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="alamat" className="label-form">Alamat</label>
              <textarea id="alamat" rows={3} className="kolom-form resize-none" placeholder="Masukkan alamat lengkap"
                value={f.alamat} onChange={(e) => ubah('alamat', e.target.value)} />
              {galatField('alamat')}
            </div>

            <div className="sm:col-span-2">
              <button type="submit" className="tombol-utama w-full" disabled={memproses}>
                <UserPlus className="h-4 w-4" />
                {memproses ? 'Memproses...' : 'Daftar'}
              </button>
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-sekunder">
            Sudah punya akun?{' '}
            <Link to="/masuk" className="font-semibold text-emerald-dark hover:underline">
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
