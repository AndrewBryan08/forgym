import { useEffect, useMemo, useState } from 'react';
import { CreditCard, RefreshCcw, AlertCircle, Search, Eye, CheckCircle2, XCircle, FileText } from 'lucide-react';
import LencanaStatus from '@/komponen/ui/LencanaStatus';
import { formatRupiah } from '@/utils/formatRupiah';
import { formatTanggal } from '@/utils/formatTanggal';
import {
  ambilSemuaPembayaranLengkap,
  koreksiPembayaran,
  type BarisPembayaranLengkap,
} from '@/lib/ModelPembayaran';

type FilterStatus = 'semua' | 'aktif' | 'menunggu' | 'ditolak';

const labelStatus: Record<FilterStatus, string> = {
  semua: 'Semua Status',
  aktif: 'Terverifikasi',
  menunggu: 'Menunggu',
  ditolak: 'Ditolak',
};

export default function HalamanKelolaPembayaran() {
  const [pembayaran, setPembayaran] = useState<BarisPembayaranLengkap[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [pesanSukses, setPesanSukses] = useState<string | null>(null);

  const [kataCari, setKataCari] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('semua');
  const [tanggalAwal, setTanggalAwal] = useState('');
  const [tanggalAkhir, setTanggalAkhir] = useState('');

  const [detail, setDetail] = useState<BarisPembayaranLengkap | null>(null);
  const [koreksi, setKoreksi] = useState<BarisPembayaranLengkap | null>(null);
  const [jumlahBaru, setJumlahBaru] = useState('');
  const [metodeBaru, setMetodeBaru] = useState('Tunai');
  const [statusBaru, setStatusBaru] = useState<'aktif' | 'menunggu' | 'ditolak'>('menunggu');
  const [galatKoreksi, setGalatKoreksi] = useState<string | null>(null);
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
    setTimeout(() => setPesanSukses(null), 4000);
  };

  const hasil = useMemo(() => {
    const kata = kataCari.trim().toLowerCase();
    return pembayaran.filter((t) => {
      if (filterStatus !== 'semua' && t.status !== filterStatus) return false;
      if (tanggalAwal && t.tanggal < tanggalAwal) return false;
      if (tanggalAkhir && t.tanggal > tanggalAkhir) return false;
      if (!kata) return true;
      return (
        (t.pengguna?.nama_lengkap ?? '').toLowerCase().includes(kata) ||
        (t.pengguna?.kode_anggota ?? '').toLowerCase().includes(kata) ||
        (t.paket?.nama ?? '').toLowerCase().includes(kata) ||
        String(t.jumlah).includes(kata)
      );
    });
  }, [pembayaran, kataCari, filterStatus, tanggalAwal, tanggalAkhir]);

  const totalTerverifikasi = hasil.filter((t) => t.status === 'aktif').reduce((j, t) => j + t.jumlah, 0);

  const bukaKoreksi = (t: BarisPembayaranLengkap) => {
    setKoreksi(t);
    setJumlahBaru(String(t.jumlah));
    setMetodeBaru(t.metode ?? 'Tunai');
    setStatusBaru(t.status);
    setGalatKoreksi(null);
  };

  const simpanKoreksi = async () => {
    if (!koreksi) return;
    const jumlah = Number(jumlahBaru);
    if (!jumlahBaru || Number.isNaN(jumlah) || jumlah <= 0) {
      setGalatKoreksi('Jumlah harus berupa angka lebih dari 0.');
      return;
    }
    setMemproses(true);
    const hasilSimpan = await koreksiPembayaran(koreksi.id, {
      jumlah,
      metode: metodeBaru,
      status: statusBaru,
    });
    setMemproses(false);
    if (hasilSimpan) {
      setGalatKoreksi(hasilSimpan);
      return;
    }
    setKoreksi(null);
    tampilPesan('Data pembayaran berhasil dikoreksi.');
    await muat();
  };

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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="kartu p-5">
          <p className="text-sm font-medium text-sekunder">Hasil Ditampilkan</p>
          <p className="mt-1 text-2xl font-bold text-navy">{hasil.length} transaksi</p>
        </div>
        <div className="kartu p-5">
          <p className="text-sm font-medium text-sekunder">Total Terverifikasi (hasil filter)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-dark">{formatRupiah(totalTerverifikasi)}</p>
        </div>
        <div className="kartu p-5 flex items-center justify-between">
          <p className="text-sm font-medium text-sekunder">Kelola Pembayaran</p>
          <button onClick={muat} className="rounded-lg p-2 text-sekunder hover:bg-slate-100" aria-label="Muat ulang">
            <RefreshCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="kartu p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="text" className="kolom-form pl-9" placeholder="Cari nama, kode, paket..."
              value={kataCari} onChange={(e) => setKataCari(e.target.value)} />
          </div>
          <select className="kolom-form" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}>
            {Object.entries(labelStatus).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <div>
            <label className="mb-1 block text-xs text-sekunder">Dari Tanggal</label>
            <input type="date" className="kolom-form" value={tanggalAwal} onChange={(e) => setTanggalAwal(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-sekunder">Sampai Tanggal</label>
            <input type="date" className="kolom-form" value={tanggalAkhir} onChange={(e) => setTanggalAkhir(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="kartu">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-navy">
            <CreditCard className="h-4 w-4 text-emerald-dark" />
            Seluruh Transaksi Pembayaran
          </h2>
        </div>
        {memuat ? (
          <p className="px-5 py-10 text-center text-sm text-sekunder">Memuat transaksi...</p>
        ) : hasil.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-sekunder">Tidak ada transaksi yang cocok dengan pencarian atau filter.</p>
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
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {hasil.map((t) => (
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
                    <td className="px-5 py-3.5"><LencanaStatus status={t.status} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setDetail(t)}
                          className="rounded-lg p-2 text-sekunder hover:bg-slate-100 hover:text-navy"
                          aria-label="Lihat detail" title="Detail">
                          <Eye className="h-4 w-4" />
                        </button>
                        <button onClick={() => bukaKoreksi(t)}
                          className="rounded-lg p-2 text-sekunder hover:bg-slate-100 hover:text-navy"
                          aria-label="Koreksi pembayaran" title="Koreksi">
                          <XCircle className="h-4 w-4" />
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

      {detail && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/50 px-4 py-8" onClick={() => setDetail(null)}>
          <div className="kartu w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-navy">Detail Transaksi</h3>
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              {([
                ['Nama Anggota', detail.pengguna?.nama_lengkap ?? '-'],
                ['Kode Anggota', detail.pengguna?.kode_anggota ?? '-'],
                ['Paket', detail.paket?.nama ?? '-'],
                ['Tanggal Pembayaran', formatTanggal(detail.tanggal)],
                ['Jumlah', formatRupiah(detail.jumlah)],
                ['Metode', detail.metode ?? '-'],
                ['Status', labelStatus[detail.status]],
                ['Diverifikasi Oleh', detail.verifikator?.nama_lengkap ?? '-'],
                ['Waktu Verifikasi', detail.diverifikasi_pada
                  ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(detail.diverifikasi_pada))
                  : '-'],
                ['Alasan Penolakan', detail.alasan_penolakan || '-'],
              ]).map(([label, nilai]) => (
                <div key={label} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-sekunder shrink-0">{label}</dt>
                  <dd className="text-right font-medium text-navy break-words">{nilai}</dd>
                </div>
              ))}
            </dl>
            {detail.bukti_url && (
              <div className="mt-4">
                <p className="label-form">Bukti Pembayaran</p>
                {tampilBukti(detail.bukti_url)}
              </div>
            )}
            <div className="mt-4 flex justify-end">
              <button onClick={() => setDetail(null)} className="tombol-utama">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {koreksi && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/50 px-4 py-8" onClick={() => setKoreksi(null)}>
          <div className="kartu w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-navy">Koreksi Pembayaran</h3>
            <p className="mt-1 text-sm text-sekunder">
              Transaksi {koreksi.pengguna?.nama_lengkap ?? '-'} — {koreksi.paket?.nama ?? '-'}
            </p>

            {galatKoreksi && (
              <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{galatKoreksi}</div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <label className="label-form">Jumlah (Rupiah)</label>
                <input type="number" min="0" step="1000" className="kolom-form" value={jumlahBaru}
                  onChange={(e) => setJumlahBaru(e.target.value)} />
                {jumlahBaru && !Number.isNaN(Number(jumlahBaru)) && Number(jumlahBaru) > 0 && (
                  <p className="mt-1 text-xs text-emerald-dark">{formatRupiah(Number(jumlahBaru))}</p>
                )}
              </div>
              <div>
                <label className="label-form">Metode Pembayaran</label>
                <select className="kolom-form" value={metodeBaru} onChange={(e) => setMetodeBaru(e.target.value)}>
                  {['Tunai', 'Transfer', 'QRIS'].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-form">Status Pembayaran</label>
                <select className="kolom-form" value={statusBaru}
                  onChange={(e) => setStatusBaru(e.target.value as 'aktif' | 'menunggu' | 'ditolak')}>
                  <option value="menunggu">Menunggu</option>
                  <option value="aktif">Terverifikasi</option>
                  <option value="ditolak">Ditolak</option>
                </select>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setKoreksi(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-navy hover:bg-slate-50">
                Batal
              </button>
              <button onClick={simpanKoreksi} disabled={memproses} className="tombol-utama">
                {memproses ? 'Menyimpan...' : 'Simpan Koreksi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {buktiBesar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 px-4" onClick={() => setBuktiBesar(null)}>
          <img src={buktiBesar} alt="Bukti pembayaran diperbesar" className="max-h-[85vh] max-w-full rounded-xl shadow-2xl" />
        </div>
      )}
    </div>
  );
}
