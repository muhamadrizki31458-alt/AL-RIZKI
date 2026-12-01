import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import type {
  CourierCode,
  OrderRecord,
  PaymentMethod,
  ShipmentCheckpoint,
} from './src/types.ts';

const PORT = Number(process.env.PORT || 3000);
const FREE_SHIPPING_THRESHOLD = 500000;

const SERVER_CATALOG: Record<string, { name: string; price: number; variants: string[] }> = {
  'sajadah-madinah-velvet': {
    name: 'Sajadah Tenun Madinah Velvet',
    price: 285000,
    variants: ['Zamrud Tua', 'Biru Malam', 'Krem Gading'],
  },
  'sarung-bhs-classic': {
    name: 'Sarung BHS Classic Songket Jacquard',
    price: 485000,
    variants: ['Hitam Emas', 'Hijau Zamrud', 'Marun Klasik'],
  },
  'sarung-wadimor-horizon': {
    name: 'Sarung Wadimor Jacquard Motif Klasik',
    price: 115000,
    variants: ['Biru Dongker', 'Abu Sabak', 'Coklat Tua'],
  },
  'sarung-gajah-duduk': {
    name: 'Sarung Gajah Duduk Asia Kembang',
    price: 125000,
    variants: ['Hijau Botol', 'Hitam Polos Tumpal', 'Biru Laut'],
  },
  'sarung-atlas-favorit': {
    name: 'Sarung Atlas Favorit Tenun Halus',
    price: 110000,
    variants: ['Kotak Hijau', 'Kotak Abu', 'Putih Polos'],
  },
  'sarung-tenun-goyor': {
    name: 'Sarung Tenun Goyor Nusantara',
    price: 310000,
    variants: ['Arang & Sage', 'Biru Indigo', 'Coklat Kayu'],
  },
  'jubah-al-haramain': {
    name: 'Jubah Gamis Pria Al-Haramain Premium',
    price: 385000,
    variants: ['Putih Bersih (M)', 'Putih Bersih (L)', 'Hitam Pekat (L)', 'Abu Muda (XL)'],
  },
  'jubah-saudi-aseel': {
    name: 'Jubah Saudi Lengan Panjang Al-Aseel',
    price: 295000,
    variants: ['Krem Pasir (M)', 'Biru Navy (L)', 'Hijau Zaitun (XL)'],
  },
  'mukena-sutra-zahra': {
    name: 'Mukena Sutra Silk Travel Zahra',
    price: 420000,
    variants: ['Putih Mutiara', 'Abu Kabut', 'Hijau Sage'],
  },
  'koko-peci-yaman': {
    name: 'Setelan Koko Linen & Peci Rajut Yaman',
    price: 265000,
    variants: ['Putih Tulang (M)', 'Putih Tulang (L)', 'Putih Tulang (XL)'],
  },
  'songkok-sorban-rida': {
    name: 'Songkok Bludru AC & Sorban Rida Kashmiri',
    price: 175000,
    variants: ['Peci No. 7 + Sorban Hitam', 'Peci No. 8 + Sorban Putih', 'Peci No. 9 + Sorban Hijau'],
  },
  'parfum-kasturi-kijang': {
    name: 'Parfum Sholat Kasturi Kijang Asli 12 ml',
    price: 135000,
    variants: ['Kasturi Kijang Merah', 'Kasturi Putih Lembut'],
  },
  'parfum-oud-kiswah': {
    name: 'Parfum Arab Oud Al-Haramain & Kiswah',
    price: 165000,
    variants: ['Oud Al-Haramain', 'Kiswah Ka’bah', 'Malaikat Subuh'],
  },
  'kasturi-bukhur-haramain': {
    name: 'Paket Misk Thaharah & Bukhur Oud Gaharu',
    price: 195000,
    variants: ['Misk Putih + Oud', 'Misk Rose + Oud'],
  },
  'siwak-al-haramain': {
    name: 'Siwak Kayu Arak Asli + Tabung Holder',
    price: 45000,
    variants: ['Isi 1 Siwak + Holder', 'Paket Hemat 3 Siwak + Holder'],
  },
  'tasbih-digital-giok': {
    name: 'Tasbih Kayu Kokka 33 & Tasbih Digital LED',
    price: 95000,
    variants: ['Kokka Coklat + Digital Hitam', 'Kokka Hitam + Digital Zamrud'],
  },
  'quran-tasbih-kokka': {
    name: "Paket Al-Qur'an Linen & Tasbih Kokka 99",
    price: 245000,
    variants: ['Hijau Sage', 'Krem Natural'],
  },
  'sajadah-travel-pocket': {
    name: 'Sajadah Travel Saku Lipat Anti Air',
    price: 65000,
    variants: ['Hijau Zamrud', 'Hitam Karbon', 'Abu Slate'],
  },
};

const COURIER_MAP: Record<
  CourierCode,
  { name: string; eta: string; baseRate: number; prefix: string }
> = {
  JNE_REG: {
    name: 'JNE Reguler',
    eta: '2–3 Hari Kerja',
    baseRate: 18000,
    prefix: 'JNE',
  },
  JNT_EXP: {
    name: 'J&T Express',
    eta: '2–3 Hari Kerja',
    baseRate: 17000,
    prefix: 'JNT',
  },
  SICEPAT_BEST: {
    name: 'SiCepat BEST',
    eta: '1–2 Hari Kerja',
    baseRate: 26000,
    prefix: 'SCP',
  },
  ANTERAJA_ND: {
    name: 'Anteraja Next Day',
    eta: '1 Hari Kerja',
    baseRate: 32000,
    prefix: 'ANT',
  },
};

const DATA_DIR = path.resolve(process.cwd(), 'data');
const ORDERS_FILE = path.resolve(DATA_DIR, 'orders.json');

function ensureStorageDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function buildCheckpoints(
  stage: number,
  courierName: string,
  destinationCity: string,
  baseIso: string
): ShipmentCheckpoint[] {
  const baseMs = new Date(baseIso).getTime();
  const fmt = (offsetMinutes: number) =>
    new Date(baseMs + offsetMinutes * 60000).toISOString();

  const definitions = [
    {
      stage: 1,
      title: 'Pesanan Dikonfirmasi & Dikemas',
      location: 'Gudang AL-RIZKY, Jakarta Selatan',
      description: 'Tim kami telah memeriksa kualitas produk dan menyegel paket dengan rapi.',
      offsetMinutes: 0,
    },
    {
      stage: 2,
      title: `Diserahkan ke Kurir ${courierName}`,
      location: 'Gerai Pick-up Kemang, Jakarta Selatan',
      description: 'Paket telah dipindai barcode resi dan masuk dalam manifest keberangkatan.',
      offsetMinutes: 45,
    },
    {
      stage: 3,
      title: 'Dalam Perjalanan Antar Kota',
      location: `Hub Sortir Regional → ${destinationCity}`,
      description: 'Paket sedang dalam armada pengiriman menuju kota tujuan.',
      offsetMinutes: 240,
    },
    {
      stage: 4,
      title: 'Kurir Menuju Alamat Tujuan',
      location: `Cabang Pengantaran ${destinationCity}`,
      description: 'Kurir pengantaran lokal sedang membawa paket menuju alamat penerima.',
      offsetMinutes: 720,
    },
    {
      stage: 5,
      title: 'Paket Telah Diterima',
      location: destinationCity,
      description: 'Paket diterima dengan baik oleh penerima di alamat tujuan.',
      offsetMinutes: 900,
    },
  ];

  return definitions.map((def) => ({
    stage: def.stage,
    title: def.title,
    location: def.location,
    description: def.description,
    timestamp: def.stage <= stage ? fmt(def.offsetMinutes) : '',
    completed: def.stage < stage || (stage === 5 && def.stage === 5),
    current: def.stage === stage,
  }));
}

function createInitialSeedOrders(): OrderRecord[] {
  const now = Date.now();
  const t1 = new Date(now - 1000 * 60 * 60 * 8).toISOString();
  const t2 = new Date(now - 1000 * 60 * 60 * 18).toISOString();

  return [
    {
      orderId: 'NR-2611-1001',
      sessionId: 'demo-seed',
      createdAt: t1,
      paidAt: t1,
      customer: {
        name: 'Aisyah Rahmawati',
        phone: '0812-8890-4412',
        address: 'Jl. Dago Pakar Barat No. 18',
        city: 'Bandung',
        postalCode: '40198',
      },
      items: [
        {
          productId: 'mukena-sutra-zahra',
          name: 'Mukena Sutra Silk Travel Zahra',
          variant: 'Putih Mutiara',
          qty: 1,
          unitPrice: 420000,
          lineTotal: 420000,
        },
        {
          productId: 'kasturi-bukhur-haramain',
          name: 'Minyak Kasturi Murni & Bukhur Oud',
          variant: 'Kasturi Putih',
          qty: 1,
          unitPrice: 195000,
          lineTotal: 195000,
        },
      ],
      courier: {
        code: 'JNE_REG',
        name: 'JNE Reguler',
        eta: '2–3 Hari Kerja',
        shippingCost: 0,
      },
      subtotal: 615000,
      shippingDiscount: 18000,
      totalAmount: 615000,
      paymentMethod: 'QRIS',
      paymentStatus: 'PAID',
      paymentMeta: {
        referenceCode: 'QRIS-NR-1001',
        expiresAt: t1,
      },
      trackingNumber: 'JNE-NR20261101',
      shipmentStage: 3,
      lastTrackingUpdate: new Date(now - 1000 * 60 * 25).toISOString(),
      checkpoints: buildCheckpoints(3, 'JNE Reguler', 'Bandung', t1),
    },
    {
      orderId: 'NR-2611-1002',
      sessionId: 'demo-seed',
      createdAt: t2,
      paidAt: t2,
      customer: {
        name: 'Hendra Wijaya',
        phone: '0813-5521-7790',
        address: 'Perum Darmo Permai Selatan Blok C-12',
        city: 'Surabaya',
        postalCode: '60226',
      },
      items: [
        {
          productId: 'sajadah-madinah-velvet',
          name: 'Sajadah Tenun Madinah Velvet',
          variant: 'Zamrud Tua',
          qty: 2,
          unitPrice: 285000,
          lineTotal: 570000,
        },
      ],
      courier: {
        code: 'SICEPAT_BEST',
        name: 'SiCepat BEST',
        eta: '1–2 Hari Kerja',
        shippingCost: 8000,
      },
      subtotal: 570000,
      shippingDiscount: 18000,
      totalAmount: 578000,
      paymentMethod: 'VA_BCA',
      paymentStatus: 'PAID',
      paymentMeta: {
        referenceCode: 'VA-BCA-1002',
        vaNumber: '8801081355217790',
        expiresAt: t2,
      },
      trackingNumber: 'SCP-NR20261102',
      shipmentStage: 4,
      lastTrackingUpdate: new Date(now - 1000 * 60 * 12).toISOString(),
      checkpoints: buildCheckpoints(4, 'SiCepat BEST', 'Surabaya', t2),
    },
  ];
}

function readOrders(): OrderRecord[] {
  ensureStorageDir();
  if (!ORDERS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid orders file path');
  }
  if (!fs.existsSync(ORDERS_FILE)) {
    const seeded = createInitialSeedOrders();
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
  try {
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOrders(orders: OrderRecord[]) {
  ensureStorageDir();
  if (!ORDERS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid orders file path');
  }
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8');
}

function sanitizeText(input: unknown, maxLen = 120): string {
  if (typeof input !== 'string') return '';
  return input.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function generateTrackingNumber(courierCode: CourierCode): string {
  const prefix = COURIER_MAP[courierCode].prefix;
  const randomDigits = crypto.randomInt(10000000, 99999999);
  return `${prefix}-NR${randomDigits}`;
}

function computeShippingCost(subtotal: number, courierCode: CourierCode) {
  const baseRate = COURIER_MAP[courierCode].baseRate;
  if (subtotal >= FREE_SHIPPING_THRESHOLD) {
    const discount = Math.min(baseRate, 18000);
    return {
      shippingCost: Math.max(0, baseRate - discount),
      shippingDiscount: discount,
    };
  }
  return { shippingCost: baseRate, shippingDiscount: 0 };
}

function maybeAutoProgressOrder(order: OrderRecord): boolean {
  if (!order.trackingNumber || !order.paidAt || order.shipmentStage >= 5) {
    return false;
  }
  // Automatically advance 1 stage every 45 seconds for newly created live orders
  // (excluding seeded demo orders so demo orders stay predictable unless advanced manually)
  if (order.sessionId === 'demo-seed') return false;

  const paidMs = new Date(order.paidAt).getTime();
  const elapsedSeconds = Math.floor((Date.now() - paidMs) / 1000);
  const targetStage = Math.min(5, 1 + Math.floor(elapsedSeconds / 45));

  if (targetStage > order.shipmentStage) {
    order.shipmentStage = targetStage;
    order.lastTrackingUpdate = new Date().toISOString();
    order.checkpoints = buildCheckpoints(
      targetStage,
      order.courier.name,
      order.customer.city,
      order.paidAt
    );
    return true;
  }
  return false;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Ensure initial seed exists
  readOrders();

  // Courier calculation endpoint
  app.get('/api/couriers', (req, res) => {
    const subtotalRaw = Number(req.query.subtotal || 0);
    const subtotal = Number.isFinite(subtotalRaw) && subtotalRaw >= 0 ? subtotalRaw : 0;

    const options = (Object.keys(COURIER_MAP) as CourierCode[]).map((code) => {
      const info = COURIER_MAP[code];
      const { shippingCost, shippingDiscount } = computeShippingCost(subtotal, code);
      return {
        code,
        name: info.name,
        eta: info.eta,
        baseRate: info.baseRate,
        effectiveRate: shippingCost,
        isFreeApplied: shippingDiscount > 0,
      };
    });

    res.json({
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      couriers: options,
    });
  });

  // Get orders belonging to current browser session
  app.get('/api/orders', (req, res) => {
    const sessionId = sanitizeText(req.header('x-session-id'), 64);
    const orders = readOrders();
    let changed = false;

    const matching = orders.filter((o) => {
      if (maybeAutoProgressOrder(o)) changed = true;
      return sessionId ? o.sessionId === sessionId : false;
    });

    if (changed) {
      writeOrders(orders);
    }

    res.json({ orders: matching.reverse() });
  });

  // Create order & initialize integrated payment gateway session
  app.post('/api/orders', (req, res) => {
    const sessionId = sanitizeText(req.header('x-session-id'), 64) || crypto.randomUUID();
    const body = req.body ?? {};

    const customerName = sanitizeText(body.customer?.name, 80);
    const phone = sanitizeText(body.customer?.phone, 24);
    const address = sanitizeText(body.customer?.address, 200);
    const city = sanitizeText(body.customer?.city, 60);
    const postalCode = sanitizeText(body.customer?.postalCode, 10);

    if (!customerName || !phone || !address || !city || !postalCode) {
      res.status(400).json({ error: 'Mohon lengkapi seluruh data alamat pengiriman.' });
      return;
    }

    const courierCode = body.courierCode as CourierCode;
    if (!courierCode || !COURIER_MAP[courierCode]) {
      res.status(400).json({ error: 'Pilihan kurir pengiriman tidak valid.' });
      return;
    }

    const validPayments: PaymentMethod[] = [
      'QRIS',
      'VA_BCA',
      'VA_MANDIRI',
      'VA_BRI',
      'CARD',
      'COD',
    ];
    const paymentMethod = body.paymentMethod as PaymentMethod;
    if (!validPayments.includes(paymentMethod)) {
      res.status(400).json({ error: 'Metode pembayaran tidak dikenali.' });
      return;
    }

    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 20) {
      res.status(400).json({ error: 'Keranjang belanja kosong atau melebihi batas item.' });
      return;
    }

    const verifiedItems: OrderRecord['items'] = [];
    let subtotal = 0;

    for (const rawItem of body.items) {
      const productId = sanitizeText(rawItem?.productId, 60);
      const variant = sanitizeText(rawItem?.variant, 40);
      const qty = Number(rawItem?.qty);

      const catalogProduct = SERVER_CATALOG[productId];
      if (!catalogProduct) {
        res.status(400).json({ error: `Produk tidak ditemukan: ${productId}` });
        return;
      }
      if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
        res.status(400).json({ error: 'Jumlah pembelian tidak valid.' });
        return;
      }

      const safeVariant = catalogProduct.variants.includes(variant)
        ? variant
        : catalogProduct.variants[0];

      const lineTotal = catalogProduct.price * qty;
      subtotal += lineTotal;

      verifiedItems.push({
        productId,
        name: catalogProduct.name,
        variant: safeVariant,
        qty,
        unitPrice: catalogProduct.price,
        lineTotal,
      });
    }

    const { shippingCost, shippingDiscount } = computeShippingCost(subtotal, courierCode);
    const totalAmount = subtotal + shippingCost;
    const nowIso = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const orderId = `NR-2611-${crypto.randomInt(2000, 9999)}`;

    const phoneDigits = phone.replace(/\D/g, '').slice(-8).padStart(8, '0');
    const vaPrefix =
      paymentMethod === 'VA_BCA'
        ? '88010'
        : paymentMethod === 'VA_MANDIRI'
          ? '89508'
          : paymentMethod === 'VA_BRI'
            ? '88810'
            : undefined;

    const cardLast4 =
      paymentMethod === 'CARD'
        ? sanitizeText(body.cardLast4, 4).replace(/\D/g, '') || '4242'
        : undefined;

    const isCod = paymentMethod === 'COD';
    const trackingNumber = isCod ? generateTrackingNumber(courierCode) : undefined;

    const newOrder: OrderRecord = {
      orderId,
      sessionId,
      createdAt: nowIso,
      paidAt: isCod ? nowIso : undefined,
      customer: {
        name: customerName,
        phone,
        address,
        city,
        postalCode,
      },
      items: verifiedItems,
      courier: {
        code: courierCode,
        name: COURIER_MAP[courierCode].name,
        eta: COURIER_MAP[courierCode].eta,
        shippingCost,
      },
      subtotal,
      shippingDiscount,
      totalAmount,
      paymentMethod,
      paymentStatus: isCod ? 'COD_CONFIRMED' : 'PENDING',
      paymentMeta: {
        referenceCode: `PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        vaNumber: vaPrefix ? `${vaPrefix}${phoneDigits}` : undefined,
        qrisPayload:
          paymentMethod === 'QRIS'
            ? `00020101021226590014ID.ALRIZKY.WWW520459995303360540${totalAmount}5802ID5912TOKO AL-RIZKY6007JAKARTA6214${orderId}`
            : undefined,
        cardLast4,
        expiresAt,
      },
      trackingNumber,
      shipmentStage: isCod ? 1 : 0,
      lastTrackingUpdate: isCod ? nowIso : undefined,
      checkpoints: isCod
        ? buildCheckpoints(1, COURIER_MAP[courierCode].name, city, nowIso)
        : [],
    };

    const orders = readOrders();
    orders.push(newOrder);
    writeOrders(orders);

    res.status(201).json({ order: newOrder });
  });

  // Confirm integrated payment & issue automated shipment tracking
  app.post('/api/orders/:orderId/pay', (req, res) => {
    const orderId = sanitizeText(req.params.orderId, 32);
    const sessionId = sanitizeText(req.header('x-session-id'), 64);

    const orders = readOrders();
    const order = orders.find((o) => o.orderId === orderId);
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    if (order.sessionId !== sessionId) {
      res.status(403).json({ error: 'Akses pesanan tidak sesuai sesi.' });
      return;
    }

    if (order.paymentStatus === 'PENDING') {
      const paidIso = new Date().toISOString();
      order.paymentStatus = 'PAID';
      order.paidAt = paidIso;
      order.trackingNumber = generateTrackingNumber(order.courier.code);
      order.shipmentStage = 1;
      order.lastTrackingUpdate = paidIso;
      order.checkpoints = buildCheckpoints(
        1,
        order.courier.name,
        order.customer.city,
        paidIso
      );
      writeOrders(orders);
    }

    res.json({ order });
  });

  // Lookup automated tracking by Resi OR Order ID
  app.get('/api/tracking/:query', (req, res) => {
    const rawQuery = sanitizeText(req.params.query, 48).toUpperCase();
    if (!rawQuery) {
      res.status(400).json({ error: 'Masukkan nomor resi atau nomor pesanan.' });
      return;
    }

    const orders = readOrders();
    const order = orders.find(
      (o) =>
        o.trackingNumber?.toUpperCase() === rawQuery ||
        o.orderId.toUpperCase() === rawQuery
    );

    if (!order || !order.trackingNumber) {
      res.status(404).json({
        error: 'Nomor resi atau pesanan belum ditemukan / belum dibayar.',
      });
      return;
    }

    if (maybeAutoProgressOrder(order)) {
      writeOrders(orders);
    }

    res.json({
      tracking: {
        orderId: order.orderId,
        trackingNumber: order.trackingNumber,
        courier: order.courier,
        recipientName: order.customer.name,
        destinationCity: order.customer.city,
        paymentStatus: order.paymentStatus,
        shipmentStage: order.shipmentStage,
        lastTrackingUpdate: order.lastTrackingUpdate,
        items: order.items,
        checkpoints: order.checkpoints,
      },
    });
  });

  // Advance shipment checkpoint (for live automated courier sync simulation)
  app.post('/api/tracking/:trackingNumber/advance', (req, res) => {
    const resi = sanitizeText(req.params.trackingNumber, 48).toUpperCase();
    const orders = readOrders();
    const order = orders.find((o) => o.trackingNumber?.toUpperCase() === resi);

    if (!order || !order.trackingNumber) {
      res.status(404).json({ error: 'Nomor resi tidak ditemukan.' });
      return;
    }

    if (order.shipmentStage < 5) {
      order.shipmentStage += 1;
      order.lastTrackingUpdate = new Date().toISOString();
      order.checkpoints = buildCheckpoints(
        order.shipmentStage,
        order.courier.name,
        order.customer.city,
        order.paidAt || order.createdAt
      );
      writeOrders(orders);
    }

    res.json({
      tracking: {
        orderId: order.orderId,
        trackingNumber: order.trackingNumber,
        courier: order.courier,
        recipientName: order.customer.name,
        destinationCity: order.customer.city,
        paymentStatus: order.paymentStatus,
        shipmentStage: order.shipmentStage,
        lastTrackingUpdate: order.lastTrackingUpdate,
        items: order.items,
        checkpoints: order.checkpoints,
      },
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Toko Perlengkapan Ibadah AL-RIZKY server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
