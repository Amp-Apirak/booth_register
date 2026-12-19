'use client';

import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { 
  Home, 
  UserPlus, 
  QrCode, 
  ScanLine, 
  LayoutDashboard, 
  Tv, 
  Sparkles,
  Zap,
  Menu,
  X,
  LogOut,
  LogIn,
  Settings,
  PanelTopClose,
  KeyRound
} from 'lucide-react';
import Swal from 'sweetalert2';
import api from '@/lib/api';
import { useState, useSyncExternalStore, Suspense } from 'react';
import { useSocketStatus } from '@/lib/socket';
import { useSettings } from '@/contexts/SettingsContext';
import { useT } from '@/contexts/PreferencesContext';
import PreferenceToggles from '@/components/PreferenceToggles';
import { clearStaffSession, useStaffSession } from '@/lib/staffSession';

// who sees each menu item: everyone · any staff login · Admin only (the pages check the same rules)
const navItems = [
  { href: '/', key: 'home', icon: Home, access: 'public' },
  { href: '/register', key: 'register', icon: UserPlus, access: 'public' },
  { href: '/ticket', key: 'ticket', icon: QrCode, access: 'public' },
  { href: '/scanner', key: 'scanner', icon: ScanLine, access: 'staff' },
  { href: '/dashboard', key: 'dashboard', icon: LayoutDashboard, access: 'staff' },
  { href: '/settings', key: 'settings', icon: Settings, access: 'admin' },
  { href: '/signage', key: 'signage', icon: Tv, access: 'public' },
  { href: '/lucky-draw', key: 'luckyDraw', icon: Sparkles, access: 'staff' },
] as const;

const NAV_COLLAPSED_KEY = 'nav_collapsed';
const NAV_COLLAPSE_EVENT = 'nav-collapse-change';
const subscribeCollapse = (cb: () => void) => {
  window.addEventListener('storage', cb);
  window.addEventListener(NAV_COLLAPSE_EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(NAV_COLLAPSE_EVENT, cb);
  };
};
const getCollapseSnapshot = () => localStorage.getItem(NAV_COLLAPSED_KEY) === '1';
const setNavCollapsed = (next: boolean) => {
  localStorage.setItem(NAV_COLLAPSED_KEY, next ? '1' : '0');
  window.dispatchEvent(new Event(NAV_COLLAPSE_EVENT));
};

function NavigationContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = useSyncExternalStore(subscribeCollapse, getCollapseSnapshot, () => false);
  const connected = useSocketStatus();
  const { settings } = useSettings();
  const t = useT();
  const session = useStaffSession();
  const isLoggedIn = session.status === 'signed-in';

  const handleLogout = () => {
    clearStaffSession();
    router.push('/login');
  };

  const handleChangeMyPassword = async () => {
    const pm = t.nav.passwordModal;
    const { value } = await Swal.fire({
      title: pm.title,
      html: `
        <div style="display:flex;flex-direction:column;gap:10px;text-align:left">
          <input id="swal-cur-pw" type="password" class="swal2-input" style="margin:0;width:100%" placeholder="${pm.current}" />
          <input id="swal-new-pw" type="password" class="swal2-input" style="margin:0;width:100%" placeholder="${pm.next}" />
          <input id="swal-cfm-pw" type="password" class="swal2-input" style="margin:0;width:100%" placeholder="${pm.confirm}" />
        </div>`,
      showCancelButton: true,
      confirmButtonText: pm.save,
      cancelButtonText: t.common.cancel,
      focusConfirm: false,
      preConfirm: async () => {
        const cur = (document.getElementById('swal-cur-pw') as HTMLInputElement)?.value || '';
        const next = (document.getElementById('swal-new-pw') as HTMLInputElement)?.value || '';
        const cfm = (document.getElementById('swal-cfm-pw') as HTMLInputElement)?.value || '';
        if (next.length < 8) { Swal.showValidationMessage(pm.tooShort); return false; }
        if (next !== cfm) { Swal.showValidationMessage(pm.mismatch); return false; }
        try {
          await api.changeMyPassword(cur, next);
          return true;
        } catch (err) {
          Swal.showValidationMessage(err instanceof Error ? err.message : t.common.error);
          return false;
        }
      },
    });
    if (value) {
      Swal.fire({ icon: 'success', title: pm.success, timer: 1600, showConfirmButton: false });
    }
  };

  const visibleNavItems = navItems.filter(item => item.access === 'public' || (isLoggedIn && (item.access === 'staff' || session.isAdmin)));
  // Staff see 8 items, the public 5. So every item fits on one row in TH and EN, the desktop bar starts at xl
  // (menu button below) and staff get a compact bar without icons or the year badge.
  const compact = isLoggedIn;

  // If in public/standalone mode (e.g. sent to attendees) or if it's the register page
  const isPublicMode = pathname === '/register' || searchParams.get('mode') === 'public' || searchParams.get('standalone') === 'true';

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setNavCollapsed(false)}
        title={t.nav.showBar}
        aria-label={t.nav.showBar}
        className="fixed top-3 right-3 z-50 w-10 h-10 rounded-full glass-panel border border-white/20 shadow-xl backdrop-blur-xl flex items-center justify-center text-slate-200 hover:text-white hover:scale-105 active:scale-95 transition-all"
      >
        <Menu className="w-5 h-5" />
      </button>
    );
  }

  if (isPublicMode) {
    return (
      <header className="sticky top-0 z-50 px-4 sm:px-6 lg:px-8 py-3">
        {/* phones: event name on the first row, language/theme + "find my ticket" on the second (inside the card) */}
        <div className="glass-panel rounded-2xl mx-auto max-w-3xl px-5 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 border border-white/10 shadow-2xl backdrop-blur-2xl">
          <Link href="/" className="flex items-center gap-3 sm:gap-4 min-w-0 group cursor-pointer hover:opacity-80 transition-opacity">
            {settings.event_logo ? (
              <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center overflow-hidden bg-white/5 border border-white/10 shadow-lg p-1 group-hover:scale-105 transition-transform duration-300">
                <img src={settings.event_logo} alt="Logo" className="w-full h-full object-cover rounded-lg" />
              </div>
            ) : (
              <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-cyan-400 p-[1px] shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-300">
                <div className="w-full h-full bg-surface-2 rounded-[11px] flex items-center justify-center">
                  <Zap className="w-5 h-5 sm:w-7 sm:h-7 text-cyan-400" />
                </div>
              </div>
            )}
            <div>
              <span className="font-extrabold text-base sm:text-lg tracking-tight text-white max-w-[200px] sm:max-w-xs truncate block drop-shadow-md group-hover:text-cyan-300 transition-colors">
                {settings.event_name || 'SMART EVENT'}
              </span>
              <p className="text-[10px] sm:text-xs text-indigo-300 font-mono tracking-widest uppercase mt-0.5">
                {t.nav.attendeePortal}
              </p>
            </div>
          </Link>
          <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
          <PreferenceToggles />
          <Link
            href="/ticket"
            className="text-sm font-bold text-on-accent bg-gradient-to-r from-cyan-600 to-blue-500 hover:from-cyan-500 hover:to-blue-400 px-4 py-2 rounded-xl shadow-lg shadow-cyan-500/25 flex items-center gap-2 whitespace-nowrap transition-all border border-cyan-400/30 hover:scale-[1.02] active:scale-[0.98]"
          >
            <QrCode className="w-4 h-4" />
            <span>{t.nav.findMyTicket}</span>
          </Link>
          <button
            type="button"
            onClick={() => setNavCollapsed(true)}
            title={t.nav.hideBar}
            aria-label={t.nav.hideBar}
            className="p-2 rounded-xl bg-white/[0.05] border border-white/10 text-slate-300 hover:text-white transition-all"
          >
            <PanelTopClose className="w-4 h-4" />
          </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 px-4 sm:px-6 lg:px-8 py-3 w-full">
      <nav className="glass-panel rounded-2xl mx-auto max-w-[1600px] px-4 sm:px-6 py-2.5 flex items-center justify-between border border-white/10 shadow-2xl backdrop-blur-2xl w-full">
          
          {/* Left: Brand Logo */}
        <div className="flex items-center shrink-0">
          <Link href="/" className="flex items-center gap-3 group">
            {settings.event_logo ? (
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center overflow-hidden bg-white/5 border border-white/10 shadow-lg p-1 group-hover:scale-105 transition-transform duration-300">
                <img src={settings.event_logo} alt="Logo" className="w-full h-full object-cover rounded-lg" />
              </div>
            ) : (
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-cyan-400 p-[1px] shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-300">
                <div className="w-full h-full bg-surface-2 rounded-[11px] flex items-center justify-center">
                  <Zap className="w-5 h-5 text-cyan-400 group-hover:text-indigo-300 transition-colors" />
                </div>
              </div>
            )}
            <div className="shrink-0 max-w-[150px] sm:max-w-xs md:block">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-base sm:text-lg tracking-tight holo-text truncate block">
                    {settings.event_name || 'SMART EVENT'}
                  </span>
                  <span className={`${compact ? 'hidden' : ''} text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-semibold tracking-wider`}>
                    2026
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 tracking-wider font-mono uppercase hidden xl:block whitespace-nowrap">
                  {t.nav.tagline}
                </p>
              </div>
            </Link>
          </div>

          {/* Center: Desktop Navigation Links */}
        <div className="hidden xl:flex flex-1 items-center justify-center px-4">
          <div className="flex items-center flex-wrap justify-center gap-1 bg-white/[0.03] p-1 rounded-xl border border-white/[0.05]">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative flex items-center gap-2 py-2 rounded-lg font-semibold transition-all duration-300 whitespace-nowrap shrink-0 ${compact ? 'px-2.5 text-[13px] 2xl:text-sm' : 'px-3.5 text-sm tracking-wide'} ${
                      isActive
                        ? 'text-on-accent bg-gradient-to-r from-indigo-600/80 to-purple-600/80 shadow-lg shadow-indigo-500/25 border border-indigo-400/30'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                    }`}
                  >
                    {!compact && <Icon className={`hidden 2xl:block w-4 h-4 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`} />}
                    <span>{t.nav[item.key]}</span>
                  </Link>
                );
              })}
            </div>
          </div>
          
          {/* Right Status & Auth (Inside the card) */}
        <div className="flex items-center gap-3 shrink-0">
          <div data-live-status={connected ? 'connected' : 'offline'} title={connected ? t.nav.liveSync : t.nav.disconnected} className={`hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-mono font-medium border whitespace-nowrap shrink-0 transition-all ${
            connected 
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-sm shadow-emerald-500/10' 
              : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
          }`}>
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
            <span className="hidden 2xl:inline">{connected ? t.nav.liveSync : t.nav.disconnected}</span>
          </div>

          <PreferenceToggles className="hidden md:flex" />

          {isLoggedIn ? (
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleChangeMyPassword}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-amber-300 hover:text-on-accent hover:bg-amber-500/80 border border-amber-400/25 transition-all duration-300 whitespace-nowrap"
                title={t.nav.changePassword}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span className="hidden 2xl:inline">{t.nav.changePassword}</span>
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:text-on-accent hover:bg-rose-500/80 border border-rose-500/20 transition-all duration-300 whitespace-nowrap group"
                title={t.nav.logout}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden 2xl:inline">{t.nav.logout}</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-indigo-400 hover:text-on-accent hover:bg-indigo-500/80 border border-indigo-500/20 transition-all duration-300 whitespace-nowrap shrink-0 group"
              title={t.nav.login}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{t.nav.login}</span>
            </Link>
          )}

          {/* Collapse bar to small floating icon */}
          <button
            type="button"
            onClick={() => setNavCollapsed(true)}
            title={t.nav.hideBar}
            aria-label={t.nav.hideBar}
            className="p-2 rounded-xl bg-white/[0.05] border border-white/10 text-slate-300 hover:text-white transition-all"
          >
            <PanelTopClose className="w-4 h-4" />
          </button>

          {/* Mobile menu trigger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="xl:hidden p-2 rounded-xl bg-white/[0.05] border border-white/10 text-slate-300 hover:text-white"
            aria-label={t.nav.toggleMenu}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden mt-2 glass-panel-glow rounded-2xl p-4 border border-white/10 shadow-2xl animate-fade-in max-w-[1600px] mx-auto w-full">
          <div className="flex flex-col gap-1.5">
            <PreferenceToggles className="md:hidden mb-2" />
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-on-accent shadow-lg shadow-indigo-600/30'
                      : 'text-slate-300 hover:bg-white/[0.05]'
                  }`}
                >
                  <Icon className="w-4 h-4 text-cyan-400" />
                  <span>{t.nav[item.key]}</span>
                </Link>
              );
            })}

            {isLoggedIn ? (
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-3 mt-2 rounded-xl text-sm font-semibold text-rose-400 hover:bg-rose-500/10 transition-all border border-rose-500/10"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.nav.logout}</span>
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-4 py-3 mt-2 rounded-xl text-sm font-semibold text-indigo-400 hover:bg-indigo-500/10 transition-all border border-indigo-500/10"
              >
                <LogIn className="w-4 h-4" />
                <span>{t.nav.loginStaff}</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default function Navigation() {
  return (
    <Suspense fallback={<div className="h-16" />}>
      <NavigationContent />
    </Suspense>
  );
}
