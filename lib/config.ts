/**
 * Centralised site configuration.
 * Override NEXT_PUBLIC_SITE_URL in .env.local for staging / local development.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.nfltossstats.com';
