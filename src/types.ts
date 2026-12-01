export type ProductCategory =
  | 'Semua'
  | 'Sarung'
  | 'Jubah & Busana'
  | 'Parfum & Bukhur'
  | 'Siwak & Tasbih'
  | 'Sajadah & Al-Qur\'an';

export type ProductVisualKind =
  | 'photo'
  | 'sarung-bhs'
  | 'sarung-wadimor'
  | 'sarung-gajah'
  | 'sarung-atlas'
  | 'jubah-haramain'
  | 'jubah-saudi'
  | 'songkok-sorban'
  | 'parfum-kasturi'
  | 'parfum-oud'
  | 'parfum-bukhur'
  | 'siwak'
  | 'tasbih'
  | 'sajadah-travel';

export interface Product {
  id: string;
  name: string;
  brand?: string;
  category: Exclude<ProductCategory, 'Semua'>;
  price: number;
  stock: number;
  shortDesc: string;
  fullDesc: string;
  material: string;
  dimensions: string;
  variants: string[];
  imageUrl?: string;
  visualKind?: ProductVisualKind;
  featuredTag?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  category: string;
  price: number;
  variant: string;
  qty: number;
  imageUrl?: string;
}

export type CourierCode = 'JNE_REG' | 'JNT_EXP' | 'SICEPAT_BEST' | 'ANTERAJA_ND';

export interface CourierOption {
  code: CourierCode;
  name: string;
  eta: string;
  baseRate: number;
  effectiveRate: number;
  isFreeApplied: boolean;
}

export type PaymentMethod =
  | 'QRIS'
  | 'VA_BCA'
  | 'VA_MANDIRI'
  | 'VA_BRI'
  | 'CARD'
  | 'COD';

export type PaymentStatus = 'PENDING' | 'PAID' | 'COD_CONFIRMED';

export interface ShipmentCheckpoint {
  stage: number;
  title: string;
  location: string;
  description: string;
  timestamp: string;
  completed: boolean;
  current: boolean;
}

export interface OrderRecord {
  orderId: string;
  sessionId: string;
  createdAt: string;
  paidAt?: string;
  customer: {
    name: string;
    phone: string;
    address: string;
    city: string;
    postalCode: string;
  };
  items: {
    productId: string;
    name: string;
    variant: string;
    qty: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  courier: {
    code: CourierCode;
    name: string;
    eta: string;
    shippingCost: number;
  };
  subtotal: number;
  shippingDiscount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentMeta: {
    referenceCode: string;
    vaNumber?: string;
    qrisPayload?: string;
    cardLast4?: string;
    expiresAt: string;
  };
  trackingNumber?: string;
  shipmentStage: number; // 1..5
  lastTrackingUpdate?: string;
  checkpoints: ShipmentCheckpoint[];
}
