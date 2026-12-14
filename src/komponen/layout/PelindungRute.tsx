import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { gunakanAuth } from '@/konteks/KonteksAuth';
import type { Peran } from '@/tipe/Tipe';

export default function PelindungRute({ peranDiizinkan }: { peranDiizinkan: Peran }) {
  const { pengguna } = gunakanAuth();
  const lokasi = useLocation();

  if (!pengguna) {
    return <Navigate to="/masuk" state={{ dari: lokasi }} replace />;
  }
  if (pengguna.peran !== peranDiizinkan) {
    if (pengguna.peran === 'admin') return <Navigate to="/admin" replace />;
    if (pengguna.peran === 'staf') return <Navigate to="/staf" replace />;
    return <Navigate to="/anggota" replace />;
  }
  return <Outlet />;
}
