// Ideal-volume sandbox. All amounts are integer thousandths of a US cup.
export const UNIT=1000, CAPACITIES=[250,500,1000,2000,4000], MAX_CUPS=8;
export const ingredients=Object.freeze({
 flour:{name:"flour",color:"#ded4b9",surface:"#f3ead7",rate:105,grain:1},
 sugar:{name:"sugar",color:"#e5e4df",surface:"#f9f8ee",rate:135,grain:1.2},
 rice:{name:"rice",color:"#c9b991",surface:"#e6d7b2",rate:160,grain:1.6}
});
// Rates are demonstration parameters per 100ms tick, not measured material properties.
export const amount=c=>c.layers.reduce((n,l)=>n+l.amount,0);
export const groupOf=(s,id)=>s.groups.find(g=>g.ids.includes(id));
export const cupOf=(s,id)=>s.cups.find(c=>c.id===id);
export const inventory=()=>({flour:0,sugar:0,rice:0});
export function fresh(){
 const s={cups:[],groups:[],nextId:1,nextGroup:1,selected:null,ingredient:"flour",bags:{flour:8000,sugar:8000,rice:8000},added:inventory(),bowl:inventory(),spill:inventory(),bowlGroup:null,pouring:null,flows:[]};
 addCup(s,1000);
 s.selected=s.cups[0].id;return s;
}
export function addCup(s,capacity){
 if(!CAPACITIES.includes(capacity)||s.cups.length>=MAX_CUPS)return false;
 const id=s.nextId++,g={id:s.nextGroup++,ids:[id],base:false,top:false};
 s.cups.push({id,capacity,closed:true,layers:[],rotation:0});s.groups.push(g);s.selected=id;return true
}
export function push(c,l){
 if(!l.amount)return;
 const last=c.layers.at(-1);if(last?.kind===l.kind)last.amount+=l.amount;else c.layers.push({...l});
}
function take(c,n){
 const out=[];
 while(n>0&&c.layers.length){const l=c.layers[0],v=Math.min(n,l.amount);out.push({kind:l.kind,amount:v});l.amount-=v;n-=v;if(!l.amount)c.layers.shift()}
 return out
}
function send(s,g,source,dest,n){
 const moved=take(source,n);for(const l of moved){if(dest)push(dest,l);else (s.bowlGroup===g.id?s.bowl:s.spill)[l.kind]+=l.amount;
 s.flows.push({from:source.id,to:dest?.id||null,group:g.id,kind:l.kind,amount:l.amount})}
}
// Flow is local and incremental: material cannot cross closed membranes or a base lid.
// Bottom-up evaluation makes downstream capacity available first; no teleporting across a cup in one tick.
export function reachableRoom(s,g){
 let room=0;
 for(let i=0;i<g.ids.length;i++){
  const c=cupOf(s,g.ids[i]);room+=c.capacity-amount(c);
  if(c.closed)return room;
 }
 return g.base?room:Infinity;
}
export function tick(s){
 s.flows=[];
 for(const g of s.groups){
  for(let i=g.ids.length-1;i>=0;i--){
   const c=cupOf(s,g.ids[i]);if(c.closed||!amount(c))continue;
   const dest=i+1<g.ids.length?cupOf(s,g.ids[i+1]):null;
   if(!dest&&g.base)continue;
   const rate=ingredients[c.layers[0].kind].rate;
   const n=Math.min(amount(c),rate,dest?dest.capacity-amount(dest):Infinity);
   if(n>0)send(s,g,c,dest,n)
  }
 }
 const p=s.pouring;
 if(p){
  const g=s.groups.find(g=>g.id===p.group);
  if(!g||g.top||!s.bags[p.kind])s.pouring=null;
  else{
   const c=cupOf(s,g.ids[0]);
   const room=p.stopAtFull?reachableRoom(s,g):Infinity;
   const n=p.stopAtFull?Math.min(ingredients[p.kind].rate,s.bags[p.kind],room,c.capacity-amount(c)):Math.min(ingredients[p.kind].rate,s.bags[p.kind]);
   const accepted=Math.min(n,c.capacity-amount(c));
   s.bags[p.kind]-=n;s.added[p.kind]+=n;
   push(c,{kind:p.kind,amount:accepted});s.spill[p.kind]+=n-accepted;
   if(n>0)s.flows.push({from:null,to:c.id,group:g.id,kind:p.kind,amount:n});
   if(!s.bags[p.kind]||(p.stopAtFull&&reachableRoom(s,g)===0))s.pouring=null;
  }
 }
 return s.flows.length>0;
}
export function split(s,groupId,index){
 const g=s.groups.find(g=>g.id===groupId);if(!g||index<=0||index>=g.ids.length)return false;
 const lower={id:s.nextGroup++,ids:g.ids.splice(index),base:g.base,top:false};g.base=false;
 s.groups.splice(s.groups.indexOf(g)+1,0,lower);
 // Bowl stays beneath the lower section; a bag continues above the upper section.
 if(s.bowlGroup===g.id)s.bowlGroup=lower.id;
 return true
}
export function canJoin(s,upper,lower){
 return !!upper&&!!lower&&upper!==lower&&!upper.base&&!lower.top;
}
export function join(s,upperId,lowerId){
 const u=s.groups.find(g=>g.id===upperId),l=s.groups.find(g=>g.id===lowerId);
 if(!canJoin(s,u,l))return false;
 const base=l.base;u.ids.push(...l.ids);u.base=base;s.groups.splice(s.groups.indexOf(l),1);
 if(s.bowlGroup===l.id)s.bowlGroup=u.id;else if(s.bowlGroup===u.id)s.bowlGroup=null;
 if(s.pouring?.group===l.id)s.pouring=null;
 return true
}
export function removeCup(s,id){
 const c=cupOf(s,id),g=groupOf(s,id);if(!c||amount(c)||g.ids.length!==1||g.base||g.top)return false;
 s.groups=s.groups.filter(x=>x!==g);s.cups=s.cups.filter(x=>x!==c);if(s.bowlGroup===g.id)s.bowlGroup=null;if(s.pouring?.group===g.id)s.pouring=null;s.selected=s.cups[0]?.id??null;return true
}
export function totals(s){
 const out=inventory();for(const c of s.cups)for(const l of c.layers)out[l.kind]+=l.amount;
 return out
}
export function valid(s){
 const t=totals(s),ids=s.groups.flatMap(g=>g.ids);
 return ids.length===s.cups.length&&new Set(ids).size===ids.length&&s.cups.every(c=>ids.includes(c.id)&&amount(c)<=c.capacity&&c.layers.every(l=>l.amount>0&&Number.isInteger(l.amount)))&&Object.keys(ingredients).every(k=>t[k]+s.bowl[k]+s.spill[k]===s.added[k]&&s.bags[k]>=0)
}
export function volume(n){const whole=Math.floor(n/UNIT),fraction=n%UNIT;const f={0:"",250:"¼",500:"½",750:"¾"}[fraction];return f!==undefined?(whole?whole+(f?" ":""):"")+f||"0":(n/UNIT).toFixed(2).replace(/0$/,"").replace(/\.$/,"")}

// Assembly is a visual convenience in the sandbox, not an engineered automatic linkage.
// Only the membrane that forms the new junction is released after the lock motion.
export function assemble(s,upperId,lowerId){
 const upper=s.groups.find(g=>g.id===upperId),lower=s.groups.find(g=>g.id===lowerId);
 if(!canJoin(s,upper,lower))return null;
 const moving=upper.ids.slice(),gate=moving.at(-1),wasClosed=cupOf(s,gate).closed;
 if(!join(s,upperId,lowerId))return null;
 return {moving,gate,wasClosed};
}
export function finishAssembly(s,assembly,rotation){
 for(const id of assembly.moving)cupOf(s,id).rotation+=rotation;
 cupOf(s,assembly.gate).closed=false;
}
