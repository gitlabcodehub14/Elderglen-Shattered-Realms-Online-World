import React, { useState } from 'react';
import {
  Download,
  Smartphone,
  Apple,
  Monitor,
  CheckCircle2,
  Play,
  ShieldCheck,
  FileCode,
  AlertTriangle,
} from 'lucide-react';
import { VERSION_NAME, VERSION_CODE } from '../../version';
import { AgeVerificationModal } from '../AgeVerificationModal';

interface DownloadsPageProps {
  onPlayNow: () => void;
}

export const DownloadsPage: React.FC<DownloadsPageProps> = ({ onPlayNow }) => {
  const [showAgeModal, setShowAgeModal] = useState(false);
  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
      {/* Page Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 font-mono">
          <span className="text-amber-400 font-semibold">Build v{VERSION_NAME}</span>
          <span aria-hidden="true">·</span>
          <span>VersionCode {VERSION_CODE}</span>
          <span aria-hidden="true">·</span>
          <span className="text-emerald-400">Offline &amp; Online Synchronized</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-display tracking-tight">
          Client Downloads &amp; Platform Access
        </h1>
        <p className="text-base text-slate-300 leading-relaxed">
          Download the game package for your device or play immediately in Google Chrome.
          All editions connect to the same real-time multiplayer realms and share encrypted cross-device character saves.
        </p>
      </div>

      {/* 4 Download / Play Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. Android APK - PG-13 Citadel Edition */}
        <div className="rounded-2xl border border-slate-800 bg-[#0e1624] p-6 sm:p-7 flex flex-col justify-between hover:border-slate-700 transition-colors shadow-xl">
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Android APK</h3>
                  <div className="text-xs text-slate-400 font-mono">PG-13 Citadel Edition</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                PG-13
              </span>
            </div>

            <p className="text-sm text-slate-300 mb-4 leading-relaxed">
              Standard heroic edition designed for general adventurers. Features standard Citadel visual effects, heroic dialogue, and complete five-biome exploration.
            </p>

            <div className="space-y-2 mb-6">
              {[
                'Full 3D/2.5D open-world WebGL rendering engine',
                'Live WebSocket multiplayer synchronization & boss raids',
                'AES-256 encrypted cross-device save export (.elderglen)',
                '100% identical multiplayer mechanics with 18+ and PC players',
              ].map((feat, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/80 space-y-2">
            <div className="text-[11px] text-slate-500 font-mono truncate">
              Package: elderglen-shattered-realms-online-world-pg13.apk
            </div>
            <a
              href="/downloads/elderglen-shattered-realms-online-world-pg13.apk"
              download="elderglen-shattered-realms-online-world-pg13.apk"
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 hover:text-emerald-200 border border-emerald-500/40 font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>Download Android APK (PG-13)</span>
            </a>
          </div>
        </div>

        {/* 2. Android APK - 18+ Frontier Edition */}
        <div className="rounded-2xl border border-slate-800 bg-[#0e1624] p-6 sm:p-7 flex flex-col justify-between hover:border-slate-700 transition-colors shadow-xl">
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Android APK</h3>
                  <div className="text-xs text-slate-400 font-mono">18+ Frontier Edition</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                18+ Mature
              </span>
            </div>

            <p className="text-sm text-slate-300 mb-4 leading-relaxed">
              Mature frontier edition featuring visceral combat visual shaders, dark fantasy narrative, and uncensored NPC dialogue.
            </p>

            <div className="space-y-2 mb-6">
              {[
                'Identical gameplay, quests, recipes, and multiplayer netcode',
                'Visceral frontier combat visual shaders & dark fantasy atmosphere',
                'Uncensored narrative options & mature frontier lore',
                'Seamless cross-play with Citadel and PC players in shared realms',
              ].map((feat, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/80 space-y-2">
            <div className="text-[11px] text-slate-500 font-mono truncate">
              Package: elderglen-shattered-realms-online-world-18plus.apk
            </div>
            <button
              type="button"
              onClick={() => setShowAgeModal(true)}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 hover:text-rose-200 border border-rose-500/40 font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>Download Android APK (18+ Verification Required)</span>
            </button>
          </div>
        </div>

        {/* 3. Apple iOS IPA Package */}
        <div className="rounded-2xl border border-slate-800 bg-[#0e1624] p-6 sm:p-7 flex flex-col justify-between hover:border-slate-700 transition-colors shadow-xl">
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
                  <Apple className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Apple iOS IPA</h3>
                  <div className="text-xs text-slate-400 font-mono">Universal Sideload Package</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/40">
                iOS 15+
              </span>
            </div>

            <p className="text-sm text-slate-300 mb-4 leading-relaxed">
              Complete application package (.ipa) for iPadOS and iOS devices with touch controls, virtual stick, camera gestures, and offline save encryption.
            </p>

            <div className="space-y-2 mb-6">
              {[
                'Compatible with AltStore, Sideloadly, or Apple Configurator',
                'Embedded Info.plist v1.1.0 bundle with landscape orientation',
                'Hardware Metal/WebGL graphics optimization for Retina displays',
                'Connects to the same live realm servers and peer encounters',
              ].map((feat, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/80 space-y-2">
            <div className="text-[11px] text-slate-500 font-mono truncate">
              Package: elderglen-shattered-realms-online-world.ipa
            </div>
            <a
              href="/downloads/elderglen-shattered-realms-online-world.ipa"
              download="elderglen-shattered-realms-online-world.ipa"
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 hover:text-sky-200 border border-sky-500/40 font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>Download Apple iOS (.ipa)</span>
            </a>
          </div>
        </div>

        {/* 4. PC / Google Chrome Browser (Interactive Redirect to Play Now + Launcher File) */}
        <div className="rounded-2xl border-2 border-amber-500/60 bg-gradient-to-b from-[#142033] to-[#0e1624] p-6 sm:p-7 flex flex-col justify-between shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-amber-500 text-slate-950 font-bold text-[10px] uppercase tracking-wider px-3 py-1 rounded-bl-lg font-mono">
            Instant Play
          </div>

          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                  <Monitor className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Google Chrome &amp; PC</h3>
                  <div className="text-xs text-amber-300/90 font-mono">No Install Required · WebGL 60 FPS</div>
                </div>
              </div>
            </div>

            <p className="text-sm text-slate-200 mb-4 leading-relaxed">
              Launch directly inside Google Chrome or any Chromium browser on Windows, macOS, or Linux. Full keyboard and mouse controls with zero installation.
            </p>

            <div className="space-y-2 mb-6">
              {[
                'Instant access to the live 3D & 2.5D game in your browser',
                'Notice: Includes top-screen swipe caution modal for browser play',
                'WASD movement, J/K combat, Space jump, drag camera rotation',
                'Standalone offline-ready Chrome launcher (.html) file available',
              ].map((feat, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-700/80 space-y-3">
            {/* Primary Action: Direct redirect to Play Now */}
            <button
              type="button"
              onClick={onPlayNow}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-amber-500/30 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Launch &amp; Play Now in Chrome</span>
            </button>

            {/* Secondary Action: Download offline HTML file */}
            <a
              href="/downloads/elderglen-chrome-web-app.html"
              download="elderglen-chrome-web-app.html"
              className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <FileCode className="w-3.5 h-3.5 text-amber-400" />
              <span>Download Standalone Chrome Launcher (.html)</span>
            </a>
          </div>
        </div>
      </div>

      {/* Installation & Sideloading Instructions */}
      <div className="rounded-2xl border border-slate-800 bg-[#0e1624] p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <span>Installation &amp; Sideloading Guidelines</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-slate-300 leading-relaxed">
          <div className="space-y-2 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
            <h4 className="font-semibold text-white text-sm">Android (.apk)</h4>
            <p className="text-slate-400">
              1. Download either the PG-13 Citadel or 18+ Frontier APK above.
            </p>
            <p className="text-slate-400">
              2. Open Android Settings &gt; Security and enable &quot;Install unknown apps&quot; for your browser.
            </p>
            <p className="text-slate-400">
              3. Tap the downloaded file in your notifications or Downloads folder to install.
            </p>
          </div>

          <div className="space-y-2 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
            <h4 className="font-semibold text-white text-sm">Apple iOS (.ipa)</h4>
            <p className="text-slate-400">
              1. Download the .ipa package to your computer or iOS device.
            </p>
            <p className="text-slate-400">
              2. Use AltStore, Sideloadly, or Apple Configurator to sign the IPA with your free Apple ID.
            </p>
            <p className="text-slate-400">
              3. In iOS Settings &gt; General &gt; VPN &amp; Device Management, trust your developer certificate.
            </p>
          </div>

          <div className="space-y-2 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
            <h4 className="font-semibold text-white text-sm">Google Chrome PC</h4>
            <p className="text-slate-400">
              1. Click &quot;Launch &amp; Play Now in Chrome&quot; to play directly in your current tab.
            </p>
            <p className="text-slate-400">
              2. Notice: When the caution popup appears, consider clicking &quot;Enable Fullscreen&quot; to prevent pull-to-refresh gestures.
            </p>
            <p className="text-slate-400">
              3. You can also click the Install icon in Chrome&apos;s address bar to install as a desktop app.
            </p>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Reminder for Browser Players:</strong> Swiping down from the very top of your viewable screen in Google Chrome will trigger the browser&apos;s page refresh mechanism. Launching into Fullscreen mode completely neutralizes this behavior.
          </span>
        </div>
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
