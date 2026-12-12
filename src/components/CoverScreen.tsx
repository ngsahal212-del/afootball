import React, { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { AfootballLogoMark } from './AfootballLogoMark';

export const COLLAGE_IMAGE_PATH = '/assets/aistudio/image_690ab3e5.png';

interface CoverScreenProps {
  onStartClick: () => void;
}

export const CoverScreen: React.FC<CoverScreenProps> = ({ onStartClick }) => {
  const [entered, setEntered] = useState(false);
  const [clicked, setClicked] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleStart = () => {
    if (clicked) return;
    setClicked(true);
    soundEngine.playKick(0.55);
    window.setTimeout(() => {
      onStartClick();
    }, 380);
  };

  return (
    <div
      className={`fixed inset-0 z-50 h-[100dvh] w-[100dvw] overflow-hidden bg-black safe-area-shell transition-opacity duration-500 ${
        clicked ? 'opacity-0 pointer-events-none' : entered ? 'opacity-100' : 'opacity-0'
      }`}
      aria-label="AFOOTBALL Title Cover"
    >
      {/* Full-Screen Uploaded Football Players Collage Photo */}
      <img
        src={COLLAGE_IMAGE_PATH}
        alt="AFOOTBALL Stars Cover"
        className={`h-full w-full object-cover object-center select-none transition-transform duration-[1600ms] ease-out ${
          clicked ? 'scale-105' : entered ? 'scale-100' : 'scale-110'
        }`}
        draggable={false}
      />

      {/* Subtle Top Edge Scrim for Brand Legibility */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-24 sm:h-28 bg-gradient-to-b from-black/65 via-black/25 to-transparent"
        aria-hidden="true"
      />

      {/* Slight Dark Gradient at Bottom Only (keeps players crisp & visible) */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-black/92 via-black/50 to-transparent"
        aria-hidden="true"
      />

      {/* Subtle Top-Left AFOOTBALL Branding */}
      <div
        className={`pointer-events-none absolute left-4 top-3 sm:left-8 sm:top-7 flex items-center gap-2.5 transition-all duration-700 ${
          entered ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
        }`}
      >
        <AfootballLogoMark size={28} />
        <div className="drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          <p className="font-display text-lg sm:text-2xl font-extrabold tracking-[0.18em] text-white leading-none">
            AFOOTBALL
          </p>
          <p className="mt-0.5 font-mono-tabular text-[9px] sm:text-[10px] font-semibold tracking-[0.28em] text-white/75 uppercase">
            YOUR FOOTBALL. YOUR GAME.
          </p>
        </div>
      </div>

      {/* Bottom Center Branding + Circular Glowing Pulsing START Button */}
      <div
        className={`absolute bottom-4 sm:bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 transition-all duration-700 ${
          entered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        <div className="flex flex-col items-center gap-1.5 sm:gap-2">
          <div className="relative flex items-center justify-center">
            {/* Smooth pulsing outer halo rings */}
            <span
              className="pointer-events-none absolute inset-0 rounded-full border border-white/70 animate-ping"
              style={{ animationDuration: '2.1s' }}
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute -inset-2 rounded-full border border-white/30 animate-pulse"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={handleStart}
              aria-label="Start AFOOTBALL"
              className={`relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full border-2 border-white bg-black/75 text-white shadow-[0_0_28px_rgba(255,255,255,0.75)] transition-all duration-200 hover:scale-110 hover:bg-white hover:text-black active:scale-95 ${
                clicked ? 'scale-125 bg-white text-black' : ''
              }`}
            >
              <Play className="ml-0.5 h-5 w-5 sm:h-6 sm:w-6 fill-current" />
            </button>
          </div>
          <span className="font-mono-tabular text-[10px] sm:text-[11px] font-bold tracking-[0.38em] text-white/90 uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] select-none">
            START
          </span>
        </div>
      </div>
    </div>
  );
};
