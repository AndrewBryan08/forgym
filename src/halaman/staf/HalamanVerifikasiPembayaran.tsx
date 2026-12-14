import { useEffect, useState } from 'react';
import {
  ShieldCheck, RefreshCcw, AlertCircle, CheckCircle2, XCircle, Clock, FileText,
} from 'lucide-react';
import LencanaStatus from '@/komponen/ui/LencanaStatus';
import DialogKonfirmasi from '@/komponen/ui/DialogKonfirmasi';
import { formatRupiah } from '@/utils/formatRupiah';
import { formatTanggal } from '@/utils/formatTanggal';
import { gunakanAuth } from '@/konteks/KonteksAuth';
import { ambilSemuaPembayaranLengkap, prosesVerifikasiPembayaran, type BarisPembayaranLengkap } from '@/lib/ModelPembayaran';

export default function HalamanVerifikasiPembayaran() {
  const { pengguna } = gunakanAuth();
  const [pembayaran, setPembayaran] = useState<BarisPembayaranLengkap[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [pesanSukses, setPesanSukses] = useState<string | null>(null);
  const [pilihan, setPilihan] = useState<{ data: BarisPembayaranLengkap; setuju: boolean } | null>(null);
  const [alasan, setAlasan] = useState('');
  const [galatAlasan, setGalatAlasan] = useState<string | null>(null);
  const [memproses, setMemproses] = useState(false);
  const [buktiBesar, setBuktiBesar] = useState<string | null>(null);

  const muat = async () => {
    try {
      const data = await ambilSemuaPembayaranLengkap();
      setPembayaran(data);
      setKesalahan(null);
    } catch {
      setKesalahan('Gagal memuat data pembayaran. Silakan muat ulang halaman.');
    } finally {
      setMemuat(false);
    }
  };

  useEffect(() => {
    muat();
  }, []);

  const tampilPesan = (pesan: string) => {
    setPesanSukses(pesan);
    setTimeout(() => setPesanSukses(null), 5000);
  };

  const proses = async () => {
    if (!pilihan || !pengguna) return;
    if (!pilihan.setuju && !alasan.trim()) {
      setGalatAlasan('Alasan penolakan wajib diisi.');
      return;
    }
    setMemproses(true);
    const hasil = await prosesVerifikasiPembayaran(pilihan.data.id, pilihan.setuju, pengguna.id, alasan.trim() || undefined);
    setMemproses(false);
    if (hasil) {
      setKesalahan(hasil);
      setPilihan(null);
      return;
    }
    tampilPesan(
      pilihan.setuju
        ? `Pembayaran ${pilihan.data.pengguna?.nama_lengkap ?? ''} berhasil diverifikasi. Keanggotaan kini aktif.`
        : `Pembayaran ${pilihan.data.pengguna?.nama_lengkap ?? ''} telah ditolak.`
    );
    setPilihan(null);
    setAlasan('');
    setGalatAlasan(null);
    await muat();
  };

  const menunggu = pembayaran.filter((t) => t.status === 'menunggu');
  const riwayat = pembayaran.filter((t) => t.status !== 'menunggu').slice(0, 15);

  const tampilBukti = (url: string | null | undefined) => {
    if (!url) return <span className="text-xs text-slate-400">Tidak ada</span>;
    const gambar = /\.(jpe?g|png|webp|gif)(\?|$)/i.test(url);
    if (gambar) {
      return (
        <button onClick={() => setBuktiBesar(url)} className="group relative" title="Klik untuk memperbesar">
          <img src={url} alt="Bukti pembayaran" className="h-10 w-14 rounded-lg object-cover border border-slate-200 group-hover:opacity-80" />
        </button>
      );
    }
    return (
      <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-dark hover:underline">
        <FileText className="h-3.5 w-3.5" /> Lihat PDF
      </a>
    );
  };

  return (
    <div className="space-y-4">
      {pesanSukses && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald/10 px-4 py-3 text-sm font-medium text-emerald-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {pesanSukses}
        </div>
      )}
      {kesalahan && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {kesalahan}
        </div>
      )}

      <div className="kartu p-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald/10">
            <ShieldCheck className="h-5 w-5 text-emerald-dark" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy">Verifikasi Pembayaran</h2>
            <p className="text-sm text-sekunder">Setujui untuk mengaktifkan keanggotaan, atau tolak dengan alasan.</p>
          </div>
        </div>
        <button onClick={muat} className="rounded-lg p-2 text-sekunder hover:bg-slate-100" aria-label="Muat ulang">
          <RefreshCcw className="h-4 w-4" />
        </button>
      </div>

      <div className="kartu">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-navy">Menunggu Verifikasi ({menunggu.length})</h3>
        </div>
        {memuat ? (
          <p className="px-5 py-10 text-center text-sm text-sekunder">Memuat data pembayaran...</p>
        ) : menunggu.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <Clock className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-sekunder">Tidak ada pembayaran yang menunggu verifikasi.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-sekunder">
                  <th className="px-5 py-3 font-medium">Nama / Kode</th>
                  <th className="px-5 py-3 font-medium">Paket</th>
                  <th className="px-5 py-3 font-medium">Tanggal</th>
                  <th className="px-5 py-3 font-medium">Jumlah</th>
                  <th className="px-5 py-3 font-medium">Metode</th>
                  <th className="px-5 py-3 font-medium">Bukti</th>
                  <th className="px-5 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {menunggu.map((t) => (
                  <tr key={t.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-navy">{t.pengguna?.nama_lengkap ?? '-'}</p>
                      <p className="font-mono text-xs text-sekunder">{t.pengguna?.kode_anggota ?? '-'}</p>
                    </td>
                    <td className="px-5 py-3.5 text-sekunder">{t.paket?.nama ?? '-'}</td>
                    <td className="px-5 py-3.5 text-sekunder">{formatTanggal(t.tanggal)}</td>
                    <td className="px-5 py-3.5 font-semibold text-navy">{formatRupiah(t.jumlah)}</td>
                    <td className="px-5 py-3.5 text-sekunder">{t.metode ?? '-'}</td>
                    <td className="px-5 py-3.5">{tampilBukti(t.bukti_url)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setPilihan({ data: t, setuju: true }); setAlasan(''); setGalatAlasan(null); }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-dark"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Setujui
                        </button>
                        <button
                          onClick={() => { setPilihan({ data: t, setuju: false }); setAlasan(''); setGalatAlasan(null); }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Tolak
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="kartu">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-navy">Riwayat Verifikasi</h3>
        </div>
        {memuat ? (
          <p className="px-5 py-10 text-center text-sm text-sekunder">Memuat riwayat...</p>
        ) : riwayat.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-sekunder">Belum ada riwayat verifikasi.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-sekunder">
                  <th className="px-5 py-3 font-medium">Nama / Kode</th>
                  <th className="px-5 py-3 font-medium">Paket</th>
                  <th className="px-5 py-3 font-medium">Jumlah</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Diverifikasi</th>
                  <th className="px-5 py-3 font-medium">Verifikator</th>
                </tr>
              </thead>
              <tbody>
                {riwayat.map((t) => (
                  <tr key={t.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-navy">{t.pengguna?.nama_lengkap ?? '-'}</p>
                      <p className="font-mono text-xs text-sekunder">{t.pengguna?.kode_anggota ?? '-'}</p>
                    </td>
                    <td className="px-5 py-3.5 text-sekunder">{t.paket?.nama ?? '-'}</td>
                    <td className="px-5 py-3.5 font-semibold text-navy">{formatRupiah(t.jumlah)}</td>
                    <td className="px-5 py-3.5">
                      <LencanaStatus status={t.status} />
                      {t.alasan_penolakan && (
                        <p className="mt-1 max-w-[180px] text-xs text-red-500">Alasan: {t.alasan_penolakan}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-sekunder">
                      {t.diverifikasi_pada
                        ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(t.diverifikasi_pada))
                        : '-'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-sekunder">{t.verifikator?.nama_lengkap ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {buktiBesar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 px-4" onClick={() => setBuktiBesar(null)}>
          <img src={buktiBesar} alt="Bukti pembayaran diperbesar" className="max-h-[85vh] max-w-full rounded-xl shadow-2xl" />
        </div>
      )}

      {pilihan && (
        <DialogKonfirmasi
          judul={pilihan.setuju ? 'Setujui Pembayaran?' : 'Tolak Pembayaran?'}
          pesan={
            pilihan.setuju
              ? `Pembayaran ${formatRupiah(pilihan.data.jumlah)} dari "${pilihan.data.pengguna?.nama_lengkap ?? '-'}" akan diverifikasi. Keanggotaan langsung aktif; jika masa lama masih berlaku, periode baru mulai satu hari setelahnya.`
              : `Pembayaran ${formatRupiah(pilihan.data.jumlah)} dari "${pilihan.data.pengguna?.nama_lengkap ?? '-'}" akan ditolak. Keanggotaan tidak diaktifkan.`
          }
          teksKonfirmasi={pilihan.setuju ? 'Ya, Setujui' : 'Ya, Tolak'}
          berjalan={memproses}
          onKonfirmasi={proses}
          onBatal={() => { setPilihan(null); setAlasan(''); setGalatAlasan(null); }}
        >
          {!pilihan.setuju && (
            <div className="mt-4">
              <label className="label-form">Alasan Penolakan (wajib)</label>
              <textarea
                rows={2}
                className="kolom-form resize-none"
                placeholder="Contoh: Bukti pembayaran tidak jelas"
                value={alasan}
                onChange={(e) => { setAlasan(e.target.value); setGalatAlasan(null); }}
              />
              {galatAlasan && <p className="mt-1 text-xs text-red-600">{galatAlasan}</p>}
            </div>
          )}
        </DialogKonfirmasi>
      )}
    </div>
  );
}
