'use client';

import { useEffect, useRef, type PointerEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, CalendarDays, Check, MapPin, Pause, Play, QrCode, ScanLine, Sparkles, Zap } from 'lucide-react';
import { type SystemSettings, formatEventDateRange, formatEventTimeRange, formatEventLocation } from '@/lib/api';
import { getThemePalette } from '@/lib/eventTheme';
import { useT } from '@/contexts/PreferencesContext';
import styles from './EventExperience.module.css';
import EventBackdrop from './EventBackdrop';

type ExperienceProps = {
  settings: SystemSettings;
  paused: boolean;
  onToggleMotion: () => void;
  onEnter?: () => void;
  onReplay?: () => void;
};

/** A decorative CSS 3D scene or custom visual card based on Settings. */
function EventSculpture({ name, settings, date, location }: { name: string; settings: SystemSettings; date: string; location: string }) {
  const t = useT();
  const cardStyle = settings.home_card_style || 'holo';
  const heroImg = settings.home_hero_image;
  const palette = getThemePalette(settings);

  if (cardStyle === 'cube3d') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.sceneGlow} style={{ background: `radial-gradient(circle, ${palette.c1}55, ${palette.c3}22 45%, transparent 72%)` }} />
        <div className={styles.floor} />
        <div className={styles.sculpture}>
          <div className={styles.cubeStage}>
            <div className={styles.cubeFace} style={{ transform: 'translateZ(110px)', background: `linear-gradient(135deg, ${palette.c1}cc, ${palette.c2}aa, #0f172aee)` }}>
              {heroImg && <img src={heroImg} alt="" className="absolute inset-0 w-full h-full object-cover opacity-25 rounded-[26px]" />}
              <span className="relative text-[10px] font-mono tracking-widest text-cyan-200">3D CUBE</span>
              <strong className="relative text-lg font-black mt-1 line-clamp-2">{name}</strong>
              <span className="relative text-[10px] mt-2 opacity-80">SCAN · CHECK-IN</span>
            </div>
            <div className={styles.cubeFace} style={{ transform: 'rotateY(180deg) translateZ(110px)', background: `linear-gradient(135deg, ${palette.c2}cc, #0f172aee)` }}>
              <div className="p-2.5 rounded-xl bg-white text-slate-900"><QrCode size={64} /></div>
              <span className="text-[10px] font-mono mt-2">DIGITAL PASS</span>
            </div>
            <div className={styles.cubeFace} style={{ transform: 'rotateY(90deg) translateZ(110px)', background: `linear-gradient(135deg, ${palette.c3}aa, #0f172aee)` }}>
              <Sparkles size={34} className="text-cyan-200" />
              <span className="text-xs font-bold mt-2">VIP ACCESS</span>
            </div>
            <div className={styles.cubeFace} style={{ transform: 'rotateY(-90deg) translateZ(110px)', background: `linear-gradient(135deg, ${palette.c1}aa, #0f172aee)` }}>
              <Zap size={34} className="text-amber-300" />
              <span className="text-xs font-bold mt-2">{date || 'EVENT DAY'}</span>
            </div>
            <div className={styles.cubeFace} style={{ transform: 'rotateX(90deg) translateZ(110px)', background: `${palette.c2}66` }} />
            <div className={styles.cubeFace} style={{ transform: 'rotateX(-90deg) translateZ(110px)', background: `${palette.c1}66` }} />
          </div>
        </div>
        <div className={styles.sceneLabel}><span /> 3D ROTATING CUBE · INTERACTIVE</div>
      </div>
    );
  }

  if (cardStyle === 'prism3d') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.sceneGlow} style={{ background: `radial-gradient(circle, ${palette.c2}55, transparent 70%)` }} />
        <div className={styles.sculpture}>
          <div className={styles.orbit} style={{ borderColor: `${palette.c3}99` }} />
          <div className={styles.orbitSecondary} style={{ borderColor: `${palette.c2}88` }} />
          <div
            className={styles.medallion3d}
            style={{
              background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.28), ${palette.c1}aa 45%, #0b1022ee 85%)`,
              border: '2px solid rgba(255,255,255,0.35)',
              boxShadow: `0 0 60px ${palette.c1}66, inset 0 0 30px rgba(255,255,255,0.2)`,
            }}
          >
            {heroImg && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={heroImg} alt="" className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none" />
            )}
            <Sparkles size={24} className="relative text-cyan-200 mb-1" />
            <span className="relative text-[10px] font-mono tracking-[0.2em] uppercase text-cyan-200">3D MEDALLION</span>
            <div className="relative text-lg font-black leading-tight mt-1 line-clamp-2">{name}</div>
            <div className="relative mt-2.5 p-2 rounded-xl bg-white text-slate-900 shadow">
              <QrCode size={42} strokeWidth={1.6} />
            </div>
            <div className={styles.ticketShine} />
          </div>
          <div className={styles.satellite} />
          <div className={styles.satelliteSmall} />
        </div>
        <div className={styles.sceneLabel}><span /> 3D HOLOGRAM ORB · FLOATING</div>
      </div>
    );
  }

  if (cardStyle === 'metallic3d') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.sceneGlow} style={{ background: `radial-gradient(circle, ${palette.c2}55, transparent 70%)` }} />
        <div className={styles.floor} />
        <div className={styles.sculpture}>
          <div className={styles.orbit} style={{ borderColor: 'rgba(251,191,36,0.45)' }} />
          <div
            className={styles.shield3d}
            style={{
              background: `linear-gradient(155deg, #fbbf24 0%, ${palette.c1} 35%, #0f172a 72%, ${palette.c2} 100%)`,
              boxShadow: '0 30px 70px rgba(0,0,0,0.6)',
            }}
          >
            {heroImg && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={heroImg} alt="" className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none" />
            )}
            <span className="relative text-[10px] font-mono font-bold tracking-[0.22em] text-amber-200">VIP SHIELD</span>
            <div className="relative text-xl font-black leading-tight mt-1.5 line-clamp-2">{name}</div>
            <div className="relative my-3 p-2.5 rounded-2xl bg-white text-slate-900 shadow-lg">
              <QrCode size={52} strokeWidth={1.6} />
            </div>
            <span className="relative text-[10px] font-mono text-amber-200/90">{date || 'OFFICIAL CREST'}</span>
            <div className={styles.ticketShine} />
          </div>
        </div>
        <div className={styles.sceneLabel}><span /> 3D DIAMOND SHIELD · EXECUTIVE</div>
      </div>
    );
  }

  if (cardStyle === 'radar3d') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.sceneGlow} style={{ background: `radial-gradient(circle, ${palette.c3}44, transparent 70%)` }} />
        <div className={styles.sculpture}>
          <div
            className={styles.radarDial3d}
            style={{
              background: `radial-gradient(circle, ${palette.c1}33 0%, rgba(15,23,42,0.92) 70%)`,
              border: `2px solid ${palette.c3}88`,
              boxShadow: `0 25px 60px rgba(0,0,0,0.6), inset 0 0 40px ${palette.c3}33`,
            }}
          >
            <div
              className="absolute inset-0 rounded-full animate-[spin_5s_linear_infinite]"
              style={{ background: `conic-gradient(from 0deg, ${palette.c3}66 0deg, transparent 75deg, transparent 360deg)` }}
            />
            <div className="absolute inset-8 rounded-full border border-dashed border-cyan-300/35" />
            <div className="absolute inset-16 rounded-full border border-cyan-300/25" />
          </div>
          <div className="relative z-10 flex flex-col items-center justify-center text-center text-white mt-24 pointer-events-none">
            <div className="p-3 rounded-2xl bg-slate-950/90 border border-cyan-400/50 shadow-[0_0_30px_rgba(34,211,238,0.4)] animate-bounce" style={{ animationDuration: '3.5s' }}>
              <QrCode size={48} className="text-cyan-300" />
            </div>
            <div className="mt-2 px-3 py-1 rounded-full bg-slate-950/85 border border-white/15 text-xs font-black max-w-[220px] truncate">{name}</div>
          </div>
        </div>
        <div className={styles.sceneLabel}><span /> 3D RADAR SCANNER · LIVE 0.1s</div>
      </div>
    );
  }

  if (cardStyle === 'poster') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.sceneGlow} style={{ background: `radial-gradient(circle, ${palette.c1}44, transparent 70%)` }} />
        <div className="relative z-10 w-full max-w-[440px] rounded-[2rem] overflow-hidden border border-white/20 shadow-[0_30px_90px_rgba(0,0,0,0.45)] backdrop-blur-xl bg-surface/60">
          {heroImg ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={heroImg} alt={name} className="w-full h-[320px] sm:h-[360px] object-cover" />
          ) : (
            <div className="w-full h-[320px] sm:h-[360px] flex flex-col items-center justify-center p-8 text-center text-white" style={{ background: palette.ctaGradient }}>
              <Sparkles size={40} className="mb-3 opacity-90" />
              <div className="text-xs font-mono uppercase tracking-[0.25em] opacity-85">EVENT KEY VISUAL</div>
              <div className="text-2xl sm:text-3xl font-black mt-2">{name}</div>
              {date && <div className="text-sm opacity-90 mt-2">{date}</div>}
            </div>
          )}
          <div className="px-5 py-3.5 flex items-center justify-between gap-3 bg-black/35 backdrop-blur-md text-white text-xs font-semibold">
            <span className="truncate">{name}</span>
            <span className="px-2.5 py-1 rounded-full bg-white/15 shrink-0">OFFICIAL PASS</span>
          </div>
        </div>
        <div className={styles.sceneLabel}><span /> CONNECTING PEOPLE. CREATING MOMENTS.</div>
      </div>
    );
  }

  if (cardStyle === 'glass') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.sceneGlow} style={{ background: `radial-gradient(circle, ${palette.c2}44, transparent 70%)` }} />
        <div className="relative z-10 w-full max-w-[400px] rounded-[2rem] border border-white/25 bg-white/10 backdrop-blur-2xl p-6 sm:p-7 shadow-[0_30px_90px_rgba(0,0,0,0.4)] overflow-hidden text-white">
          {heroImg && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={heroImg} alt="" className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none" />
          )}
          <div className="absolute inset-0 opacity-30 pointer-events-none" style={{ background: palette.ctaGradient }} />
          <div className="relative space-y-5">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-white/15 border border-white/20">DIGITAL PASS</span>
              <QrCode size={26} className="opacity-90" />
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight break-words">{name}</div>
              {date && <p className="text-sm text-white/85 mt-2">{date}</p>}
              {location && <p className="text-xs text-white/75 mt-1 truncate">{location}</p>}
            </div>
            <div className="pt-4 border-t border-white/20 flex items-center justify-between text-xs font-mono">
              <span>SCAN · CHECK-IN · SHOW</span>
              <span className="px-2.5 py-1 rounded-lg bg-white/20 font-bold">VIP / GENERAL</span>
            </div>
          </div>
        </div>
        <div className={styles.sceneLabel}><span /> CONNECTING PEOPLE. CREATING MOMENTS.</div>
      </div>
    );
  }

  if (cardStyle === 'neon') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.sceneGlow} style={{ background: `radial-gradient(circle, ${palette.c3}44, transparent 70%)` }} />
        <div
          className="relative z-10 w-full max-w-[400px] rounded-3xl p-[2px] shadow-[0_0_50px_rgba(34,211,238,0.28)]"
          style={{ background: palette.ctaGradient }}
        >
          <div className="relative rounded-[22px] bg-[#070b18]/95 p-6 min-h-[270px] flex flex-col justify-between overflow-hidden text-white">
            {heroImg && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={heroImg} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none" />
            )}
            <div className="relative z-10 flex items-center justify-between text-xs font-mono">
              <span className="px-2.5 py-1 rounded-md border border-cyan-400/40 bg-cyan-400/10 text-cyan-300 font-bold">NEON PASS</span>
              <QrCode size={22} className="text-cyan-300" />
            </div>
            <div className="relative z-10">
              <div className="text-2xl sm:text-3xl font-black tracking-tight break-words">{name}</div>
              {date && <p className="text-xs text-slate-300 mt-2">{date}</p>}
              {location && <p className="text-xs text-slate-400 mt-1 truncate">{location}</p>}
            </div>
            <div className="relative z-10 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-cyan-300">
              <span>CYBER ACCESS</span>
              <span>INSTANT CHECK-IN</span>
            </div>
          </div>
        </div>
        <div className={styles.sceneLabel}><span /> CONNECTING PEOPLE. CREATING MOMENTS.</div>
      </div>
    );
  }

  if (cardStyle === 'minimal') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className="relative z-10 w-full max-w-[390px] rounded-3xl bg-white text-slate-900 border border-slate-200/80 shadow-[0_28px_80px_rgba(0,0,0,0.28)] overflow-hidden">
          {heroImg ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={heroImg} alt="" className="w-full h-36 object-cover" />
          ) : (
            <div className="h-3 w-full" style={{ background: palette.ctaGradient }} />
          )}
          <div className="p-6 space-y-3">
            <span className="inline-block text-[10px] font-mono font-bold tracking-[0.2em] uppercase text-slate-400">OFFICIAL INVITATION</span>
            <div className="text-2xl font-black tracking-tight text-slate-900 break-words">{name}</div>
            {date && <p className="text-xs text-slate-600">{date}</p>}
            {location && <p className="text-xs text-slate-500 truncate">{location}</p>}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>DIGITAL PASS</span>
              <QrCode size={18} className="text-slate-700" />
            </div>
          </div>
        </div>
        <div className={styles.sceneLabel}><span /> CONNECTING PEOPLE. CREATING MOMENTS.</div>
      </div>
    );
  }

  if (cardStyle === 'badge') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.sceneGlow} style={{ background: `radial-gradient(circle, ${palette.c2}44, transparent 70%)` }} />
        <div className="relative z-10 w-full max-w-[320px] flex flex-col items-center">
          <div className="w-16 h-5 rounded-t-xl border-2 border-b-0 border-white/30 bg-white/10 flex items-center justify-center">
            <span className="w-8 h-1.5 rounded-full bg-white/60" />
          </div>
          <div className="w-full rounded-3xl border border-white/25 bg-slate-900/90 backdrop-blur-xl text-white shadow-[0_30px_90px_rgba(0,0,0,0.45)] overflow-hidden">
            <div className="px-5 py-4 text-center" style={{ background: palette.ctaGradient }}>
              <div className="text-[10px] font-mono tracking-[0.22em] uppercase opacity-90">VIP LANYARD PASS</div>
              <div className="text-lg font-black mt-0.5 truncate">{name}</div>
            </div>
            {heroImg && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={heroImg} alt="" className="w-full h-24 object-cover" />
            )}
            <div className="p-5 flex flex-col items-center gap-3 text-center">
              <div className="p-3 rounded-2xl bg-white text-slate-900 shadow-lg">
                <QrCode size={68} strokeWidth={1.6} />
              </div>
              <div className="text-xs text-slate-300">{date || 'ALL-ACCESS PASS'}</div>
            </div>
          </div>
        </div>
        <div className={styles.sceneLabel}><span /> CONNECTING PEOPLE. CREATING MOMENTS.</div>
      </div>
    );
  }

  if (cardStyle === 'split') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className="relative z-10 w-full max-w-[430px] rounded-3xl overflow-hidden border border-white/20 bg-slate-900/85 backdrop-blur-xl shadow-[0_30px_90px_rgba(0,0,0,0.45)] grid grid-cols-12 min-h-[260px]">
          <div className="col-span-5 relative overflow-hidden" style={{ background: palette.ctaGradient }}>
            {heroImg && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={heroImg} alt="" className="w-full h-full object-cover" />
            )}
          </div>
          <div className="col-span-7 p-5 flex flex-col justify-between text-white">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">OFFICIAL PASS</span>
              <div className="text-xl font-black mt-1 leading-tight break-words">{name}</div>
              {date && <p className="text-xs text-slate-300 mt-2">{date}</p>}
              {location && <p className="text-[11px] text-slate-400 mt-1 truncate">{location}</p>}
            </div>
            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-slate-300">
              <span>QR READY</span>
              <QrCode size={18} />
            </div>
          </div>
        </div>
        <div className={styles.sceneLabel}><span /> CONNECTING PEOPLE. CREATING MOMENTS.</div>
      </div>
    );
  }

  if (cardStyle === 'floating') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.sceneGlow} style={{ background: `radial-gradient(circle, ${palette.c1}44, transparent 70%)` }} />
        <div className="relative z-10 w-full max-w-[390px] rounded-3xl border border-white/25 bg-gradient-to-br from-white/15 to-white/5 backdrop-blur-xl p-6 text-white shadow-[0_35px_95px_rgba(0,0,0,0.45)] space-y-5">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1.5 rounded-xl text-xs font-bold text-white shadow" style={{ background: palette.ctaGradient }}>
              {date || 'UPCOMING EVENT'}
            </span>
            <Sparkles size={18} className="text-amber-300" />
          </div>
          {heroImg && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={heroImg} alt="" className="w-full h-28 object-cover rounded-2xl border border-white/15" />
          )}
          <div>
            <div className="text-2xl font-black tracking-tight break-words">{name}</div>
            {location && <p className="text-xs text-slate-300 mt-1.5 truncate">{location}</p>}
          </div>
        </div>
        <div className={styles.sceneLabel}><span /> CONNECTING PEOPLE. CREATING MOMENTS.</div>
      </div>
    );
  }

  if (cardStyle === 'ticketStub') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className="relative z-10 w-full max-w-[420px] rounded-3xl overflow-hidden bg-slate-900/90 border border-white/20 shadow-[0_30px_90px_rgba(0,0,0,0.45)] flex text-white">
          <div className="flex-1 p-6 flex flex-col justify-between relative overflow-hidden">
            {heroImg && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={heroImg} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none" />
            )}
            <div className="relative z-10">
              <span className="text-[10px] font-mono tracking-widest uppercase text-amber-300">ADMIT ONE · VIP</span>
              <div className="text-2xl font-black mt-1 break-words">{name}</div>
              {date && <p className="text-xs text-slate-300 mt-2">{date}</p>}
            </div>
            <div className="relative z-10 pt-4 text-[11px] font-mono text-slate-400">SCAN · CHECK-IN · SHOW</div>
          </div>
          <div className="w-28 border-l-2 border-dashed border-white/25 p-4 flex flex-col items-center justify-center gap-2 text-center" style={{ background: palette.ctaGradient }}>
            <div className="p-2 rounded-xl bg-white text-slate-900">
              <QrCode size={48} strokeWidth={1.6} />
            </div>
            <span className="text-[10px] font-mono font-bold tracking-wider">PASS #01</span>
          </div>
        </div>
        <div className={styles.sceneLabel}><span /> CONNECTING PEOPLE. CREATING MOMENTS.</div>
      </div>
    );
  }

  if (cardStyle === 'bib') {
    return (
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.sceneGlow} style={{ background: `radial-gradient(circle, ${palette.c1}44, transparent 70%)` }} />
        <div className="relative z-10 w-full max-w-[360px] rounded-3xl border-2 border-white/30 bg-white text-slate-900 shadow-[0_30px_90px_rgba(0,0,0,0.45)] overflow-hidden">
          <div className="px-5 py-3.5 text-white flex items-center justify-between" style={{ background: palette.ctaGradient }}>
            <span className="text-xs font-mono font-bold tracking-widest uppercase">OFFICIAL EVENT BIB</span>
            <Sparkles size={16} />
          </div>
          {heroImg && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={heroImg} alt="" className="w-full h-24 object-cover" />
          )}
          <div className="p-6 text-center space-y-2">
            <div className="text-xs font-bold uppercase tracking-widest text-slate-400">{name}</div>
            <div className="text-5xl font-black tracking-wider font-mono text-slate-900">A-0128</div>
            <div className="pt-3 border-t border-dashed border-slate-200 flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>{date || 'EVENT DAY'}</span>
              <span>QR READY</span>
            </div>
          </div>
        </div>
        <div className={styles.sceneLabel}><span /> CONNECTING PEOPLE. CREATING MOMENTS.</div>
      </div>
    );
  }

  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.sceneGlow} />
      <div className={styles.floor} />
      <div className={styles.sculpture}>
        <div className={styles.orbit} />
        <div className={styles.orbitSecondary} />
        <div className={styles.portal}><div className={styles.portalCore} /></div>
        <div className={styles.ticket}>
          {heroImg && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={heroImg} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none rounded-[inherit]" />
          )}
          <div className={styles.ticketTop}><Zap size={22} /><span>THE EXPERIENCE<br /><b>STARTS HERE.</b></span><ArrowUpRight size={19} /></div>
          <div className={styles.ticketName}>{name}</div>
          <div className={styles.ticketCaption}>YOUR NEXT CONNECTION</div>
          <div className={styles.ticketBottom}><div className={styles.qr}><QrCode size={57} strokeWidth={1.5} /></div><div><span>DIGITAL TICKET</span><strong>SCAN. CONNECT.</strong><small>{t.home.hero.sampleTicket}</small></div></div>
          <div className={styles.ticketShine} />
        </div>
        <div className={`${styles.floatingTag} ${styles.checkTag}`}><span><Check size={17} /></span><div>Seamless check-in<small>{t.home.hero.checkInNote}</small></div></div>
        <div className={`${styles.floatingTag} ${styles.sparkTag}`}><Sparkles size={19} /><span>A moment to remember</span></div>
        <div className={styles.satellite} />
        <div className={styles.satelliteSmall} />
      </div>
      <div className={styles.sceneLabel}><span /> CONNECTING PEOPLE. CREATING MOMENTS.</div>
    </div>
  );
}

export default function EventExperience({ settings, onEnter, onReplay, paused, onToggleMotion }: ExperienceProps) {
  const t = useT();
  const stage = useRef<HTMLElement>(null);
  const date = formatEventDateRange(settings.event_start, settings.event_end, t.common.locale);
  const time = formatEventTimeRange(settings.event_start, settings.event_end, t.common.locale);
  const location = formatEventLocation(settings);
  const name = settings.event_name || 'SMART EVENT REGISTRATION';
  const palette = getThemePalette(settings);
  const logoSize = Math.min(128, Math.max(32, Number(settings.event_logo_size) || 48));

  const moveScene = (event: PointerEvent<HTMLElement>) => {
    if (paused || event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--tilt-y', `${(event.clientX - bounds.left - bounds.width / 2) / bounds.width * 12}deg`);
    event.currentTarget.style.setProperty('--tilt-x', `${-(event.clientY - bounds.top - bounds.height / 2) / bounds.height * 8}deg`);
  };
  const resetScene = () => {
    stage.current?.style.setProperty('--tilt-x', '0deg');
    stage.current?.style.setProperty('--tilt-y', '0deg');
  };

  return (
    <section ref={stage} className={`${styles.experience} ${onEnter ? styles.entrance : styles.compact} ${paused ? styles.paused : ''}`} onPointerMove={moveScene} onPointerLeave={resetScene} aria-label={t.home.hero.ariaLabel}>
      <EventBackdrop paused={paused} />
      <div className={styles.ambient} aria-hidden="true" />
      <header className={styles.topbar}>
        <div className={styles.brand}>
          <div className={styles.brandIcon} style={settings.event_logo ? { width: logoSize, height: logoSize, background: 'transparent', border: 'none' } : { width: logoSize, height: logoSize }}>{settings.event_logo ? <Image src={settings.event_logo} alt={t.home.hero.logoAlt} width={logoSize} height={logoSize} unoptimized style={{ width: logoSize, height: logoSize, objectFit: 'contain' }} /> : <Zap size={Math.round(logoSize * 0.52)} />}</div>
          <span>EVENT EXPERIENCE<small>SCAN · CHECK-IN · SHOW</small></span>
        </div>
        <button type="button" className={styles.motionButton} aria-pressed={paused} aria-label={paused ? t.home.hero.motionResume : t.home.hero.motionPause} onClick={() => { resetScene(); onToggleMotion(); }}>
          {paused ? <Play size={14} /> : <Pause size={14} />}<span>{paused ? t.home.hero.effectsResume : t.home.hero.effectsPause}</span>
        </button>
      </header>

      <div className={styles.hero}>
        <div className={styles.copy}>
          <div className={styles.eyebrow}><span /> WELCOME TO YOUR NEXT EXPERIENCE</div>
          <h1 id={onEnter ? 'event-welcome-title' : 'event-home-title'} tabIndex={-1} className={styles.title}>{name}</h1>
          <p className={styles.tagline}>{t.home.hero.taglineLead}<span>{t.home.hero.taglineAccent}</span></p>
          <p className={styles.description}>{t.home.hero.descriptionLead}<br className={styles.desktopBreak} />{t.home.hero.descriptionTail}</p>
          {(date || location) && <div className={styles.details}>
            {date && <div><CalendarDays size={17} /><p>{date}{time && <small>{time}</small>}</p></div>}
            {location && <div><MapPin size={17} /><p>{location}</p></div>}
          </div>}
          <div className={styles.actions}>
            {onEnter ? <button type="button" className={styles.primary} style={{ background: palette.ctaGradient }} onClick={onEnter}>{t.home.hero.enter} <ArrowRight size={19} /></button> : <Link href="/register" className={styles.primary} style={{ background: palette.ctaGradient }}>{t.home.hero.register} <ArrowRight size={19} /></Link>}
            <Link href={onEnter ? '/register' : '/ticket'} className={styles.secondary}>{onEnter ? t.home.hero.registerNow : t.home.hero.findTicket}<ArrowUpRight size={16} /></Link>
          </div>
          <div className={styles.actionNote}>{onEnter ? t.home.hero.readyNote : <button type="button" onClick={onReplay}><Play size={12} /> {t.home.hero.replay}</button>}</div>
        </div>
        <EventSculpture name={name} settings={settings} date={date} location={location} />
      </div>

      <footer className={styles.journey}>
        <div className={styles.journeyIntro}><span>ONE EVENT.</span><strong>ENDLESS POSSIBILITIES.</strong></div>
        {[{ icon: QrCode, title: t.home.journey.register, text: 'Your digital ticket', number: '01' }, { icon: ScanLine, title: t.home.journey.checkIn, text: 'A seamless arrival', number: '02' }, { icon: Sparkles, title: t.home.journey.enjoy, text: 'Memorable experiences', number: '03' }].map(({ icon: Icon, title, text, number }) => <div key={number} className={styles.journeyItem}><span className={styles.step}>{number}</span><Icon size={21} /><div><strong>{title}</strong><small>{text}</small></div></div>)}
      </footer>
    </section>
  );
}

export function EventWelcome({ settings, onEnter, paused, onToggleMotion }: ExperienceProps & { onEnter: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    const previousOverflow = document.body.style.overflow;
    element?.showModal();
    element?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    document.body.style.overflow = 'hidden';
    return () => {
      element?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="event-welcome-title" onCancel={(event) => { event.preventDefault(); onEnter(); }}><EventExperience settings={settings} onEnter={onEnter} paused={paused} onToggleMotion={onToggleMotion} /></dialog>;
}
