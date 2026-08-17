// client/src/screens/HomeScreen.tsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getMemberCircles, CircleMembership } from '../lib/api';
import { t } from '../lib/i18n';

export default function HomeScreen() {
  const { member } = useApp();
  const [memberships, setMemberships] = useState<CircleMembership[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!member) return;
    getMemberCircles(member.id)
      .then(setMemberships)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [member]);

  const freqLabel: Record<string, string> = {
    weekly: 'Weekly',
    biweekly: 'Every 2 Weeks',
    monthly: 'Monthly',
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="mb-6">
        <p className="text-sm text-slate-500 font-medium">{t('home.welcome')},</p>
        <h1 className="text-2xl font-display font-bold text-slate-800">{member?.name}</h1>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3 mb-8">
        <Link
          to="/circles/create"
          id="home-create-circle"
          className="card hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col items-center justify-center py-5 gap-2 text-center"
        >
          <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
            <svg className="w-5 h-5 text-brand-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <span className="text-sm font-semibold text-slate-700">{t('home.createCircle')}</span>
        </Link>
        <Link
          to="/circles/join"
          id="home-join-circle"
          className="card hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col items-center justify-center py-5 gap-2 text-center"
        >
          <div className="w-10 h-10 rounded-xl bg-warm-100 flex items-center justify-center">
            <svg className="w-5 h-5 text-warm-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0" />
            </svg>
          </div>
          <span className="text-sm font-semibold text-slate-700">{t('home.joinCircle')}</span>
        </Link>
      </div>

      {/* Circles list */}
      <div>
        <h2 className="section-header">{t('home.yourCircles')}</h2>
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="card animate-pulse-soft h-24" />
            ))}
          </div>
        ) : memberships.length === 0 ? (
          <div className="card-subtle text-center py-8">
            <p className="text-slate-500 text-sm">{t('home.noCircles')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {memberships.map((m) => (
              <Link
                key={m.id}
                to={`/circles/${m.circleId}`}
                id={`circle-card-${m.circleId}`}
                className="card flex items-center gap-4 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-brand-500 flex items-center justify-center shrink-0">
                  <span className="text-white font-display font-bold text-base">
                    {m.circle?.name?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 truncate">{m.circle?.name}</p>
                  <p className="text-sm text-slate-500">
                    ${m.circle?.contributionAmount} · {freqLabel[m.circle?.frequency || ''] || m.circle?.frequency}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-slate-400">Payout #{m.payoutPosition}</p>
                  <svg className="w-4 h-4 text-slate-300 ml-auto mt-1" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
