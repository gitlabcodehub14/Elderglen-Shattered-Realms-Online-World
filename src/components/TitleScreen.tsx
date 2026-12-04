import React, { useRef, useState } from 'react';
import { Upload, Compass, ShieldCheck, Sparkles, Globe, Download, Home } from 'lucide-react';
import { importCharacterEnvelope } from '../engine/cryptoSave';
import type { PlayerState } from '../types/game';
import { PWAInstallButton } from './PWAInstallBanner';
import { DownloadsModal } from './DownloadsModal';

interface TitleScreenProps {
  hasSavedCharacter: boolean;
  savedName?: string;
  savedLevel?: number;
  onContinue: () => void;
  onCreateNew: () => void;
  onImportSave: (state: PlayerState) => void;
  onExitToWebsite?: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedCharacter,
  savedName,
  savedLevel,
  onContinue,
  onCreateNew,
  onImportSave,
  onExitToWebsite,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState('');
  const [passphraseModal, setPassphraseModal] = useState<{ raw: string } | null>(null);
  const [passphrase, setPassphrase] = useState('');
  const [showDownloads, setShowDownloads] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    try {
      const state = await importCharacterEnvelope(raw);
      onImportSave(state);
      setImportError('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid file';
      if (msg === 'ENCRYPTED_NEEDS_PASSPHRASE') {
        setPassphraseModal({ raw });
        setImportError('');
      } else {
        setImportError(msg);
      }
    }
    e.target.value = '';
  };

  const handleDecrypt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphraseModal) return;
    try {
      const state = await importCharacterEnvelope(passphraseModal.raw, passphrase);
      setPassphraseModal(null);
      setPassphrase('');
      onImportSave(state);
    } catch {
      setImportError('Incorrect passphrase or corrupted save.');
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 md:p-12 pointer-events-none bg-gradient-to-r from-[#0b111a]/94 via-[#0b111a]/70 to-transparent">
      <div className="flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-2.5 text-xs text-slate-300 font-medium tracking-wide">
          <Compass className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Elderglen: Shattered Realms —— Online World 3D/2.5D World</span>
          <span aria-hidden="true">·</span>
          <span className="text-sky-300 font-semibold">Online World Plugin</span>
          <span aria-hidden="true">·</span>
          <span>Live &amp; Offline Narrative</span>
        </div>
        <div className="flex items-center gap-2">
          {onExitToWebsite && (
            <button
              type="button"
              onClick={onExitToWebsite}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-amber-400" />
              <span>Portal Website</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowDownloads(true)}
            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Download APK / IPA</span>
          </button>
          <PWAInstallButton />
        </div>
      </div>

      <div className="max-w-xl my-auto pointer-events-auto">
        <div className="mb-4">
          <svg
            viewBox="0 0 540 96"
            className="w-full max-w-lg h-auto"
            aria-label="Elderglen: Shattered Realms —— Online World"
          >
            <defs>
              <linearGradient id="elderglenGold" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
            </defs>
            <polygon points="24,14 38,48 24,82 10,48" fill="#38bdf8" opacity="0.9" />
            <polygon points="24,24 32,48 24,72 16,48" fill="#f59e0b" />
            <text
              x="54"
              y="52"
              fill="url(#elderglenGold)"
              fontFamily="Cinzel, Georgia, serif"
              fontSize="38"
              fontWeight="700"
              letterSpacing="2.5"
            >
              ELDERGLEN
            </text>
            <text
              x="56"
              y="78"
              fill="#cbd5e1"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="12.5"
              fontWeight="600"
              letterSpacing="3"
            >
              SHATTERED REALMS —— ONLINE WORLD
            </text>
          </svg>
        </div>

        <p className="text-slate-300 text-sm md:text-base leading-relaxed mb-6 max-w-lg">
          Explore five seamless biomes, customize your adventurer, forge interconnected gear,
          and venture forth with live multiplayer peers and synchronized world bosses—or journey
          solo anytime with the travel-ready offline engine.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {hasSavedCharacter && (
            <button
              onClick={onContinue}
              className="min-h-[48px] px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Continue · {savedName} (Lv {savedLevel})
            </button>
          )}
          <button
            onClick={onCreateNew}
            className={`min-h-[48px] px-6 py-3 rounded-lg font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              hasSavedCharacter
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            Create Adventurer
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[48px] px-5 py-3 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4 text-sky-400" />
            Import Save (.elderglen)
          </button>
          <button
            type="button"
            onClick={() => setShowDownloads(true)}
            className="min-h-[48px] px-5 py-3 rounded-lg bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/50 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-emerald-300" />
            Download APK / IPA / PC
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".aether,.aetherx,.elderglen,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {importError && (
          <p className="mt-3 text-xs text-rose-400 font-medium">{importError}</p>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-sky-400" />
            Online World WebSocket Sync
          </span>
          <span aria-hidden="true">·</span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            AES-256 Encrypted Saves
          </span>
          <span aria-hidden="true">·</span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Gemini &amp; Offline Local Narrative
          </span>
        </div>
      </div>

      <div className="text-xs text-slate-400 pointer-events-auto">
        WASD / Touch Stick Move · Space Jump · J Strike · K Aether Surge · E Talk / Gather · Drag Look
      </div>

      {passphraseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto">
          <form
            onSubmit={handleDecrypt}
            className="w-full max-w-sm rounded-xl bg-slate-900 border border-slate-700 p-6 shadow-2xl"
          >
            <h3 className="text-base font-semibold text-white">Decrypt Character Save</h3>
            <p className="text-xs text-slate-400 mt-1">
              Enter the passphrase used when this character save was exported.
            </p>
            <input
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Save passphrase"
              className="mt-4 w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
              autoFocus
            />
            {importError && <p className="mt-2 text-xs text-rose-400">{importError}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPassphraseModal(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Decrypt &amp; Load
              </button>
            </div>
          </form>
        </div>
      )}

      {showDownloads && <DownloadsModal onClose={() => setShowDownloads(false)} />}
    </div>
  );
};
