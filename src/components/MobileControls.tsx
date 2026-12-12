import React, { useEffect, useRef, useState } from 'react';
import { useViewportMode } from '../utils/viewport';

interface MobileControlsProps {
  onJoystickChange: (x: number, y: number) => void;
  onSprintChange: (sprinting: boolean) => void;
  onShootChange: (shooting: boolean) => void;
  onPass: () => void;
  onThrough: () => void;
  onTackle: () => void;
  onSwitch: () => void;
  onSkill?: () => void;
  onMatchUpChange?: (pressed: boolean) => void;
  shotCharge: number;
  hasBall: boolean;
  forceShow?: boolean;
  hidden?: boolean;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  onJoystickChange,
  onSprintChange,
  onShootChange,
  onPass,
  onThrough,
  onTackle,
  onSwitch,
  onSkill,
  onMatchUpChange,
  shotCharge,
  hasBall,
  forceShow = false,
  hidden = false,
}) => {
  const { isMobileLandscape, isUltraCompactLandscape, isMobilePortrait } = useViewportMode();
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const checkTouch = () => {
      const coarse =
        typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
      setIsTouchDevice(coarse || 'ontouchstart' in window || navigator.maxTouchPoints > 0);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  const shouldRender = !hidden && (forceShow || isMobileLandscape || isMobilePortrait || isTouchDevice);

  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isSprinting, setIsSprinting] = useState(false);
  const [isMatchUp, setIsMatchUp] = useState(false);

  const maxRadius = isUltraCompactLandscape ? 32 : 40;

  const callbacksRef = useRef({ onJoystickChange, onSprintChange, onShootChange, onMatchUpChange });
  callbacksRef.current = { onJoystickChange, onSprintChange, onShootChange, onMatchUpChange };

  useEffect(() => {
    return () => {
      callbacksRef.current.onJoystickChange(0, 0);
      callbacksRef.current.onSprintChange(false);
      callbacksRef.current.onShootChange(false);
      callbacksRef.current.onMatchUpChange?.(false);
    };
  }, []);

  if (!shouldRender) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    onJoystickChange(dx / maxRadius, -dy / maxRadius);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickChange(0, 0);
  };

  const btnCompact = isUltraCompactLandscape;

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-25 flex items-end justify-between ${
        btnCompact ? 'bottom-2.5 px-3' : 'bottom-4 px-4 sm:px-7'
      }`}
    >
      {/* LEFT SIDE: Virtual Movement Joystick */}
      <div
        ref={baseRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`pointer-events-auto touch-none-control relative flex items-center justify-center rounded-full border-2 border-white/25 bg-[#080E18]/75 shadow-[0_8px_28px_rgba(0,0,0,0.6)] backdrop-blur-sm ${
          btnCompact ? 'h-24 w-24' : 'h-28 w-28 sm:h-32 sm:w-32'
        }`}
        aria-label="Movement joystick"
      >
        <div
          className={`rounded-full border border-white/15 ${
            btnCompact ? 'h-12 w-12' : 'h-14 w-14 sm:h-16 sm:w-16'
          }`}
        />
        <div
          className={`absolute rounded-full border-2 border-emerald-200/80 bg-gradient-to-br from-emerald-400 to-teal-500 shadow-lg ${
            btnCompact ? 'h-9 w-9' : 'h-11 w-11 sm:h-12 sm:w-12'
          }`}
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
        />
      </div>

      {/* RIGHT SIDE: Responsive Football Action Cluster (PASS, THROUGH, SHOOT, DASH, TACKLE, SWITCH, SKILL, MATCH UP) */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5 sm:gap-2">
        {/* Top Action Row: SKILL, THROUGH, DASH, SWITCH */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {onSkill && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onSkill();
              }}
              className={`touch-none-control flex items-center justify-center rounded-full border-2 font-extrabold uppercase shadow-lg active:scale-95 ${
                btnCompact ? 'h-10 w-10 text-[8px]' : 'h-12 w-12 sm:h-13 sm:w-13 text-[9px]'
              } ${
                hasBall
                  ? 'border-cyan-300/85 bg-cyan-400/90 text-slate-950'
                  : 'border-white/20 bg-[#0B1322]/75 text-slate-400'
              }`}
            >
              SKILL
            </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onThrough();
            }}
            className={`touch-none-control flex items-center justify-center rounded-full border-2 border-sky-300/75 bg-sky-500/88 font-extrabold text-slate-950 uppercase shadow-lg active:scale-95 ${
              btnCompact ? 'h-10 w-10 text-[8px]' : 'h-12 w-12 sm:h-14 sm:w-14 text-[10px]'
            }`}
          >
            THROUGH
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              setIsSprinting(true);
              onSprintChange(true);
            }}
            onPointerUp={() => {
              setIsSprinting(false);
              onSprintChange(false);
            }}
            onPointerCancel={() => {
              setIsSprinting(false);
              onSprintChange(false);
            }}
            className={`touch-none-control flex items-center justify-center rounded-full border-2 font-extrabold uppercase shadow-lg transition-colors active:scale-95 ${
              btnCompact ? 'h-10 w-10 text-[8px]' : 'h-12 w-12 sm:h-14 sm:w-14 text-[10px]'
            } ${
              isSprinting
                ? 'border-amber-200 bg-amber-400 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.65)]'
                : 'border-white/30 bg-[#0B1322]/85 text-white'
            }`}
          >
            DASH
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onSwitch();
            }}
            className={`touch-none-control flex items-center justify-center rounded-full border-2 border-cyan-300/60 bg-[#0B1322]/88 font-extrabold text-cyan-200 uppercase shadow-lg active:scale-95 ${
              btnCompact ? 'h-10 w-10 text-[8px]' : 'h-12 w-12 sm:h-14 sm:w-14 text-[10px]'
            }`}
          >
            SWITCH
          </button>
        </div>

        {/* Bottom Primary Action Row: MATCH UP, TACKLE, PASS, SHOOT */}
        <div className="flex items-end gap-1.5 sm:gap-2.5">
          {onMatchUpChange && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                setIsMatchUp(true);
                onMatchUpChange(true);
              }}
              onPointerUp={() => {
                setIsMatchUp(false);
                onMatchUpChange(false);
              }}
              onPointerCancel={() => {
                setIsMatchUp(false);
                onMatchUpChange(false);
              }}
              className={`touch-none-control flex items-center justify-center rounded-full border-2 font-extrabold leading-tight uppercase shadow-lg transition-colors active:scale-95 ${
                btnCompact ? 'h-11 w-11 text-[8px]' : 'h-13 w-13 sm:h-14 sm:w-14 text-[9px]'
              } ${
                isMatchUp
                  ? 'border-indigo-200 bg-indigo-400 text-slate-950 shadow-[0_0_16px_rgba(129,140,248,0.65)]'
                  : 'border-indigo-300/60 bg-[#0B1322]/88 text-indigo-200'
              }`}
            >
              MATCH
              <br />
              UP
            </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onTackle();
            }}
            className={`touch-none-control flex items-center justify-center rounded-full border-2 font-extrabold uppercase shadow-lg active:scale-95 ${
              btnCompact ? 'h-11 w-11 text-[8px]' : 'h-13 w-13 sm:h-15 sm:w-15 text-[10px]'
            } ${
              hasBall
                ? 'border-slate-500/60 bg-slate-800/80 text-slate-300'
                : 'border-rose-300/80 bg-rose-500/90 text-white'
            }`}
          >
            TACKLE
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onPass();
            }}
            className={`touch-none-control flex items-center justify-center rounded-full border-2 border-amber-300/85 bg-amber-400/92 font-extrabold text-slate-950 uppercase shadow-lg active:scale-95 ${
              btnCompact ? 'h-12 w-12 text-[9px]' : 'h-15 w-15 sm:h-16 sm:w-16 text-xs'
            }`}
          >
            PASS
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              onShootChange(true);
            }}
            onPointerUp={() => onShootChange(false)}
            onPointerCancel={() => onShootChange(false)}
            className={`touch-none-control relative flex items-center justify-center overflow-hidden rounded-full border-2 border-emerald-300/90 bg-gradient-to-br from-emerald-400 to-teal-500 font-extrabold tracking-wide text-slate-950 uppercase shadow-[0_8px_24px_rgba(16,185,129,0.45)] active:scale-95 ${
              btnCompact ? 'h-15 w-15 text-[11px]' : 'h-19 w-19 sm:h-22 sm:w-22 text-sm'
            }`}
          >
            {shotCharge > 0 && (
              <span
                className="absolute inset-x-0 bottom-0 bg-amber-300/85"
                style={{ height: `${Math.round(shotCharge * 100)}%` }}
              />
            )}
            <span className="relative z-10">SHOOT</span>
          </button>
        </div>
      </div>
    </div>
  );
};
