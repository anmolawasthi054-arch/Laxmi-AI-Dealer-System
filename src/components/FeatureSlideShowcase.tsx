import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  ArrowRight,
  Store,
  Users,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import { APP_FEATURE_SLIDES, type SlideAudience } from '../lib/showcaseData';
import { useLanguage } from '../lib/i18n';
import { shouldMountSlide, useSwipeSlide } from '../lib/useSwipeSlide';

interface FeatureSlideShowcaseProps {
  compact?: boolean;
  ctaLabel?: string;
  onCta?: () => void;
  className?: string;
}

type FilterMode = 'all' | SlideAudience;

export function FeatureSlideShowcase({
  compact = false,
  ctaLabel,
  onCta,
  className = '',
}: FeatureSlideShowcaseProps) {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState<FilterMode>('all');
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  const visibleSlides = useMemo(() => {
    if (filter === 'all') return APP_FEATURE_SLIDES;
    return APP_FEATURE_SLIDES.filter((s) => s.audience === filter);
  }, [filter]);

  // Reset slide index when filter changes
  useEffect(() => {
    setIdx(0);
  }, [filter]);

  const safeIdx = idx % visibleSlides.length;
  const active = visibleSlides[safeIdx] ?? APP_FEATURE_SLIDES[0];
  const isOwner = active.audience === 'owner';

  const { swipeHandlers } = useSwipeSlide({
    length: visibleSlides.length,
    activeIdx: safeIdx,
    playing,
    intervalMs: 6500,
    onChange: setIdx,
  });

  const prev = () => setIdx((i) => (i - 1 + visibleSlides.length) % visibleSlides.length);
  const next = () => setIdx((i) => (i + 1) % visibleSlides.length);

  const ownerCount = useMemo(
    () => APP_FEATURE_SLIDES.filter((s) => s.audience === 'owner').length,
    []
  );
  const customerCount = useMemo(
    () => APP_FEATURE_SLIDES.filter((s) => s.audience === 'customer').length,
    []
  );

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Audience Filter Bar — wraps cleanly on Android phones and desktop */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-navy-950 border border-slate-800/90 p-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'all'
                ? 'bg-gold-500 text-navy-950'
                : 'text-slate-300 hover:bg-navy-800/70'
            }`}
          >
            {t(`Sabhi Slides (${APP_FEATURE_SLIDES.length})`, `सभी स्लाइड्स (${APP_FEATURE_SLIDES.length})`)}
          </button>
          <button
            type="button"
            onClick={() => setFilter('owner')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'owner'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:bg-navy-800/70'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span>{t(`Dukandar Growth (${ownerCount})`, `दुकानदार ग्रोथ (${ownerCount})`)}</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter('customer')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'customer'
                ? 'bg-emerald-400 text-slate-950'
                : 'text-slate-300 hover:bg-navy-800/70'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{t(`Customer Fayda (${customerCount})`, `ग्राहक फायदा (${customerCount})`)}</span>
          </button>
        </div>
        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
          {String(safeIdx + 1).padStart(2, '0')} / {String(visibleSlides.length).padStart(2, '0')}
        </span>
      </div>

      {/* Animated Problem → Solution → Growth/Benefit Slide Stage (3D Perspective + Swipeable on Android) */}
      <div
        {...swipeHandlers}
        className={`perspective-stage relative overflow-hidden touch-pan-y select-none rounded-2xl border flex flex-col justify-between ${
          isOwner ? 'border-gold-500/35' : 'border-emerald-500/35'
        } bg-[#050c1a]/92 sm:bg-[#050c1a]/88 sm:backdrop-blur-md ${compact ? 'min-h-[280px]' : 'min-h-[320px] sm:min-h-[370px]'}`}
      >
        {/* Crossfading AI-Generated Feature Photos with Android-safe Ken Burns motion */}
        {visibleSlides.map((slide, i) => {
          if (!shouldMountSlide(i, safeIdx, visibleSlides.length)) return null;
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
                isActive ? 'opacity-95' : 'opacity-0'
              } ${isActive && playing ? slide.kbClass : ''}`}
            />
          );
        })}

        {/* Light cinematic scrim so photos stay bright and vivid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#040914]/82 via-[#061022]/42 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040914]/90 via-transparent to-[#040914]/35"
        />

        {/* Slide Content Overlay */}
        <div
          className={`relative z-10 flex-1 flex flex-col justify-between gap-3 ${
            compact ? 'p-4 sm:p-5' : 'p-4 sm:p-6 lg:p-8'
          }`}
        >
          {/* Top Row: Audience pill + Feature Badge + Metric */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase rounded-full px-3 py-0.5 backdrop-blur-sm border ${
                  isOwner
                    ? 'bg-amber-500/25 text-amber-100 border-amber-400/60'
                    : 'bg-emerald-500/25 text-emerald-100 border-emerald-400/60'
                }`}
              >
                {isOwner ? <Store className="w-3 h-3" /> : <Users className="w-3 h-3" />}
                {isOwner ? t('Dukandar', 'दुकानदार') : t('Customer', 'ग्राहक')}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gold-200 bg-black/45 border border-gold-500/35 rounded-full px-3 py-0.5 backdrop-blur-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-pulse" />
                {lang === 'hindi' ? active.badgeHi : active.badge}
              </span>
            </div>
            <span className="font-mono text-xs sm:text-sm font-semibold text-amber-200 bg-black/50 border border-white/15 rounded-full px-2.5 py-0.5 backdrop-blur-sm shrink-0">
              {lang === 'hindi' ? active.metricHi : active.metric}
            </span>
          </div>

          {/* Minimal 3D Headline & 3 Tiny Visual Chips */}
          <div key={active.id} className="animate-card-3d-enter max-w-3xl space-y-2.5 pt-4 sm:pt-6">
            <h3
              className={`font-display font-semibold tracking-tight text-white leading-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)] ${
                compact ? 'text-xl sm:text-3xl' : 'text-2xl sm:text-4xl'
              }`}
            >
              {lang === 'hindi' ? active.titleHi : active.title}
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/45 bg-[#0b1325]/74 backdrop-blur-md px-3 py-1 text-xs font-medium text-rose-200">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {lang === 'hindi' ? active.problemHi : active.problem}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/50 bg-[#0b1325]/74 backdrop-blur-md px-3 py-1 text-xs font-medium text-gold-200">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                {lang === 'hindi' ? active.solutionHi : active.solution}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-[#081b1b]/78 backdrop-blur-md px-3 py-1 text-xs font-semibold text-emerald-200">
                {isOwner ? (
                  <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                )}
                {lang === 'hindi' ? active.growthHi : active.growth}
              </span>
            </div>

            {ctaLabel && onCta && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onCta}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#f0932b] hover:bg-[#f6a648] text-slate-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-md"
                >
                  <span>{ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Bottom Progress Dots + Arrows + Play/Pause */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-1.5 flex-1 max-w-xs">
              {visibleSlides.map((s, i) => {
                const isActive = i === safeIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setIdx(i)}
                    className="h-1.5 flex-1 rounded-full bg-white/25 overflow-hidden cursor-pointer"
                  >
                    <div
                      key={`${s.id}-${isActive && playing ? 'run' : 'idle'}-${safeIdx}-${filter}`}
                      className={`h-full ${
                        s.audience === 'owner' ? 'bg-[#f0932b]' : 'bg-emerald-400'
                      } ${isActive ? (playing ? 'w-full animate-scene-progress' : 'w-full') : 'w-0'}`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={prev}
                aria-label={t('Pichhla slide', 'पिछला स्लाइड')}
                className="w-9 h-9 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 active:scale-95 border border-white/20 text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? t('Pause', 'रोकें') : t('Play', 'चलाएं')}
                className="w-9 h-9 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 active:scale-95 border border-white/20 text-white transition-colors cursor-pointer"
              >
                {playing ? <Pause className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> : <Play className="w-4 h-4 sm:w-3.5 sm:h-3.5" />}
              </button>
              <button
                type="button"
                onClick={next}
                aria-label={t('Agla slide', 'अगला स्लाइड')}
                className="w-9 h-9 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 active:scale-95 border border-white/20 text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
