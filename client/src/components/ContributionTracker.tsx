// client/src/components/ContributionTracker.tsx
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Circle, ContributionSchedule, LedgerEntry, markPaid } from '../lib/api';
import { t } from '../lib/i18n';

interface Props {
  circle: Circle;
  onPaid: () => void; // refresh parent on new payment
}

function formatDate(d: string | Date) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getStatus(schedule: ContributionSchedule, ledgerEntries: LedgerEntry[], memberId: string) {
  const paid = ledgerEntries.find(
    (e) =>
      e.memberId === memberId &&
      new Date(e.dueDate).toDateString() === new Date(schedule.dueDate).toDateString()
  );
  if (paid) {
    const onTime = new Date(paid.paidDate).getTime() <= new Date(paid.dueDate).getTime();
    return { status: 'paid' as const, paidDate: paid.paidDate, onTime };
  }
  const now = new Date();
  const due = new Date(schedule.dueDate);
  if (due < now) return { status: 'overdue' as const };
  return { status: 'upcoming' as const };
}

export default function ContributionTracker({ circle, onPaid }: Props) {
  const { member } = useApp();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (!member) return null;

  const schedules = circle.contributionSchedules || [];
  const ledger = circle.ledgerEntries || [];

  async function handleMarkPaid(schedule: ContributionSchedule) {
    if (!member) return;
    setError('');
    setLoading(schedule.id);
    try {
      await markPaid({ circleId: circle.id, memberId: member.id, scheduleId: schedule.id });
      onPaid();
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setLoading(null);
    }
  }

  return (
    <div>
      <h2 className="section-header">Contributions</h2>

      {error && (
        <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl border border-red-100 mb-3">
          {error}
        </div>
      )}

      <div className="space-y-2">
        {schedules.length === 0 && (
          <p className="text-slate-500 text-sm">No contribution schedule yet.</p>
        )}
        {schedules.map((s) => {
          const { status, paidDate, onTime } = getStatus(s, ledger, member.id);
          const isMarkingThis = loading === s.id;

          return (
            <div
              key={s.id}
              className="card flex items-center gap-3 py-3 px-4"
            >
              {/* Status indicator */}
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                status === 'paid'
                  ? onTime ? 'bg-brand-50' : 'bg-warm-100'
                  : status === 'overdue'
                  ? 'bg-red-50'
                  : 'bg-slate-100'
              }`}>
                {status === 'paid' ? (
                  <svg className={`w-4 h-4 ${onTime ? 'text-brand-600' : 'text-warm-500'}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : status === 'overdue' ? (
                  <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="9" />
                    <path strokeLinecap="round" d="M12 7v5l3 3" />
                  </svg>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700">${circle.contributionAmount}</p>
                <p className="text-xs text-slate-400">
                  {status === 'paid'
                    ? `Paid on ${formatDate(paidDate!)}${!onTime ? ' (late)' : ''}`
                    : status === 'overdue'
                    ? `Overdue — due ${formatDate(s.dueDate)}`
                    : `Due ${formatDate(s.dueDate)}`}
                </p>
              </div>

              {/* Action */}
              {status !== 'paid' && (
                <button
                  id={`mark-paid-${s.id}`}
                  onClick={() => handleMarkPaid(s)}
                  disabled={isMarkingThis}
                  className="btn-primary text-xs px-3 py-2 shrink-0"
                >
                  {isMarkingThis ? t('contribution.marking') : t('contribution.markPaid')}
                </button>
              )}
              {status === 'paid' && (
                <span className={`badge-${onTime ? 'success' : 'warning'} shrink-0`}>
                  {onTime ? 'On time' : 'Late'}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
