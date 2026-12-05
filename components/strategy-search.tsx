import { useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { mechanicName, MECHANICS } from './mechanic-filter';

type Props = {
  search: string;
  tags: string;
  onType: (words: string) => void;
  onChange: (words: string, tags: string) => void;
  onSubmit: () => void;
  onCompositionStart: () => void;
  onCompositionEnd: (words: string) => void;
};

export function StrategySearch({ search, tags, onType, onChange, onSubmit, onCompositionStart, onCompositionEnd }: Props) {
  const field = useRef<HTMLInputElement>(null);
  const [menu, setMenu] = useState<'all' | 'suggestions' | null>(null);
  const popup = useRef<HTMLDialogElement>(null);
  const selected = tags.split(',').filter(Boolean);
  const fragment = search.match(/\S+$/)?.[0] ?? '';
  const items = [...new Set([...MECHANICS, ...selected])];
  const options = menu === 'all' ? items : items.filter(tag => mechanicName(tag).toLowerCase().includes(fragment.toLowerCase()));
  const visible = menu !== null && options.length > 0;
  const disabled = (tag: string) => selected.length >= 24 && !selected.includes(tag);

  function moveFocus(e: KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    setMenu(menu ?? 'suggestions');
    requestAnimationFrame(() => {
      const buttons = Array.from(popup.current?.querySelectorAll<HTMLButtonElement>('button:enabled') ?? []);
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      (e.key === 'ArrowDown' ? buttons[index + 1] ?? buttons[0] : buttons[index - 1] ?? buttons.at(-1))?.focus();
    });
  }

  function choose(tag: string) {
    if (disabled(tag)) return;
    const adding = !selected.includes(tag);
    const words = adding && menu === 'suggestions' && fragment ? search.slice(0, -fragment.length).trimEnd() : search;
    onChange(words, (adding ? [...selected, tag] : selected.filter(t => t !== tag)).join(','));
    field.current?.focus();
  }

  return <div className="search strategy-search" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setMenu(null);
  }}>
    <label htmlFor="strategy-search">Strategy search</label>
    <div>
      <Search size={16} aria-hidden />
      <div className="strategy-search-values">
        <input ref={field} id="strategy-search" data-focus="strategy-search" type="text" role="combobox"
          aria-haspopup="dialog" aria-expanded={visible} aria-controls={visible ? 'search-mechanics' : undefined}
          maxLength={120} placeholder="Title or tags" value={search}
          onClick={() => setMenu('suggestions')}
          onChange={e => { setMenu('suggestions'); onType(e.currentTarget.value); }}
          onCompositionStart={onCompositionStart} onCompositionEnd={e => onCompositionEnd(e.currentTarget.value)}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              moveFocus(e);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              setMenu(null); onSubmit();
            } else if (e.key === 'Escape') {
              setMenu(null);
            } else if (e.key === 'Backspace' && !search && selected.length) {
              choose(selected[selected.length - 1]);
            }
          }}/>
        {selected.map(tag => <button key={tag} type="button" className="strategy-search-tag"
          aria-label={'Remove ' + mechanicName(tag)} onClick={() => choose(tag)}>{mechanicName(tag)} <X size={12}/></button>)}
      </div>
      {(search || tags) && <button type="button" className="search-action" aria-label="Clear strategy search"
        onClick={() => { onChange('', ''); setMenu(null); field.current?.focus(); }}><X size={14}/></button>}
      <button type="button" className="search-action" aria-label="Browse mechanics" aria-expanded={visible}
        onClick={() => { setMenu(menu === 'all' ? null : 'all'); field.current?.focus(); }}><ChevronDown size={15}/></button>
    </div>
    {visible && <dialog open ref={popup} id="search-mechanics" aria-label="Mechanics" className="mechanic-popup strategy-search-popup"
      onKeyDown={e => {
        if (e.key === 'Escape') { e.preventDefault(); field.current?.focus(); setMenu(null); }
        else moveFocus(e);
      }}>
      {options.map(tag => <button key={tag} id={'mechanic-' + tag} type="button" aria-pressed={selected.includes(tag)}
        disabled={disabled(tag)} onClick={() => choose(tag)}>
        {mechanicName(tag)} {selected.includes(tag) && <Check size={14}/>}
      </button>)}
    </dialog>}
  </div>;
}
