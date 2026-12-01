import { useState } from 'react';
import type { Product } from '../types.ts';

interface ProductVisualProps {
  product: Product;
  className?: string;
}

export function ProductVisual({ product, className = '' }: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (product.imageUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-stone-100 ${className}`}>
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const kind = product.visualKind || 'parfum-bukhur';

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-[#EFECE4] ${className}`}
      aria-label={product.name}
    >
      <svg
        viewBox="0 0 400 300"
        className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        role="img"
        aria-label={product.name}
      >
        <defs>
          <linearGradient id="stoneBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F7F5EE" />
            <stop offset="100%" stopColor="#E6DFD3" />
          </linearGradient>
          <linearGradient id="goldFoil" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#C9A227" />
            <stop offset="45%" stopColor="#F5E39E" />
            <stop offset="100%" stopColor="#8F6B13" />
          </linearGradient>
          <linearGradient id="amberFlask" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="55%" stopColor="#78350F" />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>
          <linearGradient id="pearlFlask" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <pattern id="weaveGrid" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M0 4h8M4 0v8" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="0.7" />
          </pattern>
        </defs>

        <rect width="400" height="300" fill="url(#stoneBg)" />

        {/* Subtle Mosque Mihrab Arch Framing in background */}
        <path
          d="M72,252 L72,118 Q72,34 200,22 Q328,34 328,118 L328,252"
          fill="none"
          stroke="#065F46"
          strokeOpacity="0.14"
          strokeWidth="1.2"
        />
        <path
          d="M84,252 L84,122 Q84,46 200,34 Q316,46 316,122 L316,252"
          fill="none"
          stroke="#B48A28"
          strokeOpacity="0.22"
          strokeWidth="0.8"
        />

        {/* Travertine Stone Plinth */}
        <polygon points="56,232 344,232 368,254 32,254" fill="#DCD4C6" />
        <rect x="32" y="254" width="336" height="24" fill="#CFC6B7" />

        {/* SARUNG BRANDS (Wadimor, Gajah Duduk, Atlas) */}
        {(kind === 'sarung-wadimor' ||
          kind === 'sarung-gajah' ||
          kind === 'sarung-atlas' ||
          kind === 'sarung-bhs') && (
          <g>
            <ellipse cx="200" cy="237" rx="122" ry="10" fill="#B5AB9C" opacity="0.55" />
            {/* Presentation Brand Box */}
            <rect
              x="86"
              y="66"
              width="228"
              height="152"
              rx="8"
              fill={
                kind === 'sarung-wadimor'
                  ? '#172E4E'
                  : kind === 'sarung-gajah'
                    ? '#064E3B'
                    : '#293548'
              }
            />
            <rect
              x="96"
              y="76"
              width="208"
              height="132"
              rx="4"
              fill="none"
              stroke="url(#goldFoil)"
              strokeWidth="1.2"
              opacity="0.75"
            />
            {/* Folded Textile Layer */}
            <rect
              x="108"
              y="120"
              width="184"
              height="100"
              rx="6"
              fill={
                kind === 'sarung-wadimor'
                  ? '#1E293B'
                  : kind === 'sarung-gajah'
                    ? '#065F46'
                    : '#334155'
              }
            />
            <rect x="108" y="120" width="184" height="100" rx="6" fill="url(#weaveGrid)" />
            {/* Songket / Tumpal Motif Bands */}
            <rect x="108" y="148" width="184" height="12" fill="url(#goldFoil)" opacity="0.88" />
            <rect x="108" y="164" width="184" height="4" fill="#F8FAFC" opacity="0.5" />
            <rect x="108" y="174" width="184" height="12" fill="url(#goldFoil)" opacity="0.65" />
            <path
              d="M120,154 L132,148 L144,154 L156,148 L168,154 L180,148 L192,154 L204,148 L216,154 L228,148 L240,154 L252,148 L264,154 L276,148"
              fill="none"
              stroke="#1E293B"
              strokeWidth="1"
              opacity="0.45"
            />
            {/* Hand-knotted Fringes */}
            <g stroke="#E2E8F0" strokeWidth="1.5" opacity="0.75">
              <line x1="99" y1="128" x2="108" y2="128" />
              <line x1="99" y1="140" x2="108" y2="140" />
              <line x1="99" y1="152" x2="108" y2="152" />
              <line x1="99" y1="164" x2="108" y2="164" />
              <line x1="99" y1="176" x2="108" y2="176" />
              <line x1="99" y1="188" x2="108" y2="188" />
              <line x1="99" y1="200" x2="108" y2="200" />
            </g>
            {/* Brand Label */}
            <text
              x="200"
              y="102"
              textAnchor="middle"
              fill="#F8FAFC"
              fontSize="14"
              fontWeight="700"
              letterSpacing="3.5"
            >
              {kind === 'sarung-wadimor'
                ? 'WADIMOR'
                : kind === 'sarung-gajah'
                  ? 'GAJAH DUDUK'
                  : 'ATLAS FAVORIT'}
            </text>
            <text
              x="200"
              y="113"
              textAnchor="middle"
              fill="#E5C76B"
              fontSize="6.5"
              letterSpacing="2"
            >
              TENUN HALUS NUSANTARA
            </text>
          </g>
        )}

        {/* JUBAH SAUDI AL-ASEEL */}
        {(kind === 'jubah-saudi' || kind === 'jubah-haramain') && (
          <g>
            <ellipse cx="200" cy="236" rx="95" ry="9" fill="#B5AB9C" opacity="0.5" />
            {/* Wooden Valet Hanger Shoulder */}
            <path d="M148,66 Q200,48 252,66" fill="none" stroke="#5C3A21" strokeWidth="5" strokeLinecap="round" />
            {/* Tailored Saudi Thobe */}
            <path
              d="M148,66 L176,56 Q200,66 224,56 L252,66 L284,122 L258,136 L248,112 L248,228 L152,228 L152,112 L142,136 L116,122 Z"
              fill="#E8E1D0"
              stroke="#C8BFA8"
              strokeWidth="1.5"
            />
            {/* Subtle Toyobo Sheen & Seam Lines */}
            <line x1="170" y1="74" x2="165" y2="228" stroke="#D5CCB6" strokeWidth="1" />
            <line x1="230" y1="74" x2="235" y2="228" stroke="#D5CCB6" strokeWidth="1" />
            {/* Embroidered Saudi Mandarin Collar & Placket */}
            <path d="M178,56 L200,64 L222,56 L222,69 L200,77 L178,69 Z" fill="#D5CCB6" stroke="#8F6B13" strokeWidth="0.6" />
            <rect x="195" y="75" width="10" height="62" rx="2" fill="#DDD5C2" stroke="#B48A28" strokeWidth="0.5" />
            <circle cx="200" cy="88" r="2" fill="#8F6B13" />
            <circle cx="200" cy="104" r="2" fill="#8F6B13" />
            <circle cx="200" cy="120" r="2" fill="#8F6B13" />
            {/* Pocket flap detail */}
            <rect x="163" y="110" width="22" height="24" rx="2" fill="none" stroke="#C8BFA8" strokeWidth="1" />
            <text x="200" y="212" textAnchor="middle" fill="#57534E" fontSize="7.5" fontWeight="600" letterSpacing="2">
              AL-ASEEL SAUDI
            </text>
          </g>
        )}

        {/* SONGKOK & SORBAN KASHMIRI */}
        {kind === 'songkok-sorban' && (
          <g>
            <ellipse cx="200" cy="236" rx="112" ry="9" fill="#B5AB9C" opacity="0.5" />
            {/* Folded Kashmiri Rida Shawl */}
            <rect x="92" y="152" width="216" height="76" rx="8" fill="#FAF9F5" stroke="#CBD5E1" strokeWidth="1.2" />
            <rect x="92" y="152" width="216" height="76" rx="8" fill="url(#weaveGrid)" />
            <rect x="92" y="168" width="216" height="10" fill="#065F46" opacity="0.9" />
            <rect x="92" y="182" width="216" height="5" fill="url(#goldFoil)" />
            <rect x="92" y="192" width="216" height="6" fill="#065F46" opacity="0.45" />
            {/* Black Velvet Songkok AC */}
            <path d="M130,156 L136,92 Q200,78 264,92 L270,156 Q200,166 130,156 Z" fill="#18181B" />
            <ellipse cx="200" cy="92" rx="64" ry="9" fill="#27272A" />
            {/* AC Ventilation Mesh Detail */}
            <line x1="166" y1="90" x2="234" y2="90" stroke="#52525B" strokeWidth="1.5" strokeDasharray="3 2" />
            <rect x="131" y="146" width="138" height="4" fill="url(#goldFoil)" opacity="0.65" />
          </g>
        )}

        {/* PARFUM KASTURI KIJANG / MISK THAHARAH & BUKHUR */}
        {(kind === 'parfum-kasturi' || kind === 'parfum-bukhur' || kind === 'parfum-oud') && (
          <g>
            <ellipse cx="174" cy="235" rx="42" ry="8" fill="#B5AB9C" opacity="0.55" />
            <g transform="translate(132, 72)">
              {/* Crystal Faceted Body */}
              <polygon
                points="14,48 70,48 76,66 72,158 12,158 8,66"
                fill={kind === 'parfum-bukhur' ? 'url(#pearlFlask)' : 'url(#amberFlask)'}
                stroke={kind === 'parfum-bukhur' ? '#CBD5E1' : '#78350F'}
                strokeWidth="1"
              />
              <polygon points="18,66 28,66 26,152 16,152" fill="#FFFFFF" opacity="0.22" />
              <rect x="20" y="80" width="44" height="52" rx="4" fill="#FAF8F4" stroke="url(#goldFoil)" strokeWidth="1" />
              <text x="42" y="100" textAnchor="middle" fill="#0F172A" fontSize="7.5" fontWeight="700" letterSpacing="1">
                {kind === 'parfum-bukhur' ? 'MISK' : 'KASTURI'}
              </text>
              <text x="42" y="113" textAnchor="middle" fill="#475569" fontSize="5.5">
                {kind === 'parfum-bukhur' ? 'THAHARAH' : 'KIJANG 12ML'}
              </text>
              {/* Ornate Brass Neck & Cap */}
              <rect x="30" y="34" width="24" height="15" rx="2" fill="url(#goldFoil)" />
              <path d="M24,34 L28,14 Q42,6 56,14 L60,34 Z" fill="url(#goldFoil)" />
            </g>
            {/* Brass Bakhoor Mabkhara Censer */}
            <g transform="translate(226, 136)">
              <ellipse cx="34" cy="96" rx="28" ry="6" fill="#B5AB9C" opacity="0.5" />
              <path d="M12,40 Q34,32 56,40 L52,88 Q34,94 16,88 Z" fill="#1E293B" />
              <ellipse cx="34" cy="40" rx="22" ry="6" fill="#334155" />
              <path d="M16,38 Q34,10 52,38" fill="none" stroke="url(#goldFoil)" strokeWidth="3" />
              <circle cx="34" cy="20" r="4" fill="url(#goldFoil)" />
              <text x="34" y="68" textAnchor="middle" fill="#F8FAFC" fontSize="6" letterSpacing="1">
                OUD BUKHUR
              </text>
            </g>
          </g>
        )}

        {/* TASBIH KOKKA 33 & DIGITAL LED */}
        {(kind === 'tasbih' || kind === 'siwak') && (
          <g>
            <ellipse cx="200" cy="234" rx="108" ry="9" fill="#B5AB9C" opacity="0.5" />
            <g fill="#4A2E1B" stroke="#2D1B0E" strokeWidth="0.9">
              {Array.from({ length: 16 }).map((_, i) => {
                const angle = (i / 16) * Math.PI * 2;
                const cx = 164 + Math.cos(angle) * 52;
                const cy = 142 + Math.sin(angle) * 52;
                return (
                  <g key={i}>
                    <circle cx={cx} cy={cy} r="9" />
                    <circle cx={cx - 2.5} cy={cy - 2.5} r="2.2" fill="#8C6239" stroke="none" opacity="0.55" />
                  </g>
                );
              })}
            </g>
            <rect x="159" y="196" width="10" height="22" rx="3" fill="#2D1B0E" />
            <line x1="164" y1="218" x2="157" y2="233" stroke="#78350F" strokeWidth="2" />
            <line x1="164" y1="218" x2="164" y2="235" stroke="#78350F" strokeWidth="2" />
            <line x1="164" y1="218" x2="171" y2="233" stroke="#78350F" strokeWidth="2" />
            {/* Digital Counter Ring */}
            <g transform="translate(242, 118)">
              <rect x="0" y="0" width="58" height="74" rx="16" fill="#0F172A" />
              <rect x="8" y="12" width="42" height="22" rx="4" fill="#A7F3D0" />
              <text x="44" y="27" textAnchor="end" fill="#064E3B" fontSize="11" fontFamily="monospace" fontWeight="700">
                00033
              </text>
              <circle cx="29" cy="53" r="10" fill="#065F46" stroke="#34D399" strokeWidth="1.5" />
            </g>
          </g>
        )}

        {/* SAJADAH TRAVEL POCKET */}
        {kind === 'sajadah-travel' && (
          <g>
            <ellipse cx="200" cy="234" rx="108" ry="9" fill="#B5AB9C" opacity="0.5" />
            <rect x="92" y="96" width="150" height="126" rx="8" fill="#065F46" />
            <rect x="104" y="108" width="126" height="102" rx="4" fill="none" stroke="url(#goldFoil)" strokeWidth="1.2" opacity="0.75" />
            <path d="M134,196 L134,146 Q167,114 200,146 L200,196" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.9" />
            {/* Pocket Ripstop Pouch */}
            <rect x="218" y="138" width="84" height="92" rx="10" fill="#1E293B" />
            <rect x="228" y="168" width="64" height="22" rx="4" fill="#065F46" />
            <text x="260" y="182" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="700" letterSpacing="1">
              TRAVEL MAT
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
