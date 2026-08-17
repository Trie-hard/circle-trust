// client/src/components/LedgerVerifyView.tsx
import { useState } from 'react';
import { Circle, LedgerEntry, simulateTamper } from '../lib/api';
import { verifyChain, VerifyResult } from '../lib/ledger/verifyChain';
import { t } from '../lib/i18n';

interface Props {
  circle: Circle;
  devMode?: boolean;
  onTampered: () => void;
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function truncateHash(h: string) {
  return `${h.slice(0, 8)}…${h.slice(-6)}`;
}

export default function LedgerVerifyView({ circle, devMode, onTampered }: Props) {
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [tamperLoading, setTamperLoading] = useState(false);
  const [tamperMsg, setTamperMsg] = useState('');
  const [showEntries, setShowEntries] = useState(false);

  const entries: LedgerEntry[] = (circle.ledgerEntries || []) as LedgerEntry[];

  async function runVerify() {
    setVerifying(true);
    setResult(null);
    try {
      const mapped = entries.map((e) => ({
        id: e.id,
        circleId: e.circleId,
        memberId: e.memberId,
        amount: e.amount,
        dueDate: typeof e.dueDate === 'string' ? e.dueDate : new Date(e.dueDate).toISOString(),
        paidDate: typeof e.paidDate === 'string' ? e.paidDate : new Date(e.paidDate).toISOString(),
        previousHash: e.previousHash,
        hash: e.hash,
      }));
      const r = await verifyChain(mapped);
      setResult(r);
    } catch {
      setResult({ valid: false, reason: 'Verification failed unexpectedly.', checkedCount: 0 });
    } finally {
      setVerifying(false);
    }
  }

  async function handleSimulateTamper() {
    setTamperMsg('');
    setTamperLoading(true);
    try {
      const r = await simulateTamper(circle.id);
      setTamperMsg(r.message);
      onTampered(); // reload the circle data
    } catch (err: any) {
      setTamperMsg(err.message || 'Failed');
    } finally {
      setTamperLoading(false);
    }
  }

  return (
    <div>
      <h2 className="section-header">{t('ledger.title')}</h2>

      <div className="card mb-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm font-medium text-slate-600">{entries.length} ledger {entries.length === 1 ? 'entry' : 'entries'}</p>
            <p className="text-xs text-slate-400 mt-0.5">SHA-256 hash chain</p>
          </div>
          <button
            id="verify-chain-btn"
            onClick={runVerify}
            disabled={verifying || entries.length === 0}
            className="btn-secondary text-sm"
          >
            {verifying ? t('ledger.verifying') : 'Verify Chain'}
          </button>
        </div>

        {/* Verification result */}
        {result && (
          <div className={`rounded-xl px-4 py-3 border text-sm flex items-start gap-2 ${
            result.valid
              ? 'bg-brand-50 border-brand-200 text-brand-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}>
            <span className="text-lg leading-none">
              {result.valid ? '✅' : '⚠️'}
            </span>
            <div>
              <p className="font-semibold">
                {result.valid
                  ? t('ledger.verified')
                  : t('ledger.tampered', { index: (result.brokenAtIndex ?? 0) + 1 })}
              </p>
              {!result.valid && result.reason && (
                <p className="text-xs mt-0.5 opacity-80">{result.reason}</p>
              )}
              <p className="text-xs mt-1 opacity-70">{result.checkedCount} {t('ledger.entries')}</p>
            </div>
          </div>
        )}

        {entries.length === 0 && (
          <p className="text-sm text-slate-400">No entries yet. Mark contributions as paid to build the ledger.</p>
        )}
      </div>

      {/* Ledger entries */}
      {entries.length > 0 && (
        <div className="card mb-4">
          <button
            onClick={() => setShowEntries(!showEntries)}
            className="w-full flex items-center justify-between text-sm font-medium text-slate-600"
          >
            <span>{t('ledger.details')}</span>
            <svg className={`w-4 h-4 transition-transform ${showEntries ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {showEntries && (
            <div className="mt-3 space-y-2">
              {entries.map((e, i) => (
                <div key={e.id} className={`text-xs rounded-lg px-3 py-2 font-mono ${e.isTampered ? 'bg-red-50 border border-red-200' : 'bg-slate-50 border border-slate-100'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-600">#{i + 1}</span>
                    {e.isTampered && <span className="badge-error">tampered (demo)</span>}
                  </div>
                  <div className="text-slate-500 space-y-0.5">
                    <div>amount: <span className="text-slate-700">${e.amount}</span></div>
                    <div>due: <span className="text-slate-700">{formatDate(e.dueDate)}</span></div>
                    <div>hash: <span className="text-slate-700">{truncateHash(e.hash)}</span></div>
                    <div>prev: <span className="text-slate-700">{truncateHash(e.previousHash)}</span></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Dev-only tamper control */}
      {devMode && (
        <div className="card border-2 border-dashed border-orange-300 bg-orange-50">
          <p className="text-xs font-semibold text-orange-700 uppercase tracking-wider mb-2">⚙️ Dev / Demo Only</p>
          <p className="text-sm text-orange-700 mb-3">{t('ledger.tamperWarning')}</p>
          {tamperMsg && (
            <p className="text-xs text-orange-800 bg-orange-100 rounded-lg px-3 py-2 mb-3 font-mono">{tamperMsg}</p>
          )}
          <button
            id="simulate-tamper-btn"
            onClick={handleSimulateTamper}
            disabled={tamperLoading || entries.length === 0}
            className="btn-danger text-sm w-full"
          >
            {tamperLoading ? t('ledger.tampering') : t('ledger.simulateTamper')}
          </button>
        </div>
      )}
    </div>
  );
}
