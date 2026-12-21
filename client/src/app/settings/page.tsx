'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Save, Image as ImageIcon, Settings, LayoutTemplate, Check, X as XIcon, MapPin, Map, Building2, Layers, CalendarClock, CalendarRange, Gift, PanelsTopLeft, Phone, Mail, MessageCircle, Users, ShieldCheck, LifeBuoy, Archive, Palette } from 'lucide-react';
import api from '@/lib/api';
import { compressImageFile } from '@/lib/compressImage';
import { THEME_PRESETS, getThemePalette, type FooterStyle, type HomeBgPattern, type HomeCardStyle, type ThemePresetKey } from '@/lib/eventTheme';
import { useSettings } from '@/contexts/SettingsContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import Cropper from 'react-easy-crop';
import AgendaManager from '@/components/AgendaManager';
import PrizeManager from '@/components/PrizeManager';
import RegistrationPageManager from '@/components/RegistrationPageManager';
import OrganizationTypeManager from '@/components/OrganizationTypeManager';
import StaffGate from '@/components/StaffGate';
import BackupResetManager from '@/components/BackupResetManager';
import { ExportExcelButton, ResetSectionButton } from '@/components/DataResetControls';
import { exportSection } from '@/lib/sectionExport';
import type { ResetResult } from '@/lib/api';

const stripWhiteBackgroundFromCanvas = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const min = Math.min(r, g, b);
    if (min > 238) {
      d[i + 3] = 0;
    } else if (min > 212) {
      const ratio = (238 - min) / 26;
      d[i + 3] = Math.round(d[i + 3] * ratio);
    }
  }
  ctx.putImageData(imgData, 0, 0);
};

const getCroppedImg = async (imageSrc: string, pixelCrop: any, stripWhite = false): Promise<string> => {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });
  const canvas = document.createElement('canvas');
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext('2d');

  if (!ctx) return '';
  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );
  if (stripWhite) stripWhiteBackgroundFromCanvas(ctx, canvas.width, canvas.height);

  return canvas.toDataURL('image/png');
};

const formatDT = (v: string, locale: string): string => {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d.getTime())) return v;
  return d.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
};

const EMPTY_FOOTER_INFO = { organizer_name: '', contact_phone: '', contact_email: '', contact_line: '', event_map_url: '', privacy_policy: '' };
const EMPTY_THEME_INFO = {
  theme_preset: 'tech',
  theme_tone_count: '3',
  theme_color_1: '#6366f1',
  theme_color_2: '#8b5cf6',
  theme_color_3: '#06b6d4',
  home_card_style: 'holo',
  home_hero_image: '',
  home_bg_pattern: 'aurora',
  home_bg_image: '',
  footer_style: 'glass',
  footer_bg_image: '',
};

type SettingsTab = 'general' | 'registration' | 'organizations' | 'agenda' | 'prizes' | 'backup';
const SETTINGS_TABS: SettingsTab[] = ['general', 'registration', 'organizations', 'agenda', 'prizes', 'backup'];

// The active tab lives in the URL (/settings?tab=agenda) so it survives a refresh
// Event configuration is for administrators (server: ADR-0015)
export default function SettingsPage() {
  return (
    <StaffGate roles={['Admin']}>
      <Suspense>
        <SettingsContent />
      </Suspense>
    </StaffGate>
  );
}

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('tab') as SettingsTab | null;
  const activeTab: SettingsTab = requestedTab && SETTINGS_TABS.includes(requestedTab) ? requestedTab : 'general';
  const setActiveTab = (tab: SettingsTab) => router.replace(`/settings?tab=${tab}`, { scroll: false });
  const { settings, updateSettingsContext } = useSettings();
  const { t, lang } = usePreferences();
  const [eventName, setEventName] = useState('');
  const [eventLogo, setEventLogo] = useState('');
  const [eventLogoSize, setEventLogoSize] = useState('48');
  const [logoUploadNote, setLogoUploadNote] = useState('');
  const [logoFileName, setLogoFileName] = useState('');
  const [eventVenue, setEventVenue] = useState('');
  const [eventAddress, setEventAddress] = useState('');
  const [eventBuilding, setEventBuilding] = useState('');
  const [eventFloor, setEventFloor] = useState('');
  const [eventStart, setEventStart] = useState('');
  const [eventEnd, setEventEnd] = useState('');
  // Shown in the site footer and on /privacy
  const [footerInfo, setFooterInfo] = useState({ ...EMPTY_FOOTER_INFO });
  const setFooterField = (key: keyof typeof EMPTY_FOOTER_INFO, value: string) => setFooterInfo(current => ({ ...current, [key]: value }));
  const [themeInfo, setThemeInfo] = useState({ ...EMPTY_THEME_INFO });
  const setThemeField = (key: keyof typeof EMPTY_THEME_INFO, value: string) => setThemeInfo(current => ({ ...current, [key]: value }));
  const applyThemePreset = (preset: Exclude<ThemePresetKey, 'custom'>) => {
    const p = THEME_PRESETS[preset];
    setThemeInfo(current => ({
      ...current,
      theme_preset: preset,
      theme_tone_count: p.toneCount,
      theme_color_1: p.c1,
      theme_color_2: p.c2,
      theme_color_3: p.c3,
    }));
  };
  const readSimpleImage = async (file: File, key: 'home_hero_image' | 'home_bg_image' | 'footer_bg_image') => {
    if (file.size > 5 * 1024 * 1024) return;
    const dataUrl = await compressImageFile(file, { maxDim: 1600, quality: 0.82 });
    setThemeInfo((cur) => ({
      ...cur,
      [key]: dataUrl,
      ...(key === 'home_bg_image' ? { home_bg_pattern: 'photo' } : {}),
      ...(key === 'footer_bg_image' ? { footer_style: 'image' } : {}),
    }));
  };
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Cropper state
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [stripWhiteOnCrop, setStripWhiteOnCrop] = useState(true);

  useEffect(() => {
    setEventName(settings.event_name);
    setEventLogo(settings.event_logo);
    setEventLogoSize(settings.event_logo_size || '48');
    setEventVenue(settings.event_venue || '');
    setEventAddress(settings.event_address || '');
    setEventBuilding(settings.event_building || '');
    setEventFloor(settings.event_floor || '');
    setEventStart(settings.event_start || '');
    setEventEnd(settings.event_end || '');
    setFooterInfo({
      organizer_name: settings.organizer_name || '',
      contact_phone: settings.contact_phone || '',
      contact_email: settings.contact_email || '',
      contact_line: settings.contact_line || '',
      event_map_url: settings.event_map_url || '',
      privacy_policy: settings.privacy_policy || '',
    });
    setThemeInfo({
      theme_preset: settings.theme_preset || 'tech',
      theme_tone_count: settings.theme_tone_count || '3',
      theme_color_1: settings.theme_color_1 || '#6366f1',
      theme_color_2: settings.theme_color_2 || '#8b5cf6',
      theme_color_3: settings.theme_color_3 || '#06b6d4',
      home_card_style: settings.home_card_style || 'holo',
      home_hero_image: settings.home_hero_image || '',
      home_bg_pattern: settings.home_bg_pattern || 'aurora',
      home_bg_image: settings.home_bg_image || '',
      footer_style: settings.footer_style || 'glass',
      footer_bg_image: settings.footer_bg_image || '',
    });
  }, [settings, router]);

  const onCropComplete = useCallback((croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleConfirmCrop = async () => {
    if (imageToCrop && croppedAreaPixels) {
      try {
        const croppedImage = await getCroppedImg(imageToCrop, croppedAreaPixels, stripWhiteOnCrop);
        setEventLogo(croppedImage);
        setImageToCrop(null);
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleStripWhiteExistingLogo = async () => {
    if (!eventLogo) return;
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = eventLogo;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      stripWhiteBackgroundFromCanvas(ctx, canvas.width, canvas.height);
      setEventLogo(canvas.toDataURL('image/png'));
    } catch (e) {
      console.error(e);
    }
  };

  // Saved on the server (after a confirmation popup); the form follows the settings context
  const handleResetDone = (result: ResetResult) => {
    updateSettingsContext(result.settings);
    setImageToCrop(null);
    setMessage({ text: '', type: '' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (footerInfo.event_map_url && !/^https?:\/\//i.test(footerInfo.event_map_url.trim())) {
      setMessage({ text: t.settings.messages.mapUrlInvalid, type: 'error' });
      return;
    }
    setIsSaving(true);
    setMessage({ text: '', type: '' });

    try {
      const payload = {
        event_name: eventName,
        event_logo: eventLogo,
        event_logo_size: eventLogoSize,
        event_venue: eventVenue,
        event_address: eventAddress,
        event_building: eventBuilding,
        event_floor: eventFloor,
        event_start: eventStart,
        event_end: eventEnd,
        ...footerInfo,
        ...themeInfo
      };
      const result = await api.updateSettings(payload);

      if (result.success) {
        setMessage({ text: t.settings.messages.saved, type: 'success' });
        updateSettingsContext(payload);
      } else {
        setMessage({ text: result.message || t.settings.messages.saveFailed, type: 'error' });
      }
    } catch (error) {
      setMessage({ text: t.settings.messages.serverUnreachable, type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full space-y-6 sm:space-y-8 animate-fade-in pb-12">
      <div className="flex items-center gap-3 mb-6 sm:mb-8">
        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-inner">
          <Settings className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{t.settings.title}</h1>
          <p className="text-sm text-slate-400 mt-1">
            {t.settings.subtitle}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:inline-flex lg:flex-wrap w-full lg:w-auto p-1.5 rounded-2xl bg-black/30 border border-white/10 gap-1">
        <button type="button" onClick={() => setActiveTab('general')} className={`inline-flex items-center justify-center lg:justify-start gap-2 px-3 lg:px-3.5 xl:px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'general' ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-on-accent shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
          <Settings className="w-4 h-4" />{t.settings.tabs.general}
        </button>
        <button type="button" onClick={() => setActiveTab('agenda')} className={`inline-flex items-center justify-center lg:justify-start gap-2 px-3 lg:px-3.5 xl:px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'agenda' ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-on-accent shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
          <CalendarRange className="w-4 h-4" />{t.settings.tabs.agenda}
        </button>
        <button type="button" onClick={() => setActiveTab('registration')} className={`inline-flex items-center justify-center lg:justify-start gap-2 px-3 lg:px-3.5 xl:px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'registration' ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-on-accent shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
          <PanelsTopLeft className="w-4 h-4" />{t.settings.tabs.registration}
        </button>
        <button type="button" onClick={() => setActiveTab('organizations')} className={`inline-flex items-center justify-center lg:justify-start gap-2 px-3 lg:px-3.5 xl:px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'organizations' ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-on-accent shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
          <Building2 className="w-4 h-4" />{t.orgTypes.tab}
        </button>
        <button type="button" onClick={() => setActiveTab('prizes')} className={`inline-flex items-center justify-center lg:justify-start gap-2 px-3 lg:px-3.5 xl:px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'prizes' ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-on-accent shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
          <Gift className="w-4 h-4" />{t.settings.tabs.prizes}
        </button>
        <button type="button" onClick={() => setActiveTab('backup')} className={`inline-flex items-center justify-center lg:justify-start gap-2 px-3 lg:px-3.5 xl:px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'backup' ? 'bg-gradient-to-r from-rose-600 to-orange-500 text-on-accent shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
          <Archive className="w-4 h-4" />{t.settings.tabs.backup}
        </button>
      </div>

      {activeTab === 'general' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          <div className="xl:col-span-7 space-y-6">
            <form onSubmit={handleSave} className="glass-panel p-5 sm:p-8 rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />

              <div className="space-y-6 relative z-10">
                {/* Event Name */}
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                    <LayoutTemplate className="w-4 h-4 text-indigo-400" />
                    {t.settings.event.name}
                  </label>
                  <input
                    type="text"
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    placeholder={t.settings.event.namePlaceholder}
                    className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all font-medium"
                    required
                  />
                  <p className="text-xs text-slate-500">{t.settings.event.nameHint}</p>
                </div>

                {/* Event Location & Schedule */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Venue */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-cyan-400" />
                        {t.settings.event.venue}
                      </label>
                      <input
                        type="text"
                        value={eventVenue}
                        onChange={(e) => setEventVenue(e.target.value)}
                        placeholder={t.settings.event.venuePlaceholder}
                        className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all font-medium"
                      />
                    </div>

                    {/* Address / Location */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                        <Map className="w-4 h-4 text-indigo-400" />
                        {t.settings.event.address}
                      </label>
                      <input
                        type="text"
                        value={eventAddress}
                        onChange={(e) => setEventAddress(e.target.value)}
                        placeholder={t.settings.event.addressPlaceholder}
                        className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all font-medium"
                      />
                    </div>

                    {/* Building */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-cyan-400" />
                        {t.settings.event.building}
                      </label>
                      <input
                        type="text"
                        value={eventBuilding}
                        onChange={(e) => setEventBuilding(e.target.value)}
                        placeholder={t.settings.event.buildingPlaceholder}
                        className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all font-medium"
                      />
                    </div>

                    {/* Floor */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-indigo-400" />
                        {t.settings.event.floor}
                      </label>
                      <input
                        type="text"
                        value={eventFloor}
                        onChange={(e) => setEventFloor(e.target.value)}
                        placeholder={t.settings.event.floorPlaceholder}
                        className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all font-medium"
                      />
                    </div>

                    {/* Start */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                        <CalendarClock className="w-4 h-4 text-emerald-400" />
                        {t.settings.event.start}
                      </label>
                      <input
                        type="datetime-local"
                        value={eventStart}
                        onChange={(e) => setEventStart(e.target.value)}
                        className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all font-medium scheme-dark"
                      />
                    </div>

                    {/* End */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                        <CalendarClock className="w-4 h-4 text-rose-400" />
                        {t.settings.event.end}
                      </label>
                      <input
                        type="datetime-local"
                        value={eventEnd}
                        min={eventStart || undefined}
                        onChange={(e) => setEventEnd(e.target.value)}
                        className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all font-medium scheme-dark"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">{t.settings.event.locationHint}</p>
                </div>

                {/* Organizer, attendee help contacts, map and privacy policy (site footer) */}
                <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2"><LifeBuoy className="w-4 h-4 text-emerald-400" />{t.settings.contact.heading}</h3>
                    <p className="text-xs text-slate-500 mt-1">{t.settings.contact.hint}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 flex items-center gap-2"><Users className="w-4 h-4 text-indigo-400" />{t.settings.contact.organizer}</label>
                      <input type="text" value={footerInfo.organizer_name} onChange={(e) => setFooterField('organizer_name', e.target.value)} placeholder={t.settings.contact.organizerPlaceholder} className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all font-medium" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 flex items-center gap-2"><Map className="w-4 h-4 text-cyan-400" />{t.settings.contact.mapUrl}</label>
                      <input type="url" value={footerInfo.event_map_url} onChange={(e) => setFooterField('event_map_url', e.target.value)} placeholder="https://maps.app.goo.gl/..." className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all font-medium" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 flex items-center gap-2"><Phone className="w-4 h-4 text-emerald-400" />{t.settings.contact.phone}</label>
                      <input type="tel" value={footerInfo.contact_phone} onChange={(e) => setFooterField('contact_phone', e.target.value)} placeholder={t.settings.contact.phonePlaceholder} className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all font-medium" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 flex items-center gap-2"><Mail className="w-4 h-4 text-indigo-400" />{t.settings.contact.email}</label>
                      <input type="email" value={footerInfo.contact_email} onChange={(e) => setFooterField('contact_email', e.target.value)} placeholder={t.settings.contact.emailPlaceholder} className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all font-medium" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 flex items-center gap-2"><MessageCircle className="w-4 h-4 text-green-400" />LINE ID</label>
                      <input type="text" value={footerInfo.contact_line} onChange={(e) => setFooterField('contact_line', e.target.value)} placeholder={t.settings.contact.linePlaceholder} className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all font-medium" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-300 flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-cyan-400" />{t.settings.contact.privacyPolicy}</label>
                    <textarea value={footerInfo.privacy_policy} onChange={(e) => setFooterField('privacy_policy', e.target.value)} rows={6} placeholder={t.settings.contact.privacyPlaceholder} className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all resize-y" />
                    <p className="text-xs text-slate-500">{t.settings.contact.privacyShownOn} <a href="/privacy" target="_blank" className="text-cyan-400 hover:text-cyan-300">/privacy</a> {t.settings.contact.privacyLinkedFrom}</p>
                  </div>
                </div>

                {/* Event Logo */}
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-cyan-400" />
                    {t.settings.logo.label}
                  </label>

                  {imageToCrop ? (
                    <div className="space-y-4">
                      <div className="relative w-full h-64 sm:h-80 bg-black/50 rounded-2xl overflow-hidden border border-white/10">
                        <Cropper
                          image={imageToCrop}
                          crop={crop}
                          zoom={zoom}
                          aspect={1}
                          onCropChange={setCrop}
                          onCropComplete={onCropComplete}
                          onZoomChange={setZoom}
                        />
                      </div>
                      <div className="flex items-center gap-4">
                        <input
                          type="range"
                          value={zoom}
                          min={1}
                          max={3}
                          step={0.1}
                          aria-labelledby="Zoom"
                          onChange={(e) => setZoom(Number(e.target.value))}
                          className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={stripWhiteOnCrop}
                          onChange={(e) => setStripWhiteOnCrop(e.target.checked)}
                          className="w-4 h-4 accent-cyan-400"
                        />
                        <span>{t.settings.logo.stripWhiteBg}</span>
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleConfirmCrop}
                          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-bold transition-all"
                        >
                          <Check className="w-4 h-4" />
                          {t.settings.logo.confirmCrop}
                        </button>
                        <button
                          type="button"
                          onClick={() => setImageToCrop(null)}
                          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold transition-all border border-rose-500/20"
                        >
                          <XIcon className="w-4 h-4" />
                          {t.common.cancel}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="relative group">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setLogoFileName(file.name);
                              setLogoUploadNote(file.type === 'image/png' ? '' : t.settings.logo.nonPngWarn);
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setImageToCrop(reader.result as string);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        <div className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between gap-3 group-hover:border-cyan-500/50 transition-all">
                          <div className="flex items-center gap-3 min-w-0">
                            {eventLogo && (
                              <div
                                className="w-12 h-12 rounded-xl border border-white/20 shrink-0 overflow-hidden flex items-center justify-center p-1"
                                style={{ backgroundImage: 'linear-gradient(45deg, rgba(255,255,255,.08) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,.08) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,.08) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,.08) 75%)', backgroundSize: '12px 12px', backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0' }}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={eventLogo} alt="Logo" className="w-full h-full object-contain" />
                              </div>
                            )}
                            <span className="text-slate-300 text-sm truncate">
                              {logoFileName || (eventLogo ? `✓ ${t.settings.logo.chooseNew}` : t.settings.logo.choose)}
                            </span>
                          </div>
                          <span className="text-cyan-400 text-xs font-semibold px-2.5 py-1 bg-cyan-500/10 rounded-lg shrink-0">Browse</span>
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-400/25 text-xs text-cyan-200">
                        {t.settings.logo.pngNotice}
                      </div>
                      {logoUploadNote && (
                        <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/35 text-xs text-amber-200 font-medium">
                          ⚠️ {logoUploadNote}
                        </div>
                      )}
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                          <span>{t.settings.logo.sizeLabel}</span>
                          <span className="font-mono text-cyan-300">{eventLogoSize} px</span>
                        </div>
                        <input
                          type="range"
                          min={32}
                          max={128}
                          step={4}
                          value={Number(eventLogoSize) || 48}
                          onChange={(e) => setEventLogoSize(e.target.value)}
                          className="w-full accent-cyan-400 cursor-pointer"
                        />
                      </div>
                      {eventLogo && (
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={handleStripWhiteExistingLogo}
                            className="px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-xs font-semibold hover:bg-cyan-500/25 transition-all"
                          >
                            ✨ {t.settings.logo.stripWhiteBg}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setEventLogo(''); setLogoUploadNote(''); setLogoFileName(''); }}
                            className="text-xs text-rose-400 hover:text-rose-300 font-medium"
                          >
                            {t.settings.logo.remove}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Event Theme, 2-3 Tone Mixer, Home Card & Visuals */}
                <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2"><Palette className="w-4 h-4 text-fuchsia-400" />{t.settings.theme.heading}</h3>
                    <p className="text-xs text-slate-500 mt-1">{t.settings.theme.hint}</p>
                  </div>

                  {/* Presets */}
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-300 block">{t.settings.theme.presetLabel}</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                      {(Object.keys(THEME_PRESETS) as Array<Exclude<ThemePresetKey, 'custom'>>).map((presetKey) => {
                        const p = THEME_PRESETS[presetKey];
                        const active = themeInfo.theme_preset === presetKey;
                        return (
                          <button
                            key={presetKey}
                            type="button"
                            onClick={() => applyThemePreset(presetKey)}
                            className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all ${active ? 'border-cyan-400 bg-white/10 text-white' : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'}`}
                          >
                            <span className="w-4 h-4 rounded-full shrink-0" style={{ background: `linear-gradient(135deg, ${p.c1}, ${p.c2})` }} />
                            <span className="truncate">{t.settings.theme.presets[presetKey]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2-Tone / 3-Tone Color Mixer */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                    <div className="md:col-span-3 space-y-2">
                      <label className="text-sm font-semibold text-slate-300 block">{t.settings.theme.toneMode}</label>
                      <div className="grid grid-cols-2 gap-2">
                        {(['2', '3'] as const).map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => setThemeField('theme_tone_count', cnt)}
                            className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${themeInfo.theme_tone_count === cnt ? 'border-cyan-400 bg-cyan-500/15 text-white' : 'border-white/10 bg-white/[0.03] text-slate-400'}`}
                          >
                            {cnt === '2' ? t.settings.theme.tone2 : t.settings.theme.tone3}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="md:col-span-9 grid grid-cols-3 gap-3">
                      {([['theme_color_1', t.settings.theme.color1], ['theme_color_2', t.settings.theme.color2], ['theme_color_3', t.settings.theme.color3]] as const).map(([key, label], idx) => (
                        <label key={key} className={`space-y-1.5 ${idx === 2 && themeInfo.theme_tone_count === '2' ? 'opacity-35' : ''}`}>
                          <span className="text-xs font-semibold text-slate-300 block">{label}</span>
                          <input
                            type="color"
                            value={themeInfo[key]}
                            onChange={(e) => setThemeInfo((cur) => ({ ...cur, theme_preset: 'custom', [key]: e.target.value }))}
                            className="w-full h-10 rounded-xl cursor-pointer bg-surface/50 border border-white/10 p-1"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Home Card Style + Background Pattern + Footer Style */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 block">{t.settings.theme.cardStyleLabel}</label>
                      <select
                        value={themeInfo.home_card_style}
                        onChange={(e) => setThemeField('home_card_style', e.target.value as HomeCardStyle)}
                        className="w-full bg-surface/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400/60"
                      >
                        {(['holo', 'cube3d', 'prism3d', 'metallic3d', 'radar3d', 'glass', 'bib', 'poster', 'neon', 'minimal', 'badge', 'split', 'floating', 'ticketStub'] as const).map((cs) => (
                          <option key={cs} value={cs}>{t.settings.theme.cardStyles[cs]}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 block">{t.settings.theme.bgPatternLabel}</label>
                      <select
                        value={themeInfo.home_bg_pattern}
                        onChange={(e) => setThemeField('home_bg_pattern', e.target.value as HomeBgPattern)}
                        className="w-full bg-surface/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400/60"
                      >
                        {(['aurora', 'grid', 'waves', 'dots', 'mesh', 'spotlight', 'stripes', 'hexagon', 'bokeh', 'photo'] as const).map((bp) => (
                          <option key={bp} value={bp}>{t.settings.theme.bgPatterns[bp]}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-300 block">{t.settings.theme.footerStyleLabel}</label>
                      <select
                        value={themeInfo.footer_style}
                        onChange={(e) => setThemeField('footer_style', e.target.value as FooterStyle)}
                        className="w-full bg-surface/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400/60"
                      >
                        {(['glass', 'gradient', 'minimal', 'bordered', 'card', 'dark', 'compact', 'image'] as const).map((fs) => (
                          <option key={fs} value={fs}>{t.settings.theme.footerStyles[fs]}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Custom Images for Hero Card, Background, Footer */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                    {([
                      ['home_hero_image', t.settings.theme.heroImageLabel],
                      ['home_bg_image', t.settings.theme.bgImageLabel],
                      ['footer_bg_image', t.settings.theme.footerImageLabel],
                    ] as const).map(([key, label]) => (
                      <div key={key} className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-300 truncate">{label}</span>
                          {themeInfo[key] && (
                            <button type="button" onClick={() => setThemeField(key, '')} className="text-xs text-rose-400 hover:underline shrink-0">
                              {t.settings.theme.removeImage}
                            </button>
                          )}
                        </div>
                        <label className="block h-24 rounded-xl border border-dashed border-white/20 bg-surface/40 overflow-hidden cursor-pointer flex items-center justify-center text-xs text-slate-400 hover:border-cyan-400/50 transition-all">
                          {themeInfo[key] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={themeInfo[key]} alt={label} className="w-full h-full object-cover" />
                          ) : (
                            <span>{t.settings.theme.uploadImage}</span>
                          )}
                          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && readSimpleImage(e.target.files[0], key)} />
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {message.text && (
                  <div className={`p-4 rounded-xl text-sm font-medium border flex items-center gap-2 ${message.type === 'success'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}>
                    <span className={`w-2 h-2 rounded-full ${message.type === 'success' ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
                    {message.text}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isSaving || imageToCrop !== null}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-on-accent font-bold shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none border border-white/10"
                  >
                    {isSaving ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Save className="w-5 h-5" />
                    )}
                    <span>{t.settings.save}</span>
                  </button>
                  <ExportExcelButton onExport={() => exportSection('general', t, lang)} className="sm:py-3.5" />
                  <ResetSectionButton section="general" onExport={() => exportSection('general', t, lang)} onDone={handleResetDone} className="sm:py-3.5" />
                </div>
              </div>
            </form>
          </div>

          {/* Live Preview Card (Large 5-col sticky panel) */}
          <div className="xl:col-span-5 xl:sticky xl:top-24">
            <div className="glass-panel p-6 rounded-3xl border border-white/10 shadow-xl space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                  Live Preview
                </h3>
                <span className="text-xs font-mono text-slate-400">{themeInfo.theme_tone_count} Tones · {t.settings.theme.cardStyles[themeInfo.home_card_style as HomeCardStyle]}</span>
              </div>

              <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                {eventLogo ? (
                  <div className="w-16 h-16 rounded-2xl shrink-0 shadow-lg bg-white/5 border border-white/10 overflow-hidden">
                    <img
                      src={eventLogo}
                      alt="Event Logo Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-2xl shrink-0 bg-gradient-to-tr from-indigo-600 to-cyan-500 p-[2px] shadow-lg">
                    <div className="w-full h-full bg-surface-2 rounded-xl flex items-center justify-center">
                      <span className="text-2xl">⚡</span>
                    </div>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-extrabold text-white tracking-tight truncate">
                    {eventName || 'SMART EVENT REGISTRATION'}
                  </h2>
                  {(eventVenue || eventAddress || eventBuilding || eventFloor) && (
                    <p className="text-xs text-slate-300 truncate mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span className="truncate">{[eventVenue, eventBuilding, eventFloor, eventAddress].filter(Boolean).join(' • ')}</span>
                    </p>
                  )}
                  {eventStart && (
                    <p className="text-xs text-slate-400 truncate mt-0.5 flex items-center gap-1.5">
                      <CalendarClock className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span className="truncate">{formatDT(eventStart, t.common.locale)}{eventEnd ? ` - ${formatDT(eventEnd, t.common.locale)}` : ''}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Large Real-time Theme, Card, Background & Footer Preview */}
              {(() => {
                const p = getThemePalette(themeInfo);
                const name = eventName || 'SMART EVENT REGISTRATION';
                const card = themeInfo.home_card_style;
                const bgPat = themeInfo.home_bg_pattern;
                const footerMode = themeInfo.footer_style;
                return (
                  <div className="rounded-2xl border border-white/15 overflow-hidden bg-slate-950 text-white shadow-2xl">
                    <div className="relative p-6 min-h-[260px] flex flex-col justify-between gap-5 overflow-hidden">
                      {bgPat === 'photo' && themeInfo.home_bg_image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={themeInfo.home_bg_image} alt="" className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none" />
                      )}
                      <div className="absolute inset-0 pointer-events-none" style={{ background: p.softGradient }} />
                      {bgPat === 'grid' && (
                        <div className="absolute inset-0 opacity-25 pointer-events-none" style={{ backgroundImage: `linear-gradient(${p.c1}55 1px, transparent 1px), linear-gradient(90deg, ${p.c2}55 1px, transparent 1px)`, backgroundSize: '24px 24px' }} />
                      )}
                      {bgPat === 'waves' && (
                        <div className="absolute inset-0 opacity-25 pointer-events-none" style={{ backgroundImage: `repeating-radial-gradient(circle at 80% 20%, transparent 0, transparent 26px, ${p.c2}44 27px, transparent 30px)` }} />
                      )}
                      {bgPat === 'dots' && (
                        <div className="absolute inset-0 opacity-30 pointer-events-none" style={{ backgroundImage: `radial-gradient(${p.c3}77 1.5px, transparent 1.5px)`, backgroundSize: '18px 18px' }} />
                      )}
                      {bgPat === 'mesh' && (
                        <div className="absolute inset-0 opacity-35 pointer-events-none" style={{ backgroundImage: `linear-gradient(125deg, ${p.c1}55 0%, transparent 45%, ${p.c2}55 75%, ${p.c3}44 100%)` }} />
                      )}
                      {bgPat === 'spotlight' && (
                        <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(ellipse 75% 55% at 50% 0%, ${p.c1}66, ${p.c2}28 50%, transparent 80%)` }} />
                      )}
                      {bgPat === 'stripes' && (
                        <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: `repeating-linear-gradient(135deg, ${p.c1}55 0, ${p.c1}55 10px, transparent 10px, transparent 28px)` }} />
                      )}
                      {bgPat === 'hexagon' && (
                        <div className="absolute inset-0 opacity-25 pointer-events-none" style={{ backgroundImage: `linear-gradient(30deg, ${p.c2}44 1px, transparent 1px), linear-gradient(150deg, ${p.c1}44 1px, transparent 1px)`, backgroundSize: '26px 26px' }} />
                      )}
                      {bgPat === 'bokeh' && (
                        <div className="absolute inset-0 opacity-45 pointer-events-none" style={{ backgroundImage: `radial-gradient(circle at 20% 25%, ${p.c1}55 0 10%, transparent 25%), radial-gradient(circle at 75% 30%, ${p.c2}55 0 12%, transparent 28%), radial-gradient(circle at 45% 75%, ${p.c3}55 0 10%, transparent 25%)` }} />
                      )}

                      <div className="relative z-10 flex items-center justify-between text-xs font-mono opacity-85">
                        <span className="flex items-center gap-2">
                          {eventLogo && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={eventLogo} alt="" style={{ width: Math.round((Number(eventLogoSize) || 48) * 0.55), height: Math.round((Number(eventLogoSize) || 48) * 0.55), objectFit: 'contain' }} className="rounded" />
                          )}
                          <span>HOME PREVIEW ({eventLogoSize}px)</span>
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-black/35 border border-white/15">{t.settings.theme.bgPatterns[bgPat as HomeBgPattern]}</span>
                      </div>

                      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                        <div className="sm:col-span-6 space-y-3 min-w-0">
                          <div className="text-xl font-black leading-tight break-words drop-shadow">{name}</div>
                          <p className="text-xs text-white/80">ทุกการพบกัน สร้างความเป็นไปได้ใหม่</p>
                          <span className="inline-block px-4 py-2 rounded-xl text-xs font-bold text-white shadow-lg" style={{ background: p.ctaGradient }}>
                            ลงทะเบียนเข้าร่วมงาน →
                          </span>
                        </div>
                        <div className="sm:col-span-6 flex justify-center">
                          {card === 'cube3d' ? (
                            <div className="w-28 h-28 rounded-2xl border border-cyan-300/60 flex flex-col items-center justify-center text-center p-2 shadow-xl animate-[spin_8s_linear_infinite]" style={{ background: p.ctaGradient }}>
                              <span className="text-[9px] font-mono font-bold">3D CUBE</span>
                              <span className="text-xs font-black truncate max-w-full">{name}</span>
                            </div>
                          ) : card === 'prism3d' ? (
                            <div className="w-32 h-32 rounded-full border-2 border-white/50 flex flex-col items-center justify-center text-center p-3 shadow-xl animate-pulse" style={{ background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.3), ${p.c1}aa, #0f172a)` }}>
                              <span className="text-[9px] font-mono font-bold text-cyan-200">3D ORB</span>
                              <span className="text-xs font-black truncate max-w-full">{name}</span>
                            </div>
                          ) : card === 'metallic3d' ? (
                            <div className="w-28 h-32 flex flex-col items-center justify-center text-center p-3 shadow-xl" style={{ clipPath: 'polygon(50% 0%, 96% 20%, 92% 74%, 50% 100%, 8% 74%, 4% 20%)', background: `linear-gradient(155deg, #fbbf24, ${p.c1}, #0f172a)` }}>
                              <span className="text-[9px] font-mono font-bold text-amber-200">3D SHIELD</span>
                              <span className="text-xs font-black truncate max-w-full">{name}</span>
                            </div>
                          ) : card === 'radar3d' ? (
                            <div className="w-32 h-32 rounded-full border-2 border-cyan-400/70 flex flex-col items-center justify-center text-center relative overflow-hidden shadow-xl" style={{ background: `radial-gradient(circle, ${p.c1}44, #0f172a)` }}>
                              <div className="absolute inset-0 rounded-full animate-[spin_4s_linear_infinite]" style={{ background: `conic-gradient(from 0deg, ${p.c3}66 0deg, transparent 80deg)` }} />
                              <span className="relative text-[9px] font-mono font-bold text-cyan-200">3D RADAR</span>
                              <span className="relative text-xs font-black truncate max-w-[90%]">{name}</span>
                            </div>
                          ) : card === 'poster' ? (
                            <div className="w-full h-40 rounded-2xl overflow-hidden border border-white/25 flex items-center justify-center text-center shadow-xl" style={{ background: p.ctaGradient }}>
                              {themeInfo.home_hero_image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={themeInfo.home_hero_image} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <span className="text-xs font-bold p-3">ภาพ Poster เต็มกรอบ</span>
                              )}
                            </div>
                          ) : card === 'bib' ? (
                            <div className="w-full rounded-2xl bg-white text-slate-900 overflow-hidden border-2 border-white/30 text-center shadow-xl">
                              <div className="text-[11px] font-bold text-white py-1.5" style={{ background: p.ctaGradient }}>OFFICIAL RUNNER BIB</div>
                              {themeInfo.home_hero_image && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={themeInfo.home_hero_image} alt="" className="w-full h-14 object-cover" />
                              )}
                              <div className="text-3xl font-black font-mono py-3">A-0128</div>
                            </div>
                          ) : card === 'neon' ? (
                            <div className="w-full h-40 rounded-2xl p-[2px] shadow-xl" style={{ background: p.ctaGradient }}>
                              <div className="w-full h-full rounded-[14px] bg-slate-950/95 p-4 flex flex-col justify-between relative overflow-hidden">
                                <span className="text-[10px] font-mono font-bold text-cyan-300">NEON PASS</span>
                                <span className="text-base font-black truncate">{name}</span>
                                <span className="text-[11px] text-cyan-300">CYBER ACCESS</span>
                              </div>
                            </div>
                          ) : card === 'minimal' ? (
                            <div className="w-full h-40 rounded-2xl bg-white text-slate-900 overflow-hidden border border-slate-200 flex flex-col justify-between shadow-xl">
                              <div className="h-2 w-full" style={{ background: p.ctaGradient }} />
                              <div className="p-4 flex-1 flex flex-col justify-between">
                                <span className="text-[10px] font-mono font-bold text-slate-400">MINIMAL PASS</span>
                                <span className="text-base font-black truncate">{name}</span>
                                <span className="text-[11px] text-slate-500">DIGITAL INVITATION</span>
                              </div>
                            </div>
                          ) : card === 'badge' ? (
                            <div className="w-full h-40 rounded-2xl bg-slate-900 border border-white/25 overflow-hidden flex flex-col justify-between shadow-xl">
                              <div className="px-3 py-2 text-center text-xs font-black truncate" style={{ background: p.ctaGradient }}>{name}</div>
                              <div className="p-3 text-center text-[11px] font-mono text-slate-300">VIP LANYARD PASS</div>
                            </div>
                          ) : card === 'split' ? (
                            <div className="w-full h-40 rounded-2xl bg-slate-900 border border-white/20 overflow-hidden grid grid-cols-12 shadow-xl">
                              <div className="col-span-5" style={{ background: p.ctaGradient }} />
                              <div className="col-span-7 p-3 flex flex-col justify-between">
                                <span className="text-[10px] font-mono text-cyan-300">SPLIT PASS</span>
                                <span className="text-sm font-black truncate">{name}</span>
                                <span className="text-[10px] text-slate-400">QR READY</span>
                              </div>
                            </div>
                          ) : card === 'floating' ? (
                            <div className="w-full h-40 rounded-2xl border border-white/25 bg-white/10 p-4 flex flex-col justify-between shadow-xl">
                              <span className="inline-block self-start px-2.5 py-1 rounded-lg text-[10px] font-bold" style={{ background: p.ctaGradient }}>EVENT DAY</span>
                              <span className="text-base font-black truncate">{name}</span>
                              <span className="text-[10px] text-slate-300">FLOATING CARD</span>
                            </div>
                          ) : card === 'ticketStub' ? (
                            <div className="w-full h-40 rounded-2xl bg-slate-900 border border-white/20 overflow-hidden flex shadow-xl">
                              <div className="flex-1 p-3 flex flex-col justify-between">
                                <span className="text-[10px] font-mono text-amber-300">ADMIT ONE</span>
                                <span className="text-sm font-black truncate">{name}</span>
                              </div>
                              <div className="w-16 border-l-2 border-dashed border-white/25 flex items-center justify-center text-[10px] font-mono font-bold" style={{ background: p.ctaGradient }}>QR</div>
                            </div>
                          ) : card === 'glass' ? (
                            <div className="w-full h-40 rounded-2xl border border-white/30 bg-white/10 backdrop-blur-md p-4 flex flex-col justify-between relative overflow-hidden shadow-xl">
                              {themeInfo.home_hero_image && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={themeInfo.home_hero_image} alt="" className="absolute inset-0 w-full h-full object-cover opacity-45" />
                              )}
                              <span className="relative text-[10px] font-mono font-bold">GLASS PASS</span>
                              <span className="relative text-base font-black truncate">{name}</span>
                              <span className="relative text-[11px] opacity-85">SCAN · CHECK-IN · SHOW</span>
                            </div>
                          ) : (
                            <div className="w-full h-40 rounded-2xl border border-white/25 p-4 flex flex-col justify-between relative overflow-hidden shadow-xl" style={{ background: `linear-gradient(145deg, ${p.c1}77, ${p.c2}66, rgba(15,23,42,.9))` }}>
                              {themeInfo.home_hero_image && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={themeInfo.home_hero_image} alt="" className="absolute inset-0 w-full h-full object-cover opacity-30" />
                              )}
                              <span className="relative text-[10px] font-mono font-bold">3D HOLO TICKET</span>
                              <span className="relative text-base font-black truncate">{name}</span>
                              <span className="relative text-[11px] opacity-85">QR DIGITAL TICKET</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Full-width Footer Preview */}
                    <div
                      className={`relative px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 overflow-hidden ${footerMode === 'card'
                        ? 'm-3 rounded-2xl border border-white/20 bg-white/10 shadow-lg'
                        : footerMode === 'bordered'
                          ? 'border-t-4 border-transparent bg-slate-900/90'
                          : footerMode === 'dark'
                            ? 'border-t border-white/15 bg-slate-950'
                            : footerMode === 'compact'
                              ? 'border-t border-white/10 bg-white/5 py-2.5'
                              : 'border-t border-white/15'
                        }`}
                      style={
                        footerMode === 'gradient'
                          ? { background: p.ctaGradient }
                          : footerMode === 'bordered'
                            ? { borderTopColor: p.c1 }
                            : footerMode === 'minimal'
                              ? { background: '#090d16' }
                              : footerMode === 'glass'
                                ? { background: 'rgba(255,255,255,0.08)' }
                                : undefined
                      }
                    >
                      {footerMode === 'image' && themeInfo.footer_bg_image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={themeInfo.footer_bg_image} alt="" className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none" />
                      )}
                      <div className="relative z-10 min-w-0">
                        <div className="text-xs font-bold text-white truncate">Footer: {footerInfo.organizer_name || name}</div>
                        <div className="text-[11px] text-white/80 truncate">{footerInfo.contact_phone || '08x-xxx-xxxx'} · {t.settings.theme.footerStyles[footerMode as FooterStyle]}</div>
                      </div>
                      <span className="relative z-10 text-[11px] px-2.5 py-1 rounded-lg bg-black/35 border border-white/15 shrink-0">แสดงที่หน้าหลัก</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      ) : activeTab === 'registration' ? (
        <RegistrationPageManager />
      ) : activeTab === 'organizations' ? (
        <OrganizationTypeManager />
      ) : activeTab === 'agenda' ? (
        <AgendaManager />
      ) : activeTab === 'prizes' ? (
        <PrizeManager />
      ) : (
        <BackupResetManager />
      )}
    </div>
  );
}
