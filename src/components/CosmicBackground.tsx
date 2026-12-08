import React from 'react';

const STARS = [
  { top: '6%', left: '14%', size: 2, delay: '0s' },
  { top: '12%', left: '78%', size: 2.5, delay: '0.7s' },
  { top: '18%', left: '34%', size: 1.5, delay: '1.4s' },
  { top: '24%', left: '91%', size: 2, delay: '2.1s' },
  { top: '31%', left: '8%', size: 2, delay: '0.4s' },
  { top: '38%', left: '63%', size: 1.5, delay: '1.8s' },
  { top: '47%', left: '22%', size: 2.5, delay: '2.6s' },
  { top: '53%', left: '84%', size: 2, delay: '0.9s' },
  { top: '61%', left: '46%', size: 1.5, delay: '1.2s' },
  { top: '68%', left: '12%', size: 2, delay: '2.9s' },
  { top: '74%', left: '72%', size: 2.5, delay: '0.3s' },
  { top: '82%', left: '29%', size: 1.5, delay: '1.7s' },
  { top: '88%', left: '88%', size: 2, delay: '2.2s' },
  { top: '94%', left: '54%', size: 2, delay: '1.1s' },
];

export const CosmicBackground: React.FC<{ intenseGlow?: boolean }> = ({ intenseGlow = false }) => {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[#060913] z-0" aria-hidden="true">
      {/* Top-right subtle radial cyan glow */}
      <div
        className="absolute -top-24 -right-24 h-96 w-96 rounded-full blur-[110px]"
        style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.14) 0%, rgba(16,185,129,0.04) 50%, transparent 75%)' }}
      />
      {/* Center ambient glow for splash/welcome */}
      {intenseGlow && (
        <div
          className="absolute top-[30%] left-1/2 -translate-x-1/2 -translate-y-1/2 h-80 w-80 rounded-full blur-[80px]"
          style={{
            background:
              'radial-gradient(circle, rgba(251,146,60,0.16) 0%, rgba(16,185,129,0.18) 45%, rgba(56,189,248,0.08) 70%, transparent 100%)',
          }}
        />
      )}
      {/* Bottom-left soft blue glow */}
      <div
        className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full blur-[120px]"
        style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)' }}
      />

      {/* Twinkling background dots */}
      {STARS.map((star, idx) => (
        <span
          key={idx}
          className="animate-twinkle absolute rounded-full bg-slate-200/70"
          style={{
            top: star.top,
            left: star.left,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDelay: star.delay,
          }}
        />
      ))}
    </div>
  );
};
