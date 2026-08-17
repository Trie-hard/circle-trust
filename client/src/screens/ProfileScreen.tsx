// client/src/screens/ProfileScreen.tsx
import { useApp } from '../context/AppContext';
import { t, supportedLocales, Locale } from '../lib/i18n';

export default function ProfileScreen() {
  const { member, setMember, locale, changeLocale } = useApp();

  function handleSignOut() {
    setMember(null);
  }

  return (
    <div className="page-container">
      <h1 className="text-2xl font-display font-bold text-slate-800 mb-6">{t('nav.profile')}</h1>

      {/* Member info */}
      <div className="card mb-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-500 flex items-center justify-center shrink-0">
            <span className="text-white font-display font-bold text-2xl">{member?.name?.charAt(0)}</span>
          </div>
          <div>
            <p className="text-lg font-display font-semibold text-slate-800">{member?.name}</p>
            <p className="text-sm text-slate-500">{member?.phone}</p>
          </div>
        </div>
      </div>

      {/* Language selector */}
      <div className="card mb-4">
        <p className="text-sm font-semibold text-slate-700 mb-3">Language</p>
        <div className="flex gap-2">
          {supportedLocales.map((loc) => (
            <button
              key={loc.code}
              id={`locale-${loc.code}`}
              onClick={() => changeLocale(loc.code as Locale)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all duration-150 ${
                locale === loc.code
                  ? 'bg-brand-500 text-white border-brand-500'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'
              }`}
            >
              {loc.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scope notice */}
      <div className="card-subtle mb-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">About CircleTrust</p>
        <p className="text-sm text-slate-600 leading-relaxed">
          CircleTrust does not move or custody money — it is a trust and record-keeping layer on top of savings circles that already handle transfers themselves.
        </p>
        <p className="text-sm text-slate-500 mt-2 leading-relaxed">
          Your reliability score is calculated from your own contribution history. Nothing is shared with lenders without your explicit consent.
        </p>
      </div>

      {/* Dev mode toggle */}
      <div className="card mb-4">
        <p className="text-sm font-semibold text-slate-700 mb-1">Developer Mode</p>
        <p className="text-xs text-slate-400 mb-3">Enables the "Simulate Tampering" button on the ledger view (for demos and testing only).</p>
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-slate-600">Enable dev mode</span>
          <input
            type="checkbox"
            id="devmode-toggle"
            defaultChecked={(import.meta as { env?: { DEV?: boolean } }).env?.DEV || localStorage.getItem('ct_devmode') === 'true'}
            onChange={(e) => localStorage.setItem('ct_devmode', String(e.target.checked))}
            className="w-4 h-4 rounded accent-brand-500"
          />
        </label>
      </div>

      {/* Sign out */}
      <button
        id="sign-out-btn"
        onClick={handleSignOut}
        className="btn-secondary w-full text-red-500 border-red-200 hover:bg-red-50"
      >
        Sign Out
      </button>
    </div>
  );
}
