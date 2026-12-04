import React, { useRef, useState } from 'react';
import { Upload, Compass, Download, Home } from 'lucide-react';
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
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-5 sm:p-8 lg:p-12 pointer-events-none bg-gradient-to-r from-[#070a0f]/95 via-[#070a0f]/75 to-transparent overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-300 font-semibold tracking-wider uppercase">
          <Compass className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Elderglen: Shattered Realms —— Online World</span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {onExitToWebsite && (
            <button
              type="button"
              onClick={onExitToWebsite}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-white/10 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-amber-400" />
              <span>Portal</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowDownloads(true)}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-white/10 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Clients</span>
          </button>
          <PWAInstallButton />
        </div>
      </div>

      <div className="max-w-xl my-auto py-6 pointer-events-auto space-y-6">
        <svg
          viewBox="0 0 600 96"
          className="w-full max-w-lg h-auto overflow-visible"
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
            fontSize="40"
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
            fontSize="13.5"
            fontWeight="600"
            letterSpacing="2.4"
          >
            SHATTERED REALMS —— ONLINE WORLD
          </text>
        </svg>

        <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
          Bind wild frontier beasts into Spirit-Kin Companions, unleash combos with color-coded hit splats &amp; emotes, and battle synchronized World Bosses.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {hasSavedCharacter && (
            <button
              onClick={onContinue}
              className="min-h-[48px] px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
            >
              Continue · {savedName} (Lv {savedLevel})
            </button>
          )}
          <button
            onClick={onCreateNew}
            className={`min-h-[48px] px-6 py-2.5 rounded-lg font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
              hasSavedCharacter
                ? 'bg-slate-900 hover:bg-slate-800 text-slate-100 border border-white/15'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            Create Adventurer
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[48px] px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-white/15 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4 text-sky-400" />
            <span>Import Save</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".aether,.aetherx,.elderglen,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {importError && <p className="text-sm text-rose-400 font-medium">{importError}</p>}
      </div>

      <div className="text-xs text-slate-400 font-mono-num pointer-events-auto">
        WASD Move · Space Jump · J Strike · K Surge · F Bind · 1–5 Emotes · E Interact
      </div>

      {passphraseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto">
          <form
            onSubmit={handleDecrypt}
            className="w-full max-w-sm rounded-xl bg-[#0b1019] border border-white/15 p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-white font-display">Decrypt Save</h3>
            <input
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Save passphrase"
              className="mt-4 w-full min-h-[42px] rounded-lg bg-slate-950 border border-white/15 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              autoFocus
            />
            {importError && <p className="mt-2 text-xs text-rose-400">{importError}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPassphraseModal(null)}
                className="min-h-[38px] px-4 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[38px] px-4 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Unlock
              </button>
            </div>
          </form>
        </div>
      )}

      {showDownloads && <DownloadsModal onClose={() => setShowDownloads(false)} />}
    </div>
  );
};
