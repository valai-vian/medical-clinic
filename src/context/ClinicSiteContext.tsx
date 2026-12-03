import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { SEED_SETTINGS } from '../data/seed';
import {
  CLINIC_SETTINGS_UPDATED_EVENT,
  getClinicSettings,
  saveClinicSettings,
} from '../services/storage';
import type { ClinicSettings } from '../types/clinic';

interface ClinicSiteContextValue {
  settings: ClinicSettings;
  refreshSettings: () => Promise<void>;
  updateSettings: (next: ClinicSettings) => Promise<ClinicSettings>;
}

const ClinicSiteContext = createContext<ClinicSiteContextValue | null>(null);

export function ClinicSiteProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<ClinicSettings>(SEED_SETTINGS);

  const refreshSettings = useCallback(async () => {
    try {
      const latest = await getClinicSettings();
      setSettings(latest);
    } catch (error) {
      console.error('Failed to refresh clinic settings:', error);
    }
  }, []);

  const updateSettings = useCallback(async (next: ClinicSettings) => {
    const saved = await saveClinicSettings(next);
    setSettings(saved);
    return saved;
  }, []);

  useEffect(() => {
    void refreshSettings();

    const onUpdated = (event: Event) => {
      const custom = event as CustomEvent<ClinicSettings>;
      if (custom.detail) {
        setSettings(custom.detail);
      } else {
        void refreshSettings();
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === 'mc_settings_v1') {
        void refreshSettings();
      }
    };

    window.addEventListener(CLINIC_SETTINGS_UPDATED_EVENT, onUpdated);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CLINIC_SETTINGS_UPDATED_EVENT, onUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, [refreshSettings]);

  return (
    <ClinicSiteContext.Provider value={{ settings, refreshSettings, updateSettings }}>
      {children}
    </ClinicSiteContext.Provider>
  );
}

export function useClinicSite(): ClinicSiteContextValue {
  const ctx = useContext(ClinicSiteContext);
  if (!ctx) {
    throw new Error('useClinicSite must be used within a ClinicSiteProvider');
  }
  return ctx;
}
