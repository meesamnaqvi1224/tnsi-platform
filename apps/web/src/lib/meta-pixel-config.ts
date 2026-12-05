/**
 * The Meta (Facebook) pixel ID, read from public configuration.
 *
 * A pixel ID is a public identifier (visible in the page source of any site that uses it),
 * so it may live in a `NEXT_PUBLIC_*` variable. FAIL CLOSED: when the variable is missing or
 * is not a well-formed pixel ID (digits only), the pixel is simply off - no script is loaded
 * and nothing is sent. Set `NEXT_PUBLIC_META_PIXEL_ID` only in the environment where the
 * pixel should run (not on Preview deployments), and only after the cookie banner and the
 * Cookies/Privacy pages describe it.
 *
 * Next only inlines `NEXT_PUBLIC_*` variables written as a literal `process.env.NEXT_PUBLIC_...`
 * expression, so this must not be indirected.
 */
const META_PIXEL_ID_PATTERN = /^\d{8,20}$/;

export function parseMetaPixelId(raw: string | null | undefined): string | undefined {
  const value = raw?.trim();
  return value && META_PIXEL_ID_PATTERN.test(value) ? value : undefined;
}

export const META_PIXEL_ID = parseMetaPixelId(process.env.NEXT_PUBLIC_META_PIXEL_ID);
