import { useEffect, useState } from 'react';
import { ApiError, errorText, type PublicApi } from '../lib/api';
import { DEFAULT_QUERY, number, signedClass } from '../lib/model';
import { authorSummaryDisplay, type AuthorSummary } from '../lib/vendor/publicAuthorSummary';

export function AuthorProfile({ api, id, league, onLeague, onCommunity }: {
  api: PublicApi; id: string; league: string; onLeague: (league: string) => void; onCommunity: () => void;
}) {
  const [data, setData] = useState<AuthorSummary | null>(null);
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    void api.authorSummary(id, league, ctrl.signal).then(result => {
      if (!ctrl.signal.aborted) setData(result);
    }).catch(e => {
      if (!ctrl.signal.aborted) setError(e instanceof ApiError ? errorText(e) : 'Author totals are unavailable.');
    });
    return () => ctrl.abort();
  }, [api, id, league, attempt]);
  if (error) return <p role="alert">{error} <button onClick={() => { setError(''); retry(attempt + 1); }}>Retry</button></p>;
  if (!data) return <output>Loading author…</output>;
  const t = data.totals, period = league || DEFAULT_QUERY.league;
  const display = authorSummaryDisplay(t);
  return <section className="community-summary" aria-label="Public author">
    <div><h2>{data.author.display_name}</h2>
      {data.shared_in.map(c => <p key={c.id}>Shared in <a href={'#/community/' + c.id} onClick={e => {
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); onCommunity();
      }}>{c.name}</a></p>)}
      <small>{display.counts}</small>
    </div>
    <div className="community-wealth"><span>Generational wealth</span>
      <fieldset className="wealth-period" aria-label="Author results period">
        <button aria-pressed={!!league} onClick={() => onLeague(period)}>{period}</button>
        <button aria-pressed={!league} onClick={() => onLeague('')}>All time</button>
      </fieldset>
      <strong className={signedClass(display.wealth)}>{display.wealth === null ? '—' : number(display.wealth, 3) + 'd'}</strong>
      <small>{display.caption}</small>
    </div>
  </section>;
}
