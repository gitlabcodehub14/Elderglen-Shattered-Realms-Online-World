import React, { useEffect, useState } from 'react';
import { FileText, Download, X, ShieldCheck } from 'lucide-react';
import { APP_NAME, VERSION_NAME } from '../../version';

export type LegalDocKey =
  | 'PRIVACY_POLICY.md'
  | 'TERMS_OF_SERVICE.md'
  | 'DATA_RETENTION_AND_DELETION_POLICY.md'
  | 'APPLE_APP_STORE_AND_CHROME_COMPLIANCE.md'
  | 'GOOGLE_PLAY_COMPLIANCE_CHECKLIST.md'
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
  { id: 'APPLE_APP_STORE_AND_CHROME_COMPLIANCE.md', label: 'Apple & Chrome' },
  { id: 'GOOGLE_PLAY_COMPLIANCE_CHECKLIST.md', label: 'Android / Google Play' },
  { id: 'COPYRIGHT_AND_TRADEMARKS.md', label: 'Copyright & IP' },
  { id: 'THIRD_PARTY_LICENSES.md', label: '3rd-Party Licenses' },
  { id: 'LEGAL_AND_INSURANCE_GUIDE.md', label: 'Legal & Insurance' },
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
          setContent('Unable to load legal document.');
        }
      })
      .catch(() => setContent('Unable to load legal document.'))
      .finally(() => setLoading(false));
  }, [selectedDoc]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 pointer-events-auto backdrop-blur-sm">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl bg-[#0b111a] border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white font-display">
                Legal, Privacy &amp; Compliance Center
              </h2>
              <p className="text-xs text-slate-400">
                {APP_NAME} · v{VERSION_NAME} · Apple, Android &amp; Google Chrome Compliance
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/downloads/Legal.zip"
              download="Legal.zip"
              className="min-h-[38px] px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Legal.zip</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Close Legal Center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Layout: Sidebar + Document Viewer */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-950/60 p-3 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto shrink-0">
            {LEGAL_DOC_LIST.map((doc) => {
              const active = doc.id === selectedDoc;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelectedDoc(doc.id)}
                  className={`px-3 py-2 rounded-lg text-left text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>{doc.label}</span>
                </button>
              );
            })}
          </aside>

          <div className="flex-1 overflow-y-auto p-6 bg-[#0b111a]">
            <div className="text-[11px] font-mono text-slate-500 mb-3 pb-2 border-b border-slate-800/80">
              Document: legal/{selectedDoc}
            </div>
            {loading ? (
              <div className="text-xs text-slate-400">Loading document...</div>
            ) : (
              <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-200 leading-relaxed">
                {content}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
