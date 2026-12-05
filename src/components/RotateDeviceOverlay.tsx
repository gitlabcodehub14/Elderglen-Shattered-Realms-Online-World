import React, { useEffect, useState } from 'react';
import { Smartphone, RotateCw, AlertTriangle, ArrowRight } from 'lucide-react';

export function isScreenClippedOrCutOff(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window.innerWidth;
  const h = window.innerHeight;

  // Portrait orientation on mobile or small devices causes wide HUD controls (joystick, radar, abilities) to be cut off
  if (h > w) return true;

  // Narrow aspect ratio on small screens (< 768px with w/h < 1.18) causes HUD overlap
  if (w < 768 && w / h < 1.18) return true;

  return false;
}

export function useScreenClippingDetector() {
  const [isClipped, setIsClipped] = useState<boolean>(() => isScreenClippedOrCutOff());

  useEffect(() => {
    const handleCheck = () => {
      setIsClipped(isScreenClippedOrCutOff());
    };

    window.addEventListener('resize', handleCheck, { passive: true });
    window.addEventListener('orientationchange', handleCheck, { passive: true });

    const screenOrientation = window.screen?.orientation;
    if (screenOrientation && typeof screenOrientation.addEventListener === 'function') {
      screenOrientation.addEventListener('change', handleCheck);
    }

    // Double check after a short delay for mobile browsers adjusting viewport address bars
    const timeout = window.setTimeout(handleCheck, 300);

    return () => {
      window.removeEventListener('resize', handleCheck);
      window.removeEventListener('orientationchange', handleCheck);
      if (screenOrientation && typeof screenOrientation.removeEventListener === 'function') {
        screenOrientation.removeEventListener('change', handleCheck);
      }
      window.clearTimeout(timeout);
    };
  }, []);

  return isClipped;
}

interface RotateDeviceOverlayProps {
  onDismissOverride?: () => void;
  isLoadingPhase?: boolean;
}

export const RotateDeviceOverlay: React.FC<RotateDeviceOverlayProps> = ({
  onDismissOverride,
  isLoadingPhase = true,
}) => {
  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 bg-[#070a0f]/95 backdrop-blur-xl text-white select-none animate-fade-in pointer-events-auto"
      role="alertdialog"
      aria-live="assertive"
      aria-label="Rotate Device to Landscape"
    >
      {/* Background atmospheric energy glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-32 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl animate-pulse delay-700" />
      </div>

      <div className="relative z-10 w-full max-w-md flex flex-col items-center text-center space-y-6">
        {/* Animated Phone Rotation Graphic */}
        <div className="relative w-24 h-24 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-amber-500/10 border border-amber-500/20 animate-ping opacity-75" />
          <div className="relative flex items-center justify-center w-20 h-20 rounded-2xl bg-slate-900 border border-amber-500/40 shadow-[0_0_24px_rgba(245,158,11,0.25)]">
            {/* Phone Icon with 90-degree rotate animation */}
            <Smartphone className="w-10 h-10 text-amber-400 animate-bounce" />
            <RotateCw className="w-5 h-5 text-sky-400 absolute -top-1 -right-1 animate-spin" style={{ animationDuration: '4s' }} />
          </div>
        </div>

        {/* Warning Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono-num uppercase tracking-wider">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Screen Clipping Detected</span>
        </div>

        {/* Heading & Notice */}
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-white font-display tracking-tight">
            Please Rotate Your Device
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-sm mx-auto">
            Elderglen&apos;s 3D realm, touch joystick, ability bar, and radar minimap require <strong>landscape (horizontal)</strong> orientation to prevent the screen from being cut off.
          </p>
        </div>

        {/* Status notice */}
        <div className="w-full py-3 px-4 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-amber-200/90 flex items-center justify-center gap-2 font-mono-num">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
          <span>
            {isLoadingPhase
              ? 'Loading paused — Rotate horizontally to resume...'
              : 'Game paused — Rotate horizontally to continue play...'}
          </span>
        </div>

        {/* Desktop/Tablet window override button */}
        {onDismissOverride && (
          <button
            type="button"
            onClick={onDismissOverride}
            className="pt-2 text-xs text-slate-400 hover:text-slate-200 underline underline-offset-4 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>Continue anyway in current view</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
