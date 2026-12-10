import { isRareRegexes, type RareRegexes } from './rareRegexes';
import { parseSafeDetail, parseSafeEvidence, parseSafeList, parseSafeCatalogue } from './vendor/safe-reader';
import { validCovens, type CovensFields } from './vendor/covens-reader.mjs';
import type { EvidencePage, EvidenceRun, ListPage, StrategyDetail, StrategyRow } from './model';
import { validChiselTypes, isStrategySetupCode, publicStrategySetup, type StrategySetupCode } from './vendor/strategy-setup';

// The pinned reader validates the common row and total schema. Newer loot versions
// use the same fields and select how players should interpret market changes.
function lootMethod(input: unknown) {
  if (input && typeof input === 'object' && 'loot' in input && input.loot &&
      typeof input.loot === 'object' && 'version' in input.loot &&
      (input.loot.version === 2 || input.loot.version === 3)) {
    return { version: input.loot.version, payload: { ...input, loot: { ...input.loot, version: 1 } } };
  }
  return { version: undefined, payload: input };
}

export function safeList(value: unknown, snapshot: string | null = null): ListPage {
  const page = parseSafeList(value);
  if (page.scope !== (snapshot ? 'frozen' : 'current') || page.snapshot_key !== snapshot
    || page.strategies.length > page.limit || page.strategies.length > page.total
    || new Set(page.strategies.map(r => r.id)).size !== page.strategies.length
    || page.strategies.some(r => r.community !== null || r.scope !== page.scope || r.snapshot_key !== snapshot))
    throw Error('Invalid strategy page identity');
  return page as ListPage;
}
export function safeDetail(value: unknown, id: string, snapshot: string | null = null): StrategyDetail {
  let rare_regexes: RareRegexes | undefined;
  if (value && typeof value === 'object' && 'rare_regexes' in value) {
    const { rare_regexes: searches, ...rest } = value;
    if (!isRareRegexes(searches)) throw Error('Invalid strategy searches');
    rare_regexes = searches;
    value = rest;
  }
  let enrichedSetup: StrategySetupCode | undefined;
  if (value && typeof value === 'object' && 'reusable_setup' in value) {
    const setup = value.reusable_setup;
    if (setup && typeof setup === 'object' && 'value' in setup && setup.value &&
      typeof setup.value === 'object' && 'covens' in setup.value) {
      if (!isStrategySetupCode(setup.value) || !('league' in value) || setup.value.league !== value.league)
        throw Error('Invalid Covens setup');
      enrichedSetup = setup.value;
      const { covens: _covens, deliriumOrbTypes: _orbTypes, chiselTypes: _chiselTypes, ...base } = enrichedSetup;
      value = { ...value, reusable_setup: { ...setup, value: base } };
    }
  }
  const method = lootMethod(value);
  const detail = parseSafeDetail(method.payload);
  if (detail.id !== id || detail.community !== null || detail.scope !== (snapshot ? 'frozen' : 'current')
    || detail.snapshot_key !== snapshot || detail.lifecycle.state !== detail.scope
    || (snapshot !== null && (detail.continuation_setup.status !== 'unavailable'
      || detail.continuation_setup.reason !== 'frozen' || detail.lifecycle.continuation_reason !== 'frozen')))
    throw Error('Invalid strategy identity');
  if (enrichedSetup && detail.reusable_setup.status === 'available') detail.reusable_setup.value = enrichedSetup;
  const loot = method.version && detail.loot ? { ...detail.loot, version: method.version } : detail.loot;
  return { ...detail, loot, safe: detail, rare_regexes } as StrategyDetail;
}
export function safeEvidence(value: unknown, detail: StrategyDetail): EvidencePage {
  const methods: Array<number | undefined> = [];
  const extensions: Pick<EvidenceRun, 'covens' | 'cost_split' | 'thread_cost_corrected' | 'chisel_rows'>[] = [];
  if (value && typeof value === 'object' && 'runs' in value && Array.isArray(value.runs)) {
    if (value.runs.length > 100) throw Error('Invalid evidence page size');
    value = { ...value, runs: value.runs.map((raw: unknown) => {
      const { payload: entry, version } = lootMethod(raw);
      methods.push(version);
      if (!entry || typeof entry !== 'object' || !('covens' in entry)) {
        extensions.push({});
        return entry;
      }
      const { covens, cost_split, thread_cost_corrected, booked_item_costs, chisel_rows, ...run } = entry as { covens: unknown; cost_split?: unknown; thread_cost_corrected?: unknown; booked_item_costs?: unknown; chisel_rows?: unknown };
      const observed = 'observed' in run ? run.observed : null;
      const maps = observed && typeof observed === 'object' && 'map_count' in observed ? observed.map_count : null;
      if (covens !== null && !validCovens(covens, maps)) throw Error('Invalid Covens observations');
      const extension: Pick<EvidenceRun, 'covens' | 'cost_split' | 'thread_cost_corrected' | 'chisel_rows'> = { covens: covens as CovensFields | null };
      if (Object.hasOwn(entry, 'cost_split')) {
        if (detail.league !== 'Covens' || !covens || !cost_split || typeof cost_split !== 'object' ||
            Object.keys(cost_split).length !== 2 || !('map_and_rolling_chaos' in cost_split) ||
            !('threads_after_savings_chaos' in cost_split)) throw Error('Invalid saved cost breakdown');
        const { map_and_rolling_chaos: base, threads_after_savings_chaos: threads } = cost_split;
        if (typeof base !== 'number' || typeof threads !== 'number' || base < 0 || threads < 0 ||
            !Number.isFinite(base + threads)) throw Error('Invalid saved cost amounts');
        extension.cost_split = { map_and_rolling_chaos: base, threads_after_savings_chaos: threads };
      }
      if (Object.hasOwn(entry, 'thread_cost_corrected')) {
        if (thread_cost_corrected !== true || !extension.cost_split) throw Error('Invalid Thread correction');
        extension.thread_cost_corrected = true;
      }
      if (Object.hasOwn(entry, 'booked_item_costs')) {
        const keys = ['chisel_chaos', 'delirium_orb_chaos', 'astrolabe_chaos'];
        if (!extension.cost_split || !booked_item_costs || typeof booked_item_costs !== 'object' ||
          Object.keys(booked_item_costs).length !== keys.length ||
          !keys.every(key => Object.hasOwn(booked_item_costs, key)) ||
          Object.values(booked_item_costs).some(v => typeof v !== 'number' || !Number.isFinite(v) || v < 0))
          throw Error('Invalid booked item costs');
      }
      if (chisel_rows !== undefined) {
        if (!Array.isArray(chisel_rows) || !validChiselTypes(chisel_rows.map(r=>r?.name)) ||
          chisel_rows.some(r=>!r || Object.keys(r).sort().join(',') !== 'maps,name,price,split' ||
            !Number.isSafeInteger(r.maps) || r.maps <= 0 || !Number.isFinite(r.price) || r.price < 0 ||
            typeof r.split !== 'boolean' || r.split !== chisel_rows[0].split) ||
          typeof maps !== 'number' || chisel_rows.reduce((n,r)=>n+r.maps,0)>maps)
          throw Error('Invalid mixed chisel evidence');
        extension.chisel_rows = chisel_rows;
      }
      extensions.push(extension);
      return run;
    }) };
  }
  const page = parseSafeEvidence(value);
  if (detail.schema_version !== 2 || (detail.scope !== 'current' && !(detail.scope === 'frozen' && detail.snapshot_key)) || page.strategy_id !== detail.id
    || page.revision !== detail.revision || page.read_version !== detail.read_version
    || page.runs.some((r, i) => i > 0 && r.ordinal <= page.runs[i - 1].ordinal))
    throw Error('Invalid evidence identity');
  return { ...page, runs: page.runs.map((run,i) => {
    const split = extensions[i]?.cost_split;
    const total = run.economics.total_invest_chaos;
    // Older public investment totals can be rounded to one decimal.
    if (split && (total === null || split.map_and_rolling_chaos + split.threads_after_savings_chaos > total + 0.05 + Number.EPSILON * total))
      throw Error('Saved costs exceed run investment');
    const loot = methods[i] && run.loot ? { ...run.loot, version: methods[i] } : run.loot;
    return { ...run, loot, ...extensions[i] };
  }) } as EvidencePage;
}
export function safeCatalogue(value: unknown) {
  const catalogue = parseSafeCatalogue(value);
  if (new Set(catalogue.snapshots.map(s => s.snapshot_key)).size !== catalogue.snapshots.length)
    throw Error('Duplicate snapshot identity');
  return catalogue;
}
export const ANONYMOUS_AUTHOR_TOOLTIP = 'No public author name displayed';
export function anonymousAuthor(row: Pick<StrategyRow, 'schema_version' | 'attribution'>): boolean {
  return row.schema_version === 2 && !(row.attribution?.status === 'active' && row.attribution.display_name);
}
export function authorLabel(row: Pick<StrategyRow, 'schema_version' | 'attribution'>): string | null {
  if (row.schema_version !== 2) return null;
  const author = row.attribution;
  if (author?.status === 'active' && author.display_name) return `By ${author.display_name}`;
  return 'By Anonymous';
}

/** Keep the canonical price-free setup; adapt only optional inspection history. */
export function websiteSetup(detail: StrategyDetail, evidence: EvidencePage | null): StrategySetupCode | null {
  if (detail.schema_version === 1) return publicStrategySetup(detail, evidence);
  if (!detail.safe || detail.safe.reusable_setup.status !== 'available') return null;
  const reusable = detail.safe.reusable_setup.value;
  if (evidence && (evidence.strategy_id !== detail.id
    || evidence.revision !== detail.revision || evidence.read_version !== detail.read_version)) return null;
  // The existing history adapter consumes v1 vocabulary. This explicit projection
  // changes no recorded number and never manufactures an evidence run for a snapshot.
  const projected = publicStrategySetup({ ...detail, schema_version: 1 }, evidence && !evidence.next_cursor ? {
    ...evidence, schema_version: 1, runs: evidence.runs.map(r => ({ ...r, schema_version: 1 })),
  } : null);
  if (!projected?.history) return reusable;
  const history = { ...projected.history };
  if (detail.scope === 'frozen') {
    // These are complete-only snapshot totals, never a live evidence lookup.
    history.totalInvest = detail.safe.economics.total_invest_chaos;
    history.netProfit = detail.safe.economics.net_profit_chaos;
    const authored = detail.safe.authored_history;
    history.divinePrice = detail.coverage.run_count === 1
      && authored?.observed.map_count === detail.coverage.map_count
      && authored.economics.divine_price_chaos !== null && authored.economics.divine_price_chaos > 0
      ? authored.economics.divine_price_chaos : null;
  }
  return { ...reusable, history };
}
