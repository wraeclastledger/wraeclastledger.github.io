import type { EvidenceRun } from '../lib/model';
import { summarizeCovens } from '../lib/covens-summary';
import { hasItemizedEmbers, covensItemName, covensPriceLabel } from '../lib/covens-labels';
import { ItemName } from './strategy-detail';
import type { CovensFields } from '../lib/vendor/covens-reader.mjs';

const number = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
function Delirium({ data }: { data: NonNullable<CovensFields['delirium']> }) {
  const level = (v: number) => `${data.resolution === 'bands' && v ? `${v - 9}–` : ''}${v}%`;
  const maps = (n: number) => `${n} ${n === 1 ? 'map' : 'maps'}`;
  const reward = (name: string) => name.replace(/\b\w/g, c => c.toUpperCase());
  return <div><h3>Delirium</h3>
    {data.pairs?.map(([v, name, count]) => <p key={v + name}>{level(v)} · {reward(name)} · {maps(count)}</p>)}
    {data.levels.map(([v, count]) => {
      const paired = data.pairs?.reduce((n, row) => row[0] === v ? n + row[2] : n, 0) ?? 0;
      return count > paired && <p key={v}>{level(v)} · {maps(count - paired)}</p>;
    })}
    {!data.pairs?.length && data.rewards.length > 0 && <p>Reward tracks: {data.rewards.map(([name,n]) => `${reward(name)} ×${n}`).join(' · ')}</p>}
  </div>;
}
function spendLabel(spend: number, incomplete: boolean) {
  if (incomplete && spend === 0) return 'cost unknown';
  return `${incomplete ? 'at least ' : ''}${number.format(spend)}c`;
}
export function CovensEvidence({ runs }: { runs: EvidenceRun[] }) {
  const summary = summarizeCovens(runs);
  if (!summary) return null;
  const counts = Object.entries(summary.confirmed).filter(([,count]) => count > 0);
  const maps = (n: number) => `${number.format(n)} ${n === 1 ? 'map' : 'maps'}`;
  return <section className="section">
    <h2>Covens map evidence</h2>
    {counts.length > 0 && <section aria-label="Confirmed encounters">
      <h3>Confirmed encounters</h3>
      <ul>{counts.map(([id,count]) => <li key={id}>{id[0].toUpperCase() + id.slice(1)} · {count}/{maps(summary.readable)}</li>)}</ul>
    </section>}
    {summary.unknown > 0 && <p>Encounter data unavailable for {maps(summary.unknown)}.</p>}
    {summary.unknownMapTotals > 0 && <p>Encounter map count unavailable for {summary.unknownMapTotals} {summary.unknownMapTotals === 1 ? 'run' : 'runs'}.</p>}
    {summary.orbRows.length > 0 && <section aria-label="Delirium Orbs">
      <h3>Delirium Orbs</h3>
      {summary.orbRows.length > 0 && <ul>{summary.orbRows.map(row =>
        <li key={row.id}>{covensItemName(row.id)} ×{number.format(row.used)} · {spendLabel(row.spend, row.missingPrice)}</li>
      )}</ul>}
      {(summary.orbRows.length > 1 || (summary.knownOrbSpend > 0 && summary.unknownOrbRuns > 0 && !summary.orbRows[0].missingPrice)) && <p>Total · {spendLabel(summary.knownOrbSpend, summary.unknownOrbRuns > 0)}</p>}
    </section>}
    {runs.length === 1 && runs[0].covens?.delirium && <Delirium data={runs[0].covens.delirium} />}
  </section>;
}
export function CovensEnchantRows({ covens, maps }: { covens: CovensFields; maps: number | null }) {
  const rows = covens.enchants ?? (covens.deified_maps ? [{ id:'divine-vessel', used:covens.deified_maps, price_each:null }] : []);
  return <>{rows.map(row => <div className="wl-setup-line" key={row.id}>
    <ItemName name={covensItemName(row.id)}>{maps && row.used < maps ? ' · '+row.used+'/'+maps+' maps' : ''}</ItemName>
    <strong>{covensPriceLabel(row.price_each)}{row.price_each && ' each'}</strong>
  </div>)}</>;
}
export function CovensRunSetup({ covens, maps }: { covens: CovensFields; maps: number | null }) {
  return <>
      {!!covens.threads?.length && <strong>Original Thread slot prices</strong>}
      {covens.threads?.map(t => <p key={t.slot}>Slot {t.slot} · <ItemName name={covensItemName(t.id)} threadFallback /> ×{t.paid}
        {t.granted > 0 && ` · ${t.granted} granted`} · {covensPriceLabel(t.price_each)}{t.price_each && ' each'}{t.paused && ' · paused'}</p>)}
      <CovensEnchantRows covens={covens} maps={maps} />
      {covens.ember && !hasItemizedEmbers(covens) && <p>Ember · <ItemName name={covensItemName(covens.ember.id)} /> · {covensPriceLabel(covens.ember.price_each)}</p>}
  </>;
}
