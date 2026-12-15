import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Gamepad2, KeyRound, Mail, UserCheck, Users, X } from 'lucide-react';
import { AuthProvider, UserProfile } from '../types/game';
import { NX_LOADING_HERO_IMAGE } from './LoadingScreen';
import { NxLogoMark } from './NxLogoMark';

interface LoginScreenProps {
  defaultUsername: string;
  onCompleteLogin: (payload: {
    username: string;
    authProvider: AuthProvider;
    linkedEmail?: string;
  }) => void;
  onRecoverProfile: (recovered: UserProfile) => void;
}

/**
 * SCREEN 04 – LOGIN SCREEN
 * Matches the reference LOGIN TO START dialog: dark modal with left explanatory column
 * and right stacked pill buttons (NX SPORTS ACCOUNT, FACEBOOK, PLAY GAMES, GUEST).
 */
export const LoginScreen: React.FC<LoginScreenProps> = ({
  defaultUsername,
  onCompleteLogin,
  onRecoverProfile,
}) => {
  const [selectedProvider, setSelectedProvider] = useState<'nx' | 'facebook' | 'google' | null>(
    null
  );
  const [subMode, setSubMode] = useState<'link' | 'recover'>('link');
  const [username, setUsername] = useState(defaultUsername || 'Striker09');
  const [email, setEmail] = useState('');
  const [recoverQuery, setRecoverQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGuestLogin = () => {
    onCompleteLogin({
      username: defaultUsername || 'GuestXI',
      authProvider: 'guest',
    });
  };

  const handleProviderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = username.trim().slice(0, 18);
    if (!cleanName || cleanName.length < 2) {
      setErrorMsg('Please enter a manager name (at least 2 characters).');
      return;
    }
    const cleanEmail = email.trim();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address or leave blank.');
      return;
    }
    setErrorMsg(null);
    onCompleteLogin({
      username: cleanName,
      authProvider: selectedProvider ?? 'nx',
      linkedEmail:
        cleanEmail ||
        `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '')}@${selectedProvider ?? 'nx'}.nxsports`,
    });
  };

  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = recoverQuery.trim();
    if (!q) {
      setErrorMsg('Enter your Player ID (e.g. mgr_...) or linked email.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/profile/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        profile?: UserProfile;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.profile) {
        setErrorMsg(data.error ?? 'No saved NX SPORTS club found for that ID or email.');
        setLoading(false);
        return;
      }
      onRecoverProfile(data.profile);
    } catch {
      setErrorMsg('Unable to reach NX SPORTS account server right now.');
      setLoading(false);
    }
  };

  const providerLabel =
    selectedProvider === 'nx'
      ? 'NX SPORTS ACCOUNT'
      : selectedProvider === 'facebook'
        ? 'FACEBOOK LOGIN'
        : 'PLAY GAMES ACCOUNT';

  return (
    <div
      className="fixed inset-0 z-[80] flex h-[100dvh] w-[100dvw] items-center justify-center overflow-hidden bg-[#040B16] p-4 text-white safe-area-shell"
      aria-label="Login to Start"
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

      {/* LOGIN TO START MODAL MATCHING REFERENCE SCREENSHOT */}
      <div className="relative z-10 w-full max-w-[660px] overflow-hidden bg-[#212429] shadow-[0_28px_80px_rgba(0,0,0,0.9)] border border-white/10">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#191B1F] px-6 py-4">
          <div className="flex items-center gap-2.5">
            {selectedProvider && (
              <button
                type="button"
                onClick={() => {
                  setSelectedProvider(null);
                  setErrorMsg(null);
                }}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Back to login options"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-wide text-white uppercase">
              {selectedProvider ? providerLabel : 'LOGIN TO START'}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleGuestLogin}
            title="Continue as Guest"
            aria-label="Close and continue as Guest"
            className="rounded-lg p-1 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        {!selectedProvider ? (
          <div className="grid grid-cols-1 gap-6 px-6 py-6 sm:grid-cols-12 sm:items-center sm:px-8 sm:py-7">
            {/* Left Copy Column */}
            <div className="sm:col-span-6 space-y-2.5">
              <h2 className="text-base sm:text-lg font-bold text-white">
                Login to save your progress.
              </h2>
              <p className="text-xs sm:text-[13px] text-[#9BA3B0] leading-relaxed">
                Login with a service of your choice to save your progress across multiple devices.
                If you do not want to save your progress, you may choose to login as a guest.
              </p>
            </div>

            {/* Right Pill Button Stack */}
            <div className="sm:col-span-6 flex flex-col gap-3">
              {/* 1. Red NX SPORTS ACCOUNT Pill */}
              <button
                type="button"
                onClick={() => {
                  setSelectedProvider('nx');
                  setSubMode('link');
                  setErrorMsg(null);
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-full bg-[#F44343] px-4 py-2 text-left text-xs sm:text-sm font-extrabold tracking-wide text-white uppercase shadow-md transition-all hover:brightness-110 active:scale-[0.99]"
              >
                <NxLogoMark size={26} variant="light" />
                <span className="flex-1 text-center pr-4">NX SPORTS ACCOUNT</span>
              </button>

              {/* 2. Blue FACEBOOK Pill */}
              <button
                type="button"
                onClick={() => {
                  setSelectedProvider('facebook');
                  setSubMode('link');
                  setErrorMsg(null);
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-full bg-[#1877F2] px-4 py-2 text-left text-xs sm:text-sm font-extrabold tracking-wide text-white uppercase shadow-md transition-all hover:brightness-110 active:scale-[0.99]"
              >
                <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-white text-base font-black text-[#1877F2]">
                  f
                </span>
                <span className="flex-1 text-center pr-4">FACEBOOK</span>
              </button>

              {/* 3. White PLAY GAMES Pill */}
              <button
                type="button"
                onClick={() => {
                  setSelectedProvider('google');
                  setSubMode('link');
                  setErrorMsg(null);
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-full bg-white px-4 py-2 text-left text-xs sm:text-sm font-extrabold tracking-wide text-[#1E293B] uppercase shadow-md transition-all hover:bg-slate-100 active:scale-[0.99]"
              >
                <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-[#A3E635]/25 text-[#65A30D]">
                  <Gamepad2 className="h-4 w-4" />
                </span>
                <span className="flex-1 text-center pr-4">PLAY GAMES</span>
              </button>

              {/* 4. Dark Outlined GUEST Pill */}
              <button
                type="button"
                onClick={handleGuestLogin}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-full border-2 border-[#0EA5E9] bg-[#0B0D10] px-4 py-2 text-left text-xs sm:text-sm font-extrabold tracking-wide text-white uppercase shadow-md transition-all hover:bg-[#111927] active:scale-[0.99]"
              >
                <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center text-white">
                  <Users className="h-5 w-5" />
                </span>
                <span className="flex-1 text-center pr-4">GUEST</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="px-6 py-5 sm:px-8 sm:py-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <button
                type="button"
                onClick={() => {
                  setSubMode('link');
                  setErrorMsg(null);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold uppercase transition-colors ${
                  subMode === 'link'
                    ? 'bg-[#22B3F8] text-slate-950'
                    : 'bg-[#17191D] text-slate-300 hover:text-white'
                }`}
              >
                Save / Link Club
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubMode('recover');
                  setErrorMsg(null);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold uppercase transition-colors ${
                  subMode === 'recover'
                    ? 'bg-[#22B3F8] text-slate-950'
                    : 'bg-[#17191D] text-slate-300 hover:text-white'
                }`}
              >
                Recover Saved ID
              </button>
            </div>

            {subMode === 'link' ? (
              <form onSubmit={handleProviderSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="nx-login-username"
                    className="block text-[11px] font-bold tracking-wider text-slate-300 uppercase"
                  >
                    Manager Name
                  </label>
                  <div className="relative mt-1">
                    <UserCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-400" />
                    <input
                      id="nx-login-username"
                      type="text"
                      maxLength={18}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#15181D] pl-9 pr-3 text-sm font-bold text-white focus:border-[#22B3F8] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="nx-login-email"
                    className="block text-[11px] font-bold tracking-wider text-slate-300 uppercase"
                  >
                    Recovery Email (Optional)
                  </label>
                  <div className="relative mt-1">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="nx-login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="manager@club.com"
                      className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#15181D] pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#22B3F8] focus:outline-none"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs font-semibold text-rose-400">{errorMsg}</p>
                )}

                <button
                  type="submit"
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#22B3F8] to-[#0EA5E9] px-6 py-2.5 text-sm font-extrabold text-white uppercase hover:brightness-110"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Sign In &amp; Start</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleRecoverSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="nx-recover-query"
                    className="block text-[11px] font-bold tracking-wider text-slate-300 uppercase"
                  >
                    Player ID or Linked Email
                  </label>
                  <div className="relative mt-1">
                    <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-400" />
                    <input
                      id="nx-recover-query"
                      type="text"
                      value={recoverQuery}
                      onChange={(e) => setRecoverQuery(e.target.value)}
                      placeholder="mgr_a1b2c3d4e5f6 or player@email.com"
                      className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#15181D] pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#22B3F8] focus:outline-none"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs font-semibold text-rose-400">{errorMsg}</p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#22B3F8] to-[#0EA5E9] px-6 py-2.5 text-sm font-extrabold text-white uppercase hover:brightness-110 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{loading ? 'Restoring Club...' : 'Restore Club & Start'}</span>
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
