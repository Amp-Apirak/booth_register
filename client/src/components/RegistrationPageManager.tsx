'use client';

import { useState } from 'react';
import Swal from 'sweetalert2';
import { ArrowDown, ArrowUp, FileImage, ImagePlus, LayoutGrid, Pencil, Plus, Save, SlidersHorizontal, Sparkles, Trash2 } from 'lucide-react';
import Cropper from 'react-easy-crop';
import api, { getOrderedBaseFieldKeys, parseBaseFields, parseCustomFields, type BaseFieldConfig, type BaseFieldKey, type CustomFieldDef, type CustomFieldType, type ResetResult } from '@/lib/api';
import { useSettings } from '@/contexts/SettingsContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import getCroppedImg from '@/lib/cropImage';
import { compressImageFile } from '@/lib/compressImage';
import { exportSection } from '@/lib/sectionExport';
import { ExportExcelButton, ResetSectionButton } from '@/components/DataResetControls';
import type { RegistrationLayout } from '@/lib/eventTheme';

type CropTarget = 'hero' | 'brochure';
type SubTab = 'design' | 'base' | 'custom';
const LAYOUTS: RegistrationLayout[] = ['classic', 'split', 'cover', 'wizard'];
const FIELD_TYPES: CustomFieldType[] = ['text', 'textarea', 'select', 'checkbox', 'radio', 'image'];
const HAS_OPTIONS = (t: CustomFieldType) => t === 'select' || t === 'checkbox' || t === 'radio';

export default function RegistrationPageManager() {
  const { t, lang } = usePreferences();
  const { settings, updateSettingsContext } = useSettings();
  const [subTab, setSubTab] = useState<SubTab>('design');
  const [hero, setHero] = useState(settings.registration_hero_image || '');
  const [brochure, setBrochure] = useState(settings.registration_brochure_image || '');
  const [intro, setIntro] = useState(settings.registration_intro || '');
  const [objectives, setObjectives] = useState(settings.registration_objectives || '');
  const [terms, setTerms] = useState(settings.registration_terms || '');
  const [layout, setLayout] = useState<RegistrationLayout>((settings.registration_layout as RegistrationLayout) || 'classic');
  const [baseFields, setBaseFields] = useState<Record<BaseFieldKey, BaseFieldConfig>>(() => parseBaseFields(settings.registration_base_fields));
  const [customFields, setCustomFields] = useState<CustomFieldDef[]>(() => parseCustomFields(settings.registration_custom_fields));
  const [idCardEnabled, setIdCardEnabled] = useState(settings.id_card_reader_enabled !== '0');
  const [idCardUrl, setIdCardUrl] = useState(settings.id_card_reader_url || 'http://localhost:40300/api/thaiid/read');
  const [idCardDownloadUrl, setIdCardDownloadUrl] = useState(
    settings.id_card_download_url || 'https://drive.google.com/file/d/1-xYbNN1GkoB0uh4f6rz-v_zH6p8lrFZh/view?usp=sharing'
  );

  // Draft state for adding/editing a custom field
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState('');
  const [draftType, setDraftType] = useState<CustomFieldType>('text');
  const [draftOptions, setDraftOptions] = useState('');
  const [draftRequired, setDraftRequired] = useState(false);
  const [draftImage, setDraftImage] = useState('');

  const [saving, setSaving] = useState(false);
  const [cropTarget, setCropTarget] = useState<CropTarget | null>(null);
  const [imageToCrop, setImageToCrop] = useState('');
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [cropPixels, setCropPixels] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  const loadImage = (file: File, target: CropTarget) => {
    if (file.size > 5 * 1024 * 1024) { Swal.fire(t.registrationPage.alerts.fileTooLargeTitle, t.registrationPage.alerts.fileTooLargeText, 'warning'); return; }
    const reader = new FileReader(); reader.onload = () => { setImageToCrop(String(reader.result)); setCropTarget(target); setCrop({ x: 0, y: 0 }); setZoom(1); }; reader.readAsDataURL(file);
  };
  const useOriginalImage = () => {
    if (!cropTarget || !imageToCrop) return;
    if (cropTarget === 'hero') setHero(imageToCrop);
    else setBrochure(imageToCrop);
    setCropTarget(null);
  };
  const confirmCrop = async () => {
    if (!cropTarget || !cropPixels) return;
    try { const result = await getCroppedImg(imageToCrop, cropPixels); if (cropTarget === 'hero') setHero(result); else setBrochure(result); setCropTarget(null); }
    catch { Swal.fire(t.registrationPage.alerts.cropFailedTitle, t.registrationPage.alerts.cropFailedText, 'error'); }
  };

  const loadDraftImage = async (file: File) => {
    if (file.size > 3 * 1024 * 1024) { Swal.fire(t.registrationPage.alerts.fileTooLargeTitle, t.registrationPage.alerts.fileTooLargeText, 'warning'); return; }
    const compressed = await compressImageFile(file, { maxDim: 900, quality: 0.8 });
    setDraftImage(compressed);
  };

  const orderedBaseKeys = getOrderedBaseFieldKeys(baseFields);

  const moveBaseField = (key: BaseFieldKey, dir: -1 | 1) => {
    const idx = orderedBaseKeys.indexOf(key);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= orderedBaseKeys.length) return;
    const nextOrder = [...orderedBaseKeys];
    [nextOrder[idx], nextOrder[swapIdx]] = [nextOrder[swapIdx], nextOrder[idx]];
    setBaseFields((prev) => {
      const updated = { ...prev };
      nextOrder.forEach((k, i) => {
        updated[k] = { ...updated[k], order: i };
      });
      return updated;
    });
  };

  const resetDraft = () => {
    setEditingId(null);
    setDraftLabel('');
    setDraftType('text');
    setDraftOptions('');
    setDraftRequired(false);
    setDraftImage('');
  };

  const submitDraft = () => {
    const label = draftLabel.trim();
    if (!label) return;
    const options = HAS_OPTIONS(draftType)
      ? draftOptions.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    const image = draftImage || undefined;
    if (editingId) {
      setCustomFields((prev) => prev.map((f) => (f.id === editingId ? { ...f, label, type: draftType, options, required: draftRequired, image } : f)));
    } else {
      const id = `cf_${Date.now().toString(36)}`;
      setCustomFields((prev) => [...prev, { id, key: id, label, type: draftType, options, required: draftRequired, image }]);
    }
    resetDraft();
  };

  const startEdit = (field: CustomFieldDef) => {
    setEditingId(field.id);
    setDraftLabel(field.label);
    setDraftType(field.type);
    setDraftOptions(field.options.join(', '));
    setDraftRequired(field.required);
    setDraftImage(field.image || '');
  };

  const moveField = (index: number, delta: -1 | 1) => {
    const next = index + delta;
    if (next < 0 || next >= customFields.length) return;
    setCustomFields((prev) => {
      const copy = [...prev];
      [copy[index], copy[next]] = [copy[next], copy[index]];
      return copy;
    });
  };

  const loadSamplePreset = (preset: 'running' | 'seminar') => {
    const ts = Date.now().toString(36);
    const items: CustomFieldDef[] = preset === 'running'
      ? [
          { id: `cf_shirt_${ts}`, key: `shirt_size_${ts}`, label: 'ไซส์เสื้อ (Shirt Size)', type: 'radio', options: ['S', 'M', 'L', 'XL', '2XL'], required: true },
          { id: `cf_dist_${ts}`, key: `race_distance_${ts}`, label: 'ระยะทางวิ่ง', type: 'radio', options: ['5K Fun Run', '10K Mini', '21K Half'], required: true },
        ]
      : [
          { id: `cf_food_${ts}`, key: `food_allergy_${ts}`, label: 'อาหารที่แพ้ / ข้อจำกัดด้านอาหาร', type: 'text', options: [], required: false },
          { id: `cf_topic_${ts}`, key: `topics_${ts}`, label: 'หัวข้อที่สนใจเป็นพิเศษ', type: 'checkbox', options: ['AI & Cloud', 'Cybersecurity', 'Data Analytics'], required: false },
        ];
    setCustomFields((prev) => [...prev, ...items]);
  };

  const save = async () => {
    setSaving(true);
    const payload = {
      registration_hero_image: hero,
      registration_brochure_image: brochure,
      registration_intro: intro,
      registration_objectives: objectives,
      registration_terms: terms,
      registration_layout: layout,
      registration_base_fields: JSON.stringify(baseFields),
      registration_custom_fields: JSON.stringify(customFields),
      id_card_reader_enabled: idCardEnabled ? '1' : '0',
      id_card_reader_url: idCardUrl.trim(),
      id_card_download_url: idCardDownloadUrl.trim(),
    };
    try { await api.updateSettings(payload); updateSettingsContext(payload); await Swal.fire({ icon: 'success', title: t.registrationPage.alerts.savedTitle, timer: 1500, showConfirmButton: false }); }
    catch (e) { Swal.fire(t.registrationPage.alerts.saveFailedTitle, e instanceof Error ? e.message : t.registrationPage.alerts.checkConnection, 'error'); }
    finally { setSaving(false); }
  };

  const afterReset = ({ settings: defaults }: ResetResult) => {
    setHero(defaults.registration_hero_image ?? '');
    setBrochure(defaults.registration_brochure_image ?? '');
    setIntro(defaults.registration_intro ?? '');
    setObjectives(defaults.registration_objectives ?? '');
    setTerms(defaults.registration_terms ?? '');
    setLayout((defaults.registration_layout as RegistrationLayout) || 'classic');
    setBaseFields(parseBaseFields(defaults.registration_base_fields));
    setCustomFields(parseCustomFields(defaults.registration_custom_fields));
    setIdCardEnabled(defaults.id_card_reader_enabled !== '0');
    setIdCardUrl(defaults.id_card_reader_url || 'http://localhost:40300/api/thaiid/read');
    setIdCardDownloadUrl(defaults.id_card_download_url || 'https://drive.google.com/file/d/1-xYbNN1GkoB0uh4f6rz-v_zH6p8lrFZh/view?usp=sharing');
    updateSettingsContext(defaults);
  };

  const upload = (title: string, value: string, setter: (value: string) => void, ratio: string, target: CropTarget) => (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-bold text-white flex items-center gap-2"><FileImage className="w-4 h-4 text-cyan-300" />{title}</label>
        {value && <button type="button" onClick={() => setter('')} className="text-xs text-rose-300 flex items-center gap-1 hover:underline"><Trash2 className="w-3.5 h-3.5" />{t.registrationPage.images.remove}</button>}
      </div>
      <label className={`relative ${ratio} rounded-2xl border border-dashed border-indigo-300/30 bg-black/20 overflow-hidden flex items-center justify-center cursor-pointer group hover:border-cyan-400/50 transition-all`}>
        {value ? <img src={value} alt={title} className="w-full h-full object-cover" /> : <div className="text-center text-slate-400 p-4"><ImagePlus className="w-8 h-8 mx-auto mb-1.5 group-hover:text-cyan-300 transition-colors" /><span className="text-xs font-medium block">{t.registrationPage.images.upload}</span><small className="block mt-0.5 text-[11px] opacity-75">{t.registrationPage.images.formats}</small></div>}
        <input type="file" accept="image/png,image/jpeg,image/webp" className="absolute inset-0 opacity-0 cursor-pointer" onChange={e => e.target.files?.[0] && loadImage(e.target.files[0], target)} />
      </label>
    </div>
  );
  const textarea = 'w-full min-h-28 bg-surface/65 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60 resize-y leading-relaxed';

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-white/10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">{t.registrationPage.title}</h2>
            <p className="text-sm text-slate-400 mt-1">{t.registrationPage.subtitle}</p>
          </div>
          <div className="grid grid-cols-2 sm:flex gap-2 md:shrink-0">
            <ExportExcelButton onExport={() => exportSection('registration', t, lang)} />
            <ResetSectionButton section="registration" onExport={() => exportSection('registration', t, lang)} onDone={afterReset} />
          </div>
        </div>
      </div>

      {/* Main 2-Column Clean Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Clean Segmented Editor */}
        <div className="xl:col-span-7 space-y-5">
          {/* Sub-Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-2xl glass-panel border border-white/10">
            {([
              ['design', LayoutGrid, t.registrationPage.subTabs.design],
              ['base', SlidersHorizontal, t.registrationPage.subTabs.base],
              ['custom', Sparkles, `${t.registrationPage.subTabs.custom} (${customFields.length})`],
            ] as const).map(([key, Icon, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSubTab(key)}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  subTab === key
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 text-on-accent shadow-lg'
                    : 'text-slate-300 hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          {/* Sub-Tab 1: Layout & Media */}
          {subTab === 'design' && (
            <div className="glass-panel rounded-3xl p-5 sm:p-7 border border-white/10 space-y-6">
              <div className="space-y-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2"><LayoutGrid className="w-5 h-5 text-cyan-400" />{t.registrationPage.layoutTitle}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {LAYOUTS.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLayout(l)}
                      className={`p-3.5 rounded-xl border text-left text-sm font-semibold transition-all ${
                        layout === l
                          ? 'bg-gradient-to-r from-indigo-600/30 to-cyan-500/20 border-cyan-400 text-white shadow-lg shadow-cyan-500/10'
                          : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.07]'
                      }`}
                    >
                      {t.registrationPage.layouts[l]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start pt-2 border-t border-white/10">
                {upload(t.registrationPage.images.hero, hero, setHero, 'aspect-[16/7]', 'hero')}
                {upload(t.registrationPage.images.brochure, brochure, setBrochure, 'aspect-[4/5] max-w-[220px]', 'brochure')}
              </div>

              <div className="grid lg:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                <label className="space-y-2"><span className="text-sm font-bold text-white block">{t.registrationPage.intro}</span><textarea className={textarea} value={intro} onChange={e => setIntro(e.target.value)} placeholder={t.registrationPage.introPlaceholder} /></label>
                <label className="space-y-2"><span className="text-sm font-bold text-white block">{t.registrationPage.objectives}</span><textarea className={textarea} value={objectives} onChange={e => setObjectives(e.target.value)} placeholder={t.registrationPage.objectivesPlaceholder} /></label>
              </div>
              <label className="space-y-2 block"><span className="text-sm font-bold text-white block">{t.registrationPage.terms}</span><textarea className={textarea} value={terms} onChange={e => setTerms(e.target.value)} placeholder={t.registrationPage.termsPlaceholder} /></label>
            </div>
          )}

          {/* Sub-Tab 2: Built-in Base Fields (Compact Table-style Rows) */}
          {subTab === 'base' && (
            <div className="glass-panel rounded-3xl p-5 sm:p-7 border border-white/10 space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">{t.registrationPage.customFields.baseFieldsTitle}</h3>
                <p className="text-xs text-slate-400 mt-1">{t.registrationPage.customFields.baseFieldsHint}</p>
              </div>
              <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-black/20 overflow-hidden">
                {orderedBaseKeys.map((key, idx) => {
                  const cfg = baseFields[key];
                  const isName = key === 'fullname';
                  const updateCfg = (patch: Partial<BaseFieldConfig>) =>
                    setBaseFields((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
                  return (
                    <div key={key} className={`p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center transition-opacity ${cfg.enabled ? '' : 'opacity-55'}`}>
                      <div className="sm:col-span-4 flex items-center gap-2">
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveBaseField(key, -1)}
                            className="p-1 rounded-lg bg-white/[0.04] hover:bg-white/10 disabled:opacity-25 text-slate-300"
                            aria-label="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === orderedBaseKeys.length - 1}
                            onClick={() => moveBaseField(key, 1)}
                            className="p-1 rounded-lg bg-white/[0.04] hover:bg-white/10 disabled:opacity-25 text-slate-300"
                            aria-label="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-white truncate">{t.registrationPage.customFields.baseFieldNames[key]}</span>
                      </div>
                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          disabled={!cfg.enabled}
                          value={cfg.label ?? ''}
                          onChange={(e) => updateCfg({ label: e.target.value })}
                          placeholder={t.registrationPage.customFields.baseFieldLabelPlaceholder}
                          className="w-full bg-surface/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60 disabled:opacity-40"
                        />
                      </div>
                      <div className="sm:col-span-4 flex items-center sm:justify-end gap-4 text-xs">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-200">
                          <input type="checkbox" checked={cfg.enabled} disabled={isName} onChange={(e) => updateCfg({ enabled: e.target.checked })} className="w-4 h-4 accent-cyan-400" />
                          <span>{t.registrationPage.customFields.baseFieldShow}</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-200">
                          <input type="checkbox" checked={cfg.required} disabled={isName || !cfg.enabled} onChange={(e) => updateCfg({ required: e.target.checked })} className="w-4 h-4 accent-rose-400" />
                          <span>{t.registrationPage.customFields.requiredLabel}</span>
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Thai National ID Smart Card Reader Configuration */}
              <div className="mt-4 p-4 rounded-2xl bg-cyan-500/10 border border-cyan-400/25 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">🪪 {t.registrationPage.customFields.idCardSettings.title}</span>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={idCardEnabled}
                      onChange={(e) => setIdCardEnabled(e.target.checked)}
                      className="w-4 h-4 accent-cyan-400"
                    />
                    <span>{t.registrationPage.customFields.idCardSettings.enable}</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      {t.registrationPage.customFields.idCardSettings.readerUrlLabel}
                    </label>
                    <input
                      type="text"
                      value={idCardUrl}
                      onChange={(e) => setIdCardUrl(e.target.value)}
                      placeholder="http://localhost:40300/api/thaiid/read"
                      className="w-full bg-surface/65 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400/60"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      {t.registrationPage.customFields.idCardSettings.downloadUrlLabel}
                    </label>
                    <input
                      type="url"
                      value={idCardDownloadUrl}
                      onChange={(e) => setIdCardDownloadUrl(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="w-full bg-surface/65 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400/60"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">{t.registrationPage.customFields.idCardSettings.readerUrlHint}</p>
              </div>
            </div>
          )}

          {/* Sub-Tab 3: Custom Fields & Shirt Size Builder */}
          {subTab === 'custom' && (
            <div className="glass-panel rounded-3xl p-5 sm:p-7 border border-white/10 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">{t.registrationPage.customFields.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{t.registrationPage.customFields.subtitle}</p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button type="button" onClick={() => loadSamplePreset('running')} className="px-3 py-1.5 rounded-xl bg-orange-500/15 border border-orange-400/30 text-orange-200 text-xs font-semibold hover:bg-orange-500/25 transition-all">
                    {t.registrationPage.customFields.sampleRunning}
                  </button>
                  <button type="button" onClick={() => loadSamplePreset('seminar')} className="px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-xs font-semibold hover:bg-cyan-500/25 transition-all">
                    {t.registrationPage.customFields.sampleSeminar}
                  </button>
                </div>
              </div>

              {/* Add / Edit Field Form */}
              <div className="p-4 rounded-2xl bg-black/20 border border-white/10 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <input
                    type="text"
                    value={draftLabel}
                    onChange={(e) => setDraftLabel(e.target.value)}
                    placeholder={t.registrationPage.customFields.labelPlaceholder}
                    className="sm:col-span-6 bg-surface/65 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60"
                  />
                  <select
                    value={draftType}
                    onChange={(e) => setDraftType(e.target.value as CustomFieldType)}
                    className="sm:col-span-4 bg-surface/65 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400/60"
                  >
                    {FIELD_TYPES.map((ft) => (
                      <option key={ft} value={ft}>{t.registrationPage.customFields.types[ft]}</option>
                    ))}
                  </select>
                  <label className="sm:col-span-2 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer">
                    <input type="checkbox" checked={draftRequired} onChange={(e) => setDraftRequired(e.target.checked)} className="w-4 h-4 accent-cyan-400" />
                    <span>{t.registrationPage.customFields.requiredLabel}</span>
                  </label>
                </div>

                {HAS_OPTIONS(draftType) && (
                  <input
                    type="text"
                    value={draftOptions}
                    onChange={(e) => setDraftOptions(e.target.value)}
                    placeholder={t.registrationPage.customFields.optionsPlaceholder}
                    className="w-full bg-surface/65 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60"
                  />
                )}

                {/* Optional Reference Image (e.g. Shirt Design / Size Chart) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center gap-3 min-w-0">
                    {draftImage ? (
                      <img src={draftImage} alt="" className="w-12 h-12 rounded-lg object-cover border border-white/20 shrink-0" />
                    ) : (
                      <span className="w-12 h-12 rounded-lg bg-white/5 border border-dashed border-white/20 flex items-center justify-center text-slate-400 shrink-0"><ImagePlus className="w-5 h-5" /></span>
                    )}
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-white block">{t.registrationPage.customFields.fieldImageLabel}</span>
                      <span className="text-[11px] text-slate-400 block truncate">{t.registrationPage.customFields.fieldImageUpload}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <label className="px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-xs font-semibold cursor-pointer hover:bg-cyan-500/25">
                      {t.registrationPage.customFields.fieldImageUpload}
                      <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && loadDraftImage(e.target.files[0])} />
                    </label>
                    {draftImage && (
                      <button type="button" onClick={() => setDraftImage('')} className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-300 text-xs font-semibold">
                        {t.registrationPage.customFields.fieldImageRemove}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={submitDraft}
                    disabled={!draftLabel.trim()}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 text-on-accent text-sm font-bold flex items-center justify-center gap-1.5 disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                    {editingId ? t.registrationPage.customFields.update : t.registrationPage.customFields.add}
                  </button>
                  {editingId && (
                    <button type="button" onClick={resetDraft} className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-slate-300">
                      {t.registrationPage.customFields.cancelEdit}
                    </button>
                  )}
                </div>
              </div>

              {/* Existing Custom Fields List */}
              <div className="space-y-2">
                {customFields.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-5 border border-dashed border-white/10 rounded-2xl">{t.registrationPage.customFields.empty}</p>
                ) : customFields.map((field, idx) => (
                  <div key={field.id} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                    <div className="flex items-center gap-3 min-w-0">
                      {field.image && <img src={field.image} alt="" className="w-10 h-10 rounded-lg object-cover border border-white/15 shrink-0" />}
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">
                          {field.label} {field.required && <span className="text-rose-400">*</span>}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          {t.registrationPage.customFields.types[field.type]}
                          {field.options.length > 0 ? ` · ${field.options.join(', ')}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => moveField(idx, -1)} disabled={idx === 0} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 disabled:opacity-30" aria-label="Move up"><ArrowUp className="w-4 h-4" /></button>
                      <button type="button" onClick={() => moveField(idx, 1)} disabled={idx === customFields.length - 1} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 disabled:opacity-30" aria-label="Move down"><ArrowDown className="w-4 h-4" /></button>
                      <button type="button" onClick={() => startEdit(field)} className="p-1.5 rounded-lg hover:bg-indigo-500/20 text-indigo-300" aria-label={t.registrationPage.customFields.edit}><Pencil className="w-4 h-4" /></button>
                      <button type="button" onClick={() => setCustomFields((prev) => prev.filter((f) => f.id !== field.id))} className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-300" aria-label={t.registrationPage.customFields.remove}><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Save Button */}
          <button type="button" onClick={save} disabled={saving} className="w-full py-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 text-on-accent font-extrabold flex items-center justify-center gap-2 shadow-xl disabled:opacity-50">
            <Save className="w-5 h-5" />{saving ? t.common.saving : t.registrationPage.save}
          </button>
        </div>

        {/* Right: Sticky Live Form Preview */}
        <div className="xl:col-span-5 xl:sticky xl:top-24">
          <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-white/10 shadow-xl space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-slate-300">
              <span className="flex items-center gap-2 font-bold"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />LIVE FORM PREVIEW</span>
              <span className="text-cyan-300 font-semibold">{t.registrationPage.layouts[layout]}</span>
            </div>

            {(() => {
              const previewFields = (
                <div className="space-y-2">
                  {orderedBaseKeys.filter((k) => baseFields[k].enabled).map((k) => {
                    const cfg = baseFields[k];
                    const lbl = cfg.label?.trim() || t.registrationPage.customFields.baseFieldNames[k];
                    if (k === 'profile_picture') {
                      return <div key={k} className="w-14 h-14 mx-auto rounded-2xl border border-dashed border-indigo-400/50 bg-indigo-500/10 flex items-center justify-center text-[10px] text-indigo-200 text-center p-1">{lbl}</div>;
                    }
                    return (
                      <div key={k} className="px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-xs text-slate-200 flex items-center justify-between">
                        <span className="truncate font-medium">{lbl}{cfg.required && <span className="text-rose-400"> *</span>}</span>
                        <span className="text-[10px] text-slate-500 shrink-0 ml-2">{k === 'organization_type' ? '▾' : 'abc'}</span>
                      </div>
                    );
                  })}
                  {customFields.map((cf) => (
                    <div key={cf.id} className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-400/30 space-y-2">
                      <div className="text-xs font-bold text-cyan-100 flex items-center justify-between">
                        <span className="truncate">{cf.label}{cf.required && <span className="text-rose-300"> *</span>}</span>
                        <span className="text-[10px] text-cyan-300/80 shrink-0 ml-2">{cf.type}</span>
                      </div>
                      {cf.image && (
                        <img src={cf.image} alt={cf.label} className="w-full max-h-28 object-contain rounded-lg bg-black/25 border border-white/10" />
                      )}
                      {cf.options.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {cf.options.map((o) => (
                            <span key={o} className="px-2 py-0.5 rounded-lg bg-white/10 border border-white/15 text-[10px] font-semibold text-white">{o}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="h-9 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-white shadow-lg">
                    ยืนยันการลงทะเบียน &amp; รับตั๋ว QR Code
                  </div>
                </div>
              );

              if (layout === 'split') {
                return (
                  <div className="grid grid-cols-12 gap-3 items-start rounded-2xl border border-white/15 bg-black/25 p-3">
                    <div className="col-span-5 rounded-xl border border-white/15 bg-indigo-500/15 p-2.5 space-y-2">
                      <div className="h-20 rounded-lg bg-white/10 overflow-hidden flex items-center justify-center text-[10px] text-slate-300">
                        {hero ? <img src={hero} alt="" className="w-full h-full object-cover" /> : 'Hero Banner'}
                      </div>
                      <div className="text-[10px] text-slate-300 line-clamp-3">{intro || 'คำแนะนำเกี่ยวกับงาน...'}</div>
                    </div>
                    <div className="col-span-7 rounded-xl border border-white/15 bg-white/5 p-3">{previewFields}</div>
                  </div>
                );
              }
              if (layout === 'cover') {
                return (
                  <div className="rounded-2xl border border-white/15 bg-black/25 p-3">
                    <div className="h-20 rounded-xl bg-gradient-to-r from-indigo-600/40 to-cyan-500/40 border border-white/15 overflow-hidden flex items-center justify-center text-[10px] text-white/80">
                      {hero ? <img src={hero} alt="" className="w-full h-full object-cover" /> : 'Hero Cover Banner'}
                    </div>
                    <div className="-mt-5 mx-3 rounded-xl border border-white/20 bg-surface-2 p-3 shadow-xl">{previewFields}</div>
                  </div>
                );
              }
              if (layout === 'wizard') {
                return (
                  <div className="rounded-2xl border border-white/15 bg-black/25 p-3 space-y-2.5">
                    <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold text-center">
                      <div className="py-1.5 rounded-lg bg-indigo-500/40 text-white">1. ข้อมูลผู้สมัคร</div>
                      <div className="py-1.5 rounded-lg bg-white/10 text-slate-400">2. เพิ่มเติม ({customFields.length})</div>
                    </div>
                    {previewFields}
                  </div>
                );
              }
              return <div className="rounded-2xl border border-white/15 bg-black/25 p-4"><div className="max-w-sm mx-auto">{previewFields}</div></div>;
            })()}
          </div>
        </div>
      </div>

      {cropTarget && <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex flex-col"><div className="p-5 text-center"><h3 className="text-xl font-extrabold text-white">{cropTarget === 'hero' ? t.registrationPage.crop.titleHero : t.registrationPage.crop.titleBrochure}</h3><p className="text-sm text-slate-400">{t.registrationPage.crop.hint}</p></div><div className="relative flex-1 min-h-[320px]"><Cropper image={imageToCrop} crop={crop} zoom={zoom} aspect={cropTarget === 'hero' ? 16 / 7 : 210 / 297} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, pixels) => setCropPixels(pixels)} objectFit="contain" showGrid /></div><div className="p-5 sm:p-6 bg-surface-2 border-t border-white/10"><div className="max-w-xl mx-auto space-y-4"><label className="text-sm text-slate-300 flex items-center gap-4"><span>{t.registrationPage.crop.zoom}</span><input type="range" min="1" max="3" step=".05" value={zoom} onChange={e => setZoom(Number(e.target.value))} className="flex-1 accent-cyan-400" /><strong>{zoom.toFixed(1)}×</strong></label><div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><button type="button" onClick={() => setCropTarget(null)} className="py-3 rounded-xl bg-white/5 text-slate-300 border border-white/10">{t.common.cancel}</button><button type="button" onClick={useOriginalImage} className="py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/20 font-semibold">{t.registrationPage.crop.useFull}</button><button type="button" onClick={confirmCrop} className="py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-on-accent font-bold">{t.registrationPage.crop.apply}</button></div></div></div></div>}
    </div>
  );
}
