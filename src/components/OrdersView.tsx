import { ArrowRight, CreditCard, Package, Truck } from 'lucide-react';
import { formatRupiah } from '../data/products.ts';
import type { OrderRecord } from '../types.ts';

interface OrdersViewProps {
  orders: OrderRecord[];
  onResumePayment: (order: OrderRecord) => void;
  onTrackOrder: (trackingNumber: string) => void;
  onGoShop: () => void;
}

const STAGE_LABELS: Record<number, string> = {
  0: 'Menunggu Pembayaran',
  1: 'Dikemas di Gudang',
  2: 'Diserahkan ke Kurir',
  3: 'Dalam Perjalanan',
  4: 'Kurir Menuju Alamat',
  5: 'Paket Diterima',
};

export function OrdersView({
  orders,
  onResumePayment,
  onTrackOrder,
  onGoShop,
}: OrdersViewProps) {
  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-slate-500">
          Riwayat Transaksi &amp; Status Pengiriman
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Pesanan Saya
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Pantau status pembayaran terintegrasi dan buka pelacakan resi otomatis untuk setiap pesanan Anda.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Package className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-slate-900">
            Belum ada pesanan di perangkat ini
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500">
            Mulai pilih perlengkapan ibadah favorit Anda dan nikmati pembayaran instan serta pelacakan pengiriman otomatis.
          </p>
          <button
            type="button"
            onClick={onGoShop}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-900 px-5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <span>Mulai Belanja</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((order) => {
            const isPending = order.paymentStatus === 'PENDING';
            return (
              <article
                key={order.orderId}
                className="rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-800">
                        {order.orderId}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{order.courier.name}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          isPending ? 'text-amber-700' : 'text-emerald-800'
                        }`}
                      >
                        {STAGE_LABELS[order.shipmentStage] || 'Diproses'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {order.items.map((i) => `${i.name} (${i.qty}×)`).join(', ')}
                    </p>
                  </div>

                  <p className="text-base font-bold text-slate-900 tabular-nums">
                    {formatRupiah(order.totalAmount)}
                  </p>
                </div>

                <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="text-xs text-slate-500">
                    {order.trackingNumber ? (
                      <span>
                        Resi:{' '}
                        <strong className="font-mono text-slate-800">
                          {order.trackingNumber}
                        </strong>
                      </span>
                    ) : (
                      <span>Menunggu penyelesaian pembayaran {order.paymentMethod}</span>
                    )}
                  </div>

                  {isPending ? (
                    <button
                      type="button"
                      onClick={() => onResumePayment(order)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <CreditCard className="h-4 w-4" />
                      <span>Selesaikan Pembayaran</span>
                    </button>
                  ) : (
                    order.trackingNumber && (
                      <button
                        type="button"
                        onClick={() => onTrackOrder(order.trackingNumber!)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-800 bg-emerald-50 px-4 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                      >
                        <Truck className="h-4 w-4" />
                        <span>Lacak Pengiriman</span>
                      </button>
                    )
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
