import React, { useState } from 'react';
import { Download, Smartphone, Apple, Monitor, X, ExternalLink, Info } from 'lucide-react';
import { VERSION_NAME } from '../version';
import { handleSafeDownloadClick, type DownloadMethod } from '../utils/safeDownload';
import { PWAInstallButton } from './PWAInstallBanner';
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
    id: 'pc-chrome',
    platform: 'pc',
    title: 'Chrome & Mobile Launcher',
    filename: 'elderglen-chrome-web-app.html',
    url: 'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/blob/main/public/downloads/elderglen-chrome-web-app.html',
    ratingLabel: 'Instant Web',
    ratingColor: 'text-amber-400',
    description: 'Pre-linked standalone HTML launcher file that connects directly to this live realm URL.',
  },
  {
    id: 'apk-pg13',
    platform: 'android',
    title: 'Signed Android APK · Citadel',
    filename: 'Elderglen.apk',
    url: 'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/raw/refs/heads/main/public/downloads/Elderglen.apk',
    ratingLabel: 'PG-13 · GitHub',
    ratingColor: 'text-emerald-400',
    description: 'Citadel Edition release APK on GitHub with standard graphics, sanctuary zones, and WebGL gameplay.',
  },
  {
    id: 'apk-18plus',
    platform: 'android',
    title: 'Signed Android APK · Frontier',
    filename: 'Elderglen_Mature18.apk',
    url: 'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/raw/refs/heads/main/public/downloads/Elderglen_Mature18.apk',
    ratingLabel: '18+ · GitHub',
    ratingColor: 'text-rose-400',
    description: 'Frontier Mature Edition release APK on GitHub with dark fantasy shaders and mature dialogue for adults 18+.',
  },
  {
    id: 'ios-webclip',
    platform: 'ios',
    title: 'Apple iOS Web Clip Profile',
    filename: 'elderglen-ios-webclip.mobileconfig',
    url: 'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/blob/main/public/downloads/elderglen-ios-webclip.mobileconfig',
    ratingLabel: 'iOS Instant',
    ratingColor: 'text-sky-400',
    description: 'Direct iPhone/iPad Home Screen Web Clip configuration profile for instant full-screen install.',
  },
  {
    id: 'kit-ios',
    platform: 'ios',
    title: 'Apple iOS Xcode Project Kit',
    filename: 'elderglen-ios-xcode-kit.zip',
    url: '/downloads/elderglen-ios-xcode-kit.zip',
    ratingLabel: 'iOS 15+ · Xcode',
    ratingColor: 'text-sky-300',
    description: 'Updated SwiftUI + WKWebView Xcode project bundle with project.pbxproj and AppIcons.',
  },
];

export const DownloadsModal: React.FC<DownloadsModalProps> = ({ onClose }) => {
  const [downloadedApk, setDownloadedApk] = useState<{ filename: string; method: DownloadMethod } | null>(null);
  const [showAgeVerification, setShowAgeVerification] = useState<boolean>(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 pointer-events-auto backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-3xl max-h-[90vh] rounded-xl bg-[#070a0f] border border-white/15 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-white/10 bg-[#0b1019]">
          <div>
            <h2 className="text-lg font-bold text-white font-display">
              Install App &amp; Signed Android APKs
            </h2>
            <p className="text-xs text-slate-400 font-mono-num">
              v{VERSION_NAME} · Signed Android APKs, Apple iOS WebClip &amp; Xcode Kit
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <PWAInstallButton
              alwaysShowGuide
              label="Install App"
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            />
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {downloadedApk && (
            <div
              className={`rounded-xl border p-3.5 text-xs flex items-start gap-2.5 ${
                downloadedApk.method === 'fallback-blob'
                  ? 'border-amber-500/50 bg-amber-950/40 text-amber-100'
                  : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-100'
              }`}
            >
              <Info
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  downloadedApk.method === 'fallback-blob' ? 'text-amber-400' : 'text-emerald-400'
                }`}
              />
              <div>
                <span className="font-bold text-white">Saved {downloadedApk.filename}.</span>{' '}
                {downloadedApk.method === 'fallback-blob' ? (
                  <>
                    Do <strong>not</strong> tap &ldquo;Open&rdquo; on Chrome&apos;s blob popup (it can freeze Package Installer at &ldquo;Preparing&rdquo;). Open your phone&apos;s <strong>Files / Downloads</strong> app and tap the <span className="font-mono-num">.apk</span> file there, or use <strong>Direct Link</strong>.
                  </>
                ) : (
                  <>
                    Once downloaded, open it from your phone&apos;s <strong>Files / Downloads</strong> app to install.
                  </>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

                <div className="flex flex-col gap-2">
                  {item.id === 'apk-18plus' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowAgeVerification(true)}
                        className="w-full min-h-[42px] px-4 py-2 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer bg-slate-900 hover:bg-slate-800 text-rose-300 border border-rose-500/35"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Download Frontier APK (18+)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAgeVerification(true)}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-900 text-slate-300 hover:text-white border border-white/10 font-semibold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>Verify Age (18+)</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <a
                        href={item.url}
                        target={item.url.startsWith('http') ? '_blank' : undefined}
                        rel={item.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                        download={item.url.startsWith('http') ? undefined : item.filename}
                        onClick={(e) =>
                          handleSafeDownloadClick(
                            e,
                            item.url,
                            item.filename,
                            item.platform === 'android'
                              ? (method) => setDownloadedApk({ filename: item.filename, method })
                              : undefined
                          )
                        }
                        className="w-full min-h-[42px] px-4 py-2 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer bg-amber-500 hover:bg-amber-400 text-slate-950"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>{item.id === 'apk-pg13' ? 'Download Citadel APK' : 'Download'}</span>
                      </a>
                      {item.platform === 'android' && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-900 text-slate-300 hover:text-white border border-white/10 font-semibold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span>Direct Link (GitHub)</span>
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showAgeVerification && (
        <AgeVerificationModal
          onClose={() => setShowAgeVerification(false)}
          onSelectPg13Instead={() => {
            window.open(
              'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/raw/refs/heads/main/public/downloads/Elderglen.apk',
              '_blank',
              'noopener,noreferrer'
            );
          }}
        />
      )}
    </div>
  );
};
