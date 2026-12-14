import { useEffect, useState } from 'react';
import { History, AlertCircle, RefreshCcw, ReceiptText, Wallet } from 'lucide-react';
import LencanaStatus from '@/komponen/ui/LencanaStatus';
import { formatRupiah } from '@/utils/formatRupiah';
import { formatTanggal } from '@/utils/formatTanggal';
import { gunakanAuth } from '@/konteks/KonteksAuth';
import {
  ambilPembayaranMilikSendiri,
  type BarisPembayaranAnggota,
} from '@/lib/ModelRiwayatAnggota';

function labelMetode(metode: string | null): string {
  if (metode === 'Transfer') return 'Transfer';
  if (metode === 'Tunai') return 'Tunai';
  return metode ?? '-';
}

function teksWaktu(iso: string | null): string {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}

export default function HalamanRiwayatPembayaran() {
  const { pengguna } = gunakanAuth();
  const [daftar, setDaftar] = useState<BarisPembayaranAnggota[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [dipilih, setDipilih] = useState<BarisPembayaranAnggota | null>(null);

  const muat = async () => {
    if (!pengguna) return;
    try {
      const data = await ambilPembayaranMilikSendiri(pengguna.id);
      setDaftar(data);
      setKesalahan(null);
    } catch {
      setKesalahan('Gagal memuat riwayat pembayaran. Silakan muat ulang halaman.');
    } finally {
      setMemuat(false);
    }
  };

  useEffect(() => {
    muat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-4">
      {kesalahan && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {kesalahan}
        </div>
      )}

      <div className="kartu flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald/10">
            <History className="h-5 w-5 text-emerald-dark" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy">Riwayat Pembayaran</h2>
            <p className="text-sm text-sekunder">Seluruh transaksi pembayaran milik Anda.</p>
          </div>
        </div>
        <button onClick={muat} className="self-start rounded-lg p-2 text-sekunder hover:bg-slate-100" aria-label="Muat ulang">
          <RefreshCcw className="h-4 w-4" />
        </button>
      </div>

      <div className="kartu">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-navy">Daftar Transaksi ({daftar.length})</h3>
          <p className="mt-0.5 text-xs text-sekunder">Pilih salah satu transaksi untuk melihat detailnya.</p>
        </div>
        {memuat ? (
          <p className="px-5 py-10 text-center text-sm text-sekunder">Memuat riwayat pembayaran...</p>
        ) : daftar.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <ReceiptText className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-sekunder">Anda belum memiliki transaksi pembayaran.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-sekunder">
                  <th className="px-5 py-3 font-medium">Tanggal</th>
                  <th className="px-5 py-3 font-medium">Paket</th>
                  <th className="px-5 py-3 font-medium">Jumlah</th>
                  <th className="px-5 py-3 font-medium">Metode</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {daftar.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setDipilih(p)}
                    className="cursor-pointer border-b border-slate-50 last:border-0 hover:bg-slate-50"
                  >
                    <td className="px-5 py-3.5 text-navy">{formatTanggal(p.tanggal)}</td>
                    <td className="px-5 py-3.5 font-medium text-navy">{p.paket?.nama ?? '-'}</td>
                    <td className="px-5 py-3.5 font-semibold text-navy">{formatRupiah(p.jumlah)}</td>
                    <td className="px-5 py-3.5 text-sekunder">{labelMetode(p.metode)}</td>
                    <td className="px-5 py-3.5"><LencanaStatus status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {dipilih && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 px-4" onClick={() => setDipilih(null)}>
          <div className="kartu w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald/10">
                  <ReceiptText className="h-5 w-5 text-emerald-dark" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-navy">Detail Pembayaran</h3>
                  <p className="font-mono text-xs text-sekunder">TRX-{dipilih.id.slice(0, 8).toUpperCase()}</p>
                </div>
              </div>
              <LencanaStatus status={dipilih.status} />
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-sekunder">Nomor Transaksi</dt>
                <dd className="text-right font-mono font-medium text-navy">TRX-{dipilih.id.slice(0, 8).toUpperCase()}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sekunder">Tanggal Pembayaran</dt>
                <dd className="text-right font-medium text-navy">{formatTanggal(dipilih.tanggal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sekunder">Nama Paket</dt>
                <dd className="text-right font-medium text-navy">{dipilih.paket?.nama ?? '-'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sekunder">Durasi Paket</dt>
                <dd className="text-right font-medium text-navy">{dipilih.paket?.durasi_hari ?? '-'} hari</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sekunder">Jumlah Pembayaran</dt>
                <dd className="text-right font-bold text-emerald-dark">{formatRupiah(dipilih.jumlah)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sekunder">Metode Pembayaran</dt>
                <dd className="text-right font-medium text-navy">{labelMetode(dipilih.metode)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sekunder">Status Verifikasi</dt>
                <dd className="text-right"><LencanaStatus status={dipilih.status} /></dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sekunder">Tanggal Verifikasi</dt>
                <dd className="text-right font-medium text-navy">{teksWaktu(dipilih.diverifikasi_pada)}</dd>
              </div>
              {dipilih.status === 'ditolak' && dipilih.alasan_penolakan && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
                  Alasan penolakan: {dipilih.alasan_penolakan}
                </div>
              )}
            </dl>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setDipilih(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-navy hover:bg-slate-50"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="kartu flex items-center gap-3 p-5">
        <Wallet className="h-5 w-5 shrink-0 text-emerald-dark" />
        <p className="text-sm text-sekunder">
          Status <strong className="text-navy">Menunggu</strong> berarti pembayaran belum diverifikasi staf. Hubungi staf kami untuk memproses pembayaran Anda.
        </p>
      </div>
    </div>
  );
}
