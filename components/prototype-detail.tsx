import { pooledSetup } from '../lib/vendor/pooledSetup';
import {
  recordedDivinePrice,
  displayedMod,
  displayedSetup,
  mapRequirementTiles,
  historicalCostRows,
  matchingSingleRun,
  matchingRuns,
  displayedCosts,
  relativeActivity,
} from '../lib/presentation';
import { StrategyHistory } from './strategy-history';
import type { PublicApi } from '../lib/api';
import { useMemo, type ReactNode } from 'react';
import { pooledLootDivines } from '../lib/pooled-loot';
import { authorLabel } from '../lib/safe-api';
import { PublicAuthor } from './public-author';
import { Copy, ExternalLink, Globe, History } from 'lucide-react';
import { AtlasTreeIcon } from './atlas-tree-icon';
import { Tags, ItemName, LootEvidence, ChiselRows } from './strategy-detail';
import { useDisclosure } from '../lib/disclosures';
import { isSafeStrategyAtlasUrl } from '../lib/vendor/setup-code.js';
import {
  money,
  number,
  signedClass,
  type StrategyDetail,
  type EvidencePage,
} from '../lib/model';
import { setupItemName } from '../lib/artwork';
import { CovensEvidence, EncounterCounts, CovensEnchantRows, OriginatorRow } from './covens-evidence';
import { hasItemizedEmbers, covensItemName, covensPriceLabel } from '../lib/covens-labels';
import { ObservedDelirium } from './observed-delirium';
import { SemanticIcon } from './semantic-icon';

function Section({
  title,
  meta,
  children,
}: {
  title: string;
  meta?: string;
  children: ReactNode;
}) {
  return (
    <section className="wl-section">
      <div className="wl-section-head">
        <h2 className="wl-section-title">{title}</h2>
        {meta && <span className="wl-section-meta">{meta}</span>}
      </div>
      <div className="wl-section-body">{children}</div>
    </section>
  );
}
function Metric({
  title,
  value,
  sign,
}: {
  title: string;
  value: string;
  sign?: number | null;
}) {
  return (
    <div className="wl-metric">
      <span className="wl-metric-label">{title}</span>
      <strong className={`wl-metric-value wl-${signedClass(sign ?? null)}`}>
        {value}
      </strong>
    </div>
  );
}
export default function PrototypeDetail({
  strategy: s,
  onOpenAuthor,
  api,
  onCopy,
  copyBusy,
  evidence,
}: {
  strategy: StrategyDetail;
  onOpenAuthor?: (id: string) => void;
  api?: PublicApi;
  onCopy: (text: string) => void;
  copyBusy: boolean;
  evidence?: EvidencePage | null;
}) {
  const [fullTitle, setFullTitle] = useDisclosure('title');
  const setup = displayedSetup(s, evidence);
  const e = s.economics,
    o = s.observed,
    a = setup.atlas;
  const costPerMap = (value: number | null) =>
    s.league === 'Covens' && value !== null ? `${number(value, 2)}c` : money(value);
  const totalReturn =
    e.historical_net_divines != null && e.historical_invest_divines != null
      ? e.historical_net_divines + e.historical_invest_divines
      : null;
  const date = s.updated_at || s.published_at;
  const price = recordedDivinePrice(s, evidence);
  const costs = displayedCosts(s, evidence);
  const costRows = historicalCostRows(s, evidence);
  const mixedChisels = matchingSingleRun(s,evidence)?.chisel_rows;
  const covens = matchingSingleRun(s, evidence)?.covens;
  const runs = matchingRuns(s, evidence);
  const mixedLoot = useMemo(() => s.loot && price == null ? pooledLootDivines(s.loot, runs) : null,
    [s.loot, price, runs]);
  const pooled = pooledSetup(runs, s.coverage.run_count, s.coverage.map_count);
  const chisel = setupItemName('chisel', setup.chisel),
    astro = setupItemName('astrolabe', setup.astrolabe);
  const deli = setupItemName('delirium', setup.delirium?.type ?? null);
  const hasItems = Boolean(pooled?.items.length || pooled?.purchase || covens?.originator_purchase?.bought ||
    mixedChisels?.length || setup.scarabs.length || chisel || astro || deli || covens?.threads?.length || covens?.ember ||
    covens?.enchants?.length || covens?.deified_maps);
  const itemsByRun = !hasItems && s.league === 'Covens' && (s.coverage.run_count ?? 0) > 1 &&
    runs?.some(run => run.covens?.threads?.length || run.covens?.ember ||
      run.covens?.enchants?.length || run.covens?.deified_maps || run.covens?.originator_purchase?.bought ||
      run.chisel_rows?.length || run.setup.scarabs.length || setupItemName('chisel', run.setup.chisel) || run.setup.delirium?.count_per_map ||
      setupItemName('astrolabe', run.setup.astrolabe));
  const atlasUrl = a?.url && isSafeStrategyAtlasUrl(a.url) ? a.url : null;
  const hasAtlasPoints = a?.points != null || a?.points_max != null;
  const regexRows = [['Run', setup.run_regex], ['Slam', setup.slam_regex],
    ['Potential', s.rare_regexes?.potential], ['Keeper', s.rare_regexes?.keeper]]
    .filter((row): row is [string, string] => Boolean(row[1]?.trim()));
  const renderSummary = (marker: ReactNode) => (
    <>
      <header className="wl-hero">
        <div>
          <Tags tags={s.tags} />
          <h1
            id="detail-title"
            tabIndex={-1}
            className={!fullTitle ? 'clamped-title' : undefined}
          >
            {s.title || 'Untitled strategy'}
          </h1>
          {(s.title?.length || 0) > 100 && (
            <button
              className="text-button"
              aria-expanded={fullTitle}
              onClick={() => setFullTitle(!fullTitle)}
            >
              {fullTitle ? 'Show shorter title' : 'Show full title'}
            </button>
          )}
          <p className="wl-byline">
            {authorLabel(s) && <><PublicAuthor row={s} onOpen={onOpenAuthor} /> ·{' '}</>}
            {number(s.coverage.run_count, 0)} contributed{' '}
            {s.coverage.run_count === 1 ? 'run' : 'runs'}
          </p>
          <p className="wl-expiryline">
            <History size={16} aria-hidden="true" />
            <time
              dateTime={date || undefined}
              title={date || 'Date not recorded'}
            >
              {s.updated_at ? 'Updated' : 'Published'} {relativeActivity(date)}
            </time>{' '}
            · {number(o.map_count, 0)} maps
            {marker && <span className="wl-history-status"> · {marker}</span>}
          </p>
        </div>
        <div className="wl-run-summary">
          <div className="wl-run-summary-line">
            <strong>
              {number(o.map_count, 0)} maps ·{' '}
              <span title={displayedMod(o.mod_average, setup.map_type).title}>
                {displayedMod(o.mod_average, setup.map_type).value} mod
              </span>
            </strong>
          </div>
          <div className="wl-run-summary-line">
            Recorded time{' '}
            <strong>
              {number(
                s.coverage.timed_minutes == null
                  ? null
                  : s.coverage.timed_minutes / 60,
              )}
              h
            </strong>{' '}
            · Div/hr{' '}
            <strong className="wl-run-accent">
              {number(s.coverage.net_divines_per_hour)}
            </strong>
          </div>
          <div className="wl-run-summary-line">
            Timed sample{' '}
            <strong>
              {number(s.coverage.timed_run_count, 0)}{' '}
              {s.coverage.timed_run_count === 1 ? 'run' : 'runs'} /{' '}
              {number(s.coverage.timed_map_count, 0)} maps
            </strong>
          </div>
          <div className="wl-run-summary-line">
            Game data{' '}
            <strong>
              R{number(setup.game_data.revision, 0)} ·{' '}
              {setup.game_data.patch_version || 'Unrecorded'}
            </strong>
            {hasAtlasPoints && <> · Atlas <strong>{number(a?.points, 0)} / {number(a?.points_max, 0)}</strong></>}
          </div>
          <div className="wl-run-summary-line">
            Author mult.{' '}
            <strong className="wl-run-accent">
              {o.multiplier_average == null
                ? 'Unrecorded'
                : `${number(o.multiplier_average, 3)}×`}
            </strong>
            {price != null && (
              <>
                {' '}
                · Divine <strong>{number(price)}c</strong>
              </>
            )}
          </div>
          <div className="wl-run-summary-line">
            Read-only score <strong>{number(s.score, 0)}</strong>
          </div>
        </div>
      </header>
      <div className="wl-metrics">
        <Metric
          title="Net profit"
          value={money(e.historical_net_divines, 'd')}
          sign={e.historical_net_divines}
        />
        <Metric
          title="Total investment"
          value={money(e.historical_invest_divines, 'd')}
        />
        <Metric
          title="Profit / map"
          value={money(e.net_per_map_divines, 'd')}
          sign={e.net_per_map_divines}
        />
        <Metric title="Cost / map" value={costPerMap(e.all_in_cost_per_map_chaos)} />
      </div>
    </>
  );
  return (
    <>
      <p className="wl-breadcrumb">
        <SemanticIcon name="public" size={24} fallback={<Globe size={14} />} /> {s.scope === 'frozen' ? 'Frozen strategy' : 'Public strategy'} ·{' '}
        {s.league || 'League not recorded'} · Revision {number(s.revision, 0)}
      </p>
      <StrategyHistory key={JSON.stringify([s.id, s.scope, s.revision, s.read_version])} strategy={s} api={api}>
        {renderSummary}
      </StrategyHistory>
      {s.loot && <Section title="Loot breakdown" meta={price != null ? `Authored Divine price: ${number(price)}c` : 'Authored historical values'}>
        <LootEvidence
          loot={s.loot}
          divinePrice={price}
          mixedLoot={mixedLoot}
          priceInHeader
          returnValue={
            totalReturn == null ? undefined : money(totalReturn, 'd')
          }
        />
      </Section>}
      <Section title="Strategy setup" meta="Authored values">
        <div className="wl-setup-columns">
          {(hasItems || itemsByRun) && <div className="wl-setup-pane">
            <span className="wl-field-label">{s.league === 'Covens'
              ? pooled ? 'Map investment · average prices' : 'Map setup'
              : 'Scarabs and map setup'}</span>
            {(['thread', 'enchant'] as const).map(kind => {
              const items = pooled?.items.filter(row => row.kind === kind);
              if (!items?.length) return null;
              return <div key={kind} className={kind === 'thread' ? 'wl-thread-prices' : undefined}>
                {kind === 'enchant' && <span className="wl-field-label">Enchant</span>}
                {items.map(row => <div className="wl-setup-line" key={row.key}>
                  <ItemName name={covensItemName(row.id)} threadFallback={kind === 'thread'}>{row.quantity && ' ' + row.quantity}{row.coverage}</ItemName>
                  <strong>{row.price == null ? 'Price unknown' : number(row.price, 2) + 'c each'}</strong>
                </div>)}
              </div>;
            })}
            {!!covens?.threads?.length && <div className="wl-thread-prices">{matchingSingleRun(s, evidence)?.thread_cost_corrected && <span className="wl-field-label">Original Thread slot prices</span>}
            {covens.threads.map(slot => {
              return <div className="wl-setup-line" key={slot.slot}>
                <ItemName name={covensItemName(slot.id)} threadFallback> ×{slot.paid}{slot.granted > 0 && ` · ${slot.granted} granted`}</ItemName>
                <strong>{slot.paused ? 'Paused' : slot.paid === 0 ? '0c/map' : slot.price_each
                  ? `${covensPriceLabel(slot.price_each)} each` : 'Price unknown'}</strong>
              </div>;
            })}
            </div>}
            {covens && <CovensEnchantRows covens={covens} maps={s.coverage.map_count} />}
            {covens?.ember && !hasItemizedEmbers(covens) && (
              <div className="wl-setup-line">
                <ItemName name={covensItemName(covens.ember.id)} />
                <strong>{covens.ember.price_each
                  ? `${money(covens.ember.price_each.amount, covens.ember.price_each.unit === 'divine' ? 'd' : 'c')} each`
                  : 'Price unknown'}</strong>
              </div>
            )}
            {setup.scarabs.map((item, i) => (
              <div className={`wl-setup-line${i === setup.scarabs.length - 1 && (chisel || deli || astro) ? ' setup-scarabs-end' : ''}`} key={i}>
                <ItemName name={typeof item === 'string' ? item : item.name} />
                {typeof item !== 'string' && (
                  <strong>{money(item.price_each_chaos)}</strong>
                )}
              </div>
            ))}
            {(mixedChisels?.length || chisel || deli || astro) && <div className="setup-additional-items">
            <ChiselRows rows={mixedChisels}/>
            {chisel && (
              <div className="wl-setup-line">
                <ItemName name={chisel} />
                {costs?.chisel && (
                  <strong>{money(costs.chisel.price_each_chaos)}</strong>
                )}
              </div>
            )}
            {deli && (
              <div className="wl-setup-line">
                <ItemName name={deli} />
                <strong>{number(setup.delirium?.count_per_map)} / map
                  {costs?.delirium && <> · {money(costs.delirium.price_each_chaos)} each</>}
                </strong>
              </div>
            )}
            {astro && (
              <div className="wl-setup-line">
                <ItemName name={astro} />
                {costs?.astrolabe && (
                  <strong>
                    {number(costs.astrolabe.count)} ×{' '}
                    {money(costs.astrolabe.price_each_chaos)} each
                  </strong>
                )}
              </div>
            )}
            </div>}
            {(pooled?.purchase || covens?.originator_purchase?.bought) ? <div>
              <span className="wl-field-label">Map crafting</span>
              <OriginatorRow purchase={pooled?.purchase ?? covens?.originator_purchase} mode="setup" coverage={pooled?.purchaseCoverage} />
            </div> : null}
            {itemsByRun && <p className="wl-note">See the available item setup for each run below.</p>}
          </div>}
          <div className="wl-setup-pane">
            <span className="wl-field-label">Cost breakdown / map</span>
            {costRows.length ? (
              costRows.map((row) => (
                <div className="wl-setup-line" key={row.name}>
                  <span>{row.name}</span>
                  <strong title={row.estimated ? 'Reconstructed from recorded run prices' : undefined}>{row.estimated && '≈'}{costPerMap(row.value)}</strong>
                </div>
              ))
            ) : (
              <div className="wl-setup-line">
                <span>Recorded recurring costs</span>
                <strong>{money(e.recurring_cost_per_map_chaos)}</strong>
              </div>
            )}
            <div className="wl-setup-line">
              <span>All-in</span>
              <strong>{costPerMap(e.all_in_cost_per_map_chaos)}</strong>
            </div>
            {s.league !== 'Covens' && <p className="footnote">Historical prices. Base map and rolling costs remain combined.</p>}
          </div>
          <div className="wl-setup-pane">
            <div className="wl-averages-heading">
              <span className="wl-field-label">Map averages{s.coverage.map_count != null &&
                ` · ${number(s.coverage.map_count, 0)} ${s.coverage.map_count === 1 ? 'map' : 'maps'}`}</span>
              <span className="wl-field-label">{setup.map_type ?? 'Map type not recorded'} ·{' '}
                {setup.group_play === false ? 'Party 1' : setup.party_size != null ? `Party ${number(setup.party_size, 0)}`
                  : setup.group_play ? 'Group' : 'Party not recorded'}</span>
            </div>
            <ObservedDelirium strategy={s} evidence={evidence} />
            <div className="wl-requirements">
              {mapRequirementTiles(o, s.league, runs).map(([title, value]) => (
                <div className="wl-requirement" key={title}>
                  <span>{title}</span>
                  <strong>{number(value)}%</strong>
                </div>
              ))}
              {s.league === 'Covens' && runs && <EncounterCounts runs={runs} />}
            </div>
            {(atlasUrl || hasAtlasPoints) && <div className="wl-atlas-row">
              <span className="wl-atlas-summary">
                <AtlasTreeIcon className="wl-atlas-icon" />
                <span className="wl-atlas-copy">
                  <span className="wl-atlas-label">Atlas tree</span>
                  {hasAtlasPoints && <span className="wl-atlas-points">
                    {number(a?.points, 0)} / {number(a?.points_max, 0)} points
                  </span>}
                </span>
              </span>
              {atlasUrl && (
                <a
                  className="wl-action wl-atlas-button"
                  href={atlasUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Atlas Tree <ExternalLink size={13} />
                </a>
              )}
            </div>}
          </div>
        </div>
        {s.league === 'Covens' && runs && <CovensEvidence runs={runs} withinSetup />}
      </Section>
      {regexRows.length > 0 && <Section title="Map regex">
        {regexRows.map(([name, text]) => (
          <div className="wl-regex" key={name}>
            <span className="wl-regex-label">{name}</span>
            <code>{text}</code>
            <button
              className="wl-icon-action"
              aria-label={`Copy ${name} regex`}
              disabled={copyBusy}
              onClick={() => onCopy(text)}
            >
              <Copy size={14} />
            </button>
          </div>
        ))}
      </Section>}
      {s.notes?.trim() && <Section title="Author notes">
        <p className="wl-note">{s.notes}</p>
      </Section>}
    </>
  );
}
