// client/src/components/ScoreCard.tsx
import { useEffect, useState } from 'react';
import { ScoreData, getMemberScore } from '../lib/api';
import { t } from '../lib/i18n';
import QRExport from './QRExport';

interface Props {
  memberId: string;
}

function ScoreArc({ score }: { score: number }) {
  // SVG arc for score visualization
  const radius = 52;
  const _circumference = Math.PI * radius; // half circle — used for reference
  void _circumference;

  return (
    <div className="relative flex flex-col items-center justify-center w-40 h-24 mx-auto">
      <svg width="160" height="96" viewBox="0 0 160 96" className="overflow-visible">
        {/* Background arc */}
        <path
          d="M 16 80 A 64 64 0 0 1 144 80"
          fill="none"
          stroke="hsl(220,15%,92%)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Foreground arc */}
        <path
          d="M 16 80 A 64 64 0 0 1 144 80"
          fill="none"
          stroke={score >= 70 ? 'hsl(158,55%,40%)' : score >= 40 ? 'hsl(36,82%,46%)' : 'hsl(0,75%,55%)'}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${(score / 100) * 201} 201`}
          className="transition-all duration-1000"
        />
      </svg>
      <div className="absolute bottom-0 flex flex-col items-center">
        <span className="text-4xl font-display font-bold text-slate-800 leading-none">{score}</span>
        <span className="text-xs text-slate-400 mt-0.5">{t('score.outOf')}</span>
      </div>
    </div>
  );
}

function ScoreBar({ label, value, max, weight, color }: {
  label: string;
  value: number;
  max: number;
  weight: string;
  color: string;
}) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        <span className="text-xs text-slate-400">{weight}</span>
      </div>
      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <p className="text-xs text-slate-500 mt-0.5 text-right">{Math.round(value * 10) / 10} / {max}</p>
    </div>
  );
}

export default function ScoreCard({ memberId }: Props) {
  const [data, setData] = useState<ScoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showQR, setShowQR] = useState(false);

  useEffect(() => {
    getMemberScore(memberId)
      .then(setData)
      .catch((e) => setError(e.message || t('errors.generic')))
      .finally(() => setLoading(false));
  }, [memberId]);

  if (loading) {
    return (
      <div className="card animate-pulse-soft h-48 flex items-center justify-center text-slate-400">
        Calculating score...
      </div>
    );
  }

  if (error) {
    return <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl">{error}</div>;
  }

  if (!data) return null;

  if (data.totalContributions === 0) {
    return (
      <div className="card text-center py-8">
        <p className="text-slate-500 text-sm">{t('score.noHistory')}</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="section-header">{t('score.title')}</h2>

      {/* Score card */}
      <div className="card mb-4">
        <ScoreArc score={data.score} />

        <div className="space-y-4 mt-6">
          <ScoreBar
            label={t('score.onTimeRate')}
            value={Math.round(data.onTimeRate * 100)}
            max={100}
            weight={t('score.onTimeWeight')}
            color="hsl(158,55%,40%)"
          />
          <ScoreBar
            label={t('score.longestStreak')}
            value={data.longestStreak}
            max={12}
            weight={t('score.streakWeight')}
            color="hsl(36,82%,46%)"
          />
          <ScoreBar
            label={t('score.tenure')}
            value={data.tenureMonths}
            max={24}
            weight={t('score.tenureWeight')}
            color="hsl(220,55%,55%)"
          />
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span>{data.onTimeCount} / {data.totalContributions} on-time</span>
          <span>{data.longestStreak} {t('score.consecutive')}</span>
          <span>{data.tenureMonths} {t('score.months')}</span>
        </div>
      </div>

      {/* Explanation */}
      <div className="card-subtle mb-4">
        <p className="text-sm font-semibold text-slate-700 mb-1">💡 {t('score.explanation')}</p>
        <p className="text-sm text-slate-500 leading-relaxed">{t('score.explanationText')}</p>
      </div>

      {/* Export QR */}
      <button
        id="export-qr-btn"
        onClick={() => setShowQR(!showQR)}
        className="btn-secondary w-full mb-3"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
          <rect x="3" y="14" width="7" height="7" /><path d="M14 14h.01M14 18h.01M18 14h.01M18 18h.01" strokeLinecap="round" />
        </svg>
        {t('score.exportQR')}
      </button>

      {showQR && data && (
        <QRExport scoreData={data} />
      )}
    </div>
  );
}
