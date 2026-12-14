import { useEffect, useState } from 'react';
import { Check, Package, AlertCircle, RefreshCcw, Clock } from 'lucide-react';
import DialogKonfirmasi from '@/komponen/ui/DialogKonfirmasi';
import LencanaStatus from '@/komponen/ui/LencanaStatus';
import { formatRupiah } from '@/utils/formatRupiah';
import { gunakanAuth } from '@/konteks/KonteksAuth';
import { ambilPaketAktif, buatPembayaranMenunggu, type BarisPaketLengkap } from '@/lib/ModelAnggotaPaket';

export default function HalamanInfoPaket() {
  const { pengguna } = gunakanAuth();
  const [paket, setPaket] = useState<BarisPaketLengkap[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [pesanSukses, setPesanSukses] = useState<string | null>(null);
  const [paketDipilih, setPaketDipilih] = useState<BarisPaketLengkap | null>(null);
  const [sedangProses, setSedangProses] = useState(false);

  const muat = async () => {
    try {
      const data = await ambilPaketAktif();
      setPaket(data);
      setKesalahan(null);
    } catch {
      setKesalahan('Gagal memuat data paket. Silakan muat ulang halaman.');
    } finally {
      setMemuat(false);
    }
  };

  useEffect(() => {
    muat();
  }, []);

  const ajukanPaket = async () => {
    if (!paketDipilih || !pengguna) return;
    setSedangProses(true);
    const hasil = await buatPembayaranMenunggu(pengguna.id, paketDipilih.id, paketDipilih.harga);
    setSedangProses(false);
    if (hasil) {
      setKesalahan(hasil);
      setPaketDipilih(null);
      return;
    }
    setPesanSukses(
      `Pengajuan paket "${paketDipilih.nama}" berhasil dibuat dengan status Menunggu. Silakan lakukan pembayaran ke staf kami.`
    );
    setPaketDipilih(null);
    setTimeout(() => setPesanSukses(null), 6000);
  };

  return (
    <div className="space-y-4">
      {pesanSukses && (
        <div className="rounded-lg bg-emerald/10 px-4 py-3 text-sm font-medium text-emerald-dark">{pesanSukses}</div>
      )}
      {kesalahan && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {kesalahan}
        </div>
      )}

      <div className="kartu flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald/10">
            <Package className="h-5 w-5 text-emerald-dark" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy">Paket Membership Tersedia</h2>
            <p className="text-sm text-sekunder">Pilih paket yang sesuai dengan kebutuhan latihan Anda.</p>
          </div>
        </div>
        {pengguna?.statusKeanggotaan && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-sekunder">Status Anda:</span>
            <LencanaStatus status={pengguna.statusKeanggotaan} />
          </div>
        )}
      </div>

      {memuat ? (
        <p className="text-sm text-sekunder">Memuat paket...</p>
      ) : paket.length === 0 ? (
        <div className="kartu flex flex-col items-center gap-2 px-5 py-12 text-center">
          <Package className="h-8 w-8 text-slate-300" />
          <p className="text-sm text-sekunder">Belum ada paket yang tersedia saat ini.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {paket.map((p) => (
            <div key={p.id} className="kartu flex flex-col p-6 transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between">
                <h3 className="text-lg font-bold text-navy">{p.nama}</h3>
                <span className="badge bg-emerald/10 text-emerald-dark">
                  <Check className="h-3 w-3" />
                  Tersedia
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-emerald-dark">{formatRupiah(p.harga)}</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-sekunder">
                <Clock className="h-4 w-4" />
                {p.durasi_hari} hari
              </p>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-sekunder">{p.deskripsi}</p>
              <button onClick={() => setPaketDipilih(p)} className="tombol-utama mt-5 w-full">
                Pilih Paket
              </button>
            </div>
          ))}
        </div>
      )}

      {paketDipilih && (
        <DialogKonfirmasi
          judul="Pilih Paket Ini?"
          pesan={`Anda akan mengajukan paket "${paketDipilih.nama}" seharga ${formatRupiah(paketDipilih.harga)} untuk ${paketDipilih.durasi_hari} hari. Pengajuan akan berstatus Menunggu sampai pembayaran diverifikasi staf.`}
          teksKonfirmasi="Ya, Ajukan"
          berjalan={sedangProses}
          onKonfirmasi={ajukanPaket}
          onBatal={() => setPaketDipilih(null)}
        />
      )}
    </div>
  );
}
