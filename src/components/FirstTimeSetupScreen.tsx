import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { AuthProvider, UserProfile } from '../types/game';
import { AfootballLogoMark } from './AfootballLogoMark';

interface FirstTimeSetupScreenProps {
  defaultUsername: string;
  onCompleteNewProfile: (payload: {
    username: string;
    dob: string;
    authProvider: AuthProvider;
    linkedEmail?: string;
  }) => void;
  onRecoverProfile: (recovered: UserProfile) => void;
}

function calculateAgeFromDob(dobStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobStr)) return null;
  const [y, m, d] = dobStr.split('-').map(Number);
  const birth = new Date(y, m - 1, d);
  if (
    Number.isNaN(birth.getTime()) ||
    birth.getFullYear() !== y ||
    birth.getMonth() !== m - 1 ||
    birth.getDate() !== d
  ) {
    return null;
  }
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

export const FirstTimeSetupScreen: React.FC<FirstTimeSetupScreenProps> = ({
  defaultUsername,
  onCompleteNewProfile,
  onRecoverProfile,
}) => {
  const [tab, setTab] = useState<'new' | 'recover'>('new');
  const [username, setUsername] = useState(defaultUsername || 'Striker09');
  const [dob, setDob] = useState('2004-06-15');
  const [authProvider, setAuthProvider] = useState<AuthProvider>('google');
  const [linkedEmail, setLinkedEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Account recovery state
  const [recoveryQuery, setRecoveryQuery] = useState('');
  const [recovering, setRecovering] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  const age = useMemo(() => calculateAgeFromDob(dob), [dob]);
  const maxAllowedDate = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 13);
    return d.toISOString().slice(0, 10);
  }, []);

  const handleSubmitSetup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = username.trim().slice(0, 18);
    if (!cleanName || cleanName.length < 2) {
      setFormError('Please enter a manager name (at least 2 characters).');
      return;
    }
    if (age === null) {
      setFormError('Please select a valid date of birth.');
      return;
    }
    if (age < 13) {
      setFormError('You must be at least 13 years old to register a club.');
      return;
    }
    if ((authProvider === 'google' || authProvider === 'facebook') && linkedEmail.trim()) {
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(linkedEmail.trim());
      if (!emailOk) {
        setFormError('Please enter a valid email address for account linking.');
        return;
      }
    }

    setFormError(null);
    onCompleteNewProfile({
      username: cleanName,
      dob,
      authProvider,
      linkedEmail:
        authProvider === 'guest'
          ? undefined
          : linkedEmail.trim() || `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '')}@${authProvider}.club`,
    });
  };

  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = recoveryQuery.trim();
    if (!q) {
      setRecoveryError('Enter your Player ID (e.g. mgr_...) or linked email.');
      return;
    }
    setRecovering(true);
    setRecoveryError(null);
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
        setRecoveryError(data.error ?? 'No saved club found for that ID or email.');
        setRecovering(false);
        return;
      }
      onRecoverProfile({
        ...data.profile,
        onboardingComplete: true,
      });
    } catch {
      setRecoveryError('Unable to reach server right now. Check connection or start a club.');
      setRecovering(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex h-[100dvh] w-[100dvw] flex-col overflow-y-auto bg-[#040B16] p-3 sm:p-6 text-slate-100 safe-area-shell">
      {/* Ambient eFootball style stadium gradient */}
      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.18)_0%,rgba(6,17,34,0.88)_55%,#02060D_100%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto my-auto w-full max-w-xl rounded-3xl border border-cyan-400/35 bg-[#061222]/96 p-4 sm:p-7 shadow-[0_28px_90px_rgba(0,0,0,0.85)]">
        {/* Club Branding Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5">
            <AfootballLogoMark size={36} />
            <div>
              <p className="font-mono-tabular text-[10px] font-bold tracking-[0.26em] text-cyan-300 uppercase">
                Club Registration
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-none">
                AFOOTBALL CLUB SETUP
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#040A15] p-1">
            <button
              type="button"
              onClick={() => setTab('new')}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold uppercase transition-colors ${
                tab === 'new' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              New Club
            </button>
            <button
              type="button"
              onClick={() => setTab('recover')}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold uppercase transition-colors ${
                tab === 'recover' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Recover ID
            </button>
          </div>
        </div>

        {tab === 'new' ? (
          <form onSubmit={handleSubmitSetup} className="mt-4 space-y-4">
            {/* Step 1: Club Manager Name + Age Verification */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="setup-username"
                  className="block text-[11px] font-bold tracking-wider text-slate-300 uppercase"
                >
                  Manager Name
                </label>
                <div className="relative mt-1.5">
                  <UserCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300" />
                  <input
                    id="setup-username"
                    type="text"
                    maxLength={18}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter manager name"
                    className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#0A182D] pl-9 pr-3 text-sm font-bold text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="setup-dob"
                  className="flex items-center justify-between text-[11px] font-bold tracking-wider text-slate-300 uppercase"
                >
                  <span>Date of Birth (13+)</span>
                  {age !== null && (
                    <span
                      className={`font-mono-tabular ${
                        age >= 13 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      Age {age}
                    </span>
                  )}
                </label>
                <div className="relative mt-1.5">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300" />
                  <input
                    id="setup-dob"
                    type="date"
                    max={maxAllowedDate}
                    min="1930-01-01"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#0A182D] pl-9 pr-3 text-sm font-bold text-white focus:border-cyan-400 focus:outline-none [color-scheme:dark]"
                  />
                </div>
              </div>
            </div>

            {/* Step 2: Account Binding */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold tracking-wider text-slate-300 uppercase">
                Link Account for Cross-Session Recovery
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'google', label: 'Google Account', badge: 'G' },
                    { id: 'facebook', label: 'Facebook', badge: 'f' },
                    { id: 'guest', label: 'Guest Club', badge: '★' },
                  ] as const
                ).map((opt) => {
                  const active = authProvider === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAuthProvider(opt.id)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-all ${
                        active
                          ? 'border-cyan-400 bg-[#0D2342] text-white shadow-[0_0_18px_rgba(34,211,238,0.28)]'
                          : 'border-white/12 bg-[#091526] text-slate-300 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-black ${
                          opt.id === 'google'
                            ? 'bg-white text-slate-950'
                            : opt.id === 'facebook'
                              ? 'bg-blue-600 text-white'
                              : 'bg-emerald-500 text-slate-950'
                        }`}
                      >
                        {opt.badge}
                      </span>
                      <span className="text-[11px] font-extrabold leading-tight">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {authProvider !== 'guest' && (
                <div className="relative pt-1">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 pt-0.5 text-slate-400" />
                  <input
                    type="email"
                    value={linkedEmail}
                    onChange={(e) => setLinkedEmail(e.target.value)}
                    placeholder={`Recovery email for ${
                      authProvider === 'google' ? 'Google' : 'Facebook'
                    } (optional)`}
                    className="min-h-[40px] w-full rounded-xl border border-white/15 bg-[#0A182D] pl-9 pr-3 text-xs font-semibold text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {formError && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs font-bold text-rose-200">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 px-6 py-3 font-display text-lg font-extrabold tracking-wide text-slate-950 uppercase shadow-[0_0_28px_rgba(34,211,238,0.45)] transition-all hover:brightness-110 active:scale-[0.99]"
            >
              <ShieldCheck className="h-5 w-5" />
              <span>Enter Stadium</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleRecover} className="mt-4 space-y-4">
            <div className="rounded-2xl border border-cyan-400/20 bg-[#091628] p-4 space-y-2">
              <p className="text-xs font-bold text-cyan-300 uppercase">
                Restore Your Existing Squad, Coins &amp; Signed Players
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                Enter your Club Player ID (shown in Manager Profile) or linked Google / Facebook
                recovery email to restore your saved club.
              </p>
            </div>

            <div>
              <label
                htmlFor="recover-query"
                className="block text-[11px] font-bold tracking-wider text-slate-300 uppercase"
              >
                Player ID or Linked Email
              </label>
              <div className="relative mt-1.5">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300" />
                <input
                  id="recover-query"
                  type="text"
                  value={recoveryQuery}
                  onChange={(e) => setRecoveryQuery(e.target.value)}
                  placeholder="mgr_a1b2c3d4e5f6 or player@email.com"
                  className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0A182D] pl-9 pr-3 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {recoveryError && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs font-bold text-rose-200">
                {recoveryError}
              </p>
            )}

            <button
              type="submit"
              disabled={recovering}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-600 px-6 py-3 font-display text-lg font-extrabold tracking-wide text-white uppercase shadow-lg hover:brightness-110 disabled:opacity-50"
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>{recovering ? 'Searching Club Database...' : 'Restore Club Data'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
