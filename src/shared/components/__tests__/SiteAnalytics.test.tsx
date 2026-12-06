// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { render, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const router = vi.hoisted(() => ({ isReady: true, pathname: '/', asPath: '/' }));
vi.mock('next/router', () => ({ useRouter: () => router }));

import { analyticsRoute, beforeSend, redactPath, redactUrl, SiteAnalytics } from '../SiteAnalytics';

// Privacy Policy 1.5 §2.8: page addresses reach Vercel "with any query string or project identifier removed".
// GanttApp has one page; what can carry an identifier is the query string (?invite=<token>, ?tab=<id>) and, on the
// 404 page, whatever path was typed.

const ORIGIN = 'https://ganttapp-wwd.vercel.app';

describe('redactUrl: every address shape that can carry an identifier', () => {
  it.each([
    // An invitation link: the token is in the query string.
    [`${ORIGIN}/?invite=Xk9fQ2rT7bLm4pZs&ref=email#top`, `${ORIGIN}/`],
    // A tab link from the 404 page, with an invitation token alongside.
    [`${ORIGIN}/?tab=chart&invite=abc123#releases`, `${ORIGIN}/`],
    // An address with no page: each segment could be an identifier.
    [`${ORIGIN}/foo/abc123?invite=abc123#frag`, `${ORIGIN}/[id]/[id]`],
    [`${ORIGIN}/project/K3vX9wQpLr2mN8tY?invite=abc123#x`, `${ORIGIN}/[id]/[id]`],
    [`${ORIGIN}/9f1c2e7a-4b3d-4e8f-a1b2-c3d4e5f6a7b8/?invite=abc123#x`, `${ORIGIN}/[id]`],
  ])('%s -> %s', (input, expected) => {
    expect(redactUrl(input)).toBe(expected);
  });

  it('leaves the root unchanged', () => {
    expect(redactUrl(`${ORIGIN}/`)).toBe(`${ORIGIN}/`);
  });

  it('leaves the 404 page, a static route, unchanged', () => {
    expect(redactUrl(`${ORIGIN}/404`)).toBe(`${ORIGIN}/404`);
  });

  it('keeps a known page segment but replaces an unknown one after it', () => {
    expect(redactPath('/404/abc123')).toBe('/404/[id]');
  });

  it('sends nothing of an address it cannot parse', () => {
    expect(redactUrl('not a url ?invite=abc123')).toBe('[id]');
  });
});

describe('beforeSend', () => {
  it('cleans page views and custom events alike, and never drops one', () => {
    for (const type of ['pageview', 'event'] as const) {
      const out = beforeSend({ type, url: `${ORIGIN}/foo/abc123?invite=abc123#frag` });
      expect(out).toEqual({ type, url: `${ORIGIN}/[id]/[id]` });
    }
  });
});

describe('analyticsRoute: the route Vercel is told about, which beforeSend never sees', () => {
  it('is null until the router is ready, so the script counts nothing on its own', () => {
    expect(analyticsRoute({ isReady: false, pathname: '/404', asPath: '/foo/abc123' })).toEqual({
      route: null,
      path: null,
    });
  });

  it('on the 404 page names the page file, not the address typed', () => {
    expect(analyticsRoute({ isReady: true, pathname: '/404', asPath: '/foo/abc123?invite=abc123#frag' })).toEqual({
      route: '/404',
      path: '/[id]/[id]',
    });
  });

  it('on the app page drops the query string', () => {
    expect(analyticsRoute({ isReady: true, pathname: '/', asPath: '/?invite=abc123&tab=chart#frag' })).toEqual({
      route: '/',
      path: '/',
    });
  });
});

describe('SiteAnalytics queues a redacted page view', () => {
  afterEach(() => {
    cleanup();
    delete (window as { va?: unknown }).va;
    delete (window as { vaq?: unknown }).vaq;
    document.head.querySelectorAll('script').forEach((s) => s.remove());
  });

  it('for an unknown address, sends route "/404" and no part of the address', () => {
    Object.assign(router, { isReady: true, pathname: '/404', asPath: '/foo/abc123?invite=abc123#frag' });
    render(<SiteAnalytics />);
    const queue = (window as { vaq?: [string, unknown?][] }).vaq ?? [];
    const views = queue.filter(([name]) => name === 'pageview').map(([, props]) => props);
    expect(views).toEqual([{ route: '/404', path: '/[id]/[id]' }]);
    expect(JSON.stringify(queue)).not.toMatch(/abc123|foo|invite/);
  });
});

describe('source: one mount, one import', () => {
  const root = process.cwd();

  function sources(dir: string): string[] {
    return readdirSync(dir).flatMap((entry) => {
      const p = join(dir, entry);
      if (statSync(p).isDirectory()) return sources(p);
      return /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry) ? [p] : [];
    });
  }

  it('pages/_app.tsx mounts the redacting wrapper, never a bare <Analytics />', () => {
    const app = readFileSync(join(root, 'pages', '_app.tsx'), 'utf8');
    expect(app).toContain('<SiteAnalytics />');
    expect(app).not.toMatch(/<Analytics\b/);
    expect(app).not.toContain('@vercel/analytics');
  });

  it('@vercel/analytics is imported by SiteAnalytics.tsx and nothing else', () => {
    const importers = [...sources(join(root, 'src')), ...sources(join(root, 'pages'))]
      .filter((p) => !p.includes('__tests__'))
      .filter((p) => /from ['"]@vercel\/analytics/.test(readFileSync(p, 'utf8')))
      .map((p) => relative(root, p));
    expect(importers).toEqual([join('src', 'shared', 'components', 'SiteAnalytics.tsx')]);
  });

  it('uses the React entry, which takes the route explicitly, not /next, which computes it from the address', () => {
    const src = readFileSync(join(root, 'src', 'shared', 'components', 'SiteAnalytics.tsx'), 'utf8');
    expect(src).toContain("from '@vercel/analytics/react'");
    expect(src).not.toContain("'@vercel/analytics/next'");
  });
});
