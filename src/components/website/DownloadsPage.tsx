import React, { useState } from 'react';
import { Download, Smartphone, Apple, Play, FolderArchive, Sparkles, ExternalLink, Info } from 'lucide-react';
import { VERSION_NAME, VERSION_CODE } from '../../version';
import { handleSafeDownloadClick, type DownloadMethod } from '../../utils/safeDownload';
import { PWAInstallButton } from '../PWAInstallBanner';
import { AgeVerificationModal } from '../AgeVerificationModal';

interface DownloadsPageProps {
  onPlayNow: () => void;
}

export const DownloadsPage: React.FC<DownloadsPageProps> = ({ onPlayNow }) => {
  const [downloadedApk, setDownloadedApk] = useState<{ filename: string; method: DownloadMethod } | null>(null);
  const [showAgeVerification, setShowAgeVerification] = useState<boolean>(false);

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
          Install Elderglen instantly as a native standalone app on Android, PC, and iPhone/iPad, or download compilable source kits.
        </p>
      </div>

      {downloadedApk && (
        <div
          className={`rounded-xl border p-4 sm:p-5 text-xs sm:text-sm flex items-start gap-3 ${
            downloadedApk.method === 'fallback-blob'
              ? 'border-amber-500/50 bg-amber-950/40 text-amber-100'
              : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-100'
          }`}
        >
          <Info
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              downloadedApk.method === 'fallback-blob' ? 'text-amber-400' : 'text-emerald-400'
            }`}
          />
          <div className="space-y-1">
            <div className="font-bold text-white">
              Saved {downloadedApk.filename} to your Downloads folder
            </div>
            {downloadedApk.method === 'fallback-blob' ? (
              <p className="text-amber-100/90 leading-relaxed">
                Chrome saved a sandboxed fallback copy because preview cookies are blocked inside this frame. <strong>Do not tap &ldquo;Open&rdquo; on Chrome&apos;s popup</strong> (Chrome blob links hang Android Package Installer at &ldquo;Preparing&rdquo;). Open your phone&apos;s <strong>Files / Downloads</strong> app and tap <span className="font-mono-num">{downloadedApk.filename}</span> directly, or use <strong>Direct Link (New Tab)</strong>.
              </p>
            ) : (
              <p className="text-emerald-100/90 leading-relaxed">
                Downloading directly over HTTPS. When finished, open it from your phone&apos;s <strong>Files / Downloads</strong> app (or tap Install).
              </p>
            )}
          </div>
        </div>
      )}

      {/* Platform Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Android & PC Direct PWA Install (Recommended) */}
        <div className="pro-surface-accent rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Smartphone className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-white">Android &amp; PC Standalone App</h2>
                  <div className="text-xs text-emerald-300 font-mono-num uppercase flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Recommended (Zero Install Errors)</span>
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono-num uppercase tracking-wider text-amber-400">
                1-Tap Install
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Install Elderglen directly from Chrome/Edge as a native home-screen app, or download one of our cryptographically signed Android `.apk` installers below.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-4 border-t border-white/10">
            <PWAInstallButton
              alwaysShowGuide
              label="Install App Now"
              className="flex-1 min-h-[46px] px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg"
            />
            <a
              href="https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/blob/main/public/downloads/elderglen-chrome-web-app.html"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) =>
                handleSafeDownloadClick(
                  e,
                  'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/blob/main/public/downloads/elderglen-chrome-web-app.html',
                  'elderglen-chrome-web-app.html'
                )
              }
              className="min-h-[46px] px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/35 font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Web App (.html)</span>
            </a>
            <button
              type="button"
              onClick={onPlayNow}
              className="min-h-[46px] px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>Play in Browser</span>
            </button>
          </div>
        </div>

        {/* Apple iOS WebClip & Xcode Source Kit */}
        <div className="pro-surface rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Apple className="w-6 h-6 text-sky-400 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-white">Apple iOS &amp; iPadOS</h2>
                  <div className="text-xs text-slate-400 font-mono-num uppercase">
                    Web Clip Profile (.mobileconfig) + Xcode Kit (.zip)
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono-num uppercase tracking-wider text-sky-300">
                iOS 15+ · v{VERSION_NAME}
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Install the direct iOS Web Clip profile (or tap Safari Share -&gt; Add to Home Screen) for full-screen play, or download the updated v{VERSION_NAME} Xcode SwiftUI project with AppIcons.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/[0.08]">
            <a
              href="https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/blob/main/public/downloads/elderglen-ios-webclip.mobileconfig"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) =>
                handleSafeDownloadClick(
                  e,
                  'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/blob/main/public/downloads/elderglen-ios-webclip.mobileconfig',
                  'elderglen-ios-webclip.mobileconfig'
                )
              }
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>iOS Web Clip (.mobileconfig)</span>
            </a>
            <a
              href="/downloads/elderglen-ios-xcode-kit.zip"
              download="elderglen-ios-xcode-kit.zip"
              onClick={(e) =>
                handleSafeDownloadClick(
                  e,
                  '/downloads/elderglen-ios-xcode-kit.zip',
                  'elderglen-ios-xcode-kit.zip'
                )
              }
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-sky-300 border border-sky-500/35 font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <FolderArchive className="w-4 h-4 shrink-0" />
              <span>Xcode iOS Kit (.zip)</span>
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
                  <h2 className="text-lg font-bold text-white">Android APK · Citadel (PG-13)</h2>
                  <div className="text-xs text-slate-400 font-mono-num uppercase">
                    Signed Release APK (v1/v2/v3) · v{VERSION_NAME}
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono-num uppercase tracking-wider text-emerald-400">
                PG-13
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Compiled with aapt2, zip-aligned, and cryptographically signed Android APK package for Citadel Edition with standard heroics and WebGL gameplay.
            </p>
          </div>

          <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row gap-2.5">
            <a
              href="https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/raw/refs/heads/main/public/downloads/Elderglen.apk"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) =>
                handleSafeDownloadClick(
                  e,
                  'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/raw/refs/heads/main/public/downloads/Elderglen.apk',
                  'Elderglen.apk',
                  (method) =>
                    setDownloadedApk({
                      filename: 'Elderglen.apk',
                      method,
                    })
                )
              }
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/35 font-semibold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Download Citadel APK</span>
            </a>
            <a
              href="https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/raw/refs/heads/main/public/downloads/Elderglen.apk"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[46px] px-4 py-2.5 rounded-lg bg-slate-950 hover:bg-slate-900 text-slate-300 hover:text-white border border-white/15 font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>Direct Link (GitHub)</span>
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
                  <h2 className="text-lg font-bold text-white">Android APK · Frontier (18+)</h2>
                  <div className="text-xs text-slate-400 font-mono-num uppercase">
                    Signed Release APK (v1/v2/v3) · v{VERSION_NAME}
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono-num uppercase tracking-wider text-rose-400">
                18+ Mature
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Compiled with aapt2, zip-aligned, and cryptographically signed Android APK configured with dark fantasy shaders and mature dialogue for adults 18+.
            </p>
          </div>

          <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => setShowAgeVerification(true)}
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-300 border border-rose-500/35 font-semibold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Download Frontier APK (18+)</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAgeVerification(true)}
              className="min-h-[46px] px-4 py-2.5 rounded-lg bg-slate-950 hover:bg-slate-900 text-slate-300 hover:text-white border border-white/15 font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>Verify Age (18+)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Honest Install Guidance */}
      <div className="pro-surface rounded-xl p-5 text-xs sm:text-sm text-slate-300 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <span>
          <strong className="text-white">Android Tip:</strong> Use <strong>Direct Link (New Tab)</strong> for a direct HTTPS download, or open your saved <span className="font-mono-num">.apk</span> from your phone&apos;s <strong>Files / Downloads</strong> app (instead of tapping &ldquo;Open&rdquo; on Chrome&apos;s popup).
        </span>
        <span className="font-mono-num text-amber-300/90 shrink-0">
          v{VERSION_NAME} (Build {VERSION_CODE})
        </span>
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
