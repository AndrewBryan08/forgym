import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { gunakanAuth } from '@/konteks/KonteksAuth';

export default function HalamanKeluar() {
  const { keluar } = gunakanAuth();
  const navigate = useNavigate();

  useEffect(() => {
    keluar();
    const t = setTimeout(() => navigate('/masuk', { replace: true }), 800);
    return () => clearTimeout(t);
  }, [keluar, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-latar px-4">
      <div className="kartu max-w-sm w-full p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald/10">
          <svg className="h-6 w-6 text-emerald-dark" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="mt-4 text-lg font-bold text-navy">Anda telah keluar</h1>
        <p className="mt-1 text-sm text-sekunder">Mengalihkan ke halaman masuk...</p>
      </div>
    </div>
  );
}
