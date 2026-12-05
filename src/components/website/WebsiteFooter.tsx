import React, { useState } from 'react';
import { APP_NAME, VERSION_NAME } from '../../version';
import { handleSafeDownloadClick } from '../../utils/safeDownload';
import type { WebsiteTab } from './WebsiteNavbar';
import { LegalModal, type LegalDocKey } from './LegalModal';

interface WebsiteFooterProps {
  onSelectTab: (tab: WebsiteTab) => void;
  onPlayNow: () => void;
}

export const WebsiteFooter: React.FC<WebsiteFooterProps> = ({ onSelectTab, onPlayNow }) => {
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);

  return (
    <footer className="border-t border-white/[0.08] bg-[#05070b] text-slate-400 text-sm py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-5">
          <div className="text-center lg:text-left">
            <div className="font-display font-bold text-slate-100 text-sm sm:text-base uppercase tracking-wider">
              {APP_NAME}
            </div>
            <div className="text-xs text-slate-500 font-mono-num mt-0.5">
              v{VERSION_NAME} · Cross-Platform 3D Action RPG
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs uppercase tracking-wider font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('biomes')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Biomes
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('realms')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Realms
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('downloads')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Downloads
            </button>
            <button
              type="button"
              onClick={onPlayNow}
              className="text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
            >
              Play Now
            </button>
          </div>

          <div className="text-xs text-slate-500 text-center lg:text-right font-mono-num">
            © 2026 Elderglen Interactive · All Rights Reserved
          </div>
        </div>

        {/* Legal Row */}
        <div className="pt-5 border-t border-white/[0.06] flex flex-wrap items-center justify-center lg:justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={() => setLegalDoc('PRIVACY_POLICY.md')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLegalDoc('TERMS_OF_SERVICE.md')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Terms &amp; EULA
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLegalDoc('DATA_RETENTION_AND_DELETION_POLICY.md')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Data Erasure
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLegalDoc('COPYRIGHT_AND_TRADEMARKS.md')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              IP &amp; Trademarks
            </button>
          </div>

          <a
            href="/downloads/Legal.zip"
            download="Legal.zip"
            onClick={(e) => handleSafeDownloadClick(e, '/downloads/Legal.zip', 'Legal.zip')}
            className="text-sky-400 hover:text-sky-300 font-medium transition-colors"
          >
            Legal Bundle (.zip)
          </a>
        </div>
      </div>

      {legalDoc && (
        <LegalModal initialDoc={legalDoc} onClose={() => setLegalDoc(null)} />
      )}
    </footer>
  );
};
