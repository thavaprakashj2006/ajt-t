import {create} from 'zustand';
export const useStore=create((set,get)=>({
 user:null,authChecked:false,likedIds:[],
 queue:[],current:null,playing:false,volume:0.8,shuffle:false,repeat:'off',sidebarOpen:true,
 setUser:user=>set({user,authChecked:true}),
 setLikedIds:likedIds=>set({likedIds}),
 setLike:(id,liked)=>set(s=>({likedIds:liked?(s.likedIds.includes(id)?s.likedIds:[...s.likedIds,id]):s.likedIds.filter(x=>x!==id)})),
 play:item=>set({current:item,playing:true}),
 playList:(queue,current)=>set({queue,current,playing:true}),
 toggle:()=>set(s=>({playing:!s.playing})),setPlaying:playing=>set({playing}),
 setQueue:queue=>set({queue}),setVolume:volume=>set({volume}),
 toggleShuffle:()=>set(s=>({shuffle:!s.shuffle})),
 cycleRepeat:()=>set(s=>({repeat:s.repeat==='off'?'all':s.repeat==='all'?'one':'off'})),
 toggleSidebar:()=>set(s=>({sidebarOpen:!s.sidebarOpen})),
 next:(auto=false)=>{const{queue,current,shuffle,repeat}=get();if(!queue.length||!current)return;
  const i=queue.findIndex(x=>x._id===current._id);
  if(shuffle&&queue.length>1){let j;do{j=Math.floor(Math.random()*queue.length)}while(j===i);return set({current:queue[j],playing:true})}
  if(auto&&repeat==='off'&&i===queue.length-1)return set({playing:false});
  set({current:queue[(i+1)%queue.length],playing:true})},
 prev:()=>{const{queue,current}=get();if(!queue.length||!current)return;
  const i=queue.findIndex(x=>x._id===current._id);set({current:queue[(i-1+queue.length)%queue.length],playing:true})}
}));
