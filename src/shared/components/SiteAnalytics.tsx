// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

import { useRouter } from 'next/router';
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/react';

/**
 * Vercel Web Analytics (v0.39.0), as the SPERT® Suite Privacy Policy 1.5 §2.8 describes: page addresses reach Vercel
 * "with any query string or project identifier removed", no cookies.
 *
 * GanttApp has one page, "/". Its tabs are state on that page, so no address carries a project identifier in its
 * path. What can carry one is the query string: `?invite=<token>` (an invitation link, src/shared/hooks/
 * useInvitationLanding.ts) and `?tab=<id>` (src/shared/utils/tabLink.ts). Vercel sends the query string by default,
 * so it is dropped here, with any fragment (the app does not route by hash).
 *
 * Any other path is an address with no page (pages/404.tsx), and whatever was typed there could be an identifier, so
 * every path segment not in STATIC_SEGMENTS becomes the fixed placeholder "[id]". An unknown address therefore fails
 * safe: it is counted, without its content.
 *
 * ⚠️ Why `@vercel/analytics/react` and not `/next`: Vercel sends two addresses, the page's address (`url`, which
 * `beforeSend` cleans) and a route (`route`, which `beforeSend` never sees). The `/next` component computes the route
 * from the address and the route's parameters, and in this Pages Router app the 404 page has none, so measured on
 * 2026-12-05 it queued `{ route: "/foo/abc123", path: "/foo/abc123" }` for "/foo/abc123?invite=…": the unknown
 * address, unredacted. Here the route and path are given explicitly, both through `redactPath`.
 */

/** Path segments that are pages of this app and are kept as they are. Everything else becomes PLACEHOLDER. */
export const STATIC_SEGMENTS: readonly string[] = ['404', '_error'];

/** What an identifier, or any unrecognised path segment, is replaced with. */
export const PLACEHOLDER = '[id]';

/** The path with every segment that is not a known page replaced by PLACEHOLDER. "/" stays "/". */
export function redactPath(pathname: string): string {
  const segments = pathname.split('/').filter((s) => s !== '');
  if (segments.length === 0) return '/';
  return '/' + segments.map((s) => (STATIC_SEGMENTS.includes(s) ? s : PLACEHOLDER)).join('/');
}

/** The address with no query string, no fragment, and no identifier in its path. */
export function redactUrl(href: string): string {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    // Not an absolute address: send nothing of it rather than guess what part is safe.
    return PLACEHOLDER;
  }
  return `${url.origin}${redactPath(url.pathname)}`;
}

/** Applied to every event Vercel's script sends, page views and custom events alike. Never drops an event. */
export function beforeSend(event: BeforeSendEvent): BeforeSendEvent {
  return { ...event, url: redactUrl(event.url) };
}

/**
 * The route and path Vercel is told about, or nulls until the router is ready. `pathname` is the page file ("/" or
 * "/404"); `asPath` is the address as typed. Both go through `redactPath`. Nulls (not undefined) keep the script from
 * counting a page on its own: it waits for the first non-null pair, so one page view per page.
 */
export function analyticsRoute(router: { isReady: boolean; pathname: string; asPath: string }): {
  route: string | null;
  path: string | null;
} {
  if (!router.isReady) return { route: null, path: null };
  const typed = new URL(router.asPath, 'http://localhost').pathname;
  return { route: redactPath(router.pathname), path: redactPath(typed) };
}

/** Mounted once, in pages/_app.tsx. The only place in the app that imports `@vercel/analytics`. */
export function SiteAnalytics() {
  const { route, path } = analyticsRoute(useRouter());
  return (
    <Analytics
      beforeSend={beforeSend}
      route={route}
      path={path}
      framework="next"
      basePath={process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_BASEPATH}
      configString={process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG}
    />
  );
}
