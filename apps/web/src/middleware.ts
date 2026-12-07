/**
 * Clerk middleware for Next.js App Router.
 * Protects routes and handles authentication state.
 */

import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

/**
 * Define public routes that don't require authentication.
 * Add routes here that should be accessible without authentication.
 */
const isPublicRoute = createRouteMatcher([
  '/',
  '/about(.*)',
  '/programs(.*)',
  '/articles(.*)',
  '/resources(.*)',
  '/research(.*)',
  // Not a live route — the /faculty page was removed (Caroline's request),
  // but must stay public so a visit 404s cleanly via Next's own routing
  // instead of Clerk's middleware redirecting it to sign-in first.
  '/faculty(.*)',
  '/method(.*)',
  '/contact',
  '/book-a-call',
  '/apply(.*)',
  '/prospectus(.*)',
  '/privacy(.*)',
  // Public so the account-deletion instructions are reachable without signing in (store requirement).
  '/delete-account',
  '/terms(.*)',
  '/cookies(.*)',
  '/accessibility(.*)',
  '/search(.*)',
  '/assessment(.*)',
  // The Return Path's free public page (+ its OG image under it) and its
  // email capture (Flowi). Exact paths, so no unrelated route that merely
  // starts with "the-return-path" becomes public.
  '/the-return-path',
  '/the-return-path/(.*)',
  '/api/the-return-path/subscribe',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/webhooks/clerk',
  '/api/webhooks/sanity',
  '/api/webhooks/sanity-somatic',
  '/api/webhooks/stripe',
  '/api/internal/crm-outbox', // secured by CRON_SECRET inside the route
  '/api/health',
  '/api/newsletter',
  // The TNSI app sales page: the page itself (/app redirects to it), its ad page and launch-list sign-up.
  // /app/welcome is deliberately NOT public - it needs an account.
  '/app',
  '/app/start',
  '/api/app/waitlist',
  '/api/contact',
  '/api/assessments(.*)',
  // Articles/Resources are public, unauthenticated content on the web (see
  // '/articles(.*)'/'/resources(.*)' above) - the mobile read API for the
  // same content must not be gated behind a Clerk session either. Scoped
  // to just this one /api/v1 subpath so every other /api/v1/* route (all
  // of which are genuinely auth-required) stays protected.
  '/api/v1/articles(.*)',
  // Same reasoning as the articles entry above, for the Capacity
  // Assessment's native mobile read API - '/api/assessments(.*)' already
  // covers the existing public submit endpoint; this is the equivalent
  // /api/v1 entry for GET /api/v1/assessments/[slug].
  '/api/v1/assessments(.*)',
  '/manifest.json',
  '/robots.txt',
  '/sitemap.xml',
  '/favicon.ico',
  '/studio(.*)', // Sanity Studio has its own auth
  // The Human Expansion Theory™ page (/method) loads its 3D figure and the
  // still render of it from here, so they must be publicly readable.
  '/models(.*)',
]);

/**
 * Define routes that should be ignored by Clerk middleware entirely.
 * These routes won't have any Clerk middleware processing.
 */
const isIgnoredRoute = createRouteMatcher([
  '/api/webhooks/clerk', // Webhook endpoint must be accessible without Clerk middleware
  '/api/webhooks/sanity', // Webhook endpoint must be accessible without Clerk middleware
  '/api/webhooks/sanity-somatic', // Somatic Series/Card sync webhook - same reasoning, its own Sanity signature is the real auth
  '/api/webhooks/stripe', // Webhook endpoint must be accessible without Clerk middleware
  '/api/internal/crm-outbox', // Called by the scheduler with a bearer secret, not by a signed-in user
]);

export default clerkMiddleware(async (auth, request) => {
  // Skip Clerk middleware for ignored routes
  if (isIgnoredRoute(request)) {
    return;
  }

  // Protect non-public routes
  if (!isPublicRoute(request)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
