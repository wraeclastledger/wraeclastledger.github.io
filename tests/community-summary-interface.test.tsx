// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { CommunitySummary } from '../components/community-summary';
import { CURRENT_LEAGUE } from '../lib/model';
let host: HTMLDivElement, root: Root;
const data = { strategies: 75, covered: 70, net: -17.125, maps: 1500, runs: 150, map_covered: 75, run_covered: 75 };
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals();
});
it('keeps the totals card, discloses missing coverage and never shows old totals under a new league', async () => {
  let finish: ((r: Response) => void) | undefined;
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.includes('league=' + CURRENT_LEAGUE)) return Response.json({ schema_version: 1, summary: data });
    return new Promise<Response>(resolve => { finish = resolve; });
  }));
  await act(async () => root.render(<CommunitySummary />));
  expect(host.textContent).toContain('Generational wealth');
  expect(host.textContent).toContain('-17.125d');
  expect(host.textContent).toContain('70/75 strategies with totals');
  expect(host.textContent).toContain('Incomplete coverage');
  const [current, allTime] = host.querySelectorAll<HTMLButtonElement>('.wealth-period button');
  await act(async () => allTime.click());
  expect(allTime.getAttribute('aria-pressed')).toBe('true');
  expect(host.textContent).toContain('Loading recorded community totals');
  expect(host.textContent).not.toContain('-17.125d');
  await act(async () => finish!(Response.json({ schema_version: 1, summary: { ...data, covered: 0, net: null, map_covered: 74 } })));
  expect(host.textContent).toContain('No historical profit totals are recorded');
  expect(host.textContent).toContain('74/75 strategies (maps)');
  expect(host.textContent).not.toContain('0d');
  await act(async () => current.click());
  expect(current.getAttribute('aria-pressed')).toBe('true');
  expect(host.textContent).toContain('-17.125d');
});
