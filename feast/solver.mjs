// Pure solver: each sampled world contains concrete tile types and blockers.
export function step(world, state, id) {
 const t=world.find(t=>t.id===id);
 if(!t || state.removed.has(id) || t.blockers.some(b=>!state.removed.has(b))) return null;
 const removed=new Set(state.removed); removed.add(id);
 const tray={...state.tray}; tray[t.type]=(tray[t.type]||0)+1;
 if(tray[t.type]===3) delete tray[t.type];
 const used=Object.values(tray).reduce((a,b)=>a+b,0);
 return {removed,tray,used,dead:used>=7,win:removed.size===world.length&&used===0};
}
export function available(w,s){return w.filter(t=>!s.removed.has(t.id)&&t.blockers.every(b=>s.removed.has(b)));}
function score(w,s){return s.win?1e6:s.dead?-1e6:s.removed.size*3-s.used*5+available(w,s).length;}
function key(s){return JSON.stringify([[...s.removed].sort(),Object.entries(s.tray).sort()]);}
export function search(w,s,{depth=18,width=100}={}){
 let beam=[s],best=s;
 for(let d=0;d<depth;d++){
 const next=new Map();
 for(const x of beam) for(const t of available(w,x)){
 const y=step(w,x,t.id); if(y.win)return {win:true,score:1e6};
 if(!y.dead)next.set(key(y),y);
 }
 if(!next.size)break;
 beam=[...next.values()].sort((a,b)=>score(w,b)-score(w,a)).slice(0,width);
 if(score(w,beam[0])>score(w,best))best=beam[0];
 }
 return {win:false,score:score(w,best)};
}
// Worlds must be supplied by a calibrated belief model; never treat search success as real win probability.
export function rank(worlds,state,opts={}){
 if(!worlds.length)throw Error('No sampled worlds');
 const ids=available(worlds[0],state).map(t=>t.id).filter(id=>worlds.every(w=>available(w,state).some(t=>t.id===id)));
 return ids.map(id=>{
 let wins=0,dead=0,total=0;
 for(const w of worlds){const s=step(w,state,id);if(s.dead){dead++;continue;}const r=s.win?{win:true,score:1e6}:search(w,s,opts);wins+=Number(r.win);total+=r.score;}
 return {id,sampledReachability:wins/worlds.length,immediateFailure:dead/worlds.length,heuristic:total/worlds.length};
 }).sort((a,b)=>a.immediateFailure-b.immediateFailure||b.sampledReachability-a.sampledReachability||b.heuristic-a.heuristic);
}
