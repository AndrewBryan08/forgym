import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, Eye, EyeOff, LogIn, AlertCircle } from 'lucide-react';
import { gunakanAuth } from '@/konteks/KonteksAuth';
import { useNavigate } from 'react-router-dom';

export default function HalamanMasuk() {
  const { masuk } = gunakanAuth();
  const navigate = useNavigate();
  const [namaPengguna, setNamaPengguna] = useState('');
  const [kataSandi, setKataSandi] = useState('');
  const [tampilSandi, setTampilSandi] = useState(false);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [galatField, setGalatField] = useState<{ nama?: string; sandi?: string }>({});
  const [memproses, setMemproses] = useState(false);

  const kirim = async (e: FormEvent) => {
    e.preventDefault();
    const g: { nama?: string; sandi?: string } = {};
    if (!namaPengguna.trim()) g.nama = 'Nama pengguna wajib diisi.';
    if (!kataSandi) g.sandi = 'Kata sandi wajib diisi.';
    else if (kataSandi.length < 6) g.sandi = 'Kata sandi minimal 6 karakter.';
    setGalatField(g);
    if (Object.keys(g).length > 0) return;

    setMemproses(true);
    const hasil = await masuk(namaPengguna, kataSandi);
    if (hasil) {
      setKesalahan(hasil);
      setMemproses(false);
      return;
    }
    setKesalahan(null);
    setMemproses(false);
    navigate('/dasbor');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-latar px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy">
            <Dumbbell className="h-7 w-7 text-emerald" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-navy">FOR GYM</h1>
          <p className="mt-1 text-sm text-sekunder">
            Sistem Informasi Manajemen Administrasi dan Aktivitas Gym
          </p>
        </div>

        <div className="kartu p-6 sm:p-8">
          <h2 className="text-lg font-bold text-navy">Masuk ke Akun Anda</h2>
          <p className="mt-1 text-sm text-sekunder">Silakan masuk menggunakan akun Anda.</p>

          {kesalahan && (
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {kesalahan}
            </div>
          )}

          <form onSubmit={kirim} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="namaPengguna" className="label-form">Nama Pengguna</label>
              <input
                id="namaPengguna"
                type="text"
                className="kolom-form"
                placeholder="Masukkan nama pengguna"
                value={namaPengguna}
                onChange={(e) => setNamaPengguna(e.target.value)}
              />
              {galatField.nama && <p className="mt-1 text-xs text-red-600">{galatField.nama}</p>}
            </div>

            <div>
              <label htmlFor="kataSandi" className="label-form">Kata Sandi</label>
              <div className="relative">
                <input
                  id="kataSandi"
                  type={tampilSandi ? 'text' : 'password'}
                  className="kolom-form pr-11"
                  placeholder="Masukkan kata sandi"
                  value={kataSandi}
                  onChange={(e) => setKataSandi(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setTampilSandi(!tampilSandi)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-sekunder hover:text-navy"
                  aria-label={tampilSandi ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  {tampilSandi ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {galatField.sandi && <p className="mt-1 text-xs text-red-600">{galatField.sandi}</p>}
            </div>

            <button type="submit" className="tombol-utama w-full" disabled={memproses}>
              <LogIn className="h-4 w-4" />
              {memproses ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-sekunder">
            Belum punya akun?{' '}
            <Link to="/daftar" className="font-semibold text-emerald-dark hover:underline">
              Daftar Akun
            </Link>
          </p>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-white/60 px-5 py-4 text-center text-xs text-sekunder">
          <p className="font-semibold text-navy">Akun demonstrasi (kata sandi: 123456)</p>
          <p className="mt-1">admin · staf · anggota</p>
        </div>
      </div>
    </div>
  );
}
