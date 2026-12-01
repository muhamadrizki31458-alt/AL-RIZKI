import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { formatRupiah, STORE_CONTACT } from '../data/products.ts';
import { AlRizkyLogo } from './AlRizkyLogo.tsx';
import type {
  CartItem,
  CourierCode,
  CourierOption,
  OrderRecord,
  PaymentMethod,
} from '../types.ts';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  sessionId: string;
  cart: CartItem[];
  resumeOrder: OrderRecord | null;
  onClose: () => void;
  onUpdateQty: (productId: string, variant: string, delta: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: OrderRecord) => void;
  onTrackOrder: (trackingNumber: string) => void;
}

type CheckoutStep = 'cart' | 'shipping' | 'payment' | 'gateway';

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  label: string;
  subtitle: string;
}[] = [
  {
    id: 'QRIS',
    label: 'QRIS Instan',
    subtitle: 'GoPay, OVO, DANA, ShopeePay & Mobile Banking',
  },
  {
    id: 'VA_BCA',
    label: 'BCA Virtual Account',
    subtitle: 'Verifikasi otomatis tanpa perlu kirim bukti transfer',
  },
  {
    id: 'VA_MANDIRI',
    label: 'Mandiri Virtual Account',
    subtitle: 'Bayar via Livin’ by Mandiri atau ATM Mandiri',
  },
  {
    id: 'VA_BRI',
    label: 'BRI BRIVA',
    subtitle: 'Bayar mudah lewat BRImo dan jaringan ATM BRI',
  },
  {
    id: 'CARD',
    label: 'Kartu Debit / Kredit',
    subtitle: 'Visa, Mastercard, dan JCB terproteksi 3D Secure',
  },
  {
    id: 'COD',
    label: 'Bayar di Tempat (COD)',
    subtitle: 'Bayar tunai langsung ke kurir saat paket tiba',
  },
];

function QrisMatrixSvg({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    const size = 21;
    const grid: boolean[][] = Array.from({ length: size }, () =>
      Array(size).fill(false)
    );
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = isBorder || isCenter;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inFinder =
          (r < 8 && c < 8) ||
          (r < 8 && c >= size - 8) ||
          (r >= size - 8 && c < 8);
        if (inFinder) continue;
        hash ^= r * 31 + c * 17;
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (hash >>> 0) % 10 < 5;
      }
    }
    return grid;
  }, [seed]);

  return (
    <svg
      viewBox="0 0 21 21"
      className="h-44 w-44 rounded-lg border border-slate-200 bg-white p-2.5"
      role="img"
      aria-label="Kode QRIS Pembayaran"
    >
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0F172A" />
          ) : null
        )
      )}
    </svg>
  );
}

export function CartCheckoutDrawer({
  isOpen,
  sessionId,
  cart,
  resumeOrder,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
  onTrackOrder,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<CheckoutStep>('cart');
  const [couriers, setCouriers] = useState<CourierOption[]>([]);
  const [freeThreshold, setFreeThreshold] = useState(500000);
  const [selectedCourier, setSelectedCourier] = useState<CourierCode>('JNE_REG');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');

  // Shipping form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');

  // Card UI state (never sent in full; only last 4 digits)
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [paying, setPaying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedVa, setCopiedVa] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(900);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  useEffect(() => {
    if (!isOpen) return;
    if (resumeOrder) {
      setActiveOrder(resumeOrder);
      setStep('gateway');
      setErrorMsg('');
    } else {
      setActiveOrder(null);
      setStep('cart');
      setErrorMsg('');
    }
  }, [isOpen, resumeOrder]);

  useEffect(() => {
    if (!isOpen) return;
    fetch(`/api/couriers?subtotal=${subtotal}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.couriers)) {
          setCouriers(data.couriers);
        }
        if (typeof data.freeShippingThreshold === 'number') {
          setFreeThreshold(data.freeShippingThreshold);
        }
      })
      .catch(() => {
        // Fallback rates if network temporarily blips
        setCouriers([
          {
            code: 'JNE_REG',
            name: 'JNE Reguler',
            eta: '2–3 Hari Kerja',
            baseRate: 18000,
            effectiveRate: subtotal >= 500000 ? 0 : 18000,
            isFreeApplied: subtotal >= 500000,
          },
          {
            code: 'JNT_EXP',
            name: 'J&T Express',
            eta: '2–3 Hari Kerja',
            baseRate: 17000,
            effectiveRate: subtotal >= 500000 ? 0 : 17000,
            isFreeApplied: subtotal >= 500000,
          },
        ]);
      });
  }, [isOpen, subtotal]);

  useEffect(() => {
    if (step !== 'gateway' || !activeOrder || activeOrder.paymentStatus !== 'PENDING') {
      return;
    }
    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(activeOrder.paymentMeta.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    updateTimer();
    const id = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(id);
  }, [step, activeOrder]);

  if (!isOpen) return null;

  const currentCourier = couriers.find((c) => c.code === selectedCourier);
  const shippingCost = currentCourier ? currentCourier.effectiveRate : 18000;
  const grandTotal = subtotal + shippingCost;
  const remainingForFreeShipping = Math.max(0, freeThreshold - subtotal);

  const handleShippingNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim() || !city.trim() || !postalCode.trim()) {
      setErrorMsg('Mohon lengkapi nama, nomor WhatsApp, alamat, kota, dan kode pos.');
      return;
    }
    setErrorMsg('');
    setStep('payment');
  };

  const handleCreateOrder = async () => {
    setErrorMsg('');
    if (paymentMethod === 'CARD') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12 || !cardExpiry.trim() || cardCvv.trim().length < 3) {
        setErrorMsg('Mohon lengkapi nomor kartu, masa berlaku, dan kode CVV.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-Id': sessionId,
        },
        body: JSON.stringify({
          customer: {
            name: name.trim(),
            phone: phone.trim(),
            address: address.trim(),
            city: city.trim(),
            postalCode: postalCode.trim(),
          },
          courierCode: selectedCourier,
          paymentMethod,
          cardLast4: cardNumber.replace(/\D/g, '').slice(-4),
          items: cart.map((item) => ({
            productId: item.productId,
            variant: item.variant,
            qty: item.qty,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal membuat pesanan. Silakan coba kembali.');
        return;
      }
      setActiveOrder(data.order);
      onOrderCreated(data.order);
      onClearCart();
      setStep('gateway');
    } catch {
      setErrorMsg('Terjadi kendala koneksi saat memproses pesanan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!activeOrder) return;
    setPaying(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/orders/${activeOrder.orderId}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-Id': sessionId,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal memverifikasi pembayaran.');
        return;
      }
      setActiveOrder(data.order);
      onOrderCreated(data.order);
    } catch {
      setErrorMsg('Gagal terhubung ke layanan verifikasi pembayaran.');
    } finally {
      setPaying(false);
    }
  };

  const handleCopyVa = async (va: string) => {
    try {
      await navigator.clipboard.writeText(va);
      setCopiedVa(true);
      window.setTimeout(() => setCopiedVa(false), 2000);
    } catch {
      setCopiedVa(false);
    }
  };

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const stepTitle: Record<CheckoutStep, string> = {
    cart: 'Keranjang Belanja',
    shipping: 'Alamat & Pengiriman',
    payment: 'Pembayaran Terintegrasi',
    gateway:
      activeOrder?.paymentStatus === 'PENDING'
        ? 'Selesaikan Pembayaran'
        : 'Pesanan Terkonfirmasi',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={stepTitle[step]}
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            {(step === 'shipping' || step === 'payment') && (
              <button
                type="button"
                onClick={() => setStep(step === 'payment' ? 'shipping' : 'cart')}
                aria-label="Kembali"
                className="flex min-h-[44px] min-w-[44px] -ml-2 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {stepTitle[step]}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {errorMsg && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
              {errorMsg}
            </div>
          )}

          {/* STEP 1: CART */}
          {step === 'cart' && (
            <>
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <p className="mt-4 font-display text-lg font-semibold text-slate-900">
                    Keranjang masih kosong
                  </p>
                  <p className="mt-1.5 max-w-xs text-sm text-slate-500">
                    Pilih sajadah, mukena, sarung, atau perlengkapan ibadah pilihan Anda dari katalog.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 min-h-[44px] rounded-xl bg-emerald-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
                  >
                    Lihat Koleksi
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Free shipping progress */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                    <div className="flex items-center justify-between text-slate-700">
                      <span>
                        {remainingForFreeShipping === 0
                          ? 'Selamat! Anda mendapat subsidi Gratis Ongkir Rp 18.000'
                          : `Tambah ${formatRupiah(remainingForFreeShipping)} lagi untuk subsidi Gratis Ongkir`}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-emerald-800 transition-all duration-300"
                        style={{
                          width: `${Math.min(100, Math.round((subtotal / freeThreshold) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Items */}
                  <ul className="divide-y divide-slate-200">
                    {cart.map((item) => (
                      <li
                        key={`${item.productId}-${item.variant}`}
                        className="flex gap-3.5 py-4"
                      >
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-stone-100">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-[#ECE7DF] px-1 text-center text-[9px] font-semibold leading-tight text-slate-700">
                              {item.category}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-semibold text-slate-900">
                                {item.name}
                              </h3>
                              <p className="mt-0.5 text-xs text-slate-500">
                                Varian: {item.variant}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.productId, item.variant)}
                              aria-label={`Hapus ${item.name}`}
                              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-sm font-semibold text-slate-900 tabular-nums">
                              {formatRupiah(item.price * item.qty)}
                            </span>
                            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.productId, item.variant, -1)}
                                aria-label="Kurangi jumlah"
                                className="flex min-h-[40px] min-w-[40px] items-center justify-center text-slate-700 hover:bg-slate-50"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[28px] text-center text-xs font-semibold tabular-nums">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.productId, item.variant, 1)}
                                aria-label="Tambah jumlah"
                                className="flex min-h-[40px] min-w-[40px] items-center justify-center text-slate-700 hover:bg-slate-50"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {/* STEP 2: SHIPPING */}
          {step === 'shipping' && (
            <form id="shipping-form" onSubmit={handleShippingNext} className="space-y-5">
              <div className="space-y-3.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Data Penerima
                </h3>
                <div>
                  <label htmlFor="cust-name" className="block text-xs font-medium text-slate-700">
                    Nama Lengkap
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Siti Nurhaliza"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/20"
                  />
                </div>
                <div>
                  <label htmlFor="cust-phone" className="block text-xs font-medium text-slate-700">
                    Nomor WhatsApp (untuk notifikasi resi)
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812-3456-7890"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/20"
                  />
                </div>
                <div>
                  <label htmlFor="cust-addr" className="block text-xs font-medium text-slate-700">
                    Alamat Lengkap
                  </label>
                  <textarea
                    id="cust-addr"
                    required
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Nama jalan, nomor rumah, RT/RW, patokan"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/20"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cust-city" className="block text-xs font-medium text-slate-700">
                      Kota / Kabupaten
                    </label>
                    <input
                      id="cust-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Jakarta Selatan"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="cust-zip" className="block text-xs font-medium text-slate-700">
                      Kode Pos
                    </label>
                    <input
                      id="cust-zip"
                      type="text"
                      inputMode="numeric"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="12730"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 tabular-nums focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/20"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Pilih Layanan Kurir (Resi Otomatis)
                </h3>
                <div className="space-y-2">
                  {couriers.map((courier) => {
                    const active = selectedCourier === courier.code;
                    return (
                      <button
                        key={courier.code}
                        type="button"
                        onClick={() => setSelectedCourier(courier.code)}
                        className={`flex min-h-[56px] w-full items-center justify-between rounded-xl border p-3.5 text-left transition-colors ${
                          active
                            ? 'border-emerald-800 bg-emerald-50/70'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <Truck className="h-4 w-4 text-emerald-800" />
                            <span>{courier.name}</span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Estimasi tiba {courier.eta} · Pelacakan otomatis aktif
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          {courier.effectiveRate === 0 ? (
                            <span className="text-sm font-semibold text-emerald-800">Gratis</span>
                          ) : (
                            <span className="text-sm font-semibold text-slate-900">
                              {formatRupiah(courier.effectiveRate)}
                            </span>
                          )}
                          {courier.isFreeApplied && (
                            <p className="text-[11px] text-slate-400 line-through">
                              {formatRupiah(courier.baseRate)}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>
          )}

          {/* STEP 3: INTEGRATED PAYMENT SELECTION */}
          {step === 'payment' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Metode Pembayaran Terintegrasi
                </h3>
                <div className="mt-2.5 space-y-2">
                  {PAYMENT_OPTIONS.map((option) => {
                    const active = paymentMethod === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setPaymentMethod(option.id)}
                        className={`flex min-h-[56px] w-full items-center justify-between rounded-xl border p-3.5 text-left transition-colors ${
                          active
                            ? 'border-emerald-800 bg-emerald-50/70'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 text-emerald-800">
                            {option.id === 'QRIS' ? (
                              <QrCode className="h-4 w-4" />
                            ) : option.id === 'CARD' ? (
                              <CreditCard className="h-4 w-4" />
                            ) : (
                              <ShieldCheck className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{option.label}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{option.subtitle}</p>
                          </div>
                        </div>
                        <div
                          className={`h-4 w-4 shrink-0 rounded-full border-2 ${
                            active
                              ? 'border-emerald-800 bg-emerald-800'
                              : 'border-slate-300 bg-white'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {paymentMethod === 'CARD' && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-700">Detail Kartu (3D Secure)</p>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="Nomor Kartu · 4242 4242 4242 4242"
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm tabular-nums"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="MM/YY"
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm tabular-nums"
                    />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="CVV"
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm tabular-nums"
                    />
                  </div>
                </div>
              )}

              {/* Order Summary */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal Produk</span>
                  <span className="tabular-nums">{formatRupiah(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Ongkos Kirim ({currentCourier?.name || 'Kurir'})</span>
                  <span className="tabular-nums">
                    {shippingCost === 0 ? 'Gratis' : formatRupiah(shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Biaya Layanan Pembayaran</span>
                  <span className="tabular-nums">Rp 0</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-semibold text-slate-900">
                  <span>Total Tagihan</span>
                  <span className="tabular-nums">{formatRupiah(grandTotal)}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: PAYMENT GATEWAY / CONFIRMATION */}
          {step === 'gateway' && activeOrder && (
            <div className="space-y-5">
              {activeOrder.paymentStatus === 'PENDING' ? (
                <>
                  <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    <span className="font-medium">Batas waktu pembayaran</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatCountdown(secondsLeft)}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center">
                    <div className="mb-2 flex items-center justify-center gap-2">
                      <AlRizkyLogo size={26} />
                      <span className="font-display text-sm font-semibold text-emerald-950">
                        AL-RIZKY
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-500">
                      Order {activeOrder.orderId} · {activeOrder.paymentMeta.referenceCode}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                      {formatRupiah(activeOrder.totalAmount)}
                    </p>

                    {activeOrder.paymentMethod === 'QRIS' && (
                      <div className="mt-5 flex flex-col items-center">
                        <QrisMatrixSvg seed={activeOrder.orderId} />
                        <p className="mt-3 text-xs font-semibold text-slate-800">
                          NMID: ID1020261130ALRIZKY
                        </p>
                        <p className="mt-1 max-w-xs text-xs text-slate-500">
                          Pindai kode QRIS di atas melalui aplikasi e-wallet atau mobile banking Anda, lalu tekan konfirmasi di bawah.
                        </p>
                      </div>
                    )}

                    {activeOrder.paymentMeta.vaNumber && (
                      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
                        <p className="text-xs text-slate-500">Nomor Virtual Account</p>
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="font-mono text-lg font-semibold tracking-wide text-slate-900 tabular-nums">
                            {activeOrder.paymentMeta.vaNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyVa(activeOrder.paymentMeta.vaNumber || '')}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            <span>{copiedVa ? 'Tersalin' : 'Salin'}</span>
                          </button>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">
                          Transfer sesuai nominal tepat hingga digit terakhir agar verifikasi berjalan otomatis.
                        </p>
                      </div>
                    )}

                    {activeOrder.paymentMethod === 'CARD' && (
                      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs text-slate-600">
                        <p className="font-semibold text-slate-800">
                          Otorisasi Kartu (•••• {activeOrder.paymentMeta.cardLast4 || '4242'})
                        </p>
                        <p className="mt-1">
                          Tekan tombol di bawah untuk menyelesaikan otentikasi 3D Secure dan menerbitkan resi otomatis.
                        </p>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={paying}
                    onClick={handleConfirmPayment}
                    className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
                  >
                    {paying ? 'Memverifikasi Pembayaran...' : 'Konfirmasi Pembayaran Sekarang'}
                  </button>
                </>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-900 text-white">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h3 className="mt-3 font-display text-xl font-semibold text-slate-900">
                      {activeOrder.paymentStatus === 'COD_CONFIRMED'
                        ? 'Pesanan COD Dikonfirmasi'
                        : 'Pembayaran Berhasil Diterima'}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">
                      Order {activeOrder.orderId} sedang disiapkan untuk pengiriman otomatis.
                    </p>

                    {activeOrder.trackingNumber && (
                      <div className="mt-4 rounded-xl border border-emerald-200 bg-white p-3.5">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                          Nomor Resi Otomatis ({activeOrder.courier.name})
                        </p>
                        <p className="mt-1 font-mono text-base font-bold text-emerald-900 tabular-nums">
                          {activeOrder.trackingNumber}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Penerima</span>
                      <span className="font-medium text-slate-900">
                        {activeOrder.customer.name}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Tujuan</span>
                      <span className="font-medium text-slate-900">
                        {activeOrder.customer.city}, {activeOrder.customer.postalCode}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Dibayar</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(activeOrder.totalAmount)}
                      </span>
                    </div>
                  </div>

                  {activeOrder.trackingNumber && (
                    <button
                      type="button"
                      onClick={() => {
                        const resi = activeOrder.trackingNumber!;
                        onClose();
                        onTrackOrder(resi);
                      }}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 text-sm font-semibold text-white hover:bg-emerald-800"
                    >
                      <Truck className="h-4 w-4" />
                      <span>Lacak Pengiriman Otomatis</span>
                    </button>
                  )}

                  <p className="text-center text-xs text-slate-500">
                    Butuh bantuan pesanan? Hubungi CS{' '}
                    <a
                      href={STORE_CONTACT.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-emerald-800 underline underline-offset-2"
                    >
                      {STORE_CONTACT.phoneDisplay}
                    </a>
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer CTA */}
        {step === 'cart' && cart.length > 0 && (
          <div className="border-t border-slate-200 bg-white p-5 pb-safe">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="text-slate-600">Subtotal</span>
              <span className="text-base font-bold text-slate-900 tabular-nums">
                {formatRupiah(subtotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep('shipping')}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              Lanjut ke Pengiriman
            </button>
          </div>
        )}

        {step === 'shipping' && (
          <div className="border-t border-slate-200 bg-white p-5 pb-safe">
            <button
              type="submit"
              form="shipping-form"
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              Pilih Metode Pembayaran
            </button>
          </div>
        )}

        {step === 'payment' && (
          <div className="border-t border-slate-200 bg-white p-5 pb-safe">
            <button
              type="button"
              disabled={submitting}
              onClick={handleCreateOrder}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting
                ? 'Memproses Gateway Pembayaran...'
                : `Bayar Sekarang · ${formatRupiah(grandTotal)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
