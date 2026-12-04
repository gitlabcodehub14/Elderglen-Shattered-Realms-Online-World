import React, { useState } from 'react';
import { Download, Smartphone, Apple, Monitor, Play, FileCode } from 'lucide-react';
import { VERSION_NAME, VERSION_CODE } from '../../version';
import { AgeVerificationModal } from '../AgeVerificationModal';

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
          Game Clients &amp; Downloads
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          All editions connect to shared multiplayer realms and support encrypted local saves (<span className="font-mono-num">.elderglen</span>).
        </p>
      </div>

      {/* Platform Editions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chrome / PC (Primary Instant Play) */}
        <div className="pro-surface-accent rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Monitor className="w-6 h-6 text-amber-400 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-white">Google Chrome &amp; PC</h2>
                  <div className="text-xs text-amber-300/90 font-mono-num uppercase">
                    Instant WebGL · No Install Required
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono-num uppercase tracking-wider text-amber-400">
                Recommended
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Play directly inside Chrome with full keyboard/mouse combat, or download the standalone launcher file.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={onPlayNow}
              className="flex-1 min-h-[46px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>Play in Chrome</span>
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

        {/* Apple iOS IPA */}
        <div className="pro-surface rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Apple className="w-6 h-6 text-sky-400 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-white">Apple iOS &amp; iPadOS</h2>
                  <div className="text-xs text-slate-400 font-mono-num uppercase">
                    Universal IPA · iOS 15+
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono-num uppercase tracking-wider text-sky-300">
                PG-13
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Full touch HUD with virtual movement stick, Spirit-Kin binding, emotes, and cross-platform realm sync. Sideload via AltStore or Sideloadly.
            </p>
          </div>

          <div className="pt-4 border-t border-white/[0.08]">
            <a
              href="/downloads/elderglen-shattered-realms-online-world.ipa"
              download="elderglen-shattered-realms-online-world.ipa"
              className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-sky-300 border border-sky-500/35 font-semibold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Download Apple iOS (.ipa)</span>
            </a>
          </div>
        </div>

        {/* Android APK - PG-13 Citadel Edition */}
        <div className="pro-surface rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Smartphone className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-white">Android · Citadel Edition</h2>
                  <div className="text-xs text-slate-400 font-mono-num uppercase">
                    Standard Heroic Visuals &amp; Dialogue
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono-num uppercase tracking-wider text-emerald-400">
                PG-13
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Full 3D world, companion binding, and multiplayer sync with standard heroic Citadel shaders and filtered dialogue.
            </p>
          </div>

          <div className="pt-4 border-t border-white/[0.08]">
            <a
              href="/downloads/elderglen-shattered-realms-online-world-pg13.apk"
              download="elderglen-shattered-realms-online-world-pg13.apk"
              className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/35 font-semibold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Download Citadel APK (PG-13)</span>
            </a>
          </div>
        </div>

        {/* Android APK - 18+ Frontier Edition */}
        <div className="pro-surface rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Smartphone className="w-6 h-6 text-rose-400 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-white">Android · Frontier Edition</h2>
                  <div className="text-xs text-slate-400 font-mono-num uppercase">
                    Mature Shaders &amp; Uncensored Dialogue
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono-num uppercase tracking-wider text-rose-400">
                18+ Mature
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Identical mechanics and multiplayer engine paired with dark fantasy combat shaders and mature lore. Requires 18+ verification.
            </p>
          </div>

          <div className="pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setShowAgeModal(true)}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-300 border border-rose-500/35 font-semibold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Download Frontier APK (18+)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Compact Quick Install Note */}
      <div className="pro-surface rounded-xl p-5 text-xs sm:text-sm text-slate-400 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <span>
          <strong className="text-slate-200">Android:</strong> Enable unknown apps to install APKs.{' '}
          <strong className="text-slate-200 ml-2">iOS:</strong> Sign .ipa with AltStore or Sideloadly.
        </span>
        <span className="font-mono-num text-amber-300/90">
          Browser Tip: Enable Fullscreen to disable top pull-to-refresh.
        </span>
      </div>

      {showAgeModal && (
        <AgeVerificationModal
          onClose={() => setShowAgeModal(false)}
          onSelectPg13Instead={() => {
            const link = document.createElement('a');
            link.href = '/downloads/elderglen-shattered-realms-online-world-pg13.apk';
            link.download = 'elderglen-shattered-realms-online-world-pg13.apk';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }}
        />
      )}
    </div>
  );
};
