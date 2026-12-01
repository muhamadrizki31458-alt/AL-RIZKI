import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Package,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { AlRizkyLogo } from './components/AlRizkyLogo.tsx';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer.tsx';
import { OrdersView } from './components/OrdersView.tsx';
import { ProductDetailSheet } from './components/ProductDetailSheet.tsx';
import { ProductVisual } from './components/ProductVisual.tsx';
import { TrackingView } from './components/TrackingView.tsx';
import {
  formatRupiah,
  HERO_BANNER_URL,
  PRODUCTS,
  STORE_CONTACT,
} from './data/products.ts';
import type {
  CartItem,
  OrderRecord,
  Product,
  ProductCategory,
} from './types.ts';

type ActiveTab = 'shop' | 'tracking' | 'orders';

const CATEGORIES: ProductCategory[] = [
  'Semua',
  'Sarung',
  'Jubah & Busana',
  'Parfum & Bukhur',
  'Siwak & Tasbih',
  "Sajadah & Al-Qur'an",
];

function getOrCreateSessionId(): string {
  const key = 'alrizky_session';
  try {
    const existing = window.localStorage.getItem(key);
    if (existing) return existing;
    const next =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(key, next);
    return next;
  } catch {
    return `sess-${Date.now()}`;
  }
}

function MihrabOrnamentIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 21V11.5C5 6.8 8.2 3.5 12 2C15.8 3.5 19 6.8 19 11.5V21" />
      <path d="M8.5 21V12.5C8.5 9.6 10.1 7.6 12 6.5C13.9 7.6 15.5 9.6 15.5 12.5V21" />
      <path d="M3 21H21" />
    </svg>
  );
}

export default function App() {
  const [sessionId] = useState<string>(() => getOrCreateSessionId());
  const [activeTab, setActiveTab] = useState<ActiveTab>('shop');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem('alrizky_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [resumeOrder, setResumeOrder] = useState<OrderRecord | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [trackingQuery, setTrackingQuery] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem('alrizky_cart', JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders', {
        headers: { 'X-Session-Id': sessionId },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.orders)) {
          setOrders(data.orders);
        }
      }
    } catch {
      // Ignore silent background fetch error
    }
  }, [sessionId]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PRODUCTS.filter((product) => {
      const matchesCat =
        selectedCategory === 'Semua' || product.category === selectedCategory;
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        (product.brand && product.brand.toLowerCase().includes(q)) ||
        product.shortDesc.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 2600);
  };

  const handleAddToCart = (product: Product, variant: string, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.variant === variant
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], qty: updated[idx].qty + qty };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          variant,
          qty,
          imageUrl: product.imageUrl,
        },
      ];
    });
    showToast(`${product.name} ditambahkan ke keranjang`);
  };

  const handleUpdateQty = (productId: string, variant: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.variant === variant
            ? { ...item, qty: item.qty + delta }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemoveItem = (productId: string, variant: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variant === variant))
    );
  };

  const handleOrderCreated = (savedOrder: OrderRecord) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o.orderId === savedOrder.orderId);
      if (exists) {
        return prev.map((o) => (o.orderId === savedOrder.orderId ? savedOrder : o));
      }
      return [savedOrder, ...prev];
    });
  };

  const handleTrackOrder = (trackingNumber: string) => {
    setTrackingQuery(trackingNumber);
    setActiveTab('tracking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (tab: ActiveTab, anchorId?: string) => {
    setActiveTab(tab);
    if (tab === 'shop' && anchorId) {
      window.setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F4EE] pb-20 text-slate-900 md:pb-0">
      {/* Top Bar Contract: 3 zones (Brand — 4 Nav Links — 1 Primary Action) */}
      <header className="border-b border-stone-200 bg-white/95 backdrop-blur-md md:sticky md:top-0 md:z-40">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 md:h-16">
          {/* Zone 1: Mosque Logo Emblem + Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('shop')}
            className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-emerald-950 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-emerald-800"
          >
            <AlRizkyLogo size={36} />
            <span>AL-RIZKY</span>
          </button>

          {/* Zone 2: 4 Single-line Nav Links (Desktop) */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => handleNavigate('shop', 'katalog')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-emerald-950 hover:underline underline-offset-4 ${
                activeTab === 'shop' ? 'text-emerald-950 font-semibold' : ''
              }`}
            >
              Katalog
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('tracking')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-emerald-950 hover:underline underline-offset-4 ${
                activeTab === 'tracking' ? 'text-emerald-950 font-semibold' : ''
              }`}
            >
              Lacak Resi
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('orders')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-emerald-950 hover:underline underline-offset-4 ${
                activeTab === 'orders' ? 'text-emerald-950 font-semibold' : ''
              }`}
            >
              Pesanan
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('shop', 'layanan')}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-emerald-950 hover:underline underline-offset-4"
            >
              Layanan
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setResumeOrder(null);
                setIsCartOpen(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-emerald-800 active:scale-[0.98]"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="tabular-nums">Keranjang ({cartCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main>
        {activeTab === 'shop' && (
          <>
            {/* Section 1: Mosque Sanctuary Hero Showcase */}
            <section className="mosque-lattice border-b border-stone-200 bg-[#FAF8F3]">
              <div className="mx-auto grid max-w-6xl items-stretch gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:py-14">
                <div className="flex flex-col justify-center lg:col-span-5">
                  <div className="flex items-center gap-2.5 text-xs font-semibold text-emerald-900">
                    <AlRizkyLogo size={28} />
                    <span>Toko Perlengkapan Ibadah AL-RIZKY</span>
                  </div>
                  <h1 className="mt-3 font-display text-3xl font-semibold leading-[1.12] tracking-tight text-slate-900 text-balance sm:text-4xl lg:text-[2.75rem]">
                    Busana &amp; Perlengkapan Ibadah Bernuansa Masjid
                  </h1>
                  <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
                    Hadirkan kekhusyukan setiap waktu sholat dengan koleksi sarung BHS, Wadimor, Gajah Duduk &amp; Atlas, jubah Al-Haramain, baju koko bordir, mukena sutra, parfum non-alkohol, siwak, hingga sajadah beludru.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a
                      href="#katalog"
                      className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-emerald-900 px-6 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-emerald-800"
                    >
                      Jelajahi Koleksi
                    </a>
                    <button
                      type="button"
                      onClick={() => handleNavigate('tracking')}
                      className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 whitespace-nowrap transition-colors hover:bg-stone-50"
                    >
                      Lacak Pengiriman
                    </button>
                  </div>
                  <p className="mt-5 text-xs text-slate-500">
                    Bantuan cepat WhatsApp:{' '}
                    <a
                      href={STORE_CONTACT.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono font-semibold text-emerald-900 underline underline-offset-2"
                    >
                      {STORE_CONTACT.phoneDisplay}
                    </a>
                  </p>
                </div>

                <div className="lg:col-span-7">
                  {/* Architectural Mihrab Arch Frame */}
                  <div className="relative h-full min-h-[250px] overflow-hidden rounded-t-[44px] rounded-b-2xl bg-stone-200 ring-1 ring-amber-700/25 shadow-lg shadow-emerald-950/10 sm:min-h-[360px]">
                    {!heroImgFailed ? (
                      <img
                        src={HERO_BANNER_URL}
                        alt="Interior bernuansa masjid Toko Perlengkapan Ibadah AL-RIZKY dengan sajadah, jubah, sarung songket, dan Al-Qur'an"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="h-full w-full object-cover lg:h-full"
                      />
                    ) : (
                      <div className="flex h-full min-h-[260px] flex-col items-center justify-center bg-[#ECE7DF] p-8 text-center">
                        <MihrabOrnamentIcon className="h-10 w-10 text-emerald-900" />
                        <p className="mt-3 font-display text-lg font-semibold text-slate-900">
                          Toko Perlengkapan Ibadah AL-RIZKY
                        </p>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-emerald-950/70 via-emerald-950/10 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-white">
                      <span>Gratis ongkir mulai Rp 500.000</span>
                      <span className="text-amber-200">Pembayaran Instan &amp; Resi Otomatis</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Catalog & Interactive Filter */}
            <section id="katalog" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
              <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-emerald-900">
                    <MihrabOrnamentIcon className="h-3.5 w-3.5 text-amber-700" />
                    <span>Katalog AL-RIZKY · {filteredProducts.length} Produk Tersedia</span>
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                    Koleksi Lengkap Alat Sholat &amp; Busana Muslim
                  </h2>
                </div>

                {/* Search Input */}
                <div className="relative w-full lg:w-80">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari sarung BHS, Wadimor, jubah, koko, parfum..."
                    aria-label="Cari perlengkapan ibadah"
                    className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white pl-10 pr-4 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/20"
                  />
                </div>
              </div>

              {/* Interactive Category Segmented Bar (Scrollable on Mobile) */}
              <div className="mt-6 flex items-center gap-1.5 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <div className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-stone-200/60 p-1">
                  {CATEGORIES.map((category) => {
                    const active = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setSelectedCategory(category)}
                        className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-emerald-900 text-white shadow-xs'
                            : 'text-slate-700 hover:text-emerald-950'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Product Grid */}
              {filteredProducts.length === 0 ? (
                <div className="mt-10 rounded-2xl border border-stone-200 bg-white px-6 py-14 text-center">
                  <p className="font-display text-lg font-semibold text-slate-900">
                    Produk tidak ditemukan
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Coba kata kunci lain atau lihat semua kategori perlengkapan ibadah.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('Semua');
                      setSearchQuery('');
                    }}
                    className="mt-4 min-h-[44px] rounded-xl bg-emerald-900 px-5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    Tampilkan Semua Produk
                  </button>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                  {filteredProducts.map((product) => (
                    <article
                      key={product.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:border-emerald-800/35 hover:shadow-lg hover:shadow-emerald-950/5"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="block w-full text-left focus-visible:outline-2 focus-visible:outline-emerald-800"
                      >
                        <ProductVisual product={product} className="aspect-[4/3] w-full" />
                      </button>

                      <div className="flex flex-1 flex-col p-5">
                        {/* Unboxed Metadata (Zero-Pill Discipline) */}
                        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                          <span className="uppercase tracking-wider text-emerald-900">
                            {product.brand || product.category}
                          </span>
                          {product.featuredTag && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-800">{product.featuredTag}</span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="mt-1.5 text-left"
                        >
                          <h3 className="text-base font-semibold leading-snug text-slate-900 group-hover:text-emerald-900">
                            {product.name}
                          </h3>
                        </button>

                        <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-600">
                          {product.shortDesc}
                        </p>

                        <div className="mt-5 flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
                          <span className="text-base font-bold text-slate-900 tabular-nums">
                            {formatRupiah(product.price)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleAddToCart(product, product.variants[0], 1)
                            }
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-emerald-800 active:scale-[0.98]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Keranjang</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Section 3: Service & Mosque Hospitality Guarantees */}
            <section
              id="layanan"
              className="mosque-lattice border-t border-stone-200 bg-[#FAF8F3] py-12 lg:py-16"
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="max-w-xl">
                  <div className="flex items-center gap-2 text-xs font-medium text-emerald-900">
                    <MihrabOrnamentIcon className="h-3.5 w-3.5 text-amber-700" />
                    <span>Pelayanan Amanah Toko Perlengkapan Ibadah AL-RIZKY</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-2xl font-semibold text-slate-900 sm:text-3xl">
                    Mudah Dipilih, Aman Dibayar, Terpantau Sampai Rumah
                  </h2>
                </div>

                <div className="mt-8 grid gap-6 md:grid-cols-3 md:gap-8">
                  <div className="rounded-2xl border border-stone-200 bg-white p-6">
                    <ShieldCheck className="h-6 w-6 text-emerald-900" />
                    <h3 className="mt-4 text-base font-semibold text-slate-900">
                      Pembayaran Terintegrasi
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Dukung QRIS instan, Virtual Account BCA/Mandiri/BRI, kartu debit/kredit, hingga Bayar di Tempat (COD) dengan verifikasi otomatis.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-stone-200 bg-white p-6">
                    <Truck className="h-6 w-6 text-emerald-900" />
                    <h3 className="mt-4 text-base font-semibold text-slate-900">
                      Pelacakan Resi Otomatis
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Begitu pembayaran berhasil, nomor resi JNE, J&amp;T, atau SiCepat langsung terbit bersama lini masa perjalanan paket real-time.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-stone-200 bg-white p-6">
                    <Phone className="h-6 w-6 text-amber-700" />
                    <h3 className="mt-4 text-base font-semibold text-slate-900">
                      Konsultasi &amp; Pesan via WhatsApp
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Butuh rekomendasi ukuran jubah, ketersediaan merek sarung, atau paket hantaran masjid? Hubungi{' '}
                      <a
                        href={STORE_CONTACT.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono font-semibold text-emerald-900 underline underline-offset-2"
                      >
                        {STORE_CONTACT.phoneDisplay}
                      </a>
                      .
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'tracking' && (
          <TrackingView initialQuery={trackingQuery} userOrders={orders} />
        )}

        {activeTab === 'orders' && (
          <OrdersView
            orders={orders}
            onResumePayment={(order) => {
              setResumeOrder(order);
              setIsCartOpen(true);
            }}
            onTrackOrder={handleTrackOrder}
            onGoShop={() => handleNavigate('shop', 'katalog')}
          />
        )}
      </main>

      {/* Section 4: Deep Mosque Emerald Footer */}
      <footer className="border-t-2 border-amber-700/40 bg-emerald-950 py-10 text-emerald-100">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 text-xs sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="flex items-center gap-3">
              <AlRizkyLogo size={42} variant="light" />
              <div>
                <p className="font-display text-base font-semibold text-white">
                  Toko Perlengkapan Ibadah AL-RIZKY
                </p>
                <p className="mt-0.5 text-emerald-200/80">
                  Jakarta Selatan · WhatsApp &amp; Telepon:{' '}
                  <a
                    href={STORE_CONTACT.telUrl}
                    className="font-mono font-semibold text-amber-200 hover:underline"
                  >
                    {STORE_CONTACT.phoneDisplay}
                  </a>
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-6 text-emerald-100/90">
            <a
              href={STORE_CONTACT.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-200 hover:underline"
            >
              WhatsApp {STORE_CONTACT.phoneDisplay}
            </a>
            <button
              type="button"
              onClick={() => handleNavigate('shop', 'katalog')}
              className="hover:text-white"
            >
              Katalog Produk
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('tracking')}
              className="hover:text-white"
            >
              Lacak Pengiriman
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('orders')}
              className="hover:text-white"
            >
              Pesanan Saya
            </button>
          </div>
        </div>
      </footer>

      {/* Toast Notification (above mobile bottom nav) */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-4 right-4 z-40 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-xl bg-emerald-950 px-4 py-3 text-xs font-medium text-white shadow-lg ring-1 ring-amber-600/30 md:bottom-6 md:left-auto md:right-6"
        >
          <span className="truncate">{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage('');
              setResumeOrder(null);
              setIsCartOpen(true);
            }}
            className="shrink-0 font-semibold text-amber-300 hover:text-amber-200"
          >
            Lihat Keranjang
          </button>
        </div>
      )}

      {/* Mobile Fixed Bottom Thumb-Zone Navigation (64px = <10% mobile viewport) */}
      <nav
        aria-label="Navigasi seluler"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-stone-200 bg-white/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          <button
            type="button"
            onClick={() => handleNavigate('shop')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
              activeTab === 'shop' ? 'text-emerald-900 font-semibold' : 'text-slate-500'
            }`}
          >
            <Compass className="h-5 w-5" />
            <span>Belanja</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('tracking')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
              activeTab === 'tracking' ? 'text-emerald-900 font-semibold' : 'text-slate-500'
            }`}
          >
            <Truck className="h-5 w-5" />
            <span>Lacak</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('orders')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
              activeTab === 'orders' ? 'text-emerald-900 font-semibold' : 'text-slate-500'
            }`}
          >
            <Package className="h-5 w-5" />
            <span>Pesanan</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setResumeOrder(null);
              setIsCartOpen(true);
            }}
            className="relative flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium text-slate-600"
          >
            <div className="relative">
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-900 px-1 text-[10px] font-bold text-white tabular-nums">
                  {cartCount}
                </span>
              )}
            </div>
            <span>Keranjang</span>
          </button>
        </div>
      </nav>

      {/* Product Detail Bottom Sheet / Modal */}
      <ProductDetailSheet
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Cart & Integrated Payment Drawer */}
      <CartCheckoutDrawer
        isOpen={isCartOpen}
        sessionId={sessionId}
        cart={cart}
        resumeOrder={resumeOrder}
        onClose={() => {
          setIsCartOpen(false);
          setResumeOrder(null);
        }}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onOrderCreated={handleOrderCreated}
        onTrackOrder={handleTrackOrder}
      />
    </div>
  );
}
