import { supabase } from '@/lib/supabase';

export async function prosesVerifikasiPembayaran(pembayaranId: string, setujui: boolean): Promise<string | null> {
  const { error } = await supabase.rpc('verifikasi_pembayaran', {
    p_pembayaran_id: pembayaranId,
    p_setujui: setujui,
  });
  if (error) {
    const pesan = typeof error.message === 'string' ? error.message : '';
    if (pesan.includes('sudah diproses')) return 'Pembayaran ini sudah diproses sebelumnya.';
    if (pesan.includes('tidak ditemukan')) return 'Pembayaran tidak ditemukan.';
    return 'Gagal memproses verifikasi. Silakan coba lagi.';
  }
  return null;
}
