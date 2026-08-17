// client/src/components/MemberInvite.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { joinCircle } from '../lib/api';
import { t } from '../lib/i18n';

export default function MemberInvite() {
  const { member } = useApp();
  const navigate = useNavigate();
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!member) return;
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const membership = await joinCircle({
        inviteCode: inviteCode.trim().toUpperCase(),
        memberPhone: member.phone,
      });
      setSuccess(`${t('circle.joined')} — ${membership.circle?.name}`);
      setTimeout(() => navigate(`/circles/${membership.circleId}`), 1200);
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setLoading(false);
    }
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

      <h1 className="text-2xl font-display font-bold text-slate-800 mb-6">{t('circle.join')}</h1>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label" htmlFor="invite-code">{t('circle.inviteCode')}</label>
            <input
              id="invite-code"
              type="text"
              className="input font-mono tracking-widest text-center text-lg uppercase"
              placeholder={t('circle.enterCode')}
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              required
              maxLength={10}
              autoComplete="off"
              spellCheck={false}
            />
            <p className="text-xs text-slate-400 mt-1.5">Ask your circle organizer for the 10-character code.</p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl border border-red-100">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-brand-50 text-brand-700 text-sm px-4 py-3 rounded-xl border border-brand-100 flex items-center gap-2">
              <span>✅</span> {success}
            </div>
          )}

          <button
            id="join-circle-submit"
            type="submit"
            className="btn-primary w-full"
            disabled={loading || inviteCode.length < 3}
          >
            {loading ? t('circle.joining') : t('circle.join')}
          </button>
        </form>
      </div>
    </div>
  );
}
