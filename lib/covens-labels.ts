import labels from './vendor/covens-card-labels.json';
import catalogue from './vendor/covens-catalogue.json';
import type { CovensFields } from './vendor/covens-reader.mjs';
import { number } from './model';

const items: Record<string, string> = labels.items;
const nodes: Record<string, { name: string; options: { id: string; text: string }[] }> = labels.choices;

export function hasItemizedEmbers(fields: CovensFields) {
  return fields.enchants?.some(row => catalogue.embers.includes(row.id)) === true;
}

export function covensItemName(id: string) {
  if (id === 'divine-vessel') return 'Divine Vessel';
  if (id === 'royal-visage') return 'Royal Visage';
  return items[id] ?? id.replaceAll('-', ' ');
}

export function covensPriceLabel(price: NonNullable<CovensFields['threads']>[number]['price_each']) {
  return price ? number(price.amount, 20) + (price.unit === 'divine' ? 'd' : 'c') : 'price unknown';
}

export function atlasChoiceLabel(version: string, nodeId: number, optionId: number | null) {
  const node = version === catalogue.tree ? nodes[nodeId] : undefined;
  const option = node?.options.find(candidate => candidate.id === String(optionId));
  const selection = optionId === null ? 'Selection unknown' : option?.text ?? `Unknown option (${optionId})`;
  return `${node?.name ?? `Unknown Atlas node (${nodeId})`} → ${selection}`;
}
