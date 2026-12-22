import React, { useEffect, useMemo, useState } from 'react';
import { Play, Pause, FileText, CheckCircle2, XCircle, Sparkles, Palette, BookOpen, Lock } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { VERIFIED_PRODUCT_KB, WHITE_LABEL_THEMES } from '../config/productFeatures';
import type { ProductSettingsRecord } from '../types';

export type ReelStep = {
  id: string;
  range: string;
  seconds: number;
  title: string;
  titleHi: string;
  shortNote: string;
  shortNoteHi: string;
  onScreen: string;
  onScreenHi: string;
  vo: string;
  voHi: string;
  visualType: 'hook' | 'split' | 'app' | 'trial' | 'cta';
};

interface ReelStepAnimatorProps {
  status?: string;
  busy?: boolean;
  productSettings?: ProductSettingsRecord;
  onApprove?: (scriptSummary: string) => void;
  onReject?: (scriptSummary: string) => void;
}

export function ReelStepAnimator({
  status,
  busy = false,
  productSettings,
  onApprove,
  onReject,
}: ReelStepAnimatorProps) {
  const { lang, t } = useLanguage();
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [showDetails, setShowDetails] = useState(false);

  const productName = productSettings?.productName?.trim() || VERIFIED_PRODUCT_KB.shortProductName;
  const trialDays = productSettings?.trialDurationDays || VERIFIED_PRODUCT_KB.trialAndLock.trialDays;
  const monthlyPrice = VERIFIED_PRODUCT_KB.sellerAdminAndPlans.monthlyPriceInr;
  const sixMonthPrice = VERIFIED_PRODUCT_KB.sellerAdminAndPlans.sixMonthlyPriceInr;
  const bookPrice = VERIFIED_PRODUCT_KB.sellerAdminAndPlans.addonBookPriceInr;

  const steps: ReelStep[] = useMemo(
    () => [
      {
        id: 'hook',
        range: '0–5s',
        seconds: 5,
        title: 'Hook',
        titleHi: 'हुक',
        shortNote: 'Busy counter zoom-in',
        shortNoteHi: 'बिज़ी काउंटर ज़ूम-इन',
        onScreen: 'Mobile shop chalate ho? Apna branded App chahiye?',
        onScreenHi: 'मोबाइल शॉप चलाते हो? अपनी दुकान का ब्रांडेड ऐप चाहिए?',
        vo: 'Ab har mobile dukandar apna naam, logo aur 6 themes wala smart app 1-tap mein chala sakta hai.',
        voHi: 'अब हर मोबाइल दुकानदार अपने नाम, लोगो और 6 थीम्स वाला स्मार्ट ऐप 1-टैप में चला सकता है।',
        visualType: 'hook',
      },
      {
        id: 'problem',
        range: '5–12s',
        seconds: 7,
        title: 'Branding',
        titleHi: 'ब्रांडिंग',
        shortNote: '6 Themes + Custom Gallery Logo',
        shortNoteHi: '6 थीम्स + गैलरी लोगो पिकर',
        onScreen: '1-Tap White-Label: 6 Themes + Logo (No Storage Permission)',
        onScreenHi: '1-टैप व्हाइट-लेबल: 6 थीम्स + लोगो (बिना स्टोरेज परमिशन)',
        vo: 'Forest Gold se Amethyst Pro tak 6 themes — splash, login, welcome voice, digital card aur QR poster sab sync.',
        voHi: 'Forest Gold से Amethyst Pro तक 6 थीम्स — स्प्लैश, लॉगिन, वॉइस, कार्ड और QR पोस्टर तुरंत सिंक।',
        visualType: 'split',
      },
      {
        id: 'solution',
        range: '12–25s',
        seconds: 13,
        title: 'Trial & Safe Lock',
        titleHi: 'ट्रायल व लॉक',
        shortNote: '10-Day Demo · Data 100% Safe',
        shortNoteHi: '10-दिन डेमो · डेटा 100% सुरक्षित',
        onScreen: `${productName} • ${trialDays}-Day Demo (LMS-XXXX-XXXX) • Data-Safe Soft-Lock`,
        onScreenHi: `${productName} • ${trialDays}-दिन डेमो (LMS-XXXX-XXXX) • डेटा-सुरक्षित सॉफ्ट-लॉक`,
        vo: 'Pehle 10-day demo chalayein. Expiry par sirf soft-lock lagta hai — aapka poora data 100% safe rehta hai.',
        voHi: 'पहले 10-दिन का डेमो चलाएं। समाप्ति पर केवल सॉफ्ट-लॉक लगता है — आपका सारा डेटा 100% सुरक्षित।',
        visualType: 'app',
      },
      {
        id: 'trial',
        range: '25–33s',
        seconds: 8,
        title: 'Plans & Book',
        titleHi: 'प्लान व बुक',
        shortNote: `₹${monthlyPrice} / ₹${sixMonthPrice} + ₹${bookPrice} Book`,
        shortNoteHi: `₹${monthlyPrice} / ₹${sixMonthPrice} + ₹${bookPrice} बुक`,
        onScreen: `Monthly ₹${monthlyPrice} • 6-Monthly ₹${sixMonthPrice} • Add-On Book ₹${bookPrice}`,
        onScreenHi: `मासिक ₹${monthlyPrice} • 6-माही ₹${sixMonthPrice} • ऐड-ऑन बुक ₹${bookPrice}`,
        vo: `Plans sirf ₹${monthlyPrice} monthly ya ₹${sixMonthPrice} mein 6 months. Free App Guide PDF aur ₹${bookPrice} Paid Add-On Book bhi.`,
        voHi: `प्लान केवल ₹${monthlyPrice} मासिक या ₹${sixMonthPrice} में 6 महीने। फ्री ऐप गाइड PDF और ₹${bookPrice} की ऐड-ऑन बुक भी।`,
        visualType: 'trial',
      },
      {
        id: 'cta',
        range: '33–40s',
        seconds: 7,
        title: 'CTA',
        titleHi: 'कॉल-टू-एक्शन',
        shortNote: 'DM TRIAL + Play Store AAB Option',
        shortNoteHi: 'DM TRIAL + Play Store AAB विकल्प',
        onScreen: `DM 'TRIAL' • Free Guide PDF • Play Store Clean AAB Available`,
        onScreenHi: `DM 'TRIAL' • फ्री गाइड PDF • Play Store Clean AAB उपलब्ध`,
        vo: "Aaj hi Demo APK lene ke liye DM 'TRIAL' karein aur apni dukaan digital banayein.",
        voHi: "आज ही डेमो APK पाने के लिए DM 'TRIAL' करें और अपनी दुकान डिजिटल बनाएं।",
        visualType: 'cta',
      },
    ],
    [bookPrice, monthlyPrice, productName, sixMonthPrice, trialDays]
  );

  const current = steps[idx];
  const displayStatus =
    status || t('Awaiting Admin Approval — Not Sent', 'एडमिन मंजूरी लंबित — भेजा नहीं गया');

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setIdx((prev) => (prev + 1) % steps.length);
    }, Math.min(current.seconds * 550, 4200));
    return () => window.clearTimeout(timer);
  }, [idx, playing, current.seconds, steps.length]);

  const buildFullScript = () =>
    [
      `[Verified 40s Reel Storyboard | ${productName}]`,
      ...steps.map((s) => `${s.range} (${s.title}): On-Screen: "${s.onScreen}" | VO: "${s.vo}"`),
      '',
      `Verified Specs: 6 White-Label Themes · ${trialDays}-Day Trial (LMS-XXXX-XXXX, Soft-Lock Data 100% Safe) · Monthly ₹${monthlyPrice} · 6-Monthly ₹${sixMonthPrice} · Add-On Book ₹${bookPrice} (BOOK-YYMMDD-XXXXXX).`,
    ].join('\n');

  return (
    <div className="rounded-2xl border border-amber-400/25 bg-[#0B172A] text-slate-100 p-4 sm:p-5 space-y-3.5 shadow-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
          <span className="text-sm font-semibold text-slate-50">
            {t('Verified Reel Step Animator (40s)', 'सत्यापित रील स्टेप एनीमेटर (40 सेकंड)')}
          </span>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30">
            {displayStatus}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? t('Pause', 'रोकें') : t('Play', 'चलाएं')}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowDetails((d) => !d)}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{showDetails ? t('Hide Script', 'स्क्रिप्ट छुपाएं') : t('Script', 'स्क्रिप्ट')}</span>
          </button>
        </div>
      </div>

      {/* Step Selector Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
        {steps.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setIdx(i);
              setPlaying(false);
            }}
            className={`rounded-lg px-2.5 py-2 text-left transition cursor-pointer ${
              i === idx
                ? 'bg-amber-400 text-slate-950 font-semibold shadow'
                : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border border-slate-800'
            }`}
          >
            <div className="text-[10px] font-mono opacity-80">{s.range}</div>
            <div className="text-xs truncate">{lang === 'hindi' ? s.titleHi : s.title}</div>
          </button>
        ))}
      </div>

      {/* Animated Stage */}
      <div className="relative h-52 rounded-xl bg-gradient-to-br from-[#11223A] to-[#070E1A] border border-slate-800 overflow-hidden flex items-center justify-center p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.1)_0%,transparent_70%)]"
        />
        {current.visualType === 'hook' && (
          <div className="relative text-center animate-[pulse_1.8s_ease-in-out_infinite] max-w-md">
            <div className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
              {t('1-Tap White-Label Mobile App', '1-टैप व्हाइट-लेबल मोबाइल ऐप')}
            </div>
            <div className="mt-2 text-lg sm:text-xl font-bold text-white leading-snug">
              {lang === 'hindi' ? current.onScreenHi : current.onScreen}
            </div>
          </div>
        )}
        {current.visualType === 'split' && (
          <div className="relative w-full max-w-lg space-y-3 text-center">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300">
              <Palette className="w-3.5 h-3.5" />
              <span>{t('6 Premium Themes + Custom Gallery Logo', '6 प्रीमियम थीम्स + गैलरी लोगो पिकर')}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {WHITE_LABEL_THEMES.map((th) => (
                <div
                  key={th.name}
                  className="rounded-lg border border-white/15 px-2.5 py-2 flex items-center gap-2 text-left"
                  style={{ backgroundColor: th.swatch }}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-white/30"
                    style={{ backgroundColor: th.accent }}
                  />
                  <span className="text-[11px] font-semibold text-white truncate">{th.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {current.visualType === 'app' && (
          <div className="relative w-full max-w-sm rounded-2xl border border-amber-400/50 bg-slate-950 p-4 shadow-xl space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs text-amber-300 font-semibold">
              <span className="inline-flex items-center gap-1.5 truncate">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{productName}</span>
              </span>
              <span className="font-mono text-[10px] text-emerald-300">LMS-XXXX-XXXX</span>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-200 border border-emerald-500/35">
                <Lock className="w-3 h-3" />
                {t('Soft-Lock: Data 100% Safe', 'सॉफ्ट-लॉक: डेटा 100% सुरक्षित')}
              </span>
              <span className="text-[11px] px-2.5 py-1 rounded bg-rose-500/15 text-rose-200 border border-rose-500/35">
                {t('Red Alert ≤3d', 'रेड अलर्ट ≤3 दिन')}
              </span>
            </div>
          </div>
        )}
        {current.visualType === 'trial' && (
          <div className="relative grid grid-cols-3 gap-2.5 w-full max-w-lg text-center">
            <div className="rounded-xl bg-amber-400 text-slate-950 p-3 font-bold shadow-lg">
              <div className="text-[10px] uppercase opacity-75">{t('Monthly', 'मासिक')}</div>
              <div className="text-lg sm:text-xl font-mono">₹{monthlyPrice}</div>
              <div className="text-[10px] font-semibold">30 Days</div>
            </div>
            <div className="rounded-xl bg-emerald-500 text-slate-950 p-3 font-bold shadow-lg">
              <div className="text-[10px] uppercase opacity-80">{t('6-Monthly', '6-महीने')}</div>
              <div className="text-lg sm:text-xl font-mono">₹{sixMonthPrice}</div>
              <div className="text-[10px] font-semibold">180 Days</div>
            </div>
            <div className="rounded-xl bg-slate-900 border border-gold-400/50 text-gold-200 p-3 font-bold shadow-lg">
              <div className="text-[10px] uppercase inline-flex items-center gap-1 justify-center">
                <BookOpen className="w-3 h-3" />
                {t('Book PDF', 'बुक PDF')}
              </div>
              <div className="text-lg sm:text-xl font-mono">₹{bookPrice}</div>
              <div className="text-[10px] font-normal text-slate-300">Device-Locked</div>
            </div>
          </div>
        )}
        {current.visualType === 'cta' && (
          <div className="relative text-center space-y-2">
            <div className="text-2xl font-extrabold text-amber-300 tracking-wide">
              DM &apos;TRIAL&apos;
            </div>
            <div className="text-xs text-slate-200">
              {t('Free Complete App Guide PDF · 10-Day Demo APK', 'फ्री संपूर्ण ऐप गाइड PDF · 10-दिन डेमो APK')}
            </div>
            <div className="text-[11px] text-sky-300">
              {t('Play Store Clean AAB Build (Firebase AI) Available', 'Play Store Clean AAB बिल्ड (Firebase AI) उपलब्ध')}
            </div>
          </div>
        )}
      </div>

      {/* 1-Line Summary + Human Approval Gate */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs text-slate-300">
        <span className="min-w-0 flex-1 truncate">
          <strong className="text-amber-300 font-mono">{current.range}:</strong>{' '}
          {lang === 'hindi' ? current.shortNoteHi : current.shortNote} —{' '}
          {lang === 'hindi' ? current.voHi : current.vo}
        </span>
        {(onApprove || onReject) && (
          <div className="flex items-center gap-2 shrink-0">
            {onReject && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onReject(buildFullScript())}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{t('Reject', 'अस्वीकृत')}</span>
              </button>
            )}
            {onApprove && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onApprove(buildFullScript())}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-semibold hover:bg-amber-300 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t('Approve', 'स्वीकृत करें')}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Expanded Full Script Panel */}
      {showDetails && (
        <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3.5 text-xs text-slate-300 space-y-1.5">
          <div>
            <strong className="text-slate-100">{t('On-Screen:', 'स्क्रीन टेक्स्ट:')}</strong>{' '}
            {lang === 'hindi' ? current.onScreenHi : current.onScreen}
          </div>
          <div>
            <strong className="text-slate-100">{t('Voiceover:', 'वॉयसओवर:')}</strong>{' '}
            {lang === 'hindi' ? current.voHi : current.vo}
          </div>
          <div className="text-emerald-300/90 pt-1">
            {t(
              'Sabhi features aur prices verified Knowledge Base se auto-loaded hain (₹499 Monthly / ₹2,499 6-Monthly / ₹299 Book / 6 Themes).',
              'सभी फीचर्स और कीमतें सत्यापित Knowledge Base से ऑटो-लोड हैं (₹499 मासिक / ₹2,499 6-माही / ₹299 बुक / 6 थीम्स)।'
            )}
          </div>
        </div>
      )}
    </div>
  );
}
