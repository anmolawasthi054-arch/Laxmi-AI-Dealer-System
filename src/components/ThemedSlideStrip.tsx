import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import type { FeatureSlideItem } from '../lib/showcaseData';
import { useLanguage } from '../lib/i18n';

interface ThemedSlideStripProps {
  slides: FeatureSlideItem[];
  accent: 'gold' | 'amber' | 'emerald';
  kicker: string;
  kickerHi: string;
  sectionTitle: string;
  sectionTitleHi: string;
  ctaLabel?: string;
  onCta?: () => void;
  id?: string;
}

export function ThemedSlideStrip({
  slides,
  accent,
  kicker,
  kickerHi,
  sectionTitle,
  sectionTitleHi,
  ctaLabel,
  onCta,
  id,
}: ThemedSlideStripProps) {
  const { lang, t } = useLanguage();
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!playing || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % slides.length);
    }, 6200);
    return () => window.clearInterval(timer);
  }, [playing, slides.length]);

  const safeIdx = idx % slides.length;
  const active = slides[safeIdx] ?? slides[0];

  const prev = () => setIdx((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIdx((i) => (i + 1) % slides.length);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 45) {
      if (delta < 0) next();
      else prev();
    }
  };

  const accentStyles =
    accent === 'emerald'
      ? {
          kicker: 'text-emerald-300',
          border: 'border-emerald-500/40',
          badge: 'bg-emerald-500/25 text-emerald-100 border-emerald-400/55',
          bar: 'bg-emerald-400',
          ring: 'border-emerald-400 ring-2 ring-emerald-400/40',
          isCustomer: true,
        }
      : {
          kicker: 'text-gold-400',
          border: 'border-gold-500/40',
          badge: 'bg-amber-500/25 text-amber-100 border-amber-400/55',
          bar: 'bg-amber-400',
          ring: 'border-gold-400 ring-2 ring-gold-400/40',
          isCustomer: false,
        };

  return (
    <div id={id} className="space-y-5">
      {/* Clean Section Heading Above Its Own Dedicated Slide */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div className="max-w-2xl">
          <div className={`text-xs font-semibold tracking-wider uppercase ${accentStyles.kicker}`}>
            {lang === 'hindi' ? kickerHi : kicker}
          </div>
          <h3 className="mt-1.5 font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-white tracking-tight leading-tight">
            {lang === 'hindi' ? sectionTitleHi : sectionTitle}
          </h3>
        </div>
        <span className="font-mono text-xs text-slate-300 bg-black/45 border border-white/15 rounded-lg px-2.5 py-1 self-start sm:self-auto tabular-nums">
          {String(safeIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
        </span>
      </div>

      {/* Standalone Bright 3D Movie-Style Visual Slide */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`perspective-stage relative overflow-hidden touch-pan-y rounded-2xl border ${accentStyles.border} bg-[#050c1a] min-h-[340px] sm:min-h-[420px] lg:min-h-[460px] shadow-2xl flex flex-col justify-between`}
      >
        {slides.map((slide, i) => {
          const isActive = i === safeIdx;
          return (
            <img
              key={slide.id}
              src={slide.image}
              alt={slide.imageAlt}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-900 select-none ${
                isActive ? 'opacity-100' : 'opacity-0'
              } ${isActive && playing ? slide.kbClass : ''}`}
            />
          );
        })}

        {/* Light cinematic scrim so photos stay vivid and readable */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#040914]/82 via-[#071124]/40 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#040914]/92 via-transparent to-[#040914]/35"
        />

        {/* Top Badges */}
        <div className="relative z-10 p-5 sm:p-7 flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase rounded-full px-3 py-1 backdrop-blur-sm border ${accentStyles.badge}`}
          >
            {lang === 'hindi' ? active.badgeHi : active.badge}
          </span>
          <span className="font-mono text-xs font-semibold text-amber-200 bg-black/55 border border-white/15 rounded-full px-3 py-1 backdrop-blur-sm">
            {lang === 'hindi' ? active.metricHi : active.metric}
          </span>
        </div>

        {/* Bottom Headline + 3 Short Glass Pills + Controls */}
        <div className="relative z-10 p-5 sm:p-8 space-y-4">
          <div key={active.id} className="animate-card-3d-enter space-y-3 max-w-3xl">
            <h4 className="font-display text-2xl sm:text-4xl font-semibold text-white tracking-tight leading-[1.1] drop-shadow-[0_2px_14px_rgba(0,0,0,0.75)]">
              {lang === 'hindi' ? active.titleHi : active.title}
            </h4>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/45 bg-[#0b1325]/76 backdrop-blur-md px-3 py-1 text-xs font-medium text-rose-200">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {lang === 'hindi' ? active.problemHi : active.problem}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/50 bg-[#0b1325]/76 backdrop-blur-md px-3 py-1 text-xs font-medium text-gold-200">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                {lang === 'hindi' ? active.solutionHi : active.solution}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-[#071f1d]/80 backdrop-blur-md px-3 py-1 text-xs font-semibold text-emerald-200">
                {accentStyles.isCustomer ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                )}
                {lang === 'hindi' ? active.growthHi : active.growth}
              </span>
            </div>

            {ctaLabel && onCta && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onCta}
                  className="px-4 py-2 rounded-lg bg-[#f0932b] hover:bg-[#f6a648] text-slate-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-lg"
                >
                  {ctaLabel}
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {/* Progress + Mini Thumbnails */}
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {slides.map((s, i) => {
                const isActive = i === safeIdx;
                return (
                  <button
                    key={`${id ?? accent}-thumb-${s.id}`}
                    type="button"
                    onClick={() => setIdx(i)}
                    className={`relative shrink-0 w-16 sm:w-20 h-10 sm:h-11 rounded-md overflow-hidden border transition-all cursor-pointer ${
                      isActive ? accentStyles.ring : 'border-white/20 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={s.image}
                      alt={s.imageAlt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </button>
                );
              })}
            </div>

            {/* Arrows & Play/Pause */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={prev}
                aria-label={t('Pichhla slide', 'पिछला स्लाइड')}
                className="p-2 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? t('Pause', 'रोकें') : t('Play', 'चलाएं')}
                className="p-2 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white cursor-pointer"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={next}
                aria-label={t('Agla slide', 'अगला स्लाइड')}
                className="p-2 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
