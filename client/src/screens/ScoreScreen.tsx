// client/src/screens/ScoreScreen.tsx
import { useApp } from '../context/AppContext';
import ScoreCard from '../components/ScoreCard';
import { t } from '../lib/i18n';

export default function ScoreScreen() {
  const { member } = useApp();

  if (!member) return null;

  return (
    <div className="page-container">
      <h1 className="text-2xl font-display font-bold text-slate-800 mb-2">{t('score.title')}</h1>
      <p className="text-sm text-slate-500 mb-6">
        Built from your real contribution history. Portable across all circles.
      </p>
      <ScoreCard memberId={member.id} />

      {/* Lender matching (Phase 4 / demo) */}
      <div className="mt-6">
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <h2 className="text-base font-display font-semibold text-slate-700">{t('lenders.title')}</h2>
            <span className="badge-warning text-xs">Demo</span>
          </div>
          <p className="text-xs text-slate-400 mb-4">{t('lenders.demoNotice')}</p>

          {[
            { name: 'KivaLink Microfinance', minScore: 40, rate: '12% p.a.' },
            { name: 'Amara Savings Partners', minScore: 60, rate: '10% p.a.' },
            { name: 'TrustFund Africa', minScore: 75, rate: '8% p.a.' },
            { name: 'Circle Credit Union', minScore: 85, rate: '7% p.a.' },
          ].map((lender) => (
            <LenderRow key={lender.name} lender={lender} />
          ))}
        </div>
      </div>
    </div>
  );
}

function LenderRow({ lender }: { lender: { name: string; minScore: number; rate: string } }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0">
      <div>
        <p className="text-sm font-medium text-slate-700">{lender.name}</p>
        <p className="text-xs text-slate-400">{t('lenders.minScore')}: {lender.minScore} · {lender.rate}</p>
      </div>
      <span className="text-xs text-slate-400 italic">Score needed: {lender.minScore}</span>
    </div>
  );
}
