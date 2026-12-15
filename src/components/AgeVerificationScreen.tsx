import React, { useState } from 'react';
import { X } from 'lucide-react';
import { NX_LOADING_HERO_IMAGE } from './LoadingScreen';
import { NxLogoMark } from './NxLogoMark';

interface AgeVerificationScreenProps {
  initialDob?: string;
  onConfirmAge: (birthMonthYear: string) => void;
}

function parseBirthYearMonth(val: string): { year: number; month: number } | null {
  const trimmed = val.trim();
  const match = /^(\d{4})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const currentYear = new Date().getFullYear();
  if (year < 1920 || year > currentYear) return null;
  if (month < 1 || month > 12) return null;
  const ageApprox = currentYear - year;
  if (ageApprox < 13) return null;
  return { year, month };
}

/**
 * SCREEN 03 – AGE VERIFICATION
 * Preserves the exact popup layout, teal header band, centered YYYY-MM emerald input,
 * policy acceptance line, and sky-blue ACCEPT pill button from the reference.
 */
export const AgeVerificationScreen: React.FC<AgeVerificationScreenProps> = ({
  initialDob,
  onConfirmAge,
}) => {
  const defaultMonthYear =
    initialDob && /^\d{4}-\d{2}/.test(initialDob) ? initialDob.slice(0, 7) : '1998-04';

  const [birthValue, setBirthValue] = useState(defaultMonthYear);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [policyModal, setPolicyModal] = useState<'terms' | 'privacy' | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9-]/g, '');
    let next = raw;
    if (/^\d{5}$/.test(raw)) {
      next = `${raw.slice(0, 4)}-${raw.slice(4)}`;
    }
    setBirthValue(next.slice(0, 7));
    if (errorMsg) setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseBirthYearMonth(birthValue);
    if (!parsed) {
      setErrorMsg('Please enter a valid YYYY-MM birth month and year (minimum age 13).');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('Please accept the User Agreement and Privacy and Cookie Policy to continue.');
      return;
    }
    setErrorMsg(null);
    onConfirmAge(`${parsed.year}-${String(parsed.month).padStart(2, '0')}`);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex h-[100dvh] w-[100dvw] items-center justify-center overflow-hidden bg-[#040B16] p-4 text-white safe-area-shell"
      aria-label="Age Verification"
    >
      {/* Dimmed NX SPORTS Promotional Stadium Backdrop (Zero EA/FC branding) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={NX_LOADING_HERO_IMAGE}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-right scale-[1.03] opacity-40 blur-[1px]"
        />
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,22,48,0.68)_0%,rgba(2,6,14,0.92)_75%,#010409_100%)]"
          aria-hidden="true"
        />
      </div>

      {/* Left Subtle NX SPORTS Watermark Identity matching reference background position */}
      <div className="pointer-events-none absolute left-6 bottom-6 hidden sm:flex items-center gap-2.5 opacity-60">
        <NxLogoMark size={30} variant="ringed" />
        <span className="font-display text-lg font-black italic tracking-wider text-white">
          NX SPORTS
        </span>
      </div>

      {/* AGE VERIFICATION MODAL MATCHING REFERENCE EXACTLY */}
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-[590px] overflow-hidden bg-[#0F1B28] shadow-[0_28px_80px_rgba(0,0,0,0.88)] border border-white/10"
      >
        {/* Teal-Slate Header Band */}
        <div className="bg-[#2B4E5C] px-5 py-3.5 text-center">
          <h1 className="text-sm sm:text-base font-medium tracking-wide text-white">
            Please enter your birth month and year to play.
          </h1>
        </div>

        {/* Center Input + Acceptance + Sky-Blue Pill Accept */}
        <div className="flex flex-col items-center px-5 py-5 sm:px-8 sm:py-6">
          <label htmlFor="nx-age-ym" className="sr-only">
            Birth year and month (YYYY-MM)
          </label>
          <input
            id="nx-age-ym"
            type="text"
            inputMode="numeric"
            placeholder="YYYY-MM"
            maxLength={7}
            value={birthValue}
            onChange={handleInputChange}
            className="w-[215px] sm:w-[235px] border border-[#6B7785] bg-[#434B57] py-1.5 px-3 text-center font-mono-tabular text-base sm:text-lg font-extrabold tracking-wider text-[#10D876] placeholder:text-slate-400 focus:border-[#22B5FA] focus:outline-none"
          />

          <div className="mt-4 flex items-center justify-center gap-2 text-center text-xs sm:text-[13px] text-slate-200 leading-snug">
            <input
              id="nx-accept-terms"
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => {
                setAcceptedTerms(e.target.checked);
                if (errorMsg) setErrorMsg(null);
              }}
              className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-[#10D876]"
            />
            <label htmlFor="nx-accept-terms" className="cursor-pointer select-none">
              I have read and accept the{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setPolicyModal('terms');
                }}
                className="font-semibold text-[#10D876] underline-offset-2 hover:underline"
              >
                User Agreement
              </button>{' '}
              and NX SPORTS{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setPolicyModal('privacy');
                }}
                className="font-semibold text-[#10D876] underline-offset-2 hover:underline"
              >
                Privacy and Cookie Policy.
              </button>
            </label>
          </div>

          {errorMsg && (
            <p className="mt-2.5 text-center text-xs font-semibold text-rose-400">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="mt-5 w-full rounded-full bg-gradient-to-r from-[#22B3F8] via-[#34C1FF] to-[#23B4F9] py-2.5 sm:py-3 text-sm font-extrabold tracking-wider text-white uppercase shadow-[0_6px_22px_rgba(35,180,249,0.4)] transition-all hover:brightness-110 active:scale-[0.99]"
          >
            ACCEPT
          </button>
        </div>
      </form>

      {/* Policy Info Dialog */}
      {policyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-cyan-400/30 bg-[#0D1826] p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <h2 className="font-display text-xl font-extrabold text-white uppercase">
                {policyModal === 'terms'
                  ? 'NX SPORTS User Agreement'
                  : 'Privacy and Cookie Policy'}
              </h2>
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:text-white"
                aria-label="Close policy dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {policyModal === 'terms'
                ? 'NX SPORTS provides 3D football gameplay, club squad management, pack draws, and online multiplayer rooms. Virtual Coins, Gems, GP, and player cards exist solely inside the game experience.'
                : 'NX SPORTS stores only your club profile, squad lineup, match statistics, and chosen login ID locally and on the NX SPORTS game server to preserve your progress across sessions.'}
            </p>
            <button
              type="button"
              onClick={() => setPolicyModal(null)}
              className="w-full rounded-xl bg-[#22B3F8] py-2 text-xs font-extrabold text-slate-950 uppercase"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
