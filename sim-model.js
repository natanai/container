// Ideal-volume sandbox. All amounts are integer thousandths of a US cup.
export const UNIT=1000, CAPACITIES=[250,500,1000,2000,4000], MAX_CUPS=8;
export const ingredients=Object.freeze({
 flour:{name:"flour",color:"#d4d4d4",surface:"#ebebeb",rate:105,grain:1}
});
// Rates are demonstration parameters per 100ms tick, not measured material properties.
export const amount=c=>c.layers.reduce((n,l)=>n+l.amount,0);
export const groupOf=(s,id)=>s.groups.find(g=>g.ids.includes(id));
export const cupOf=(s,id)=>s.cups.find(c=>c.id===id);
export const inventory=()=>({flour:0});
export function fresh(capacity=1000){
 const s={cups:[],groups:[],nextId:1,nextGroup:1,selected:null,ingredient:"flour",bags:{flour:8000},added:inventory(),released:inventory(),spill:inventory(),pouring:null,flows:[]};
 addCup(s,capacity);
 s.selected=s.cups[0].id;return s;
}
export function addCup(s,capacity){
 if(!CAPACITIES.includes(capacity)||s.cups.length>=MAX_CUPS)return false;
 const id=s.nextId++,g={id:s.nextGroup++,ids:[id],top:false};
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
// Closure is a percentage: 100 seals the passage; 0 is fully open.
const restingClosure=c=>c.closed?100:0;
export function apertureRate(rate,closure){
 const fraction=Math.max(0,Math.min(1,1-closure/100));
 return fraction===0?0:Math.max(1,Math.round(rate*fraction));
}
export function reachableRoom(s,g,closureOf=restingClosure){
 let room=0;
 for(let i=0;i<g.ids.length;i++){
  const c=cupOf(s,g.ids[i]);room+=c.capacity-amount(c);
  if(closureOf(c)>=100)return room;
 }
 return Infinity;
}
export function tick(s,closureOf=restingClosure){
 s.flows=[];
 const events=new Map();
 function record(g,from,to,kind,n){
  if(!n)return;
  const key=[g.id,from,to,kind].join(":");
  const event=events.get(key);
  if(event)event.amount+=n;
  else{const f={from,to,group:g.id,kind,amount:n};events.set(key,f);s.flows.push(f)}
 }
 for(const g of s.groups){
  const cups=g.ids.map(id=>cupOf(s,id));
  const closures=cups.map(closureOf);
  // Fully open internal passages are not artificial storage floors. Only
  // partial apertures and the external outlet have a shared tick budget.
  const budget=cups.map((c,i)=>closures[i]===0&&i<cups.length-1?Infinity:apertureRate(ingredients.flour.rate,closures[i]));
  function pass(i,kind,n){
   const allowed=Math.min(n,budget[i]);if(allowed<=0)return 0;
   const moved=i+1<cups.length?receive(i+1,kind,allowed):allowed;
   if(i===cups.length-1)s.released[kind]+=moved;
   budget[i]-=moved;
   record(g,cups[i].id,cups[i+1]?.id??null,kind,moved);
   return moved;
  }
  function receive(i,kind,n){
   // Transit is continuous: seek the lowest available space before depositing
   // anything here. Back up only when capacity or a restricted gate requires it.
   const through=pass(i,kind,n);
   const held=Math.min(n-through,cups[i].capacity-amount(cups[i]));
   push(cups[i],{kind,amount:held});
   return through+held;
  }
  // Existing stock drains progressively rather than jumping to a new chamber
  // when a gate opens. Newly arriving material can traverse empty open cups
  // in this same tick, with a flow event at each crossed interface.
  for(let i=cups.length-1;i>=0;i--){
   const c=cups[i],l=c.layers[0];if(!l||closures[i]>=100)continue;
   const moved=pass(i,l.kind,Math.min(l.amount,ingredients[l.kind].rate));
   take(c,moved);
  }
  const p=s.pouring;if(!p||p.group!==g.id)continue;
  if(g.top||!s.bags[p.kind]){s.pouring=null;continue}
  const room=p.stopAtFull?reachableRoom(s,g,closureOf):Infinity;
  const n=Math.min(ingredients[p.kind].rate,s.bags[p.kind],room);
  const accepted=receive(0,p.kind,n);
  const used=p.stopAtFull?accepted:n;
  s.bags[p.kind]-=used;s.added[p.kind]+=used;s.spill[p.kind]+=used-accepted;
  record(g,null,cups[0].id,p.kind,used);
  if(!s.bags[p.kind]||(p.stopAtFull&&reachableRoom(s,g,closureOf)===0))s.pouring=null;
 }
 if(s.pouring&&!s.groups.some(g=>g.id===s.pouring.group))s.pouring=null;
 return s.flows.length>0;
}
export function split(s,groupId,index){
 const g=s.groups.find(g=>g.id===groupId);if(!g||index<=0||index>=g.ids.length)return false;
 const lower={id:s.nextGroup++,ids:g.ids.splice(index),top:false};
 s.groups.splice(s.groups.indexOf(g)+1,0,lower);
 // A bag continues above the upper section.
 return true
}
export function canJoin(s,upper,lower){
 return !!upper&&!!lower&&upper!==lower&&!lower.top;
}
export function join(s,upperId,lowerId){
 const u=s.groups.find(g=>g.id===upperId),l=s.groups.find(g=>g.id===lowerId);
 if(!canJoin(s,u,l))return false;
 u.ids.push(...l.ids);s.groups.splice(s.groups.indexOf(l),1);
 if(s.pouring?.group===l.id)s.pouring=null;
 return true
}
export function removeCup(s,id){
 const c=cupOf(s,id),g=groupOf(s,id);if(!c||amount(c)||g.ids.length!==1||g.top)return false;
 s.groups=s.groups.filter(x=>x!==g);s.cups=s.cups.filter(x=>x!==c);if(s.pouring?.group===g.id)s.pouring=null;s.selected=s.cups[0]?.id??null;return true
}
export function totals(s){
 const out=inventory();for(const c of s.cups)for(const l of c.layers)out[l.kind]+=l.amount;
 return out
}
export function valid(s){
 const t=totals(s),ids=s.groups.flatMap(g=>g.ids);
 return ids.length===s.cups.length&&new Set(ids).size===ids.length&&s.cups.every(c=>ids.includes(c.id)&&amount(c)<=c.capacity&&c.layers.every(l=>l.amount>0&&Number.isInteger(l.amount)))&&Object.keys(ingredients).every(k=>t[k]+s.released[k]+s.spill[k]===s.added[k]&&s.bags[k]>=0)
}
export function volume(n){const whole=Math.floor(n/UNIT),fraction=n%UNIT;const f={0:"",250:"¼",500:"½",750:"¾"}[fraction];return f!==undefined?(whole?whole+(f?" ":""):"")+f||"0":(n/UNIT).toFixed(2).replace(/0$/,"").replace(/\.$/,"")}

// Assembly is a visual convenience in the sandbox, not an engineered automatic linkage.
// Only the membrane that forms the new junction is released after the lock motion.
export function assemble(s,upperId,lowerId){
 const upper=s.groups.find(g=>g.id===upperId),lower=s.groups.find(g=>g.id===lowerId);
 if(!canJoin(s,upper,lower))return null;
 const moving=upper.ids.slice(),gate=moving.at(-1),wasClosed=cupOf(s,gate).closed;
 const targetRotation=cupOf(s,lower.ids[0]).rotation;
 if(!join(s,upperId,lowerId))return null;
 return {moving,gate,wasClosed,targetRotation};
}
export function finishAssembly(s,assembly){
 for(const id of assembly.moving)cupOf(s,id).rotation=assembly.targetRotation;
 cupOf(s,assembly.gate).closed=false;
}
