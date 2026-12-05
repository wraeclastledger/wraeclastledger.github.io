// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Home from '../app/page';
import { CopyNotice } from '../components/copy-notice';
import { decodeStrategySetupCode } from '../lib/vendor/strategy-setup';
import { detail, evidence, id, page, row } from './safe-fixtures.mjs';

let root: Root;
let host: HTMLDivElement;
const respond = (value: unknown) => new Response(JSON.stringify(value), {
  headers: { 'Content-Type': 'application/json' },
});
const advance = async (ms: number) => {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
};
const input = async (value: string) => {
  const field = host.querySelector('#strategy-search') as HTMLInputElement;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
};
const requestUrl = (url: RequestInfo | URL) => new URL(
  typeof url === 'string' ? url : url instanceof URL ? url.href : url.url, 'http://localhost');
const requests = () => vi.mocked(fetch).mock.calls.map(([url]) => requestUrl(url));
const mount = async () => {
  await act(async () => root.render(<Home />));
  await advance(30);
  vi.mocked(fetch).mockClear();
};
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('scrollTo', vi.fn());
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => setTimeout(() => fn(0), 1));
  vi.stubGlobal('cancelAnimationFrame', clearTimeout);
  localStorage.clear();
  history.replaceState(null, '', '/#/?league=');
  vi.stubGlobal('fetch', vi.fn(async (url: unknown) => {
    const u = new URL(String(url), 'http://localhost');
    const term = (u.searchParams.get('search') || '').toLowerCase();
    return respond(u.pathname.endsWith('/evidence') ? evidence()
      : u.pathname.endsWith('/' + id(1)) ? detail()
      : page([row(1), row(2)].filter((r) => r.title.toLowerCase().includes(term)), {
        sort: u.searchParams.get('sort') || 'activity',
        order: u.searchParams.get('order') || 'desc',
      }));
  }));
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('debounces search, matches while deleting, restores all matches at empty and keeps focus/history stable', async () => {
  await mount();
  const field = host.querySelector('#strategy-search') as HTMLInputElement;
  field.focus();
  const depth = history.state.depth;
  const length = history.length;
  await input('Best');
  await advance(200);
  await input('Bestiary');
  await advance(299);
  expect(requests()).toHaveLength(0);
  await advance(1);
  expect(requests()).toHaveLength(1);
  expect(requests()[0].searchParams.get('search')).toBe('Bestiary');
  expect(host.querySelectorAll('tbody tr')).toHaveLength(1);
  expect(host.querySelector('.browse-context .count')?.textContent).toBe('1 strategy');
  await input('Best');
  await advance(300);
  expect(requests().at(-1)?.searchParams.get('search')).toBe('Best');
  await input('');
  await advance(300);
  expect(requests().at(-1)?.searchParams.has('search')).toBe(false);
  expect(host.querySelectorAll('tbody tr')).toHaveLength(2);
  expect(host.querySelector('.browse-context .count')?.textContent).toBe('2 strategies');
  expect(document.activeElement).toBe(field);
  expect(history.length).toBe(length);
  expect(history.state.depth).toBe(depth);
});

it('applies a pending search with another filter and cancels it when filters are cleared', async () => {
  await mount();
  await input('Best');
  const select = host.querySelector('#filter-map_type') as HTMLSelectElement;
  await act(async () => {
    select.value = '8-mod';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(requests().at(-1)?.searchParams.get('search')).toBe('Best');
  expect(requests().at(-1)?.searchParams.get('map_type')).toBe('8-mod');
  await advance(350);
  expect(requests()).toHaveLength(1);
  await input('Harvest');
  await act(async () => (host.querySelector('.clear-filters') as HTMLButtonElement).click());
  const count = requests().length;
  await advance(350);
  expect(requests()).toHaveLength(count);
  expect(requests().at(-1)?.searchParams.has('search')).toBe(false);
  expect((host.querySelector('#strategy-search') as HTMLInputElement).value).toBe('');
});
it('restores text and chips from a link, keeps typed words when browsing, and completes a typed mechanic', async () => {
  history.replaceState(null, '', '/#/?league=&search=rush+boss&tags=breach&pages=1');
  await mount();
  const field = host.querySelector<HTMLInputElement>('#strategy-search')!;
  const button = (label: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  expect(field.value).toBe('rush boss');
  expect(button('Remove Breach')).toBeTruthy();
  await act(async () => button('Browse mechanics').click());
  await act(async () => host.querySelector<HTMLElement>('#mechanic-legion')!.click());
  expect(Object.fromEntries(requests().at(-1)!.searchParams)).toMatchObject({
    search: 'rush boss', tags: 'breach,legion', match: 'all',
  });
  await input('rush boss betr');
  await act(async () => field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })));
  await advance(5);
  expect(document.activeElement?.id).toBe('mechanic-betrayal');
  await act(async () => (document.activeElement as HTMLButtonElement).click());
  expect(field.value).toBe('rush boss');
  expect(requests().at(-1)?.searchParams.get('tags')).toBe('breach,legion,betrayal');
  await act(async () => button('Remove Legion').click());
  expect(location.hash).toContain('tags=breach%2Cbetrayal');
  await act(async () => button('Clear strategy search').click());
  expect(field.value).toBe('');
  expect(requests().at(-1)?.searchParams.has('match')).toBe(false);
});

it('does not let pending typing navigate back from another page', async () => {
  await mount();
  await input('Best');
  await act(async () => (host.querySelector('footer a[href="#/privacy"]') as HTMLAnchorElement).click());
  await advance(350);
  expect(requests()).toHaveLength(0);
  expect(location.hash).toBe('#/privacy');
});

it('waits for composition completion and lets Enter flush a pending search once', async () => {
  await mount();
  const field = host.querySelector('#strategy-search')!;
  await act(async () => field.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })));
  await input('森');
  await advance(400);
  expect(requests()).toHaveLength(0);
  await act(async () => field.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })));
  await advance(300);
  expect(requests().at(-1)?.searchParams.get('search')).toBe('森');
  await input('Bestiary');
  await act(async () => field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
  const count = requests().length;
  await advance(350);
  expect(requests()).toHaveLength(count);
  expect(requests().at(-1)?.searchParams.get('search')).toBe('Bestiary');
});

it.each([
  { atlas: null, url: null, notice: 'Requires WraeclastLedger 1.0.100 or later.' },
  { atlas: { version: '3.30.0-atlas', choices: [{ node: 53484, option: 39546 }] },
    url: 'https://pathofpathing.com/?v=3.30.0-atlas#AAAABgAAAwIAcXXQ7HF1AAA=',
    notice: 'Requires WraeclastLedger 1.0.101 or later.' },
  { atlas: { version: '3.30.0-atlas', choices: [{ node: 27261, option: 15113 }, { node: 53484, option: 33191 }] },
    url: 'https://atlas.wraeclastledger.com/?v=3.30.0-atlas&choices=27261-15113.53484-33191#AAAABgAABAMAan1xddDscXUAAA==',
    notice: 'Requires WraeclastLedger 1.0.101 or later.' },
  { mixed: true, atlas: null, url: null, notice: 'Requires WraeclastLedger 1.0.107 or later.' },
  { mixed: true, primary_enchant: 'divine-vessel', atlas: null, url: null, notice: 'Requires WraeclastLedger 1.0.107 or later.' },
  { primary_enchant: 'none', atlas: null, url: null, notice: 'Requires WraeclastLedger 1.0.107 or later.' },
  ...['divine-vessel', 'royal-visage'].map(primary_enchant => ({
    primary_enchant, atlas: { version: '3.30.0-atlas', choices: [{ node: 53484, option: 39546 }] },
    url: 'https://pathofpathing.com/?v=3.30.0-atlas#AAAABgAAAwIAcXXQ7HF1AAA=',
    notice: 'Requires WraeclastLedger 1.0.106 or later.',
  })),
])('identifies desktop compatibility and copies the Covens setup for $url', async (example) => {
  const { atlas, url, notice } = example;
  const base = detail();
  const first = 'allflame-ember-of-resplendence';
  const second = 'allflame-ember-of-the-wildwood';
  const mixed = 'mixed' in example;
  const ember = mixed && !('primary_enchant' in example) ? first : null;
  const covens = { version: 1, threads: [], ember, atlas,
    ...('primary_enchant' in example ? { primary_enchant: example.primary_enchant } : {}) };
  const enriched = { ...base, league: 'Covens', setup: { ...base.setup, scarabs: [], delirium: null },
    reusable_setup: { status: 'available', value: {
    ...base.reusable_setup.value, league: 'Covens', scarabs: [], delirium: null, covens, atlasTreeUrl: url,
  } } };
  const records = evidence();
  const usage = { ...covens, atlas_drops: null, more_threads: null, orbs: null, delirium: null, encounters: null,
    ember: ember && { id: ember, price_each: null },
    enchants: [first, second].map(id => ({ id, used: 1, price_each: null })) };
  const runs = records.runs.map((run, index) => mixed && index === 1 ? { ...run, covens: usage } : run);
  vi.mocked(fetch).mockImplementation(async url => respond(requestUrl(url).pathname.endsWith('/evidence') ? { ...records, runs } : enriched));
  history.replaceState(null, '', '#/strategy/' + id(1));
  await mount();
  expect(host.querySelector('#setup-code-version')?.textContent).toContain(notice);
  const writeText = vi.fn(async (_text: string) => {});
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const copy = [...host.querySelectorAll('button')].find(b => b.textContent?.includes('Copy setup code'))!;
  await act(async () => copy.click());
  const decoded = decodeStrategySetupCode(writeText.mock.calls[0][0]);
  expect(decoded?.covens).toEqual(covens);
  expect(decoded?.atlasTreeUrl).toBe(url);
});

it('copies reusable setup and available history even when structured run costs are missing', async () => {
  const e = evidence();
  e.runs = e.runs.map((run) => ({ ...run, cost_breakdown: null })) as never;
  vi.mocked(fetch).mockImplementation(async (url) => respond(requestUrl(url).pathname.endsWith('/evidence') ? e : detail()));
  history.replaceState(null, '', '#/strategy/' + id(1));
  await mount();
  const copy = [...host.querySelectorAll('button')].find((b) => b.textContent?.includes('Copy setup code'))!;
  expect(copy.disabled).toBe(false);
  expect(copy.getAttribute('aria-describedby')).toBe('setup-code-version');
  expect(host.querySelector('#setup-code-version')?.textContent).toContain('1.0.97');
  expect(host.querySelector('a[href^="https://pathofpathing.com/"]')).not.toBeNull();
  expect(host.querySelector('.toast')).toBeNull();
  const writeText = vi.fn(async (_text: string) => {});
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  await act(async () => copy.click());
  const decoded = decodeStrategySetupCode(writeText.mock.calls[0][0]);
  expect(decoded?.scarabs).toEqual(detail().setup.scarabs.map((s) => s.name));
  expect(decoded?.history).toMatchObject({ scarabPrices: [4, 8], totalInvest: 400, netProfit: -100 });
  expect(host.querySelector('.toast')?.textContent).toContain('Copied');
  await advance(5000);
  expect(host.querySelector('.toast')).toBeNull();
});

it('keeps Copy enabled when a complete run exists', async () => {
  history.replaceState(null, '', '#/strategy/' + id(1));
  await mount();
  const copy = [...host.querySelectorAll('button')].find((b) => b.textContent?.includes('Copy setup code'))!;
  expect(copy.disabled).toBe(false);
  expect(host.querySelector('#setup-code-unavailable')).toBeNull();
});

it('renders the privacy spacing and a private email contact', async () => {
  history.replaceState(null, '', '#/privacy');
  await mount();
  expect(host.textContent).toContain('Clearing browser storage removes your theme choice.');
  expect(host.querySelector('article a[href="mailto:wraeclastledger@gmail.com"]')?.textContent).toBe('wraeclastledger@gmail.com');
  expect(host.querySelector('article a[href$="/issues"]')).toBeNull();
});

it('dismisses success after five seconds, pauses while focused, and keeps manual-copy notices available', async () => {
  const dismiss = vi.fn();
  await act(async () => root.render(<CopyNotice message="Copied to clipboard." persistent={false} onDismiss={dismiss} />));
  await advance(4999);
  expect(dismiss).not.toHaveBeenCalled();
  await act(async () => host.querySelector('button')!.focus());
  await advance(6000);
  expect(dismiss).not.toHaveBeenCalled();
  await act(async () => host.querySelector('button')!.blur());
  await advance(5000);
  expect(dismiss).toHaveBeenCalledTimes(1);
  dismiss.mockClear();
  await act(async () => root.render(<CopyNotice message="Select and copy the text." persistent onDismiss={dismiss} />));
  await advance(20000);
  expect(dismiss).not.toHaveBeenCalled();
  await act(async () => host.querySelector('button')!.click());
  expect(dismiss).toHaveBeenCalledTimes(1);
});
