'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import api, { SystemSettings, DEFAULT_SETTINGS } from '@/lib/api';
import { acquireSocket, releaseSocket } from '@/lib/socket';

interface SettingsContextType {
  settings: SystemSettings;
  updateSettingsContext: (newSettings: Partial<SystemSettings>) => void;
  isLoading: boolean;
}

const defaultSettings: SystemSettings = DEFAULT_SETTINGS;

const SettingsContext = createContext<SettingsContextType>({
  settings: defaultSettings,
  updateSettingsContext: () => {},
  isLoading: true
});

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [settings, setSettings] = useState<SystemSettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch initial settings via API
  useEffect(() => {
    let isMounted = true;
    api.getSettings().then((data) => {
      if (isMounted) {
        setSettings(data);
        setIsLoading(false);
      }
    }).catch(() => {
      if (isMounted) setIsLoading(false);
    });

    return () => { isMounted = false; };
  }, []);

  // Listen for real-time setting updates via WebSocket
  useEffect(() => {
    const socket = acquireSocket();
    const onSettings = (data: Partial<SystemSettings>) => setSettings(prev => ({ ...prev, ...data }));
    socket.on('settings:update', onSettings);
    return () => {
      socket.off('settings:update', onSettings);
      releaseSocket();
    };
  }, []);

  const updateSettingsContext = (newSettings: Partial<SystemSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  // Dynamically update page title and favicon (re-applied on route changes so Next.js metadata doesn't reset it)
  useEffect(() => {
    const titleName = settings.event_name?.trim();
    if (titleName) {
      document.title = `${titleName} • SCAN • CHECK-IN • SHOW`;
    }

    const href = settings.event_logo?.trim() || '/favicon.ico';
    const existing = Array.from(document.querySelectorAll("link[rel~='icon'], link[rel='apple-touch-icon']"));
    const alreadyMatches = existing.length > 0 && existing.every((el) => (el as HTMLLinkElement).getAttribute('href') === href);
    if (!alreadyMatches) {
      for (const el of existing) el.remove();
      for (const rel of ['icon', 'shortcut icon']) {
        const link = document.createElement('link');
        link.rel = rel;
        link.href = href;
        document.head.appendChild(link);
      }
    }
  }, [settings.event_name, settings.event_logo, pathname]);

  return (
    <SettingsContext.Provider value={{ settings, updateSettingsContext, isLoading }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
