type Quote = { unit: 'chaos' | 'divine'; amount: number } | null;
type Samples = { sum: number; count: number } | null;
type Family = 'mirage' | 'beyond' | 'sentinel' | 'wildwood' | 'delirium';
type Orb = { id: string; used: number; price_each: Quote };
export interface CovensFields {
  version: 1;
  atlas_drops: Samples;
  more_threads: Samples;
  map_stats?: Record<'rarity' | 'pack' | 'currency' | 'more_maps' | 'div_cards', Samples>;
  completion_objectives?: number;
  originator_purchase?: { bought: number; total_paid_chaos: number | null }
  deified_maps?: number;
  primary_enchant?: 'divine-vessel' | 'royal-visage' | 'none' | null;
  ember_used?: number;
  enchants?: { id: string; used: number; price_each: Quote }[];
  threads: { id: string; slot: number; paid: number; granted: number; paused: boolean; price_each: Quote }[] | null;
  ember: { id: string; price_each: Quote } | null;
  atlas: { version: string; choices: { node: number; option: number | null }[] } | null;
  orbs: Orb[] | null;
  delirium: { resolution: 'exact' | 'bands'; levels: [number, number][]; rewards: [string, number][]; pairs?: [number, string, number][] } | null;
  encounters: { rolls?: import('./encounterRolls').RollCounts; readable: number; unknown: number; confirmed: Record<Family, number> } | null;
}
export function validCovens(value: unknown, maps: unknown): value is CovensFields;
export function orbSpend(rows: Orb[] | null, divinePrice: number | null): number | null;
