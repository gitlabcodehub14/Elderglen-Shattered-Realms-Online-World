import React, { useState } from 'react';
import { AlertTriangle, Maximize2, ArrowLeft, Check, Sparkles } from 'lucide-react';

interface BrowserSwipeCautionModalProps {
  onDismiss: () => void;
  onExitToWebsite: () => void;
}

export const BrowserSwipeCautionModal: React.FC<BrowserSwipeCautionModalProps> = ({
  onDismiss,
  onExitToWebsite,
}) => {
  const [fullscreenEnabled, setFullscreenEnabled] = useState(false);

  const handleRequestFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setFullscreenEnabled(true);
      }
    } catch {
      // Fullscreen might be blocked by browser permissions, ignore
    }
    onDismiss();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md pointer-events-auto animate-fade-in">
      <div className="w-full max-w-lg rounded-2xl bg-[#0e1624] border border-amber-500/40 shadow-2xl p-6 sm:p-7 relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute -top-16 -right-16 w-36 h-36 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* Warning Badge & Icon */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider font-semibold text-amber-400 font-mono">
              Browser Play Notice · Touch &amp; Swipe Caution
            </div>
            <h3 className="text-lg font-bold text-white font-display">
              Caution: Top Screen Pull-To-Refresh
            </h3>
          </div>
        </div>

        {/* Caution Message Description */}
        <div className="space-y-3 text-sm text-slate-300 leading-relaxed bg-slate-900/80 rounded-xl p-4 border border-slate-800">
          <p>
            While playing in the browser, <strong>swiping down from the top of your viewable screen area will cause the page to be refreshed</strong> and your session will restart.
          </p>
          <p className="text-xs text-slate-400">
            To prevent accidental refreshes during combat or world exploration:
          </p>
          <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
            <li>Avoid dragging or swiping downward from the very top edge of the browser window.</li>
            <li>Use the <strong>Fullscreen</strong> option below to disable the browser navigation gestures entirely.</li>
            <li>Your character progress is autosaved to encrypted local storage every 30 seconds.</li>
          </ul>
        </div>

        {/* Action Controls */}
        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handleRequestFullscreen}
            className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all whitespace-nowrap"
          >
            <Maximize2 className="w-4 h-4" />
            <span>Enable Fullscreen &amp; Play</span>
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-medium text-xs flex items-center justify-center gap-2 cursor-pointer border border-slate-700 transition-colors whitespace-nowrap"
          >
            <Check className="w-4 h-4 text-emerald-400" />
            <span>I Understand · Play Now</span>
          </button>
        </div>

        {/* Exit back to website link */}
        <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <button
            type="button"
            onClick={onExitToWebsite}
            className="flex items-center gap-1.5 text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Portal Website</span>
          </button>
          <span className="flex items-center gap-1 text-[11px] text-slate-500">
            <Sparkles className="w-3 h-3 text-sky-400" />
            WebGL Hardware Accelerated
          </span>
        </div>
      </div>
    </div>
  );
};
