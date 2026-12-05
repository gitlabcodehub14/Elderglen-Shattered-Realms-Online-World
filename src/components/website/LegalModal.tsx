import React, { useEffect, useState } from 'react';
import { FileText, Download, X, ShieldCheck } from 'lucide-react';
import { APP_NAME, VERSION_NAME } from '../../version';
import { handleSafeDownloadClick } from '../../utils/safeDownload';

export type LegalDocKey =
  | 'PRIVACY_POLICY.md'
  | 'TERMS_OF_SERVICE.md'
  | 'DATA_RETENTION_AND_DELETION_POLICY.md'
  | 'APPLE_APP_STORE_AND_CHROME_COMPLIANCE.md'
  | 'COPYRIGHT_AND_TRADEMARKS.md'
  | 'THIRD_PARTY_LICENSES.md'
  | 'LEGAL_AND_INSURANCE_GUIDE.md'
  | 'LICENSE';

interface LegalModalProps {
  initialDoc?: LegalDocKey;
  onClose: () => void;
}

const LEGAL_DOC_LIST: Array<{ id: LegalDocKey; label: string }> = [
  { id: 'PRIVACY_POLICY.md', label: 'Privacy Policy' },
  { id: 'TERMS_OF_SERVICE.md', label: 'Terms & EULA' },
  { id: 'DATA_RETENTION_AND_DELETION_POLICY.md', label: 'Data Deletion' },
  { id: 'COPYRIGHT_AND_TRADEMARKS.md', label: 'Copyright & IP' },
  { id: 'APPLE_APP_STORE_AND_CHROME_COMPLIANCE.md', label: 'Apple & Chrome' },
  { id: 'THIRD_PARTY_LICENSES.md', label: 'Open Source' },
  { id: 'LICENSE', label: 'Proprietary License' },
];

export const LegalModal: React.FC<LegalModalProps> = ({
  initialDoc = 'PRIVACY_POLICY.md',
  onClose,
}) => {
  const [selectedDoc, setSelectedDoc] = useState<LegalDocKey>(initialDoc);
  const [content, setContent] = useState<string>('Loading document...');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/legal/${encodeURIComponent(selectedDoc)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && typeof data.content === 'string') {
          setContent(data.content);
        } else {
          setContent('Unable to load document.');
        }
      })
      .catch(() => setContent('Unable to load document.'))
      .finally(() => setLoading(false));
  }, [selectedDoc]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 pointer-events-auto backdrop-blur-sm">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-xl bg-[#070a0f] border border-white/15 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-white/10 bg-[#0b1019]">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white font-display">
                Legal &amp; Privacy Center
              </h2>
              <p className="text-xs text-slate-400 font-mono-num">
                {APP_NAME} · v{VERSION_NAME}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="/downloads/Legal.zip"
              download="Legal.zip"
              onClick={(e) => handleSafeDownloadClick(e, '/downloads/Legal.zip', 'Legal.zip')}
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Legal.zip</span>
            </a>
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

        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          <aside className="w-full md:w-60 border-b md:border-b-0 md:border-r border-white/10 bg-[#090d14] p-3 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto shrink-0">
            {LEGAL_DOC_LIST.map((doc) => {
              const active = doc.id === selectedDoc;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelectedDoc(doc.id)}
                  className={`min-h-[40px] px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>{doc.label}</span>
                </button>
              );
            })}
          </aside>

          <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-[#070a0f]">
            {loading ? (
              <div className="text-sm text-slate-400">Loading...</div>
            ) : (
              <pre className="whitespace-pre-wrap font-sans text-sm text-slate-200 leading-relaxed max-w-3xl">
                {content}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
