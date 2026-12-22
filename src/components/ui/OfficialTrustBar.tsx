import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  UserCheck,
  FileCheck2,
  KeyRound,
  Landmark,
} from 'lucide-react';
import { useLanguage } from '../../lib/i18n';

/**
 * Crisp 3px saffron–white–green hairline accent bar inspired by clean
 * Indian institutional portals (visual polish only; no official emblem).
 */
export function TricolorRibbon({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`h-[3px] w-full flex shrink-0 relative z-50 ${className}`}
    >
      <div className="flex-1 bg-[#FF9933]" />
      <div className="flex-1 bg-white/90" />
      <div className="flex-1 bg-[#138808]" />
    </div>
  );
}

type FontScale = 'sm' | 'md' | 'lg';
const FONT_SCALE_STORAGE = 'sarathi_font_scale';

/**
 * Functional A- / A / A+ accessibility text-size control inspired by
 * national digital portals (NPCI / Digital India style utility strip).
 */
export function FontSizeControls() {
  const { t } = useLanguage();
  const [scale, setScale] = useState<FontScale>(() => {
    try {
      const saved = window.localStorage.getItem(FONT_SCALE_STORAGE);
      if (saved === 'sm' || saved === 'md' || saved === 'lg') return saved;
    } catch {
      // ignore storage errors
    }
    return 'md';
  });

  useEffect(() => {
    const px = scale === 'sm' ? '15px' : scale === 'lg' ? '17.5px' : '16px';
    document.documentElement.style.fontSize = px;
    try {
      window.localStorage.setItem(FONT_SCALE_STORAGE, scale);
    } catch {
      // ignore storage errors
    }
  }, [scale]);

  const btn = (val: FontScale, label: string, aria: string) => (
    <button
      type="button"
      onClick={() => setScale(val)}
      aria-label={aria}
      aria-pressed={scale === val}
      className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
        scale === val
          ? 'bg-gold-500/25 text-gold-200 border border-gold-400/50'
          : 'text-slate-300 hover:text-white border border-transparent hover:bg-white/10'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div
      className="hidden sm:inline-flex items-center gap-0.5"
      role="group"
      aria-label={t('Text size controls', 'अक्षर आकार नियंत्रण')}
    >
      {btn('sm', 'A-', t('Smaller text', 'छोटे अक्षर'))}
      {btn('md', 'A', t('Default text', 'सामान्य अक्षर'))}
      {btn('lg', 'A+', t('Larger text', 'बड़े अक्षर'))}
    </div>
  );
}

/**
 * Honest, verifiable security & compliance standards strip.
 * Uses only factual platform properties — no fabricated government approvals,
 * emblems, or registration numbers.
 */
export function TrustStandardsStrip({ compact = false }: { compact?: boolean }) {
  const { t } = useLanguage();

  const items = [
    {
      icon: Lock,
      title: t('HTTPS / SSL Secured', 'HTTPS / SSL सुरक्षित'),
      sub: t('Encrypted Web Access', 'एन्क्रिप्टेड कनेक्शन'),
      tone: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
    },
    {
      icon: UserCheck,
      title: t('Human Approval Gate', 'एडमिन मंजूरी गेट'),
      sub: t('Admin Reviews Every Draft', 'हर एक्शन पर नियंत्रण'),
      tone: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
    },
    {
      icon: FileCheck2,
      title: t('Manual UTR Verified', 'मैनुअल UTR सत्यापन'),
      sub: t('GST-Ready Invoice Format', 'पक्की रसीद और हिसाब'),
      tone: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
    },
    {
      icon: ShieldCheck,
      title: t('APK Lock Protected', 'APK लॉक सुरक्षित'),
      sub: t('Original Build Untouched', 'मूल ऐप पूरी तरह सुरक्षित'),
      tone: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
    },
    {
      icon: KeyRound,
      title: t('Role-Based Google Auth', 'सुरक्षित Google लॉगिन'),
      sub: t('Authorized Admin Only', 'केवल अधिकृत एडमिन एक्सेस'),
      tone: 'text-gold-300 border-gold-500/30 bg-gold-500/10',
    },
    {
      icon: Landmark,
      title: t('Made for Digital Bharat', 'डिजिटल भारत के लिए निर्मित'),
      sub: t('Built for Indian Merchants', 'भारतीय व्यापारियों हेतु तैयार'),
      tone: 'text-orange-200 border-orange-400/30 bg-orange-500/10',
    },
  ];

  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-2">
        {items.slice(0, 4).map((item) => {
          const Icon = item.icon;
          return (
            <span
              key={item.title}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm ${item.tone}`}
            >
              <Icon className="w-3 h-3 shrink-0" />
              <span>{item.title}</span>
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <section
      aria-label={t('Security and Compliance Standards', 'सुरक्षा एवं मानक')}
      className="border-t border-slate-800/80 bg-[#050c1c]/88 backdrop-blur-md py-8 sm:py-10"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-800/80">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('Security, Privacy & Billing Standards', 'सुरक्षा, गोपनीयता और बिलिंग मानक')}</span>
            </div>
            <h3 className="mt-1 font-display text-lg sm:text-xl font-semibold text-slate-50">
              {t(
                'Transparent Controls Built for Indian Businesses',
                'भारतीय व्यापारियों के लिए पारदर्शी और सुरक्षित सिस्टम'
              )}
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">
            {t(
              'Independent SaaS Platform · Verified Admin Receipts',
              'स्वतंत्र डिजिटल प्लेटफॉर्म · सत्यापित एडमिन रसीद'
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-slate-800/90 bg-obsidian/70 p-4"
              >
                <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${item.tone}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-slate-100">{item.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{item.sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
