// client/src/context/AppContext.tsx
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Member, getMemberByPhone } from '../lib/api';
import { Locale, getLocale, setLocale } from '../lib/i18n';

interface AppContextValue {
  member: Member | null;
  setMember: (m: Member | null) => void;
  locale: Locale;
  changeLocale: (l: Locale) => void;
  isLoading: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [member, setMemberState] = useState<Member | null>(null);
  const [locale, setLocaleState] = useState<Locale>(getLocale());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Restore member from localStorage
    const savedPhone = localStorage.getItem('ct_phone');
    if (savedPhone) {
      getMemberByPhone(savedPhone)
        .then((m) => setMemberState(m))
        .catch(() => localStorage.removeItem('ct_phone'))
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  function setMember(m: Member | null) {
    setMemberState(m);
    if (m) {
      localStorage.setItem('ct_phone', m.phone);
    } else {
      localStorage.removeItem('ct_phone');
    }
  }

  function changeLocale(l: Locale) {
    setLocale(l);
    setLocaleState(l);
  }

  return (
    <AppContext.Provider value={{ member, setMember, locale, changeLocale, isLoading }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
