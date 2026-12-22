import React, { useEffect, useRef, useState } from 'react';
import { UI_TIMING } from '@/constants';
import { CarLoader } from '@/components/CarLoader';
import { useTranslation } from '@/hooks/useTranslation';
import { isDarkTheme, usePreferencesStore } from '@/store';

export interface PageLoaderProps {
  /** Minimum display time in milliseconds before fading out. Default: 250. */
  minDuration?: number;
  /** Optional class overrides for the full-screen overlay container. */
  className?: string;
}

const FADE_DURATION_MS = UI_TIMING.PAGE_LOADER_DURATION_MS;

/**
 * Full-screen initial page loader displaying the CarLoader animation.
 * Waits for window load, font readiness, and minDuration before fading out and unmounting.
 */
export const PageLoader: React.FC<PageLoaderProps> = ({
  minDuration = UI_TIMING.PAGE_LOADER_DURATION_MS,
  className = '',
}) => {
  const { t } = useTranslation();
  const isDark = usePreferencesStore((s) => isDarkTheme(s.theme));
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [shouldRender, setShouldRender] = useState(true);
  const mountedAtRef = useRef<number>(Date.now());

  // Lock body scroll while mounted in the DOM and restore on unmount.
  useEffect(() => {
    if (!shouldRender) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [shouldRender]);

  // Wait for window load + web fonts + minimum visible duration before fading out.
  useEffect(() => {
    if (!Number.isFinite(minDuration)) {
      return;
    }

    let cancelled = false;
    let minDelayTimer: number | undefined;
    let unmountTimer: number | undefined;
    let removeLoadListener: (() => void) | undefined;

    const waitForWindowLoad =
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
          const onLoad = () => resolve();
          window.addEventListener('load', onLoad, { once: true });
          removeLoadListener = () => window.removeEventListener('load', onLoad);
        });

    const waitForFonts =
      'fonts' in document && document.fonts?.ready
        ? document.fonts.ready.then(
          () => undefined,
          () => undefined
        )
        : Promise.resolve();

    void Promise.all([waitForWindowLoad, waitForFonts]).then(() => {
      if (cancelled) return;
      const elapsed = Date.now() - mountedAtRef.current;
      const remaining = Math.max(0, minDuration - elapsed);

      minDelayTimer = window.setTimeout(() => {
        if (cancelled) return;
        setIsFadingOut(true);

        unmountTimer = window.setTimeout(() => {
          if (!cancelled) {
            setShouldRender(false);
          }
        }, FADE_DURATION_MS);
      }, remaining);
    });

    return () => {
      cancelled = true;
      removeLoadListener?.();
      if (minDelayTimer !== undefined) {
        window.clearTimeout(minDelayTimer);
      }
      if (unmountTimer !== undefined) {
        window.clearTimeout(unmountTimer);
      }
    };
  }, [minDuration]);

  if (!shouldRender) {
    return null;
  }

  return (
    <div
      style={{ transitionDuration: `${FADE_DURATION_MS}ms` }}
      className={[
        'fixed inset-0 z-[9999] flex items-center justify-center bg-canvas select-none',
        'transition-opacity ease-out',
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <CarLoader
        dark={isDark}
        accentColor="rgb(var(--trams-accent))"
        label={t('Loading TRAMS...')}
      />
    </div>
  );
};

export default PageLoader;
