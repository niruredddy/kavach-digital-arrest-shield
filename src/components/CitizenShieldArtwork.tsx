interface CitizenShieldArtworkProps {
  tone: 'idle' | 'scanning' | 'scam' | 'safe';
}

export function CitizenShieldArtwork({ tone }: CitizenShieldArtworkProps) {
  const isDanger = tone === 'scam';
  const isScanning = tone === 'scanning';

  const shieldOuter = isDanger
    ? '#F87171'
    : isScanning
    ? '#5EEAD4'
    : '#76D1B8';
  const shieldFillTop = isDanger
    ? '#DC2626'
    : isScanning
    ? '#115E59'
    : '#2C6F63';
  const shieldFillBottom = isDanger
    ? '#7F1D1D'
    : isScanning
    ? '#0F172A'
    : '#143038';
  const glowColor = isDanger
    ? 'rgba(220, 38, 38, 0.36)'
    : isScanning
    ? 'rgba(45, 212, 191, 0.28)'
    : 'rgba(110, 214, 184, 0.26)';
  const leftShirt = isDanger ? '#FCA5A5' : '#F6E7D4';
  const rightShirt = isDanger ? '#B91C1C' : '#3C8D7E';
  const centerLeftShirt = isDanger ? '#EF4444' : '#3E9A8A';
  const centerRightShirt = isDanger ? '#F87171' : '#E97B6C';

  return (
    <div
      className="relative mx-auto flex h-36 w-full max-w-[260px] items-center justify-center select-none"
      aria-hidden="true"
    >
      <div
        className="pointer-events-none absolute inset-4 rounded-full blur-2xl transition-colors duration-300"
        style={{ background: glowColor }}
      />
      <svg
        viewBox="0 0 280 156"
        className="relative h-full w-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`shield-grad-${tone}`} x1="140" y1="16" x2="140" y2="142" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={shieldFillTop} />
            <stop offset="100%" stopColor={shieldFillBottom} />
          </linearGradient>
        </defs>

        {/* Left Guardian holding shield */}
        <g>
          <circle cx="54" cy="48" r="13" fill="#F2C6A0" stroke="#0F172A" strokeWidth="2.5" />
          <path d="M41 46C42 35 64 33 67 45C62 41 48 41 41 46Z" fill="#2A1F1D" />
          <path
            d="M35 128L40 72C41 64 47 60 55 60C62 60 68 64 70 70L98 76L95 90L67 86L65 128H35Z"
            fill={leftShirt}
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="99" cy="83" r="6" fill="#F2C6A0" stroke="#0F172A" strokeWidth="2" />
        </g>

        {/* Right Guardian holding shield */}
        <g>
          <circle cx="226" cy="48" r="13" fill="#E3AE88" stroke="#0F172A" strokeWidth="2.5" />
          <path d="M213 46C215 35 236 34 239 46C233 41 220 41 213 46Z" fill="#1F1918" />
          <path
            d="M245 128L240 72C239 64 233 60 225 60C218 60 212 64 210 70L182 76L185 90L213 86L215 128H245Z"
            fill={rightShirt}
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="181" cy="83" r="6" fill="#E3AE88" stroke="#0F172A" strokeWidth="2" />
        </g>

        {/* Protective Shield Frame */}
        <path
          d="M140 16L190 32V80C190 112 168 131 140 144C112 131 90 112 90 80V32L140 16Z"
          fill={`url(#shield-grad-${tone})`}
          stroke={shieldOuter}
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <path
          d="M140 24L182 37.5V79C182 106 163 123 140 134C117 123 98 106 98 79V37.5L140 24Z"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Protected Family Inside Shield */}
        <g>
          {/* Left parent inside shield */}
          <circle cx="123" cy="64" r="11" fill="#F2C6A0" stroke="#0F172A" strokeWidth="2.2" />
          <path d="M112 62C114 52 132 52 134 62C129 58 118 58 112 62Z" fill="#2A1F1D" />
          <path
            d="M107 110C107 90 113 81 123 81C133 81 139 90 139 110L135 122C125 119 115 114 107 110Z"
            fill={centerLeftShirt}
            stroke="#0F172A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Right family member / student inside shield */}
          <circle cx="157" cy="68" r="10.5" fill="#EAC09A" stroke="#0F172A" strokeWidth="2.2" />
          <path d="M146 68C147 56 167 56 168 68C164 62 151 62 146 68Z" fill="#241917" />
          <path
            d="M142 118C142 96 147 84 157 84C167 84 173 94 173 110C165 115 154 120 142 124V118Z"
            fill={centerRightShirt}
            stroke="#0F172A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>

        {/* Top Emblem Check or Alert */}
        {isDanger ? (
          <g transform="translate(140, 39)">
            <circle r="9" fill="#FEE2E2" />
            <rect x="-1.5" y="-5" width="3" height="6.5" rx="1.5" fill="#991B1B" />
            <circle cy="4.2" r="1.6" fill="#991B1B" />
          </g>
        ) : (
          <g transform="translate(140, 39)">
            <circle r="9" fill="#D1FAE5" />
            <path
              d="M-4 0.5L-1.2 3.3L4.5 -2.8"
              stroke="#065F46"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>
    </div>
  );
}
