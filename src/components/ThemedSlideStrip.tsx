import React, { useState } from 'react';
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
import { shouldMountSlide, useSwipeSlide } from '../lib/useSwipeSlide';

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

  const safeIdx = idx % slides.length;
  const active = slides[safeIdx] ?? slides[0];

  const { swipeHandlers } = useSwipeSlide({
    length: slides.length,
    activeIdx: safeIdx,
    playing,
    intervalMs: 6200,
    onChange: setIdx,
  });

  const prev = () => setIdx((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIdx((i) => (i + 1) % slides.length);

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

      {/* Standalone Bright Movie-Style Visual Slide — Android & Desktop identical */}
      <div
        {...swipeHandlers}
        className={`perspective-stage relative overflow-hidden touch-pan-y select-none rounded-2xl border ${accentStyles.border} bg-[#050c1a] min-h-[300px] sm:min-h-[350px] lg:min-h-[400px] shadow-2xl flex flex-col justify-between`}
      >
        {slides.map((slide, i) => {
          if (!shouldMountSlide(i, safeIdx, slides.length)) return null;
          const isActive = i === safeIdx;
          return (
            <img
              key={slide.id}
              src={slide.image}
              alt={slide.imageAlt}
              draggable={false}
              decoding="async"
              loading={isActive ? 'eager' : 'lazy'}
              referrerPolicy="no-referrer"
              className={`pointer-events-none absolute inset-0 w-full h-full object-cover object-[center_22%] transition-opacity duration-700 select-none ${
                isActive ? 'opacity-100' : 'opacity-0'
              } ${isActive && playing ? slide.kbClass : ''}`}
            />
          );
        })}

        {/* Light cinematic scrim so photos stay vivid and readable */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#040914]/82 via-[#071124]/40 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040914]/92 via-transparent to-[#040914]/35"
        />

        {/* Top Badges */}
        <div className="relative z-10 p-4 sm:p-6 flex flex-wrap items-center justify-between gap-2">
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
        <div className="relative z-10 p-4 sm:p-6 space-y-3">
          <div key={active.id} className="animate-card-3d-enter space-y-2.5 max-w-3xl">
            <h4 className="font-display text-xl sm:text-3xl lg:text-4xl font-semibold text-white tracking-tight leading-[1.1] drop-shadow-[0_2px_14px_rgba(0,0,0,0.75)]">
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

          {/* Active slide progress bar + swipe cue on Android */}
          <div className="flex items-center gap-1.5">
            {slides.map((s, i) => {
              const isActive = i === safeIdx;
              return (
                <button
                  key={`${id ?? accent}-bar-${s.id}`}
                  type="button"
                  aria-label={`Slide ${i + 1}`}
                  onClick={() => setIdx(i)}
                  className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden cursor-pointer"
                >
                  <div
                    key={`${s.id}-${isActive && playing ? 'run' : 'idle'}-${safeIdx}`}
                    className={`h-full ${accentStyles.bar} ${
                      isActive ? (playing ? 'w-full animate-scene-progress' : 'w-full') : 'w-0'
                    }`}
                  />
                </button>
              );
            })}
            <span className="sm:hidden text-[10px] font-medium text-slate-300 whitespace-nowrap pl-1">
              {t('Swipe ↔', 'स्वाइप ↔')}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {/* Mini Thumbnails */}
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 max-w-[62%] sm:max-w-none">
              {slides.map((s, i) => {
                const isActive = i === safeIdx;
                return (
                  <button
                    key={`${id ?? accent}-thumb-${s.id}`}
                    type="button"
                    onClick={() => setIdx(i)}
                    className={`relative shrink-0 w-14 sm:w-20 h-9 sm:h-11 rounded-md overflow-hidden border transition-all cursor-pointer ${
                      isActive ? accentStyles.ring : 'border-white/20 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={s.image}
                      alt={s.imageAlt}
                      draggable={false}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </button>
                );
              })}
            </div>

            {/* Arrows & Play/Pause (40px touch-friendly targets for Android) */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={prev}
                aria-label={t('Pichhla slide', 'पिछला स्लाइड')}
                className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 active:scale-95 border border-white/25 text-white cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? t('Pause', 'रोकें') : t('Play', 'चलाएं')}
                className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 active:scale-95 border border-white/25 text-white cursor-pointer"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={next}
                aria-label={t('Agla slide', 'अगला स्लाइड')}
                className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 active:scale-95 border border-white/25 text-white cursor-pointer"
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
