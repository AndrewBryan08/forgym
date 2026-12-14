import { supabase } from '@/lib/supabase';

export interface BarisPembayaranAnggota {
  id: string;
  jumlah: number;
  tanggal: string;
  status: 'aktif' | 'menunggu' | 'ditolak';
  metode: string | null;
  bukti_url: string | null;
  alasan_penolakan: string | null;
  diverifikasi_pada: string | null;
  dibuat_pada: string;
  paket?: { nama: string; durasi_hari: number } | null;
}

export async function ambilPembayaranMilikSendiri(penggunaId: string): Promise<BarisPembayaranAnggota[]> {
  const { data, error } = await supabase
    .from('pembayaran')
    .select(`
      id, jumlah, tanggal, status, metode, bukti_url, alasan_penolakan,
      diverifikasi_pada, dibuat_pada,
      paket:paket_id(nama, durasi_hari)
    `)
    .eq('pengguna_id', penggunaId)
    .order('dibuat_pada', { ascending: false });
  if (error) throw error;
  return (data as unknown as BarisPembayaranAnggota[]) ?? [];
}

export interface BarisKunjungan {
  id: string;
  tanggal: string;
  waktu_masuk: string;
  dibuat_pada: string;
}

export async function ambilKunjunganMilikSendiri(penggunaId: string): Promise<BarisKunjungan[]> {
  const { data, error } = await supabase
    .from('presensi')
    .select('id, tanggal, waktu_masuk, dibuat_pada')
    .eq('pengguna_id', penggunaId)
    .order('tanggal', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data as unknown as BarisKunjungan[]) ?? [];
}
