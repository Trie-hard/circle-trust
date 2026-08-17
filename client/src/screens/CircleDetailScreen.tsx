// client/src/screens/CircleDetailScreen.tsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getCircle, Circle } from '../lib/api';
import { useApp } from '../context/AppContext';
import ContributionTracker from '../components/ContributionTracker';
import LedgerVerifyView from '../components/LedgerVerifyView';
import { t } from '../lib/i18n';

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  function handleCopy() {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button onClick={handleCopy} className="ml-2 text-brand-500 hover:text-brand-700 transition-colors">
      {copied ? (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      ) : (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
        </svg>
      )}
    </button>
  );
}

const freqLabel: Record<string, string> = {
  weekly: 'Weekly',
  biweekly: 'Every 2 Weeks',
  monthly: 'Monthly',
};

export default function CircleDetailScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { member } = useApp();
  const [circle, setCircle] = useState<Circle | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'contributions' | 'ledger' | 'members'>('contributions');

  const devMode = (import.meta as { env?: { DEV?: boolean } }).env?.DEV || localStorage.getItem('ct_devmode') === 'true';

  async function loadCircle() {
    if (!id) return;
    try {
      const c = await getCircle(id);
      setCircle(c);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadCircle(); }, [id]);

  if (loading) {
    return (
      <div className="page-container">
        <div className="space-y-4">
          <div className="h-8 bg-slate-100 rounded-xl animate-pulse-soft w-2/3" />
          <div className="card animate-pulse-soft h-32" />
        </div>
      </div>
    );
  }

  if (!circle) {
    return (
      <div className="page-container">
        <p className="text-slate-500">Circle not found.</p>
      </div>
    );
  }



  return (
    <div className="page-container">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-5 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>

      {/* Circle header */}
      <div className="card mb-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-brand-500 flex items-center justify-center shrink-0">
            <span className="text-white font-display font-bold text-xl">{circle.name.charAt(0)}</span>
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-display font-bold text-slate-800">{circle.name}</h1>
            <p className="text-sm text-slate-500">${circle.contributionAmount} · {freqLabel[circle.frequency] || circle.frequency}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="card-subtle">
            <p className="text-xs text-slate-400">Invite Code</p>
            <div className="flex items-center mt-0.5">
              <span className="text-sm font-mono font-semibold text-slate-700 tracking-widest">{circle.inviteCode}</span>
              <CopyButton text={circle.inviteCode} />
            </div>
          </div>
          <div className="card-subtle">
            <p className="text-xs text-slate-400">Members</p>
            <p className="text-sm font-semibold text-slate-700 mt-0.5">{circle.memberships?.length || 0}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-5">
        {(['contributions', 'ledger', 'members'] as const).map((tab) => (
          <button
            key={tab}
            id={`tab-${tab}`}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all duration-150 ${
              activeTab === tab
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'contributions' && (
        <ContributionTracker circle={circle} onPaid={loadCircle} />
      )}

      {activeTab === 'ledger' && (
        <LedgerVerifyView
          circle={circle}
          devMode={devMode}
          onTampered={loadCircle}
        />
      )}

      {activeTab === 'members' && (
        <div>
          <h2 className="section-header">{t('circle.members')}</h2>
          <div className="space-y-2">
            {circle.memberships?.map((m) => (
              <div key={m.id} className="card flex items-center gap-3 py-3">
                <div className="w-9 h-9 rounded-xl bg-slate-200 flex items-center justify-center shrink-0">
                  <span className="text-slate-600 font-semibold text-sm">{m.member?.name?.charAt(0)}</span>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-700">{m.member?.name}</p>
                  <p className="text-xs text-slate-400">{m.member?.phone}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-slate-500">Payout #{m.payoutPosition}</p>
                  {m.memberId === member?.id && (
                    <span className="badge-success text-xs">You</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Disputes */}
          {(circle.disputes?.length ?? 0) > 0 && (
            <div className="mt-5">
              <h3 className="text-base font-semibold text-slate-700 mb-2">Active Disputes</h3>
              {circle.disputes?.map((d) => (
                <div key={d.id} className="card border-l-4 border-warm-400 py-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="badge-warning">{t('dispute.active')}</span>
                    <span className="text-xs text-slate-400">by {d.member?.name}</span>
                  </div>
                  <p className="text-sm text-slate-600">{d.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
