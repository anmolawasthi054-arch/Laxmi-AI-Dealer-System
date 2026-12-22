import React from 'react';
import { ShieldCheck, ArrowRight, ArrowLeft, LogOut } from 'lucide-react';
import { LanguageSwitcher, useLanguage } from '../lib/i18n';
import { LaxmiEmblem, SafetyStatusStrip } from './ui/LaxmiEmblem';
import { TricolorRibbon, FontSizeControls, TrustStandardsStrip } from './ui/OfficialTrustBar';
import { GlobalMissionSlideBar } from './GlobalMissionSlideBar';

interface LoginScreenProps {
  loading: boolean;
  error: string | null;
  unauthorizedEmail?: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onBackToPublic?: () => void;
}

export function LoginScreen({
  loading,
  error,
  unauthorizedEmail,
  onSignIn,
  onSignOut,
  onBackToPublic,
}: LoginScreenProps) {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col bg-[#040914] text-slate-100">
      {/* Subtle Saffron-White-Green Top Hairline Accent */}
      <TricolorRibbon />

      {/* Top Brand Header — SARATHI AI logo & name ALWAYS first at the very top */}
      <header className="relative z-40 border-b border-gold-500/20 bg-[#060b16]/94 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <LaxmiEmblem size={40} />
            <div className="leading-tight min-w-0">
              <div className="font-display text-base sm:text-lg font-bold tracking-tight text-white truncate">
                SARATHI AI
              </div>
              <div className="text-[10px] font-semibold tracking-[0.14em] text-[#f0932b] uppercase truncate">
                {t('Universal Growth OS', 'ऑल-सेक्टर ग्रोथ सिस्टम')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <FontSizeControls />
            <LanguageSwitcher compact />
            {onBackToPublic && (
              <button
                type="button"
                onClick={onBackToPublic}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700/80 bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-100 hover:text-gold-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('Back to Booking Page', 'बुकिंग पेज पर वापस')}</span>
                <span className="sm:hidden">{t('Back', 'वापस')}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Compact Mission Slide Bar positioned neatly below the brand header */}
      <GlobalMissionSlideBar compact />

      {/* Full-Screen Enlarged Central AI Nexus Background with Login Card OVERLAID directly on top */}
      <main className="relative flex-1 flex flex-col items-center justify-center overflow-hidden px-4 sm:px-6 py-10 sm:py-14">
        {/* ENLARGED Full-Bleed AI Nexus Background Image */}
        <div aria-hidden="true" className="absolute inset-0 z-0 overflow-hidden">
          <img
            src="/src/assets/images/laxmi_ai_nexus_dark_1797943064779.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center scale-105 animate-movie-3d-a opacity-92 select-none"
          />
          {/* Rich deep-navy + radial gold aura so the hub & 7 agent nodes glow clearly behind the card */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(240,147,43,0.14)_0%,rgba(6,13,28,0.48)_55%,rgba(3,7,18,0.82)_100%)]" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#040914]/55 via-transparent to-[#040914]/78" />
        </div>

        {/* Centered Login System Card sitting DIRECTLY ON TOP of the enlarged AI Nexus photo */}
        <div className="relative z-10 w-full max-w-lg space-y-5">
          <div className="text-center space-y-2.5 drop-shadow-[0_2px_18px_rgba(0,0,0,0.85)]">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#060f22]/75 border border-gold-400/45 text-gold-300 text-[11px] font-semibold backdrop-blur-md">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{t('Authorized Admin Console · 7 Specialist AI Agents', 'अधिकृत एडमिन कंसोल · 7 विशेषज्ञ AI एजेंट्स')}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight leading-[1.15] text-white text-balance">
              {t('Dealer Console Sign In', 'डीलर कंसोल साइन इन')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-200/90 max-w-md mx-auto leading-relaxed">
              {t(
                'Leads, Reels & Ads, Sales Pitches, Demo APK, 10-Day Trials aur Manual UPI Verification — ek surakshit command center mein.',
                'लीड्स, रील्स और विज्ञापन, सेल्स पिच, डेमो APK, 10-दिन ट्रायल और मैनुअल UPI सत्यापन — एक सुरक्षित कमांड सेंटर में।'
              )}
            </p>
          </div>

          {/* Translucent Glass Sign-In Card floating over the enlarged background diagram */}
          <div className="rounded-2xl bg-[#060f22]/76 backdrop-blur-xl border border-gold-500/35 p-6 sm:p-8 shadow-[0_28px_80px_rgba(0,0,0,0.68)]">
            <div className="flex items-center justify-center pb-4 mb-5 border-b border-white/10">
              <SafetyStatusStrip compact />
            </div>

            <p className="text-xs sm:text-sm text-slate-200 text-center leading-relaxed">
              {t(
                'Apne verified Google admin account se login karein aur live CRM, AI Autopilot Pipeline aur UPI verification manage karein.',
                'अपने सत्यापित Google एडमिन खाते से लॉगिन करें और लाइव CRM, AI ऑटोपायलट पाइपलाइन व UPI सत्यापन प्रबंधित करें।'
              )}
            </p>

            {unauthorizedEmail && (
              <div className="mt-5 rounded-lg border border-rose-500/45 bg-rose-950/60 p-4 text-sm text-rose-100">
                <p className="font-medium">{t('Access Nahi Mila', 'अनुमति नहीं मिली')}</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-200">
                  {t(
                    `${unauthorizedEmail} abhi authorized admin list mein nahi hai. Super admin se contact karein ya sahi Google account se login karein.`,
                    `${unauthorizedEmail} अभी अधिकृत एडमिन सूची में नहीं है। सुपर एडमिन से संपर्क करें या सही Google खाते से लॉगिन करें।`
                  )}
                </p>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-gold-300 underline cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {t('Sign Out Karein', 'साइन आउट करें')}
                </button>
              </div>
            )}

            {error && (
              <div className="mt-5 rounded-lg border border-rose-500/45 bg-rose-950/60 p-3.5 text-xs text-rose-100">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={onSignIn}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold rounded-xl bg-gradient-to-r from-[#f0932b] to-[#e3a428] text-slate-950 hover:from-[#f6a648] hover:to-[#f0b949] disabled:opacity-60 shadow-[0_8px_28px_rgba(240,147,43,0.35)] transition-all cursor-pointer"
            >
              <span>
                {loading
                  ? t('Session Check Ho Raha Hai...', 'सत्र सत्यापित हो रहा है...')
                  : t('Google Se Continue Karein', 'Google से आगे बढ़ें')}
              </span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>

            <p className="mt-5 text-center text-[11px] text-slate-300/80 leading-relaxed">
              {t(
                'Har external message aur payment verification par Human Approval Gate active rehta hai.',
                'हर बाहरी संदेश और भुगतान सत्यापन पर एडमिन मंजूरी गेट सक्रिय रहता है।'
              )}
            </p>
          </div>

          {/* Honest security standards badges below card */}
          <TrustStandardsStrip compact />
        </div>
      </main>
    </div>
  );
}
