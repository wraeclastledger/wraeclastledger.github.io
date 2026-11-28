import type { EvidenceRun } from './model';
import { orbSpend } from './vendor/covens-reader.mjs';

export type MapMetric = 'atlas_drops' | 'more_threads' | 'rarity' | 'pack' | 'currency' | 'more_maps' | 'div_cards';
const legacyAverage = { rarity: 'rarity_average', pack: 'pack_size_average', currency: 'currency_average' } as const;

export function pooledMapMetric(runs: EvidenceRun[], key: MapMetric) {
  let sum = 0, count = 0;
  for (const run of runs) {
    const stats = run.covens?.map_stats;
    const metric = key === 'atlas_drops' || key === 'more_threads' ? run.covens?.[key] : stats?.[key];
    if (metric) {
      sum += metric.sum;
      count += metric.count;
    } else if (!stats && (key === 'rarity' || key === 'pack' || key === 'currency')) {
      const mean = run.observed[legacyAverage[key]];
      const maps = run.observed.map_count;
      if (mean != null && maps) { sum += mean * maps; count += maps; }
    }
  }
  return count ? { mean: sum / count, count } : null;
}

export function summarizeCovens(runs: EvidenceRun[]) {
  if (!runs.some(run => run.covens)) return null;
  let readable = 0, unknown = 0, unknownMapTotals = 0, knownOrbSpend = 0, unknownOrbRuns = 0;
  const confirmed = { mirage: 0, beyond: 0, sentinel: 0, wildwood: 0, delirium: 0 };
  const orbRows = new Map<string, { id: string; used: number; spend: number; missingPrice: boolean }>();
  for (const run of runs) {
    const observations = run.covens?.encounters;
    if (observations) {
      readable += observations.readable;
      unknown += observations.unknown;
      for (const family of Object.keys(confirmed) as (keyof typeof confirmed)[])
        confirmed[family] += observations.confirmed[family];
    } else if (run.observed.map_count !== null) unknown += run.observed.map_count;
    else unknownMapTotals++;
    const orbs = run.covens?.orbs;
    let missingPrice = orbs == null;
    for (const orb of orbs ?? []) {
      if (!orb.used) continue;
      const spend = orbSpend([orb], run.economics.divine_price_chaos);
      const row = orbRows.get(orb.id) ?? { id: orb.id, used: 0, spend: 0, missingPrice: false };
      row.used += orb.used;
      if (spend === null) {
        missingPrice = true;
        row.missingPrice = true;
      } else {
        knownOrbSpend += spend;
        row.spend += spend;
      }
      orbRows.set(orb.id, row);
    }
    if (missingPrice) unknownOrbRuns++;
  }
  return { atlasDrops: pooledMapMetric(runs, 'atlas_drops')?.mean ?? null,
    moreThreads: pooledMapMetric(runs, 'more_threads')?.mean ?? null, readable, unknown,
    unknownMapTotals, confirmed, knownOrbSpend, unknownOrbRuns, orbRows: [...orbRows.values()] };
}
