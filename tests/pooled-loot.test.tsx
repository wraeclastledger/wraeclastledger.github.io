// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import PrototypeDetail from '../components/prototype-detail';
import { DisclosureContext } from '../lib/disclosures';
import { pooledLootDivines } from '../lib/pooled-loot';
import type { EvidencePage, Loot, StrategyDetail } from '../lib/model';
import { detail, evidence, loot } from './fixtures.mjs';

function example() {
  const strategy = structuredClone(detail()) as StrategyDetail;
  const page = structuredClone(evidence()) as EvidencePage;
  const first = structuredClone(loot) as Loot;
  const second = structuredClone(loot) as Loot;
  second.rows[0].value_chaos = 160;
  second.categories[0].value_chaos = 160;
  second.inventory_flow_chaos = 160;
  page.runs[0].loot = first;
  page.runs[1].loot = second;
  page.runs[1].economics.divine_price_chaos = 200;
  const pool = structuredClone(first);
  pool.rows.forEach((row,i) => {
    row.quantity += second.rows[i].quantity;
    row.value_chaos += second.rows[i].value_chaos;
    pool.categories[i].value_chaos += second.categories[i].value_chaos;
  });
  pool.inventory_flow_chaos = 200;
  pool.manual_total_chaos = 20;
  strategy.loot = pool;
  return {strategy, page, pool, first, second};
}

describe('combined loot at recorded run prices', () => {
  it('converts categories, rows, totals and shares at each contributing price', () => {
    const { strategy, page } = example();
    const div = document.createElement('div');
    div.innerHTML = renderToStaticMarkup(<DisclosureContext.Provider value={{
      values: {'pooled-divines':true, pooled:true}, change: () => {}
    }}><PrototypeDetail strategy={strategy} evidence={page} copyBusy={false} onCopy={() => {}} /></DisclosureContext.Provider>);
    const breakdown = div.querySelector('.loot')!;
    expect(breakdown.querySelector('button[aria-pressed=true]')?.textContent).toBe('Divines');
    expect(breakdown.querySelector('.loot-units small')?.textContent).toContain('each run’s recorded price');
    expect(breakdown.querySelector('.loot-category small')?.textContent).toBe('88.9%');
    expect(breakdown.querySelector('.summary-line')?.textContent).toContain('Recorded category total 1.35d');
    expect(breakdown.querySelector('tbody tr td:last-child')?.textContent).toBe('1.2d');
  });
  it('includes rows that drop below the pooled display limit in omitted value at their original rate', () => {
    const { page, pool, first } = example();
    pool.rows.pop();
    first.omitted_manual_value_chaos = 10;
    pool.omitted_manual_value_chaos = 30;
    expect(pooledLootDivines(pool, page.runs)?.omittedManual).toBeCloseTo(0.25);
  });
  it('keeps unavailable details distinct from zero and rejects incomplete or inconsistent evidence', () => {
    const { page, pool, second } = example();
    second.market_revaluation_chaos = null;
    pool.rows.push({...pool.rows[0]});
    const result = pooledLootDivines(pool, page.runs);
    expect(result?.summary('market_revaluation_chaos')).toBeNull();
    expect(result?.rows[0]).toBeNull();
    expect(result?.omittedCsv).toBe(0);
    pool.categories[0].value_chaos++;
    expect(pooledLootDivines(pool, page.runs)).toBeNull();
    pool.categories[0].value_chaos--;
    page.runs[1].economics.divine_price_chaos = null;
    expect(pooledLootDivines(pool, page.runs)).toBeNull();
    page.runs[1].economics.divine_price_chaos = 200;
    page.runs[1].loot = null;
    expect(pooledLootDivines(pool, page.runs)).toBeNull();
  });
});
