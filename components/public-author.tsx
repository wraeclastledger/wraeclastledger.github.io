import type { StrategyRow } from '../lib/model';
import { authorLabel, anonymousAuthor, ANONYMOUS_AUTHOR_TOOLTIP } from '../lib/safe-api';

/** Presentation only; callers must first have a successfully validated record. */
export function PublicAuthor({ row, onOpen }: { onOpen?: (id: string) => void; row: Pick<StrategyRow, 'schema_version' | 'attribution'> }) {
  const text = authorLabel(row), anonymous = anonymousAuthor(row);
  if (!text) return null;
  const author = row.attribution;
  if (onOpen && author?.status === 'active' && author.display_name) return <>By <a
    className="public-author-link" href={'#/author/' + author.registration_id} onClick={event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      onOpen(author.registration_id);
    }}>{author.display_name}</a></>;
  return <span title={anonymous ? ANONYMOUS_AUTHOR_TOOLTIP : text}
    aria-label={anonymous ? `By Anonymous — ${ANONYMOUS_AUTHOR_TOOLTIP}` : text}
    style={{ overflowWrap: 'anywhere', ...(anonymous ? { color: 'var(--muted)', fontStyle: 'italic' } : {}) }}>
    {text}
  </span>;
}
