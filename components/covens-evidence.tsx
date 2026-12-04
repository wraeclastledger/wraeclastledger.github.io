import { encounterRollDetail } from '../lib/vendor/encounterRolls';
import { useId } from 'react';
import { originatorPurchaseLabel } from '../lib/vendor/originatorPurchase';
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
export function EncounterCounts({ runs }: { runs: EvidenceRun[] }) {
  const groupName = useId();
  const summary = summarizeCovens(runs);
  if (!summary?.readable) return null;
  const counts = Object.entries(summary.confirmed).filter(([, count]) => count > 0)
    .sort(([, a], [, b]) => b - a);
  if (!counts.length) return null;
  const maps = summary.readable;
  return <section className="wl-requirement wl-encounters" aria-label="Confirmed encounters">
    {counts.map(([id, count]) => {
      const name = id[0].toUpperCase() + id.slice(1);
      const rolls = encounterRollDetail(runs.map(run => run.covens?.encounters?.rolls), id);
      const recordedMaps = `${number.format(count)} of ${number.format(maps)} ${maps === 1 ? 'map' : 'maps'}`;
      const percent = `${(100 * count / maps).toFixed(1)}%`;
      return <details key={id} name={groupName} className="wl-encounter-stat">
        <summary aria-label={`${name} confirmed on ${recordedMaps} (${percent}).`}
          onKeyDown={event => {
            if (event.key === 'Escape') {
              event.currentTarget.closest('details')?.removeAttribute('open');
              event.currentTarget.blur();
            }
          }}>
          <span>{name}</span><strong>{number.format(count)}</strong>
          <progress value={count} max={maps} aria-hidden="true" />
        </summary>
        <div className="wl-encounter-tip">
          <div className="wl-encounter-tip-head"><b>{name}</b><b>{percent}</b></div>
          <div>Confirmed on {recordedMaps}</div>
          {rolls && <>
            <table className="wl-encounter-rolls"><thead><tr><th>Roll</th><th>Maps</th></tr></thead>
              <tbody>{rolls.rows.map(row => <tr key={row.label}><td>{row.label}</td><td>{row.maps}</td></tr>)}</tbody>
            </table>
            {rolls.covered < count && <div>Recorded in {rolls.covered} of {count} maps.</div>}
          </>}
        </div>
      </details>;
    })}
    {summary.unknown > 0 && !summary.unknownMapTotals && <small>Encounters recorded on {maps} of {maps + summary.unknown} maps.</small>}
    {summary.unknownMapTotals > 0 && <small>Encounter map count unavailable for {summary.unknownMapTotals} {summary.unknownMapTotals === 1 ? 'run' : 'runs'}.</small>}
  </section>;
}

export function CovensEvidence({ runs, withinSetup = false }: { runs: EvidenceRun[]; withinSetup?: boolean }) {
  const summary = summarizeCovens(runs);
  if (!summary) return null;
  const counts = withinSetup ? [] : Object.entries(summary.confirmed).filter(([,count]) => count > 0);
  const maps = (n: number) => `${number.format(n)} ${n === 1 ? 'map' : 'maps'}`;
  const delirium = runs.length === 1 ? runs[0].covens?.delirium : null;
  const showDelirium = delirium && (delirium.levels.length || delirium.rewards.length || delirium.pairs?.length);
  if (!counts.length && !summary.orbRows.length && !showDelirium) return null;
  return <section className={withinSetup ? undefined : "section"}>
    {!withinSetup && <h2>Covens map evidence</h2>}
    {counts.length > 0 && <section aria-label="Confirmed encounters">
      <h3>Confirmed encounters</h3>
      <ul>{counts.map(([id,count]) => <li key={id}>{id[0].toUpperCase() + id.slice(1)} · {count}/{maps(summary.readable)}</li>)}</ul>
    </section>}
    {counts.length > 0 && summary.unknown > 0 && !summary.unknownMapTotals && <p>Encounters recorded on {number.format(summary.readable)} of {maps(summary.readable + summary.unknown)}.</p>}
    {counts.length > 0 && summary.unknownMapTotals > 0 && <p>Encounter map count unavailable for {summary.unknownMapTotals} {summary.unknownMapTotals === 1 ? 'run' : 'runs'}.</p>}
    {summary.orbRows.length > 0 && <section aria-label="Delirium Orbs">
      <h3>Delirium Orbs</h3>
      {summary.orbRows.length > 0 && <ul>{summary.orbRows.map(row =>
        <li key={row.id}>{covensItemName(row.id)} ×{number.format(row.used)} · {spendLabel(row.spend, row.missingPrice)}</li>
      )}</ul>}
      {(summary.orbRows.length > 1 || (summary.knownOrbSpend > 0 && summary.unknownOrbRuns > 0 && !summary.orbRows[0].missingPrice)) && <p>Total · {spendLabel(summary.knownOrbSpend, summary.unknownOrbRuns > 0)}</p>}
    </section>}
    {Boolean(showDelirium) && delirium && <Delirium data={delirium} />}
  </section>;
}
export function CovensEnchantRows({ covens, maps }: { covens: CovensFields; maps: number | null }) {
  const rows = covens.enchants ?? (covens.deified_maps ? [{ id:'divine-vessel', used:covens.deified_maps, price_each:null }] : []);
  return <>{rows.map(row => <div className="wl-setup-line" key={row.id}>
    <ItemName name={covensItemName(row.id)}>{maps && row.used < maps ? ' · '+row.used+'/'+maps+' maps' : ''}</ItemName>
    <strong>{covensPriceLabel(row.price_each)}{row.price_each && ' each'}</strong>
  </div>)}</>;
}
export function OriginatorRow({ purchase, mode, coverage }: { purchase: CovensFields['originator_purchase']; mode: 'setup' | 'run'; coverage?: string }) {
  if (!purchase?.bought) return null;
  return <div className="wl-setup-line"><ItemName name="Originator's Exalted Orb" /><strong>{originatorPurchaseLabel(purchase, mode)}{coverage}</strong></div>;
}
export function CovensRunSetup({ covens, maps, corrected }: { covens: CovensFields; maps: number | null; corrected?: boolean }) {
  return <>
      {!!covens.threads?.length && <div className="wl-thread-prices">
        {corrected && <span className="wl-field-label">Original Thread slot prices</span>}
        {covens.threads.map(t => <div className="wl-setup-line" key={t.slot}>
          <ItemName name={covensItemName(t.id)} threadFallback />
          <strong>×{t.paid}{t.granted > 0 && ` · ${t.granted} granted`} · {covensPriceLabel(t.price_each)}{t.price_each && ' each'}{t.paused && ' · paused'}</strong>
        </div>)}
      </div>}
      {covens.orbs?.filter(o=>o.used>0).map(o=><div className="wl-setup-line" key={o.id}>
        <ItemName name={covensItemName(o.id)} /><strong>{number.format(o.used)} used · {covensPriceLabel(o.price_each)}{o.price_each && ' each'}</strong>
      </div>)}
      <CovensEnchantRows covens={covens} maps={maps} />
      <OriginatorRow purchase={covens.originator_purchase} mode="run" />
      {covens.ember && !hasItemizedEmbers(covens) && <div className="wl-setup-line"><ItemName name={covensItemName(covens.ember.id)} /><strong>{covensPriceLabel(covens.ember.price_each)}{covens.ember.price_each && ' each'}</strong></div>}
  </>;
}
