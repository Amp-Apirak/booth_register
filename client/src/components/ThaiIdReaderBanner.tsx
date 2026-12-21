'use client';

import { useState } from 'react';
import Swal from 'sweetalert2';
import { CreditCard, Download, HelpCircle, Loader2, PlugZap, X } from 'lucide-react';
import { useSettings } from '@/contexts/SettingsContext';
import { useT } from '@/contexts/PreferencesContext';
import { readThaiIdCard, type ThaiIdCardData } from '@/lib/thaiIdReader';

interface ThaiIdReaderBannerProps {
  onRead: (data: ThaiIdCardData) => void;
  compact?: boolean;
}

const DEFAULT_READER_URL = 'http://localhost:40300/api/thaiid/read';
const DEFAULT_DOWNLOAD_URL = 'https://drive.google.com/file/d/1-xYbNN1GkoB0uh4f6rz-v_zH6p8lrFZh/view?usp=sharing';

export default function ThaiIdReaderBanner({ onRead, compact = false }: ThaiIdReaderBannerProps) {
  const { settings } = useSettings();
  const t = useT();
  const [reading, setReading] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'ok' | 'fail'>('idle');
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  if (settings.id_card_reader_enabled === '0') return null;

  const readerUrl = settings.id_card_reader_url?.trim() || DEFAULT_READER_URL;
  const downloadUrl = settings.id_card_download_url?.trim() || DEFAULT_DOWNLOAD_URL;
  const copy = t.register.idCard;

  const handleRead = async () => {
    if (reading) return;
    setReading(true);
    try {
      const data = await readThaiIdCard(readerUrl);
      onRead(data);
      Swal.fire({
        icon: 'success',
        title: copy.readSuccessTitle,
        text: copy.readSuccessText,
        timer: 2000,
        showConfirmButton: false,
      });
    } catch {
      const res = await Swal.fire({
        icon: 'warning',
        title: copy.readFailTitle,
        text: copy.readFailText,
        showCancelButton: true,
        confirmButtonText: copy.downloadBtn,
        cancelButtonText: t.common.close,
      });
      if (res.isConfirmed) setGuideOpen(true);
    } finally {
      setReading(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestStatus('idle');
    try {
      const parsed = new URL(readerUrl);
      const res = await fetch(parsed.origin, { signal: AbortSignal.timeout(3000) }).catch(() =>
        fetch(readerUrl, { signal: AbortSignal.timeout(3000) })
      );
      setTestStatus(res ? 'ok' : 'fail');
    } catch {
      setTestStatus('fail');
    } finally {
      setTesting(false);
    }
  };

  return (
    <>
      <div
        className={`rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/[0.08] via-indigo-500/[0.06] to-transparent ${
          compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-3.5'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-400 shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm sm:text-base font-extrabold text-white leading-snug">{copy.bannerTitle}</div>
            {!compact && <p className="text-xs sm:text-sm text-slate-300 mt-0.5 leading-relaxed">{copy.bannerDesc}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleRead}
            disabled={reading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-sm font-bold shadow-md shadow-cyan-500/20 transition-all disabled:opacity-60"
          >
            {reading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <CreditCard className="w-4 h-4 shrink-0" />}
            <span>{reading ? copy.reading : copy.readBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => { setTestStatus('idle'); setGuideOpen(true); }}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs sm:text-sm font-semibold text-slate-200 transition-all"
          >
            <HelpCircle className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>{copy.downloadBtn}</span>
          </button>
        </div>
      </div>

      {guideOpen && (
        <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6" onClick={() => setGuideOpen(false)}>
          <div
            className="glass-panel-glow w-full max-w-4xl rounded-[28px] border border-white/15 p-6 sm:p-10 space-y-7 max-h-[92dvh] overflow-y-auto shadow-[0_30px_90px_rgba(0,0,0,0.45)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-400 shrink-0 mt-0.5">
                  <CreditCard className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{copy.guideTitle}</h3>
                  <p className="text-sm sm:text-base text-slate-300 mt-1.5 leading-relaxed">{copy.guideIntro}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                aria-label={t.common.close}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Primary Download & Connection Card */}
            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-widest text-cyan-400">Windows Smart Card Bridge</div>
                  <div className="text-base sm:text-lg font-bold text-white">{copy.guideDownloadBtn}</div>
                </div>
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-sm sm:text-base font-bold shadow-lg shadow-cyan-500/25 transition-all shrink-0"
                >
                  <Download className="w-5 h-5" />
                  <span>{copy.guideDownloadBtn}</span>
                </a>
              </div>

              <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0 bg-black/20 border border-white/10 rounded-xl px-3.5 py-2.5 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 shrink-0">
                    Endpoint
                  </span>
                  <code className="text-sm text-slate-200 font-mono whitespace-nowrap overflow-x-auto">{readerUrl}</code>
                </div>
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testing}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-bold text-white transition-all shrink-0"
                >
                  {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlugZap className="w-4 h-4 text-cyan-300" />}
                  <span>{copy.testBtn}</span>
                </button>
              </div>
            </div>

            {testStatus !== 'idle' && (
              <div
                className={`rounded-2xl px-4 py-3 text-sm sm:text-base font-semibold border ${
                  testStatus === 'ok'
                    ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                    : 'bg-amber-500/15 border-amber-400/30 text-amber-200'
                }`}
              >
                {testStatus === 'ok' ? copy.testOk : copy.testFail}
              </div>
            )}

            {/* Step-by-step installation guide (4 steps with screenshots + step 5 ready banner) */}
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  { num: 1, title: copy.guideStep1Title.replace(/^\d+\.\s*/, ''), desc: copy.guideStep1Desc, img: '/images/thaiid-guide/step1-download.png' },
                  { num: 2, title: copy.guideStep2Title.replace(/^\d+\.\s*/, ''), desc: copy.guideStep2Desc, img: '/images/thaiid-guide/step2-extract-menu.jpg' },
                  { num: 3, title: copy.guideStep3Title.replace(/^\d+\.\s*/, ''), desc: copy.guideStep3Desc, img: '/images/thaiid-guide/step3-extract-confirm.png' },
                  { num: 4, title: copy.guideStep4Title.replace(/^\d+\.\s*/, ''), desc: copy.guideStep4Desc, img: '/images/thaiid-guide/step4-run-tray.jpg' },
                ].map((step) => (
                  <div key={step.num} className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 sm:p-5 flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-indigo-600 text-white font-black text-sm flex items-center justify-center shadow-md shrink-0">
                        {step.num}
                      </div>
                      <div className="text-base font-extrabold text-white leading-snug">{step.title}</div>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">{step.desc}</p>
                    <button
                      type="button"
                      onClick={() => setZoomImage(step.img)}
                      className="mt-auto group relative rounded-xl overflow-hidden border border-white/15 bg-black/30 aspect-[16/10] w-full cursor-zoom-in"
                    >
                      <img src={step.img} alt={step.title} className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform" />
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/70 text-[11px] font-semibold text-white/90">
                        คลิกเพื่อขยายภาพ
                      </span>
                    </button>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-gradient-to-r from-cyan-500/10 to-indigo-500/10 border border-cyan-400/25 p-5 sm:p-6 flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-600 text-white font-black text-sm flex items-center justify-center shadow-md shrink-0 mt-0.5">
                  5
                </div>
                <div className="space-y-1">
                  <div className="text-base sm:text-lg font-extrabold text-white leading-snug">
                    {copy.guideStep5Title.replace(/^\d+\.\s*/, '')}
                  </div>
                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed">{copy.guideStep5Desc}</p>
                </div>
              </div>
            </div>

            {/* Subtle Compatibility Note */}
            <div className="flex items-start gap-3 rounded-2xl bg-white/[0.03] border border-white/10 px-5 py-4 text-sm sm:text-base text-slate-300 leading-relaxed">
              <HelpCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
              <span>{copy.guideOtherSw}</span>
            </div>
          </div>
        </div>
      )}

      {zoomImage && (
        <div
          className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setZoomImage(null)}
        >
          <button
            type="button"
            onClick={() => setZoomImage(null)}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label={t.common.close}
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={zoomImage}
            alt="Installation step preview"
            className="max-w-full max-h-[90dvh] rounded-2xl border border-white/20 shadow-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
