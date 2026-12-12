import React, { useEffect, useRef, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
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
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [latencyMs, setLatencyMs] = useState<number | null>(null);

  const targetPctRef = useRef(8);
  const realDoneRef = useRef(false);
  const finishedRef = useRef(false);
  const initRef = useRef(initializeResources);
  const onCompleteRef = useRef(onComplete);

  initRef.current = initializeResources;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    // Measure live server latency so loading adapts cleanly to connection speed
    const pingStart = performance.now();
    fetch('/api/health')
      .then((res) => {
        if (res.ok) {
          setLatencyMs(Math.max(1, Math.round(performance.now() - pingStart)));
        }
      })
      .catch(() => {
        setLatencyMs(null);
      });

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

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

    Promise.resolve()
      .then(() => initRef.current(reportProgress))
      .catch(() => {
        // Offline / optional network sync fallback
      })
      .finally(() => {
        if (cancelled) return;
        realDoneRef.current = true;
        targetPctRef.current = 100;
        setStatusLabel('READY FOR KICKOFF');
      });

    const maxTimeout = window.setTimeout(() => {
      if (cancelled) return;
      realDoneRef.current = true;
      targetPctRef.current = 100;
      setStatusLabel('READY FOR KICKOFF');
    }, 2800);

    let frameId = 0;
    let current = 0;

    const advance = () => {
      if (cancelled || finishedRef.current) return;
      const elapsed = (performance.now() - startMs) / 1000;

      const timeCap = realDoneRef.current
        ? Math.min(100, elapsed * 62)
        : Math.min(targetPctRef.current, Math.max(12, elapsed * 45));
      const desired = Math.min(targetPctRef.current, Math.max(current, timeCap));

      current = current + (desired - current) * 0.25;
      if (realDoneRef.current && elapsed >= 1.4 && current > 97.5) {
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
          }, 280);
          completionTimers.push(t2);
        }, 140);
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
      className={`fixed inset-0 z-50 flex h-[100dvh] w-[100dvw] flex-col items-center justify-center overflow-hidden bg-[#040B16] px-6 text-white safe-area-shell transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Loading AFOOTBALL"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.14)_0%,rgba(5,12,24,0.92)_58%,#02060D_100%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        <AfootballLogoMark size={64} className="mb-2 sm:mb-3" />

        <p className="font-display text-xl sm:text-2xl font-extrabold tracking-[0.28em] text-white uppercase">
          AFOOTBALL
        </p>

        <div className="mt-5 sm:mt-8 flex w-full items-baseline justify-between">
          <span className="font-mono-tabular text-xs font-bold tracking-[0.3em] text-cyan-300 uppercase">
            SYNCING...
          </span>
          <span className="font-mono-tabular text-3xl sm:text-5xl font-extrabold text-white">
            {displayPct}%
          </span>
        </div>

        <div className="mt-2.5 sm:mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 shadow-[0_0_16px_rgba(34,211,238,0.85)] transition-[width] duration-75"
            style={{ width: `${displayPct}%` }}
          />
        </div>

        <p className="mt-3.5 sm:mt-5 font-display text-xs sm:text-base font-bold tracking-[0.22em] text-white/90 uppercase">
          PREPARING STADIUM &amp; SQUAD DATA
        </p>

        <div className="mt-2 flex items-center justify-center gap-2 font-mono-tabular text-[10px] sm:text-[11px] tracking-wider text-slate-300 uppercase">
          {isOnline ? (
            <Wifi className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-amber-400" />
          )}
          <span>
            {statusLabel}
            {isOnline && latencyMs !== null ? ` · ${latencyMs}ms` : !isOnline ? ' · Offline Mode' : ''}
          </span>
        </div>
      </div>
    </div>
  );
};
