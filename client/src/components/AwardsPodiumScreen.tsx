'use client';

import { Crown, Sparkles } from 'lucide-react';
import type { PodiumWinner, SystemSettings } from '@/lib/api';
import { useT } from '@/contexts/PreferencesContext';

interface AwardsPodiumScreenProps {
  winners: PodiumWinner[];
  eventName?: string;
  settings?: SystemSettings;
}

function TrophySvg({ rank }: { rank: 1 | 2 | 3 }) {
  const palette =
    rank === 1
      ? { top: '#fef9c3', mid: '#f59e0b', dark: '#78350f', rim: '#fde047', label: '#451a03' }
      : rank === 2
        ? { top: '#ffffff', mid: '#94a3b8', dark: '#334155', rim: '#e2e8f0', label: '#0f172a' }
        : { top: '#ffedd5', mid: '#ea580c', dark: '#7c2d12', rim: '#fdba74', label: '#431407' };

  const gradId = `pro-trophy-${rank}`;
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.top} />
          <stop offset="45%" stopColor={palette.mid} />
          <stop offset="100%" stopColor={palette.dark} />
        </linearGradient>
      </defs>
      <path d="M15 13 C5 13 5 29 17 31" fill="none" stroke={`url(#${gradId})`} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M49 13 C59 13 59 29 47 31" fill="none" stroke={`url(#${gradId})`} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M15 9 H49 L45.5 30 C44.5 38 39 42.5 32 42.5 C25 42.5 19.5 38 18.5 30 Z" fill={`url(#${gradId})`} stroke={palette.rim} strokeWidth="1.6" />
      <path d="M21 13 L23.5 32" stroke="rgba(255,255,255,0.65)" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="28.5" y="42.5" width="7" height="7.5" rx="1" fill={`url(#${gradId})`} />
      <path d="M19 50 H45 L48 58 H16 Z" fill={`url(#${gradId})`} stroke={palette.rim} strokeWidth="1.2" />
      <text x="32" y="29" textAnchor="middle" fontSize="14.5" fontWeight="900" fill={palette.label} fontFamily="system-ui, sans-serif">
        {rank}
      </text>
    </svg>
  );
}

function initialsOf(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0] || '')
      .join('')
      .toUpperCase() || '?'
  );
}

export default function AwardsPodiumScreen({ winners, eventName, settings }: AwardsPodiumScreenProps) {
  const t = useT();
  const customBg = settings?.home_bg_pattern === 'photo' && settings?.home_bg_image ? settings.home_bg_image : '';
  const byRank = (rank: 1 | 2 | 3) => winners.find((w) => w.award_rank === rank) || null;
  const rankLabel = (rank: 1 | 2 | 3) =>
    rank === 1 ? t.signage.podium.rank1 : rank === 2 ? t.signage.podium.rank2 : t.signage.podium.rank3;

  const slots: Array<{
    rank: 1 | 2 | 3;
    ringBg: string;
    pedestalHeight: string;
    capBg: string;
    pedestalBg: string;
    pedestalBorder: string;
    avatarSize: string;
    orderCls: string;
  }> = [
      {
        rank: 2,
        ringBg: 'linear-gradient(135deg,#ffffff,#94a3b8,#475569)',
        pedestalHeight: 'h-40 sm:h-48 lg:h-52',
        capBg: 'linear-gradient(90deg,#f8fafc,#cbd5e1,#94a3b8)',
        pedestalBg: 'linear-gradient(180deg, #cbd5e1 0%, #64748b 45%, #1e293b 100%)',
        pedestalBorder: 'rgba(248,250,252,0.8)',
        avatarSize: 'w-32 h-32 sm:w-40 sm:h-40',
        orderCls: 'order-2 md:order-1',
      },
      {
        rank: 1,
        ringBg: 'linear-gradient(135deg,#fef08a,#f59e0b,#b45309)',
        pedestalHeight: 'h-52 sm:h-64 lg:h-72',
        capBg: 'linear-gradient(90deg,#fef08a,#fbbf24,#d97706)',
        pedestalBg: 'linear-gradient(180deg, #fbbf24 0%, #d97706 42%, #451a03 100%)',
        pedestalBorder: 'rgba(254,240,138,0.95)',
        avatarSize: 'w-40 h-40 sm:w-48 sm:h-48 lg:w-52 lg:h-52',
        orderCls: 'order-1 md:order-2',
      },
      {
        rank: 3,
        ringBg: 'linear-gradient(135deg,#fed7aa,#ea580c,#7c2d12)',
        pedestalHeight: 'h-32 sm:h-40 lg:h-44',
        capBg: 'linear-gradient(90deg,#fed7aa,#fb923c,#c2410c)',
        pedestalBg: 'linear-gradient(180deg, #fb923c 0%, #9a3412 48%, #2a0d04 100%)',
        pedestalBorder: 'rgba(254,215,170,0.75)',
        avatarSize: 'w-28 h-28 sm:w-36 sm:h-36',
        orderCls: 'order-3',
      },
    ];

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between pt-6 sm:pt-8 px-4 sm:px-10 overflow-hidden select-none"
      style={{ backgroundColor: '#060913', color: '#ffffff' }}
    >
      {customBg && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={customBg} alt="" className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none" />
      )}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,9,19,0.88) 0%, rgba(6,9,19,0.45) 38%, rgba(6,9,19,0.78) 72%, rgba(6,9,19,0.96) 100%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(251,191,36,0.22), transparent 65%)' }}
      />
      <div className="absolute -top-24 left-[14%] w-72 h-[480px] bg-gradient-to-b from-amber-300/20 to-transparent blur-3xl -rotate-12 pointer-events-none" />
      <div className="absolute -top-24 right-[14%] w-72 h-[480px] bg-gradient-to-b from-cyan-300/15 to-transparent blur-3xl rotate-12 pointer-events-none" />

      {/* High-Contrast Header */}
      <div className="relative z-10 flex flex-col items-center text-center gap-2">
        <div
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold tracking-[0.18em] uppercase shadow-lg"
          style={{ backgroundColor: 'rgba(15,23,42,0.85)', border: '1px solid rgba(251,191,36,0.55)', color: '#fde047' }}
        >
          <Sparkles className="w-4 h-4" />
          <span>{t.signage.podium.badge}</span>
        </div>
        <h2
          className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight"
          style={{ color: '#ffffff', textShadow: '0 4px 24px rgba(0,0,0,0.85)' }}
        >
          {t.signage.podium.title}
        </h2>
        <p
          className="text-sm sm:text-lg font-semibold px-4 py-1 rounded-full"
          style={{ color: '#f1f5f9', backgroundColor: 'rgba(6,9,19,0.55)', textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}
        >
          {eventName ? `${eventName} · ` : ''}{t.signage.podium.subtitle}
        </p>
      </div>

      {/* 3D Architectural Podium Grid */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-7 items-end max-w-7xl w-full mx-auto mt-auto pt-3">
        {slots.map((slot) => {
          const winner = byRank(slot.rank);
          return (
            <div key={slot.rank} className={`flex flex-col items-center text-center ${slot.orderCls}`}>
              {slot.rank === 1 && (
                <div className="mb-1 drop-shadow-[0_6px_22px_rgba(251,191,36,0.85)] animate-bounce" style={{ color: '#fde047', animationDuration: '2.8s' }}>
                  <Crown className="w-10 h-10 sm:w-12 sm:h-12 fill-amber-300/35" />
                </div>
              )}

              <div className="relative mb-3">
                <div
                  className={`${slot.avatarSize} rounded-full p-1.5 shadow-2xl`}
                  style={{ background: slot.ringBg, boxShadow: slot.rank === 1 ? '0 0 70px rgba(251,191,36,0.6)' : '0 16px 40px rgba(0,0,0,0.65)' }}
                >
                  <div
                    className="w-full h-full rounded-full overflow-hidden flex items-center justify-center"
                    style={{ backgroundColor: '#0f172a' }}
                  >
                    {winner?.profile_picture ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={winner.profile_picture} alt={winner.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className={`font-black ${slot.rank === 1 ? 'text-5xl' : 'text-4xl'} ${winner ? '' : 'opacity-40'}`} style={{ color: '#ffffff' }}>
                        {winner ? initialsOf(winner.name) : '?'}
                      </span>
                    )}
                  </div>
                </div>
                <div
                  className={`absolute -right-2 -bottom-2 ${slot.rank === 1 ? 'w-16 h-16 sm:w-20 sm:h-20' : 'w-14 h-14 sm:w-16 sm:h-16'} rounded-full p-1.5 shadow-2xl`}
                  style={{ backgroundColor: '#060913', border: '2px solid rgba(255,255,255,0.35)' }}
                >
                  <TrophySvg rank={slot.rank} />
                </div>
              </div>

              <div
                className="px-4 py-2 mb-3 rounded-2xl backdrop-blur-md min-h-[68px] flex flex-col justify-center max-w-[340px] w-full shadow-xl"
                style={{ backgroundColor: 'rgba(6,9,19,0.78)', border: '1px solid rgba(255,255,255,0.16)' }}
              >
                <h3
                  className={`font-black tracking-tight break-words leading-tight ${slot.rank === 1 ? 'text-2xl sm:text-3xl lg:text-4xl' : 'text-xl sm:text-2xl'}`}
                  style={{ color: '#ffffff' }}
                >
                  {winner ? winner.name : t.signage.podium.waiting}
                </h3>
                <p className="text-sm sm:text-base truncate mt-0.5 font-medium" style={{ color: '#e2e8f0' }}>
                  {winner ? (winner.company || winner.position || '') : t.signage.podium.waitingHint}
                </p>
              </div>

              <div className="w-full flex flex-col items-center">
                <div
                  className="w-[92%] h-3.5 rounded-t-xl opacity-95 shadow-inner"
                  style={{ background: slot.capBg, transform: 'perspective(300px) rotateX(28deg)' }}
                />
                <div
                  className={`w-full rounded-t-2xl ${slot.pedestalHeight} px-4 py-4 flex flex-col items-center justify-center relative overflow-hidden`}
                  style={{
                    background: slot.pedestalBg,
                    border: `1px solid ${slot.pedestalBorder}`,
                    borderBottom: 'none',
                    boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.6), 0 -14px 40px rgba(0,0,0,0.5)',
                  }}
                >
                  <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent pointer-events-none" />
                  <div
                    className={`relative font-black leading-none drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)] ${slot.rank === 1 ? 'text-6xl sm:text-7xl' : 'text-5xl sm:text-6xl'}`}
                    style={{ color: '#ffffff' }}
                  >
                    #{slot.rank}
                  </div>
                  <div
                    className="relative mt-2.5 px-4 py-1 rounded-full text-xs sm:text-sm font-extrabold tracking-widest uppercase"
                    style={{ backgroundColor: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.28)', color: '#ffffff' }}
                  >
                    {rankLabel(slot.rank)}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
