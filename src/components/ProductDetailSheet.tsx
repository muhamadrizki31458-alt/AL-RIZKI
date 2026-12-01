import { useEffect, useState } from 'react';
import { Minus, Plus, ShieldCheck, Truck, X } from 'lucide-react';
import { formatRupiah } from '../data/products.ts';
import type { Product } from '../types.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface ProductDetailSheetProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, variant: string, qty: number) => void;
}

export function ProductDetailSheet({
  product,
  onClose,
  onAddToCart,
}: ProductDetailSheetProps) {
  const [selectedVariant, setSelectedVariant] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0] || '');
      setQty(1);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const handleSubmit = () => {
    onAddToCart(product, selectedVariant || product.variants[0], qty);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-xs md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl md:max-w-3xl md:flex-row md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle & Close */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 md:hidden">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-300" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail produk"
            className="absolute right-3 top-2 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Desktop Close */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail produk"
          className="hidden md:flex absolute right-4 top-4 z-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-xs ring-1 ring-slate-200 hover:bg-slate-100"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left: Product Photography */}
        <div className="w-full shrink-0 bg-stone-100 md:w-1/2">
          <ProductVisual product={product} className="aspect-[4/3] w-full md:h-full md:aspect-auto" />
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="flex flex-1 flex-col overflow-y-auto">
          <div className="flex-1 space-y-5 p-5 sm:p-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                <span>{product.category}</span>
                {product.brand && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{product.brand}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="text-emerald-800">Stok {product.stock} tersedia</span>
              </div>
              <h2
                id="pdp-title"
                className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-slate-900"
              >
                {product.name}
              </h2>
              <p className="mt-2 text-xl font-semibold text-slate-900 tabular-nums">
                {formatRupiah(product.price)}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-slate-600">{product.fullDesc}</p>

            {/* Specifications */}
            <div className="space-y-2 border-y border-slate-200 py-3.5 text-xs">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Material</span>
                <span className="text-right font-medium text-slate-800">{product.material}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Dimensi</span>
                <span className="text-right font-medium text-slate-800">{product.dimensions}</span>
              </div>
            </div>

            {/* Variant Selector */}
            <div>
              <span className="block text-xs font-semibold text-slate-700">
                Pilih Varian / Warna
              </span>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const active = selectedVariant === variant;
                  return (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`min-h-[44px] rounded-lg border px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'border-emerald-800 bg-emerald-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {variant}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity Stepper */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Jumlah</span>
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Kurangi jumlah"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center text-slate-700 hover:bg-slate-100 rounded-l-lg"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[36px] text-center text-sm font-semibold text-slate-900 tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  aria-label="Tambah jumlah"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center text-slate-700 hover:bg-slate-100 rounded-r-lg"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 shrink-0 text-emerald-800" />
                <span>Gratis ongkir subsidi s.d. Rp 18.000 untuk belanja ≥ Rp 500.000</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-800" />
                <span>Garansi tukar baru 7 hari jika produk tidak sesuai</span>
              </div>
            </div>
          </div>

          {/* Sticky Bottom Purchase Bar */}
          <div className="border-t border-slate-200 bg-white p-4 pb-safe sm:px-7">
            <button
              type="button"
              onClick={handleSubmit}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 active:scale-[0.99]"
            >
              Tambah ke Keranjang · {formatRupiah(product.price * qty)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
