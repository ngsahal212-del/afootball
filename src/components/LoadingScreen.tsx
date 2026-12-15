import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Gamepad2,
  Monitor,
  Settings,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { GraphicsQuality } from '../types/game';
import { useViewportMode } from '../utils/viewport';
import { NxLogoMark } from './NxLogoMark';

export const NX_LOADING_HERO_IMAGE =
  '/assets/aistudio/ba500e13-bac4-4a64-bda7-a8f279e43d69_63f5c157.png';

interface NetworkInformationLike {
  effectiveType?: 'slow-2g' | '2g' | '3g' | '4g';
  downlink?: number;
  saveData?: boolean;
  addEventListener?: (type: string, cb: () => void) => void;
  removeEventListener?: (type: string, cb: () => void) => void;
}

interface LoadingScreenProps {
  initializeResources: (reportProgress: (pct: number, label: string) => void) => Promise<void>;
  graphicsQuality?: GraphicsQuality;
  muted?: boolean;
  onChangeGraphicsQuality?: (q: GraphicsQuality) => void;
  onToggleMute?: () => void;
  onComplete: () => void;
}

function getNetworkConnection(): NetworkInformationLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection ?? null;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  initializeResources,
  graphicsQuality = 'high',
  muted = false,
  onChangeGraphicsQuality,
  onToggleMute,
  onComplete,
}) => {
  const { isMobileLandscape, isMobilePortrait } = useViewportMode();
  const [displayPct, setDisplayPct] = useState(0);
  const [statusLabel, setStatusLabel] = useState('Detecting network & checking assets...');
  const [fadingOut, setFadingOut] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [effectiveType, setEffectiveType] = useState<string>(
    () => getNetworkConnection()?.effectiveType ?? '4g'
  );
  const [downlinkMbps, setDownlinkMbps] = useState<number | null>(
    () => getNetworkConnection()?.downlink ?? null
  );
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [activeModal, setActiveModal] = useState<'settings' | 'support' | null>(null);

  const realPctRef = useRef(0);
  const realDoneRef = useRef(false);
  const finishedRef = useRef(false);
  const activeModalRef = useRef(activeModal);
  activeModalRef.current = activeModal;

  const initRef = useRef(initializeResources);
  const onCompleteRef = useRef(onComplete);
  initRef.current = initializeResources;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const syncNetwork = () => {
      const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
      setIsOnline(online);
      const conn = getNetworkConnection();
      if (conn) {
        if (conn.effectiveType) setEffectiveType(conn.effectiveType);
        if (typeof conn.downlink === 'number') setDownlinkMbps(conn.downlink);
      }
    };

    window.addEventListener('online', syncNetwork);
    window.addEventListener('offline', syncNetwork);
    const conn = getNetworkConnection();
    conn?.addEventListener?.('change', syncNetwork);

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
      window.removeEventListener('online', syncNetwork);
      window.removeEventListener('offline', syncNetwork);
      conn?.removeEventListener?.('change', syncNetwork);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    realPctRef.current = 4;
    realDoneRef.current = false;
    finishedRef.current = false;

    const completionTimers: number[] = [];
    const startMs = performance.now();

    const reportProgress = (pct: number, label: string) => {
      if (cancelled) return;
      realPctRef.current = Math.max(realPctRef.current, Math.min(100, pct));
      setStatusLabel(label);
    };

    Promise.resolve()
      .then(() => initRef.current(reportProgress))
      .catch(() => {
        // Offline / local cache fallback still completes cleanly
      })
      .finally(() => {
        if (cancelled) return;
        realDoneRef.current = true;
        realPctRef.current = 100;
        setStatusLabel(
          typeof navigator !== 'undefined' && !navigator.onLine
            ? 'Local assets ready — launching offline club'
            : 'All stadium assets loaded'
        );
      });

    // Fail-safe ceiling so a stalled third-party request never sticks the bar at 99%
    const safetyTimeout = window.setTimeout(() => {
      if (cancelled) return;
      realDoneRef.current = true;
      realPctRef.current = 100;
      setStatusLabel('Ready for kickoff');
    }, 4500);

    let rafId = 0;
    let current = 0;

    const advance = () => {
      if (cancelled || finishedRef.current) return;
      const elapsed = (performance.now() - startMs) / 1000;
      const target = realPctRef.current;

      // Interpolate directly toward real reported asset completion (no artificial stall at 99%)
      const stepFactor = realDoneRef.current ? 0.35 : 0.28;
      current = current + (target - current) * stepFactor;
      if (realDoneRef.current && target >= 100 && current > 98.2) {
        current = 100;
      } else if (elapsed > 0.2 && current < target && target - current < 0.8) {
        current = target;
      }

      const rounded = Math.min(100, Math.round(current));
      setDisplayPct(rounded);

      if (rounded >= 100 && realDoneRef.current && !finishedRef.current) {
        // Pause auto-advance only while user is actively reading Settings/Support modal
        if (activeModalRef.current !== null) return;
        finishedRef.current = true;
        const t1 = window.setTimeout(() => {
          if (cancelled) return;
          setFadingOut(true);
          const t2 = window.setTimeout(() => {
            if (!cancelled) onCompleteRef.current();
          }, 280);
          completionTimers.push(t2);
        }, 220);
        completionTimers.push(t1);
      }
    };

    const tick = () => {
      if (cancelled || finishedRef.current) return;
      advance();
      if (!finishedRef.current) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    const intervalId = window.setInterval(advance, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimeout);
      window.clearInterval(intervalId);
      completionTimers.forEach((id) => window.clearTimeout(id));
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const isSlowNetwork =
    isOnline &&
    (effectiveType === 'slow-2g' ||
      effectiveType === '2g' ||
      effectiveType === '3g' ||
      (latencyMs !== null && latencyMs > 450));

  const networkBadgeText = !isOnline
    ? 'Offline · Local Assets'
    : isSlowNetwork
      ? `Slow Network (${effectiveType.toUpperCase()})`
      : `Connected (${effectiveType.toUpperCase()}${latencyMs ? ` · ${latencyMs}ms` : downlinkMbps ? ` · ${downlinkMbps} Mbps` : ''})`;

  return (
    <div
      className={`fixed inset-0 z-[85] flex h-[100dvh] w-[100dvw] flex-col justify-between overflow-hidden bg-[#020A1E] text-white safe-area-shell transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="NX SPORTS Loading Screen"
    >
      {/* HERO BACKGROUND: MESSI, RONALDO & NEYMAR JR. PROMOTIONAL COMPOSITION */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={NX_LOADING_HERO_IMAGE}
          alt="Lionel Messi, Cristiano Ronaldo and Neymar Jr. - NX SPORTS"
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover ${
            isMobilePortrait
              ? 'object-[72%_18%] scale-[1.06]'
              : 'object-[84%_center] sm:object-right'
          }`}
        />

        {/* Dark Blue & Electric Blue Stadium Atmosphere Scrim (masks left static image bar while spotlighting the 3 superstars on the right) */}
        <div
          className="absolute inset-0"
          style={{
            background: isMobilePortrait
              ? 'linear-gradient(180deg, rgba(2,10,30,0.28) 0%, rgba(3,18,52,0.52) 40%, rgba(2,10,30,0.96) 62%, #020818 100%)'
              : 'linear-gradient(94deg, #020817 0%, #041436 33%, rgba(6,28,74,0.92) 44%, rgba(6,32,84,0.38) 58%, rgba(2,10,28,0.12) 100%)',
          }}
          aria-hidden="true"
        />

        {/* Electric Blue Stadium Top Floodlight Flare */}
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_68%_12%,rgba(56,189,248,0.28)_0%,rgba(37,99,235,0.12)_36%,transparent_68%)]"
          aria-hidden="true"
        />
      </div>

      {/* TOP LEFT STATUS STRIP */}
      <div
        className={`relative z-10 flex items-start justify-between px-4 sm:px-8 ${
          isMobileLandscape ? 'pt-2.5' : 'pt-4 sm:pt-6'
        }`}
      >
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="font-display text-xs sm:text-sm font-extrabold tracking-[0.22em] text-sky-300 uppercase">
              NX SPORTS
            </span>
            <span className="text-slate-500">·</span>
            <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] sm:text-xs font-bold text-cyan-200">
              {isOnline ? (
                <Wifi
                  className={`h-3.5 w-3.5 ${
                    isSlowNetwork ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span>{networkBadgeText}</span>
            </span>
          </div>
          <p className="font-display text-xl sm:text-2xl font-black italic text-white leading-none">
            27
          </p>
        </div>
      </div>

      {/* LEFT / LOWER LOADING BRANDING & REAL PROGRESS BAR */}
      <div
        className={`relative z-10 flex flex-1 flex-col justify-end sm:justify-center px-5 sm:px-10 lg:px-14 ${
          isMobileLandscape ? 'max-w-[54%] py-2' : 'max-w-full sm:max-w-[52%] lg:max-w-[46%] pb-4'
        }`}
      >
        <div className={isMobileLandscape ? 'space-y-2' : 'space-y-3 sm:space-y-4'}>
          {/* Circular B&W NX Logo + Title */}
          <div className="flex items-center gap-3 sm:gap-4">
            <NxLogoMark
              size={isMobileLandscape ? 46 : 62}
              variant="ringed"
              className="shadow-[0_0_24px_rgba(56,189,248,0.45)]"
            />
            <div>
              <h1
                className={`font-display font-black italic tracking-[0.06em] text-white leading-none drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] ${
                  isMobileLandscape ? 'text-3xl' : 'text-4xl sm:text-5xl lg:text-6xl'
                }`}
              >
                NX SPORTS
              </h1>
              <p
                className={`mt-1 font-display font-extrabold tracking-[0.22em] text-sky-300 uppercase ${
                  isMobileLandscape ? 'text-[10px]' : 'text-xs sm:text-sm'
                }`}
              >
                THE NEXT GENERATION OF FOOTBALL
              </p>
            </div>
          </div>

          {/* Real Dynamic Asset Progress Section */}
          <div className={isMobileLandscape ? 'pt-1' : 'pt-2 sm:pt-3'}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-sm sm:text-base font-extrabold tracking-[0.18em] text-white uppercase">
                LOADING...
              </span>
              <span className="font-mono-tabular text-base sm:text-xl font-extrabold text-cyan-300">
                {displayPct}%
              </span>
            </div>

            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full border border-sky-400/35 bg-[#041028]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2563EB] via-[#0EA5E9] to-[#38BDF8] shadow-[0_0_18px_rgba(56,189,248,0.9)] transition-[width] duration-75"
                style={{ width: `${displayPct}%` }}
              />
            </div>

            <p className="mt-2 font-mono-tabular text-[11px] sm:text-xs font-semibold text-sky-100/90">
              {statusLabel}
            </p>
          </div>

          {!isMobileLandscape && (
            <p className="text-[11px] sm:text-xs text-slate-300/85 leading-relaxed max-w-md">
              {!isOnline
                ? 'Offline detected. Loading cached club rosters and 3D pitch geometry for local play.'
                : isSlowNetwork
                  ? 'Slower connection detected. Streaming stadium textures and player portraits safely.'
                  : 'Preparing 3D stadium floodlights, player cards, and live match servers.'}
            </p>
          )}
        </div>
      </div>

      {/* BOTTOM UTILITY BAR: SETTINGS & SUPPORT (MATCHING REFERENCE) */}
      <div
        className={`relative z-10 flex items-center justify-between px-5 sm:px-10 ${
          isMobileLandscape ? 'pb-2.5' : 'pb-4 sm:pb-6'
        }`}
      >
        <div className="flex items-center gap-3 text-xs font-extrabold tracking-wider text-slate-200 uppercase">
          <button
            type="button"
            onClick={() => setActiveModal('settings')}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 py-1 transition-colors hover:bg-white/10 hover:text-cyan-300"
          >
            <Settings className="h-4 w-4 text-sky-300" />
            <span>SETTINGS</span>
          </button>
          <span className="text-slate-600">|</span>
          <button
            type="button"
            onClick={() => setActiveModal('support')}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 py-1 transition-colors hover:bg-white/10 hover:text-cyan-300"
          >
            <Gamepad2 className="h-4 w-4 text-sky-300" />
            <span>SUPPORT</span>
          </button>
        </div>

        <p className="hidden sm:block text-[11px] font-medium text-slate-400">
          © NX SPORTS. All rights reserved.
        </p>
      </div>

      {/* SETTINGS / SUPPORT QUICK MODAL */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4">
          <div className="w-full max-w-md rounded-2xl border border-sky-400/35 bg-[#071327] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-2xl font-extrabold text-white uppercase">
                {activeModal === 'settings' ? 'Pre-Launch Settings' : 'NX SPORTS Support'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeModal === 'settings' ? (
              <div className="space-y-4">
                {onToggleMute && (
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B1C38] px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      {muted ? (
                        <VolumeX className="h-4 w-4 text-rose-400" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-cyan-300" />
                      )}
                      <span className="text-xs font-bold text-white">Game Audio</span>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleMute}
                      className={`rounded-lg px-3 py-1 text-xs font-extrabold uppercase ${
                        muted ? 'bg-slate-700 text-slate-200' : 'bg-cyan-400 text-slate-950'
                      }`}
                    >
                      {muted ? 'Muted' : 'Enabled'}
                    </button>
                  </div>
                )}

                {onChangeGraphicsQuality && (
                  <div className="space-y-2 rounded-xl border border-white/10 bg-[#0B1C38] p-3.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                      <Monitor className="h-4 w-4 text-sky-400" />
                      <span>3D Stadium Quality</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => onChangeGraphicsQuality(q)}
                          className={`rounded-lg py-1.5 text-[11px] font-extrabold uppercase ${
                            graphicsQuality === q
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-[#12284C] text-slate-300 hover:text-white'
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5 text-xs text-slate-200 leading-relaxed">
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B1C38] p-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Network Status: {networkBadgeText}</span>
                </div>
                <p>
                  Your Squad, Coins, Gems, and Pack collection are saved automatically and can be
                  linked to your NX SPORTS Account on the Login screen or recovered using your
                  Player ID.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 py-2.5 text-xs font-extrabold text-slate-950 uppercase hover:brightness-110"
            >
              Continue Loading
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
