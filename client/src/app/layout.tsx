import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import Navigation from "@/components/Navigation";
import MainLayoutWrapper from "@/components/MainLayoutWrapper";
import SiteFooter from "@/components/SiteFooter";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { PreferencesProvider } from "@/contexts/PreferencesContext";
import { SiteBackdropProvider } from "@/components/SiteBackdrop";
import { DEFAULT_LANG, DEFAULT_THEME, LANG_COOKIE, THEME_COOKIE, isLang, isTheme } from "@/i18n";

const DEFAULT_TITLE = "Smart Event Registration • SCAN • CHECK-IN • SHOW";
const DEFAULT_DESCRIPTION = "Next-Gen Event Access & Real-Time Signage Management System";

export async function generateMetadata(): Promise<Metadata> {
  const apiBase = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3005";
  try {
    const res = await fetch(`${apiBase}/api/v1/settings`, {
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(1500),
    });
    if (res.ok) {
      const json = await res.json();
      const s = json?.data ?? json;
      const eventName = typeof s?.event_name === "string" ? s.event_name.trim() : "";
      const eventLogo = typeof s?.event_logo === "string" ? s.event_logo.trim() : "";
      return {
        title: eventName ? `${eventName} • SCAN • CHECK-IN • SHOW` : DEFAULT_TITLE,
        description: DEFAULT_DESCRIPTION,
        ...(eventLogo ? { icons: { icon: eventLogo, shortcut: eventLogo, apple: eventLogo } } : {}),
      };
    }
  } catch {
    // Fallback to defaults when backend is unavailable (e.g. during build)
  }
  return {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Language/theme come from cookies so the server renders the right text and colors on first paint
  const cookieStore = await cookies();
  const langCookie = cookieStore.get(LANG_COOKIE)?.value;
  const themeCookie = cookieStore.get(THEME_COOKIE)?.value;
  const lang = isLang(langCookie) ? langCookie : DEFAULT_LANG;
  const theme = isTheme(themeCookie) ? themeCookie : DEFAULT_THEME;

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
