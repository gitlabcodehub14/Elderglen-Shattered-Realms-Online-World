import React, { useEffect, useState } from 'react';
import { Compass, Sparkles, Wifi, Shield, ArrowRight } from 'lucide-react';

export interface GameLoadingOverlayProps {
  isBootstrapping: boolean;
  stage: string;
  progress: number;
  isOnlineMode?: boolean;
  onForceContinue?: () => void;
}

const GAMEPLAY_TIPS = [
  'Equip Meridian Binding Prisms to capture wild beasts and bond them as Spirit-Kin companions.',
  'Travel without loading screens across Sunhaven Bastion, Whispering Canopy, and Frostspire Ridge.',
  'World Bosses feature synchronized health pools across all adventurers in your realm room.',
  'Defeating enemies yields crafting materials to forge stronger greatswords, bows, and armor.',
  'Toggle Offline Solo mode in Settings anytime for private single-player adventures.',
  'Guild vaults let you and your clan deposit and withdraw shared resources safely.',
];

export const GameLoadingOverlay: React.FC<GameLoadingOverlayProps> = ({
  isBootstrapping,
  stage,
  progress,
  isOnlineMode = true,
  onForceContinue,
}) => {
  const [tipIndex, setTipIndex] = useState(0);
  const [showTimeoutSkip, setShowTimeoutSkip] = useState(false);

  useEffect(() => {
    if (!isBootstrapping) {
      setShowTimeoutSkip(false);
      return;
    }
    const tipInterval = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % GAMEPLAY_TIPS.length);
    }, 2800);

    // Provide a fail-safe skip button if bootstrapping exceeds 4 seconds
    const timeoutTimer = window.setTimeout(() => {
      setShowTimeoutSkip(true);
    }, 4000);

    return () => {
      window.clearInterval(tipInterval);
      window.clearTimeout(timeoutTimer);
    };
  }, [isBootstrapping]);

  if (!isBootstrapping) {
    return null;
  }

  const clampedProgress = Math.min(100, Math.max(0, Math.round(progress)));

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between p-6 sm:p-10 bg-[#070a0f] text-white select-none animate-fade-in pointer-events-auto"
      role="status"
      aria-live="polite"
      aria-label="Loading Realm Resources"
    >
      {/* Background ambient lighting */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl animate-pulse delay-1000" />
      </div>

      {/* Top Header branding */}
      <div className="relative z-10 w-full max-w-xl flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2 font-semibold tracking-wider uppercase">
          <Compass className="w-4 h-4 text-amber-400 animate-spin-slow" />
          <span>Elderglen Engine</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono-num">
          {isOnlineMode ? (
            <>
              <Wifi className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-300">Online Realm</span>
            </>
          ) : (
            <>
              <Shield className="w-3 h-3 text-amber-400" />
              <span className="text-amber-300">Offline Solo</span>
            </>
          )}
        </div>
      </div>

      {/* Center Crystalline Emblem & Progress Display */}
      <div className="relative z-10 w-full max-w-md my-auto flex flex-col items-center text-center space-y-6">
        {/* Animated Diamond Emblem */}
        <div className="relative w-20 h-20 flex items-center justify-center">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-amber-500/20 to-sky-500/20 rotate-45 animate-pulse" />
          <svg viewBox="0 0 48 48" className="w-14 h-14 drop-shadow-[0_0_16px_rgba(245,158,11,0.5)]">
            <polygon points="24,4 40,24 24,44 8,24" fill="#38bdf8" opacity="0.85" />
            <polygon points="24,12 34,24 24,36 14,24" fill="#f59e0b" />
            <polygon points="24,18 29,24 24,30 19,24" fill="#070a0f" opacity="0.4" />
          </svg>
        </div>

        {/* Title */}
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-widest font-display bg-gradient-to-r from-amber-200 via-amber-400 to-sky-400 bg-clip-text text-transparent">
            ELDERGLEN
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-400 tracking-[0.25em] uppercase font-mono-num">
            Shattered Realms —— Online World
          </p>
        </div>

        {/* Progress Bar & Current Stage */}
        <div className="w-full space-y-2.5 pt-2">
          <div className="flex items-center justify-between text-xs font-mono-num">
            <span className="text-slate-200 font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>{stage}</span>
            </span>
            <span className="text-amber-400 font-bold">{clampedProgress}%</span>
          </div>

          {/* Glowing Track */}
          <div className="w-full h-2 rounded-full bg-slate-900 border border-white/10 overflow-hidden p-[1px]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-sky-400 transition-all duration-300 ease-out shadow-[0_0_12px_rgba(245,158,11,0.6)]"
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
        </div>

        {/* Fail-Safe Button if loading takes longer */}
        {showTimeoutSkip && onForceContinue && (
          <button
            type="button"
            onClick={onForceContinue}
            className="mt-2 px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors shadow-lg animate-fade-in"
          >
            <span>Enter Realm Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Rotating Gameplay Tip */}
      <div className="relative z-10 w-full max-w-lg text-center p-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-slate-300 leading-relaxed min-h-[58px] flex items-center justify-center">
        <p key={tipIndex} className="animate-fade-in">
          <strong className="text-amber-300 font-semibold mr-1.5">Tip:</strong>
          {GAMEPLAY_TIPS[tipIndex]}
        </p>
      </div>
    </div>
  );
};
