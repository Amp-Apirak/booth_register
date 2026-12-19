import type { Metadata } from "next";
import "./globals.css";
import Navigation from "@/components/Navigation";
import MainLayoutWrapper from "@/components/MainLayoutWrapper";
import SiteFooter from "@/components/SiteFooter";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { PreferencesProvider } from "@/contexts/PreferencesContext";
import { SiteBackdropProvider } from "@/components/SiteBackdrop";
import { DEFAULT_LANG, DEFAULT_THEME } from "@/i18n";

const DEFAULT_TITLE = "Smart Event Registration • SCAN • CHECK-IN • SHOW";
const DEFAULT_DESCRIPTION = "Next-Gen Event Access & Real-Time Signage Management System";

export const metadata: Metadata = {
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lang = DEFAULT_LANG;
  const theme = DEFAULT_THEME;

  return (
    <html lang={lang} data-theme={theme} className={theme === "dark" ? "dark" : undefined} style={{ colorScheme: theme }}>
      <body className="bg-cyber-mesh min-h-screen flex flex-col text-slate-100 antialiased selection:bg-indigo-500 selection:text-on-accent">
        <PreferencesProvider initialLang={lang} initialTheme={theme}>
          <SettingsProvider>
            <SiteBackdropProvider>
              <Navigation />
              <MainLayoutWrapper>
                {children}
              </MainLayoutWrapper>
              <SiteFooter />
            </SiteBackdropProvider>
          </SettingsProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
