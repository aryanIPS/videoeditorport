import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchPublicPortfolio } from '../lib/portfolioService';
import {
  DEFAULT_CONTACT,
  DEFAULT_PROFILE,
  DEFAULT_RESUME,
  DEFAULT_SETTINGS,
  DEFAULT_SHOWREEL,
  DEFAULT_SKILL_GROUPS,
  DEFAULT_SOFTWARE_TOOLS,
  DEFAULT_TOOLKIT_SETTINGS,
} from '../lib/defaults';
import type { PortfolioSnapshot } from '../types/portfolio';

interface PortfolioContextValue {
  data: PortfolioSnapshot;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const INITIAL_DATA: PortfolioSnapshot = {
  projects: [],
  comparisons: [],
  software: DEFAULT_SOFTWARE_TOOLS,
  skills: DEFAULT_SKILL_GROUPS,
  toolkitSettings: DEFAULT_TOOLKIT_SETTINGS,
  timeline: [],
  profile: DEFAULT_PROFILE,
  showreel: DEFAULT_SHOWREEL,
  resume: DEFAULT_RESUME,
  contact: DEFAULT_CONTACT,
  settings: DEFAULT_SETTINGS,
};

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PortfolioSnapshot>(INITIAL_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const snapshot = await fetchPublicPortfolio();
      setData(snapshot);
      if (snapshot.settings.siteTitle) {
        document.title = snapshot.settings.siteTitle;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <PortfolioContext.Provider value={{ data, loading, error, refresh }}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used within PortfolioProvider');
  return ctx;
}
