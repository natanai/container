import {design} from "./model.js";
import {drawCup,drawLid,cupHeight} from "./app.js";
import {UNIT,CAPACITIES,MAX_CUPS,ingredients,amount,groupOf,cupOf,fresh,addCup,tick,split,canJoin,join,removeCup,totals,valid,volume} from "./sim-model.js";
const $=id=>document.getElementById(id),NS="http://www.w3.org/2000/svg";
let s=fresh(),history=[],joining=null,message="",frame=0,bagDrag=null,suppressBagClick=false;
const sum=o=>Object.values(o).reduce((n,v)=>n+v,0);
const selected=()=>cupOf(s,s.selected);
const group=()=>groupOf(s,s.selected);
const clone=x=>JSON.parse(JSON.stringify(x));
function save(){history.push(clone(s));if(history.length>60)history.shift()}
function say(value){message=value;$("lab-message").textContent=value}
function mutate(fn,notice=""){save();if(fn()===false){history.pop();return}joining=null;say(notice);if(!valid(s))throw Error("Invalid lab state");render()}
function svg(root,tag,attrs={},text){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;root.append(e);return e}
function label(root,x,y,value,attrs={}){return svg(root,"text",{x,y,fill:"#b5c6ba","text-anchor":"middle","font-size":11,...attrs},value)}
function button(root,name,fn,{disabled=false,pressed=null,warning=false,aria=name}={}){
 const b=document.createElement("button");b.type="button";b.textContent=name;b.disabled=disabled;b.setAttribute("aria-label",aria);
 if(pressed!==null)b.setAttribute("aria-pressed",String(pressed));if(warning)b.className="lab-warn";
 b.addEventListener("click",fn);root.append(b);return b
}
function select(id){
 const target=groupOf(s,id);
 if(joining){
  const source=s.groups.find(g=>g.id===joining.id);
  if(!target||source===target){say("Choose a different stack.");return}
  const upper=joining.side==="above"?source:target,lower=joining.side==="above"?target:source;
  if(!canJoin(s,upper,lower)){say("Remove the lids between these stacks.");return}
  mutate(()=>{for(const cupId of upper.ids)cupOf(s,cupId).rotation+=design.stack.illustrativeRotation;return join(s,upper.id,lower.id)},"");return
 }
 s.selected=id;say("");render()
}
function membrane(id){
 if(joining){select(id);return}
 mutate(()=>{s.selected=id;const c=cupOf(s,id);c.closed=!c.closed},"")
}
function beginJoin(side){const g=group();if(!g)return;joining={id:g.id,side};say("Tap another stack.");render()}
function bagArt(root,kind,x=0,y=0,scale=1,angle=0){
 const g=svg(root,"g",{transform:"translate("+x+" "+y+") rotate("+angle+") scale("+scale+")"});
 const material=ingredients[kind];
 svg(g,"path",{d:"M-13 -17 L13 -17 L10 -9 Q17 0 17 17 Q17 21 12 21 H-12 Q-17 21 -17 17 Q-17 0 -10 -9Z",fill:material.color,stroke:"#a79e88","stroke-width":.8});
 svg(g,"path",{d:"M-13 -17 H13 M-11 -13 H11 M-12 17 H12",stroke:"#a79e88",fill:"none","stroke-width":1});
 svg(g,"rect",{x:-11,y:-3,width:22,height:14,rx:2,fill:"#26372c"});
 label(g,0,6,kind==="flour"?"F":kind==="sugar"?"S":"R",{fill:"#e9f0e7","font-size":10,"font-weight":650});
 return g
}
function bowlArt(root,x,y,scale,fill,contents){
 const w=52*scale,h=13*scale;
 svg(root,"path",{d:"M"+(x-w)+" "+y+" Q"+x+" "+(y+h*1.2)+" "+(x+w)+" "+y+" Q"+(x+w*.8)+" "+(y+h*2.6)+" "+x+" "+(y+h*2.7)+" Q"+(x-w*.8)+" "+(y+h*2.6)+" "+(x-w)+" "+y+"Z",fill:"#65776b",stroke:"#b1c3b5","stroke-width":1});
 svg(root,"ellipse",{cx:x,cy:y,rx:w,ry:h,fill:fill?"#dcd1b4":"#111e16",stroke:"#b1c3b5"});
 if(fill){const main=Object.keys(contents).sort((a,b)=>contents[b]-contents[a])[0];svg(root,"ellipse",{cx:x,cy:y+2,rx:w*.82,ry:h*.73,fill:ingredients[main].surface})}
}
function hit(root,attrs,fn,description){
 const rect=svg(root,"rect",{...attrs,fill:"transparent",class:"lab-hit",tabindex:0,role:"button","aria-label":description});
 rect.addEventListener("click",fn);rect.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fn()}});return rect
}
function scene(){
 const root=$("lab-scene");root.replaceChildren();const n=s.groups.length;
 if(!n){root.setAttribute("viewBox","0 0 360 250");label(root,180,125,"add a cup below");return}
 // A bench with independent stacks. Keep equal diameters/heights at any given zoom.
 const cols=Math.min(n,n<=2?2:3),cell=360/cols,sc=n===1?1:n===2?.68:.46;
 const seam=design.cupView.seam*sc,hr=c=>cupHeight(c.capacity/250)*sc;
 const gh=g=>g.ids.reduce((v,id)=>v+hr(cupOf(s,id)),0)+Math.max(0,g.ids.length-1)*seam;
 const layout=new Map();let rowY=0;
 for(let start=0;start<n;start+=cols){
  const row=s.groups.slice(start,start+cols),rowH=Math.max(...row.map(gh)),baseline=rowY+Math.max(72,48+rowH);
  for(let j=0;j<row.length;j++){
   const g=row[j],cx=cell*(j+.5),top0=baseline-gh(g);let top=top0;
   const selectedGroup=group()?.id===g.id;
   if(selectedGroup)svg(root,"rect",{x:cx-cell/2+3,y:rowY+3,width:cell-6,height:baseline-rowY+62,rx:10,fill:"#142019","fill-opacity":.45,stroke:"#405849","stroke-width":.65});
   if(joining&&g.id!==joining.id)svg(root,"rect",{x:cx-cell/2+4,y:rowY+4,width:cell-8,height:baseline-rowY+60,rx:9,class:"lab-join-target"});
   for(let i=0;i<g.ids.length;i++){
    const id=g.ids[i],c=cupOf(s,id),h=hr(c),prev=i?cupOf(s,g.ids[i-1]):null;
    layout.set(id,{cx,top,bottom:top+h,sc,group:g.id});
    drawCup(root,{cx,top,height:h,scale:sc,p:c.closed?100:0,flour:amount(c)/250,capacity:c.capacity/250,contents:c.layers.map(l=>({amount:l.amount/250,...ingredients[l.kind]})),selected:s.selected===id,id:"lab-"+id,rotation:c.rotation,surface:!prev||prev.closed||!amount(prev)});
    // Canonical renderer works in quarter-cup visual units, while quantities remain thousandths.
    if(c.closed)svg(root,"path",{d:"M"+(cx-design.radius*sc*.82)+" "+(top+h)+" H"+(cx+design.radius*sc*.82),stroke:"#91bea0","stroke-width":2.3,"pointer-events":"none"});
    // Minimum tap target; actual gate has its own compact hit region.
    hit(root,{x:cx-design.radius*sc,y:top,width:design.radius*sc*2,height:Math.max(5,h-5),"data-cup":id},()=>select(id),volume(c.capacity)+" cup, "+volume(amount(c))+" filled");
    hit(root,{x:cx-design.outerRadius*sc,y:top+h-4,width:design.outerRadius*sc*2,height:Math.max(10,seam+5),"data-cup":id},()=>membrane(id),(c.closed?"Open":"Close")+" "+volume(c.capacity)+" cup membrane");
    top+=h+seam;
   }
   if(g.top)drawLid(root,{cx,cy:top0-3,scale:sc});
   if(g.base)drawLid(root,{cx,cy:baseline+design.rimDepth*sc*Math.sin(design.cupView.tilt)+3,scale:sc});
   if(s.bowlGroup===g.id)bowlArt(root,cx,baseline+28,Math.min(sc,1),sum(s.bowl),s.bowl);
   const fill=g.ids.reduce((v,id)=>v+amount(cupOf(s,id)),0),cap=g.ids.reduce((v,id)=>v+cupOf(s,id).capacity,0);
   label(root,cx,baseline+60,volume(fill)+" / "+volume(cap)+" cup",{"font-size":10,fill:selectedGroup?"#d3e3d6":"#9eafa2"});
   if(s.pouring?.group===g.id)bagArt(root,s.pouring.kind,cx+Math.min(cell*.26,45),top0-30,.72,-42);
  }
  rowY=baseline+72;
 }
 root.setAttribute("viewBox","0 0 360 "+Math.max(235,rowY));
 for(const f of s.flows){
  const to=layout.get(f.to),from=layout.get(f.from);
  const p=to||from;if(!p)continue;
  const y1=from?from.bottom:to.top-29,y2=to?to.top+Math.min(8,(to.bottom-to.top)*.3):from.bottom+25;
  const count=Math.min(10,Math.max(3,Math.ceil(f.amount/20))),material=ingredients[f.kind];
  for(let i=0;i<count;i++){
   const q=((i*17+frame*29)%100)/100;
   svg(root,"circle",{cx:p.cx+((i*19)%9-4)*Math.max(.55,p.sc),cy:y1+(y2-y1)*q,r:material.grain*.8,fill:material.surface,opacity:.88,class:"lab-flow"});
  }
 }
}
function startPour(g,kind){
 if(!g||g.top||!s.bags[kind]||joining)return false;
 save();s.ingredient=kind;s.pouring={group:g.id,kind};say("");render();return true
}
function attachBagGesture(b,kind){
 b.addEventListener("pointerdown",e=>{
  if(e.button!==0||!s.bags[kind])return;
  bagDrag={id:e.pointerId,x:e.clientX,y:e.clientY,kind,ghost:null};
  b.setPointerCapture?.(e.pointerId);
 });
 b.addEventListener("pointermove",e=>{
  const d=bagDrag;if(!d||d.id!==e.pointerId)return;
  if(!d.ghost&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)return;
  if(!d.ghost){
   d.ghost=document.createElement("div");d.ghost.className="lab-bag-ghost";
   const icon=svg(d.ghost,"svg",{viewBox:"-23 -24 46 50"});bagArt(icon,kind,0,0,1,-35);
   document.body.append(d.ghost);
  }
  d.ghost.style.left=e.clientX+"px";d.ghost.style.top=e.clientY+"px";
 });
 const finish=e=>{
  const d=bagDrag;if(!d||d.id!==e.pointerId)return;bagDrag=null;
  if(!d.ghost)return;
  d.ghost.remove();suppressBagClick=true;
  // A pointer-generated click follows pointerup; suppress it without swallowing future taps.
  setTimeout(()=>{suppressBagClick=false},0);
  if(e.type==="pointercancel")return;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-cup]");
  if(!target){say("Drop the bag on a cup.");return}
  const id=Number(target.getAttribute("data-cup")),g=groupOf(s,id);
  if(g?.top){say("Remove the top lid to pour.");return}
  if(g){s.selected=g.ids[0];startPour(g,kind)}
 };
 b.addEventListener("pointerup",finish);b.addEventListener("pointercancel",finish);
}
function renderBags(){
 const el=$("lab-bags");el.replaceChildren();
 for(const [kind,material] of Object.entries(ingredients)){
  const b=button(el,"",()=>{if(suppressBagClick)return;s.ingredient=kind;if(s.pouring)s.pouring=null;say("");render()},{pressed:s.ingredient===kind,aria:"Select "+kind});b.className="lab-bag";attachBagGesture(b,kind);
  const icon=svg(b,"svg",{viewBox:"-23 -24 46 50","aria-hidden":"true"});bagArt(icon,kind);
  const name=document.createElement("span");name.textContent=material.name;b.append(name);
  const value=document.createElement("small");value.id="bag-"+kind;value.textContent=volume(s.bags[kind])+" cup";b.append(value);
 }
}
function renderShelf(){
 const el=$("lab-shelf");el.replaceChildren();
 for(const capacity of CAPACITIES)button(el,"+ "+volume(capacity),()=>mutate(()=>addCup(s,capacity)),{disabled:s.cups.length>=MAX_CUPS,aria:"Add "+volume(capacity)+" cup"});
}
function context(){
 const el=$("lab-context");el.replaceChildren();const c=selected(),g=group();if(!c||!g)return;
 if(joining){button(el,"cancel stack",()=>{joining=null;say("");render()});return}
 const i=g.ids.indexOf(c.id);
 button(el,c.closed?"Open membrane":"Close membrane",()=>membrane(c.id),{pressed:c.closed});
 button(el,g.top?"Remove top lid":"+ Top lid",()=>mutate(()=>{g.top=!g.top;if(s.pouring?.group===g.id&&g.top)s.pouring=null}));
 button(el,g.base?"Remove base lid":"+ Base lid",()=>mutate(()=>{g.base=!g.base}),{pressed:g.base});
 if(i>0)button(el,"Detach above",()=>mutate(()=>split(s,g.id,i)));
 if(i<g.ids.length-1)button(el,"Detach below",()=>mutate(()=>split(s,g.id,i+1)));
 if(s.groups.length>1){button(el,"Stack above…",()=>beginJoin("above"));button(el,"Stack below…",()=>beginJoin("below"))}
 if(g.ids.length===1&&!amount(c)&&!g.top&&!g.base)button(el,"Remove cup",()=>mutate(()=>removeCup(s,c.id)));
 if(!s.bags[s.ingredient])button(el,"Refill "+s.ingredient,()=>mutate(()=>{s.bags[s.ingredient]=8000}));
}
function readout(){
 const c=selected(),g=group();
 $("lab-selection").textContent=c?volume(c.capacity)+" cup · "+(c.closed?"closed":"open"):"No cup selected";
 $("lab-volume").textContent=c?volume(amount(c))+" cup inside":"";
 $("lab-contained").textContent="in cups "+volume(sum(totals(s)));
 $("lab-caught").textContent="bowl "+volume(sum(s.bowl));
 $("lab-spill").textContent="spill "+volume(sum(s.spill));
 for(const k of Object.keys(ingredients)){const b=$("bag-"+k);if(b)b.textContent=volume(s.bags[k])+" cup"}
 $("lab-pour").textContent=s.pouring?"Stop pouring":"Pour "+s.ingredient;
 $("lab-pour").setAttribute("aria-pressed",String(!!s.pouring));
 $("lab-pour").disabled=!s.pouring&&(!g||g.top||!s.bags[s.ingredient]||!!joining);
 $("lab-bowl").textContent=g&&s.bowlGroup===g.id?"Remove bowl":"Place bowl";
 $("lab-bowl").disabled=!g||!!joining;
 $("lab-bowl").setAttribute("aria-pressed",String(!!g&&s.bowlGroup===g.id));
 $("lab-undo").disabled=!history.length;
}
function render(){renderBags();renderShelf();context();scene();readout();$("lab-message").textContent=message}
$("lab-pour").addEventListener("click",()=>{
 if(s.pouring){s.pouring=null;say("");render();return}
 const g=group();if(!g||g.top||!s.bags[s.ingredient])return;
 startPour(g,s.ingredient)
});
$("lab-bowl").addEventListener("click",()=>{const g=group();if(g)mutate(()=>{s.bowlGroup=s.bowlGroup===g.id?null:g.id})});
$("lab-reset").addEventListener("click",()=>{save();s=fresh();joining=null;say("");render()});
$("lab-undo").addEventListener("click",()=>{if(history.length){s=history.pop();s.pouring=null;s.flows=[];joining=null;say("");render()}});
render();
// The state clock runs independently of UI actions; pause/resume is not a task step.
setInterval(()=>{
 const pouring=!!s.pouring,wasFlowing=s.flows.length>0,changed=tick(s);frame++;
 if(changed||wasFlowing){if(!valid(s))throw Error("Ingredient conservation failure");scene();readout()}
 if(pouring&&!s.pouring){context();readout()}
},100);
