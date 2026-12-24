import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AI_NEXUS_DARK_BG, APP_FEATURE_SLIDES } from '../lib/showcaseData';
import { shouldMountSlide } from '../lib/useSwipeSlide';

const MOVIE_SCENES = [
  ...APP_FEATURE_SLIDES.map((s, idx) => ({
    id: `movie_${s.id}`,
    src: s.image,
    anim: idx % 2 === 0 ? 'animate-movie-3d-a' : 'animate-movie-3d-b',
  })),
  {
    id: 'movie_nexus',
    src: AI_NEXUS_DARK_BG,
    anim: 'animate-movie-3d-a',
  },
];

interface CinemaContextValue {
  playing: boolean;
  togglePlaying: () => void;
  setPlaying: (v: boolean) => void;
  sceneIdx: number;
  heroVideoUrl: string;
}

const CinemaContext = createContext<CinemaContextValue>({
  playing: true,
  togglePlaying: () => {},
  setPlaying: () => {},
  sceneIdx: 0,
  heroVideoUrl: '',
});

export function useCinema(): CinemaContextValue {
  return useContext(CinemaContext);
}

export function CinemaProvider({ children }: { children: React.ReactNode }) {
  const [playing, setPlaying] = useState(true);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [heroVideoUrl, setHeroVideoUrl] = useState('');

  useEffect(() => {
    fetch('/api/public/store-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg && typeof cfg === 'object' && typeof cfg.heroVideoUrl === 'string') {
          setHeroVideoUrl(cfg.heroVideoUrl.trim());
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!playing || heroVideoUrl) return;
    let timer: number | undefined;

    const schedule = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!document.hidden) {
          setSceneIdx((prev) => (prev + 1) % MOVIE_SCENES.length);
        } else {
          schedule();
        }
      }, 7500);
    };

    const handleVisibility = () => {
      if (!document.hidden) schedule();
    };

    schedule();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [playing, heroVideoUrl, sceneIdx]);

  const togglePlaying = () => setPlaying((p) => !p);

  return (
    <CinemaContext.Provider value={{ playing, togglePlaying, setPlaying, sceneIdx, heroVideoUrl }}>
      <CinemaBackdrop3D />
      <div className="relative z-10 min-h-screen">{children}</div>
    </CinemaContext.Provider>
  );
}

function CinemaBackdrop3D() {
  const { playing, sceneIdx, heroVideoUrl } = useCinema();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!videoRef.current) return;
    if (playing) {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  }, [playing, heroVideoUrl]);

  // Lightweight 3D Z-depth golden particle field (smooth on both Android phones & Desktop)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let isVisible = !document.hidden;
    let cssW = window.innerWidth;
    let cssH = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, cssW < 768 ? 1 : 1.5);

    const resizeCanvas = () => {
      cssW = window.innerWidth;
      cssH = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, cssW < 768 ? 1 : 1.5);
      canvas.width = Math.max(1, Math.floor(cssW * dpr));
      canvas.height = Math.max(1, Math.floor(cssH * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();

    const isMobile = cssW < 768;
    const count = isMobile ? 22 : 52;

    interface Star3D {
      x: number;
      y: number;
      z: number;
      speed: number;
      size: number;
      hue: string;
    }

    const createStar = (randomZ = true): Star3D => ({
      x: (Math.random() - 0.5) * cssW * 1.4,
      y: (Math.random() - 0.5) * cssH * 1.4,
      z: randomZ ? Math.random() * 900 + 80 : 980,
      speed: 0.65 + Math.random() * 1.25,
      size: 0.9 + Math.random() * 1.8,
      hue: Math.random() > 0.28 ? '240, 185, 75' : '52, 211, 153',
    });

    const stars: Star3D[] = Array.from({ length: count }, () => createStar(true));

    const drawFrame = () => {
      ctx.clearRect(0, 0, cssW, cssH);
      const cx = cssW / 2;
      const cy = cssH / 2;
      const focal = 420;

      for (const s of stars) {
        if (playing && isVisible) {
          s.z -= s.speed;
          if (s.z <= 24) {
            s.x = (Math.random() - 0.5) * cssW * 1.4;
            s.y = (Math.random() - 0.5) * cssH * 1.4;
            s.z = 960;
          }
        }
        const scale = focal / s.z;
        const sx = cx + s.x * scale;
        const sy = cy + s.y * scale;
        if (sx < -20 || sx > cssW + 20 || sy < -20 || sy > cssH + 20) continue;

        const alpha = Math.min(0.65, Math.max(0.06, (1 - s.z / 1000) * 0.7));
        const radius = Math.min(4.0, s.size * scale * 1.25);

        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.hue}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      if (playing && isVisible) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleVisibility = () => {
      isVisible = !document.hidden;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (isVisible && playing) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    window.addEventListener('resize', resizeCanvas);
    document.addEventListener('visibilitychange', handleVisibility);
    drawFrame();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [playing]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#040814] print:hidden"
    >
      {/* Persistent Movie-Camera Crossfading Scenes OR Admin-Configured MP4 Video */}
      {heroVideoUrl ? (
        <video
          ref={videoRef}
          src={heroVideoUrl}
          poster={MOVIE_SCENES[0].src}
          autoPlay
          muted
          loop
          playsInline
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-35"
        />
      ) : (
        MOVIE_SCENES.map((scene, idx) => {
          if (!shouldMountSlide(idx, sceneIdx, MOVIE_SCENES.length)) return null;
          const isActive = idx === sceneIdx;
          return (
            <img
              key={scene.id}
              src={scene.src}
              alt=""
              draggable={false}
              decoding="async"
              loading={isActive ? 'eager' : 'lazy'}
              referrerPolicy="no-referrer"
              className={`pointer-events-none absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 select-none ${
                isActive ? 'opacity-45 sm:opacity-50' : 'opacity-0'
              } ${isActive && playing ? scene.anim : ''}`}
            />
          );
        })
      )}

      {/* 3D Depth Golden & Emerald Bokeh Particle Field */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 w-full h-full opacity-90" />

      {/* Subtle Diagonal Golden Cinema Light Flare */}
      {playing && (
        <div className="pointer-events-none absolute -inset-y-1/4 -left-1/3 w-1/2 bg-gradient-to-r from-transparent via-amber-400/18 to-transparent animate-light-sweep" />
      )}

      {/* Balanced Dark-Navy Theater Scrim — keeps motion visible while preserving readability */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(14,28,54,0.28)_0%,rgba(4,9,20,0.68)_65%,rgba(3,7,18,0.82)_100%)]" />
    </div>
  );
}
