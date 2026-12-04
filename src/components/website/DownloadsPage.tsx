import React, { useState } from 'react';
import { Download, Smartphone, Apple, Monitor, Play, FileCode, FolderArchive } from 'lucide-react';
import { VERSION_NAME, VERSION_CODE } from '../../version';
import { AgeVerificationModal } from '../AgeVerificationModal';
import { PWAInstallButton } from '../PWAInstallBanner';

interface DownloadsPageProps {
  onPlayNow: () => void;
}

export const DownloadsPage: React.FC<DownloadsPageProps> = ({ onPlayNow }) => {
  const [showAgeModal, setShowAgeModal] = useState(false);

  return (
    <div className="py-12 lg:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      {/* Header */}
      <div className="max-w-3xl space-y-3">
        <div className="text-xs font-mono-num uppercase tracking-[0.2em] text-amber-400">
          Release v{VERSION_NAME} · Build {VERSION_CODE}
        </div>
        <h1 className="text-[clamp(2rem,3.5vw,2.75rem)] font-extrabold text-white font-display tracking-tight leading-tight">
          Install App &amp; Developer Kits
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Install Elderglen directly as a standalone offline-capable app on Chrome, Android, and iPhone/iPad, or download compilable source kits for Android Studio and Xcode.
        </p>
      </div>

      {/* Platform Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chrome / PC & Universal App Install */}
        <div className="pro-surface-accent rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Monitor className="w-6 h-6 text-amber-400 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-white">Standalone App (PC &amp; Mobile)</h2>
                  <div className="text-xs text-amber-300/90 font-mono-num uppercase">
                    Instant Install · Fullscreen WebGL + Offline Cache
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono-num uppercase tracking-wider text-amber-400">
                Recommended
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Install directly onto Windows, macOS, Android, or iOS without package-installer errors, or grab the live-linked Chrome HTML launcher.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-4 border-t border-white/10">
            <PWAInstallButton
              alwaysShowGuide
              label="Install App Now"
              className="flex-1 min-h-[46px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            />
            <button
              type="button"
              onClick={onPlayNow}
              className="min-h-[46px] px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white border border-white/15 font-semibold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current text-amber-400 shrink-0" />
              <span>Play Now</span>
            </button>
            <a
              href="/downloads/elderglen-chrome-web-app.html"
              download="elderglen-chrome-web-app.html"
              className="min-h-[46px] px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <FileCode className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Launcher (.html)</span>
            </a>
          </div>
        </div>

        {/* Apple iOS & Xcode Source Kit */}
        <div className="pro-surface rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Apple className="w-6 h-6 text-sky-400 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-white">Apple iOS &amp; iPadOS</h2>
                  <div className="text-xs text-slate-400 font-mono-num uppercase">
                    Home Screen App + Xcode SwiftUI Kit (.zip)
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono-num uppercase tracking-wider text-sky-300">
                iOS 15+
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Players can add directly from iOS Safari with zero signing issues. Developers can download the SwiftUI + WKWebView Xcode kit to archive signed builds.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/[0.08]">
            <a
              href="/downloads/elderglen-ios-xcode-kit.zip"
              download="elderglen-ios-xcode-kit.zip"
              className="flex-1 min-h-[46px] px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-sky-300 border border-sky-500/35 font-semibold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <FolderArchive className="w-4 h-4 shrink-0" />
              <span>Xcode iOS Kit (.zip)</span>
            </a>
          </div>
        </div>

        {/* Android Studio Kit - PG-13 Citadel Edition */}
        <div className="pro-surface rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Smartphone className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-white">Android · Citadel Edition</h2>
                  <div className="text-xs text-slate-400 font-mono-num uppercase">
                    Android Studio Gradle Project (.zip)
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono-num uppercase tracking-wider text-emerald-400">
                PG-13
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Ready-to-compile Android Studio Gradle project (`MainActivity`, `AndroidManifest.xml`, Citadel config) for building signed `.apk` or `.aab` Play bundles.
            </p>
          </div>

          <div className="pt-4 border-t border-white/[0.08]">
            <a
              href="/downloads/elderglen-android-pg13-studio-kit.zip"
              download="elderglen-android-pg13-studio-kit.zip"
              className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/35 font-semibold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Citadel Android Studio Kit (.zip)</span>
            </a>
          </div>
        </div>

        {/* Android Studio Kit - 18+ Frontier Edition */}
        <div className="pro-surface rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Smartphone className="w-6 h-6 text-rose-400 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-white">Android · Frontier Edition</h2>
                  <div className="text-xs text-slate-400 font-mono-num uppercase">
                    Mature Shaders &amp; Uncensored Dialogue Kit (.zip)
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono-num uppercase tracking-wider text-rose-400">
                18+ Mature
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Identical Gradle codebase and mechanics paired with Frontier mature shaders &amp; dialogue config. Requires 18+ age verification before download.
            </p>
          </div>

          <div className="pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setShowAgeModal(true)}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-300 border border-rose-500/35 font-semibold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Frontier Android Studio Kit (18+)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Honest Install Guidance */}
      <div className="pro-surface rounded-xl p-5 text-xs sm:text-sm text-slate-300 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <span>
          <strong className="text-white">Playing on Phone Today?</strong> Use{' '}
          <strong className="text-amber-300">Install App Now</strong> (Chrome Android or Safari Add to Home Screen). Native mobile source kits compile cleanly in Android Studio / Xcode.
        </span>
        <span className="font-mono-num text-amber-300/90 shrink-0">
          Standalone Mode Enabled · Offline Ready
        </span>
      </div>

      {showAgeModal && (
        <AgeVerificationModal
          onClose={() => setShowAgeModal(false)}
          onSelectPg13Instead={() => {
            const link = document.createElement('a');
            link.href = '/downloads/elderglen-android-pg13-studio-kit.zip';
            link.download = 'elderglen-android-pg13-studio-kit.zip';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }}
        />
      )}
    </div>
  );
};
