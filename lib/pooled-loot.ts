import type { EvidenceRun, Loot, LootRow, Metric } from './model';

type SummaryField = 'manual_total_chaos' | 'inventory_flow_chaos' | 'market_revaluation_chaos';
type OmissionField = 'omitted_csv_value_chaos' | 'omitted_manual_value_chaos';

function rowKey(row: LootRow) {
  const identity = row.identity && Object.entries(row.identity).sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify([row.source, row.category, row.name, row.note, !!row.valuation, identity]);
}

// The published pool rounds combined values to one decimal place.
function reconciles(actual: number, published: Metric) {
  return published != null && Math.abs(actual - published) <= 0.05000001;
}

export function pooledLootDivines(pool: Loot, runs: EvidenceRun[] | null) {
  if (!runs || runs.length < 2 || new Set(runs.map(r => r.ordinal)).size !== runs.length) return null;
  const parts: { loot: Loot; rate: number }[] = [];
  for (const run of runs) {
    const rate = run.economics.divine_price_chaos;
    if (!run.loot || rate == null || !Number.isFinite(rate) || rate <= 0) return null;
    parts.push({ loot: run.loot, rate });
  }
  function sum(published: Metric, read: (loot: Loot) => Metric) {
    let chaos = 0, divines = 0;
    for (const { loot, rate } of parts) {
      const value = read(loot);
      if (value == null) return null;
      chaos += value;
      divines += value / rate;
    }
    return reconciles(chaos, published) ? divines : null;
  }
  const categories = new Map<string, number>();
  const categoryNames = new Set(pool.categories.map(c => c.category));
  if (parts.some(p => p.loot.categories.some(c => !categoryNames.has(c.category)))) return null;
  for (const c of pool.categories) {
    const value = sum(c.value_chaos, loot => loot.categories.reduce((n, r) =>
      n + (r.category === c.category ? r.value_chaos : 0), 0));
    if (value == null) return null;
    categories.set(c.category, value);
  }
  const summary = (field: SummaryField) => sum(pool[field], loot => loot[field]);
  // Two rows can have the same public identity when their original stash tabs are private.
  const rows = pool.rows.map(row => {
    const key = rowKey(row);
    if (pool.rows.filter(r => rowKey(r) === key).length > 1) return null;
    const matches = parts.flatMap(({ loot, rate }) => loot.rows.filter(r => rowKey(r) === key)
      .map(r => ({ r, rate })));
    if (!matches.length || !reconciles(matches.reduce((n, {r}) => n + r.quantity, 0), row.quantity)) return null;
    function amount(published: Metric, field: (r: LootRow) => number) {
      if (published == null) return null;
      if (!reconciles(matches.reduce((n, {r}) => n + field(r), 0), published)) return null;
      return matches.reduce((n, {r, rate}) => n + field(r) / rate, 0);
    }
    return {
      value: amount(row.value_chaos, r => r.value_chaos),
      baseline: amount(row.valuation?.baseline_value_chaos ?? null, r => r.valuation!.baseline_value_chaos),
      current: amount(row.valuation?.current_value_chaos ?? null, r => r.valuation!.current_value_chaos),
    };
  });
  function omitted(field: OmissionField, source: string) {
    const hidden = pool[field];
    if (hidden === null || hidden === 0) return hidden;
    const visible = pool.rows.filter(r => r.source === source).reduce((n, r) => n + r.value_chaos, 0);
    const all = sum(hidden + visible, loot => loot[field] == null ? null :
      loot[field] + loot.rows.filter(r => r.source === source).reduce((n, r) => n + r.value_chaos, 0));
    if (all == null) return null;
    let remainder = all;
    for (const [i, row] of pool.rows.entries()) {
      if (row.source !== source) continue;
      const value = rows[i]?.value;
      if (value == null) return null;
      remainder -= value;
    }
    return remainder;
  }
  return { categories, total: [...categories.values()].reduce((a,b) => a+b, 0), rows, summary,
    omittedCsv: omitted('omitted_csv_value_chaos', 'wealthyexile'),
    omittedManual: omitted('omitted_manual_value_chaos', 'manual') };
}
