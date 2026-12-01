import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Exact three-petal Nirbhaya lotus emblem preserved across public, consumer & institutional views.
 */
export function NirbhayaEmblem({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <g fill="#B94E77">
        <path d="M24 5c-5 6-8 11-8 17 0 5 3 10 8 15 5-5 8-10 8-15 0-6-3-11-8-17Z" />
        <path d="M3 18c1 12 7 19 18 21-1-11-7-18-18-21Zm42 0c-1 12-7 19-18 21 1-11 7-18 18-21Z" />
      </g>
    </svg>
  );
}

export function NirbhayaWordmark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-display font-bold tracking-tight', className)}>
      <NirbhayaEmblem size={28} />
      <span className="text-xl text-[var(--text)]">nirbhaya.</span>
    </span>
  );
}

/**
 * Original editorial vector-comic artwork illustrating Women Backing Women on evening Pune streets.
 */
export function HeroCommunityIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 540 440"
      role="img"
      aria-label="Original editorial illustration of three women walking together along a lit metro station promenade with trusted circle signals"
      className={cn('w-full h-auto', className)}
    >
      <defs>
        <linearGradient id="nbSkyGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F0E5EC" />
          <stop offset="55%" stopColor="#DBC3DF" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#E9B8C4" stopOpacity="0.45" />
        </linearGradient>
        <radialGradient id="nbLampGlow" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#E9B8C4" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#E9B8C4" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Rounded editorial frame */}
      <rect x="14" y="14" width="512" height="412" rx="34" fill="url(#nbSkyGrad)" stroke="#241B37" strokeWidth="2.5" />

      {/* Metro elevated viaduct silhouette */}
      <path d="M24 135 H516" stroke="#241B37" strokeWidth="2.2" strokeDasharray="6 6" opacity="0.45" />
      <rect x="70" y="92" width="164" height="36" rx="18" fill="#241B37" />
      <rect x="86" y="102" width="32" height="14" rx="4" fill="#F8F3EF" />
      <rect x="128" y="102" width="32" height="14" rx="4" fill="#F8F3EF" />
      <rect x="170" y="102" width="44" height="14" rx="7" fill="#E9B8C4" />

      {/* Warm streetlamp halo */}
      <circle cx="404" cy="116" r="78" fill="url(#nbLampGlow)" />
      <path d="M404 345 V116 Q404 94 378 94" fill="none" stroke="#241B37" strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cx="375" cy="96" rx="14" ry="7" fill="#F8F3EF" stroke="#241B37" strokeWidth="2.5" />

      {/* Urban Pune banyan & skyline blocks */}
      <rect x="46" y="170" width="96" height="175" rx="16" fill="#FFFFFF" stroke="#241B37" strokeWidth="2.2" />
      <rect x="64" y="192" width="22" height="24" rx="5" fill="#F0E5EC" />
      <rect x="98" y="192" width="22" height="24" rx="5" fill="#DBC3DF" />
      <rect x="64" y="232" width="56" height="18" rx="6" fill="#E9B8C4" opacity="0.65" />

      <circle cx="446" cy="212" r="48" fill="#528573" opacity="0.22" />
      <circle cx="470" cy="240" r="36" fill="#528573" opacity="0.32" />

      {/* Pavement path */}
      <path d="M16 345 H524 V392 Q524 424 492 424 H48 Q16 424 16 392 Z" fill="#FFFFFF" stroke="#241B37" strokeWidth="2.2" />
      <path d="M72 378 H468" stroke="#B94E77" strokeWidth="3" strokeDasharray="10 8" strokeLinecap="round" />

      {/* Character 1 (left - magenta kurta, walking confident) */}
      <g transform="translate(154,186)">
        <circle cx="32" cy="26" r="18" fill="#E9B8C4" stroke="#241B37" strokeWidth="2.4" />
        <path d="M16 22 Q32 2 48 22" fill="#241B37" />
        <path d="M12 52 Q32 42 52 52 L58 118 H6 Z" fill="#B94E77" stroke="#241B37" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M22 118 L18 162 M42 118 L48 162" stroke="#241B37" strokeWidth="4" strokeLinecap="round" />
        <path d="M50 62 L76 74" stroke="#241B37" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Character 2 (center - plum coat & phone check-in beacon) */}
      <g transform="translate(232,168)">
        <circle cx="36" cy="28" r="19" fill="#F8F3EF" stroke="#241B37" strokeWidth="2.4" />
        <path d="M17 26 Q34 4 55 24 Q58 38 52 44" fill="none" stroke="#241B37" strokeWidth="6" strokeLinecap="round" />
        <path d="M12 56 Q36 46 60 56 L66 132 H6 Z" fill="#241B37" stroke="#241B37" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M24 132 L22 178 M48 132 L52 178" stroke="#241B37" strokeWidth="4.2" strokeLinecap="round" />
        {/* Lit phone check-in card */}
        <rect x="64" y="64" width="22" height="34" rx="5" fill="#F8F3EF" stroke="#241B37" strokeWidth="2" />
        <circle cx="75" cy="80" r="5" fill="#528573" />
      </g>

      {/* Character 3 (right - sage scarf & satchel) */}
      <g transform="translate(324,192)">
        <circle cx="28" cy="24" r="17" fill="#DBC3DF" stroke="#241B37" strokeWidth="2.4" />
        <path d="M12 24 Q28 4 44 22" fill="#241B37" />
        <path d="M8 48 Q28 40 48 48 L52 112 H4 Z" fill="#528573" stroke="#241B37" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M18 112 L14 154 M38 112 L44 154" stroke="#241B37" strokeWidth="3.8" strokeLinecap="round" />
      </g>

      {/* Comic speech/status placard */}
      <g transform="translate(268,50)">
        <rect x="0" y="0" width="224" height="46" rx="23" fill="#FFFFFF" stroke="#241B37" strokeWidth="2.2" />
        <circle cx="24" cy="23" r="8" fill="#528573" />
        <text x="42" y="27" fontSize="13" fontWeight="700" fill="#241B37" fontFamily="Manrope, sans-serif">
          Circle check-in · Lit route
        </text>
      </g>
    </svg>
  );
}

/**
 * Trusted circle radial SVG diagram for landing storytelling.
 */
export function TrustedCircleIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 260"
      role="img"
      aria-label="Diagram of consent-scoped trusted circle escalation: Friends first, then parent on Red SOS"
      className={cn('w-full h-auto', className)}
    >
      <rect x="6" y="6" width="408" height="248" rx="26" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" />
      <circle cx="210" cy="130" r="88" fill="none" stroke="#B94E77" strokeDasharray="6 6" strokeWidth="1.8" opacity="0.5" />
      <circle cx="210" cy="130" r="46" fill="#F0E5EC" stroke="#B94E77" strokeWidth="2" />
      <text x="210" y="126" textAnchor="middle" fontSize="12" fontWeight="700" fill="#241B37">You</text>
      <text x="210" y="142" textAnchor="middle" fontSize="10" fill="#756581">Friends-First</text>

      <line x1="165" y1="115" x2="105" y2="75" stroke="#528573" strokeWidth="2" />
      <rect x="34" y="46" width="106" height="42" rx="14" fill="#FFFFFF" stroke="#528573" strokeWidth="1.6" />
      <text x="87" y="64" textAnchor="middle" fontSize="11" fontWeight="700" fill="#241B37">Hostel Friends</text>
      <text x="87" y="79" textAnchor="middle" fontSize="9.5" fill="#528573">Yellow Ping · Active</text>

      <line x1="255" y1="115" x2="315" y2="75" stroke="#B94E77" strokeWidth="2" />
      <rect x="278" y="46" width="110" height="42" rx="14" fill="#FFFFFF" stroke="#B94E77" strokeWidth="1.6" />
      <text x="333" y="64" textAnchor="middle" fontSize="11" fontWeight="700" fill="#241B37">Commute Pod</text>
      <text x="333" y="79" textAnchor="middle" fontSize="9.5" fill="#B94E77">Peer Vouched</text>

      <line x1="210" y1="176" x2="210" y2="196" stroke="#A93749" strokeWidth="2" strokeDasharray="4 3" />
      <rect x="115" y="196" width="190" height="40" rx="14" fill="#FFFFFF" stroke="#A93749" strokeWidth="1.6" />
      <text x="210" y="214" textAnchor="middle" fontSize="11" fontWeight="700" fill="#241B37">Primary Family Contact</text>
      <text x="210" y="228" textAnchor="middle" fontSize="9.5" fill="#A93749">Red SOS Only (Opt-In)</text>
    </svg>
  );
}
