import type { AppSalesContent } from '@/content/app-sales-page';

type CardIcon = AppSalesContent['states']['cards'][number]['icon'];

const strokeProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.25,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

/** The five state-card icons, as in the mock-up. */
export function CardGlyph({ icon }: { icon: CardIcon }) {
  switch (icon) {
    case 'bars':
      return (
        <svg {...strokeProps}>
          <path d="M4 20h16M7 20V10m5 10V6m5 14v-7" />
        </svg>
      );
    case 'down':
      return (
        <svg {...strokeProps}>
          <path d="M12 3v12m-5-5 5 5 5-5M5 21h14" />
        </svg>
      );
    case 'rings':
      return (
        <svg {...strokeProps}>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'growth':
      return (
        <svg {...strokeProps}>
          <path d="M14 9.5V7a4 4 0 0 1 4-4h1.5v2a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3" />
          <path d="M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4M5 21h14" />
        </svg>
      );
    default:
      return (
        <svg {...strokeProps}>
          <path d="M2 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0" />
        </svg>
      );
  }
}

export function TickIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

export function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

/** Placeholder badges - the official App Store / Google Play artwork replaces these once the listings are live. */
export function AppleGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.8-2-1.6-.2-3.1.9-3.9.9s-2-.9-3.4-.9C5.8 6.8 4 7.9 3 9.6c-2 3.5-.5 8.6 1.4 11.4.9 1.4 2 2.9 3.5 2.8 1.4-.1 1.9-.9 3.6-.9s2.1.9 3.6.9c1.5 0 2.4-1.4 3.3-2.7 1-1.6 1.5-3.1 1.5-3.2-.1 0-2.9-1.1-3-4.3zM13.9 4.9c.8-.9 1.3-2.2 1.1-3.5-1.1.1-2.4.7-3.2 1.6-.7.8-1.3 2.1-1.2 3.4 1.3.1 2.5-.6 3.3-1.5z" />
    </svg>
  );
}

export function PlayGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M3.6 1.8 13.5 12l-9.9 10.2c-.4-.2-.6-.6-.6-1.1V2.9c0-.5.2-.9.6-1.1zm11 11.3 2.6 2.6-11.9 6.8 9.3-9.4zm3.7-4.3 3 1.7c.9.5.9 1.9 0 2.4l-3 1.7-2.8-2.9 2.8-2.9zM5.3 1.5l11.9 6.8-2.6 2.6-9.3-9.4z" />
    </svg>
  );
}
