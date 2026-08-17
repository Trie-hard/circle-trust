// client/src/components/CircleCreation.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { createCircle } from '../lib/api';
import { t } from '../lib/i18n';

export default function CircleCreation() {
  const { member } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    contributionAmount: '',
    frequency: 'monthly',
    startDate: new Date().toISOString().split('T')[0],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!member) return;
    setError('');
    setLoading(true);
    try {
      const circle = await createCircle({
        name: form.name.trim(),
        contributionAmount: parseFloat(form.contributionAmount),
        frequency: form.frequency,
        startDate: form.startDate,
        creatorPhone: member.phone,
      });
      navigate(`/circles/${circle.id}`);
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

      <h1 className="text-2xl font-display font-bold text-slate-800 mb-6">{t('circle.create')}</h1>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label" htmlFor="circle-name">{t('circle.name')}</label>
            <input
              id="circle-name"
              type="text"
              className="input"
              placeholder={t('circle.namePlaceholder')}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="circle-amount">{t('circle.amount')}</label>
            <input
              id="circle-amount"
              type="number"
              min="1"
              step="0.01"
              className="input"
              placeholder="50.00"
              value={form.contributionAmount}
              onChange={(e) => setForm({ ...form, contributionAmount: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="circle-frequency">{t('circle.frequency')}</label>
            <select
              id="circle-frequency"
              className="input"
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
            >
              <option value="weekly">{t('circle.weekly')}</option>
              <option value="biweekly">{t('circle.biweekly')}</option>
              <option value="monthly">{t('circle.monthly')}</option>
            </select>
          </div>

          <div>
            <label className="label" htmlFor="circle-start-date">{t('circle.startDate')}</label>
            <input
              id="circle-start-date"
              type="date"
              className="input"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              required
            />
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl border border-red-100">
              {error}
            </div>
          )}

          <button
            id="circle-create-submit"
            type="submit"
            className="btn-primary w-full"
            disabled={loading}
          >
            {loading ? t('circle.creating') : t('circle.create')}
          </button>
        </form>
      </div>

      <div className="card-subtle mt-4 text-sm text-slate-500">
        <p>💡 After creating, you'll get an invite code to share with members. They can join at any time.</p>
      </div>
    </div>
  );
}
