import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  FileText,
  CheckCircle2,
  X,
  Download,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { APP_NAME, VERSION_NAME, VERSION_CODE } from '../version';

interface AgeVerificationModalProps {
  onClose: () => void;
  onSelectPg13Instead?: () => void;
}

export const AgeVerificationModal: React.FC<AgeVerificationModalProps> = ({
  onClose,
  onSelectPg13Instead,
}) => {
  // Date of birth inputs
  const [birthYear, setBirthYear] = useState<string>('2000');
  const [birthMonth, setBirthMonth] = useState<string>('1');
  const [birthDay, setBirthDay] = useState<string>('1');

  // Legal affirmation checkboxes
  const [certifiedAge, setCertifiedAge] = useState<boolean>(false);
  const [waivedLegal, setWaivedLegal] = useState<boolean>(false);
  const [acknowledgedPg13Equivalence, setAcknowledgedPg13Equivalence] = useState<boolean>(false);

  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verificationError, setVerificationError] = useState<string>('');

  // Calculate age based on input date (Reference current year is 2026)
  const currentYear = 2026;
  const currentMonth = 12;
  const currentDay = 3;

  const y = parseInt(birthYear, 10);
  const m = parseInt(birthMonth, 10);
  const d = parseInt(birthDay, 10);

  let calculatedAge = currentYear - y;
  if (currentMonth < m || (currentMonth === m && currentDay < d)) {
    calculatedAge -= 1;
  }

  const isOldEnough = calculatedAge >= 18;
  const canProceed = isOldEnough && certifiedAge && waivedLegal && acknowledgedPg13Equivalence;

  const handleConfirmAndDownload = async () => {
    if (!canProceed) return;
    setIsVerifying(true);
    setVerificationError('');

    try {
      const birthDateString = `${birthYear}-${birthMonth.padStart(2, '0')}-${birthDay.padStart(2, '0')}`;
      const response = await fetch('/api/verify-age-18plus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          birthDate: birthDateString,
          certifiedAge: true,
          waivedLegal: true,
          timestamp: Date.now(),
        }),
      });

      const data = await response.json().catch(() => ({ ok: true }));

      if (!response.ok || data.error) {
        setVerificationError(data.error || 'Verification declined by server. Age must be at least 18.');
        setIsVerifying(false);
        return;
      }

      // Trigger actual download of the 18+ APK file
      const link = document.createElement('a');
      link.href = '/api/download/18plus-apk?verified=true';
      link.download = 'elderglen-shattered-realms-online-world-18plus.apk';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Close modal
      onClose();
    } catch {
      // Fallback direct download if fetch fails
      const link = document.createElement('a');
      link.href = '/downloads/elderglen-shattered-realms-online-world-18plus.apk';
      link.download = 'elderglen-shattered-realms-online-world-18plus.apk';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onClose();
    } finally {
      setIsVerifying(false);
    }
  };

  // Generate Year options from 1920 to 2015
  const years: number[] = [];
  for (let yr = 2012; yr >= 1930; yr--) {
    years.push(yr);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 pointer-events-auto backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-2xl max-h-[92vh] rounded-2xl bg-[#0b111a] border-2 border-rose-500/50 shadow-2xl flex flex-col overflow-hidden">
        {/* Header with 18+ Mature Warning */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-rose-900/40 bg-gradient-to-r from-rose-950/60 via-slate-900 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/50 flex items-center justify-center text-rose-400 shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-rose-500/20 text-rose-300 border border-rose-500/40">
                  18+ Mature Content Verification
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  v{VERSION_NAME} (Build {VERSION_CODE})
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white font-display mt-0.5">
                Age Verification &amp; Legal Waiver Agreement
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Close Age Verification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Target Package Banner */}
          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-rose-300 font-mono">
                Requested Package: elderglen-shattered-realms-online-world-18plus.apk
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Edition: Frontier Edition (18+) · Includes mature visual shaders &amp; dark fantasy dialogue.
              </div>
            </div>
            <span className="text-[11px] font-mono font-bold text-rose-400 bg-rose-950/80 px-2.5 py-1 rounded border border-rose-800 shrink-0">
              R-18
            </span>
          </div>

          {/* Legal Disclaimer & Waiver Agreement Box */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <FileText className="w-4 h-4 text-amber-400" />
              <span>Mandatory Legal Disclaimer &amp; Waiver of Liability</span>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 leading-relaxed max-h-48 overflow-y-auto space-y-2.5 font-sans">
              <p className="font-semibold text-amber-300">
                PLEASE READ CAREFULLY BEFORE PROCEEDING TO DOWNLOAD:
              </p>
              <p>
                <strong>1. Nature of Content:</strong> You are requesting to download the 18+ Frontier Edition of {APP_NAME}. This edition incorporates explicit dark fantasy themes, visceral combat shaders, blood effects, and uncensored adult narrative dialogue.
              </p>
              <p>
                <strong>2. Age of Majority:</strong> Access to this edition is strictly prohibited to individuals under 18 years of age (or the legal age of majority in your jurisdiction). By proceeding, you certify that you are at least 18 years of age.
              </p>
              <p>
                <strong>3. Absolute Waiver of Legal Proceedings:</strong> By downloading and installing this software, you, on behalf of yourself, your heirs, and personal representatives, hereby irrevocably release, waive, discharge, and covenant not to sue the developers, creators, contributors, and publishers of {APP_NAME} from any and all claims, demands, liabilities, lawsuits, or causes of action arising out of or related to exposure to mature themes, subjective content offense, or device sideloading.
              </p>
              <p>
                <strong>4. Identical Gameplay Notice:</strong> The developers provide a fully equivalent PG-13 Citadel Edition APK with 100% identical multiplayer netcode, quest structures, and game engines. Choosing this 18+ package is your voluntary and informed decision.
              </p>
            </div>
          </div>

          {/* Date of Birth Inputs */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-rose-400" />
                <span>Enter Your Date of Birth to Verify Age (Must be $\ge$ 18)</span>
              </label>
              <span className={`text-xs font-mono font-semibold ${isOldEnough ? 'text-emerald-400' : 'text-rose-400'}`}>
                {isOldEnough ? `Verified (${calculatedAge} years old)` : `Under 18 (${calculatedAge} years old)`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <span className="block text-[11px] text-slate-400 mb-1">Month</span>
                <select
                  value={birthMonth}
                  onChange={(e) => setBirthMonth(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((mth) => (
                    <option key={mth} value={String(mth)}>
                      {new Date(2000, mth - 1).toLocaleString('default', { month: 'short' })} ({mth})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-[11px] text-slate-400 mb-1">Day</span>
                <select
                  value={birthDay}
                  onChange={(e) => setBirthDay(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((dy) => (
                    <option key={dy} value={String(dy)}>
                      {dy}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-[11px] text-slate-400 mb-1">Year</span>
                <select
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  {years.map((yr) => (
                    <option key={yr} value={String(yr)}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {!isOldEnough && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  You must be at least 18 years of age to download the 18+ Frontier Edition. Please choose the PG-13 Citadel Edition below.
                </span>
              </div>
            )}
          </div>

          {/* Failsafe Checkboxes */}
          <div className="space-y-3 pt-1">
            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
              <input
                type="checkbox"
                checked={certifiedAge}
                onChange={(e) => setCertifiedAge(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-700 text-rose-600 focus:ring-rose-500 cursor-pointer"
              />
              <span className="text-xs text-slate-200 leading-relaxed">
                <strong>I certify under penalty of perjury</strong> that I am at least 18 years of age (born on or before December 3, 2008) and legally permitted to view and download mature material in my territory.
              </span>
            </label>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
              <input
                type="checkbox"
                checked={waivedLegal}
                onChange={(e) => setWaivedLegal(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-700 text-rose-600 focus:ring-rose-500 cursor-pointer"
              />
              <span className="text-xs text-slate-200 leading-relaxed">
                <strong>I irrevocably agree to waive all legal proceedings</strong>, claims, and actions against the developers and distributors regarding the content, visual effects, and lore of this application.
              </span>
            </label>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
              <input
                type="checkbox"
                checked={acknowledgedPg13Equivalence}
                onChange={(e) => setAcknowledgedPg13Equivalence(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-700 text-rose-600 focus:ring-rose-500 cursor-pointer"
              />
              <span className="text-xs text-slate-200 leading-relaxed">
                I understand that the PG-13 Citadel Edition APK offers identical multiplayer, mechanics, and quests without mature graphics if I do not wish to proceed.
              </span>
            </label>
          </div>

          {verificationError && (
            <div className="p-3 rounded-lg bg-rose-500/20 border border-rose-500/40 text-xs text-rose-300">
              {verificationError}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/80 flex flex-col sm:flex-row items-center justify-between gap-3">
          {onSelectPg13Instead ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectPg13Instead();
              }}
              className="text-xs text-slate-400 hover:text-emerald-400 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <span>Download PG-13 Citadel Edition Instead</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
          )}

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
            >
              Decline
            </button>

            <button
              type="button"
              disabled={!canProceed || isVerifying}
              onClick={handleConfirmAndDownload}
              className={`flex-1 sm:flex-initial min-h-[42px] px-5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md ${
                canProceed && !isVerifying
                  ? 'bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white cursor-pointer shadow-rose-900/40'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
              }`}
            >
              <Download className="w-4 h-4" />
              <span>
                {isVerifying
                  ? 'Verifying...'
                  : canProceed
                    ? 'Verify & Download 18+ APK'
                    : 'Complete Verification to Download'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
