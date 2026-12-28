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
