import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { gunakanAuth } from '@/konteks/KonteksAuth';

export default function TataLetakDasbor() {
  const [sidebarTerbuka, setSidebarTerbuka] = useState(false);
  const { pengguna } = gunakanAuth();

  return (
    <div className="flex min-h-screen bg-latar">
      <Sidebar
        peran={pengguna?.peran ?? 'anggota'}
        terbuka={sidebarTerbuka}
        tutup={() => setSidebarTerbuka(false)}
      />
      <div className="flex flex-1 flex-col min-w-0">
        <Topbar bukaSidebar={() => setSidebarTerbuka(true)} />
        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
