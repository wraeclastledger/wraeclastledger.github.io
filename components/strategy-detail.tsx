import { covensCostRows } from '../lib/presentation';
import type { pooledLootDivines } from '../lib/pooled-loot';
import {
  artwork,
  lootArtwork,
  JANUS_PORTRAIT,
  setupItemName,
  categoryRepresentatives,
} from '../lib/artwork';

import { Table } from './ui/table';
import { SemanticIcon } from './semantic-icon';

import { useState, type ReactNode } from 'react';

import { useDisclosure } from '../lib/disclosures';

import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from './ui/popover';

import {
  PackageOpen,
  Coins,
  Ticket,
  Shapes,
  Bug,
  Puzzle,
  Spool,
  Boxes,
  Shield,
  Swords,
  FlaskConical,
  Gem,
  Diamond,
  ChevronRight,
} from 'lucide-react';


import {
  label,
  money,
  number,
  signedClass,
  type EvidenceRun,
  type Loot,
  type Setup,
} from '../lib/model';

export function Tags({
  tags,

  compact = false,

  title = 'Strategy',
}: {
  tags: string[];

  compact?: boolean;

  title?: string;
}) {
  const visible = compact ? tags.slice(0, 5) : tags;

  return (
    <span className={`tags${compact ? ' tags-compact' : ''}`}>
      {visible.map((tag) => (
        <span key={tag} className="tag" title={label(tag)}>
          {label(tag)}
        </span>
      ))}

      {compact && tags.length > 5 && (
        <Popover>
          <PopoverTrigger
            className="tags-more"

            aria-label={`Show ${tags.length - 5} more tags for ${title}`}
          >
            +{tags.length - 5} more
          </PopoverTrigger>

          <PopoverContent className="tag-popover" side="top" align="center" sideOffset={6}
            initialFocus={false}
            aria-label={`More tags for ${title}`}>
            <Tags tags={tags.slice(5)} />
          </PopoverContent>
        </Popover>
      )}
    </span>
  );
}

export function Stat({
  title,

  value,

  className = '',

  note,
}: {
  title: string;

  value: string;

  className?: string;

  note?: string;
}) {
  return (
    <div className="stat">
      <span>{title}</span>

      <strong className={className}>{value}</strong>

      {note && <small>{note}</small>}
    </div>
  );
}

export function ChiselRows({rows}: {rows: EvidenceRun['chisel_rows']}) {
  return rows?.map(row => (
    <div className="wl-setup-line" key={row.name}>
      <ItemName name={setupItemName('chisel',row.name)!}> · {row.maps} maps × {row.price}c{row.split ? ' (split)' : ''}</ItemName>
      <strong>{money(row.price * row.maps / (row.split ? 2 : 1))}</strong>
    </div>
  ));
}

export function ItemName({
  name,
  identity,
  children,
  threadFallback = false,
}: {
  name: string;
  identity?: { kind: string; base?: string | null; chart?: string | null; member?: string } | null;
  children?: ReactNode;
  threadFallback?: boolean;
}) {
  const url = lootArtwork(name, identity);

  const [failed, setFailed] = useState<string | null>(null);

  return (
    <span className="item-name">
      {url && failed !== url ? (
        <img
          src={url}

          width="28"

          height="28"

          loading="lazy"

          referrerPolicy="no-referrer"

          alt=""
          title={url === JANUS_PORTRAIT ? 'Janus Perandus — Syndicate reward source' : undefined}

          onError={() => setFailed(url)}
        />
      ) : threadFallback ? (
        <SemanticIcon name="thread" size={28} fallback={null} />
      ) : (
        <span className="item-artwork-fallback" title="No verified artwork for this item identity">
          <PackageOpen size={18} aria-label="No verified item artwork" />
        </span>
      )}

      <span>{name}{children}</span>
    </span>
  );
}

function unitPrice(value: number | null) {
  return value == null ? '—' : number(value, 20) + 'c';
}

function SetupItems({
  setup,
  costs,
}: {
  setup: Setup;
  costs?: EvidenceRun['cost_breakdown'];
}) {
  return (
    <>
      <div className="setup-line">
        <span>Map type</span>

        <strong>{setup.map_type || 'Not recorded'}</strong>
      </div>

      <div className="setup-line">
        <span>Party</span>

        <strong>
          {setup.group_play === false
            ? 'Solo'
            : setup.group_play === true
              ? `Group · ${number(setup.party_size, 0)} players`
              : 'Not recorded'}
        </strong>
      </div>

      {setup.scarabs.map((s, i) => {
        const name = typeof s === 'string' ? s : s.name;

        return (
          <div className={`setup-line${i === setup.scarabs.length - 1 ? ' setup-scarabs-end' : ''}`} key={i}>
            <ItemName name={name} />

            {typeof s !== 'string' && (
              <strong>{money(s.price_each_chaos)}</strong>
            )}
          </div>
        );
      })}

      <div className="setup-additional-items">
      {setupItemName('chisel', setup.chisel) && <div className="setup-line">
        <ItemName name={setupItemName('chisel', setup.chisel)!} />
        {costs?.chisel && <strong>{money(costs.chisel.price_each_chaos)} each</strong>}
      </div>}

      {setup.delirium?.type && setup.delirium.count_per_map != null && setup.delirium.count_per_map > 0 && (
        <div className="setup-line">
          <span>Configured Delirium Orbs</span>

          <strong>
            <ItemName
              name={
                setupItemName('delirium', setup.delirium.type) || 'Not recorded'
              }
            />{' '}
            · {number(setup.delirium.count_per_map)} / map
            {costs?.delirium && (
              <> · {unitPrice(costs.delirium.price_each_chaos)} each</>
            )}
          </strong>
        </div>
      )}

      {setup.astrolabe && (
        <div className="setup-line">
          <span>Astrolabe</span>

          <strong>
            <ItemName name={setupItemName('astrolabe', setup.astrolabe)!} />
            {costs?.astrolabe && (
              <>
                {' '}
                · {number(costs.astrolabe.count)} ×{' '}
                {unitPrice(costs.astrolabe.price_each_chaos)} each
              </>
            )}
          </strong>
        </div>
      )}
      </div>
    </>
  );
}

function CategoryArtwork({
  category,
  fallback,
}: {
  category: string;
  fallback: React.ReactNode;
}) {
  const url = artwork(Object.hasOwn(categoryRepresentatives, category)
    ? categoryRepresentatives[category] : '');
  const [failed, setFailed] = useState<string | null>(null);
  if (category === 'Threads') return <SemanticIcon name="thread" size={32} fallback={fallback} />;
  if (category === 'League' || category === 'Other') {
    return <SemanticIcon name={category === 'League' ? 'loot_league' : 'loot_other'} size={32} fallback={fallback} />;
  }
  return url && failed !== url ? (
    <img
      src={url}
      alt=""
      width="25"
      height="25"
      loading="lazy"
      referrerPolicy="no-referrer"
      style={{ objectFit: 'contain' }}
      onError={() => setFailed(url)}
    />
  ) : (
    fallback
  );
}

export function LootEvidence({
  loot,

  disclosureKey = 'pooled',

  returnValue,
  divinePrice = null,
  mixedLoot = null,
  priceInHeader = false,
}: {
  loot: Loot | null;

  disclosureKey?: string;

  returnValue?: string;
  divinePrice?: number | null;
  mixedLoot?: ReturnType<typeof pooledLootDivines>;
  priceInHeader?: boolean;
}) {
  const [expanded, setExpanded] = useDisclosure(disclosureKey);
  const [divines, setDivines] = useDisclosure(disclosureKey + '-divines');
  const rate =
    typeof divinePrice === 'number' &&
    Number.isFinite(divinePrice) &&
    divinePrice > 0
      ? divinePrice
      : null;
  const canConvert = rate != null || mixedLoot != null;
  const mixedCaption = 'Divines use each run’s recorded price. Inspect individual runs for their rates.';
  const displayedDivines = divines && canConvert;
  const lootMoney = (value: number | null | undefined, converted?: number | null) =>
    displayedDivines ? money(rate && value != null ? value / rate : converted, 'd') : money(value);

  const categoryTotal =
    loot?.categories.reduce((sum, c) => sum + c.value_chaos, 0) || 0;
  const shareTotal = displayedDivines && mixedLoot ? mixedLoot.total : categoryTotal;
  const share = (category: Loot['categories'][number]) =>
    (displayedDivines && mixedLoot ? mixedLoot.categories.get(category.category)! : category.value_chaos) / shareTotal;

  const proportions =
    Number.isFinite(categoryTotal) &&
    shareTotal > 0 &&
    !!loot?.categories.every((c) => c.value_chaos >= 0);

  const categoryIcons = {
    Currency: Coins,
    'Divination Cards': Ticket,
    'Divination cards': Ticket,
    League: Shapes,
    Scarabs: Bug,
    Fragments: Puzzle,
    Threads: Spool,
    Other: Boxes,
    'Unique Armour': Shield,
    'Unique Armours': Shield,
    Beasts: Bug,
    Deliriums: Shapes,
    'Unique Weapons': Swords,
    'Unique Flasks': FlaskConical,
    'Unique Accessories': Gem,
    'Unique Jewels': Diamond,
  };

  if (!loot) return null;

  return (
    <div className="loot">
      <div className="loot-overview">
        <div>
          {returnValue && <small className="loot-return-label">Return</small>}
          <strong className="loot-total">
            {returnValue || 'Recorded loot'}
          </strong>
          <small>
            Historical authored values ·{' '}
            {loot.has_baseline
              ? 'Baseline and Return recorded'
              : 'No baseline recorded'}
          </small>
        </div>

        <div className="loot-tools">
          <div className="loot-units">
            <fieldset aria-label="Loot value unit">
              <button
                aria-pressed={!displayedDivines}
                onClick={() => setDivines(false)}
              >
                Chaos
              </button>
              <button
                aria-pressed={displayedDivines}
                disabled={!canConvert}
                title={
                  rate
                    ? `Recorded Divine price: ${rate}c`
                    : mixedLoot ? mixedCaption : 'A common recorded Divine price is unavailable. Individual runs use their own recorded price.'
                }
                onClick={() => setDivines(true)}
              >
                Divines
              </button>
            </fieldset>
            {(!priceInHeader || !rate) && <small>
              {rate
                ? `Authored Divine price: ${number(rate)}c`
                : mixedLoot ? mixedCaption : 'No common recorded Divine price; inspect individual runs for their rates.'}
            </small>}
          </div>
          <div className="loot-badges">
            <span>{loot.rows.length} item rows</span>
            <span>Manual additions {lootMoney(loot.manual_total_chaos, mixedLoot?.summary('manual_total_chaos'))}</span>
          </div>
        </div>
      </div>

      {proportions && (
        <div className="loot-bar" aria-hidden="true">
          {loot.categories.map((c, i) => (
            <span
              key={c.category}
              style={{
                width: `${share(c) * 100}%`,
                background: [
                  '#dc921f',
                  '#727b86',
                  '#279a77',
                  '#2693a0',
                  '#4e82cb',
                  '#8a5fba',
                ][i % 6],
              }}
            />
          ))}
        </div>
      )}

      <div className="category-grid">
        {loot.categories.map((c) => {
          const Icon = Object.hasOwn(categoryIcons, c.category)
            ? categoryIcons[c.category as keyof typeof categoryIcons]
            : PackageOpen;

          return (
            <div key={c.category} className="loot-category">
              <span className="category-name" title={c.category}>
                {c.category === 'Unique Accessories'
                  ? 'Unique Jewellery'
                  : c.category}
              </span>
              <div className="category-core">
                <span className={`category-icon${['League', 'Other', 'Threads'].includes(c.category) ? ' semantic-category-icon' : ''}`}>
                  <CategoryArtwork
                    category={c.category}
                    fallback={<Icon size={17} />}
                  />
                </span>
                <div>
                  <strong className={signedClass(c.value_chaos)}>
                    {lootMoney(c.value_chaos, mixedLoot?.categories.get(c.category))}
                  </strong>
                  <strong className="category-value-width" aria-hidden="true">
                    {money(c.value_chaos)}
                  </strong>
                  {canConvert && (
                    <strong className="category-value-width" aria-hidden="true">
                      {money(rate ? c.value_chaos / rate : mixedLoot?.categories.get(c.category), 'd')}
                    </strong>
                  )}
                  {proportions && (
                    <small>
                      {number(share(c) * 100)}%
                    </small>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="summary-line">
        <span>Recorded category total {lootMoney(categoryTotal, mixedLoot?.total)}</span>
        {loot.version === 3 && <span>Mixed profit methods · older runs include stash price changes.</span>}
        <span>Inventory flow {lootMoney(loot.inventory_flow_chaos, mixedLoot?.summary('inventory_flow_chaos'))}</span>

        <span>
          {loot.version === 2 ? 'Market change outside profit' : 'Market revaluation'} {lootMoney(loot.market_revaluation_chaos, mixedLoot?.summary('market_revaluation_chaos'))}
        </span>

        <span>Manual additions {lootMoney(loot.manual_total_chaos, mixedLoot?.summary('manual_total_chaos'))}</span>
      </div>

      <button
        className="text-button"

        aria-expanded={expanded}

        onClick={() => setExpanded(!expanded)}
      >
        <ChevronRight
          size={14}
          style={{ transform: expanded ? 'rotate(90deg)' : undefined }}
        />
        {expanded ? 'Hide' : 'Show'} item breakdown ({loot.rows.length} rows)
      </button>

      {expanded && (
        <div className="table-scroll">
          <Table className="loot-table">
            <caption className="sr-only">
              Contributed loot items and authored values
            </caption>

            <colgroup>
              <col style={{ width: '52%' }} />
              <col style={{ width: '22%' }} />
              <col style={{ width: '13%' }} />
              <col style={{ width: '13%' }} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Item</th>

                <th scope="col">Source</th>

                <th scope="col">Quantity</th>

                <th scope="col">Value</th>
              </tr>
            </thead>

            <tbody>
              {loot.rows.map((r, i) => (
                <tr key={i}>
                  <td>
                    <ItemName name={r.name} identity={r.identity} />

                    {r.identity?.memory_strands != null && (
                      <small>{r.identity.memory_strands} Memory Strands</small>
                    )}

                    {r.note && <small>{r.note}</small>}

                    {r.valuation && (
                      <small>
                        Revaluation proof:{' '}
                        {number(r.valuation.baseline_quantity)} →{' '}
                        {number(r.valuation.current_quantity)} items;{' '}
                        {lootMoney(r.valuation.baseline_value_chaos, mixedLoot?.rows[i]?.baseline)} →{' '}
                        {lootMoney(r.valuation.current_value_chaos, mixedLoot?.rows[i]?.current)}
                      </small>
                    )}
                  </td>

                  <td>{r.source === 'manual' ? 'Manual addition' : 'CSV'}</td>

                  <td>{number(r.quantity)}</td>

                  <td className={signedClass(r.value_chaos)}>
                    {lootMoney(r.value_chaos, mixedLoot?.rows[i]?.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}

      <p className="footnote">
        Omitted CSV rows: {number(loot.omitted_csv_rows, 0)} (
        {lootMoney(loot.omitted_csv_value_chaos, mixedLoot?.omittedCsv)}). Omitted manual rows:{' '}
        {number(loot.omitted_manual_rows, 0)} (
        {lootMoney(loot.omitted_manual_value_chaos, mixedLoot?.omittedManual)}).
      </p>
    </div>
  );
}

export function RunEvidence({ run, children }: { run: EvidenceRun; children?: React.ReactNode }) {
  const e = run.economics;
  const maps = run.observed.map_count;
  const allIn = maps && e.total_invest_chaos !== null ? e.total_invest_chaos / maps : null;
  const rows = run.covens && maps ? covensCostRows({ coverage: { map_count: maps },
    economics: { all_in_cost_per_map_chaos: allIn }, setup: run.setup }, [run]) : null;

  const [expanded, setExpanded] = useDisclosure(`run-${run.ordinal}`);

  return (
    <details
      className="run"

      open={expanded}

      onToggle={(event) => {
        if (event.currentTarget.open !== expanded)
          setExpanded(event.currentTarget.open);
      }}
    >
      <summary>
        Run {run.ordinal}
        <span>Contributed {run.contributed_on || 'date unavailable'}</span>
        <strong className={signedClass(e.net_profit_chaos)}>
          Net profit · {money(e.net_profit_chaos)}
        </strong>
      </summary>

      <div className="run-body">
        <p className="footnote">
          Contribution date is the server acceptance date in UTC, not the date this run was played.
        </p>

        <div className="stats">
          <Stat title="Maps" value={number(run.observed.map_count, 0)} />

          <Stat title="Investment" value={money(e.total_invest_chaos)} />

          <Stat
            title="Net profit"

            value={money(e.net_profit_chaos)}

            className={signedClass(e.net_profit_chaos)}
          />

          <Stat title="Divine snapshot" value={money(e.divine_price_chaos)} />
          <Stat title="Minutes" value={number(run.timing.reported_minutes)} />
        </div>

        <div className="detail-grid">
          <section className="section">
            <h3>Contributed setup</h3>

            <SetupItems setup={run.setup} costs={run.cost_breakdown} />
            <ChiselRows rows={run.chisel_rows}/>
            {children}

            <p className="footnote">
              Game data {number(run.setup.game_data.revision, 0)} ·{' '}
              {run.setup.game_data.patch_version || 'patch not recorded'}
            </p>
          </section>

          <section className="section">
            <h3>{rows ? 'Run costs' : 'Authored prices'}</h3>
            {rows?.map(row => <div className="wl-setup-line" key={row.name}><span>{row.name}</span>
              <strong>{row.estimated && '≈'}{money(row.value === null ? null : row.value * maps!)}</strong></div>)}
            {!rows && (run.cost_breakdown ? (
              <>
                {run.cost_breakdown.chisel && (
                  <div className="setup-line">
                    <span>{run.cost_breakdown.chisel.name}</span>

                    <strong>
                      {money(run.cost_breakdown.chisel.price_each_chaos)} each
                    </strong>
                  </div>
                )}

                {run.cost_breakdown.scarabs.map((s, i) => (
                  <div className="setup-line" key={i}>
                    <span>{s.name}</span>

                    <strong>{money(s.price_each_chaos)} each</strong>
                  </div>
                ))}

                {run.cost_breakdown.delirium && (
                  <p>
                    {run.cost_breakdown.delirium.type} Orb:{' '}
                    {unitPrice(run.cost_breakdown.delirium.price_each_chaos)} each ·{' '}
                    {run.cost_breakdown.delirium.count_per_map} / map
                  </p>
                )}

                {run.cost_breakdown.astrolabe && (
                  <p>
                    {run.cost_breakdown.astrolabe.type}:{' '}
                    {unitPrice(run.cost_breakdown.astrolabe.price_each_chaos)} each
                    · {run.cost_breakdown.astrolabe.count} used
                  </p>
                )}
              </>
            ) : !run.cost_split && (
              <p className="muted">
                Exact component prices were not recorded. They cannot be
                reconstructed from the total.
              </p>
            ))}

            <div className="wl-setup-line"><span>Investment</span><strong>{money(e.total_invest_chaos)}</strong></div>
            <div className="wl-setup-line"><span>All-in / map</span><strong>{allIn == null ? '—' : number(allIn, 2) + 'c'}</strong></div>

          </section>
        </div>

        <LootEvidence
          divinePrice={run.economics.divine_price_chaos}
          loot={run.loot}
          disclosureKey={`loot-${run.ordinal}`}
        />
      </div>
    </details>
  );
}
