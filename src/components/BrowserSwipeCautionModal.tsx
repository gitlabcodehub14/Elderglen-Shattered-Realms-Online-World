import React from 'react';
import { AlertTriangle, Maximize2, ArrowLeft, Check } from 'lucide-react';

interface BrowserSwipeCautionModalProps {
  onDismiss: () => void;
  onExitToWebsite: () => void;
}

export const BrowserSwipeCautionModal: React.FC<BrowserSwipeCautionModalProps> = ({
  onDismiss,
  onExitToWebsite,
}) => {
  const handleRequestFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fullscreen may be restricted by browser settings
    }
    onDismiss();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md pointer-events-auto animate-fade-in">
      <div className="w-full max-w-md rounded-xl bg-[#070a0f] border border-amber-500/40 shadow-2xl p-6 space-y-5">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          <h2 className="text-lg font-bold text-white font-display">
            Browser Play Notice
          </h2>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">
          Swiping down from the very top edge of the browser triggers page refresh and restarts your session. Launch in Fullscreen to lock browser gestures.
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handleRequestFullscreen}
            className="flex-1 min-h-[44px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
          >
            <Maximize2 className="w-4 h-4 shrink-0" />
            <span>Fullscreen &amp; Play</span>
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-white/15 font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Continue</span>
          </button>
        </div>

        <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-slate-400">
          <button
            type="button"
            onClick={onExitToWebsite}
            className="flex items-center gap-1.5 hover:text-amber-300 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Portal</span>
          </button>
          <span className="font-mono-num">Local Auto-Save Active</span>
        </div>
      </div>
    </div>
  );
};
