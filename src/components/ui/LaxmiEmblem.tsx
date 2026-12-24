import React from 'react';
import { Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useLanguage } from '../../lib/i18n';

export function BrandEmblem({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Laxmi AI Dealer emblem"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="sarathiGold" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde09b" />
          <stop offset="50%" stopColor="#e3a428" />
          <stop offset="100%" stopColor="#a3680e" />
        </linearGradient>
        <linearGradient id="sarathiBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#172b4f" />
          <stop offset="100%" stopColor="#070e1f" />
        </linearGradient>
      </defs>
      {/* Outer hexagonal shield */}
      <path
        d="M24 3L42 13.5V34.5L24 45L6 34.5V13.5L24 3Z"
        fill="url(#sarathiBg)"
        stroke="url(#sarathiGold)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Orbit ring representing universal multi-sector growth */}
      <circle cx="24" cy="24" r="10.5" stroke="url(#sarathiGold)" strokeWidth="1.2" strokeOpacity="0.45" strokeDasharray="3 2.5" />
      {/* 4-point guiding Sarathi compass star */}
      <path
        d="M24 11L27.2 20.8L37 24L27.2 27.2L24 37L20.8 27.2L11 24L20.8 20.8L24 11Z"
        fill="url(#sarathiGold)"
        fillOpacity="0.22"
        stroke="url(#sarathiGold)"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      {/* Luminous core node */}
      <circle cx="24" cy="24" r="3" fill="url(#sarathiGold)" />
    </svg>
  );
}

export const LaxmiEmblem = BrandEmblem;

export function SafetyStatusStrip({ compact = false }: { compact?: boolean }) {
  const { t } = useLanguage();
  const items = [
    {
      icon: Lock,
      label: t('APK Lock Untouched', 'APK लॉक सुरक्षित'),
      tone: 'text-emerald-300',
    },
    {
      icon: ShieldCheck,
      label: t('Manual UTR Check', 'मैनुअल UTR जांच'),
      tone: 'text-gold-300',
    },
    {
      icon: UserCheck,
      label: t('Human Approval Gate', 'एडमिन मंजूरी गेट'),
      tone: 'text-sky-300',
    },
  ];

  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${
        compact ? 'text-[11px]' : 'text-xs'
      }`}
    >
      {items.map((item, idx) => {
        const Icon = item.icon;
        return (
          <React.Fragment key={item.label}>
            <span className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${item.tone}`}>
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.label}</span>
            </span>
            {idx < items.length - 1 && (
              <span aria-hidden="true" className="text-slate-600 hidden sm:inline">
                ·
              </span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
