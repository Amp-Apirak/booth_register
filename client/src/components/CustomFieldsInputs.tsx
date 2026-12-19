'use client';

import { Camera } from 'lucide-react';
import type { CustomFieldDef } from '@/lib/api';
import { useT } from '@/contexts/PreferencesContext';

interface CustomFieldsInputsProps {
  fields: CustomFieldDef[];
  values: Record<string, string | string[]>;
  onChange: (key: string, value: string | string[]) => void;
  enforceRequired?: boolean;
  idPrefix?: string;
}

/** Shared renderer for registration custom fields (used in both public registration and staff edit/add modals). */
export default function CustomFieldsInputs({
  fields,
  values,
  onChange,
  enforceRequired = false,
  idPrefix = 'cf',
}: CustomFieldsInputsProps) {
  const t = useT();
  if (fields.length === 0) return null;

  const handleImageFile = (fieldKey: string, file: File) => {
    if (file.size > 3 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => onChange(fieldKey, String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      {fields.map((field) => {
        const val = values[field.key];
        const reqMark = field.required ? <span className="text-rose-400"> *</span> : null;
        const refImage = field.image ? (
          <div className="mb-2.5 rounded-xl overflow-hidden border border-white/15 bg-black/25 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={field.image} alt={field.label} className="w-full max-h-48 object-contain rounded-lg mx-auto" />
          </div>
        ) : null;

        if (field.type === 'textarea') {
          return (
            <div key={field.key}>
              <label htmlFor={`${idPrefix}-${field.key}`} className="block font-semibold text-slate-300 mb-1">
                {field.label}{reqMark}
              </label>
              {refImage}
              <textarea
                id={`${idPrefix}-${field.key}`}
                rows={3}
                required={enforceRequired && field.required}
                value={typeof val === 'string' ? val : ''}
                onChange={(e) => onChange(field.key, e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white/[0.04] border border-white/10 rounded-xl text-white focus:ring-2 focus:ring-indigo-500 placeholder-slate-500"
                placeholder={field.label}
              />
            </div>
          );
        }

        if (field.type === 'select') {
          return (
            <div key={field.key}>
              <label htmlFor={`${idPrefix}-${field.key}`} className="block font-semibold text-slate-300 mb-1">
                {field.label}{reqMark}
              </label>
              {refImage}
              <select
                id={`${idPrefix}-${field.key}`}
                required={enforceRequired && field.required}
                value={typeof val === 'string' ? val : ''}
                onChange={(e) => onChange(field.key, e.target.value)}
                className="w-full px-3.5 py-2.5 bg-surface/80 border border-white/10 rounded-xl text-white focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">{t.register.form.selectOption}</option>
                {field.options.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          );
        }

        if (field.type === 'radio') {
          return (
            <div key={field.key}>
              <span className="block font-semibold text-slate-300 mb-1.5">{field.label}{reqMark}</span>
              {refImage}
              <div className="flex flex-wrap gap-2">
                {field.options.map((opt) => (
                  <label
                    key={opt}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-sm cursor-pointer transition-all ${
                      val === opt
                        ? 'bg-indigo-500/20 border-cyan-400 text-white font-semibold'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${idPrefix}-${field.key}`}
                      checked={val === opt}
                      onChange={() => onChange(field.key, opt)}
                      className="accent-cyan-400"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          );
        }

        if (field.type === 'checkbox') {
          const selected = Array.isArray(val) ? val : [];
          return (
            <div key={field.key}>
              <span className="block font-semibold text-slate-300 mb-1.5">{field.label}{reqMark}</span>
              {refImage}
              <div className="flex flex-wrap gap-2">
                {field.options.map((opt) => {
                  const checked = selected.includes(opt);
                  return (
                    <label
                      key={opt}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-sm cursor-pointer transition-all ${
                        checked
                          ? 'bg-indigo-500/20 border-cyan-400 text-white font-semibold'
                          : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.07]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked ? [...selected, opt] : selected.filter((x) => x !== opt);
                          onChange(field.key, next);
                        }}
                        className="w-4 h-4 accent-cyan-400"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        }

        if (field.type === 'image') {
          const img = typeof val === 'string' ? val : '';
          return (
            <div key={field.key} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="block font-semibold text-slate-300">{field.label}{reqMark}</span>
                {img && (
                  <button
                    type="button"
                    onClick={() => onChange(field.key, '')}
                    className="text-xs text-rose-300 hover:underline"
                  >
                    {t.register.form.removeImage}
                  </button>
                )}
              </div>
              <label className="block rounded-xl border border-dashed border-white/20 bg-white/[0.03] p-3 text-center cursor-pointer hover:border-cyan-400/50 transition-all">
                {img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img} alt={field.label} className="max-h-40 mx-auto rounded-lg object-contain" />
                ) : (
                  <span className="text-xs text-slate-400 flex items-center justify-center gap-2">
                    <Camera className="w-4 h-4" />
                    {t.register.form.uploadImage}
                  </span>
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleImageFile(field.key, e.target.files[0])}
                />
              </label>
            </div>
          );
        }

        return (
          <div key={field.key}>
            <label htmlFor={`${idPrefix}-${field.key}`} className="block font-semibold text-slate-300 mb-1">
              {field.label}{reqMark}
            </label>
            {refImage}
            <input
              id={`${idPrefix}-${field.key}`}
              type="text"
              required={enforceRequired && field.required}
              value={typeof val === 'string' ? val : ''}
              onChange={(e) => onChange(field.key, e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white/[0.04] border border-white/10 rounded-xl text-white focus:ring-2 focus:ring-indigo-500 placeholder-slate-500"
              placeholder={field.label}
            />
          </div>
        );
      })}
    </div>
  );
}
