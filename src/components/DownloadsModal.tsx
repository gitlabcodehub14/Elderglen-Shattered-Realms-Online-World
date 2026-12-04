import React, { useState } from 'react';
import { Download, Smartphone, Apple, Monitor, X, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { APP_NAME, VERSION_NAME, VERSION_CODE } from '../version';
import { AgeVerificationModal } from './AgeVerificationModal';

interface DownloadsModalProps {
  onClose: () => void;
}

interface DownloadItem {
  id: string;
  platform: 'android' | 'ios' | 'pc';
  title: string;
  filename: string;
  url: string;
  ratingBadge: string;
  ratingColor: string;
  description: string;
  features: string[];
}

const DOWNLOAD_ITEMS: DownloadItem[] = [
  {
    id: 'apk-pg13',
    platform: 'android',
    title: 'Android APK · PG-13 Citadel Edition',
    filename: 'elderglen-shattered-realms-online-world-pg13.apk',
    url: '/downloads/elderglen-shattered-realms-online-world-pg13.apk',
    ratingBadge: 'PG-13 Citadel',
    ratingColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    description: 'Complete Android package with Citadel heroic graphics, filtered dialogue, and standard visuals.',
    features: ['Hardware-accelerated 3D/2.5D', 'Live WebSocket Realms', 'PG-13 Heroic Narrative'],
  },
  {
    id: 'apk-18plus',
    platform: 'android',
    title: 'Android APK · 18+ Frontier Edition',
    filename: 'elderglen-shattered-realms-online-world-18plus.apk',
    url: '/downloads/elderglen-shattered-realms-online-world-18plus.apk',
    ratingBadge: '18+ Frontier',
    ratingColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    description: 'Complete Android package with visceral dark fantasy visuals, uncensored lore, and mature shaders.',
    features: ['Identical Core & Multiplayer Engine', 'Uncensored Frontier Lore', 'Visceral Visuals & Dialog'],
  },
  {
    id: 'ipa-ios',
    platform: 'ios',
    title: 'Apple iOS IPA · Universal Package',
    filename: 'elderglen-shattered-realms-online-world.ipa',
    url: '/downloads/elderglen-shattered-realms-online-world.ipa',
    ratingBadge: 'iOS Bundle',
    ratingColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    description: 'Apple iOS application package (.ipa) for iPad and iPhone sideloading with full touch controls.',
    features: ['Touch Stick & Camera Drag', 'Embedded Info.plist v1.1.0', 'Offline & Online Realms'],
  },
  {
    id: 'pc-chrome',
    platform: 'pc',
    title: 'Google Chrome PC Launcher (.html)',
    filename: 'elderglen-chrome-web-app.html',
    url: '/downloads/elderglen-chrome-web-app.html',
    ratingBadge: 'PC Chrome',
    ratingColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    description: 'Direct browser launcher file for Google Chrome on Windows, macOS, and Linux.',
    features: ['One-click Chrome Play', 'Standalone Desktop PWA Mode', 'Cross-Platform Realm Sync'],
  },
];

export const DownloadsModal: React.FC<DownloadsModalProps> = ({ onClose }) => {
  const [showAgeModal, setShowAgeModal] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 pointer-events-auto backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl bg-[#0b111a] border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/70">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                v{VERSION_NAME} · Build {VERSION_CODE}
              </span>
              <h2 className="text-base md:text-lg font-bold text-white font-display">
                Download Client &amp; Mobile Launchers
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {APP_NAME} packages for Android, Apple iOS, and Google Chrome PC.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Close Downloads"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* List of Downloads */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DOWNLOAD_ITEMS.map((item) => {
              const isAndroid = item.platform === 'android';
              const isIos = item.platform === 'ios';
              const isPc = item.platform === 'pc';

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        {isAndroid && <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />}
                        {isIos && <Apple className="w-4 h-4 text-sky-400 shrink-0" />}
                        {isPc && <Monitor className="w-4 h-4 text-amber-400 shrink-0" />}
                        <span className="text-sm font-semibold text-white">{item.title}</span>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${item.ratingColor}`}
                      >
                        {item.ratingBadge}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed mb-3">
                      {item.description}
                    </p>

                    <div className="space-y-1 mb-3">
                      {item.features.map((feat, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <CheckCircle2 className="w-3 h-3 text-sky-400 shrink-0" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-slate-500 font-mono mb-2 truncate">
                      {item.filename}
                    </div>
                    {item.id === 'apk-18plus' ? (
                      <button
                        type="button"
                        onClick={() => setShowAgeModal(true)}
                        className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-300 hover:text-rose-200 border border-rose-500/40 font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download {item.ratingBadge} (18+ Verification)
                      </button>
                    ) : (
                      <a
                        href={item.url}
                        download={item.filename}
                        className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download {item.ratingBadge}
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sideloading & Installation Guide */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs text-slate-400 space-y-2 mt-4">
            <div className="flex items-center gap-1.5 text-amber-300 font-semibold text-xs">
              <ShieldAlert className="w-4 h-4" />
              Installation &amp; Sideloading Instructions
            </div>
            <p>
              • <strong>Android (.apk):</strong> Download either the PG-13 Citadel or 18+ Frontier APK. In Android Settings, allow &quot;Install unknown apps&quot; for your browser, then tap the downloaded file to install. Both APKs share identical multiplayer and mechanics.
            </p>
            <p>
              • <strong>Apple iOS (.ipa):</strong> Sideload the .ipa using your preferred tool (such as AltStore, Sideloadly, or Apple Configurator) or import into Xcode test runner.
            </p>
            <p>
              • <strong>PC Chrome (.html):</strong> Download and double-click to launch in Google Chrome. You can also click the Chrome address-bar Install icon to install as a standalone desktop app.
            </p>
            <p className="text-amber-300/90 bg-amber-500/10 p-2.5 rounded-lg border border-amber-500/20">
              ⚠️ <strong>Browser Play Caution:</strong> While playing in a web browser, swiping down from the very top of your viewable screen area triggers page reload. Play in Fullscreen mode or avoid downward top-edge gestures.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-900/70 flex items-center justify-between text-xs text-slate-400">
          <span>Both .apk files are built to spec v{VERSION_NAME} (code {VERSION_CODE})</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium cursor-pointer"
          >
            Close
          </button>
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
