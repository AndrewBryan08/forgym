import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { PenyediaAuth } from '@/konteks/KonteksAuth';
import TataLetakDasbor from '@/komponen/layout/TataLetakDasbor';
import PelindungRute from '@/komponen/layout/PelindungRute';
import HalamanMasuk from '@/halaman/HalamanMasuk';
import HalamanDaftar from '@/halaman/HalamanDaftar';
import HalamanKeluar from '@/halaman/HalamanKeluar';
import PengalihDasbor from '@/halaman/PengalihDasbor';
import DasborAdmin from '@/halaman/dasbor/DasborAdmin';
import DasborStaf from '@/halaman/dasbor/DasborStaf';
import DasborAnggota from '@/halaman/dasbor/DasborAnggota';
import HalamanDataAnggota from '@/halaman/admin/HalamanDataAnggota';
import HalamanPaketMembership from '@/halaman/admin/HalamanPaketMembership';
import HalamanInfoPaket from '@/halaman/anggota/HalamanInfoPaket';
import HalamanPendaftaranAnggota from '@/halaman/staf/HalamanPendaftaranAnggota';
import HalamanVerifikasiPembayaran from '@/halaman/staf/HalamanVerifikasiPembayaran';
import HalamanPresensiHarian from '@/halaman/staf/HalamanPresensiHarian';
import HalamanKelolaPembayaran from '@/halaman/admin/HalamanKelolaPembayaran';
import HalamanPerpanjangKeanggotaan from '@/halaman/anggota/HalamanPerpanjangKeanggotaan';
import HalamanRiwayatPembayaran from '@/halaman/anggota/HalamanRiwayatPembayaran';
import HalamanRiwayatKunjungan from '@/halaman/anggota/HalamanRiwayatKunjungan';
import HalamanKelolaPanduan from '@/halaman/admin/HalamanKelolaPanduan';
import HalamanPanduanAnggota from '@/halaman/anggota/HalamanPanduanAnggota';

export default function App() {
  return (
    <PenyediaAuth>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/masuk" replace />} />
          <Route path="/masuk" element={<HalamanMasuk />} />
          <Route path="/daftar" element={<HalamanDaftar />} />
          <Route path="/keluar" element={<HalamanKeluar />} />
          <Route path="/dasbor" element={<PengalihDasbor />} />

          <Route element={<PelindungRute peranDiizinkan="admin" />}>
            <Route element={<TataLetakDasbor />}>
              <Route path="/admin" element={<DasborAdmin />} />
              <Route path="/admin/anggota" element={<HalamanDataAnggota />} />
              <Route path="/admin/paket" element={<HalamanPaketMembership />} />
              <Route path="/admin/pembayaran" element={<HalamanKelolaPembayaran />} />
              <Route path="/admin/panduan" element={<HalamanKelolaPanduan />} />
            </Route>
          </Route>

          <Route element={<PelindungRute peranDiizinkan="staf" />}>
            <Route element={<TataLetakDasbor />}>
              <Route path="/staf" element={<DasborStaf />} />
              <Route path="/staf/pendaftaran" element={<HalamanPendaftaranAnggota />} />
              <Route path="/staf/verifikasi" element={<HalamanVerifikasiPembayaran />} />
              <Route path="/staf/presensi" element={<HalamanPresensiHarian />} />
              <Route path="/staf/panduan" element={<HalamanKelolaPanduan />} />
            </Route>
          </Route>

          <Route element={<PelindungRute peranDiizinkan="anggota" />}>
            <Route element={<TataLetakDasbor />}>
              <Route path="/anggota" element={<DasborAnggota />} />
              <Route path="/anggota/paket" element={<HalamanInfoPaket />} />
              <Route path="/anggota/perpanjang" element={<HalamanPerpanjangKeanggotaan />} />
              <Route path="/anggota/pembayaran" element={<HalamanRiwayatPembayaran />} />
              <Route path="/anggota/kunjungan" element={<HalamanRiwayatKunjungan />} />
              <Route path="/anggota/panduan" element={<HalamanPanduanAnggota />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/masuk" replace />} />
        </Routes>
      </BrowserRouter>
    </PenyediaAuth>
  );
}
