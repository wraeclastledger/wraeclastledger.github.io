// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CovensEvidence, CovensRunSetup } from '../components/covens-evidence';
import { RunEvidence } from '../components/strategy-detail';
import PrototypeDetail from '../components/prototype-detail';
import catalogue from '../lib/vendor/covens-catalogue.json';
import { atlasChoiceLabel, covensItemName } from '../lib/covens-labels';
import { artwork } from '../lib/artwork';
import { historicalCostRows } from '../lib/presentation';
import { savedThreadSaving } from '../lib/atlas-thread-savings';
import type { EvidencePage, StrategyDetail } from '../lib/model';
import type { CovensFields } from '../lib/vendor/covens-reader.mjs';
import { detail, evidence } from './fixtures.mjs';

function single() {
  const s = detail() as StrategyDetail;
  const e = evidence() as EvidencePage;
  e.runs = e.runs.slice(0, 1);
  const r = e.runs[0];
  s.league = 'Covens';
  s.coverage.run_count = 1;
  s.coverage.map_count = r.observed.map_count = 6;
  s.economics.all_in_cost_per_map_chaos = 14;
  r.economics.total_invest_chaos = 84;
  s.setup = { ...s.setup, chisel: null, scarabs: [], astrolabe: null, delirium: null };
  r.setup = { ...r.setup, chisel: null, scarabs: [], astrolabe: null, delirium: null };
  r.cost_breakdown = { scarabs: [], chisel: null, delirium: null, astrolabe: null };
  const covens: CovensFields = { version: 1, atlas_drops: null, more_threads: null,
    atlas: null, delirium: null, encounters: null, orbs: [], threads: [
      { slot: 1, id: 'bestiary-thread', paid: 1, granted: 2, paused: false, price_each: { amount: 10, unit: 'chaos' } },
      { slot: 2, id: 'ritual-thread', paid: 3, granted: 0, paused: true, price_each: { amount: 8, unit: 'chaos' } },
    ], ember: { id: 'allflame-ember-of-flesh', price_each: { amount: 0.04, unit: 'divine' } } };
  r.covens = covens;
  return { s, e, r, covens };
}
const rendered = (view: React.ReactNode) => {
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(view);
  return host.textContent;
};
it('shows one count per encounter family against readable maps on the matching main card', () => {
  const { s, e, covens } = single();
  covens.encounters = { readable: 5, unknown: 1, confirmed: { mirage: 0, beyond: 2, sentinel: 3, wildwood: 0, delirium: 0 } };
  const host = document.createElement('div');
  const render = () => { host.innerHTML = renderToStaticMarkup(<PrototypeDetail strategy={s} evidence={e} onCopy={() => {}} copyBusy={false} />); };
  render();
  const bars = [...host.querySelectorAll<HTMLProgressElement>('.wl-requirements progress')];
  expect(bars.map(bar => [bar.value, bar.max])).toEqual([[3, 5], [2, 5]]);
  expect(bars[0].parentElement?.getAttribute('aria-label')).toBe('Sentinel confirmed on 3 of 5 maps (60.0%).');
  expect(host.querySelector('.wl-encounter-rolls')).toBeNull();
  covens.encounters.rolls = { sentinel: { covered: 2, counts: { apex: 2, pandemonium: 1, stalker: 0 } } };
  render();
  expect(host.querySelector('.wl-encounter-rolls tbody')?.textContent).toBe('Pandemonium1Apex2Stalker0');
  expect(host.textContent).toContain('Recorded in 2 of 3 maps.');
  e.revision++;
  render();
  expect(host.querySelector('.wl-encounters')).toBeNull();
});

it('shows the saved quantities and unit prices together in the contributed run', () => {
  const { r, covens } = single();
  covens.orbs = [{ id:'deli-fine', used:12, price_each:{unit:'chaos',amount:6} }];
  covens.threads![0].price_each = {unit:'chaos',amount:0.4958};
  r.setup.astrolabe='Grasping Astrolabe';
  r.cost_breakdown!.astrolabe={type:'Grasping Astrolabe',count:3,price_each_chaos:35};
  const text=rendered(<RunEvidence run={r}><CovensRunSetup covens={covens} maps={6}/></RunEvidence>);
  expect(text).toContain('12 used · 6c each');
  expect(text).toContain('0.4958c each');
  expect(text).toContain('3 × 35c each');
});
it('omits empty optional panels and preserves independently recorded Atlas points and Slam regex', () => {
  const { s, e, covens } = single();
  const url = 'https://pathofpathing.com/?v=3.29.0-atlas#AAAA';
  covens.threads = [];
  covens.ember = null;
  s.notes = '  ';
  s.setup.atlas = { url: null, points: null, points_max: null };
  s.setup.run_regex = ' ';
  s.setup.slam_regex = null;
  const host = document.createElement('div');
  const render = () => {
    host.innerHTML = renderToStaticMarkup(<PrototypeDetail strategy={s} evidence={e} onCopy={() => {}} copyBusy={false} />);
  };
  render();
  expect(host.querySelectorAll('.wl-setup-pane')).toHaveLength(2);
  expect(host.querySelector('.wl-atlas-row')).toBeNull();
  expect(host.textContent).not.toContain('Author notes');
  expect(host.textContent).not.toContain('Map regex');

  s.setup.atlas.points = 0;
  s.setup.atlas.points_max = 150;
  s.setup.slam_regex = '!reflect';
  s.notes = 'Keep this note.';
  render();
  expect(host.querySelector('.wl-atlas-row')?.textContent).toContain('0 / 150 points');
  expect(host.querySelector('.wl-atlas-button')).toBeNull();
  expect(host.querySelectorAll('.wl-regex')).toHaveLength(1);
  expect(host.querySelector('.wl-regex code')?.textContent).toBe('!reflect');
  expect(host.querySelector('[aria-label="Copy Slam regex"]')).not.toBeNull();
  expect(host.textContent).toContain('Keep this note.');

  s.setup.atlas = { url, points: null, points_max: null };
  render();
  expect(host.querySelector('.wl-atlas-button')?.getAttribute('href')).toBe(url);
  expect(host.querySelector('.wl-atlas-points')).toBeNull();
});
it('shows the purchase once per run and divides its booked cost across the entire strategy', () => {
  const { s, e, r, covens } = single();
  s.coverage.map_count = r.observed.map_count = 80;
  covens.threads = []; covens.ember = null;
  covens.originator_purchase = { bought: 100, total_paid_chaos: 2000 };
  r.economics.total_invest_chaos = 2400;
  r.cost_split = { map_and_rolling_chaos: 2400, threads_after_savings_chaos: 0 };
  s.economics.all_in_cost_per_map_chaos = 30;
  const setup = () => rendered(<PrototypeDetail strategy={s} evidence={e} onCopy={() => {}} copyBusy={false} />);
  expect(setup()).toContain('100 bought · 20c each');
  expect(rendered(<CovensRunSetup covens={covens} maps={80} />)).toContain('100 bought · 2,000c paid');
  const receipt = rendered(<RunEvidence run={r} />);
  expect(receipt).toContain('Base map + other rolling costs400c');
  expect(receipt).toContain("Originator's Exalted Orbs2,000c");
  expect(historicalCostRows(s, e)).toContainEqual({ name: "Originator's Exalted Orbs", value: 25 });
  const second = structuredClone(r);
  second.ordinal = 2; second.observed.map_count = 40; second.economics.total_invest_chaos = 200;
  second.cost_split!.map_and_rolling_chaos = 200;
  second.covens!.originator_purchase = { bought: 0, total_paid_chaos: 0 };
  e.runs.push(second); s.coverage.run_count = 2; s.coverage.map_count = 120;
  s.economics.all_in_cost_per_map_chaos = 2600 / 120;
  expect(historicalCostRows(s, e)).toContainEqual({ name: "Originator's Exalted Orbs", value: 2000 / 120 });
  expect(setup()).toContain('100 bought · 20c each · 1 of 2 runs');
  expect(receipt).not.toContain('c this run');
  expect(receipt).toContain('Net profit · ');
  expect(receipt).toContain('Map type');
  expect(receipt).toContain('Minutes');
  expect(receipt).not.toContain('Reported time');
  expect(receipt).toContain('Contribution date is the server acceptance date in UTC, not the date this run was played.');
  delete second.covens!.originator_purchase;
  expect(historicalCostRows(s, e).some(row => row.name === "Originator's Exalted Orbs")).toBe(false);
  covens.originator_purchase.total_paid_chaos = null;
  expect(rendered(<CovensRunSetup covens={covens} maps={80} />)).toContain('100 bought · Unit price unrecorded');
});
it('renders paired observations or their separate legacy totals, preserving bands and missing evidence', () => {
  const { covens, e } = single();
  const text = () => rendered(<CovensEvidence runs={e.runs} />);
  expect(text()).not.toContain('Reward tracks');
  expect(renderToStaticMarkup(<CovensEvidence runs={e.runs} />)).not.toContain('<h3>Delirium</h3>');
  covens.delirium = { resolution: 'exact', levels: [[80, 3]], rewards: [['armour', 2]], pairs: [[80, 'armour', 2]] };
  expect(text()).toContain('80% · Armour · 2 maps');
  expect(text()).toContain('80% · 1 map');
  covens.delirium.resolution = 'bands';
  expect(text()).toContain('71–80% · Armour · 2 maps');
  delete covens.delirium.pairs;
  expect(text()).toContain('71–80% · 3 maps');
  expect(text()).toContain('Reward tracks: Armour ×2');
  expect(text()).not.toContain('71–80% · Armour');
});
it('itemizes a matching run’s Thread quotes and Ember without billing grants or paused slots', () => {
  const { s, e, r } = single();
  for (const legacy of [r.cost_breakdown, null]) {
    r.cost_breakdown = legacy;
    const text = rendered(<PrototypeDetail strategy={s} evidence={e} onCopy={() => {}} copyBusy={false} />);
    expect(text).toContain('Bestiary Thread');
    expect(text).toContain('Bestiary Thread ×1 · 2 granted10c each');
    expect(text).toContain('Allflame Ember of Flesh');
    expect(text).not.toContain('24c/map');
    expect(text).not.toContain('No item setup recorded');
    const rows = historicalCostRows(s, e);
    expect(rows).toContainEqual({ name: 'Allflame Ember of Flesh', value: 4 });
    expect(rows).toContainEqual({ name: 'Base map + rolling costs', value: 0, estimated: true });
    expect(rows).toContainEqual({ name: 'Threads', value: 10, estimated: true });
    expect(rows.reduce((total, row) => total + row.value!, 0)).toBe(14);
  }
  expect(historicalCostRows(s, { ...e, revision: 999 })).toEqual([]);
});
it.each([443, 455])('reconciles a six-map enchant run with %ic booked to base and rolling', (base) => {
  const { s, e, r, covens } = single();
  s.economics.all_in_cost_per_map_chaos = 500 / 6;
  r.economics.total_invest_chaos = 500;
  r.cost_split = { map_and_rolling_chaos: base, threads_after_savings_chaos: 0 };
  covens.threads = [];
  covens.ember = null;
  covens.enchants = [
    { id: 'divine-vessel', used: 5, price_each: { amount: 4, unit: 'chaos' } },
    { id: 'royal-visage', used: 1, price_each: { amount: 25, unit: 'chaos' } },
  ];
  const rows = historicalCostRows(s, e);
  expect(rows.map(item => item.name)).not.toContain('Threads');
  expect(rows.find(item => item.name === 'Other costs · not itemized')?.value)
    .toEqual(base === 443 ? expect.closeTo(2, 10) : undefined);
  expect(rows.reduce((sum, item) => sum + item.value!, 0)).toBeCloseTo(500 / 6, 10);
});
it('shows the same fractional Thread unit price in setup and run evidence', () => {
  const { s, e, covens } = single();
  covens.threads![0].price_each = { amount: 0.35, unit: 'chaos' };
  expect(rendered(<PrototypeDetail strategy={s} evidence={e} onCopy={() => {}} copyBusy={false} />))
    .toContain('Bestiary Thread ×1 · 2 granted0.35c each');
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<CovensRunSetup covens={covens} maps={s.coverage.map_count} />);
  const slot = host.querySelector('.wl-thread-prices .wl-setup-line')!;
  expect(slot.querySelector('.item-name')?.textContent?.trim()).toBe('Bestiary Thread');
  expect(slot.querySelector('strong')?.textContent).toBe('×1 · 2 granted · 0.35c each');
});
it('keeps the official enchant artwork in strategy and run rows with partial coverage', () => {
  const { s, e, covens } = single();
  covens.threads = [];
  covens.ember = null;
  covens.enchants = [
    { id: 'divine-vessel', used: 5, price_each: { unit: 'chaos', amount: 4 } },
    { id: 'royal-visage', used: 1, price_each: { unit: 'chaos', amount: 25 } },
  ];
  for (const view of [
    <PrototypeDetail key="strategy" strategy={s} evidence={e} onCopy={() => {}} copyBusy={false} />,
    <CovensRunSetup key="evidence" covens={covens} maps={6} />,
  ]) {
    const host = document.createElement('div');
    host.innerHTML = renderToStaticMarkup(view);
    expect(host.textContent).not.toContain('See the available item setup for each run below.');
    for (const [label, file] of [
      ['Divine Vessel · 5/6 maps', 'SinFlaskEmpty.png'],
      ['Royal Visage · 1/6 maps', 'UberVaalComplete.png'],
    ]) {
      const row = [...host.querySelectorAll('.wl-setup-line')].find(el => el.textContent?.includes(label));
      const url = new URL(row!.querySelector('img')!.src);
      expect(url.origin).toBe('https://web.poecdn.com');
      expect(url.pathname.split('/').pop()).toBe(file);
    }
  }
});
it('uses exact artwork for all supported Covens setup items', () => {
  for (const id of [...catalogue.threads, ...catalogue.embers, ...catalogue.orbs]) {
    expect(artwork(covensItemName(id)), id).toMatch(/^https:\/\/web\.poecdn\.com\//);
  }
  expect(new Set(catalogue.threads.map(id => artwork(covensItemName(id)))).size).toBe(catalogue.threads.length);
});
it('shows matching Thread and Ember images in setup and expanded run evidence, with text-only costs', () => {
  const { s, e, covens } = single();
  covens.ember!.id = 'allflame-ember-of-kulemak';
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<PrototypeDetail strategy={s} evidence={e} onCopy={() => {}} copyBusy={false} />);
  const [setup, breakdown] = host.querySelectorAll('.wl-setup-pane');
  const icons = [...setup.querySelectorAll('.wl-setup-line img')];
  expect(icons.map(img => img.getAttribute('src'))).toEqual([
    expect.stringMatching(/\/BestiaryThread\.png$/), expect.stringMatching(/\/RitualThread\.png$/), expect.stringMatching(/\/AllflameBetrayal\.png$/),
  ]);
  expect(icons.every(img => img.getAttribute('alt') === '')).toBe(true);
  expect(breakdown.querySelector('img')).toBeNull();
  const evidenceHost = document.createElement('div');
  evidenceHost.innerHTML = renderToStaticMarkup(<CovensRunSetup covens={covens} maps={s.coverage.map_count} />);
  expect([...evidenceHost.querySelectorAll('img')].map(img => img.getAttribute('src')))
    .toEqual(icons.map(img => img.getAttribute('src')));
});
it.each([
  [{ unit: 'divine', amount: 0.04 }, '0.04d each'],
  [{ unit: 'chaos', amount: 0 }, '0c each'],
  [null, 'Price unknown'],
] as const)('shows the authored Ember quote beside the setup item', (quote, expected) => {
  const { s, e, covens, r } = single();
  covens.ember!.price_each = quote;
  r.economics.divine_price_chaos = null;
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<PrototypeDetail strategy={s} evidence={e} onCopy={() => {}} copyBusy={false} />);
  const row = [...host.querySelectorAll('.wl-setup-pane:first-child .wl-setup-line')]
    .find(item => item.querySelector('span')?.textContent === 'Allflame Ember of Flesh');
  expect(row?.querySelector('strong')?.textContent).toBe(expected);
});
it('distinguishes partial, missing and zero spend, using each run’s Divine rate', () => {
  const { e, r, covens } = single();
  covens.orbs = [{ id: 'deli-threaded', used: 5, price_each: { unit: 'chaos', amount: 2 } },
    { id: 'deli-fine', used: 1, price_each: null }];
  const text = () => rendered(<CovensEvidence runs={e.runs} />);
  expect(text()).toContain('Total · at least 10c');
  expect(text()).toContain('Threaded Delirium Orb ×5 · 10c');
  expect(text()).toContain('Fine Delirium Orb ×1 · cost unknown');
  e.runs.push({ ...r, ordinal: 2, economics: { ...r.economics, divine_price_chaos: 150 },
    covens: { ...covens, orbs: [{ id: 'deli-fine', used: 2, price_each: { unit: 'divine', amount: 1 } }] } });
  expect(text()).toContain('at least 310c');
  expect(text()).toContain('Fine Delirium Orb ×3 · at least 300c');
  e.runs.pop();
  r.economics.divine_price_chaos = null;
  covens.orbs = [{ id: 'deli-fine', used: 1, price_each: { unit: 'divine', amount: 1 } }];
  expect(text()).toContain('Fine Delirium Orb ×1 · cost unknown');
  covens.orbs = null;
  expect(text()).not.toContain('Delirium Orbs');
  covens.orbs = [];
  expect(text()).not.toContain('Delirium Orbs');
});
it('groups confirmed map modifiers with their denominator and discloses unreadable maps', () => {
  const { covens, e } = single();
  covens.atlas_drops = { sum: 300, count: 5 };
  covens.encounters = { readable: 5, unknown: 1, confirmed: { mirage: 0, beyond: 0, sentinel: 0, wildwood: 0, delirium: 2 } };
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<CovensEvidence runs={e.runs} />);
  const group = host.querySelector('section[aria-label="Confirmed encounters"]');
  expect(group?.querySelector('li')?.textContent).toBe('Delirium · 2/5 maps');
  expect(host.textContent).toContain('Encounters recorded on 5 of 6 maps.');
  expect(host.textContent).not.toContain('Atlas Drops');
  covens.encounters.confirmed.delirium = 0;
  host.innerHTML = renderToStaticMarkup(<CovensEvidence runs={e.runs} />);
  expect(host.textContent).not.toContain('Confirmed encounters');
  expect(host.textContent).not.toContain('Encounters recorded on');
});
it('keeps the quoted Thread amount separate when the recorded all-in reflects savings', () => {
  const { s, e, covens } = single();
  s.economics.all_in_cost_per_map_chaos = 11;
  e.runs[0].economics.total_invest_chaos = 66;
  const rows = historicalCostRows(s, e);
  expect(rows).toEqual([
    { name: 'Base map + rolling costs', value: null },
    { name: 'Threads', value: null },
    { name: 'Allflame Ember of Flesh', value: 4 },
  ]);
  covens.threads![0].price_each = null;
  expect(historicalCostRows(s, e)).toEqual(rows);
  covens.threads![0].paid = 0;
  covens.threads![0].price_each = null;
  covens.ember!.price_each = null;
  expect(historicalCostRows(s, e)).toEqual([
    { name: 'Base map + rolling costs', value: null },
    { name: 'Threads', value: 0, estimated: true },
    { name: 'Allflame Ember of Flesh', value: null },
  ]);
  expect(rendered(<PrototypeDetail strategy={s} evidence={e} onCopy={() => {}} copyBusy={false} />)).toContain('0c/map');
});
const planner = 'https://atlas.wraeclastledger.com/?v=3.30.0-atlas#';
const withSaving = 'AAAABgAAAgEAbJBxdQAA'; // select Subtle Manipulations
const withoutSaving = 'AAAABgAAAgEABaRxdQAA'; // select its neighbour
it.each([
  [planner + withSaving, 0.2], [planner + withoutSaving, 0],
  [planner + 'AAAABgAAAgABbJBxdQAA', 0], // excluded
  [planner + 'AAAABgAAAwEBbJBskHF1AAA=', null], // selected and excluded
  [planner + withSaving.slice(0, -2), null], [planner + 'bad!', null], [null, null],
  [planner.replace('3.30', '3.29') + withSaving, null],
  [planner.replace('atlas.wraeclastledger.com', 'pathofpathing.com') + withSaving, 0.2],
  [planner.replace('atlas.wraeclastledger.com', 'example.com') + withSaving, null],
] as const)('reads versioned planner allocation %s', (url, expected) => {
  expect(savedThreadSaving(url)).toBe(expected);
});
it('uses the saved tree to budget paid Threads and distinguishes an ambiguous historical remainder', () => {
  const { s, e } = single();
  const rows = (fragment: string, allIn: number) => {
    s.setup.atlas = { url: planner + fragment, points: null, points_max: 150 };
    s.economics.all_in_cost_per_map_chaos = allIn;
    e.runs[0].economics.total_invest_chaos = allIn * 6;
    return historicalCostRows(s, e).slice(0, 2);
  };
  expect(rows(withoutSaving, 15)).toEqual([
    { name: 'Base map + rolling costs', value: 1, estimated: true },
    { name: 'Threads', value: 10, estimated: true },
  ]);
  expect(rows(withSaving, 13)).toEqual([
    { name: 'Base map + rolling costs', value: 1, estimated: true },
    { name: 'Threads', value: 8, estimated: true },
  ]);
  expect(rows(withSaving, 15)).toEqual([
    { name: 'Base map + rolling costs', value: 3, estimated: true },
    { name: 'Threads', value: 8, estimated: true },
  ]);
});
it('covers the complete versioned catalogue and does not reuse labels from a different tree', () => {
  for (const id of [...catalogue.threads, ...catalogue.embers, ...catalogue.orbs]) {
    expect(covensItemName(id)).toMatch(/^[A-Z]/);
  }
  for (const [node, options] of Object.entries(catalogue.choices)) {
    for (const option of options) {
      expect(atlasChoiceLabel(catalogue.tree, Number(node), option)).not.toContain('Unknown');
    }
  }
  expect(atlasChoiceLabel('other-tree', 712, 50999)).toContain('Unknown Atlas node');
});
it('omits the one-run setup disclosure and Atlas choice list', () => {
  const { e, covens } = single();
  covens.atlas = { version: '3.30.0-atlas', choices: [{ node: 712, option: 50999 }] };
  const text = rendered(<CovensEvidence runs={e.runs} />);
  expect(text).not.toContain('Run 1 evidence');
  expect(text).not.toContain('Outside Entities');
  expect(text).not.toContain('Bestiary Thread');
});
it('shows a pooled cost only when every run contributes, preserving saved zeroes', () => {
  const { s, e, r } = single();
  const saved: EvidencePage['runs'][number] = { ...r, ordinal: 2, observed: { ...r.observed, map_count: 2 },
    economics: { ...r.economics, total_invest_chaos: 16 },
    cost_split: { map_and_rolling_chaos: 8, threads_after_savings_chaos: 0 } };
  e.runs.push(saved);
  s.coverage.run_count = 2;
  s.coverage.map_count = 8;
  s.economics.all_in_cost_per_map_chaos = (84 + 16) / 8;
  expect(historicalCostRows(s,e)).toEqual([
    { name: 'Base map + rolling costs', value: 1, estimated: true },
    { name: 'Threads', value: 7.5, estimated: true },
    { name: 'Allflame Ember of Flesh', value: 4 },
  ]);
  r.economics.total_invest_chaos = null;
  expect(historicalCostRows(s,e)).toEqual([
    { name: 'Base map + rolling costs', value: null },
    { name: 'Threads', value: 7.5, estimated: true },
    { name: 'Allflame Ember of Flesh', value: 4 },
  ]);
  r.covens = null;
  expect(historicalCostRows(s,e)[1]).toEqual({ name: 'Threads', value: null });
  delete saved.cost_split;
  saved.covens = null;
  expect(historicalCostRows(s,e).map(row => row.value)).toEqual([null, null]);
});
it('weights Ember quotes by maps and shows a dash when a run has no quote', () => {
  const { s, e, r, covens } = single();
  const other = structuredClone(r);
  other.ordinal = 2;
  other.observed.map_count = 2;
  other.covens!.ember!.price_each = { amount: 8, unit: 'chaos' };
  e.runs.push(other);
  s.coverage.run_count = 2;
  s.coverage.map_count = 8;
  const emberRow = () => historicalCostRows(s, e).at(-1);
  const view = () => rendered(<PrototypeDetail strategy={s} evidence={e} onCopy={() => {}} copyBusy={false} />);
  expect(emberRow()).toEqual({ name: 'Allflame Ember of Flesh', value: 5 });
  covens.ember!.price_each = null;
  expect(emberRow()).toEqual({ name: 'Allflame Ember of Flesh', value: null });
  expect(view()).toContain('Allflame Ember of Flesh—');
  expect(view()).not.toContain('covered maps');
});
