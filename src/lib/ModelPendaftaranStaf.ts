import { supabase } from '@/lib/supabase';
import { hashKataSandi } from '@/utils/hash';

export interface DataPendaftaranStaf {
  namaLengkap: string;
  namaPengguna: string;
  kataSandi: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  tanggalLahir: string;
  nomorTelepon: string;
  alamat: string;
  paketId: string;
  jumlah: number;
  metode: string;
}

export interface HasilPendaftaran {
  id: string;
  kodeAnggota: string;
}

export async function daftarAnggotaOlehStaf(data: DataPendaftaranStaf): Promise<HasilPendaftaran | string> {
  const hash = await hashKataSandi(data.kataSandi);
  const { data: hasil, error } = await supabase.rpc('daftar_anggota_staf', {
    p_nama_lengkap: data.namaLengkap,
    p_nama_pengguna: data.namaPengguna,
    p_kata_sandi_hash: hash,
    p_jenis_kelamin: data.jenisKelamin,
    p_tanggal_lahir: data.tanggalLahir,
    p_nomor_telepon: data.nomorTelepon,
    p_alamat: data.alamat,
    p_paket_id: data.paketId,
    p_jumlah: data.jumlah,
    p_metode: data.metode,
  });

  if (error) {
    const pesan = typeof error.message === 'string' ? error.message : '';
    if (pesan.includes('sudah digunakan')) return 'Nama pengguna sudah digunakan. Silakan pilih yang lain.';
    if (pesan.includes('Lengkapi')) return 'Lengkapi seluruh isian terlebih dahulu.';
    if (pesan.includes('tidak ditemukan')) return 'Paket tidak ditemukan. Silakan pilih paket lain.';
    return 'Pendaftaran gagal. Silakan coba lagi.';
  }

  const baris = Array.isArray(hasil) ? hasil[0] : hasil;
  if (!baris || !baris.id || !baris.kode_anggota) {
    return 'Pendaftaran gagal. Silakan coba lagi.';
  }
  return { id: baris.id, kodeAnggota: baris.kode_anggota };
}
