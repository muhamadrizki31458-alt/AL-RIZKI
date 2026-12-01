import { useId } from 'react';

interface AlRizkyLogoProps {
  size?: number;
  className?: string;
  variant?: 'emerald' | 'light';
}

export function AlRizkyLogo({
  size = 38,
  className = '',
  variant = 'emerald',
}: AlRizkyLogoProps) {
  const uid = useId().replace(/:/g, '');
  const goldId = `alrizky-gold-${uid}`;
  const domeBgId = `alrizky-dome-bg-${uid}`;
  const glowId = `alrizky-glow-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label="Logo Toko Perlengkapan Ibadah AL-RIZKY bertema masjid"
    >
      <defs>
        <linearGradient id={goldId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3DC8D" />
          <stop offset="50%" stopColor="#C9A227" />
          <stop offset="100%" stopColor="#8F6B13" />
        </linearGradient>
        <linearGradient id={domeBgId} x1="32" y1="6" x2="32" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={variant === 'light' ? '#065F46' : '#064E3B'} />
          <stop offset="100%" stopColor={variant === 'light' ? '#022C22' : '#022C22'} />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="62%" r="42%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer 8-point Islamic Star (Rub el Hizb) frame */}
      <rect
        x="11"
        y="11"
        width="42"
        height="42"
        rx="5"
        fill={`url(#${domeBgId})`}
        stroke={`url(#${goldId})`}
        strokeWidth="1.6"
      />
      <rect
        x="11"
        y="11"
        width="42"
        height="42"
        rx="5"
        transform="rotate(45 32 32)"
        fill={`url(#${domeBgId})`}
        stroke={`url(#${goldId})`}
        strokeWidth="1.6"
      />

      {/* Inner circular medallion */}
      <circle cx="32" cy="32" r="21" fill={`url(#${domeBgId})`} stroke={`url(#${goldId})`} strokeWidth="1" strokeOpacity="0.65" />
      <circle cx="32" cy="32" r="20" fill={`url(#${glowId})`} />

      {/* Crescent Moon Finial above Main Dome */}
      <path
        d="M32 10.5V14.2"
        stroke={`url(#${goldId})`}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M33.8 10.2C32.4 10.2 31.3 11.2 31.3 12.5C31.3 13.8 32.4 14.8 33.8 14.8C32.9 14.4 32.4 13.5 32.4 12.5C32.4 11.5 32.9 10.6 33.8 10.2Z"
        fill={`url(#${goldId})`}
      />

      {/* Left Minaret */}
      <path
        d="M17.5 45V26.5L19 22L20.5 26.5V45H17.5Z"
        fill="#ECFDF5"
        fillOpacity="0.88"
      />
      <rect x="16.8" y="30" width="4.4" height="1.4" rx="0.6" fill={`url(#${goldId})`} />
      <path d="M19 19.5V22" stroke={`url(#${goldId})`} strokeWidth="1.1" strokeLinecap="round" />

      {/* Right Minaret */}
      <path
        d="M43.5 45V26.5L45 22L46.5 26.5V45H43.5Z"
        fill="#ECFDF5"
        fillOpacity="0.88"
      />
      <rect x="42.8" y="30" width="4.4" height="1.4" rx="0.6" fill={`url(#${goldId})`} />
      <path d="M45 19.5V22" stroke={`url(#${goldId})`} strokeWidth="1.1" strokeLinecap="round" />

      {/* Central Grand Mosque Dome */}
      <path
        d="M21 29.5C21 22.8 25.5 17.6 32 14.6C38.5 17.6 43 22.8 43 29.5H21Z"
        fill="#FFFFFF"
      />
      {/* Dome rib lines */}
      <path
        d="M26.5 29.5C26.5 24 28.8 19 32 15.2C35.2 19 37.5 24 37.5 29.5"
        stroke="#064E3B"
        strokeOpacity="0.22"
        strokeWidth="0.9"
      />

      {/* Mosque Facade & Golden Base Band */}
      <rect x="20.5" y="29.5" width="23" height="2" fill={`url(#${goldId})`} />
      <path d="M21.5 31.5H42.5V45H21.5V31.5Z" fill="#FAF8F3" />

      {/* Central Pointed Mihrab Archway */}
      <path
        d="M27.2 45V38.2C27.2 35.1 29.3 33.1 32 32C34.7 33.1 36.8 35.1 36.8 38.2V45H27.2Z"
        fill={`url(#${domeBgId})`}
        stroke={`url(#${goldId})`}
        strokeWidth="1"
      />
      {/* Side Arches */}
      <path
        d="M23 45V39.2C23 37.4 24 36.4 25 35.8C26 36.4 26.5 37.4 26.5 39.2V45H23Z"
        fill="#065F46"
        fillOpacity="0.35"
      />
      <path
        d="M37.5 45V39.2C37.5 37.4 38.5 36.4 39.5 35.8C40.5 36.4 41 37.4 41 39.2V45H37.5Z"
        fill="#065F46"
        fillOpacity="0.35"
      />

      {/* Hanging Mosque Lantern inside Mihrab */}
      <line x1="32" y1="32.8" x2="32" y2="36.2" stroke={`url(#${goldId})`} strokeWidth="0.8" />
      <circle cx="32" cy="37.4" r="1.4" fill="#FDE68A" />

      {/* Ground Plinth */}
      <path d="M15 45.2H49" stroke={`url(#${goldId})`} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
