'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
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

  // Dynamically update page title and favicon without removing React-managed <head> nodes
  useEffect(() => {
    const titleName = settings.event_name?.trim();
    if (titleName) {
      document.title = `${titleName} • SCAN • CHECK-IN • SHOW`;
    }

    const href = settings.event_logo?.trim() || '/default-favicon.ico';
    let link = document.querySelector<HTMLLinkElement>("link[data-booth-favicon='1']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      link.setAttribute('data-booth-favicon', '1');
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== href) {
      link.href = href;
    }
  }, [settings.event_name, settings.event_logo]);

  return (
    <SettingsContext.Provider value={{ settings, updateSettingsContext, isLoading }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
