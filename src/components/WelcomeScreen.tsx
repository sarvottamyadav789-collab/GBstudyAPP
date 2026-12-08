import React, { useState } from 'react';
import { ArrowRight, Lock, User } from 'lucide-react';

interface WelcomeScreenProps {
  onContinue: (name: string) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onContinue }) => {
  const [name, setName] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter your full name');
      return;
    }
    setError('');
    setIsSubmitting(true);
    setTimeout(() => {
      onContinue(trimmed);
    }, 450);
  };

  return (
    <div className="relative z-10 flex min-h-dvh items-center justify-center px-4 py-8">
      <div className="w-full max-w-[375px] rounded-[28px] border border-white/10 bg-[#0d1320]/95 p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl">
        {/* Top Icon + Brand */}
        <div className="flex flex-col items-center text-center">
          <div className="h-[72px] w-[72px] overflow-hidden rounded-[20px] border border-white/15 bg-[#060913] shadow-lg">
            <img
              src="/gb-study-icon.png"
              alt="GB STUDY"
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>

          <h1 className="mt-4 font-display text-[28px] font-extrabold tracking-tight leading-none">
            <span className="text-white">GB </span>
            <span className="text-[#4f9cf9]">STUDY</span>
          </h1>

          <div className="mt-3 inline-flex items-center rounded-full border border-white/10 bg-white/[0.06] px-4 py-1">
            <span className="text-[10px] font-bold tracking-[0.2em] uppercase">
              <span className="text-white">GB </span>
              <span className="text-[#38bdf8]">FREE STUDY</span>
            </span>
          </div>

          <h2 className="mt-5 font-display text-[19px] font-bold text-white">Welcome Student</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">
            Enter your name to unlock all study platforms, live posts, and updates.
          </p>
        </div>

        {/* Form with Material Outlined Notched Label (exact match to 00:07 - 00:12) */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="relative pt-1">
            <label
              htmlFor="student-name"
              className={`absolute left-3.5 -top-1.5 z-10 bg-[#0d1320] px-1.5 text-[11px] font-semibold transition-colors ${
                isFocused ? 'text-[#38bdf8]' : 'text-slate-400'
              }`}
            >
              Enter Your Full Name
            </label>
            <div
              className={`flex items-center gap-3 rounded-2xl border bg-[#070b14] px-4 py-3.5 transition-colors ${
                isFocused ? 'border-[#38bdf8]' : 'border-white/15'
              }`}
            >
              <User
                className={`h-4 w-4 shrink-0 transition-colors ${
                  isFocused ? 'text-[#38bdf8]' : 'text-slate-400'
                }`}
              />
              <input
                id="student-name"
                type="text"
                value={name}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder={isFocused ? 'e.g. Aarav Sharma' : 'Enter Your Full Name'}
                autoComplete="name"
                className="w-full bg-transparent text-sm font-medium text-white placeholder:text-slate-400/80 focus:outline-none"
              />
            </div>
            {error && <p className="mt-1.5 ml-1 text-xs text-rose-400">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5eead4] via-[#38bdf8] to-[#818cf8] px-5 text-sm font-bold text-[#050814] shadow-[0_8px_24px_rgba(56,189,248,0.28)] transition-transform active:scale-[0.98] disabled:opacity-90 cursor-pointer"
          >
            {isSubmitting ? (
              <span className="h-5 w-5 rounded-full border-2 border-[#050814] border-t-transparent animate-spin" />
            ) : (
              <>
                <span>Continue to Platform Hub</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* Security Note (matching 00:07 2-line alignment) */}
        <div className="mt-5 flex items-center justify-center gap-2.5 px-2 text-center text-[11px] leading-snug text-slate-400">
          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span>AES-256 encrypted local profile · Direct secure access</span>
        </div>
      </div>
    </div>
  );
};
