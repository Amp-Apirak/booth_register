'use client';

import type { CSSProperties } from 'react';
import styles from './EventBackdrop.module.css';
import { useSettings } from '@/contexts/SettingsContext';
import { getThemePalette } from '@/lib/eventTheme';

/** Decorative layers only; transform/opacity animations need no JS render loop. */
export default function EventBackdrop({ paused, viewport = false, subtle = false }: { paused: boolean; viewport?: boolean; subtle?: boolean }) {
  const { settings } = useSettings();
  const palette = getThemePalette(settings);
  const pattern = settings.home_bg_pattern || 'aurora';
  const bgImage = settings.home_bg_image;

  return (
    <div aria-hidden="true" className={`${styles.backdrop} ${viewport ? styles.viewport : styles.hero} ${subtle ? styles.subtle : ''} ${paused ? styles.paused : ''}`}>
      {pattern === 'photo' && bgImage ? (
        <div
          className="absolute inset-0 bg-cover bg-center transition-opacity duration-500"
          style={{ backgroundImage: `url(${bgImage})`, opacity: subtle ? 0.3 : 0.5 }}
        />
      ) : null}
      <div className="absolute inset-0" style={{ background: palette.softGradient }} />
      {pattern === 'grid' && (
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `linear-gradient(${palette.c1}44 1px, transparent 1px), linear-gradient(90deg, ${palette.c2}44 1px, transparent 1px)`,
            backgroundSize: '48px 48px',
          }}
        />
      )}
      {pattern === 'waves' && (
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage: `repeating-radial-gradient(circle at 80% 20%, transparent 0, transparent 42px, ${palette.c2}28 43px, transparent 46px)`,
          }}
        />
      )}
      {pattern === 'dots' && (
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: `radial-gradient(${palette.c3}66 1.5px, transparent 1.5px)`,
            backgroundSize: '28px 28px',
          }}
        />
      )}
      {pattern === 'mesh' && (
        <div
          className="absolute inset-0 opacity-35"
          style={{
            backgroundImage: `linear-gradient(125deg, ${palette.c1}44 0%, transparent 45%, ${palette.c2}44 75%, ${palette.c3}33 100%)`,
          }}
        />
      )}
      {pattern === 'spotlight' && (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 70% 50% at 50% 0%, ${palette.c1}55, ${palette.c2}22 48%, transparent 78%)`,
          }}
        />
      )}
      {pattern === 'stripes' && (
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `repeating-linear-gradient(135deg, ${palette.c1}44 0, ${palette.c1}44 12px, transparent 12px, transparent 36px)`,
          }}
        />
      )}
      {pattern === 'hexagon' && (
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `linear-gradient(30deg, ${palette.c2}33 1px, transparent 1px), linear-gradient(150deg, ${palette.c1}33 1px, transparent 1px)`,
            backgroundSize: '36px 36px',
          }}
        />
      )}
      {pattern === 'bokeh' && (
        <div
          className="absolute inset-0 opacity-45"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 25%, ${palette.c1}44 0 8%, transparent 22%), radial-gradient(circle at 75% 30%, ${palette.c2}44 0 10%, transparent 26%), radial-gradient(circle at 45% 75%, ${palette.c3}44 0 9%, transparent 24%)`,
          }}
        />
      )}
      <div className={`${styles.aurora} ${styles.indigo}`} style={{ background: `radial-gradient(circle, ${palette.c1}55, transparent 68%)` }} />
      <div className={`${styles.aurora} ${styles.cyan}`} style={{ background: `radial-gradient(circle, ${palette.c3}4d, transparent 68%)` }} />
      <div className={`${styles.aurora} ${styles.violet}`} style={{ background: `radial-gradient(circle, ${palette.c2}50, transparent 68%)` }} />
      <div className={`${styles.ribbon} ${styles.ribbonOne}`} />
      <div className={`${styles.ribbon} ${styles.ribbonTwo}`} />
      {!subtle && (
        <>
          <div className={styles.dust}>
            {Array.from({ length: 28 }, (_, i) => (
              <i key={i} style={{
                '--x': `${(i * 37 + 9) % 100}%`,
                '--y': `${(i * 29 + 13) % 100}%`,
                '--delay': `${-i * 1.7}s`,
                '--duration': `${12 + i % 5 * 3}s`,
                '--size': `${i % 4 === 0 ? 3 : 2}px`,
              } as CSSProperties} />
            ))}
          </div>
          <div className={styles.trails}><i /><i /><i /></div>
        </>
      )}
      <div className={styles.shade} />
    </div>
  );
}
