// Finite belief tree: decisions share the same action until observations diverge.
// Unknown types are arbitrary strings. Worlds are weighted hypotheses, not facts.
export function plan(hypotheses, tray={}, {depth=6,budget=30000}={}) {
 let nodes=0,cutoffs=0;
 const used=t=>Object.values(t).reduce((a,b)=>a+b,0);
 const visible=w=>w.tiles.filter(t=>!t.blockers.some(b=>w.tiles.some(x=>x.id===b)));
 const obs=w=>JSON.stringify(visible(w).map(t=>[t.id,t.type]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))));
 const mass=ws=>ws.reduce((a,w)=>a+w.weight,0);
 const memo=new Map();
 function value(ws,t,d){
   if(!ws[0].tiles.length)return used(t)===0?1:0;
   if(used(t)>=7)return 0;
   if(d===0||++nodes>budget){cutoffs++;return 0;}
   const k=JSON.stringify([d,Object.entries(t).sort(),ws.map(w=>[w.key,w.tiles.map(x=>x.id).sort()])]);
   if(memo.has(k))return memo.get(k);
   const v=Math.max(0,...actions(ws,t,d).map(x=>x.value));
   memo.set(k,v);return v;
 }
 function actions(ws,t,d){
   return visible(ws[0]).map(tile=>{
     const nt={...t};nt[tile.type]=(nt[tile.type]||0)+1;
     if(nt[tile.type]===3)delete nt[tile.type];
     if(used(nt)>=7)return {id:tile.id,type:tile.type,value:0,immediateFailure:true,used:7};
     const groups=new Map();
     for(const w of ws){
       const nw={...w,tiles:w.tiles.filter(x=>x.id!==tile.id)};
       const k=obs(nw);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(nw);
     }
     let v=0;for(const g of groups.values())v+=mass(g)/mass(ws)*value(g,nt,d-1);
     return {id:tile.id,type:tile.type,value:v,immediateFailure:false,used:used(nt)};
   });
 }
 if(!hypotheses.length||depth<1||hypotheses.some(w=>!(w.weight>0)))throw Error('Invalid hypotheses');
 const ws=hypotheses.map((w,key)=>({...w,key}));
 if(ws.some(w=>obs(w)!==obs(ws[0])))throw Error('Inconsistent current observations');
 const ranked=actions(ws,tray,depth).sort((a,b)=>Number(a.immediateFailure)-Number(b.immediateFailure)||b.value-a.value||a.used-b.used);
 return {ranked,nodes,cutoffs,metric:'weighted probability of completing within horizon under supplied hypotheses; conservative lower bound'};
}
