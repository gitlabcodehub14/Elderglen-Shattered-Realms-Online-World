import React, { useEffect, useState } from 'react';
import { Download, CheckCircle2, Smartphone, Monitor, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-lg pointer-events-none">
      <span className="h-2 w-2 rounded-full bg-slate-950 animate-pulse" />
      <span>Offline Mode — Cached game data active</span>
    </div>
  );
};

interface PWAInstallButtonProps {
  alwaysShowGuide?: boolean;
  label?: string;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  alwaysShowGuide = false,
  label = 'Install App',
  className,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    if (!alwaysShowGuide) return null;
    return (
      <div className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Installed as Standalone App</span>
      </div>
    );
  }

  const baseClass =
    className ||
    'flex items-center gap-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuideModal(true);
    }
  };

  if (!isInstallable && !isIOS && !alwaysShowGuide) {
    return null;
  }

  return (
    <>
      <button type="button" onClick={handleClick} className={baseClass}>
        <Download className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span>{isIOS && !isInstallable ? 'Install on iOS' : label}</span>
      </button>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 pointer-events-auto backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-[#0b1019] border border-white/15 p-6 shadow-2xl space-y-4 text-left">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-white font-display">
                {isIOS ? 'Install on iPhone / iPad' : 'Install Standalone App'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg bg-slate-900 text-slate-300 hover:text-white border border-white/10 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
                <p>
                  1. Open this page in <strong className="text-white">Safari</strong> on your iPhone or iPad.
                </p>
                <p>
                  2. Tap the <strong className="text-white">Share</strong> button in the browser bar, then choose{' '}
                  <strong className="text-amber-300">Add to Home Screen</strong>.
                </p>
                <p className="text-xs text-slate-400">
                  Elderglen installs immediately to your Home Screen without AltStore errors or Apple Developer re-signing limits.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <div className="p-3 rounded-lg bg-slate-900/90 border border-white/10 flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block">Android (Chrome / Edge):</strong>
                    Open the browser menu (<span className="font-mono-num">⋮</span>) and tap{' '}
                    <strong className="text-amber-300">Install app</strong> or{' '}
                    <strong className="text-amber-300">Add to Home screen</strong>.
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-900/90 border border-white/10 flex items-start gap-2.5">
                  <Monitor className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block">Desktop (Chrome / Edge):</strong>
                    If viewing inside an embedded frame, open in a dedicated tab first, then click the{' '}
                    <strong className="text-amber-300">Install</strong> icon in the address bar.
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full min-h-[42px] rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
