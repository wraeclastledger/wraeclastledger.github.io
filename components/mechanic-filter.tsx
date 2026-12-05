import { ChevronDown } from 'lucide-react';
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverTitle,
  PopoverDescription,
} from './ui/popover';
const labels: Record<string, string> = {
  'regular': 'Regular',
  'originator': 'Originator',
  'empowered': 'Empowered',
  'empowered-originator': 'Empowered + Originator',
  'nightmare': 'Nightmare',
  'mixed': 'Mixed (map types)',
  'delirium': 'Delirium',
  'legion': 'Legion',
  'breach': 'Breach',
  'harvest': 'Harvest',
  'expedition': 'Expedition',
  'ritual': 'Ritual',
  'abyss': 'Abyss',
  'blight': 'Blight',
  'beyond': 'Beyond',
  'incursion': 'Incursion',
  'betrayal': 'Betrayal',
  'bestiary': 'Bestiary',
  'essence': 'Essence',
  'divination': 'Divination',
  'ultimatum': 'Ultimatum',
  'kalguur': 'Kalguur',
  'heist': 'Heist',
  'ambush': 'Ambush',
  'anarchy': 'Anarchy',
  'cartography': 'Cartography',
  'trarthus': 'Trarthus',
  'sentinel': 'Sentinel',
  'mirage': 'Mirage',
  'wildwood': 'Wildwood',
  'shrine': 'Shrine',
  'torment': 'Torment',
  'harbinger': 'Harbinger',
  'metamorph': 'Metamorph',
  'titanic': 'Titanic',
  'boss-rush': 'Boss Rush',
  'mirage-rush': 'Mirage Rush',
  'eater': 'Eater of Worlds',
  'exarch': 'Searing Exarch',
  'astrolabe': 'Astrolabe (any)',
  'astrolabe-templar': 'Astrolabe: Templar (Originator)',
  'astrolabe-deceptive': 'Astrolabe: Deceptive (Delirium Mirror)',
  'astrolabe-enshrouded': 'Astrolabe: Enshrouded (Delirium Mirror)',
  'astrolabe-timeless': 'Astrolabe: Timeless (Legion)',
  'astrolabe-grasping': 'Astrolabe: Grasping (Breach)',
  'astrolabe-nameless': 'Astrolabe: Nameless (Ritual)',
  'astrolabe-runic': 'Astrolabe: Runic (Expedition)',
  'astrolabe-fruiting': 'Astrolabe: Fruiting (Harvest)',
  'astrolabe-fungal': 'Astrolabe: Fungal (Blight)',
  'astrolabe-chaotic': 'Astrolabe: Chaotic (Ultimatum)',
  'astrolabe-lightless': 'Astrolabe: Lightless (Abyss)',
  'astrolabe-immortal': 'Astrolabe: Immortal',
  'astrolabe-feral': 'Astrolabe: Feral',
  'astrolabe-royal': 'Astrolabe: Royal',
  'astrolabe-cryptic': 'Astrolabe: Cryptic',
  strongbox: 'Strongbox',
};
export const MECHANICS = Object.keys(labels);
export const mechanicName = (tag: string) => Object.hasOwn(labels, tag) ? labels[tag] : tag;
export function MechanicFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const selected = value.split(',').filter(Boolean);
  return (
    <div className="mechanic-filter">
      <span id="mechanic-label" className="filter-label">
        Mechanics
      </span>
      <Popover>
        <PopoverTrigger
          type="button"
          className="mechanic-trigger"
          aria-label={`Mechanics: ${selected.length ? selected.map(mechanicName).join(', ') : 'Any mechanic'}`}
        >
          <span>
            {selected.length > 1
              ? `${selected.length} selected`
              : selected.length
                ? mechanicName(selected[0])
                : 'Any mechanic'}
          </span>
          <ChevronDown size={14} />
        </PopoverTrigger>
        <PopoverContent className="mechanic-popup" align="start">
          <PopoverTitle>Mechanics</PopoverTitle>
          <PopoverDescription>Match any selected mechanic.</PopoverDescription>
          <div className="mechanic-options">
            {[...new Set([...MECHANICS, ...selected])].map((tag) => (
              <label key={tag}>
                <input
                  type="checkbox"
                  checked={selected.includes(tag)}
                  disabled={selected.length >= 24 && !selected.includes(tag)}
                  onChange={(event) =>
                    onChange(
                      (event.target.checked
                        ? [...selected, tag]
                        : selected.filter((t) => t !== tag)
                      ).join(','),
                    )
                  }
                />
                <span>{mechanicName(tag)}</span>
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onChange('')}
            disabled={!selected.length}
          >
            Clear mechanics
          </button>
        </PopoverContent>
      </Popover>
    </div>
  );
}
