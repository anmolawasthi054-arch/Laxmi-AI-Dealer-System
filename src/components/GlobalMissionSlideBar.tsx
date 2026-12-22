import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Globe2,
  Store,
  Users,
  Film,
} from 'lucide-react';
import { MISSION_SLIDES } from '../lib/showcaseData';
import { useLanguage } from '../lib/i18n';
import { useCinema } from './CinemaBackdrop3D';

interface GlobalMissionSlideBarProps {
  compact?: boolean;
  className?: string;
}

export function GlobalMissionSlideBar({ compact = false, className = '' }: GlobalMissionSlideBarProps) {
  const { lang, t } = useLanguage();
  const { playing, togglePlaying } = useCinema();
  const [idx, setIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % MISSION_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [playing]);

  const active = MISSION_SLIDES[idx] ?? MISSION_SLIDES[0];

  const prev = () => setIdx((i) => (i - 1 + MISSION_SLIDES.length) % MISSION_SLIDES.length);
  const next = () => setIdx((i) => (i + 1) % MISSION_SLIDES.length);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      if (delta < 0) next();
      else prev();
    }
  };

  const pillarStyle =
    active.pillar === 'vision'
      ? {
          border: 'border-sky-400/40',
          badge: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
          bar: 'bg-sky-400',
          Icon: Globe2,
        }
      : active.pillar === 'owner'
        ? {
            border: 'border-amber-400/45',
            badge: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
            bar: 'bg-amber-400',
            Icon: Store,
          }
        : {
            border: 'border-emerald-400/45',
            badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
            bar: 'bg-emerald-400',
            Icon: Users,
          };

  const PillarIcon = pillarStyle.Icon;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`perspective-stage relative overflow-hidden touch-pan-y bg-[#060f22]/85 backdrop-blur-md border-b ${pillarStyle.border} print:hidden ${className}`}
    >
      {/* Sweeping 3D Cinema Light Flare */}
      {playing && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-4 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-amber-300/15 to-transparent animate-light-sweep"
        />
      )}

      <div
        className={`relative z-10 max-w-7xl mx-auto px-3 sm:px-6 ${
          compact ? 'py-2.5' : 'py-3 sm:py-3.5'
        } flex flex-col md:flex-row md:items-center md:justify-between gap-2.5`}
      >
        {/* 3D Animated Slide Story — Exact Same Content on Android Phone & Desktop Window */}
        <div key={active.id} className="animate-card-3d-enter min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider rounded-full px-2.5 py-0.5 border ${pillarStyle.badge}`}
            >
              <PillarIcon className="w-3 h-3 shrink-0" />
              <span>{lang === 'hindi' ? active.badgeHi : active.badge}</span>
            </span>
            <span className="font-mono text-[10px] sm:text-[11px] font-semibold text-gold-300 bg-black/35 border border-white/10 rounded px-2 py-0.5">
              {lang === 'hindi' ? active.highlightHi : active.highlight}
            </span>
            <span className="text-[10px] font-mono text-slate-400 tabular-nums">
              {String(idx + 1).padStart(2, '0')} / {String(MISSION_SLIDES.length).padStart(2, '0')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span
              className={`font-display font-semibold text-white leading-snug ${
                compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
              }`}
            >
              {lang === 'hindi' ? active.titleHi : active.title}
            </span>
            <span className="text-[11px] sm:text-xs text-slate-300 leading-snug">
              {lang === 'hindi' ? active.descHi : active.desc}
            </span>
          </div>
        </div>

        {/* Slide Controls + Global 3D Video Play/Pause */}
        <div className="flex items-center justify-between md:justify-end gap-2.5 shrink-0">
          <div className="flex items-center gap-1 w-24 sm:w-28">
            {MISSION_SLIDES.map((s, i) => {
              const isActive = i === idx;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Mission slide ${i + 1}`}
                  onClick={() => setIdx(i)}
                  className="h-1 flex-1 rounded-full bg-white/20 overflow-hidden cursor-pointer"
                >
                  <div
                    key={`${s.id}-${isActive && playing ? 'run' : 'idle'}-${idx}`}
                    className={`h-full ${pillarStyle.bar} ${
                      isActive ? (playing ? 'w-full animate-scene-progress' : 'w-full') : 'w-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={prev}
              aria-label={t('Pichhla slide', 'पिछला स्लाइड')}
              className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/15 text-slate-100 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label={t('Agla slide', 'अगला स्लाइड')}
              className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/15 text-slate-100 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={togglePlaying}
              aria-label={playing ? t('3D Video Rokein', '3D वीडियो रोकें') : t('3D Video Chalayein', '3D वीडियो चलाएं')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-gold-500/20 hover:bg-gold-500/30 border border-gold-400/40 text-[10px] sm:text-[11px] font-semibold text-gold-200 cursor-pointer whitespace-nowrap"
            >
              <Film className="w-3 h-3" />
              {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{playing ? t('3D Live', '3D चालू') : t('Paused', 'रुका है')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
