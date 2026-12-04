import React, { useState } from 'react';
import { APP_NAME, VERSION_NAME, VERSION_CODE, BUILD_DATE } from '../../version';
import type { WebsiteTab } from './WebsiteNavbar';
import { LegalModal, type LegalDocKey } from './LegalModal';

interface WebsiteFooterProps {
  onSelectTab: (tab: WebsiteTab) => void;
  onPlayNow: () => void;
}

export const WebsiteFooter: React.FC<WebsiteFooterProps> = ({ onSelectTab, onPlayNow }) => {
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);

  return (
    <footer className="border-t border-slate-800 bg-[#080d14] text-slate-400 text-xs py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center md:text-left">
            <div className="font-display font-bold text-slate-200 text-sm">
              {APP_NAME}
            </div>
            <div className="text-[11px] text-slate-500 font-mono">
              Build v{VERSION_NAME} (code {VERSION_CODE}) · Released {BUILD_DATE}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('downloads')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Downloads &amp; APKs
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('biomes')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Biomes &amp; Lore
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('realms')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Online Realms
            </button>
            <button
              type="button"
              onClick={onPlayNow}
              className="text-amber-400 hover:text-amber-300 font-semibold transition-colors cursor-pointer"
            >
              Play in Chrome
            </button>
          </div>

          <div className="text-[11px] text-slate-500 text-center md:text-right font-mono">
            © 2026 Doggybeard1-Enterprises · All Rights Reserved
          </div>
        </div>

        {/* Legal & Compliance Links Row */}
        <div className="pt-5 border-t border-slate-800/70 flex flex-wrap items-center justify-center md:justify-between gap-4 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center justify-center gap-4">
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
              Terms of Service &amp; EULA
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLegalDoc('DATA_RETENTION_AND_DELETION_POLICY.md')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Data Deletion Policy
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLegalDoc('APPLE_APP_STORE_AND_CHROME_COMPLIANCE.md')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Apple / Chrome / Android Compliance
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLegalDoc('COPYRIGHT_AND_TRADEMARKS.md')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Copyright &amp; IP
            </button>
          </div>

          <a
            href="/downloads/Legal.zip"
            download="Legal.zip"
            className="text-sky-400 hover:text-sky-300 font-medium transition-colors"
          >
            Download Complete Legal.zip
          </a>
        </div>
      </div>

      {legalDoc && (
        <LegalModal initialDoc={legalDoc} onClose={() => setLegalDoc(null)} />
      )}
    </footer>
  );
};
