import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [showDetails, setShowDetails] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Loading GB STUDY hub...');

  useEffect(() => {
    const t0 = setTimeout(() => {
      setShowDetails(true);
      setProgress(22);
    }, 350);
    const t1 = setTimeout(() => setProgress(62), 700);
    const t2 = setTimeout(() => setProgress(92), 1200);
    const t3 = setTimeout(() => {
      setProgress(100);
      setStatusText('Ready');
    }, 1650);
    const t4 = setTimeout(() => {
      onComplete();
    }, 2150);

    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onComplete]);

  return (
    <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-6 text-center select-none">
      {/* Ambient Halo Ring + App Icon (matching 00:00 -> 00:01) */}
      <div className="relative mb-6 flex items-center justify-center">
        <div
          className={`absolute h-56 w-56 rounded-full blur-2xl transition-opacity duration-500 ${
            showDetails ? 'opacity-85' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(251,146,60,0.22) 0%, rgba(16,185,129,0.28) 42%, rgba(56,189,248,0.18) 70%, transparent 100%)',
          }}
        />
        <div className="relative h-36 w-36 overflow-hidden rounded-[32px] border border-white/15 bg-[#060913] shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
          <img
            src="/gb-study-icon.png"
            alt="GB STUDY"
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>

      {/* Fade-in Brand Title, Pill & Progress Bar */}
      <div
        className={`flex flex-col items-center transition-all duration-500 ${
          showDetails ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`}
      >
        <h1 className="font-display text-[34px] font-extrabold tracking-tight leading-none">
          <span className="text-white">GB </span>
          <span className="text-[#4f9cf9]">STUDY</span>
        </h1>

        <div className="mt-4 inline-flex items-center rounded-full border border-white/12 bg-[#111623]/90 px-5 py-1.5 backdrop-blur-md">
          <span className="text-[11px] font-bold tracking-[0.2em] uppercase">
            <span className="text-white">GB </span>
            <span className="text-[#38bdf8]">FREE STUDY</span>
          </span>
        </div>

        {/* Progress Bar */}
        <div className="mt-10 w-56">
          <div className="h-[5px] w-full overflow-hidden rounded-full bg-[#1a2234]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#22d3ee] via-[#38bdf8] to-[#60a5fa] transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-3 text-xs font-medium text-slate-400">{statusText}</p>
        </div>
      </div>
    </div>
  );
};
