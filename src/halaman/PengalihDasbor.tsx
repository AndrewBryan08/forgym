import { useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { gunakanAuth } from '@/konteks/KonteksAuth';

export default function PengalihDasbor() {
  const { pengguna } = gunakanAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!pengguna) return;
    if (pengguna.peran === 'admin') navigate('/admin', { replace: true });
    else if (pengguna.peran === 'staf') navigate('/staf', { replace: true });
    else navigate('/anggota', { replace: true });
  }, [pengguna, navigate]);

  if (!pengguna) return <Navigate to="/masuk" replace />;

  return (
    <div className="flex min-h-screen items-center justify-center bg-latar">
      <p className="text-sm text-sekunder">Memuat dasbor...</p>
    </div>
  );
}
