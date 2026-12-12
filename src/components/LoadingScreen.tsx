import React, { useEffect, useRef, useState } from 'react';
import { AfootballLogoMark } from './AfootballLogoMark';

interface LoadingScreenProps {
  initializeResources: (reportProgress: (pct: number, label: string) => void) => Promise<void>;
  onComplete: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  initializeResources,
  onComplete,
}) => {
  const [displayPct, setDisplayPct] = useState(0);
  const [statusLabel, setStatusLabel] = useState('INITIALIZING STADIUM ENGINE');
  const [fadingOut, setFadingOut] = useState(false);

  const targetPctRef = useRef(8);
  const realDoneRef = useRef(false);
  const finishedRef = useRef(false);
  const initRef = useRef(initializeResources);
  const onCompleteRef = useRef(onComplete);

  initRef.current = initializeResources;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    let cancelled = false;
    targetPctRef.current = 8;
    realDoneRef.current = false;
    finishedRef.current = false;

    const startMs = performance.now();
    const completionTimers: number[] = [];

    const reportProgress = (pct: number, label: string) => {
      if (cancelled) return;
      targetPctRef.current = Math.max(targetPctRef.current, Math.min(100, pct));
      setStatusLabel(label);
    };

    // Run real resource & asset initialization strictly once per mount
    Promise.resolve()
      .then(() => initRef.current(reportProgress))
      .catch(() => {
        // Even if any optional network sync fails, complete safely
      })
      .finally(() => {
        if (cancelled) return;
        realDoneRef.current = true;
        targetPctRef.current = 100;
        setStatusLabel('READY FOR KICKOFF');
      });

    // Guaranteed safety fallback so loading can never stall
    const maxTimeout = window.setTimeout(() => {
      if (cancelled) return;
      realDoneRef.current = true;
      targetPctRef.current = 100;
      setStatusLabel('READY FOR KICKOFF');
    }, 3000);

    let frameId = 0;
    let current = 0;

    const advance = () => {
      if (cancelled || finishedRef.current) return;
      const elapsed = (performance.now() - startMs) / 1000;

      // Smooth progression (~2.1s ramp once resources are ready, hard finish by ~3.2s)
      const timeCap = realDoneRef.current
        ? Math.min(100, elapsed * 50)
        : Math.min(targetPctRef.current, Math.max(12, elapsed * 40));
      const desired = Math.min(targetPctRef.current, Math.max(current, timeCap));

      current = current + (desired - current) * 0.22;
      if (realDoneRef.current && elapsed >= 2.0 && current > 97.5) {
        current = 100;
      }

      const rounded = Math.min(100, Math.round(current));
      setDisplayPct(rounded);

      if (rounded >= 100 && realDoneRef.current && !finishedRef.current) {
        finishedRef.current = true;
        const t1 = window.setTimeout(() => {
          if (cancelled) return;
          setFadingOut(true);
          const t2 = window.setTimeout(() => {
            if (!cancelled) onCompleteRef.current();
          }, 340);
          completionTimers.push(t2);
        }, 180);
        completionTimers.push(t1);
      }
    };

    const tick = () => {
      if (cancelled || finishedRef.current) return;
      advance();
      if (!finishedRef.current) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    const intervalId = window.setInterval(advance, 80);

    return () => {
      cancelled = true;
      window.clearTimeout(maxTimeout);
      window.clearInterval(intervalId);
      completionTimers.forEach((id) => window.clearTimeout(id));
      cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 flex h-[100dvh] w-[100dvw] flex-col items-center justify-center overflow-hidden bg-[#050608] px-6 text-white safe-area-shell transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Loading AFOOTBALL"
    >
      {/* Subtle monochrome stadium vignette */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.08)_0%,rgba(5,6,8,0.92)_58%,#000000_100%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        <AfootballLogoMark size={64} className="mb-2 sm:mb-3" />

        <p className="font-display text-xl sm:text-2xl font-extrabold tracking-[0.28em] text-white uppercase">
          AFOOTBALL
        </p>

        <div className="mt-5 sm:mt-10 flex w-full items-baseline justify-between">
          <span className="font-mono-tabular text-xs font-bold tracking-[0.34em] text-white/75 uppercase">
            LOADING...
          </span>
          <span className="font-mono-tabular text-3xl sm:text-5xl font-extrabold text-white">
            {displayPct}%
          </span>
        </div>

        {/* Smooth Progress Bar */}
        <div className="mt-2.5 sm:mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.85)] transition-[width] duration-75"
            style={{ width: `${displayPct}%` }}
          />
        </div>

        <p className="mt-3.5 sm:mt-5 font-display text-xs sm:text-base font-bold tracking-[0.24em] text-white/85 uppercase">
          PREPARING YOUR FOOTBALL EXPERIENCE
        </p>

        <p className="mt-1.5 sm:mt-2 font-mono-tabular text-[10px] sm:text-[11px] tracking-widest text-white/45 uppercase">
          {statusLabel}
        </p>
      </div>
    </div>
  );
};
