import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { ambilPenggunaBerdasarkanNama } from '@/lib/KueriDb';
import { hashKataSandi } from '@/utils/hash';
import type { Peran } from '@/tipe/Tipe';

export interface PenggunaSesi {
  id: string;
  namaLengkap: string;
  namaPengguna: string;
  peran: Peran;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  tanggalLahir: string;
  nomorTelepon: string;
  alamat: string;
  statusKeanggotaan?: 'aktif' | 'menunggu' | 'kedaluwarsa';
  paketId?: string;
  tanggalBerakhir?: string;
}

interface KonteksAuth {
  pengguna: PenggunaSesi | null;
  memuat: boolean;
  masuk: (namaPengguna: string, kataSandi: string) => Promise<string | null>;
  daftar: (data: {
    namaLengkap: string;
    namaPengguna: string;
    kataSandi: string;
    jenisKelamin: 'Laki-laki' | 'Perempuan';
    tanggalLahir: string;
    nomorTelepon: string;
    alamat: string;
  }) => Promise<string | null>;
  keluar: () => void;
}

const KonteksAuthContext = createContext<KonteksAuth | null>(null);

const KUNCI_SESI = 'forgym_sesi';

function keSesi(baris: {
  id: string;
  nama_lengkap: string;
  nama_pengguna: string;
  peran: Peran;
  jenis_kelamin: 'Laki-laki' | 'Perempuan';
  tanggal_lahir: string;
  nomor_telepon: string;
  alamat: string;
  status_keanggotaan: 'aktif' | 'menunggu' | 'kedaluwarsa' | null;
  paket_id: string | null;
  tanggal_berakhir: string | null;
}): PenggunaSesi {
  return {
    id: baris.id,
    namaLengkap: baris.nama_lengkap,
    namaPengguna: baris.nama_pengguna,
    peran: baris.peran,
    jenisKelamin: baris.jenis_kelamin,
    tanggalLahir: baris.tanggal_lahir,
    nomorTelepon: baris.nomor_telepon,
    alamat: baris.alamat,
    statusKeanggotaan: baris.status_keanggotaan ?? undefined,
    paketId: baris.paket_id ?? undefined,
    tanggalBerakhir: baris.tanggal_berakhir ?? undefined,
  };
}

export function PenyediaAuth({ children }: { children: ReactNode }) {
  const [pengguna, setPengguna] = useState<PenggunaSesi | null>(null);
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    const tersimpan = localStorage.getItem(KUNCI_SESI);
    if (tersimpan) {
      try {
        setPengguna(JSON.parse(tersimpan) as PenggunaSesi);
      } catch {
        localStorage.removeItem(KUNCI_SESI);
      }
    }
    setMemuat(false);
  }, []);

  const simpanSesi = (p: PenggunaSesi | null) => {
    setPengguna(p);
    if (p) localStorage.setItem(KUNCI_SESI, JSON.stringify(p));
    else localStorage.removeItem(KUNCI_SESI);
  };

  const masuk = async (namaPengguna: string, kataSandi: string): Promise<string | null> => {
    let hasil: Awaited<ReturnType<typeof ambilPenggunaBerdasarkanNama>> = null;
    try {
      hasil = await ambilPenggunaBerdasarkanNama(namaPengguna);
    } catch {
      return 'Gagal terhubung ke server. Silakan coba lagi.';
    }
    if (!hasil) return 'Nama pengguna tidak ditemukan.';

    const hash = await hashKataSandi(kataSandi);
    if (hash !== hasil.kata_sandi) {
      return 'Kata sandi salah. Silakan periksa kembali.';
    }
    simpanSesi(keSesi(hasil));
    return null;
  };

  const daftar: KonteksAuth['daftar'] = async (data) => {
    const sudahAda = await supabase
      .from('pengguna')
      .select('id')
      .ilike('nama_pengguna', data.namaPengguna.trim())
      .maybeSingle();
    if (sudahAda.data) {
      return 'Nama pengguna sudah digunakan. Silakan pilih yang lain.';
    }
    if (sudahAda.error) {
      return 'Gagal terhubung ke server. Silakan coba lagi.';
    }

    const hash = await hashKataSandi(data.kataSandi);
    const { data: baru, error } = await supabase
      .from('pengguna')
      .insert({
        nama_lengkap: data.namaLengkap.trim(),
        nama_pengguna: data.namaPengguna.trim(),
        kata_sandi: hash,
        peran: 'anggota',
        jenis_kelamin: data.jenisKelamin,
        tanggal_lahir: data.tanggalLahir,
        nomor_telepon: data.nomorTelepon.trim(),
        alamat: data.alamat.trim(),
        status_keanggotaan: 'menunggu',
      })
      .select()
      .maybeSingle();

    if (error || !baru) {
      return 'Pendaftaran gagal. Silakan coba lagi.';
    }
    simpanSesi(keSesi(baru));
    return null;
  };

  const keluar = () => simpanSesi(null);

  return (
    <KonteksAuthContext.Provider value={{ pengguna, memuat, masuk, daftar, keluar }}>
      {children}
    </KonteksAuthContext.Provider>
  );
}

export function gunakanAuth(): KonteksAuth {
  const ctx = useContext(KonteksAuthContext);
  if (!ctx) throw new Error('gunakanAuth harus dipakai di dalam PenyediaAuth');
  return ctx;
}
