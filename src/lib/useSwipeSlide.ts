import { useEffect, useRef } from 'react';

interface UseSwipeSlideOptions {
  length: number;
  activeIdx: number;
  playing: boolean;
  intervalMs: number;
  disabled?: boolean;
  onChange: (nextIdx: number) => void;
}

/**
 * Android-friendly touch swipe + auto-play controller:
 * - Tracks both X and Y so vertical page scrolling never triggers/breaks horizontal swipes.
 * - Cleans up on touchCancel (Android edge-back or scroll handoff).
 * - Resets the auto-play timer after every manual swipe/tap/arrow click.
 * - Resumes smoothly after Android tab switches / screen unlocks (visibilitychange).
 */
export function useSwipeSlide({
  length,
  activeIdx,
  playing,
  intervalMs,
  disabled = false,
  onChange,
}: UseSwipeSlideOptions) {
  const startX = useRef<number | null>(null);
  const startY = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!playing || disabled || length <= 1) return;

    let timer: number | undefined;

    const schedule = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!document.hidden) {
          onChangeRef.current((activeIdx + 1) % length);
        } else {
          schedule();
        }
      }, intervalMs);
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        schedule();
      }
    };

    schedule();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [playing, disabled, length, activeIdx, intervalMs]);

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    startX.current = touch.clientX;
    startY.current = touch.clientY;
  };

  const handleTouchCancel = () => {
    startX.current = null;
    startY.current = null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (startX.current === null || startY.current === null) return;
    const touch = e.changedTouches[0];
    const sx = startX.current;
    const sy = startY.current;
    startX.current = null;
    startY.current = null;

    if (!touch || disabled || length <= 1) return;
    const dx = touch.clientX - sx;
    const dy = touch.clientY - sy;

    if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      if (dx < 0) {
        onChangeRef.current((activeIdx + 1) % length);
      } else {
        onChangeRef.current((activeIdx - 1 + length) % length);
      }
    }
  };

  return {
    swipeHandlers: {
      onTouchStart: handleTouchStart,
      onTouchEnd: handleTouchEnd,
      onTouchCancel: handleTouchCancel,
    },
  };
}

/**
 * Only mount active, previous, and next slide images so Android phones
 * don't decode 10-11 full-resolution bitmaps simultaneously in GPU RAM.
 */
export function shouldMountSlide(index: number, activeIdx: number, length: number): boolean {
  if (length <= 3) return true;
  const prev = (activeIdx - 1 + length) % length;
  const next = (activeIdx + 1) % length;
  return index === activeIdx || index === prev || index === next;
}
