'use client';

import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { AlertTriangle, Archive, Building2, CalendarRange, Download, Gift, Images, KeyRound, Loader2, Lock, PanelsTopLeft, Plus, RotateCcw, Settings, ShieldCheck, Trash2, Users } from 'lucide-react';
import api, { RESET_SECTIONS, type ResetResult, type ResetSection, type ResetSummary, type StaffAccount } from '@/lib/api';
import { exportEverything, exportSection } from '@/lib/sectionExport';
import { useSettings } from '@/contexts/SettingsContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useStaffSession } from '@/lib/staffSession';
import { ExportExcelButton, ResetSectionButton, confirmReset } from '@/components/DataResetControls';

const ICONS: Record<ResetSection, typeof Settings> = {
  general: Settings,
  registration: PanelsTopLeft,
  organizations: Building2,
  agenda: CalendarRange,
  prizes: Gift,
  attendees: Users,
};

/** Settings → สำรองและรีเซ็ต: export every section to Excel, then put sections (or everything) back to defaults */
export default function BackupResetManager() {
  const { t, lang } = usePreferences();
  const { updateSettingsContext } = useSettings();
  const { user } = useStaffSession();
  const [summary, setSummary] = useState<ResetSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [exportingAll, setExportingAll] = useState(false);
  const [accounts, setAccounts] = useState<StaffAccount[]>([]);
  const [newUsername, setNewUsername] = useState('');
  const [newFullname, setNewFullname] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'Staff' | 'Admin'>('Staff');
  const d = t.dataReset;

  const loadSummary = useCallback(() => api.getResetSummary()
    .then((data) => { setSummary(data); setFailed(false); })
    .catch(() => setFailed(true)), []);
  const loadAccounts = useCallback(() => api.getUsers().then(setAccounts).catch(() => {}), []);
  useEffect(() => { loadSummary(); loadAccounts(); }, [loadSummary, loadAccounts]);

  const onCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createUser({ username: newUsername.trim(), fullname: newFullname.trim() || newUsername.trim(), password: newPassword, role: newRole });
      setNewUsername(''); setNewFullname(''); setNewPassword(''); setNewRole('Staff');
      await loadAccounts();
      Swal.fire({ icon: 'success', title: d.users.created, timer: 1400, showConfirmButton: false });
    } catch (err) {
      Swal.fire({ icon: 'error', title: t.common.error, text: err instanceof Error ? err.message : t.common.error });
    }
  };

  const onResetUserPassword = async (acc: StaffAccount) => {
    const { value: pw } = await Swal.fire({
      title: d.users.newPasswordTitle(acc.username),
      input: 'password',
      inputPlaceholder: d.users.newPasswordPlaceholder,
      showCancelButton: true,
      confirmButtonText: t.common.save,
      cancelButtonText: t.common.cancel,
      inputValidator: (v) => (!v || v.length < 8 ? d.users.newPasswordPlaceholder : null),
    });
    if (!pw) return;
    try {
      await api.resetUserPassword(acc.user_id, pw);
      Swal.fire({ icon: 'success', title: d.users.passwordUpdated, timer: 1400, showConfirmButton: false });
    } catch (err) {
      Swal.fire({ icon: 'error', title: t.common.error, text: err instanceof Error ? err.message : t.common.error });
    }
  };

  const onDeleteAccount = async (acc: StaffAccount) => {
    const res = await Swal.fire({ icon: 'warning', title: d.users.deleteConfirm(acc.username), showCancelButton: true, confirmButtonColor: '#e11d48', confirmButtonText: t.common.delete, cancelButtonText: t.common.cancel });
    if (!res.isConfirmed) return;
    try {
      await api.deleteUser(acc.user_id);
      await loadAccounts();
    } catch (err) {
      Swal.fire({ icon: 'error', title: t.common.error, text: err instanceof Error ? err.message : t.common.error });
    }
  };

  const exportAll = () => exportEverything(t, lang, user?.fullname || user?.username || '');
  const onExportAll = async () => {
    setExportingAll(true);
    try {
      await exportAll();
    } catch {
      Swal.fire({ icon: 'error', title: t.common.error, text: d.confirm.exportFailed });
    } finally {
      setExportingAll(false);
    }
  };

  const afterReset = (result: ResetResult) => {
    if (Object.keys(result.settings).length > 0) updateSettingsContext(result.settings);
    loadSummary();
  };
  const resetAll = async () => {
    const result = await confirmReset({ sections: RESET_SECTIONS, t, onExport: exportAll });
    if (result) afterReset(result);
  };

  const countOf = (section: ResetSection, s: ResetSummary): string => {
    switch (section) {
      case 'general': return d.counts.fieldsFilled(s.general_changed);
      case 'registration': return d.counts.fieldsFilled(s.registration_changed);
      case 'organizations': return d.counts.types(s.organization_types);
      case 'agenda': return d.counts.items(s.agenda_items);
      case 'prizes': return d.counts.items(s.prizes);
      case 'attendees': return d.counts.attendees(s.participants, s.checkins, s.winners);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-white/10">
        <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2"><Archive className="w-6 h-6 text-cyan-400 shrink-0" />{d.page.title}</h2>
        <p className="text-sm text-slate-400 mt-1">{d.page.subtitle}</p>
        <ul className="mt-4 space-y-1.5 text-xs text-slate-400">
          <li className="flex gap-2"><Images className="w-3.5 h-3.5 mt-0.5 shrink-0 text-cyan-400" />{d.page.imagesNote}</li>
          <li className="flex gap-2"><ShieldCheck className="w-3.5 h-3.5 mt-0.5 shrink-0 text-emerald-400" />{d.page.accountsNote}</li>
        </ul>
      </div>

      <section className="glass-panel rounded-3xl p-5 sm:p-6 border border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-white">{d.page.step1}</h3>
            <p className="text-sm text-slate-400 mt-1">{d.page.step1Hint}</p>
          </div>
          <button type="button" onClick={onExportAll} disabled={exportingAll} data-export-all className="w-full lg:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 text-on-accent font-bold shadow-lg shadow-cyan-500/20 disabled:opacity-50">
            {exportingAll ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}{d.actions.exportAll}
          </button>
        </div>
      </section>

      <section className="glass-panel rounded-3xl p-5 sm:p-6 border border-rose-500/20">
        <h3 className="text-lg font-bold text-white">{d.page.step2}</h3>
        <p className="text-sm text-slate-400 mt-1">{d.page.step2Hint}</p>
        {failed && (
          <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {d.page.loadFailed}
            <button type="button" onClick={loadSummary} className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 font-semibold">{d.page.retry}</button>
          </div>
        )}
        <ul className="mt-4 divide-y divide-white/5">
          {RESET_SECTIONS.map((section) => {
            const Icon = ICONS[section];
            return (
              <li key={section} data-backup-section={section} className="py-4 flex flex-col md:flex-row md:items-center gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0"><Icon className="w-4 h-4 text-cyan-300" /></span>
                  <div className="min-w-0">
                    <p className="font-bold text-white">
                      {d.sections[section]}
                      <span data-section-count className="block sm:inline sm:ml-2 text-xs font-semibold text-slate-400">{summary ? countOf(section, summary) : failed ? '' : d.page.loading}</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">{d.sectionHints[section]}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:flex gap-2 md:shrink-0">
                  <ExportExcelButton onExport={() => exportSection(section, t, lang)} />
                  <ResetSectionButton section={section} onExport={() => exportSection(section, t, lang)} onDone={afterReset} />
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 rounded-2xl border border-rose-500/35 bg-rose-500/[.07] p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-4">
          <AlertTriangle className="w-7 h-7 text-rose-300 shrink-0" />
          <div className="flex-1 min-w-0 text-sm text-slate-300">
            <p className="font-bold text-white">{d.confirm.titleAll}</p>
            <p className="mt-1">{d.confirm.cannotUndo}</p>
          </div>
          <button type="button" onClick={resetAll} data-reset-all className="w-full md:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-on-accent font-bold shadow-lg shadow-rose-600/25">
            <RotateCcw className="w-5 h-5" />{d.actions.resetAll}
          </button>
        </div>
      </section>

      {/* Staff & Admin Accounts Management (2 protected accounts cannot be deleted) */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 border border-white/10 space-y-5">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-400" />{d.users.title}</h3>
          <p className="text-sm text-slate-400 mt-1">{d.users.subtitle}</p>
        </div>

        <form onSubmit={onCreateAccount} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 p-4 rounded-2xl bg-black/20 border border-white/10">
          <input type="text" required value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder={d.users.username} className="lg:col-span-3 bg-surface/65 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500" />
          <input type="text" value={newFullname} onChange={(e) => setNewFullname(e.target.value)} placeholder={d.users.fullname} className="lg:col-span-3 bg-surface/65 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500" />
          <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={d.users.password} className="lg:col-span-3 bg-surface/65 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500" />
          <select value={newRole} onChange={(e) => setNewRole(e.target.value as 'Staff' | 'Admin')} className="lg:col-span-1 bg-surface/65 border border-white/10 rounded-xl px-2.5 py-2.5 text-sm text-white">
            <option value="Staff">Staff</option>
            <option value="Admin">Admin</option>
          </select>
          <button type="submit" className="lg:col-span-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-on-accent font-bold text-sm inline-flex items-center justify-center gap-1.5">
            <Plus className="w-4 h-4" />{d.users.addButton}
          </button>
        </form>

        <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-black/15">
          {accounts.map((acc) => (
            <div key={acc.user_id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-white">{acc.username}</span>
                  <span className={`px-2 py-0.5 rounded-md text-xs font-bold ${acc.role === 'Admin' ? 'bg-purple-500/20 text-purple-200 border border-purple-400/30' : 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/30'}`}>{acc.role}</span>
                  {acc.is_protected && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                      <Lock className="w-3 h-3" />{d.users.protectedBadge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{acc.fullname}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button type="button" onClick={() => onResetUserPassword(acc)} className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-amber-500/25">
                  <KeyRound className="w-3.5 h-3.5" />{d.users.changePassword}
                </button>
                {!acc.is_protected && (
                  <button type="button" onClick={() => onDeleteAccount(acc)} className="p-2 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-300 hover:bg-rose-500/25" aria-label={t.common.delete}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
