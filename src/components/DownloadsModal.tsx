import React, { useState } from 'react';
import { Download, Smartphone, Apple, Monitor, X } from 'lucide-react';
import { VERSION_NAME } from '../version';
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
  ratingLabel: string;
  ratingColor: string;
  description: string;
}

const DOWNLOAD_ITEMS: DownloadItem[] = [
  {
    id: 'apk-pg13',
    platform: 'android',
    title: 'Android · Citadel Edition',
    filename: 'elderglen-shattered-realms-online-world-pg13.apk',
    url: '/downloads/elderglen-shattered-realms-online-world-pg13.apk',
    ratingLabel: 'PG-13',
    ratingColor: 'text-emerald-400',
    description: 'Standard heroic shaders and filtered dialogue with full multiplayer sync.',
  },
  {
    id: 'apk-18plus',
    platform: 'android',
    title: 'Android · Frontier Edition',
    filename: 'elderglen-shattered-realms-online-world-18plus.apk',
    url: '/downloads/elderglen-shattered-realms-online-world-18plus.apk',
    ratingLabel: '18+ Mature',
    ratingColor: 'text-rose-400',
    description: 'Identical gameplay engine paired with dark fantasy combat visuals and mature lore.',
  },
  {
    id: 'ipa-ios',
    platform: 'ios',
    title: 'Apple iOS · Universal IPA',
    filename: 'elderglen-shattered-realms-online-world.ipa',
    url: '/downloads/elderglen-shattered-realms-online-world.ipa',
    ratingLabel: 'iOS 15+',
    ratingColor: 'text-sky-400',
    description: 'Touch HUD, companion binding, and cross-realm sync for AltStore or Sideloadly.',
  },
  {
    id: 'pc-chrome',
    platform: 'pc',
    title: 'Google Chrome PC Launcher',
    filename: 'elderglen-chrome-web-app.html',
    url: '/downloads/elderglen-chrome-web-app.html',
    ratingLabel: 'PC Web',
    ratingColor: 'text-amber-400',
    description: 'Standalone desktop web launcher for Chrome on Windows, macOS, and Linux.',
  },
];

export const DownloadsModal: React.FC<DownloadsModalProps> = ({ onClose }) => {
  const [showAgeModal, setShowAgeModal] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 pointer-events-auto backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-3xl max-h-[90vh] rounded-xl bg-[#070a0f] border border-white/15 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-white/10 bg-[#0b1019]">
          <div>
            <h2 className="text-lg font-bold text-white font-display">
              Client Downloads
            </h2>
            <p className="text-xs text-slate-400 font-mono-num">
              v{VERSION_NAME} · Android, Apple iOS &amp; Chrome PC
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 flex items-center justify-center cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {DOWNLOAD_ITEMS.map((item) => (
            <div
              key={item.id}
              className="pro-surface rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {item.platform === 'android' && <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />}
                    {item.platform === 'ios' && <Apple className="w-4 h-4 text-sky-400 shrink-0" />}
                    {item.platform === 'pc' && <Monitor className="w-4 h-4 text-amber-400 shrink-0" />}
                    <span className="text-sm font-bold text-white">{item.title}</span>
                  </div>
                  <span className={`text-xs font-mono-num uppercase ${item.ratingColor}`}>
                    {item.ratingLabel}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>

              {item.id === 'apk-18plus' ? (
                <button
                  type="button"
                  onClick={() => setShowAgeModal(true)}
                  className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-300 border border-rose-500/35 font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Verify 18+ &amp; Download</span>
                </button>
              ) : (
                <a
                  href={item.url}
                  download={item.filename}
                  className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Download</span>
                </a>
              )}
            </div>
          ))}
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
