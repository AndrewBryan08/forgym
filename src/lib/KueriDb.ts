import { supabase } from '@/lib/supabase';

export interface BarisPengguna {
  id: string;
  nama_lengkap: string;
  nama_pengguna: string;
  kata_sandi: string;
  peran: 'admin' | 'staf' | 'anggota';
  jenis_kelamin: 'Laki-laki' | 'Perempuan';
  tanggal_lahir: string;
  nomor_telepon: string;
  alamat: string;
  status_keanggotaan: 'aktif' | 'menunggu' | 'kedaluwarsa' | null;
  paket_id: string | null;
  tanggal_berakhir: string | null;
}

export interface BarisPaket {
  id: string;
  nama: string;
  harga: number;
  durasi_hari: number;
  deskripsi: string;
}

export interface BarisPembayaran {
  id: string;
  pengguna_id: string;
  paket_id: string;
  jumlah: number;
  tanggal: string;
  status: 'aktif' | 'menunggu' | 'ditolak';
  metode?: string;
  pengguna?: { nama_lengkap: string } | null;
  paket?: { nama: string } | null;
}

export interface BarisPresensi {
  id: string;
  pengguna_id: string;
  tanggal: string;
  waktu_masuk: string;
  pengguna?: { nama_lengkap: string } | null;
}

export interface BarisNotifikasi {
  id: string;
  judul: string;
  pesan: string;
  dibaca: boolean;
  dibuat_pada: string;
}

export async function ambilPenggunaBerdasarkanNama(namaPengguna: string): Promise<BarisPengguna | null> {
  const { data, error } = await supabase
    .from('pengguna')
    .select('*')
    .ilike('nama_pengguna', namaPengguna.trim())
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function ambilSemuaPaket(): Promise<BarisPaket[]> {
  const { data, error } = await supabase.from('paket_membership').select('*').order('harga', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function ambilPembayaranDenganRelasi(): Promise<BarisPembayaran[]> {
  const { data, error } = await supabase
    .from('pembayaran')
    .select('*, pengguna:pengguna_id(nama_lengkap), paket:paket_id(nama)')
    .order('dibuat_pada', { ascending: false });
  if (error) throw error;
  return (data as unknown as BarisPembayaran[]) ?? [];
}

export async function ambilPresensiDenganNama(batas: number | null = null): Promise<BarisPresensi[]> {
  let kueri = supabase
    .from('presensi')
    .select('*, pengguna:pengguna_id(nama_lengkap)')
    .order('tanggal', { ascending: false })
    .order('waktu_masuk', { ascending: false });
  if (batas !== null) kueri = kueri.limit(batas);
  const { data, error } = await kueri;
  if (error) throw error;
  return (data as unknown as BarisPresensi[]) ?? [];
}

export async function ambilNotifikasi(): Promise<BarisNotifikasi[]> {
  const { data, error } = await supabase
    .from('notifikasi')
    .select('*')
    .order('dibuat_pada', { ascending: false })
    .limit(20);
  if (error) throw error;
  return data ?? [];
}
