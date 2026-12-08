import React from 'react';
import { Clock, LayoutGrid, LogOut, RefreshCw, Send, Shield, User, X } from 'lucide-react';
import { UserProfile } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileModalProps {
  isOpen: boolean;
  user: UserProfile;
  telegramUrl: string;
  onClose: () => void;
  onRefresh: () => void;
  onLogout: () => void;
  onOpenAdmin: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  user,
  telegramUrl,
  onClose,
  onRefresh,
  onLogout,
  onOpenAdmin,
}) => {
  if (!isOpen) return null;

  const studyMinutes = Math.max(1, Math.floor(user.studySeconds / 60));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-name"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[355px] rounded-[28px] border border-white/12 bg-[#121622]/96 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.8)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-12 w-12 shrink-0 rounded-full bg-gradient-to-tr from-[#22d3ee] to-[#818cf8] p-[2px]">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-[#121622]">
                <User className="h-5 w-5 text-slate-200" />
              </div>
            </div>
            <div className="min-w-0">
              <h3 id="profile-modal-name" className="truncate font-display text-lg font-bold text-white">
                {user.name}
              </h3>
              <p className="truncate text-xs text-slate-400">{user.handle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Stats Grid */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/[0.06] bg-[#181e2c] p-4">
            <LayoutGrid className="h-4 w-4 text-[#38bdf8]" />
            <p className="mt-2.5 font-display text-xl font-bold tabular-nums text-white">
              {user.appsOpened}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">Apps Opened</p>
          </div>

          <div className="rounded-2xl border border-white/[0.06] bg-[#181e2c] p-4">
            <Clock className="h-4 w-4 text-[#818cf8]" />
            <p className="mt-2.5 font-display text-xl font-bold tabular-nums text-white">
              {studyMinutes}m
            </p>
            <p className="mt-0.5 text-xs text-slate-400">Study Time</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={onRefresh}
            className="flex h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#181e2c] text-sm font-semibold text-white transition-colors hover:bg-[#202738] active:scale-[0.98] cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 text-slate-300" />
            <span>Refresh Platforms &amp; Banners</span>
          </button>

          <PWAInstallButton />

          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#38bdf8] to-[#818cf8] text-sm font-bold text-[#050814] shadow-[0_6px_20px_rgba(56,189,248,0.25)] transition-transform active:scale-[0.98]"
          >
            <Send className="h-4 w-4" />
            <span>Join Official Telegram</span>
          </a>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="flex h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-cyan-500/25 bg-[#102036] text-sm font-semibold text-cyan-300 transition-colors hover:bg-[#152b47] active:scale-[0.98] cursor-pointer"
          >
            <Shield className="h-4 w-4" />
            <span>Admin Panel</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="flex h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/25 bg-[#28131d] text-sm font-semibold text-rose-400 transition-colors hover:bg-[#351826] active:scale-[0.98] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Switch Name / Logout</span>
          </button>
        </div>
      </div>
    </div>
  );
};
