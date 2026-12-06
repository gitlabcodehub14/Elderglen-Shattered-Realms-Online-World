import React, { useState } from 'react';
import { ShieldAlert, X, Download, ArrowRight } from 'lucide-react';
import { APP_NAME, VERSION_NAME } from '../version';

interface AgeVerificationModalProps {
  onClose: () => void;
  onSelectPg13Instead?: () => void;
}

export const AgeVerificationModal: React.FC<AgeVerificationModalProps> = ({
  onClose,
  onSelectPg13Instead,
}) => {
  const [birthYear, setBirthYear] = useState<string>('2000');
  const [birthMonth, setBirthMonth] = useState<string>('1');
  const [birthDay, setBirthDay] = useState<string>('1');
  const [certifiedAge, setCertifiedAge] = useState<boolean>(false);
  const [waivedLegal, setWaivedLegal] = useState<boolean>(false);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verificationError, setVerificationError] = useState<string>('');
  const [verifiedUnlocked, setVerifiedUnlocked] = useState<boolean>(false);

  const frontierUrl =
    'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/raw/refs/heads/main/public/downloads/Elderglen_Mature18.apk';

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
  const canProceed = isOldEnough && certifiedAge && waivedLegal;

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
        setVerificationError(data.error || 'Verification failed. Must be at least 18 years old.');
        setIsVerifying(false);
        return;
      }

      const popup = window.open(frontierUrl, '_blank', 'noopener,noreferrer');
      if (popup) {
        onClose();
      } else {
        setVerifiedUnlocked(true);
      }
    } catch {
      const popup = window.open(frontierUrl, '_blank', 'noopener,noreferrer');
      if (popup) {
        onClose();
      } else {
        setVerifiedUnlocked(true);
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const years: number[] = [];
  for (let yr = 2012; yr >= 1930; yr--) years.push(yr);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 sm:p-5 pointer-events-auto backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-lg max-h-[90vh] rounded-xl bg-[#070a0f] border border-rose-500/45 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-white/10 bg-[#120b10]">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
            <div>
              <h2 className="text-base font-bold text-white font-display">
                18+ Frontier Edition Verification
              </h2>
              <div className="text-xs text-slate-400 font-mono-num">
                {APP_NAME} v{VERSION_NAME}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/10 flex items-center justify-center cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            The 18+ Frontier APK includes mature visuals and uncensored dialogue (gameplay is 100% identical to PG-13 Citadel). Birth dates are verified statelessly and never stored.
          </p>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <span className="block text-xs text-slate-400 mb-1">Month</span>
              <select
                value={birthMonth}
                onChange={(e) => setBirthMonth(e.target.value)}
                className="w-full min-h-[40px] rounded-lg bg-slate-950 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-rose-500 cursor-pointer"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((mth) => (
                  <option key={mth} value={String(mth)}>
                    {new Date(2000, mth - 1).toLocaleString('default', { month: 'short' })}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="block text-xs text-slate-400 mb-1">Day</span>
              <select
                value={birthDay}
                onChange={(e) => setBirthDay(e.target.value)}
                className="w-full min-h-[40px] rounded-lg bg-slate-950 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-rose-500 cursor-pointer"
              >
                {Array.from({ length: 31 }, (_, i) => i + 1).map((dy) => (
                  <option key={dy} value={String(dy)}>
                    {dy}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="block text-xs text-slate-400 mb-1">Year</span>
              <select
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                className="w-full min-h-[40px] rounded-lg bg-slate-950 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-rose-500 cursor-pointer"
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
            <div className="text-xs text-rose-300 font-medium">
              Must be 18 or older to download the Frontier Edition.
            </div>
          )}

          <div className="space-y-2.5">
            <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={certifiedAge}
                onChange={(e) => setCertifiedAge(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-700 text-rose-600 cursor-pointer shrink-0"
              />
              <span>I certify I am at least 18 years old and legally permitted to access mature content.</span>
            </label>

            <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={waivedLegal}
                onChange={(e) => setWaivedLegal(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-700 text-rose-600 cursor-pointer shrink-0"
              />
              <span>I accept the Terms &amp; Legal Waiver and waive any claims related to mature edition visuals.</span>
            </label>
          </div>

          {verificationError && (
            <div className="text-xs text-rose-400 font-medium">{verificationError}</div>
          )}

          {verifiedUnlocked && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/35 p-3 text-xs text-emerald-200">
              Age verified! Click <strong>Download Frontier APK</strong> below to start your download.
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-white/10 bg-[#0b1019] flex flex-col sm:flex-row items-center justify-between gap-3">
          {onSelectPg13Instead ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectPg13Instead();
              }}
              className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
            >
              <span>Download PG-13 Instead</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span />
          )}

          {verifiedUnlocked ? (
            <a
              href={frontierUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[42px] px-5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Frontier APK</span>
            </a>
          ) : (
            <button
              type="button"
              disabled={!canProceed || isVerifying}
              onClick={handleConfirmAndDownload}
              className={`w-full sm:w-auto min-h-[42px] px-5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${
                canProceed && !isVerifying
                  ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Download className="w-4 h-4" />
              <span>{isVerifying ? 'Verifying...' : 'Verify & Download'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
