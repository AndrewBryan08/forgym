export type Peran = 'admin' | 'staf' | 'anggota';

export interface Pengguna {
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

export interface PaketMembership {
  id: string;
  nama: string;
  harga: number;
  durasiHari: number;
  deskripsi: string;
}

export interface Pembayaran {
  id: string;
  namaAnggota: string;
  paket: string;
  jumlah: number;
  tanggal: string;
  status: 'aktif' | 'menunggu' | 'ditolak';
}

export interface Presensi {
  id: string;
  namaAnggota: string;
  tanggal: string;
  waktuMasuk: string;
}

export interface Notifikasi {
  id: string;
  judul: string;
  pesan: string;
  waktu: string;
  dibaca: boolean;
}
