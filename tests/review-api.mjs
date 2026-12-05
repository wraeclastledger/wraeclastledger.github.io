import http from 'node:http';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {row,detail,evidence,page} from './safe-fixtures.mjs';
export function createReviewServer() {
let mode='normal';
return http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 const send=(status,value,extra={})=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store',...extra});res.end(JSON.stringify(value));};
 // Loopback-only test control; absent from exported site and production API.
 if(u.pathname==='/control'&&req.method==='POST'){
  const next=u.searchParams.get('mode')||'normal';
  if(!['normal','offline','rate','delay','empty','changed','update','history-unavailable','history-changed','hanging','dropped'].includes(next))return send(400,{error:'invalid_mode'});
  mode=next;return send(200,{mode});
 }
 if(req.method!=='GET')return send(405,{error:'read_only'});
 if(mode==='offline')return send(503,{error:'temporarily_unavailable'},{'Retry-After':'2'});
 if(mode==='update')return send(410,{error:'update_required'});
 if(mode==='rate')return send(429,{error:'rate_limit'},{'Retry-After':'2'});
 if(mode==='hanging')return;
 if(mode==='dropped'){res.destroy();return;}
 if(mode==='delay')await new Promise(r=>setTimeout(r,1500));
 const summary=u.pathname==='/web/v1/strategies'&&u.searchParams.get('summary')==='community';
 if(summary||u.pathname==='/web/v2/strategies'){
  const q=u.searchParams;const key=new URLSearchParams(q);key.delete('cursor');const binding=createHash('sha256').update(key.toString()).digest('hex').slice(0,16);
  let offset=0;if(q.get('cursor')){const parts=q.get('cursor').split(':');if(parts[0]!==binding||mode==='changed')return send(409,{error:'cursor_stale'});offset=Number(parts[1]);}
  const search=(q.get('search')||'').trim().toLowerCase(), tags=(q.get('tags')||'').split(',').filter(Boolean);
  const all=q.get('match')==='all', words=search.split(/\s+/).filter(Boolean);
  let rows=Array.from({length:67},(_,i)=>row(i+1)).filter(r=>{
    const title=r.title.toLowerCase(), text=[title,...r.tags].join(' ');
    const matches=all ? words.every(word=>text.includes(word)) && tags.every(tag=>r.tags.includes(tag))
      : title.includes(search) && (!tags.length || tags.some(tag=>r.tags.includes(tag)));
    return matches && (!q.get('league')||r.league.toLowerCase()===q.get('league').toLowerCase())
      && (!q.get('map_type')||r.map_type===q.get('map_type')) && q.get('group')!=='group';
  });
  if(mode==='empty')rows=[];
  if(summary) {
    const summaries=rows.map(r=>detail(Number(r.id.slice(-12))));
    const covered=summaries.filter(d=>d.economics.historical_net_divines!==null);
    return send(200,{schema_version:1,summary:{strategies:rows.length,covered:covered.length,
      net:covered.length?covered.reduce((sum,d)=>sum+d.economics.historical_net_divines,0):rows.length?null:0,
      maps:summaries.reduce((sum,d)=>sum+d.coverage.map_count,0),runs:summaries.reduce((sum,d)=>sum+d.coverage.run_count,0),
      map_covered:rows.length,run_covered:rows.length}});
  }
  const sort=q.get('sort')||'activity',order=q.get('order')||'desc';const pick=r=>({activity:r.updated_at,title:r.title,mod:r.observed.mod_average,maps:r.observed.map_count,cost_per_map:r.results.all_in_cost_per_map_chaos,profit_per_map:r.results.net_per_map_divines,score:r.score,div_per_hour:r.results.net_divines_per_hour})[sort];
  rows.sort((a,b)=>{const x=pick(a),y=pick(b);return x==null?y==null?a.id.localeCompare(b.id):1:y==null?-1:((typeof x==='string'?x.localeCompare(y):x-y)*(order==='asc'?1:-1)||a.id.localeCompare(b.id));});
  return send(200,page(rows.slice(offset,offset+25),{total:rows.length,sort,order,next_cursor:offset+25<rows.length?`${binding}:${offset+25}`:null}));
 }
 const match=u.pathname.match(/^\/web\/v2\/strategies\/11111111-1111-4111-8111-(\d{12})(\/evidence)?$/);if(!match||Number(match[1])<1||Number(match[1])>67)return send(404,{error:'unavailable'});
 if(match[2]){
  if(mode==='history-unavailable')return send(503,{error:'temporarily_unavailable'});
  const d=detail(Number(match[1]));
  if(mode==='history-changed'||u.searchParams.get('revision')!==String(d.revision)||u.searchParams.get('read_version')!==d.read_version)return send(409,{error:'changed'});
 }
 return send(200,match[2]?evidence(Number(match[1])):detail(Number(match[1])));
});
}
if(process.argv[1]===fileURLToPath(import.meta.url))createReviewServer().listen(43121,'127.0.0.1',()=>console.log('Synthetic strategy review API: http://127.0.0.1:43121 (no production connection)'));
