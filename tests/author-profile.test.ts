import { describe, expect, it } from 'vitest';
import { authorSummaryDisplay, isAuthorSummary } from '../lib/vendor/publicAuthorSummary';
import { parseRoute, routeUrl } from '../lib/routes';
import { DEFAULT_QUERY } from '../lib/model';

describe('public author profiles', () => {
  const totals = { strategies: 2, runs: 5, maps: 74, historical_net_divines: 0, missing_evidence: false, ambiguous_run_identity: false }
  it.each([
    { change: { runs: null, maps: null, historical_net_divines: null, ambiguous_run_identity: true }, counts: '2 strategies', caption: 'Totals hidden: some runs may be duplicates.' },
    { change: { runs: null, maps: null, historical_net_divines: null, missing_evidence: true }, counts: '2 strategies', caption: 'Totals hidden: some run details are missing.' },
    { change: { historical_net_divines: null }, counts: '2 strategies · 5 runs · 74 maps', caption: 'Wealth hidden: some runs have no recorded profit.' },
    { change: { strategies: 0, runs: 0, maps: 0 }, counts: '0 strategies · 0 runs · 0 maps', caption: 'Recorded net profit' },
    { change: { strategies: 1, runs: 1, maps: null, historical_net_divines: null }, counts: '1 strategy · 1 run', caption: 'Wealth hidden: some runs have no recorded profit.' },
  ])('shows $counts with $caption', ({ change, counts, caption }) => {
    expect(authorSummaryDisplay({ ...totals, ...change })).toMatchObject({ counts, caption })
  })
  it.each([-10, 0, 40])('keeps the recorded subtotal of %s when some run profit is missing', wealth => {
    const result = authorSummaryDisplay({ ...totals, historical_net_divines: null,
      subtotal: { runs: 5, maps: 74, priced_runs: 3, historical_net_divines: wealth } })
    expect(result.wealth).toBe(wealth)
    expect(result.counts).toBe('2 strategies · 5 runs · 74 maps')
    expect(result.caption).toContain('3 contributing runs')
  })
  const id = '77777777-7777-4777-8777-777777777777';
  it('round trips the public registration and all profile filters', () => {
    const route = { view: 'author' as const, id, query: { ...DEFAULT_QUERY, tags: 'breach,legion', search: 'maps', league: '' }, pages: 2 };
    expect(parseRoute(routeUrl(route))).toEqual(route);
    expect(parseRoute('#/author/Anonymous')).toEqual({ view: 'missing' });
  });
  it('keeps zero, losses and unknown coverage distinct', () => {
    const totals = { runs: 0, maps: 0, strategies: 0, historical_net_divines: -1, ambiguous_run_identity: false, missing_evidence: false };
    const summary = { schema_version: 2, author: { registration_id: id, display_name: 'Runner' }, league: null,
      shared_in: [{ id: 'home', name: 'WraeclastLedger' }], totals };
    expect(isAuthorSummary(summary, id, '')).toBe(true);
    expect(isAuthorSummary(summary, id, 'Covens')).toBe(false);
    expect(isAuthorSummary(summary, 'another registration', '')).toBe(false);
    expect(isAuthorSummary({ ...summary, totals: { ...totals, missing_evidence: true } }, id, '')).toBe(false);
    const partial = { ...totals, historical_net_divines: null, runs: 2, maps: 12,
      subtotal: { runs: 2, maps: 12, priced_runs: 1, historical_net_divines: 0 } };
    expect(isAuthorSummary({ ...summary, totals: partial }, id, '')).toBe(true);
    for (const invalid of [{ priced_runs: 3 }, { priced_runs: 0 }, { historical_net_divines: null }, { maps: -1 }]) {
      expect(isAuthorSummary({ ...summary, totals: { ...partial, subtotal: { ...partial.subtotal, ...invalid } } }, id, '')).toBe(false);
    }
  });
});
