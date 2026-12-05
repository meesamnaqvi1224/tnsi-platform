import { META_PIXEL_ID } from '@/lib/meta-pixel-config';

/**
 * Loads and drives the Meta pixel, only ever after the visitor has accepted analytics.
 *
 * `start()` is called by the `MetaPixel` component once the shared consent controller
 * reports an accepted choice with no Global Privacy Control signal; until then there is no
 * `fbq`, no script and no request. `stop()` is called when the choice is withdrawn: it
 * revokes consent in the pixel and further events are dropped (the cookies are expired by
 * the consent controller). Every browser dependency is injected so tests run in Node.
 */
export interface FbqWindow {
  fbq?: ((...args: unknown[]) => void) & {
    callMethod?: unknown;
    queue?: unknown[];
    loaded?: boolean;
  };
  _fbq?: unknown;
  [key: string]: unknown;
}

export interface MetaPixel {
  start(): void;
  stop(): void;
  pageView(): void;
  track(event: string, params?: Record<string, unknown>): void;
}

export interface MetaPixelDeps {
  pixelId: string | undefined;
  win: FbqWindow;
  loadScript(src: string): void;
}

export function createMetaPixel(deps: MetaPixelDeps): MetaPixel {
  let running = false;
  let initialised = false;

  function install(): void {
    const win = deps.win;
    if (win.fbq) return;
    const queue: unknown[] = [];
    const fbq = function fbq(...args: unknown[]) {
      queue.push(args);
    } as NonNullable<FbqWindow['fbq']>;
    fbq.queue = queue;
    fbq.loaded = true;
    win.fbq = fbq;
    win._fbq = fbq;
  }

  return {
    start() {
      if (!deps.pixelId || running) return;
      install();
      if (!initialised) {
        deps.win.fbq?.('consent', 'grant');
        deps.win.fbq?.('init', deps.pixelId);
        deps.loadScript('https://connect.facebook.net/en_US/fbevents.js');
        initialised = true;
      } else {
        deps.win.fbq?.('consent', 'grant');
      }
      running = true;
      deps.win.fbq?.('track', 'PageView');
    },
    stop() {
      if (running) deps.win.fbq?.('consent', 'revoke');
      running = false;
    },
    pageView() {
      if (running) deps.win.fbq?.('track', 'PageView');
    },
    track(event, params = {}) {
      if (!running || typeof deps.win.fbq !== 'function') return;
      deps.win.fbq('track', event, params);
    },
  };
}

let browserPixel: MetaPixel | undefined;

/** The shared browser pixel. On the server an inert instance is returned. */
export function getMetaPixel(): MetaPixel {
  if (typeof window === 'undefined') {
    return createMetaPixel({ pixelId: undefined, win: {}, loadScript: () => undefined });
  }
  browserPixel ??= createMetaPixel({
    pixelId: META_PIXEL_ID,
    win: window as unknown as FbqWindow,
    loadScript(src) {
      if (document.querySelector('script[data-tnsi-meta]')) return;
      const script = document.createElement('script');
      script.async = true;
      script.src = src;
      script.dataset.tnsiMeta = 'true';
      document.head.appendChild(script);
    },
  });
  return browserPixel;
}
