import { supabase } from '@/lib/supabase';
import { ambilPembayaranDenganRelasi } from '@/lib/KueriDb';

export interface BarisPembayaranLengkap {
  id: string;
  pengguna_id: string;
  paket_id: string;
  jumlah: number;
  tanggal: string;
  status: 'aktif' | 'menunggu' | 'ditolak';
  metode?: string;
  bukti_url?: string | null;
  alasan_penolakan?: string | null;
  diverifikasi_oleh?: string | null;
  diverifikasi_pada?: string | null;
  pengguna?: { nama_lengkap: string; kode_anggota: string | null } | null;
  paket?: { nama: string } | null;
  verifikator?: { nama_lengkap: string } | null;
}

export async function ambilSemuaPembayaranLengkap(): Promise<BarisPembayaranLengkap[]> {
  const { data, error } = await supabase
    .from('pembayaran')
    .select(`
      *,
      pengguna:pengguna_id(nama_lengkap, kode_anggota),
      paket:paket_id(nama),
      verifikator:diverifikasi_oleh(nama_lengkap)
    `)
    .order('dibuat_pada', { ascending: false });
  if (error) throw error;
  return (data as unknown as BarisPembayaranLengkap[]) ?? [];
}

export async function unggahBuktiPembayaran(berkas: File, penggunaId: string): Promise<string> {
  const ekstensi = berkas.name.split('.').pop() ?? 'jpg';
  const namaBerkas = `${penggunaId}/${Date.now()}.${ekstensi}`;
  const { error } = await supabase.storage
    .from('bukti-pembayaran')
    .upload(namaBerkas, berkas, { cacheControl: '3600', upsert: false });
  if (error) throw error;
  const { data: url } = supabase.storage.from('bukti-pembayaran').getPublicUrl(namaBerkas);
  return url.publicUrl;
}

export async function ajukanPerpanjangan(
  penggunaId: string,
  paketId: string,
  metode: 'Tunai' | 'Transfer',
  buktiUrl: string | null
): Promise<string | null> {
  const { error } = await supabase.rpc('ajukan_perpanjangan', {
    p_pengguna_id: penggunaId,
    p_paket_id: paketId,
    p_metode: metode,
    p_bukti_url: buktiUrl,
  });
  if (error) {
    const pesan = typeof error.message === 'string' ? error.message : '';
    if (pesan.includes('Bukti')) return 'Bukti pembayaran wajib diunggah untuk metode Transfer.';
    if (pesan.includes('tidak aktif') || pesan.includes('tidak ditemukan')) return 'Paket tidak tersedia. Silakan pilih paket lain.';
    return 'Gagal mengajukan pembayaran. Silakan coba lagi.';
  }
  return null;
}

export async function prosesVerifikasiPembayaran(
  pembayaranId: string,
  setujui: boolean,
  verifikatorId: string,
  alasan?: string
): Promise<string | null> {
  const { error } = await supabase.rpc('verifikasi_pembayaran', {
    p_pembayaran_id: pembayaranId,
    p_setujui: setujui,
    p_alasan: alasan ?? null,
    p_verifikator_id: verifikatorId,
  });
  if (error) {
    const pesan = typeof error.message === 'string' ? error.message : '';
    if (pesan.includes('sudah diproses')) return 'Pembayaran ini sudah diproses sebelumnya.';
    if (pesan.includes('Alasan')) return 'Alasan penolakan wajib diisi.';
    if (pesan.includes('tidak ditemukan')) return 'Pembayaran tidak ditemukan.';
    return 'Gagal memproses verifikasi. Silakan coba lagi.';
  }
  return null;
}

export async function koreksiPembayaran(
  pembayaranId: string,
  data: { jumlah?: number; metode?: string; status?: 'aktif' | 'menunggu' | 'ditolak' }
): Promise<string | null> {
  const perubahan: Record<string, unknown> = {};
  if (data.jumlah !== undefined) perubahan.jumlah = data.jumlah;
  if (data.metode !== undefined) perubahan.metode = data.metode;
  if (data.status !== undefined) perubahan.status = data.status;
  const { error } = await supabase.from('pembayaran').update(perubahan).eq('id', pembayaranId);
  if (error) return 'Gagal mengoreksi data pembayaran. Silakan coba lagi.';
  return null;
}

export async function ambilPembayaranAnggota(penggunaId: string): Promise<BarisPembayaranLengkap[]> {
  const { data, error } = await supabase
    .from('pembayaran')
    .select(`
      *,
      pengguna:pengguna_id(nama_lengkap, kode_anggota),
      paket:paket_id(nama),
      verifikator:diverifikasi_oleh(nama_lengkap)
    `)
    .eq('pengguna_id', penggunaId)
    .order('dibuat_pada', { ascending: false });
  if (error) throw error;
  return (data as unknown as BarisPembayaranLengkap[]) ?? [];
}

export { ambilPembayaranDenganRelasi };
