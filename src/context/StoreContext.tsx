import React, { createContext, useContext, useEffect, useState } from 'react';
import { DEFAULT_STORE_CONFIG } from '../config/storeConfig';
import type { StoreConfig } from '../types/nabitte';

const STORE_CONFIG_STORAGE_KEY = 'nabitte_store_config_v2';

interface StoreContextValue {
  config: StoreConfig;
  updateConfig: (updater: (prev: StoreConfig) => StoreConfig) => void;
  resetConfig: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<StoreConfig>(() => {
    try {
      const saved = localStorage.getItem(STORE_CONFIG_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StoreConfig>;
        return { ...DEFAULT_STORE_CONFIG, ...parsed };
      }
    } catch {
      // Fallback to default config
    }
    return DEFAULT_STORE_CONFIG;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORE_CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  const updateConfig = (updater: (prev: StoreConfig) => StoreConfig) => {
    setConfig((prev) => updater(prev));
  };

  const resetConfig = () => {
    setConfig(DEFAULT_STORE_CONFIG);
    try {
      localStorage.removeItem(STORE_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <StoreContext.Provider value={{ config, updateConfig, resetConfig }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStoreConfig() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStoreConfig must be used inside StoreProvider');
  }
  return ctx;
}
