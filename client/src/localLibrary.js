// "My files": songs and videos from this device, kept in the browser's own database (IndexedDB), so they play offline.
// They never leave the device: nothing is uploaded to the server.
const DB='ajt-local',STORE='files';
const open=()=>new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const run=(mode,fn)=>open().then(db=>new Promise((res,rej)=>{const t=db.transaction(STORE,mode);const req=fn(t.objectStore(STORE));
 t.oncomplete=()=>{db.close();res(req?.result)};t.onerror=t.onabort=()=>{db.close();rej(t.error||new Error('Storage error'))}}));
export const listFiles=()=>run('readonly',s=>s.getAll());
export const getFile=id=>run('readonly',s=>s.get(id));
const putFile=rec=>run('readwrite',s=>s.put(rec));

const urls=new Map();  // one object URL per file, reused across pages so a playing song never loses its source
export const urlFor=rec=>{if(!urls.has(rec.id))urls.set(rec.id,URL.createObjectURL(rec.blob));return urls.get(rec.id)};
export async function removeFile(id){await run('readwrite',s=>s.delete(id));const u=urls.get(id);if(u){URL.revokeObjectURL(u);urls.delete(id)}}

export const kindOf=f=>{const t=f.type||'',n=f.name||'';
 if(t.startsWith('video/'))return'video';if(t.startsWith('audio/'))return'song';
 if(/\.(mp4|m4v|webm|mkv|mov|avi|3gp)$/i.test(n))return'video';if(/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|wma|amr)$/i.test(n))return'song';return null};
const titleOf=name=>name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim()||name;

function durationOf(file,kind,timeout){return new Promise(resolve=>{
 let done=false;const url=URL.createObjectURL(file);const el=document.createElement(kind==='video'?'video':'audio');
 const finish=v=>{if(done)return;done=true;clearTimeout(t);el.removeAttribute('src');try{URL.revokeObjectURL(url)}catch{}resolve(Number.isFinite(v)?Math.round(v):0)};
 const t=setTimeout(()=>finish(0),timeout);el.preload='metadata';el.onloadedmetadata=()=>finish(el.duration);el.onerror=()=>finish(0);el.src=url})}

// Adds audio/video files. Skips other files and files that are already in the library (same name + size).
let META=4000;export const setMetaTimeout=n=>{META=n};   // only used by automated tests
export async function addFiles(files,{metaTimeout=META}={}){
 const existing=await listFiles();const have=new Set(existing.map(r=>`${r.name}|${r.size}`));
 let added=0,skipped=0;
 for(const file of files){const kind=kindOf(file);
  if(!kind||have.has(`${file.name}|${file.size}`)){skipped++;continue}
  const id=(globalThis.crypto?.randomUUID?.())||`${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const durationSec=await durationOf(file,kind,metaTimeout);
  await putFile({id,name:file.name,title:titleOf(file.name),kind,mime:file.type,size:file.size,durationSec,addedAt:Date.now(),blob:file});
  have.add(`${file.name}|${file.size}`);added++}
 try{await navigator.storage?.persist?.()}catch{}   // ask the browser not to clear these files when storage is low
 return{added,skipped}}

// shape used by the cards and the player
export const toItem=rec=>({_id:'local-'+rec.id,localId:rec.id,local:true,type:rec.kind,title:rec.title,artist:'On this device',mediaUrl:urlFor(rec),durationSec:rec.durationSec,size:rec.size,createdAt:new Date(rec.addedAt).toISOString()});
