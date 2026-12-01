import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  PackageCheck,
  RefreshCw,
  Search,
  Truck,
} from 'lucide-react';
import { STORE_CONTACT } from '../data/products.ts';
import type { OrderRecord, ShipmentCheckpoint } from '../types.ts';

interface TrackingData {
  orderId: string;
  trackingNumber: string;
  courier: {
    code: string;
    name: string;
    eta: string;
    shippingCost: number;
  };
  recipientName: string;
  destinationCity: string;
  paymentStatus: string;
  shipmentStage: number;
  lastTrackingUpdate?: string;
  items: { name: string; variant: string; qty: number }[];
  checkpoints: ShipmentCheckpoint[];
}

interface TrackingViewProps {
  initialQuery?: string;
  userOrders: OrderRecord[];
}

export function TrackingView({ initialQuery = '', userOrders }: TrackingViewProps) {
  const [query, setQuery] = useState(initialQuery || 'JNE-NR20261101');
  const [tracking, setTracking] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchTracking = async (targetQuery: string, silent = false) => {
    const cleaned = targetQuery.trim();
    if (!cleaned) return;
    if (!silent) setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/tracking/${encodeURIComponent(cleaned)}`);
      const data = await res.json();
      if (!res.ok) {
        setTracking(null);
        setErrorMsg(data.error || 'Nomor resi tidak ditemukan.');
        return;
      }
      setTracking(data.tracking);
    } catch {
      if (!silent) setErrorMsg('Gagal menghubungi server pelacakan.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      fetchTracking(initialQuery);
    } else {
      fetchTracking('JNE-NR20261101');
    }
  }, [initialQuery]);

  // Automatic background courier sync every 6 seconds when live monitoring is active
  useEffect(() => {
    if (!autoRefresh || !tracking || tracking.shipmentStage >= 5) return;
    const id = window.setInterval(() => {
      fetchTracking(tracking.trackingNumber, true);
    }, 6000);
    return () => window.clearInterval(id);
  }, [autoRefresh, tracking]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTracking(query);
  };

  const handleAdvanceStage = async () => {
    if (!tracking || tracking.shipmentStage >= 5) return;
    setAdvancing(true);
    try {
      const res = await fetch(
        `/api/tracking/${encodeURIComponent(tracking.trackingNumber)}/advance`,
        { method: 'POST' }
      );
      const data = await res.json();
      if (res.ok && data.tracking) {
        setTracking(data.tracking);
      }
    } finally {
      setAdvancing(false);
    }
  };

  const formatTimeId = (iso: string) => {
    if (!iso) return 'Menunggu pembaruan';
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  };

  const quickResiList = [
    ...userOrders
      .filter((o) => o.trackingNumber)
      .map((o) => ({
        label: `${o.trackingNumber} (Pesanan Anda)`,
        value: o.trackingNumber!,
      })),
    { label: 'JNE-NR20261101 (Contoh Bandung)', value: 'JNE-NR20261101' },
    { label: 'SCP-NR20261102 (Contoh Surabaya)', value: 'SCP-NR20261102' },
  ];

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-slate-500">
          Pelacakan Otomatis · Sinkronisasi Kurir Real-Time
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Lacak Pengiriman Paket
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Masukkan nomor resi atau nomor pesanan Anda untuk memantau posisi paket secara otomatis dari gudang hingga tiba di rumah.
        </p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Contoh: JNE-NR20261101 atau NR-2611-1001"
            aria-label="Nomor Resi atau Nomor Pesanan"
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 font-mono text-sm text-slate-900 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/20"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="min-h-[48px] shrink-0 rounded-xl bg-emerald-900 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
        >
          {loading ? 'Mencari...' : 'Lacak Resi'}
        </button>
      </form>

      {/* Quick-Select Samples & User Orders */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500">Coba cepat:</span>
        {quickResiList.slice(0, 4).map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => {
              setQuery(item.value);
              fetchTracking(item.value);
            }}
            className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              tracking?.trackingNumber === item.value
                ? 'border-emerald-800 bg-emerald-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {tracking && (
        <div className="mt-8 space-y-6">
          {/* Summary Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{tracking.courier.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>Order {tracking.orderId}</span>
                  <span aria-hidden="true">·</span>
                  <span>Estimasi {tracking.courier.eta}</span>
                </div>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {tracking.trackingNumber}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setAutoRefresh((v) => !v)}
                  className={`min-h-[40px] rounded-lg border px-3.5 text-xs font-medium transition-colors ${
                    autoRefresh
                      ? 'border-emerald-800 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {autoRefresh ? 'Pantau Otomatis: Aktif' : 'Pantau Otomatis: Jeda'}
                </button>
                {tracking.shipmentStage < 5 && (
                  <button
                    type="button"
                    disabled={advancing}
                    onClick={handleAdvanceStage}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${advancing ? 'animate-spin' : ''}`} />
                    <span>Perbarui Tahap Kurir</span>
                  </button>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>
                  Tahap {tracking.shipmentStage} dari 5 · Tujuan {tracking.destinationCity}
                </span>
                <span className="tabular-nums text-emerald-800">
                  {tracking.shipmentStage * 20}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-800 transition-all duration-500"
                  style={{ width: `${tracking.shipmentStage * 20}%` }}
                />
              </div>
            </div>

            {/* Recipient & Items */}
            <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2">
              <div>
                <span className="text-slate-500">Penerima &amp; Kota Tujuan</span>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {tracking.recipientName} — {tracking.destinationCity}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Isi Paket</span>
                <p className="mt-0.5 font-medium text-slate-800">
                  {tracking.items.map((i) => `${i.name} (${i.qty}×)`).join(', ')}
                </p>
              </div>
            </div>
          </div>

          {/* Chronological Automated Timeline */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Riwayat Perjalanan Paket
            </h2>
            <ol className="mt-5 space-y-5">
              {[...tracking.checkpoints].reverse().map((cp) => {
                const isActive = cp.current;
                const isDone = cp.completed || cp.current;
                return (
                  <li key={cp.stage} className="relative flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                          isActive
                            ? 'border-emerald-800 bg-emerald-900 text-white'
                            : isDone
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-slate-50 text-slate-400'
                        }`}
                      >
                        {cp.stage === 5 && isDone ? (
                          <PackageCheck className="h-4 w-4" />
                        ) : isActive ? (
                          <Truck className="h-4 w-4" />
                        ) : isDone ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <MapPin className="h-4 w-4" />
                        )}
                      </div>
                    </div>
                    <div className="flex-1 pb-2">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3
                          className={`text-sm font-semibold ${
                            isDone ? 'text-slate-900' : 'text-slate-400'
                          }`}
                        >
                          {cp.title}
                        </h3>
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {formatTimeId(cp.timestamp)}
                        </span>
                      </div>
                      <p
                        className={`mt-0.5 text-xs font-medium ${
                          isDone ? 'text-emerald-800' : 'text-slate-400'
                        }`}
                      >
                        {cp.location}
                      </p>
                      <p
                        className={`mt-1 text-xs leading-relaxed ${
                          isDone ? 'text-slate-600' : 'text-slate-400'
                        }`}
                      >
                        {cp.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
            <div className="text-xs text-slate-600">
              <p className="font-semibold text-slate-900">Kendala pengiriman atau perubahan alamat?</p>
              <p className="mt-0.5">
                Hubungi layanan pelanggan Toko AL-RIZKY di{' '}
                <span className="font-mono font-semibold text-slate-900">{STORE_CONTACT.phoneDisplay}</span>
              </p>
            </div>
            <a
              href={STORE_CONTACT.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-emerald-800 bg-emerald-50 px-4 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              Chat WhatsApp CS
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
