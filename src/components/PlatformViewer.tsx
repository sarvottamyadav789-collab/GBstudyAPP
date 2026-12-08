import React, { useEffect, useState } from 'react';
import { PlatformItem } from '../types';
import { PlatformLogo } from './PlatformLogo';

interface PlatformViewerProps {
  platform: PlatformItem | null;
  onClose: () => void;
}

export const PlatformViewer: React.FC<PlatformViewerProps> = ({ platform, onClose }) => {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!platform) return;
    setIsLoading(true);
    const timer = setTimeout(() => setIsLoading(false), 750);

    // Push a history entry so device Back button exits fullscreen viewer cleanly
    window.history.pushState({ gbPlatformOpen: true }, '');
    const handlePopState = () => {
      onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [platform, onClose]);

  if (!platform) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#060913]">
      {isLoading ? (
        <div className="flex flex-1 flex-col items-center justify-center bg-[#060913] px-6">
          <div className="relative flex h-32 w-32 items-center justify-center">
            <div className="animate-spin-loader absolute inset-0 rounded-full border-[2.5px] border-cyan-400/15 border-t-[#38bdf8] border-r-[#38bdf8]" />
            <PlatformLogo
              logoType={platform.logoType}
              name={platform.name}
              iconUrl={platform.iconUrl}
              size="lg"
            />
          </div>
          <p className="mt-5 text-sm font-medium text-slate-400">Loading...</p>
        </div>
      ) : (
        <iframe
          src={platform.url}
          title={platform.name}
          className="h-full w-full flex-1 border-0 bg-white"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        />
      )}
    </div>
  );
};
