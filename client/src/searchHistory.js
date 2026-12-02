// Search history + the results of recent searches, kept in this browser (localStorage), separately for each account / guest.
const H='ajt_search_history',C='ajt_search_cache';
const read=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const hk=uid=>`${H}:${uid||'guest'}`,ck=uid=>`${C}:${uid||'guest'}`;
export const getHistory=uid=>read(hk(uid),[]).map(x=>x.q);
export function addSearch(uid,q){q=String(q||'').trim();if(!q)return;
 const h=read(hk(uid),[]).filter(x=>x.q.toLowerCase()!==q.toLowerCase());h.unshift({q,t:Date.now()});write(hk(uid),h.slice(0,15))}
export function removeSearch(uid,q){write(hk(uid),read(hk(uid),[]).filter(x=>x.q.toLowerCase()!==q.toLowerCase()));
 const c=read(ck(uid),{});delete c[q.toLowerCase()];write(ck(uid),c)}
export function clearHistory(uid){write(hk(uid),[]);write(ck(uid),{})}
// keep the first results of a search so the home page can say "Because you searched ..." without asking YouTube again
export function saveResults(uid,q,items){const key=q.trim().toLowerCase();if(!key||!items.length)return;
 const c=read(ck(uid),{});
 c[key]={q:q.trim(),t:Date.now(),items:items.slice(0,20).map(({_id,type,external,youtubeId,title,artist,thumbnailUrl,durationSec})=>({_id,type,external,youtubeId,title,artist,thumbnailUrl,durationSec}))};
 const out={};Object.keys(c).sort((a,b)=>c[b].t-c[a].t).slice(0,6).forEach(k=>{out[k]=c[k]});write(ck(uid),out)}
export function recentSearchRows(uid,max=2){const c=read(ck(uid),{});const rows=[];
 for(const q of getHistory(uid)){const e=c[q.toLowerCase()];if(e&&e.items?.length&&Date.now()-e.t<7*864e5)rows.push({q,items:e.items});if(rows.length>=max)break}
 return rows}
