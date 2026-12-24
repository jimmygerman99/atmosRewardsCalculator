// Small line icons (24×24, currentColor). Original artwork.
type P = { className?: string };
const base = (className = 'h-5 w-5') => ({
  className,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const PlaneIcon = ({ className }: P) => (
  <svg {...base(className)}><path d="M3 13.5 21 7l-3.5 6.5L21 20 3 13.5Z" /><path d="m3 13.5 7.5-1" /></svg>
);
export const CommunityIcon = ({ className }: P) => (
  <svg {...base(className)}><path d="M12 3c1.8 2.2 1.8 4.8 0 7-1.8-2.2-1.8-4.8 0-7Z" /><path d="M12 10c2.6-1 5-.2 6.4 2-2.6 1-5 .2-6.4-2Z" /><path d="M12 10c-2.6-1-5-.2-6.4 2 2.6 1 5 .2 6.4-2Z" /><path d="M12 10v11" /><path d="M8 21h8" /></svg>
);
export const PartnersIcon = ({ className }: P) => (
  <svg {...base(className)}><path d="M4 9h16l-1.2 10.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8L4 9Z" /><path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2" /></svg>
);
export const CardIcon = ({ className }: P) => (
  <svg {...base(className)}><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3 10h18" /><path d="M7 15h3" /></svg>
);
export const MountainIcon = ({ className }: P) => (
  <svg {...base(className)}><path d="m2 19 6.5-11 3.5 6 2-3 8 8H2Z" /><path d="m7.2 10.2 1.3 1.3 1.3-1" /></svg>
);
export const WaveIcon = ({ className }: P) => (
  <svg {...base(className)}><path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" /><path d="M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" /><path d="M17 9a4 4 0 1 0-8 0" /></svg>
);
export const SparkIcon = ({ className }: P) => (
  <svg {...base(className)}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" /></svg>
);
export const InfoIcon = ({ className }: P) => (
  <svg {...base(className)}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
);
export const FlowerIcon = ({ className }: P) => (
  <svg {...base(className)}><circle cx="12" cy="12" r="2" /><path d="M12 10c-1.5-3-1-6 0-7 1 1 1.5 4 0 7Zm2 2c3-1.5 6-1 7 0-1 1-4 1.5-7 0Zm-2 2c1.5 3 1 6 0 7-1-1-1.5-4 0-7Zm-2-2c-3 1.5-6 1-7 0 1-1 4-1.5 7 0Z" /></svg>
);
export const GlobeIcon = ({ className }: P) => (
  <svg {...base(className)}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3Z" /></svg>
);
export const HeartIcon = ({ className }: P) => (
  <svg {...base(className)}><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" /></svg>
);
export const ForkIcon = ({ className }: P) => (
  <svg {...base(className)}><path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M16.5 21V3c-2 1.5-3 4-3 7v3h3" /></svg>
);
export const TreeIcon = ({ className }: P) => (
  <svg {...base(className)}><path d="m12 3 5 7h-3l4 6H6l4-6H7l5-7ZM12 16v5" /></svg>
);
