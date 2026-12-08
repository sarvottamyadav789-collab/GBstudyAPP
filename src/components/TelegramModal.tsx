import React from 'react';
import { Send } from 'lucide-react';
import { AppConfig } from '../types';

interface TelegramModalProps {
  isOpen: boolean;
  onClose: () => void;
  appConfig: AppConfig;
}

export const TelegramModal: React.FC<TelegramModalProps> = ({ isOpen, onClose, appConfig }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="telegram-modal-title"
    >
      <div className="w-full max-w-[340px] rounded-[26px] border border-white/12 bg-[#111827]/96 p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
        {/* Top Telegram Icon */}
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-cyan-500/25 bg-[#15283a]">
          <Send className="h-6 w-6 text-[#38bdf8] -translate-x-0.5 translate-y-0.5" />
        </div>

        {/* Title */}
        <h3 id="telegram-modal-title" className="mt-4 font-display text-xl font-bold text-white">
          {appConfig.telegramTitle}
        </h3>

        {/* Description */}
        <p className="mt-2.5 text-[13px] leading-relaxed text-slate-400">
          {appConfig.telegramDescription}
        </p>

        {/* Actions */}
        <div className="mt-6 space-y-2.5">
          <a
            href={appConfig.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="flex h-[48px] w-full items-center justify-center rounded-2xl bg-gradient-to-r from-[#38bdf8] to-[#818cf8] text-sm font-bold text-[#050814] shadow-[0_8px_24px_rgba(56,189,248,0.28)] transition-transform active:scale-[0.98]"
          >
            Join Telegram Channel
          </a>

          <button
            type="button"
            onClick={onClose}
            className="flex h-[46px] w-full items-center justify-center rounded-2xl bg-white/[0.06] text-sm font-semibold text-slate-300 transition-colors hover:bg-white/[0.1] active:scale-[0.98] cursor-pointer"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
};
