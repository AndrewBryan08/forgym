import { supabase } from '@/lib/supabase';

export interface BarisAnggotaPresensi {
  id: string;
  kode_anggota: string | null;
  nama_lengkap: string;
  nama_pengguna: string;
  status_keanggotaan: 'aktif' | 'menunggu' | 'kedaluwarsa' | null;
  tanggal_mulai: string | null;
  tanggal_berakhir: string | null;
  paket_nama: string | null;
  sudah_presensi_hari_ini: boolean;
}

export interface BarisPresensiHariIni {
  id: string;
  pengguna_id: string;
  tanggal: string;
  waktu_masuk: string;
  pengguna?: { nama_lengkap: string; kode_anggota: string | null } | null;
}

function tanggalHariIni(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

export async function cariAnggotaUntukPresensi(kataKunci: string): Promise<BarisAnggotaPresensi[]> {
  const hari = tanggalHariIni();

  const { data: daftarAnggota, error } = await supabase
    .from('pengguna')
    .select(`
      id, kode_anggota, nama_lengkap, nama_pengguna,
      status_keanggotaan, tanggal_mulai, tanggal_berakhir,
      paket:paket_id(nama)
    `)
    .eq('peran', 'anggota')
    .limit(50);
  if (error) throw error;

  const { data: presensiHariIni, error: galatPresensi } = await supabase
    .from('presensi')
    .select('pengguna_id')
    .eq('tanggal', hari);
  if (galatPresensi) throw galatPresensi;

  const sudahPresensi = new Set((presensiHariIni ?? []).map((p) => p.pengguna_id));
  const kata = kataKunci.trim().toLowerCase();

  return ((daftarAnggota ?? []) as unknown as (Omit<BarisAnggotaPresensi, 'paket_nama' | 'sudah_presensi_hari_ini'> & { paket: { nama: string } | null })[])
    .filter((a) => {
      if (!kata) return true;
      return (
        a.nama_lengkap.toLowerCase().includes(kata) ||
        (a.kode_anggota ?? '').toLowerCase().includes(kata) ||
        a.nama_pengguna.toLowerCase().includes(kata)
      );
    })
    .map((a) => ({
      ...a,
      paket_nama: a.paket?.nama ?? null,
      sudah_presensi_hari_ini: sudahPresensi.has(a.id),
    }));
}

export async function ambilPresensiHariIni(): Promise<BarisPresensiHariIni[]> {
  const hari = tanggalHariIni();
  const { data, error } = await supabase
    .from('presensi')
    .select('id, pengguna_id, tanggal, waktu_masuk, pengguna:pengguna_id(nama_lengkap, kode_anggota)')
    .eq('tanggal', hari)
    .order('waktu_masuk', { ascending: false });
  if (error) throw error;
  return (data as unknown as BarisPresensiHariIni[]) ?? [];
}

export async function catatPresensi(
  penggunaId: string,
  pencatatId: string
): Promise<string | null> {
  const { error } = await supabase.rpc('catat_presensi', {
    p_pengguna_id: penggunaId,
    p_pencatat_id: pencatatId,
  });
  if (error) {
    const pesan = typeof error.message === 'string' ? error.message : '';
    if (pesan.includes('tidak ditemukan')) return 'Anggota tidak ditemukan. Periksa kembali nama atau kode anggota.';
    if (pesan.includes('belum aktif')) return 'Keanggotaan belum aktif. Presensi ditolak.';
    if (pesan.includes('kedaluwarsa')) return 'Masa keanggotaan sudah kedaluwarsa. Presensi ditolak.';
    if (pesan.includes('sudah melakukan presensi')) return 'Anggota ini sudah melakukan presensi hari ini.';
    return 'Gagal mencatat presensi. Silakan coba lagi.';
  }
  return null;
}

export async function jalankanPemeriksaanHarian(): Promise<void> {
  const { error } = await supabase.rpc('jalankan_pemeriksaan_harian');
  if (error) throw error;
}
