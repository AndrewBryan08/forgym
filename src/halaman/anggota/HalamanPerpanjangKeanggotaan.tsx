import { useEffect, useState } from 'react';
import {
  RefreshCw, CheckCircle2, AlertCircle, Clock, Upload, ArrowRight, ArrowLeft,
  Wallet, Landmark, Banknote, Package,
} from 'lucide-react';
import LencanaStatus from '@/komponen/ui/LencanaStatus';
import DialogKonfirmasi from '@/komponen/ui/DialogKonfirmasi';
import { formatRupiah } from '@/utils/formatRupiah';
import { formatTanggal } from '@/utils/formatTanggal';
import { gunakanAuth } from '@/konteks/KonteksAuth';
import { ambilPaketAktif, type BarisPaketLengkap } from '@/lib/ModelAnggotaPaket';
import { ajukanPerpanjangan, unggahBuktiPembayaran, ambilPembayaranAnggota, type BarisPembayaranLengkap } from '@/lib/ModelPembayaran';

type Tahap = 'paket' | 'pembayaran' | 'selesai';

export default function HalamanPerpanjangKeanggotaan() {
  const { pengguna } = gunakanAuth();
  const [tahap, setTahap] = useState<Tahap>('paket');
  const [paket, setPaket] = useState<BarisPaketLengkap[]>([]);
  const [paketDipilih, setPaketDipilih] = useState<BarisPaketLengkap | null>(null);
  const [metode, setMetode] = useState<'Tunai' | 'Transfer'>('Tunai');
  const [bukti, setBukti] = useState<File | null>(null);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [memproses, setMemproses] = useState(false);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [pengajuanTerakhir, setPengajuanTerakhir] = useState<BarisPembayaranLengkap[]>([]);

  const muatPengajuan = async () => {
    if (!pengguna) return;
    try {
      const data = await ambilPembayaranAnggota(pengguna.id);
      setPengajuanTerakhir(data.filter((t) => t.status === 'menunggu'));
    } catch {
      setPengajuanTerakhir([]);
    }
  };

  useEffect(() => {
    ambilPaketAktif()
      .then(setPaket)
      .catch(() => setKesalahan('Gagal memuat paket. Silakan muat ulang halaman.'));
    muatPengajuan();
  }, []);

  const periodeBaru = (() => {
    if (!paketDipilih) return null;
    const masihAktif =
      pengguna?.statusKeanggotaan === 'aktif' &&
      pengguna?.tanggalBerakhir &&
      new Date(pengguna.tanggalBerakhir) >= new Date(new Date().toDateString());
    if (masihAktif && pengguna?.tanggalBerakhir) {
      const mulai = new Date(pengguna.tanggalBerakhir);
      mulai.setDate(mulai.getDate() + 1);
      const akhir = new Date(mulai);
      akhir.setDate(akhir.getDate() + paketDipilih.durasi_hari - 1);
      return { mulai: mulai.toISOString(), akhir: akhir.toISOString(), lanjutan: true };
    }
    const mulai = new Date();
    const akhir = new Date();
    akhir.setDate(akhir.getDate() + paketDipilih.durasi_hari - 1);
    return { mulai: mulai.toISOString(), akhir: akhir.toISOString(), lanjutan: false };
  })();

  const kirim = async () => {
    if (!pengguna || !paketDipilih) return;
    setMemproses(true);
    setKesalahan(null);

    let urlBukti: string | null = null;
    if (metode === 'Transfer') {
      if (!bukti) {
        setKesalahan('Bukti pembayaran wajib diunggah untuk metode Transfer.');
        setMemproses(false);
        setKonfirmasi(false);
        return;
      }
      try {
        urlBukti = await unggahBuktiPembayaran(bukti, pengguna.id);
      } catch {
        setKesalahan('Gagal mengunggah bukti pembayaran. Silakan coba lagi.');
        setMemproses(false);
        setKonfirmasi(false);
        return;
      }
    }

    const hasil = await ajukanPerpanjangan(pengguna.id, paketDipilih.id, metode, urlBukti);
    setMemproses(false);
    setKonfirmasi(false);
    if (hasil) {
      setKesalahan(hasil);
      return;
    }
    await muatPengajuan();
    setTahap('selesai');
  };

  const pilihBerkas = (berkas: File | undefined) => {
    if (!berkas) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(berkas.type)) {
      setKesalahan('Bukti pembayaran harus berupa gambar (JPG/PNG/WebP) atau PDF.');
      return;
    }
    if (berkas.size > 5 * 1024 * 1024) {
      setKesalahan('Ukuran berkas bukti maksimal 5 MB.');
      return;
    }
    setKesalahan(null);
    setBukti(berkas);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {kesalahan && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {kesalahan}
        </div>
      )}

      {pengajuanTerakhir.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
          Anda memiliki {pengajuanTerakhir.length} pengajuan pembayaran yang sedang menunggu verifikasi staf.
        </div>
      )}

      <div className="kartu flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald/10">
            <RefreshCw className="h-5 w-5 text-emerald-dark" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy">Perpanjang Keanggotaan</h2>
            <p className="text-sm text-sekunder">Status saat ini:</p>
            <div className="mt-1 flex items-center gap-2 text-sm">
              {pengguna?.statusKeanggotaan ? <LencanaStatus status={pengguna.statusKeanggotaan} /> : '-'}
              {pengguna?.tanggalBerakhir && (
                <span className="text-xs text-sekunder">Berlaku sampai {formatTanggal(pengguna.tanggalBerakhir)}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {tahap === 'paket' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-navy">Langkah 1 dari 2 — Pilih Paket</h3>
          {paket.length === 0 ? (
            <p className="kartu px-5 py-10 text-center text-sm text-sekunder">Memuat paket...</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {paket.map((p) => (
                <button
                  key={p.id}
                  onClick={() => { setPaketDipilih(p); setKesalahan(null); setTahap('pembayaran'); }}
                  className={`kartu p-5 text-left transition-all hover:shadow-md ${paketDipilih?.id === p.id ? 'ring-2 ring-emerald' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-navy">{p.nama}</h4>
                    <Package className="h-4 w-4 text-slate-300" />
                  </div>
                  <p className="mt-2 text-xl font-bold text-emerald-dark">{formatRupiah(p.harga)}</p>
                  <p className="mt-1 text-xs text-sekunder">{p.durasi_hari} hari</p>
                  <p className="mt-2 text-sm text-sekunder line-clamp-2">{p.deskripsi}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-dark">
                    Pilih paket <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {tahap === 'pembayaran' && paketDipilih && periodeBaru && (
        <div className="kartu p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy">Langkah 2 dari 2 — Informasi Pembayaran</h3>
            <button onClick={() => setTahap('paket')} className="inline-flex items-center gap-1 text-xs font-semibold text-sekunder hover:text-navy">
              <ArrowLeft className="h-3.5 w-3.5" /> Ganti paket
            </button>
          </div>

          <div className="rounded-xl bg-latar px-4 py-3 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-sekunder">Paket</span>
              <span className="font-semibold text-navy">{paketDipilih.nama}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sekunder">Jumlah Bayar</span>
              <span className="text-lg font-bold text-emerald-dark">{formatRupiah(paketDipilih.harga)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sekunder">Periode Baru</span>
              <span className="font-medium text-navy">
                {formatTanggal(periodeBaru.mulai)} — {formatTanggal(periodeBaru.akhir)}
              </span>
            </div>
            {periodeBaru.lanjutan && (
              <p className="text-xs text-sekunder">
                Membership lama masih aktif, sehingga periode baru dimulai satu hari setelah masa lama berakhir. Sisa masa aktif Anda tetap dipertahankan.
              </p>
            )}
          </div>

          <div>
            <label className="label-form">Metode Pembayaran</label>
            <div className="grid grid-cols-2 gap-3">
              {([
                { nilai: 'Tunai' as const, label: 'Tunai', ikon: Banknote, ket: 'Bayar langsung di kasir' },
                { nilai: 'Transfer' as const, label: 'Transfer', ikon: Landmark, ket: 'Transfer bank + unggah bukti' },
              ]).map((m) => (
                <button
                  key={m.nilai}
                  type="button"
                  onClick={() => { setMetode(m.nilai); setKesalahan(null); }}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                    metode === m.nilai ? 'border-emerald bg-emerald/5' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <m.ikon className={`h-5 w-5 mt-0.5 ${metode === m.nilai ? 'text-emerald-dark' : 'text-slate-400'}`} />
                  <div>
                    <p className="text-sm font-semibold text-navy">{m.label}</p>
                    <p className="text-xs text-sekunder">{m.ket}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {metode === 'Transfer' && (
            <div>
              <label className="label-form">Bukti Pembayaran (wajib)</label>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 px-4 py-8 text-center hover:border-emerald hover:bg-emerald/5">
                <Upload className="h-6 w-6 text-slate-400" />
                <span className="text-sm font-medium text-navy">{bukti ? bukti.name : 'Unggah bukti transfer'}</span>
                <span className="text-xs text-sekunder">Gambar (JPG/PNG/WebP) atau PDF, maksimal 5 MB</span>
                <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden"
                  onChange={(e) => pilihBerkas(e.target.files?.[0])} />
              </label>
            </div>
          )}

          {metode === 'Tunai' && (
            <div className="flex items-start gap-2 rounded-lg bg-sky-50 px-4 py-3 text-sm text-sky-700">
              <Wallet className="mt-0.5 h-4 w-4 shrink-0" />
              Silakan lakukan pembayaran tunai di kasir FOR GYM, lalu ajukan. Pengajuan Anda akan diverifikasi oleh staf.
            </div>
          )}

          <button onClick={() => setKonfirmasi(true)} disabled={memproses} className="tombol-utama w-full">
            Ajukan Pembayaran {formatRupiah(paketDipilih.harga)}
          </button>
        </div>
      )}

      {tahap === 'selesai' && (
        <div className="kartu p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100">
            <Clock className="h-7 w-7 text-amber-600" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-navy">Pengajuan Terkirim</h2>
          <p className="mt-2 text-sm text-sekunder">
            Pembayaran Anda sedang menunggu verifikasi staf. Setelah disetujui, keanggotaan Anda akan langsung aktif
            dan masa berlakunya diperpanjang.
          </p>
          <button onClick={() => { setTahap('paket'); setPaketDipilih(null); setBukti(null); setMetode('Tunai'); }}
            className="tombol-utama mt-6 w-full">
            Kembali ke Daftar Paket
          </button>
        </div>
      )}

      {konfirmasi && paketDipilih && (
        <DialogKonfirmasi
          judul="Ajukan Pembayaran?"
          pesan={`Ajukan perpanjangan paket "${paketDipilih.nama}" seharga ${formatRupiah(paketDipilih.harga)} via ${metode}? Pengajuan akan berstatus Menunggu sampai diverifikasi staf.`}
          teksKonfirmasi="Ya, Ajukan"
          berjalan={memproses}
          onKonfirmasi={kirim}
          onBatal={() => setKonfirmasi(false)}
        />
      )}
    </div>
  );
}
