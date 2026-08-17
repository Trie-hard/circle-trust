// client/src/screens/AuthScreen.tsx
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { registerMember } from '../lib/api';
import { t } from '../lib/i18n';

export default function AuthScreen() {
  const { setMember } = useApp();
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const member = await registerMember({ phone: phone.trim(), name: name.trim() });
      setMember(member);
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-warm-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm animate-slide-up">
        {/* Logo mark */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-brand-500 flex items-center justify-center mb-4 shadow-lg">
            <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 3" strokeLinecap="round" />
            </svg>
          </div>
          <h1 className="text-3xl font-display font-bold text-slate-800">{t('app.name')}</h1>
          <p className="text-slate-500 text-sm mt-1 text-center">{t('auth.subtitle')}</p>
        </div>

        <div className="card shadow-lg">
          <h2 className="text-lg font-display font-semibold text-slate-800 mb-5">{t('auth.welcome')}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="auth-name">{t('auth.name')}</label>
              <input
                id="auth-name"
                type="text"
                className="input"
                placeholder={t('auth.namePlaceholder')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>
            <div>
              <label className="label" htmlFor="auth-phone">{t('auth.phone')}</label>
              <input
                id="auth-phone"
                type="tel"
                className="input"
                placeholder={t('auth.phonePlaceholder')}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                autoComplete="tel"
              />
              <p className="text-xs text-slate-400 mt-1.5">Used to receive SMS reminders. No password required.</p>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl border border-red-100">
                {error}
              </div>
            )}

            <button
              id="auth-submit"
              type="submit"
              className="btn-primary w-full mt-2"
              disabled={loading || !phone || !name}
            >
              {loading ? t('auth.registering') : t('auth.register')}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6 px-4">
          CircleTrust does not move or custody money — it is a trust and record-keeping layer on top of savings circles.
        </p>
      </div>
    </div>
  );
}
