import { useCallback, useEffect, useState } from 'react';

export interface PlaybackControls {
  stepIndex: number;
  isPlaying: boolean;
  speedMs: number;
  setStepIndex: (idx: number) => void;
  setSpeedMs: (ms: number) => void;
  playPause: () => void;
  next: () => void;
  prev: () => void;
  first: () => void;
  last: () => void;
  pause: () => void;
}

export function usePlayback(totalSteps: number, enabled = true): PlaybackControls {
  const maxIndex = Math.max(0, totalSteps - 1);
  const [stepIndex, setStepIndexRaw] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(650);

  useEffect(() => {
    setStepIndexRaw(0);
    setIsPlaying(false);
  }, [totalSteps]);

  const setStepIndex = useCallback(
    (idx: number) => {
      setStepIndexRaw(Math.max(0, Math.min(maxIndex, idx)));
    },
    [maxIndex]
  );

  const pause = useCallback(() => setIsPlaying(false), []);

  const playPause = useCallback(() => {
    if (totalSteps <= 1) return;
    setIsPlaying((prev) => {
      if (!prev && stepIndex >= maxIndex) {
        setStepIndexRaw(0);
      }
      return !prev;
    });
  }, [maxIndex, stepIndex, totalSteps]);

  const next = useCallback(() => {
    setIsPlaying(false);
    setStepIndexRaw((prev) => Math.min(maxIndex, prev + 1));
  }, [maxIndex]);

  const prev = useCallback(() => {
    setIsPlaying(false);
    setStepIndexRaw((prev) => Math.max(0, prev - 1));
  }, []);

  const first = useCallback(() => {
    setIsPlaying(false);
    setStepIndexRaw(0);
  }, []);

  const last = useCallback(() => {
    setIsPlaying(false);
    setStepIndexRaw(maxIndex);
  }, [maxIndex]);

  useEffect(() => {
    if (!isPlaying || !enabled) return;
    const timer = window.setInterval(() => {
      setStepIndexRaw((prevIdx) => {
        if (prevIdx >= maxIndex) {
          setIsPlaying(false);
          return prevIdx;
        }
        return prevIdx + 1;
      });
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, speedMs, maxIndex, enabled]);

  useEffect(() => {
    if (!enabled) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        playPause();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, next, playPause, prev]);

  return {
    stepIndex: Math.min(stepIndex, maxIndex),
    isPlaying,
    speedMs,
    setStepIndex,
    setSpeedMs,
    playPause,
    next,
    prev,
    first,
    last,
    pause,
  };
}
