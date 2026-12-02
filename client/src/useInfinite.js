import{useEffect,useRef}from'react';
// Calls onMore() whenever the returned ref element scrolls into view (infinite scroll).
// `watch` changes (e.g. number of items shown) re-arm the observer so a short list keeps loading until the page is full.
export function useInfinite(onMore,enabled=true,watch=0){
 const ref=useRef(null);const cb=useRef(onMore);cb.current=onMore;
 useEffect(()=>{const el=ref.current;if(!el||!enabled||typeof IntersectionObserver==='undefined')return;
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))cb.current()},{rootMargin:'500px'});
  io.observe(el);return()=>io.disconnect()},[enabled,watch]);
 return ref}
