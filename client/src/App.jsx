import React,{useEffect,useRef,useState}from'react';
import{Routes,Route,Navigate,Link,NavLink,useNavigate,useParams,useLocation,useSearchParams}from'react-router-dom';
import{Home,Search,Music,Clapperboard,Library,LogOut,Play,Pause,SkipBack,SkipForward,Heart,Plus,Shield,Menu,Shuffle,Repeat,Repeat1,Volume2,VolumeX,ListPlus,Share2,Users,Trash2,Ban,X,Check,Clock,FolderOpen,Download}from'lucide-react';
import api,{mediaUrl}from'./api';import{useStore}from'./store';
import{useInfinite}from'./useInfinite';import{getHistory,addSearch,removeSearch,clearHistory,saveResults,recentSearchRows}from'./searchHistory';
import{listFiles,getFile,addFiles,removeFile,urlFor,toItem}from'./localLibrary';import{getInstallPrompt,clearInstallPrompt}from'./pwa';

/* ---------- login / signup (unchanged) ---------- */
function Auth({admin=false,signup=false}){const[form,set]=useState({});const[err,E]=useState('');const nav=useNavigate();const loc=useLocation();const setUser=useStore(s=>s.setUser);
const submit=async e=>{e.preventDefault();E('');try{const r=await api.post(`/auth/${signup?'signup':admin?'admin-login':'login'}`,signup?form:{...form,identifier:form.identifier||form.username});setUser(r.data.user);nav(r.data.user.role==='admin'?'/admin':(loc.state?.from||'/'),{replace:true})}catch(x){E(x.response?x.response.data?.message||(x.response.status===429?'Too many attempts. Please wait 15 minutes and try again.':`Could not sign in (error ${x.response.status})`):'Cannot reach the server. Check that the server is running.')}};
return <div className="min-h-screen flex items-center justify-center p-5" style={{backgroundImage:"url(/auth-bg.svg)",backgroundSize:"cover",backgroundPosition:"center"}}><form onSubmit={submit} className="card w-full max-w-md space-y-4"><div className="flex items-center gap-3"><img src="/logo.svg" alt="" className="h-10 w-10"/><span className="text-3xl font-extrabold text-brand">AJT</span></div><h1 className="text-2xl font-bold">{signup?'Create account':admin?'Admin Login':'Welcome back'}</h1>{(signup?['username','email','password','confirmPassword']:admin?['username','password']:['identifier','password']).map(k=><input className="field" key={k} placeholder={k==='identifier'?'Username or email':k} type={k.toLowerCase().includes('password')?'password':'text'} required value={form[k]||''} onChange={e=>set({...form,[k]:e.target.value})}/>)}
<label className="flex gap-2 text-sm text-gray-300"><input type="checkbox" onChange={e=>set({...form,remember:e.target.checked})}/> Remember me</label>{err&&<p className="text-red-400">{err}</p>}<button className="btn w-full">{signup?'Sign up':'Log in'}</button><div className="text-sm text-gray-400">{signup?<Link to="/login">Already registered? Log in</Link>:!admin?<Link to="/signup">Create an account</Link>:<Link to="/login">User login</Link>}</div><Link to="/" className="block text-sm text-gray-400 hover:text-white">Continue without signing in</Link></form></div>}

/* ---------- helpers ---------- */
const isSong=x=>x.type==='song'&&!x.external;
const thumbOf=x=>{const u=x.thumbnailUrl||x.coverUrl;return u?mediaUrl(u):''};
const fmtViews=n=>{n=n||0;if(n>=1e6)return(n/1e6).toFixed(1).replace(/\.0$/,'')+'M views';if(n>=1e3)return(n/1e3).toFixed(1).replace(/\.0$/,'')+'K views';return n+(n===1?' view':' views')};
const fmtDur=s=>{if(!s)return'';const h=Math.floor(s/3600),m=Math.floor(s%3600/60),c=s%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(c).padStart(2,'0')}`:`${m}:${String(c).padStart(2,'0')}`};
const fmtTime=s=>!isFinite(s)||s<0?'0:00':`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const timeAgo=d=>{const s=(Date.now()-new Date(d))/1000;if(!(s>=0))return'';for(const[n,l]of[[31536000,'year'],[2592000,'month'],[604800,'week'],[86400,'day'],[3600,'hour'],[60,'minute']])if(s>=n){const v=Math.floor(s/n);return`${v} ${l}${v>1?'s':''} ago`}return'just now'};
const mapYt=v=>({_id:'yt-'+v.youtubeId,type:'video',external:true,youtubeId:v.youtubeId,title:v.title,artist:v.channel,thumbnailUrl:v.thumbnailUrl,durationSec:v.durationSec||0});
const ytEmbed=id=>`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
const YT_ID=/^[A-Za-z0-9_-]{11}$/;

/* open an item: songs play in the bottom player, videos open the watch page */
function useOpen(){const nav=useNavigate();const playList=useStore(s=>s.playList);
return(item,list=[])=>{if(item.local){if(item.type==='video')nav(`/local/${item.localId}`);else playList(list.filter(isSong),item)}else if(item.external&&item.youtubeId)nav(`/yt/${item.youtubeId}`,{state:{item}});else if(item.type==='video'||item.youtubeId)nav(`/video/${item._id}`);else playList(list.filter(isSong),item)}}
function useRequireLogin(){const user=useStore(s=>s.user);const nav=useNavigate();const loc=useLocation();
return()=>{if(user)return true;nav('/login',{state:{from:loc.pathname+loc.search}});return false}}
function useLike(){const liked=useStore(s=>s.likedIds);const setLike=useStore(s=>s.setLike);const need=useRequireLogin();
return{isLiked:id=>liked.includes(id),toggle:async id=>{if(!need())return;try{const r=await api.post(`/likes/${id}`);setLike(id,r.data.liked)}catch{}}}}

/* ---------- cards ---------- */
function Card({item,list}){const open=useOpen();const song=isSong(item);const img=thumbOf(item);
return <button onClick={()=>open(item,list)} className="group text-left min-w-0">
<div className={`relative overflow-hidden rounded-xl bg-[#272727] ${song?'aspect-square':'aspect-video'}`}>
{img?<img loading="lazy" alt="" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" src={img} onError={e=>e.currentTarget.style.visibility='hidden'}/>:<div className="w-full h-full flex items-center justify-center text-gray-500">{song?<Music/>:<Clapperboard/>}</div>}
{item.durationSec>0&&!song&&<span className="absolute bottom-1.5 right-1.5 bg-black/80 text-xs px-1.5 py-0.5 rounded">{fmtDur(item.durationSec)}</span>}
{song&&<span className="absolute bottom-2 right-2 rounded-full bg-brand text-black p-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition"><Play size={16} fill="currentColor"/></span>}
</div>
<div className="mt-3"><div className="font-semibold leading-snug line-clamp-2">{item.title}</div>
<div className="text-sm text-gray-400 mt-1 truncate">{item.artist||item.category||(song?'Music':'Video')}</div>
{!item.external&&!item.local&&<div className="text-xs text-gray-500">{fmtViews(item.plays)}{item.createdAt?` • ${timeAgo(item.createdAt)}`:''}</div>}</div></button>}
const Grid=({items=[]})=><div className="grid gap-x-4 gap-y-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">{items.map(i=><Card key={i._id} item={i} list={items}/>)}</div>;
const Section=({title,sub,items})=>items?.length?<section className="mb-10"><h2 className="text-xl font-bold">{title}</h2>{sub&&<p className="text-sm text-gray-400 mb-4">{sub}</p>}{!sub&&<div className="mb-4"/>}<Grid items={items}/></section>:null;
function SideItem({item,list}){const open=useOpen();const img=thumbOf(item);const song=isSong(item);
return <button onClick={()=>open(item,list)} className="flex gap-3 text-left w-full group">
<div className={`relative shrink-0 rounded-lg overflow-hidden bg-[#272727] ${song?'w-24 h-24':'w-40 aspect-video'}`}>{img&&<img loading="lazy" alt="" className="w-full h-full object-cover" src={img} onError={e=>e.currentTarget.style.visibility='hidden'}/>}
{item.durationSec>0&&!song&&<span className="absolute bottom-1 right-1 bg-black/80 text-[11px] px-1 rounded">{fmtDur(item.durationSec)}</span>}</div>
<div className="min-w-0"><div className="font-semibold text-sm line-clamp-2 group-hover:text-brand">{item.title}</div><div className="text-xs text-gray-400 mt-1 truncate">{item.artist||item.category}</div>{!item.external&&<div className="text-xs text-gray-500">{fmtViews(item.plays)}</div>}</div></button>}

function PlaylistPicker({mediaId,onClose}){const[pls,setPls]=useState([]);const[name,setName]=useState('');const[done,setDone]=useState({});const[err,setErr]=useState('');
const load=()=>api.get('/playlists').then(r=>setPls(r.data)).catch(()=>{});useEffect(()=>{load()},[]);
const add=async id=>{try{await api.post(`/playlists/${id}/items`,{mediaId});setDone(d=>({...d,[id]:true}))}catch{setErr('Could not add')}};
const create=async e=>{e.preventDefault();if(!name.trim())return;try{const r=await api.post('/playlists',{name});await add(r.data._id);setName('');load()}catch{setErr('Could not create playlist')}};
return <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}><div className="bg-[#212121] rounded-xl p-5 w-full max-w-sm" onClick={e=>e.stopPropagation()}>
<div className="flex justify-between mb-3"><b>Save to playlist</b><button onClick={onClose} aria-label="Close"><X/></button></div>
<div className="max-h-60 overflow-y-auto space-y-1">{pls.map(p=><button key={p._id} onClick={()=>add(p._id)} className="w-full flex justify-between items-center px-3 py-2 rounded-lg hover:bg-white/10"><span className="truncate">{p.name}</span>{(done[p._id]||p.items.some(i=>i._id===mediaId))&&<Check size={18} className="text-brand"/>}</button>)}{!pls.length&&<p className="text-gray-400 text-sm">No playlists yet</p>}</div>
<form onSubmit={create} className="flex gap-2 mt-4"><input className="field" placeholder="New playlist name" value={name} onChange={e=>setName(e.target.value)}/><button className="btn !px-4">Create</button></form>{err&&<p className="text-red-400 mt-2">{err}</p>}</div></div>}

/* ---------- pages ---------- */
const CHIPS=['All','Tamil Songs','Music','Videos','Trending'];
/* Tamil Nadu feed from the server (cached there for 6 hours); loaded once per page visit */
let tamilPromise=null;
const loadTamil=()=>{if(!tamilPromise)tamilPromise=api.get('/youtube/tamil').then(r=>({trending:r.data.trending.map(mapYt),popular:r.data.popular.map(mapYt)})).catch(e=>{tamilPromise=null;throw e});return tamilPromise};
function useTamil(){const[tamil,setTamil]=useState(null);const[tamilErr,setErr]=useState('');
useEffect(()=>{let live=true;loadTamil().then(x=>live&&setTamil(x)).catch(e=>live&&setErr(e.response?.data?.message||'Tamil songs are not available right now'));return()=>{live=false}},[]);
return{tamil,tamilErr}}
const words=s=>new Set(String(s||'').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>2));
function rankSimilar(list,title,channel){const tw=words(title);const ch=String(channel||'').toLowerCase();
return list.map((x,i)=>({x,i,s:(ch&&String(x.artist||'').toLowerCase()===ch?3:0)+[...words(x.title)].filter(w=>tw.has(w)).length})).sort((a,b)=>b.s-a.s||a.i-b.i).map(o=>o.x)}

function Hero({onTamil}){return <div className="relative overflow-hidden rounded-2xl mb-6 min-h-[11rem] md:min-h-[13.5rem] flex items-center">
<img src="/hero.svg" alt="" className="absolute inset-0 w-full h-full object-cover"/><div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent"/>
<div className="relative p-6 md:p-10 max-w-xl"><div className="flex items-center gap-3 mb-2"><img src="/logo.svg" alt="" className="h-10 w-10"/><span className="text-3xl md:text-4xl font-extrabold">AJT</span></div>
<p className="text-gray-100 mb-4">Tamil songs, videos and more. Watch and listen free, no login needed.</p><button className="btn" onClick={onTamil}>Explore Tamil songs</button></div></div>}

/* grid that keeps revealing more items while you scroll */
function TamilFeed({list,title,sub}){const[shown,setShown]=useState(12);const more=()=>setShown(n=>Math.min(n+12,list.length));const sentinel=useInfinite(more,shown<list.length,shown);
if(!list.length)return null;
return <section className="mb-10"><h2 className="text-xl font-bold">{title}</h2>{sub?<p className="text-sm text-gray-400 mb-4">{sub}</p>:<div className="mb-4"/>}<Grid items={list.slice(0,shown)}/>
{shown<list.length&&<div ref={sentinel} className="text-center mt-8"><button className="chip" onClick={more}>Show more</button></div>}</section>}

function HomePage(){const user=useStore(s=>s.user);const checked=useStore(s=>s.authChecked);const[data,setData]=useState(null);const[watched,setWatched]=useState([]);const[rows,setRows]=useState([]);const[chip,setChip]=useState('All');const[err,setErr]=useState('');const{tamil,tamilErr}=useTamil();
useEffect(()=>{if(!checked)return;setData(null);setErr('');setRows(recentSearchRows(user?.id));
api.get('/recommendations/home').then(r=>setData(r.data)).catch(()=>setErr('Could not load your feed'));
if(user)api.get('/youtube/watched').then(r=>setWatched(r.data.items.map(mapYt))).catch(()=>{});else setWatched([])},[checked,user?.id]);
const sec=id=>data?.sections.find(s=>s.id===id);const items=id=>sec(id)?.items||[];
const personal=data?.personalized?'Picked from what you play, like and watch':user?'Popular right now. Play and like a few things and this feed becomes yours':'Popular right now. Sign in to get a feed based on what you play, like and watch';
const T1=tamil?.trending||[],T2=tamil?.popular||[];
const searched=n=>rows.slice(0,n).map(r=><Section key={'q'+r.q} title={`Because you searched “${r.q}”`} items={r.items.slice(0,5)}/>);
const blocks=[];
if(chip==='All')blocks.push(<Section key="r" title={sec('recommended')?.title||'Recommended'} sub={personal} items={items('recommended').slice(0,10)}/>,...searched(2),<Section key="t1" title="Trending in Tamil Nadu" items={T1.slice(0,5)}/>,<Section key="m" title="Music for you" items={items('music').slice(0,5)}/>,<Section key="v" title="Videos for you" items={items('videos').slice(0,5)}/>,<Section key="w" title="Watch again" items={watched.slice(0,5)}/>,<TamilFeed key="tf" title="More Tamil songs" list={[...T1.slice(5),...T2]}/>);
if(chip==='Tamil Songs')blocks.push(...searched(1),<TamilFeed key="a" title="Trending in Tamil Nadu" sub="Tamil music most watched in India this month" list={T1}/>,<TamilFeed key="b" title="Popular Tamil hits" list={T2}/>);
if(chip==='Music')blocks.push(<Section key="m" title="Music for you" sub={personal} items={items('music')}/>,<Section key="n" title="New songs" items={items('new').filter(isSong)}/>);
if(chip==='Videos')blocks.push(<Section key="v" title="Videos for you" sub={personal} items={items('videos')}/>,<Section key="n" title="New videos" items={items('new').filter(x=>x.type==='video')}/>);
if(chip==='Trending')blocks.push(<Section key="t" title="Trending on AJT" items={items('trending')}/>,<TamilFeed key="t1" title="Trending in Tamil Nadu" list={T1}/>);
const empty=data&&(tamil||tamilErr)&&!blocks.some(b=>(b.props.items||b.props.list)?.length);
return <>{chip==='All'&&<Hero onTamil={()=>setChip('Tamil Songs')}/>}
<div className="flex gap-3 overflow-x-auto pb-3 mb-4">{CHIPS.map(c=><button key={c} onClick={()=>setChip(c)} className={`chip ${chip===c?'active':''}`}>{c}</button>)}</div>
{err&&<p className="text-red-400">{err}</p>}{!data&&!err&&<p className="text-gray-400">Loading...</p>}
{(chip==='All'||chip==='Tamil Songs'||chip==='Trending')&&tamilErr&&<p className="text-sm text-gray-400 mb-4">{tamilErr}</p>}{blocks}
{empty&&<p className="text-gray-400">Nothing here yet. Ask the admin to upload songs and videos, or use the search bar to find anything on YouTube.</p>}</>}

function MusicPage(){const[songs,S]=useState([]);const[mine,M]=useState([]);const playList=useStore(s=>s.playList);
useEffect(()=>{api.get('/songs',{params:{limit:50}}).then(r=>S(r.data.items)).catch(()=>{});api.get('/recommendations/home').then(r=>M(r.data.sections.find(s=>s.id==='music')?.items||[])).catch(()=>{})},[]);
return <><div className="flex items-center justify-between mb-6"><h1 className="text-3xl font-bold">Music</h1>{songs.length>0&&<button className="btn flex gap-2 items-center" onClick={()=>playList(songs,songs[0])}><Play size={18} fill="currentColor"/>Play all</button>}</div>
<Section title="Made for you" items={mine.slice(0,10)}/><Section title="All songs" items={songs}/>{!songs.length&&<p className="text-gray-400">No songs yet.</p>}</>}
function VideosPage(){const[items,S]=useState([]);useEffect(()=>{api.get('/videos',{params:{limit:50}}).then(r=>S(r.data.items)).catch(()=>{})},[]);
return <><h1 className="text-3xl font-bold mb-6">Videos</h1><Grid items={items}/>{!items.length&&<p className="text-gray-400">No videos yet.</p>}</>}

function SearchPage(){const[sp]=useSearchParams();const q=(sp.get('q')||'').trim();const nav=useNavigate();const user=useStore(s=>s.user);const checked=useStore(s=>s.authChecked);
const[items,S]=useState([]);const[yt,Y]=useState([]);const[err,E]=useState('');const[loading,L]=useState(false);const[token,T]=useState(null);const[shown,Sh]=useState(20);const[pages,Pg]=useState(1);const[moreBusy,Mb]=useState(false);const active=useRef(q);
useEffect(()=>{let stale=false;active.current=q;S([]);Y([]);E('');L(false);T(null);Sh(20);Pg(1);if(!q||!checked)return;
addSearch(user?.id,q);
api.get('/search',{params:{q}}).then(r=>{if(!stale)S(r.data.items)}).catch(()=>{});
if(q.length>=2){L(true);api.get('/youtube/search',{params:{q}}).then(r=>{if(stale)return;const list=r.data.items.map(mapYt);Y(list);T(r.data.nextPageToken||null);saveResults(user?.id,q,list)}).catch(x=>{if(!stale)E(x.response?.data?.message||'YouTube search failed')}).finally(()=>{if(!stale)L(false)})}
return()=>{stale=true}},[q,checked,user?.id]);
const showMore=()=>{if(shown<yt.length){Sh(n=>n+20);return}
if(!token||moreBusy)return;Mb(true);E('');
api.get('/youtube/search',{params:{q,pageToken:token}}).then(r=>{if(active.current!==q)return;const add=r.data.items.map(mapYt);
Y(prev=>{const ids=new Set(prev.map(x=>x._id));return[...prev,...add.filter(x=>!ids.has(x._id))]});T(r.data.nextPageToken||null);Pg(p=>p+1);Sh(n=>n+20)})
.catch(x=>{if(active.current===q)E(x.response?.data?.message||'Could not load more results')}).finally(()=>Mb(false))};
const canMore=shown<yt.length||!!token;
// scrolling loads more by itself: free reveals always, new YouTube pages only up to 3 pages (each page costs API quota)
const sentinel=useInfinite(showMore,canMore&&!loading&&!moreBusy&&!err&&(shown<yt.length||pages<3),shown+pages);
if(!q)return <p className="text-gray-400">Type something in the search bar above and press Enter.</p>;
const counts={};yt.forEach(v=>{if(v.artist&&v.artist.toLowerCase()!==q.toLowerCase())counts[v.artist]=(counts[v.artist]||0)+1});
const related=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,5).map(e=>e[0]);
return <><h1 className="text-2xl font-bold mb-4">Results for “{q}”</h1>
{related.length>0&&<div className="flex gap-2 items-center overflow-x-auto pb-3 mb-4"><span className="text-sm text-gray-400 shrink-0">Related searches</span>{related.map(r=><button key={r} className="chip" onClick={()=>nav(`/search?q=${encodeURIComponent(r)}`)}>{r}</button>)}</div>}
<Section title="In AJT" items={items}/>
<h2 className="text-xl font-bold mb-4">From YouTube</h2>{loading&&<p className="text-gray-400">Searching YouTube...</p>}{err&&<p className="text-red-400">{err}</p>}
{!loading&&!err&&!yt.length&&<p className="text-gray-400">No results</p>}<Grid items={yt.slice(0,shown)}/>
{!loading&&canMore&&<div ref={sentinel} className="text-center mt-10"><button className="chip" disabled={moreBusy} onClick={showMore}>{moreBusy?'Loading...':'Show more'}</button></div>}</>}

function Watch({player,title,sub,actions,description,side,sideTitle,extra}){
return <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] max-w-[1700px]">
<div>{player}<h1 className="text-xl font-bold mt-4">{title}</h1>
<div className="flex flex-wrap items-center justify-between gap-3 mt-3"><div className="text-gray-300">{sub}</div><div className="flex flex-wrap gap-2">{actions}</div></div>
{description&&<div className="bg-[#272727] rounded-xl p-4 mt-4 text-sm whitespace-pre-wrap break-words">{description}</div>}</div>
<aside><h2 className="font-bold mb-3">{sideTitle}</h2><div className="space-y-3">{side}</div>{extra}</aside></div>}
const share=()=>navigator.clipboard?.writeText(location.href).catch(()=>{});

/* "Up next": Tamil songs only, most similar to what is playing first, more appear as you scroll */
function UpNext({currentId,title,channel}){const{tamil,tamilErr}=useTamil();const[shown,setShown]=useState(8);
useEffect(()=>{setShown(8)},[currentId]);
const list=tamil?rankSimilar([...tamil.trending,...tamil.popular].filter(x=>x.youtubeId!==currentId),title,channel):[];
const more=()=>setShown(n=>Math.min(n+8,list.length));const sentinel=useInfinite(more,shown<list.length,shown);
if(tamilErr)return <p className="text-sm text-gray-400">{tamilErr}</p>;if(!tamil)return <p className="text-sm text-gray-400">Loading Tamil songs...</p>;
return <>{list.slice(0,shown).map(i=><SideItem key={i._id} item={i} list={list}/>)}
{shown<list.length&&<div ref={sentinel} className="text-center py-2"><button className="chip" onClick={more}>Show more</button></div>}</>}

function VideoPage(){const{id}=useParams();const[v,V]=useState(null);const[rel,R]=useState([]);const[err,E]=useState('');const[picker,P]=useState(false);const{isLiked,toggle}=useLike();const need=useRequireLogin();
useEffect(()=>{useStore.getState().setPlaying(false);V(null);E('');window.scrollTo(0,0);
api.get(`/media/${id}`).then(r=>V(r.data)).catch(()=>E('Video not found'));
api.get(`/recommendations/related/${id}`).then(r=>R(r.data.items)).catch(()=>R([]));
api.post(`/${id}/play`).catch(()=>{})},[id]);
if(err)return <p className="text-red-400">{err}</p>;if(!v)return <p className="text-gray-400">Loading video...</p>;
const player=v.youtubeId?<div className="aspect-video w-full bg-black rounded-xl overflow-hidden"><iframe className="w-full h-full" src={ytEmbed(v.youtubeId)} title={v.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen/></div>:<video key={v._id} className="w-full max-h-[70vh] bg-black rounded-xl" controls autoPlay src={mediaUrl(v.mediaUrl)}/>;
return <><Watch player={player} title={v.title} sub={<><div className="font-semibold">{v.artist||v.category||'AJT'}</div><div className="text-xs text-gray-400">{fmtViews(v.plays)} • {timeAgo(v.createdAt)}</div></>}
actions={<><button className="pill" onClick={()=>toggle(v._id)}><Heart size={18} fill={isLiked(v._id)?'currentColor':'none'}/>{isLiked(v._id)?'Liked':'Like'}</button><button className="pill" onClick={()=>need()&&P(true)}><ListPlus size={18}/>Save</button><button className="pill" onClick={share}><Share2 size={18}/>Share</button></>}
description={v.description} sideTitle="Up next · Tamil songs" side={<UpNext currentId={v.youtubeId} title={v.title} channel={v.artist}/>}
extra={rel.length>0&&<div className="mt-8"><h2 className="font-bold mb-3">More on AJT</h2><div className="space-y-3">{rel.map(i=><SideItem key={i._id} item={i} list={rel}/>)}</div></div>}/>
{picker&&<PlaylistPicker mediaId={v._id} onClose={()=>P(false)}/>}</>}

function YtPage(){const user=useStore(s=>s.user);const{ytId}=useParams();const{state}=useLocation();const valid=YT_ID.test(ytId||'');
const fromState=state?.item&&state.item.youtubeId===ytId?{title:state.item.title,channel:state.item.artist,thumbnailUrl:state.item.thumbnailUrl}:null;
const[meta,M]=useState(fromState);
useEffect(()=>{if(!valid)return;useStore.getState().setPlaying(false);window.scrollTo(0,0);
if(fromState)M(fromState);else{M(null);api.get(`/youtube/video/${ytId}`).then(r=>M(r.data)).catch(()=>{})}},[ytId]);
useEffect(()=>{if(user&&meta&&valid)api.post('/youtube/watch',{youtubeId:ytId,title:meta.title,channel:meta.channel,thumbnailUrl:meta.thumbnailUrl}).catch(()=>{})},[user?.id,ytId,meta?.title]);
if(!valid)return <p className="text-red-400">Invalid video link</p>;
const player=<div className="aspect-video w-full bg-black rounded-xl overflow-hidden"><iframe className="w-full h-full" src={ytEmbed(ytId)} title={meta?.title||'YouTube video'} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen/></div>;
return <Watch player={player} title={meta?.title||'YouTube video'} sub={<div className="font-semibold">{meta?.channel}</div>} actions={<button className="pill" onClick={share}><Share2 size={18}/>Share</button>}
description={meta?.description} sideTitle="Up next · Tamil songs" side={<UpNext currentId={ytId} title={meta?.title} channel={meta?.channel}/>}/>}

function LibraryPage(){const[tab,T]=useState('Playlists');const[pls,P]=useState([]);const[liked,L]=useState([]);const[hist,H]=useState([]);
const load=()=>{api.get('/playlists').then(r=>P(r.data)).catch(()=>{});api.get('/likes').then(r=>L(r.data)).catch(()=>{});api.get('/history').then(r=>{const seen=new Set();H(r.data.filter(x=>!seen.has(x._id)&&seen.add(x._id)))}).catch(()=>{})};
useEffect(()=>{load()},[]);
const create=async()=>{const name=window.prompt('Playlist name');if(!name||!name.trim())return;await api.post('/playlists',{name});load()};
const rename=async p=>{const name=window.prompt('Rename playlist',p.name);if(!name||!name.trim())return;await api.patch(`/playlists/${p._id}`,{name});load()};
const del=async p=>{if(!window.confirm(`Delete "${p.name}"?`))return;await api.delete(`/playlists/${p._id}`);load()};
return <><div className="flex justify-between items-center mb-4"><h1 className="text-3xl font-bold">Your Library</h1>{tab==='Playlists'&&<button className="btn flex gap-2 items-center" onClick={create}><Plus size={18}/>Playlist</button>}</div>
<div className="flex gap-3 mb-6">{['Playlists','Liked','History'].map(t=><button key={t} className={`chip ${tab===t?'active':''}`} onClick={()=>T(t)}>{t}</button>)}</div>
{tab==='Playlists'&&(pls.length?pls.map(p=><div key={p._id} className="mb-8"><div className="flex items-center gap-3 mb-3"><h2 className="text-xl font-bold">{p.name}</h2><span className="text-sm text-gray-400">{p.items.length} items</span><button className="text-sm text-gray-400 hover:text-white" onClick={()=>rename(p)}>Rename</button><button className="text-sm text-red-400" onClick={()=>del(p)}>Delete</button></div>{p.items.length?<Grid items={p.items}/>:<p className="text-gray-400 text-sm">Empty. Use Save on a video or the + button in the player.</p>}</div>):<p className="text-gray-400">No playlists yet.</p>)}
{tab==='Liked'&&(liked.length?<Grid items={liked}/>:<p className="text-gray-400">Nothing liked yet.</p>)}
{tab==='History'&&(hist.length?<Grid items={hist}/>:<p className="text-gray-400">Nothing played yet.</p>)}</>}
function SignInPrompt({what}){const loc=useLocation();return <div className="max-w-md mx-auto text-center py-16"><h1 className="text-2xl font-bold mb-2">Sign in to see {what}</h1>
<p className="text-gray-400 mb-6">You can watch and listen without an account. Sign in to like, save playlists and get recommendations.</p>
<div className="flex gap-3 justify-center"><Link className="btn" to="/login" state={{from:loc.pathname}}>Sign in</Link><Link className="chip" to="/signup">Create account</Link></div></div>}
function NeedsLogin({what,children}){const user=useStore(s=>s.user);const checked=useStore(s=>s.authChecked);
if(!checked)return <p className="text-gray-400">Loading...</p>;return user?children:<SignInPrompt what={what}/>}
function Profile(){const user=useStore(s=>s.user);return <><h1 className="text-3xl font-bold mb-5">Profile</h1><div className="card max-w-lg"><p className="text-xl">{user?.username}</p><p className="text-gray-400">{user?.email}</p></div></>}

/* ---------- My files: songs and videos from this device (kept in the browser, never uploaded) ---------- */
const FILE_TYPES='audio/*,video/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac,.mp4,.m4v,.webm,.mkv,.mov,.3gp';
function DevicePage(){const[items,setItems]=useState(null);const[tab,setTab]=useState('Music');const[msg,setMsg]=useState('');const[busy,setBusy]=useState(false);const playList=useStore(s=>s.playList);
const load=async()=>{try{const recs=await listFiles();setItems(recs.sort((a,b)=>b.addedAt-a.addedAt).map(toItem))}catch{setItems([]);setMsg('This browser cannot store files for My files (private or incognito window?)')}};
useEffect(()=>{load()},[]);
const add=async e=>{const files=[...e.target.files];e.target.value='';if(!files.length)return;setBusy(true);setMsg('');
try{const r=await addFiles(files);setMsg(r.added?`Added ${r.added} file${r.added===1?'':'s'}${r.skipped?`, skipped ${r.skipped} (already added or not audio/video)`:''}`:`Nothing added (${r.skipped} skipped: already added or not audio/video)`);await load()}
catch(x){setMsg(x?.name==='QuotaExceededError'?'Not enough free storage on this device':'Could not add the files')}setBusy(false)};
const del=async it=>{if(!window.confirm(`Remove "${it.title}" from My files? The original file on your device is not deleted.`))return;await removeFile(it.localId);await load()};
const songs=(items||[]).filter(i=>i.type==='song'),videos=(items||[]).filter(i=>i.type==='video');const list=tab==='Music'?songs:videos;
return <><div className="flex flex-wrap items-center justify-between gap-3 mb-2"><h1 className="text-3xl font-bold">My files</h1>
<div className="flex flex-wrap gap-2"><label className="btn cursor-pointer flex gap-2 items-center"><Plus size={18}/>Add songs & videos<input type="file" multiple accept={FILE_TYPES} className="hidden" onChange={add} disabled={busy}/></label>
<label className="chip cursor-pointer flex items-center">Add folder<input type="file" multiple className="hidden" onChange={add} disabled={busy} {...{webkitdirectory:''}}/></label></div></div>
<p className="text-sm text-gray-400 mb-5">Play music and videos stored on this device. Files stay on this device (nothing is uploaded) and also work offline.</p>
{(busy||msg)&&<p className="text-sm text-gray-300 mb-4">{busy?'Adding files...':msg}</p>}
<div className="flex items-center gap-3 mb-6">{['Music','Videos'].map(t=><button key={t} className={`chip ${tab===t?'active':''}`} onClick={()=>setTab(t)}>{t} ({t==='Music'?songs.length:videos.length})</button>)}{tab==='Music'&&songs.length>0&&<button className="chip ml-auto" onClick={()=>playList(songs,songs[0])}>Play all</button>}</div>
{items===null?<p className="text-gray-400">Loading...</p>:list.length?<div className="grid gap-x-4 gap-y-8 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">{list.map(it=><div key={it._id} className="relative"><Card item={it} list={list}/><button aria-label={`Remove ${it.title}`} onClick={()=>del(it)} className="absolute top-2 right-2 rounded-full bg-black/70 p-1.5 hover:bg-brand"><X size={14}/></button></div>)}</div>:<p className="text-gray-400">No {tab.toLowerCase()} yet. Tap “Add songs & videos” and pick files from this device.</p>}</>}
function LocalWatch(){const{id}=useParams();const[rec,setRec]=useState(undefined);const[err,setErr]=useState('');
useEffect(()=>{useStore.getState().setPlaying(false);setErr('');setRec(undefined);let live=true;getFile(id).then(r=>{if(live)setRec(r||null)}).catch(()=>{if(live)setRec(null)});window.scrollTo(0,0);return()=>{live=false}},[id]);
if(rec===undefined)return <p className="text-gray-400">Loading...</p>;
if(!rec)return <p className="text-gray-400">This file is not in My files any more. <Link className="text-brand" to="/device">Back to My files</Link></p>;
return <div className="max-w-5xl"><video key={id} className="w-full max-h-[75vh] bg-black rounded-xl" controls autoPlay src={urlFor(rec)} onError={()=>setErr('This video format cannot be played here. MP4 (H.264) or WebM usually work.')}/>
<h1 className="text-xl font-bold mt-4">{rec.title}</h1><div className="text-sm text-gray-400">On this device{rec.durationSec?` • ${fmtDur(rec.durationSec)}`:''}</div>{err&&<p className="text-red-400 mt-3">{err}</p>}<Link className="text-brand mt-4 inline-block" to="/device">← Back to My files</Link></div>}

/* ---------- bottom music player ---------- */
function Player(){const s=useStore();const audio=useRef(null);const logged=useRef(null);const prevVol=useRef(0.8);
const[time,setTime]=useState(0);const[dur,setDur]=useState(0);const[bad,setBad]=useState(false);const[picker,setPicker]=useState(false);const{isLiked,toggle:toggleLike}=useLike();const need=useRequireLogin();const id=s.current?._id;
useEffect(()=>{const a=audio.current;if(!a||!s.current)return;a.src=mediaUrl(s.current.mediaUrl);a.volume=useStore.getState().volume;setTime(0);setDur(0);setBad(false);
if(logged.current!==id){logged.current=id;if(!s.current.local)api.post(`/${id}/play`).catch(()=>{})}},[id]);
useEffect(()=>{const a=audio.current;if(!a||!s.current)return;if(s.playing)a.play().catch(()=>s.setPlaying(false));else a.pause()},[s.playing,id]);
useEffect(()=>{const h=e=>{const t=e.target;if(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||t.isContentEditable)return;if(!useStore.getState().current)return;
if(e.code==='Space'){e.preventDefault();useStore.getState().toggle()}else if(e.code==='ArrowRight'&&audio.current)audio.current.currentTime+=5;else if(e.code==='ArrowLeft'&&audio.current)audio.current.currentTime-=5};
window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h)},[]);
if(!s.current)return null;const c=s.current;const img=thumbOf(c);
const autoplay=()=>api.get(`/recommendations/related/${c._id}`).then(r=>{const songs=r.data.items.filter(isSong);if(songs.length)s.playList([c,...songs],songs[0]);else s.setPlaying(false)}).catch(()=>s.setPlaying(false));
const ended=()=>{const st=useStore.getState();const i=st.queue.findIndex(x=>x._id===c._id);
if(st.repeat==='one'){audio.current.currentTime=0;audio.current.play().catch(()=>{})}else if(st.repeat==='off'&&!st.shuffle&&!c.local&&(i<0||i===st.queue.length-1))autoplay();else st.next(true)};
const mute=()=>{if(s.volume>0){prevVol.current=s.volume;s.setVolume(0);audio.current.volume=0}else{s.setVolume(prevVol.current||0.8);audio.current.volume=prevVol.current||0.8}};
return <div className="fixed inset-x-0 bottom-14 md:bottom-0 z-40 bg-[#181818] border-t border-[#2a2a2a]">
<audio ref={audio} onTimeUpdate={e=>setTime(e.currentTarget.currentTime)} onLoadedMetadata={e=>setDur(e.currentTarget.duration)} onEnded={ended} onError={()=>{setBad(true);s.setPlaying(false)}}/>
<input aria-label="Seek" type="range" className="seek w-full accent-brand" min="0" max={dur||0} step="1" value={Math.min(time,dur||0)} onChange={e=>{audio.current.currentTime=+e.target.value;setTime(+e.target.value)}}/>
<div className="flex items-center gap-3 px-3 py-2 md:px-4">
<div className="flex items-center gap-3 min-w-0 flex-1"><div className="w-12 h-12 rounded-md bg-[#272727] overflow-hidden shrink-0">{img&&<img alt="" className="w-full h-full object-cover" src={img} onError={e=>e.currentTarget.style.visibility='hidden'}/>}</div>
<div className="min-w-0"><div className="font-semibold truncate">{c.title}</div><div className="text-xs text-gray-400 truncate">{c.artist||'AJT'}</div>{bad&&<div className="text-xs text-red-400">Can’t play this file</div>}</div></div>
<div className="flex items-center gap-2 md:gap-4"><button aria-label="Shuffle" className={s.shuffle?'text-brand':'text-gray-400'} onClick={s.toggleShuffle}><Shuffle size={18}/></button>
<button aria-label="Previous" onClick={s.prev}><SkipBack/></button><button aria-label="Play or pause" onClick={s.toggle} className="rounded-full bg-white text-black p-2">{s.playing?<Pause size={20}/>:<Play size={20}/>}</button><button aria-label="Next" onClick={()=>s.next()}><SkipForward/></button>
<button aria-label="Repeat" className={s.repeat==='off'?'text-gray-400':'text-brand'} onClick={s.cycleRepeat}>{s.repeat==='one'?<Repeat1 size={18}/>:<Repeat size={18}/>}</button></div>
<div className="hidden md:flex flex-1 items-center justify-end gap-4"><span className="text-xs text-gray-400 tabular-nums">{fmtTime(time)} / {fmtTime(dur)}</span>
{!c.local&&<><button aria-label="Like" className={isLiked(c._id)?'text-brand':'text-gray-300'} onClick={()=>toggleLike(c._id)}><Heart size={20} fill={isLiked(c._id)?'currentColor':'none'}/></button>
<button aria-label="Save to playlist" onClick={()=>need()&&setPicker(true)}><ListPlus size={20}/></button></>}
<button aria-label="Mute" onClick={mute}>{s.volume===0?<VolumeX size={20}/>:<Volume2 size={20}/>}</button>
<input aria-label="Volume" className="w-24 accent-brand" type="range" min="0" max="1" step=".01" value={s.volume} onChange={e=>{s.setVolume(+e.target.value);if(audio.current)audio.current.volume=+e.target.value}}/></div></div>
{picker&&<PlaylistPicker mediaId={c._id} onClose={()=>setPicker(false)}/>}</div>}

/* ---------- layout ---------- */
const NAV=[['/',Home,'Home'],['/music',Music,'Music'],['/videos',Clapperboard,'Videos'],['/device',FolderOpen,'My files'],['/library',Library,'Library']];
const POPULAR=['tamil songs','tamil love songs','tamil melody songs','tamil hit songs','tamil kuthu songs','tamil new songs','anirudh songs','ar rahman tamil hits'];
/* search box with history (this browser) and suggestions (YouTube autocomplete, built-in Tamil ideas if offline) */
function SearchBox(){const user=useStore(s=>s.user);const nav=useNavigate();const[sp]=useSearchParams();
const[q,setQ]=useState(sp.get('q')||'');const[open,setOpen]=useState(false);const[sug,setSug]=useState([]);const[hl,setHl]=useState(-1);const[ver,setVer]=useState(0);const box=useRef(null);
useEffect(()=>{setQ(sp.get('q')||'')},[sp]);
useEffect(()=>{const t=q.trim();setHl(-1);if(!open||t.length<2){setSug([]);return}let stale=false;
const id=setTimeout(()=>api.get('/youtube/suggest',{params:{q:t}}).then(r=>{if(!stale)setSug(r.data.items)}).catch(()=>{}),200);return()=>{stale=true;clearTimeout(id)}},[q,open]);
useEffect(()=>{const h=e=>{if(box.current&&!box.current.contains(e.target))setOpen(false)};document.addEventListener('mousedown',h);return()=>document.removeEventListener('mousedown',h)},[]);
const t=q.trim().toLowerCase();const hist=getHistory(user?.id);void ver;
const hm=(t?hist.filter(h=>h.toLowerCase().includes(t)&&h.toLowerCase()!==t):hist).slice(0,6);
const seen=new Set(hm.map(h=>h.toLowerCase()));
const sg=(t?sug:POPULAR).filter(s=>!seen.has(s.toLowerCase())&&s.toLowerCase()!==t).slice(0,8-hm.length);
const rows=[...hm.map(s=>({s,h:true})),...sg.map(s=>({s,h:false}))];
const go=s=>{const v=String(s).trim();if(!v)return;setQ(v);setOpen(false);nav(`/search?q=${encodeURIComponent(v)}`)};
const onKey=e=>{if(e.key==='ArrowDown'){e.preventDefault();setOpen(true);setHl(i=>Math.min(i+1,rows.length-1))}else if(e.key==='ArrowUp'){e.preventDefault();setHl(i=>Math.max(i-1,-1))}else if(e.key==='Escape')setOpen(false);else if(e.key==='Enter'&&hl>=0){e.preventDefault();go(rows[hl].s)}};
return <div ref={box} className="relative flex-1 min-w-0 max-w-2xl mx-auto">
<form onSubmit={e=>{e.preventDefault();go(q)}} className="flex"><input aria-label="Search" autoComplete="off" className="flex-1 min-w-0 bg-[#121212] border border-[#303030] rounded-l-full px-4 py-2 outline-none focus:border-brand" placeholder="Search songs, videos, YouTube" value={q} onFocus={()=>setOpen(true)} onChange={e=>{setQ(e.target.value);setOpen(true)}} onKeyDown={onKey}/>
<button aria-label="Search" className="px-4 md:px-6 bg-[#222] border border-l-0 border-[#303030] rounded-r-full hover:bg-[#2f2f2f]"><Search size={18}/></button></form>
{open&&rows.length>0&&<div className="absolute left-0 right-0 top-full mt-2 bg-[#212121] rounded-xl shadow-2xl py-2 z-50 overflow-hidden" role="listbox">
{!t&&<div className="flex justify-between px-4 py-1 text-xs text-gray-400"><span>{hm.length?'Recent searches':'Popular searches'}</span>{hm.length>0&&<button onMouseDown={e=>e.preventDefault()} onClick={()=>{clearHistory(user?.id);setVer(v=>v+1)}}>Clear all</button>}</div>}
{rows.map((r,i)=><div key={r.s+i} role="option" className={`flex items-center gap-3 px-4 py-2 cursor-pointer ${i===hl?'bg-white/10':'hover:bg-white/10'}`} onMouseDown={e=>e.preventDefault()} onClick={()=>go(r.s)}>
{r.h?<Clock size={16} className="text-gray-400 shrink-0"/>:<Search size={16} className="text-gray-400 shrink-0"/>}<span className="flex-1 truncate">{r.s}</span>
{r.h&&<button aria-label={`Remove ${r.s}`} className="text-gray-400 hover:text-white" onMouseDown={e=>e.preventDefault()} onClick={e=>{e.stopPropagation();removeSearch(user?.id,r.s);setVer(v=>v+1)}}><X size={16}/></button>}</div>)}</div>}</div>}

function useInstall(){const[,bump]=useState(0);useEffect(()=>{const h=()=>bump(n=>n+1);window.addEventListener('ajt-install-ready',h);return()=>window.removeEventListener('ajt-install-ready',h)},[]);
const ev=getInstallPrompt();return ev?async()=>{ev.prompt();try{await ev.userChoice}catch{}clearInstallPrompt();bump(n=>n+1)}:null}
function Layout({children}){const install=useInstall();const user=useStore(s=>s.user);const open=useStore(s=>s.sidebarOpen);const toggleSidebar=useStore(s=>s.toggleSidebar);
const authChecked=useStore(s=>s.authChecked);const loc=useLocation();const nav=useNavigate();const[menu,setMenu]=useState(false);
const logout=async()=>{await api.post('/auth/logout').catch(()=>{});useStore.setState({likedIds:[],current:null,playing:false,queue:[]});useStore.getState().setUser(null);nav('/')};
return <div className="min-h-screen">
<header className="fixed top-0 inset-x-0 h-14 z-40 bg-[#0f0f0f] flex items-center gap-2 md:gap-3 px-3 md:px-4">
<button className="hidden md:block p-2 rounded-full hover:bg-white/10" onClick={toggleSidebar} aria-label="Toggle menu"><Menu/></button>
<Link to="/" className="flex items-center gap-2 mr-1 md:mr-4 shrink-0"><img src="/logo.svg" alt="" className="h-8 w-8"/><span className="text-xl md:text-2xl font-extrabold text-brand">AJT</span></Link>
<SearchBox/>
{install&&<button className="pill whitespace-nowrap" onClick={install}><Download size={16}/><span className="hidden sm:inline">Install app</span></button>}
{user?<div className="relative"><button aria-label="Account" onClick={()=>setMenu(m=>!m)} className="w-9 h-9 rounded-full bg-brand text-white font-bold uppercase">{user?.username?.[0]||'?'}</button>
{menu&&<div className="absolute right-0 mt-2 w-56 bg-[#212121] rounded-xl shadow-xl py-2" onClick={()=>setMenu(false)}>
<div className="px-4 py-2 border-b border-[#333]"><div className="font-semibold truncate">{user?.username}</div><div className="text-xs text-gray-400 truncate">{user?.email}</div></div>
<Link to="/profile" className="block px-4 py-2 hover:bg-white/10">Profile</Link>
{user?.role==='admin'&&<Link to="/admin" className="px-4 py-2 hover:bg-white/10 flex gap-2 items-center text-brand"><Shield size={16}/>Admin panel</Link>}
<button onClick={logout} className="w-full text-left px-4 py-2 hover:bg-white/10 flex gap-2 items-center"><LogOut size={16}/>Log out</button></div>}</div>:authChecked?<Link to="/login" state={{from:loc.pathname+loc.search}} className="pill whitespace-nowrap text-brand border border-[#303030]">Sign in</Link>:null}</header>
<aside className={`hidden md:flex fixed top-14 bottom-0 left-0 bg-[#0f0f0f] flex-col py-2 z-30 overflow-y-auto ${open?'w-56 px-3':'w-[72px] px-1'}`}>
{NAV.map(([to,I,t])=><NavLink key={to} to={to} end={to==='/'} className={({isActive})=>`rounded-lg ${open?'flex items-center gap-5 px-3 py-2.5':'flex flex-col items-center gap-1 py-4 text-[10px]'} ${isActive?'bg-white/10 font-semibold':'hover:bg-white/10'}`}><I size={22}/>{t}</NavLink>)}</aside>
<main className={`pt-14 pb-40 md:pb-28 ${open?'md:ml-56':'md:ml-[72px]'}`}><div className="p-4 md:p-6">{children}</div></main>
<nav className="md:hidden fixed bottom-0 inset-x-0 h-14 bg-[#0f0f0f] border-t border-[#272727] flex justify-around items-center z-40">{NAV.map(([to,I,t])=><NavLink key={to} to={to} end={to==='/'} className={({isActive})=>`flex flex-col items-center text-[11px] ${isActive?'text-white':'text-gray-400'}`}><I size={20}/>{t}</NavLink>)}</nav>
<Player/></div>}

/* ---------- admin ---------- */
function AdminUsers(){const[q,Q]=useState('');const[users,U]=useState([]);const load=()=>api.get('/admin/users',{params:{q}}).then(r=>U(r.data)).catch(()=>{});
useEffect(()=>{const t=setTimeout(load,250);return()=>clearTimeout(t)},[q]);
const block=async u=>{await api.patch(`/admin/users/${u._id}/block`,{blocked:!u.blocked});load()};
const del=async u=>{if(!window.confirm(`Delete user "${u.username}" and all their playlists?`))return;await api.delete(`/admin/users/${u._id}`);load()};
return <><input className="field max-w-md mb-5" placeholder="Search users" value={q} onChange={e=>Q(e.target.value)}/><div className="space-y-2">{users.map(u=><div key={u._id} className="card flex items-center justify-between gap-3"><div className="min-w-0"><div className="font-semibold truncate">{u.username}{u.blocked&&<span className="ml-2 text-xs text-red-400">blocked</span>}</div><div className="text-sm text-gray-400 truncate">{u.email}</div></div>
<div className="flex gap-3 shrink-0"><button className="flex gap-1 items-center text-gray-300" onClick={()=>block(u)}><Ban size={16}/>{u.blocked?'Unblock':'Block'}</button><button className="flex gap-1 items-center text-red-400" onClick={()=>del(u)}><Trash2 size={16}/>Delete</button></div></div>)}{!users.length&&<p className="text-gray-400">No users</p>}</div></>}
function Admin(){const[stats,S]=useState({});const[f,F]=useState({});const[file,setFile]=useState(null);const[cover,setCover]=useState(null);const[items,I]=useState([]);const[tab,B]=useState('songs');
const[mode,M]=useState('file');const[yt,Y]=useState('');const[err,Er]=useState('');const[busy,Bz]=useState(false);
const load=()=>{api.get('/admin/stats').then(r=>S(r.data)).catch(()=>{});if(tab!=='users')api.get(`/admin/${tab}`).then(r=>I(r.data.items)).catch(()=>{})};
useEffect(()=>{load()},[tab]);
const isYt=tab==='videos'&&mode==='youtube';const set=k=>e=>F({...f,[k]:e.target.value});
const submit=async e=>{e.preventDefault();const form=e.currentTarget;Er('');Bz(true);
try{if(isYt){await api.post('/admin/videos/youtube',{url:yt,title:f.title})}
else{const fd=new FormData();Object.entries(f).forEach(([k,v])=>v&&fd.append(k,v));if(file)fd.append('media',file);if(cover)fd.append('cover',cover);await api.post(`/admin/${tab}`,fd)}
F({});Y('');setFile(null);setCover(null);form.reset();load()}catch(x){Er(x.response?.data?.message||'Could not save')}Bz(false)};
return <><h1 className="text-3xl font-bold mb-6">Admin dashboard</h1>
<div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">{Object.entries(stats).map(([k,v])=><div className="card" key={k}><p className="text-gray-400 capitalize">{k}</p><b className="text-3xl">{v}</b></div>)}</div>
<div className="flex gap-3 mb-5">{['songs','videos','users'].map(t=><button key={t} className={`chip capitalize ${tab===t?'active':''}`} onClick={()=>{B(t);M('file');Er('');F({})}}>{t}</button>)}</div>
{tab==='users'?<AdminUsers/>:<>
<form onSubmit={submit} className="card flex flex-wrap gap-3 mb-6">
{tab==='videos'&&<div className="w-full flex gap-2">{[['file','Upload file'],['youtube','YouTube link']].map(([m,l])=><button type="button" key={m} className={`chip ${mode===m?'active':''}`} onClick={()=>{M(m);Er('')}}>{l}</button>)}</div>}
{isYt?<><input className="field flex-1 min-w-60" type="url" placeholder="https://www.youtube.com/watch?v=..." value={yt} onChange={e=>Y(e.target.value)} required/><input className="field flex-1 min-w-40" placeholder="Title (optional, taken from YouTube)" value={f.title||''} onChange={set('title')}/></>
:<><input className="field flex-1 min-w-40" placeholder="Title" value={f.title||''} onChange={set('title')} required/>
<input className="field flex-1 min-w-40" placeholder={tab==='songs'?'Artist':'Channel / creator'} value={f.artist||''} onChange={set('artist')}/>
{tab==='songs'?<input className="field flex-1 min-w-40" placeholder="Genre (kuthu, melody, pop...)" value={f.genre||''} onChange={set('genre')}/>:<input className="field flex-1 min-w-40" placeholder="Category (Comedy, Music...)" value={f.category||''} onChange={set('category')}/>}
<input className="field w-full" placeholder="Description (optional)" value={f.description||''} onChange={set('description')}/>
<label className="text-sm text-gray-400">{tab==='songs'?'Audio file':'Video file'} <input type="file" accept={tab==='songs'?'audio/*':'video/*'} onChange={e=>setFile(e.target.files[0])} required/></label>
<label className="text-sm text-gray-400">Cover image <input type="file" accept="image/*" onChange={e=>setCover(e.target.files[0])}/></label></>}
<button className="btn" disabled={busy}>{busy?'Saving...':isYt?'Add video':'Upload'}</button>{err&&<p className="w-full text-red-400">{err}</p>}</form>
<p className="text-sm text-gray-400 mb-4">Tip: fill artist, genre and category. The recommendation system uses them to suggest similar items.</p>
<div className="space-y-2">{items.map(x=><div key={x._id} className="card flex justify-between gap-3"><span className="min-w-0 truncate">{x.title}{x.youtubeId&&<em className="ml-2 text-xs text-brand not-italic">YouTube</em>}<span className="ml-2 text-xs text-gray-500">{x.artist||x.genre||x.category}</span></span><button className="text-red-400 shrink-0" onClick={async()=>{if(!window.confirm('Delete this item?'))return;await api.delete(`/admin/${tab}/${x._id}`);load()}}>Delete</button></div>)}</div></>}</>}

function Protected({children,admin=false}){const user=useStore(s=>s.user);const checked=useStore(s=>s.authChecked);
if(!checked)return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading...</div>;
return !user?<Navigate to={admin?'/admin/login':'/login'} replace/>:admin&&user.role!=='admin'?<Navigate to="/" replace/>:children}
export default function App(){const setUser=useStore(s=>s.setUser);const setLikedIds=useStore(s=>s.setLikedIds);const user=useStore(s=>s.user);
useEffect(()=>{api.get('/auth/me').then(r=>setUser(r.data.user)).catch(()=>setUser(null))},[]);
useEffect(()=>{if(user)api.get('/likes').then(r=>setLikedIds(r.data.map(x=>x._id))).catch(()=>{})},[user?.id]);
return <Routes><Route path="/login" element={<Auth/>}/><Route path="/signup" element={<Auth signup/>}/><Route path="/admin/login" element={<Auth admin/>}/>
<Route path="/admin/*" element={<Protected admin><Layout><Admin/></Layout></Protected>}/>
<Route path="*" element={<Layout><Routes><Route path="/" element={<HomePage/>}/><Route path="/music" element={<MusicPage/>}/><Route path="/videos" element={<VideosPage/>}/><Route path="/video/:id" element={<VideoPage/>}/><Route path="/yt/:ytId" element={<YtPage/>}/><Route path="/device" element={<DevicePage/>}/><Route path="/local/:id" element={<LocalWatch/>}/><Route path="/search" element={<SearchPage/>}/><Route path="/library" element={<NeedsLogin what="your library"><LibraryPage/></NeedsLogin>}/><Route path="/profile" element={<NeedsLogin what="your profile"><Profile/></NeedsLogin>}/><Route path="*" element={<HomePage/>}/></Routes></Layout>}/></Routes>}
