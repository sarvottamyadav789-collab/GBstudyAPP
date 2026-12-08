import React, { useEffect, useState } from 'react';
import { CarouselBannerItem } from '../types';

interface PromoBannerCarouselProps {
  banners?: CarouselBannerItem[];
  telegramUrl?: string;
}

export const PromoBannerCarousel: React.FC<PromoBannerCarouselProps> = ({
  banners = [],
  telegramUrl = 'https://t.me/GBFreestudy',
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const hasCustomBanners = banners.length > 0;
  const totalSlides = hasCustomBanners ? banners.length : 2;

  useEffect(() => {
    setActiveSlide((prev) => (prev >= totalSlides ? 0 : prev));
  }, [totalSlides]);

  useEffect(() => {
    if (totalSlides <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % totalSlides);
    }, 4500);
    return () => clearInterval(timer);
  }, [totalSlides]);

  return (
    <div className="w-full">
      <div className="relative overflow-hidden rounded-[22px] border border-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeSlide * 100}%)` }}
        >
          {hasCustomBanners ? (
            banners.map((banner) => {
              const content = (
                <div className="relative aspect-video w-full overflow-hidden bg-[#090d18]">
                  <img
                    src={banner.imageUrl}
                    alt={banner.title || 'GB STUDY Banner'}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  {banner.title && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-4 pb-2.5 pt-6">
                      <p className="truncate font-display text-xs font-bold text-white">
                        {banner.title}
                      </p>
                    </div>
                  )}
                </div>
              );

              return banner.linkUrl ? (
                <a
                  key={banner.id}
                  href={banner.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-full block"
                >
                  {content}
                </a>
              ) : (
                <div key={banner.id} className="min-w-full">
                  {content}
                </div>
              );
            })
          ) : (
            <>
              {/* Slide 1: Default 1000 Subscribers Celebration Banner */}
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="relative flex min-w-full items-center justify-between gap-3 bg-[#09090d] px-4 py-3.5"
              >
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at 68% 45%, rgba(234,88,12,0.34), transparent 58%), radial-gradient(circle at 18% 50%, rgba(56,189,248,0.16), transparent 50%)',
                  }}
                />
                <span className="pointer-events-none absolute right-6 top-2.5 text-[10px] opacity-80">
                  ✨
                </span>
                <span className="pointer-events-none absolute right-3 bottom-3 text-[10px] opacity-80">
                  🎉
                </span>

                <div className="relative z-10 flex shrink-0 flex-col items-center">
                  <div className="h-[68px] w-[68px] overflow-hidden rounded-2xl border-2 border-cyan-400/60 bg-[#060913] shadow-[0_6px_18px_rgba(0,0,0,0.6)]">
                    <img
                      src="/gb-study-icon.png"
                      alt="GB STUDY"
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <span className="mt-1 text-[9px] font-extrabold tracking-widest text-white uppercase">
                    GB STUDY
                  </span>
                </div>

                <div className="relative z-10 flex-1 text-center">
                  <div className="mx-auto inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-0.5 text-[9px] font-extrabold text-white shadow">
                    <span>▶</span>
                    <span>GB STUDY</span>
                  </div>

                  <div className="mt-0.5 flex items-baseline justify-center gap-1.5 leading-none">
                    <span className="font-display text-[36px] font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(249,115,22,0.5)]">
                      1000
                    </span>
                  </div>
                  <p className="font-display text-sm font-black tracking-wide text-amber-400 uppercase leading-none">
                    SUBSCRIBERS
                  </p>
                  <p className="mt-1 text-[11px] font-extrabold tracking-wide text-white uppercase">
                    THANK YOU ❤️🥰
                  </p>
                  <p className="text-[9px] font-bold tracking-wider text-amber-200/90 uppercase">
                    FOR YOUR LOVE &amp; SUPPORT
                  </p>
                </div>
              </a>

              {/* Slide 2: Official Telegram Channel Banner */}
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="relative flex min-w-full items-center justify-between gap-3 bg-gradient-to-r from-[#071020] via-[#0d1f3a] to-[#0a1326] px-4 py-3.5"
              >
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at 75% 50%, rgba(56,189,248,0.26), transparent 60%)',
                  }}
                />

                <div className="relative z-10 flex shrink-0 flex-col items-center">
                  <div className="h-[68px] w-[68px] overflow-hidden rounded-2xl border-2 border-cyan-400/60 bg-[#060913] shadow-lg">
                    <img
                      src="/gb-study-icon.png"
                      alt="GB STUDY"
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <span className="mt-1 text-[9px] font-extrabold tracking-widest text-cyan-300 uppercase">
                    GB STUDY
                  </span>
                </div>

                <div className="relative z-10 flex-1 text-center">
                  <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-500/20 px-2.5 py-0.5 text-[9px] font-bold tracking-wider text-cyan-300 uppercase">
                    @GBFreestudy
                  </span>
                  <h3 className="mt-1 font-display text-xl font-black tracking-tight text-white">
                    200+ FREE BATCHES
                  </h3>
                  <p className="mt-0.5 text-[11px] font-semibold text-cyan-200">
                    PW · Careerwill · RWA · Disha · ALLEN
                  </p>
                  <p className="mt-0.5 text-[9px] font-medium tracking-wider text-slate-300 uppercase">
                    TAP TO JOIN OFFICIAL TELEGRAM
                  </p>
                </div>
              </a>
            </>
          )}
        </div>
      </div>

      {/* Carousel Dots */}
      {totalSlides > 1 && (
        <div className="mt-2.5 flex items-center justify-center gap-1.5">
          {Array.from({ length: totalSlides }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Show banner ${idx + 1}`}
              onClick={() => setActiveSlide(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                activeSlide === idx ? 'w-5 bg-[#38bdf8]' : 'w-1.5 bg-slate-600'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};
