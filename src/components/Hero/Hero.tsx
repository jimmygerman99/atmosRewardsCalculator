export type Theme = 'alaska' | 'hawaii';

interface Props {
  onReset: () => void;
  theme: Theme;
  onTheme: (t: Theme) => void;
  /** 'home' = full illustrated hero with call-to-action; 'compact' = slim header for the steps. */
  variant?: 'home' | 'compact';
  /** Call-to-action buttons shown on the home hero. */
  children?: React.ReactNode;
}

export function ThemeSwitch({ theme, onTheme }: { theme: Theme; onTheme: (t: Theme) => void }) {
  return (
    <div role="radiogroup" aria-label="Color theme" className="flex rounded-full border border-white/25 bg-white/10 p-0.5 text-xs font-semibold backdrop-blur">
      {(['alaska', 'hawaii'] as const).map((th) => (
        <button
          key={th}
          role="radio"
          aria-checked={theme === th}
          onClick={() => onTheme(th)}
          className={`rounded-full px-2.5 sm:px-3 py-1 transition-colors cursor-pointer ${theme === th ? 'bg-white text-midnight' : 'text-white/80 hover:text-white'}`}
        >
          {th === 'alaska' ? 'Alaska' : 'Hawaiʻi'}
        </button>
      ))}
    </div>
  );
}

const headerButton =
  'shrink-0 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/90 backdrop-blur transition-colors hover:bg-white/20 cursor-pointer';

/** Original illustration: aurora over Alaskan peaks → plane → sunset over a Hawaiian island. */
function Scene({ theme }: { theme: Theme }) {
  const ak = theme === 'alaska';
  const stars = [
    [60, 40], [130, 90], [210, 30], [300, 70], [380, 25], [450, 95], [520, 45], [600, 20],
    [90, 150], [250, 130], [420, 150], [680, 60], [740, 110], [170, 60], [560, 120],
  ];
  return (
    <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="h-sky" x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor="#0b1f3a" />
          <stop offset="0.55" stopColor={ak ? '#102a4d' : '#13305a'} />
          <stop offset="0.8" stopColor={ak ? '#16406b' : '#5a3d6b'} />
          <stop offset="1" stopColor={ak ? '#1f5c78' : '#f97f51'} />
        </linearGradient>
        <radialGradient id="h-glow" cx="0.82" cy="0.78" r="0.45">
          <stop offset="0" stopColor={ak ? '#8fd8e3' : '#f7b267'} stopOpacity={ak ? 0.35 : 0.9} />
          <stop offset="1" stopColor={ak ? '#3ccfb4' : '#f97f51'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="h-aurora" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3ccfb4" stopOpacity="0" />
          <stop offset="0.5" stopColor="#3ccfb4" stopOpacity={ak ? 0.85 : 0.55} />
          <stop offset="1" stopColor="#8fd8e3" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="h-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={ak ? '#f4f8fa' : '#ffd59a'} />
          <stop offset="1" stopColor={ak ? '#b9d3dd' : '#f97f51'} />
        </linearGradient>
        <linearGradient id="h-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e8fa8" />
          <stop offset="1" stopColor="#0b1f3a" />
        </linearGradient>
        <filter id="h-blur"><feGaussianBlur stdDeviation="14" /></filter>
      </defs>

      <rect width="1200" height="420" fill="url(#h-sky)" />
      <rect width="1200" height="420" fill="url(#h-glow)" />

      {stars.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.6 : 1} fill="#fff" opacity={0.5 + (i % 4) * 0.12} />
      ))}

      {/* Aurora ribbons */}
      <g className="aurora-drift" filter="url(#h-blur)">
        <path d="M-20 120 C 120 40, 260 160, 420 70 S 640 30, 720 110 L 720 200 C 560 140, 420 230, 260 180 S 60 170, -20 220 Z" fill="url(#h-aurora)" />
        <path d="M40 60 C 180 0, 300 90, 470 30 S 620 10, 680 50 L 680 110 C 540 80, 420 140, 260 110 S 100 100, 40 130 Z" fill="#8fd8e3" opacity={ak ? 0.4 : 0.25} />
      </g>

      {/* Setting sun */}
      {ak ? (
        /* Pale moon high in the Alaskan night */
        <circle cx="985" cy="120" r="34" fill="url(#h-sun)" opacity="0.9" />
      ) : (
        <circle cx="985" cy="300" r="62" fill="url(#h-sun)" />
      )}

      {/* Alaska range — a low, wide ridge that sits below the headline */}
      <path d="M0 330 L80 282 L130 300 L200 256 L262 296 L330 270 L400 304 L470 286 L560 336 Z" fill="#2b5d8a" opacity="0.75" />
      <path d="M200 256 L214 271 L204 269 L196 277 L188 267 Z" fill="#eef5f7" opacity="0.35" />
      <path d="M0 346 L70 312 L130 323 L215 280 L300 323 L360 302 L430 329 L480 320 L590 352 Z" fill="#1c4a73" />
      <path d="M215 280 L233 297 L224 295 L216 303 L206 293 L198 298 Z" fill="#eef5f7" opacity="0.45" />
      <path d="M360 302 L372 312 L362 310 L356 316 L350 309 Z" fill="#eef5f7" opacity="0.4" />

      {/* Hawaiian island — volcano + palms */}
      <path d="M760 345 C 820 300, 860 255, 905 250 C 930 248, 945 262, 960 270 C 1010 290, 1080 320, 1200 340 L1200 360 L760 360 Z" fill="#1d3b4f" />
      <path d="M880 352 C 930 318, 990 312, 1060 330 C 1100 340, 1150 345, 1200 348 L1200 362 L880 362 Z" fill="#163042" />
      {ak ? (
        /* Alaska mode: the island becomes a snow-capped coastal peak */
        <g fill="#eef5f7">
          <path d="M872 268 C888 255, 905 248, 922 250 C934 252, 944 260, 952 266 L938 272 L926 264 L914 274 L902 266 L888 276 Z" opacity="0.85" />
          <path d="M1040 318 C1052 310, 1064 306, 1078 310 L1070 316 L1062 312 L1054 320 Z" opacity="0.5" />
        </g>
      ) : (
        <g fill="#0f2233">
          <path d="M1070 345 C 1068 320, 1074 300, 1086 282 L1090 284 C 1080 300, 1075 320, 1077 345 Z" />
          <path d="M1088 283 c -18 -6 -34 0 -44 10 c 14 -4 28 -4 42 -6 z M1088 283 c 6 -18 22 -26 38 -26 c -14 8 -26 16 -36 28 z M1088 283 c 18 -4 34 4 42 16 c -14 -6 -28 -10 -42 -12 z M1088 283 c -8 -16 -22 -24 -38 -24 c 12 6 24 14 34 26 z" />
          <path d="M1120 348 C 1119 330, 1124 314, 1133 300 L1136 302 C 1129 316, 1126 330, 1127 348 Z" />
          <path d="M1134 301 c -14 -5 -26 0 -34 8 c 11 -3 22 -3 33 -5 z M1134 301 c 5 -14 17 -20 30 -20 c -11 6 -20 12 -28 22 z M1134 301 c 14 -3 26 3 32 12 c -11 -5 -22 -8 -32 -9 z" />
        </g>
      )}

      {/* Ocean */}
      <path d="M0 340 C 100 330, 200 350, 300 340 S 500 330, 600 342 S 800 352, 900 342 S 1100 332, 1200 342 L1200 420 L0 420 Z" fill="url(#h-sea)" />
      <path d="M0 362 C 120 354, 240 372, 360 362 S 600 352, 720 364 S 960 374, 1080 364 S 1170 358, 1200 362" stroke="#3ccfb4" strokeWidth="2" fill="none" opacity="0.6" />
      <path d="M0 388 C 140 380, 280 396, 420 388 S 700 380, 840 390 S 1080 398, 1200 388" stroke="#8fd8e3" strokeWidth="1.5" fill="none" opacity="0.4" />
      {/* Sun reflection */}
      <g fill={ak ? '#cfe6ee' : '#f7b267'} opacity={ak ? 0.45 : 0.7}>
        <rect x="945" y="350" width="80" height="3" rx="1.5" />
        <rect x="958" y="362" width="54" height="3" rx="1.5" />
        <rect x="970" y="374" width="30" height="2.5" rx="1.25" />
      </g>

      {/* Flight path north → islands (hidden on small screens, where it would cross the title) */}
      <g className="hidden sm:inline">
      <path d="M230 190 C 420 60, 700 40, 930 200" stroke="#ffffff" strokeWidth="2" strokeDasharray="2 9" strokeLinecap="round" fill="none" opacity="0.7" />
      {/* Airliner seen from above, nose along the flight path */}
      <g transform="translate(700 90) rotate(12) scale(0.6)">
        <g fill="#ffffff">
          <path d="M-36 0 C-36 -2.6 -33 -3.8 -28 -3.8 L26 -3.8 C34 -3.8 41 -2.2 44 0 C41 2.2 34 3.8 26 3.8 L-28 3.8 C-33 3.8 -36 2.6 -36 0 Z" />
          <path d="M8 -3 L-8 -33 L-14 -33 L-6 -3 Z" />
          <path d="M8 3 L-8 33 L-14 33 L-6 3 Z" />
          <rect x="-3" y="-17.5" width="9" height="4" rx="2" />
          <rect x="-3" y="13.5" width="9" height="4" rx="2" />
          <path d="M-24 -3 L-33 -14 L-37 -14 L-32 -3 Z" />
          <path d="M-24 3 L-33 14 L-37 14 L-32 3 Z" />
        </g>
        <path d="M36 -1.6 C39 -1.2 40.5 -0.6 41.5 0 C40.5 0.6 39 1.2 36 1.6 Z" fill="#8fd8e3" />
      </g>
      </g>
    </svg>
  );
}

export default function Hero({ onReset, theme, onTheme, variant = 'home', children }: Props) {
  if (variant === 'compact') {
    return (
      <header className="relative overflow-hidden rounded-3xl shadow-xl shadow-midnight/25 ring-1 ring-white/10">
        <Scene theme={theme} />
        <div className="absolute inset-0 bg-gradient-to-r from-midnight/85 via-midnight/50 to-midnight/20" />
        <div className="relative flex items-center justify-between gap-3 px-5 sm:px-8 py-4">
          <a href="#home" className="group flex min-w-0 items-baseline gap-2 text-white">
            <span className="truncate font-display text-[17px] min-[400px]:text-lg min-[440px]:text-xl sm:text-2xl font-semibold leading-tight">
              Atmos <span className="hidden min-[440px]:inline">Rewards </span>
              <span className="italic text-plumeria">Calculator</span>
            </span>
            <span className="hidden text-xs font-semibold text-white/60 group-hover:text-white sm:inline">← Home</span>
          </a>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeSwitch theme={theme} onTheme={onTheme} />
            <button onClick={onReset} className={`${headerButton} hidden sm:block`}>
              Reset all
            </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="relative overflow-hidden rounded-3xl shadow-2xl shadow-midnight/30 ring-1 ring-white/10">
      <Scene theme={theme} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_75%_at_0%_0%,rgb(11_31_58/0.85),rgb(11_31_58/0.35)_55%,transparent_80%)]" />

      <div className="relative px-6 sm:px-10 pt-8 pb-28 sm:pt-12 sm:pb-36">
        <div className="flex items-start justify-end gap-4 sm:justify-between">
          <p className="eyebrow hidden text-glacier sm:block">Unofficial · Alaska + Hawaiian · 2027 rules</p>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeSwitch theme={theme} onTheme={onTheme} />
            <button onClick={onReset} className={headerButton}>
              Reset all
            </button>
          </div>
        </div>
        <h1 className="mt-4 max-w-xl font-display text-4xl sm:text-6xl font-semibold leading-[1.02] text-white">
          Atmos Rewards <span className="italic text-plumeria">Calculator</span>
        </h1>
        <div className="mt-6 flex flex-wrap gap-2">
          {['3 ways to earn', '6 Communities', '33 airline partners', '7 cards'].map((t) => (
            <span key={t} className="pill bg-white/12 text-white/90 ring-1 ring-white/20 backdrop-blur">
              {t}
            </span>
          ))}
        </div>
        {children && <div className="mt-7 flex flex-wrap items-center gap-3">{children}</div>}
      </div>
    </header>
  );
}
