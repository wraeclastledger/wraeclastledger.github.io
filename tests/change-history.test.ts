import { describe, expect, it, vi } from 'vitest';
import { PublicApi } from '../lib/api';
import { displayCost, latestCorrection, validateHistory, type ChangeHistory } from '../lib/change-history';

const id = '11111111-1111-4111-8111-111111111111';
const signal = new AbortController().signal;
const edit = { revision: 3, created_at: '2026-12-02T12:00:00Z', kind: 'metadata',
  changes: [{ field: 'notes' }, { field: 'title', before: '', after: 'New' }, { field: 'tags', before: [], after: ['legion'] }] };
const cost = { revision: 2, created_at: edit.created_at, kind: 'cost', before_net_chaos: null, after_net_chaos: 0,
  changes: [{ ordinal: 1, field: 'map_and_rolling_chaos', before: 0, after: 12 },
    { ordinal: 1, field: 'threads_after_savings_chaos', before: 30, after: 20 },
    { ordinal: 1, field: 'enchant_price', enchant_id: 'divine-vessel', used: 2, unit: 'divine', before: 1, after: 2 }] };
const page = { edited: true, corrected: true, entries: [edit, cost], next_before: null };
describe('public strategy history', () => {
  it('shows the recorded quote, split charge and signed investment change', () => {
    const change = {field:'chisel_price' as const,name:'Divination',ordinal:1,maps:74,split:true,before:40,after:30};
    const history = {...page,entries:[{...cost,changes:[change]}]};
    expect(() => validateHistory(history,3)).not.toThrow();
    expect(displayCost(change)).toEqual({name:'Divination chisel',before:'40c',after:'30c',detail:'74 split maps · half cost per map · Investment -370c'});
    expect(() => validateHistory({...history,entries:[{...cost,changes:[{...change,split:null}]}]},3)).toThrow();
  });
  it('accepts empty, metadata, cost and combined histories', () => {
    for (const [edited, corrected, entries] of [[false,false,[]], [true,false,[edit]], [false,true,[cost]], [true,true,[edit,cost]]])
      expect(() => validateHistory({ edited, corrected, entries, next_before: null }, 3)).not.toThrow();
  });
  it('rejects private note contents, invalid cost units and unusable cursors', () => {
    for (const response of [
      { ...page, entries: [{ ...edit, changes: [{ field: 'notes', before: 'removed' }] }] },
      { ...page, entries: [{ ...cost, changes: [{ ...cost.changes[2], unit: 'unknown' }] }] },
      { ...page, next_before: 3 }, { ...page, entries: [edit, edit] },
    ]) expect(() => validateHistory(response, 3)).toThrow();
  });
  it('refuses newer revisions or an overlapping older page', () => {
    expect(() => validateHistory(page, 2)).toThrow();
    expect(() => validateHistory(page, 3, 3)).toThrow();
  });
  it('reads the opt-in format and requests older changes by revision', async () => {
    const fetcher = vi.fn(async () => Response.json({ ...page, entries: [cost] }));
    const api = new PublicApi('/web/v2', fetcher, 15000, false, true);
    await api.changeHistory(id, 3, signal, 3);
    expect(fetcher).toHaveBeenCalledWith('/web/v2/strategies/' + id + '/evidence?format=change-history-v2&before=3',
      expect.objectContaining({ credentials: 'omit' }));
  });
});

describe('latest correction preview', () => {
  it('uses the first cost revision even after a later metadata edit', async () => {
    const history: unknown = page;
    validateHistory(history, 3);
    const older = vi.fn();
    expect((await latestCorrection(history, older))?.revision).toBe(2);
    expect(older).not.toHaveBeenCalled();
  });
  it('finds an older correction past metadata-only pages', async () => {
    const history: unknown = page;
    validateHistory(history, 3);
    const first: ChangeHistory = { ...history, entries: history.entries.slice(0, 1), next_before: 3 };
    const older = vi.fn().mockResolvedValue({ ...history, entries: history.entries.slice(1) });
    expect((await latestCorrection(first, older))?.revision).toBe(2);
    expect(older).toHaveBeenCalledWith(3);
  });
  it('preserves the recorded price unit, precision and zero', () => {
    expect(displayCost({ ordinal: 2, field: 'enchant_price', enchant_id: 'divine-vessel',
      used: 10, unit: 'divine', before: 0, after: 0.125 })).toEqual({ name: 'Divine Vessel', before: '0d', after: '0.125d' });
  });
});
