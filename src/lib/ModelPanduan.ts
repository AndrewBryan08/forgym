import { supabase } from '@/lib/supabase';

export interface BarisPanduan {
  id: string;
  judul: string;
  kategori: string;
  tingkat: 'Pemula' | 'Menengah' | 'Mahir';
  deskripsi: string;
  langkah: string;
  aktif: boolean;
  dibuat_pada: string;
}

export async function ambilSemuaPanduan(): Promise<BarisPanduan[]> {
  const { data, error } = await supabase
    .from('panduan_latihan')
    .select('*')
    .order('dibuat_pada', { ascending: false });
  if (error) throw error;
  return (data as unknown as BarisPanduan[]) ?? [];
}

export async function ambilPanduanAktif(): Promise<BarisPanduan[]> {
  const { data, error } = await supabase
    .from('panduan_latihan')
    .select('*')
    .eq('aktif', true)
    .order('dibuat_pada', { ascending: false });
  if (error) throw error;
  return (data as unknown as BarisPanduan[]) ?? [];
}

export interface DataFormulirPanduan {
  judul: string;
  kategori: string;
  tingkat: 'Pemula' | 'Menengah' | 'Mahir';
  deskripsi: string;
  langkah: string;
  aktif: boolean;
}

export async function tambahPanduan(data: DataFormulirPanduan): Promise<void> {
  const { error } = await supabase.from('panduan_latihan').insert(data);
  if (error) throw error;
}

export async function ubahPanduan(id: string, data: DataFormulirPanduan): Promise<void> {
  const { error } = await supabase.from('panduan_latihan').update(data).eq('id', id);
  if (error) throw error;
}

export async function hapusPanduan(id: string): Promise<void> {
  const { error } = await supabase.from('panduan_latihan').delete().eq('id', id);
  if (error) throw error;
}

export async function ubahStatusPanduan(id: string, aktif: boolean): Promise<void> {
  const { error } = await supabase.from('panduan_latihan').update({ aktif }).eq('id', id);
  if (error) throw error;
}
