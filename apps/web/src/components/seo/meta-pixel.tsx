'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { getAnalyticsController } from '@/lib/analytics-controller';
import { getMetaPixel } from '@/lib/meta-pixel';
import { META_PIXEL_ID } from '@/lib/meta-pixel-config';
import { isAnalyticsExcludedPath } from '@/lib/analytics-exclusions';

/**
 * Starts the Meta pixel only while the visitor's saved choice is "accept" and the browser is
 * not sending Global Privacy Control - the same consent that governs Google Analytics - and
 * stops it the moment that is withdrawn. Renders nothing. With no pixel ID configured it does
 * nothing at all. Mounted once, from the root layout.
 */
export function MetaPixel() {
  const controller = getAnalyticsController();
  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getState,
    controller.getServerState,
  );
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);
  const allowed =
    Boolean(META_PIXEL_ID) && state.ready && state.consent === 'granted' && !state.gpc;

  useEffect(() => {
    const pixel = getMetaPixel();
    if (allowed) {
      pixel.start();
    } else {
      pixel.stop();
      lastPath.current = null;
    }
  }, [allowed]);

  // The first page view is sent by `start()`; later client-side navigations send their own.
  useEffect(() => {
    if (!allowed) return;
    if (
      lastPath.current !== null &&
      lastPath.current !== pathname &&
      !isAnalyticsExcludedPath(pathname)
    ) {
      getMetaPixel().pageView();
    }
    lastPath.current = pathname;
  }, [allowed, pathname]);

  return null;
}
