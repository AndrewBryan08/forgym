import { supabase } from '@/lib/supabase';
import { hashKataSandi } from '@/utils/hash';

export interface BarisAnggota {
  id: string;
  kode_anggota: string | null;
  nama_lengkap: string;
  nama_pengguna: string;
  peran: 'admin' | 'staf' | 'anggota';
  jenis_kelamin: 'Laki-laki' | 'Perempuan';
  tanggal_lahir: string;
  nomor_telepon: string;
  alamat: string;
  status_keanggotaan: 'aktif' | 'menunggu' | 'kedaluwarsa' | null;
  paket_id: string | null;
  tanggal_berakhir: string | null;
}

export interface BarisPaketLengkap {
  id: string;
  nama: string;
  harga: number;
  durasi_hari: number;
  deskripsi: string;
  aktif: boolean;
}

export async function ambilSemuaAnggota(): Promise<BarisAnggota[]> {
  const { data, error } = await supabase
    .from('pengguna')
    .select('*')
    .eq('peran', 'anggota')
    .order('dibuat_pada', { ascending: false });
  if (error) throw error;
  return (data as unknown as BarisAnggota[]) ?? [];
}

export async function ambilAnggotaBerdasarkanId(id: string): Promise<BarisAnggota | null> {
  const { data, error } = await supabase.from('pengguna').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as unknown as BarisAnggota) ?? null;
}

export async function buatKodeAnggotaBaru(): Promise<string> {
  const { count, error } = await supabase
    .from('pengguna')
    .select('id', { count: 'exact', head: true })
    .eq('peran', 'anggota');
  if (error) throw error;
  return `AGM-${String((count ?? 0) + 1).padStart(3, '0')}`;
}

export interface DataAnggotaBaru {
  namaLengkap: string;
  namaPengguna: string;
  kataSandi: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  tanggalLahir: string;
  nomorTelepon: string;
  alamat: string;
  statusKeanggotaan: 'aktif' | 'menunggu' | 'kedaluwarsa';
}

export async function tambahAnggota(data: DataAnggotaBaru): Promise<string | null> {
  const sudahAda = await supabase
    .from('pengguna')
    .select('id')
    .ilike('nama_pengguna', data.namaPengguna.trim())
    .maybeSingle();
  if (sudahAda.data) return 'Nama pengguna sudah digunakan. Silakan pilih yang lain.';
  if (sudahAda.error) return 'Gagal terhubung ke server. Silakan coba lagi.';

  const kode = await buatKodeAnggotaBaru();
  const hash = await hashKataSandi(data.kataSandi);
  const { error } = await supabase.from('pengguna').insert({
    nama_lengkap: data.namaLengkap.trim(),
    nama_pengguna: data.namaPengguna.trim(),
    kata_sandi: hash,
    kode_anggota: kode,
    peran: 'anggota',
    jenis_kelamin: data.jenisKelamin,
    tanggal_lahir: data.tanggalLahir,
    nomor_telepon: data.nomorTelepon.trim(),
    alamat: data.alamat.trim(),
    status_keanggotaan: data.statusKeanggotaan,
  });
  if (error) return 'Gagal menambahkan anggota. Silakan coba lagi.';
  return null;
}

export interface DataUbahAnggota {
  namaLengkap: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  tanggalLahir: string;
  nomorTelepon: string;
  alamat: string;
  statusKeanggotaan: 'aktif' | 'menunggu' | 'kedaluwarsa';
}

export async function ubahAnggota(id: string, data: DataUbahAnggota): Promise<string | null> {
  const { error } = await supabase
    .from('pengguna')
    .update({
      nama_lengkap: data.namaLengkap.trim(),
      jenis_kelamin: data.jenisKelamin,
      tanggal_lahir: data.tanggalLahir,
      nomor_telepon: data.nomorTelepon.trim(),
      alamat: data.alamat.trim(),
      status_keanggotaan: data.statusKeanggotaan,
    })
    .eq('id', id);
  if (error) return 'Gagal mengubah data anggota. Silakan coba lagi.';
  return null;
}

export async function hapusAnggota(id: string): Promise<string | null> {
  const { error } = await supabase.from('pengguna').delete().eq('id', id);
  if (error) return 'Gagal menghapus anggota. Silakan coba lagi.';
  return null;
}

export async function ambilSemuaPaketLengkap(): Promise<BarisPaketLengkap[]> {
  const { data, error } = await supabase
    .from('paket_membership')
    .select('*')
    .order('harga', { ascending: true });
  if (error) throw error;
  return (data as unknown as BarisPaketLengkap[]) ?? [];
}

export async function ambilPaketAktif(): Promise<BarisPaketLengkap[]> {
  const { data, error } = await supabase
    .from('paket_membership')
    .select('*')
    .eq('aktif', true)
    .order('harga', { ascending: true });
  if (error) throw error;
  return (data as unknown as BarisPaketLengkap[]) ?? [];
}

export interface DataPaketBaru {
  nama: string;
  harga: number;
  durasiHari: number;
  deskripsi: string;
  aktif: boolean;
}

export async function tambahPaket(data: DataPaketBaru): Promise<string | null> {
  const { error } = await supabase.from('paket_membership').insert({
    nama: data.nama.trim(),
    harga: data.harga,
    durasi_hari: data.durasiHari,
    deskripsi: data.deskripsi.trim(),
    aktif: data.aktif,
  });
  if (error) return 'Gagal menambahkan paket. Silakan coba lagi.';
  return null;
}

export async function ubahPaket(id: string, data: DataPaketBaru): Promise<string | null> {
  const { error } = await supabase
    .from('paket_membership')
    .update({
      nama: data.nama.trim(),
      harga: data.harga,
      durasi_hari: data.durasiHari,
      deskripsi: data.deskripsi.trim(),
      aktif: data.aktif,
    })
    .eq('id', id);
  if (error) return 'Gagal mengubah paket. Silakan coba lagi.';
  return null;
}

export async function ubahStatusPaket(id: string, aktif: boolean): Promise<string | null> {
  const { error } = await supabase.from('paket_membership').update({ aktif }).eq('id', id);
  if (error) return 'Gagal mengubah status paket. Silakan coba lagi.';
  return null;
}

export async function hapusPaket(id: string): Promise<string | null> {
  const dipakai = await supabase.from('pengguna').select('id').eq('paket_id', id).limit(1);
  if (dipakai.error) return 'Gagal memeriksa paket. Silakan coba lagi.';
  if (dipakai.data && dipakai.data.length > 0) {
    return 'Paket tidak dapat dihapus karena sedang dipakai anggota. Nonaktifkan saja.';
  }
  const { error } = await supabase.from('paket_membership').delete().eq('id', id);
  if (error) return 'Gagal menghapus paket. Silakan coba lagi.';
  return null;
}

export async function buatPembayaranMenunggu(
  penggunaId: string,
  paketId: string,
  jumlah: number
): Promise<string | null> {
  const { error } = await supabase.from('pembayaran').insert({
    pengguna_id: penggunaId,
    paket_id: paketId,
    jumlah,
    tanggal: new Date().toISOString().slice(0, 10),
    status: 'menunggu',
  });
  if (error) return 'Gagal membuat pengajuan pembayaran. Silakan coba lagi.';
  return null;
}

export async function perbaruiStatusAnggota(
  penggunaId: string,
  status: 'aktif' | 'menunggu' | 'kedaluwarsa',
  paketId: string | null,
  tanggalBerakhir: string | null
): Promise<void> {
  const { error } = await supabase
    .from('pengguna')
    .update({ status_keanggotaan: status, paket_id: paketId, tanggal_berakhir: tanggalBerakhir })
    .eq('id', penggunaId);
  if (error) throw error;
}
