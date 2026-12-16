import {design,lockOrientation} from "./model.js";
import {drawCup,drawLid,cupHeight} from "./app.js";
import {UNIT,CAPACITIES,MAX_CUPS,ingredients,amount,groupOf,cupOf,fresh,addCup,tick,split,canJoin,join,removeCup,totals,valid,volume,assemble,finishAssembly,reachableRoom} from "./sim-model.js";
const $=id=>document.getElementById(id),NS="http://www.w3.org/2000/svg";
let s=fresh(),history=[],joining=null,message="",frame=0,bagDrag=null,suppressBagClick=false;
let palette=false,assembly=null,drag=null,sceneLayout=[],suppressCupClick=false;
let demo=null,gateMotion=null,separation=null;
const SC=.82, SEAM=design.cupView.seam*SC, BASE=234, HEAD=64;
const cupH=c=>Math.max(44,cupHeight(c.capacity/250)*SC);
const groupH=g=>g.ids.reduce((v,id)=>v+cupH(cupOf(s,id)),0)+Math.max(0,g.ids.length-1)*SEAM;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const ease=t=>t*t*(3-2*t);
const sum=o=>Object.values(o).reduce((n,v)=>n+v,0);
const selected=()=>cupOf(s,s.selected);
const group=()=>groupOf(s,s.selected);
const clone=x=>JSON.parse(JSON.stringify(x));
function save(){history.push(clone(s));if(history.length>60)history.shift()}
function say(value){message=value;$("lab-message").textContent=value}
function mutate(fn,notice=""){if(assembly||gateMotion||separation||drag?.moving||drag?.ghost||(demo&&!demo.acting))return;save();if(fn()===false){history.pop();return}joining=null;say(notice);if(!valid(s))throw Error("Invalid lab state");render()}
function svg(root,tag,attrs={},text){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;root.append(e);return e}
function label(root,x,y,value,attrs={}){return svg(root,"text",{x,y,fill:"#c2c2c2","text-anchor":"middle","font-size":11,...attrs},value)}
function button(root,name,fn,{disabled=false,pressed=null,warning=false,aria=name}={}){
 const b=document.createElement("button");b.type="button";b.textContent=name;b.disabled=disabled;b.setAttribute("aria-label",aria);
 if(pressed!==null)b.setAttribute("aria-pressed",String(pressed));if(warning)b.className="lab-warn";
 b.addEventListener("click",fn);root.append(b);return b
}
function select(id){
 if(assembly||gateMotion||separation||suppressCupClick||demo)return;
 const target=groupOf(s,id);
 if(joining){
  const source=s.groups.find(g=>g.id===joining.id);
  if(!target||source===target){say("Choose a different stack.");return}
  const upper=joining.side==="above"?source:target,lower=joining.side==="above"?target:source;
  if(!canJoin(s,upper,lower)){say("Remove the lids between these stacks.");return}
  startAssembly(upper.id,lower.id);return
 }
 s.selected=id;say("");render()
}
function membrane(id){
 if(assembly||gateMotion||separation||suppressCupClick||demo)return;
 if(joining){select(id);return}
 animateMembrane(id,!cupOf(s,id).closed)
}
function beginJoin(side){if(assembly||separation||demo)return;const g=group();if(!g)return;joining={id:g.id,side};say("Tap another stack.");render()}
// Shared flour icon: angular paper sack, open mouth and a simple wheat mark.
function bagArt(root,kind,x=0,y=0,scale=1,angle=0,moving=angle!==0){
 const g=svg(root,"g",{transform:"translate("+x+" "+y+") rotate("+angle+") scale("+scale+")",...(moving?{class:"motion-part"}:{})});
 const ink=moving?"var(--motion)":"#eeeeee";
 const art=svg(g,"g",{fill:"none","stroke-width":1.7,"stroke-linecap":"square","stroke-linejoin":"miter"});
 svg(art,"path",{d:"M-13 -16 H13 L16 16 L11 20 H-11 L-16 16 Z",fill:"#080808",stroke:ink});
 svg(art,"path",{d:"M-13 -16 L-9 -20 H9 L13 -16 M-10 20 L-11 15 H11 L10 20",stroke:ink});
 svg(art,"path",{d:"M0 10 V-9 M0 4 L-6 -2 M0 4 L6 -2 M0 -3 L-5 -8 M0 -3 L5 -8",stroke:ink});
 return g
}
function hit(root,attrs,fn,description){
 const rect=svg(root,"rect",{...attrs,fill:"transparent",class:"lab-hit",tabindex:0,role:"button","aria-label":description});
 rect.addEventListener("click",fn);rect.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fn()}});return rect
}
// Status and actuator are the same visible control; draw last so adjacent cups cannot hide it.
function gateControl(root,{id,cx,cy,cell,sc,pos,moving=false,groupId,index,hasLower}){
 const closed=pos===100,open=pos===0,w=36,h=36;
 const x=clamp(cx+design.outerRadius*sc+4,1,323),y=cy-h/2;
 const color=moving?"var(--motion)":demo?"#eeeeee":"var(--focus)";
 if(!demo){
  const b=hit(root,{x,y,width:w,height:h,rx:0,"data-cup":id,"data-gate":id},()=>membrane(id),(closed?"Closed. Open":"Open. Close")+" "+volume(cupOf(s,id).capacity)+" cup membrane");
  b.setAttribute("fill","#000");b.setAttribute("stroke","#777");b.setAttribute("stroke-width",".8");b.setAttribute("aria-pressed",String(closed));b.setAttribute("class","lab-hit gate-control");
 }
 const icon=svg(root,"circle",{cx:x+w/2,cy,r:7,fill:closed?color:"none",stroke:color,"stroke-width":1.8,"pointer-events":"none"});
 if(!open&&!closed)svg(root,"path",{d:"M"+(x+w/2)+" "+(cy-7)+" A7 7 0 0 1 "+(x+w/2)+" "+(cy+7)+" Z",fill:color,"pointer-events":"none"});
 if(hasLower&&!demo&&!separation&&!assembly){
  const ww=34,hh=34,xx=Math.max(1,cx-design.outerRadius*sc-ww-3),sy=cy-hh/2;
  const detach=hit(root,{x:xx,y:sy,width:ww,height:hh,rx:0,"data-detach":groupId,"data-index":index},()=>{if(!suppressCupClick)startSeparation(groupId,index)},"Detach cups at this seam");
  detach.setAttribute("fill","#000");detach.setAttribute("stroke","#777");detach.setAttribute("class","lab-hit seam-control");
  // The two arrows gently move outward, without pictorial detail or flashing.
  const arrows=svg(root,"g",{transform:"translate("+(xx+ww/2)+" "+cy+")",class:"separation-icon",fill:"none",stroke:"#eee","stroke-width":1.65,"stroke-linecap":"square","stroke-linejoin":"miter","pointer-events":"none"});
  svg(arrows,"path",{d:"M0 -3 V-10 M-4 -6 L0 -10 L4 -6",class:"separation-up"});
  svg(arrows,"path",{d:"M0 3 V10 M-4 6 L0 10 L4 6",class:"separation-down"});

 }
}
function accessoryAction(groupId,kind){
 const g=s.groups.find(g=>g.id===groupId);if(!g)return false;
 return mutate(()=>{
  if(!g.ids.includes(s.selected))s.selected=g.ids.at(-1);
  if(kind==="top"){g.top=!g.top;if(g.top&&s.pouring?.group===g.id)s.pouring=null}
 
 });
}
function sceneAccessory(root,g,kind,x,y,w,h){
 if(demo)return;
 hit(root,{x:x-w/2,y:y-h/2,width:w,height:h,rx:0,"data-accessory":kind,"data-group":g.id},()=>{if(!suppressCupClick)accessoryAction(g.id,kind)},"Remove "+(kind+" lid"));
}
function pose(g){
 if(g.pose)return g.pose;
 const last=s.groups.slice(0,s.groups.indexOf(g)).at(-1);
 const bottom=last?Math.max(BASE,pose(last).bottom+groupH(g)+84):Math.max(BASE,HEAD+groupH(g));
 return g.pose={cx:162,bottom};
}
function layoutPose(g){
 const p=pose(g);
 if(assembly?.relocation?.id===g.id){const r=assembly.relocation,q=ease(clamp(assembly.progress/.26,0,1));return {cx:r.from.cx+(p.cx-r.from.cx)*q,bottom:r.from.bottom+(p.bottom-r.from.bottom)*q}}
 if(separation&&separation.id===g.id){
  const q=ease(clamp((separation.progress-.32)/.68,0,1));
  return {cx:p.cx,bottom:separation.from+(p.bottom-separation.from)*q};
 }
 if(separation&&separation.lower===g.id){
  const q=ease(clamp((separation.progress-.32)/.68,0,1));
  return {cx:p.cx,bottom:separation.lowerFrom+(p.bottom-separation.lowerFrom)*q};
 }
 return p
}
function startSeparation(groupId,index){
 if(assembly||gateMotion||separation||(demo&&!demo.acting))return false;
 const g=s.groups.find(g=>g.id===groupId);
 if(!g||index<=0||index>=g.ids.length)return false;
 const p={...pose(g)},fullH=groupH(g),top=p.bottom-fullH;
 const upperIds=g.ids.slice(0,index),upperH=upperIds.reduce((n,id)=>n+cupH(cupOf(s,id)),0)+SEAM*(index-1);
 const seamBottom=top+upperH,originalRotation=cupOf(s,upperIds.at(-1)).rotation;
 save();if(!split(s,groupId,index)){history.pop();return false}
 s.flows=[];
 const lower=s.groups[s.groups.indexOf(g)+1];
 const gap=84;
 const above=s.groups.filter(other=>other!==g&&other!==lower&&Math.abs(pose(other).cx-p.cx)<180&&pose(other).bottom<=top).map(other=>pose(other).bottom);
 const minTop=Math.max(HEAD,...above.map(y=>y+76));
 const lift=Math.min(gap,Math.max(0,top-minTop));
 g.pose={cx:p.cx,bottom:seamBottom-lift};
 lower.pose={cx:p.cx,bottom:p.bottom+gap-lift};
 s.selected=g.ids.at(-1);joining=null;say("");
 const finish=()=>{for(const id of upperIds)cupOf(s,id).rotation=lockOrientation(0,1,originalRotation);separation=null;render()};
 if(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches||typeof requestAnimationFrame!=="function"){finish();return true}
 separation={id:g.id,lower:lower.id,from:seamBottom,lowerFrom:p.bottom,ids:upperIds,rotation:originalRotation,progress:0};render();
 let start=null;
 function advance(time){
  if(!separation)return;
  if(start===null)start=time;
  separation.progress=clamp((time-start)/850,0,1);
  if(separation.progress===1){finish();return}
  scene();requestAnimationFrame(advance)
 }
 requestAnimationFrame(advance);return true
}
// The renderer and ingredient clock use exactly the same moving membrane position.
function membraneClosure(c){
 if(gateMotion?.id===c.id)return gateMotion.pos;
 if(assembly?.gate===c.id&&assembly.wasClosed)return Math.round((100*(1-clamp((assembly.progress-.66)/.34,0,1)))/10)*10;
 return c.closed?100:0;
}
function scene(){
 const root=$("lab-scene");root.replaceChildren();sceneLayout=[];const n=s.groups.length;
 if(!n){root.setAttribute("viewBox","0 0 360 370");label(root,180,125,"+");return}
 // One world, one scale. A section keeps its position until moved by the user.
 const sc=SC,cell=360,canvasHeight=370,seam=SEAM,hr=cupH,gh=groupH;
 const layout=new Map(),controls=[],capacities=[];let rowY=0;
 const groups=s.groups.slice().sort((a,b)=>layoutPose(a).bottom-gh(a)-layoutPose(b).bottom+gh(b));
 if(drag?.moving&&drag.source){const i=groups.findIndex(g=>g.id===drag.source);if(i>=0)groups.push(...groups.splice(i,1))}
 for(const g of groups){
   const {cx,bottom:baseline}=layoutPose(g),top0=baseline-gh(g);
   // Compute positions in stack order; paint the lower cups first so the upper rim
   // correctly occludes the receiving cup's contents in the shallow projection.
   let nextTop=top0;const positions=g.ids.map(id=>{const y=nextTop;nextTop+=hr(cupOf(s,id))+seam;return y});
   sceneLayout.push({id:g.id,cx,top:top0,bottom:baseline,sc,cell});
   const selectedGroup=group()?.id===g.id;
   
   if(joining&&g.id!==joining.id)svg(root,"rect",{x:cx-design.outerRadius*sc-3,y:top0-30,width:design.outerRadius*sc*2+6,height:gh(g)+70,rx:0,class:"lab-join-target"});
   for(let i=g.ids.length-1;i>=0;i--){
    const id=g.ids[i],c=cupOf(s,id),h=hr(c),top=positions[i],prev=i?cupOf(s,g.ids[i-1]):null;
    const filled=amount(c),full=filled===c.capacity;
    layout.set(id,{cx,top,bottom:top+h,fillY:top+h*(1-filled/c.capacity),full,sc,group:g.id});
    const moving=assembly?.moving.includes(id), progress=assembly?.progress||0;
    const seating=assembly?Math.min(1,progress/0.26):1;
    const turning=assembly?Math.max(0,Math.min(1,(progress-.26)/.33)):0;
    const separating=separation?.ids.includes(id),dragging=drag?.moving&&drag.source===g.id;
    const shifted=assembly?.origins?.[id]&&progress<.26&&(Math.abs(assembly.origins[id].top-top)>.01||Math.abs(assembly.origins[id].cx-cx)>.01);
    const cupMoving=!!shifted||(!!moving&&progress<.59)||!!separating||!!dragging||(assembly?.relocation?.id===g.id&&progress<.26)||(separation?.lower===g.id&&separation.progress>.32&&pose(g).bottom!==separation.lowerFrom),membraneMoving=gateMotion?.id===id||(assembly?.gate===id&&progress>=.66&&progress<1&&assembly.wasClosed);
    const pos=membraneClosure(c);
    const origin=assembly?.origins?.[id];
    const travel=assembly?ease(clamp(progress/.26,0,1)):1;
    const drawX=origin?origin.cx+(cx-origin.cx)*travel:cx;
    const y=origin?origin.top+(top-origin.top)*travel:top-(moving?26*(1-seating):0);
    // Approach the entry angle before seating; the lock turn ends at the lower cup’s orientation.
    const entry=moving?lockOrientation(0,1,assembly.targetRotation):c.rotation;
    const rotation=separating?lockOrientation(1-ease(clamp(separation.progress/.32,0,1)),1,separation.rotation):moving?(progress<.26?c.rotation+(entry-c.rotation)*seating:lockOrientation(turning,1,assembly.targetRotation)):c.rotation;
    drawCup(root,{cx:drawX,top:y,height:h,scale:sc,p:pos,flour:amount(c)/250,capacity:c.capacity/250,contents:c.layers.map(l=>({amount:l.amount/250,...ingredients[l.kind]})),selected:s.selected===id&&s.groups.length>1,id:(demo?"demo-":"lab-")+id,rotation,showCapacity:false,surface:!full||!prev||membraneClosure(prev)===100||!amount(prev),moving:cupMoving,membraneMoving});
    // Canonical renderer works in quarter-cup visual units, while quantities remain thousandths.
    if(assembly?.gate===id&&progress>=.26&&progress<.59){const rr=design.outerRadius*sc+8,ey=rr*.24;svg(root,"path",{d:"M"+(cx-rr)+" "+(y+h)+" A"+rr+" "+ey+" 0 0 0 "+(cx+rr*.82)+" "+(y+h+ey*.6)+" l-8 1 m8 -1 l-3 7",stroke:"var(--motion)","stroke-width":1.8,fill:"none","pointer-events":"none"})}
    // Minimum tap target; actual gate has its own compact hit region.
    if(!demo&&!assembly&&!separation)hit(root,{x:cx-design.radius*sc,y:top,width:design.radius*sc*2,height:Math.max(5,h-5),"data-cup":id,"data-body":id},()=>select(id),volume(c.capacity)+" cup, "+volume(amount(c))+" filled");
    capacities.push({cx:drawX,cy:y+h/2,sc,cell,capacity:c.capacity,moving:cupMoving});
    controls.push({id,cx:drawX,cy:y+h,cell,sc,pos,moving:cupMoving||membraneMoving,groupId:g.id,index:i+1,hasLower:i<g.ids.length-1});
   }
   const rimRadius=design.outerRadius*sc,ellipseDepth=rimRadius*Math.cos(design.cupView.tilt),rimDepth=design.rimDepth*sc*Math.sin(design.cupView.tilt);
   if(g.top){const y=top0-4;drawLid(root,{cx,cy:y,scale:sc});sceneAccessory(root,g,"top",cx,y-ellipseDepth*.5,rimRadius*1.8,Math.max(18,ellipseDepth))}
   // Keep an unobstructed fall zone below the mechanism, with no catch vessel.
   let bottomY=baseline+ellipseDepth+rimDepth;
   const drainY=bottomY+48;
   bottomY=drainY;
   const last=layout.get(g.ids.at(-1));if(last)last.drainY=drainY;
   const fill=g.ids.reduce((v,id)=>v+amount(cupOf(s,id)),0),cap=g.ids.reduce((v,id)=>v+cupOf(s,id).capacity,0);
   const captionY=bottomY+16;
   if(!demo&&n===1)label(root,cx,captionY,volume(fill)+" / "+volume(cap)+" cup",{"font-size":11,fill:selectedGroup?"#e5e5e5":"#afafaf","font-weight":selectedGroup?600:400});
   
   rowY=Math.max(rowY,n===1&&!demo?captionY+20:bottomY+20);
   // Keep the bag visible through its final recorded pour tick, including auto-stop.
   const activePour=s.pouring?.group===g.id?s.pouring:null;
   const lastPour=s.flows.find(f=>f.from===null&&f.group===g.id&&f.to===g.ids[0]);
   const visiblePour=activePour||lastPour;
   if(visiblePour){bagArt(root,visiblePour.kind,cx+13,top0-36,.9,-120,!assembly&&!gateMotion&&!separation);if(!demo&&activePour)hit(root,{x:cx-7,y:top0-56,width:40,height:40},()=>{if(!demo){s.pouring=null;s.flows=s.flows.filter(f=>f.from!==null);render()}},"Stop pouring")}
 }
 const height=Math.max(canvasHeight,Math.ceil(rowY),drag?.moving?drag.canvasHeight:0);
 root.setAttribute("viewBox","0 0 360 "+height);
 for(const c of capacities){
  const edge=c.cx-design.radius*c.sc,outer=c.cx-design.outerRadius*c.sc;
  const x=outer-5,y=c.cy,color=c.moving?"var(--motion)":"#eeeeee",right=x<52;
  const text=volume(c.capacity)+(c.cell>=200?(c.capacity>1000?" cups":" cup"):"");
  const labelX=right?c.cx+design.radius*c.sc+7:x-2;
  svg(root,"path",{d:right?"M"+(c.cx+design.radius*c.sc)+" "+y+" h5":"M"+(edge-2)+" "+y+" H"+(x+2),stroke:"#777777","stroke-width":.7,"pointer-events":"none"});
  label(root,labelX,y+4,text,{"text-anchor":right?"start":"end","font-size":12,"font-weight":600,fill:color,"pointer-events":"none"});
 }
 for(const grip of Array.from(root.querySelectorAll?.(".live-grip-hit")||[]))root.append(grip);
 for(const control of controls)gateControl(root,control);
 if(drag?.target)drawSnapGuide(root,drag.target);
 for(const f of separation||(assembly&&assembly.progress<.66)?[]:s.flows){
  const to=layout.get(f.to),from=layout.get(f.from);
  // A recorded transfer belongs only to its original, still-connected stack.
  if((f.from!=null&&(!from||from.group!==f.group))||(f.to!=null&&(!to||to.group!==f.group)))continue;
  const p=from||to;if(!p)continue;
  // Small openings emit a narrow trickle near the exposed edge of the passage.
  const source=from?cupOf(s,f.from):null,closure=source?membraneClosure(source):0;
  const fraction=1-closure/100;if(fraction<=0)continue;
  const sweep=design.initialSweep+(2*Math.PI*(design.sectors-1)/design.sectors-design.initialSweep)*closure/100;
  const a=sweep/2+(design.cupView.orientation+(source?.rotation||0))*Math.PI/180;
  const off=source?design.radius*p.sc*.65*closure/100:0;
  const streamX=p.cx+off*Math.cos(a);
  const y1=from?from.bottom+off*Math.sin(a)*Math.cos(design.cupView.tilt):to.top-29;
  // End at the actual receiving surface (or the empty floor), not a fixed
  // distance below the top rim. A packed, connected column has no air gap.
  if(from&&to?.full)continue;
  const y2=to?to.fillY+off*Math.sin(a)*Math.cos(design.cupView.tilt):(from.drainY||from.bottom+25);
  if(y2<=y1)continue;
  const count=to?Math.min(48,Math.max(1,Math.ceil(f.amount/9)*Math.ceil((y2-y1)/35))):Math.min(32,Math.max(1,Math.ceil(f.amount/4))),material=ingredients[f.kind];
  for(let i=0;i<count;i++){
   const q=((i*17+frame*29)%100)/100;
   svg(root,"circle",{cx:streamX+((i*19)%17-8)*Math.max(.55,p.sc)*Math.max(.15,fraction)*(f.to?1:1+q),cy:y1+(y2-y1)*q,r:material.grain*.8,fill:"var(--motion)",opacity:f.to?.95:Math.max(.08,1-q*q),class:"lab-flow"});
  }
 }
}
function startPour(g,kind){
 if(!g||g.top||!s.bags[kind]||joining||assembly||gateMotion||separation||(demo&&!demo.acting))return false;
 if(reachableRoom(s,g)===0){say("Cup is full.");return false}
 save();s.ingredient=kind;s.pouring={group:g.id,kind,stopAtFull:true};say("");render();return true
}
function tapBag(kind){
 if(assembly||gateMotion||separation||demo)return;
 if(s.pouring?.kind===kind){s.pouring=null;s.flows=s.flows.filter(f=>f.from!==null);say("");render();return}
 const g=group()||s.groups[0];
 if(!g){say("Add a cup.");return}
 if(g.top){say("Remove the top lid to pour.");return}
 if(!s.bags[kind]){mutate(()=>{s.bags[kind]=8000;s.ingredient=kind});return}
 startPour(g,kind)
}
function attachBagGesture(b,kind){
 b.addEventListener("pointerdown",e=>{
  if(assembly||gateMotion||separation||demo||e.button!==0)return;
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
  if(!d.ghost){
   // Handle touch release directly; a synthetic click is not required on Safari.
   if(e.type==="pointerup"){suppressBagClick=true;setTimeout(()=>{suppressBagClick=false},350);tapBag(kind)}
   return
  }
  d.ghost.remove();suppressBagClick=true;
  // A pointer-generated click follows pointerup; suppress it without swallowing future taps.
  setTimeout(()=>{suppressBagClick=false},350);
  if(e.type!=="pointerup")return;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-cup]");
  if(!target){say("Drop the bag on a cup.");return}
  const id=Number(target.getAttribute("data-cup")),g=groupOf(s,id);
  if(g?.top){say("Remove the top lid to pour.");return}
  if(g){s.selected=g.ids[0];startPour(g,kind)}
 };
 b.addEventListener("pointerup",finish);b.addEventListener("pointercancel",finish);b.addEventListener("lostpointercapture",finish);
}
function renderBags(){
 const el=$("lab-bags");el.replaceChildren();
 for(const [kind,material] of Object.entries(ingredients)){
  const b=button(el,"",()=>{if(suppressBagClick||assembly)return;tapBag(kind)},{disabled:!!demo||!!assembly||!!gateMotion||!!separation,pressed:s.pouring?.kind===kind,aria:s.pouring?.kind===kind?"Stop pouring "+kind:"Pour "+kind});b.className="lab-bag";attachBagGesture(b,kind);
  const icon=svg(b,"svg",{viewBox:"-23 -24 46 50","aria-hidden":"true"});bagArt(icon,kind);
  const name=document.createElement("span");name.className="sr-only";name.textContent=material.name;b.append(name);
  const value=document.createElement("small");value.id="bag-"+kind;value.textContent=s.pouring?.kind===kind?"Stop":s.bags[kind]?"Pour flour":"Refill";b.append(value);
 }
}
// Pointer gestures are bound to stable elements, not the redrawable SVG children.
function scenePoint(e){
 const root=$("lab-scene"),ctm=root.getScreenCTM?.();
 if(!ctm)return null;
 const p=root.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(ctm.inverse());
}
function targetFor(e,sourceId=null){
 const p=scenePoint(e);if(!p)return null;
 const source=s.groups.find(g=>g.id===sourceId);
 let best=null;
 for(const l of sceneLayout){
  const g=s.groups.find(g=>g.id===l.id);
  if(!g||g===source)continue;
  const radius=design.outerRadius*l.sc,sp=source?pose(source):null;
  if(Math.abs((sp?.cx??p.x)-l.cx)>radius*.85)continue;
  const bottom=sp?.bottom??p.y,top=sp?sp.bottom-groupH(source):p.y;
  const topDist=Math.abs(bottom-l.top);
  if(canJoin(s,source||{},g)&&topDist<(source?26:58)){
   if(!best||topDist<best.dist)best={...l,side:"above",dist:topDist};
  }
  const lowerDist=Math.abs(top-l.bottom);
  if(source&&canJoin(s,g,source)&&lowerDist<26){
   if(!best||lowerDist<best.dist)best={...l,side:"below",dist:lowerDist};
  }
 }
 return best
}
function drawSnapGuide(root,target){
 const y=target.side==="above"?target.top:target.bottom+8,r=design.outerRadius*target.sc;
 svg(root,"ellipse",{id:"lab-snap",cx:target.cx,cy:y,rx:r+4,ry:r*Math.cos(design.cupView.tilt)+3,fill:"var(--focus)","fill-opacity":.13,stroke:"var(--focus)","stroke-width":1.8,"stroke-dasharray":"4 3","pointer-events":"none"});
}
function clearGuide(){const el=document.getElementById("lab-snap");el?.remove()}
function ghostFor(d){
 const ghost=document.createElement("div");ghost.className="lab-cup-ghost";
 const cups=d.capacity?[{capacity:d.capacity,closed:true,rotation:0,layers:[]}]:s.groups.find(g=>g.id===d.source)?.ids.map(id=>cupOf(s,id))||[];
 const scale=.56,seam=design.cupView.seam*scale,heights=cups.map(c=>cupHeight(c.capacity/250)*scale);
 const h=heights.reduce((a,b)=>a+b,0)+seam*Math.max(0,cups.length-1)+50;
 const icon=svg(ghost,"svg",{viewBox:"0 0 150 "+h,"aria-hidden":"true"});
 ghost.style.width=Math.min(156,Math.max(112,$("lab-scene").getBoundingClientRect().width*.42))+"px";
 let top=23;
 cups.forEach((c,i)=>{
  drawCup(icon,{cx:75,top,height:heights[i],scale,p:c.closed?100:0,capacity:c.capacity/250,flour:amount(c)/250,contents:c.layers.map(l=>({amount:l.amount/250,...ingredients[l.kind]})),rotation:c.rotation,id:"drag-"+i,moving:true,showCapacity:false});
  top+=heights[i]+seam;
 });
 document.body.append(ghost);return ghost
}
function startAssembly(upperId,lowerId,{saved=false}={}){
 if(assembly||separation||gateMotion)return false;
 const u=s.groups.find(g=>g.id===upperId),l=s.groups.find(g=>g.id===lowerId);
 if(!canJoin(s,u,l))return false;
 if(!saved)save();
 const lp={...pose(l)},up=u.pose?{...u.pose}:{cx:lp.cx,bottom:lp.bottom-groupH(l)-SEAM-30},origins={};
 let yy=up.bottom-groupH(u);for(const id of u.ids){origins[id]={cx:up.cx,top:yy};yy+=cupH(cupOf(s,id))+SEAM}
 const lowerH=groupH(l),lowerIds=l.ids.slice();yy=lp.bottom-lowerH;for(const id of lowerIds){origins[id]={cx:lp.cx,top:yy};yy+=cupH(cupOf(s,id))+SEAM}
 const result=assemble(s,upperId,lowerId);if(!result)return false;
 s.flows=[];
 const merged=s.groups.find(g=>g.id===upperId);merged.pose={cx:demo&&s.groups.length>1?up.cx:lp.cx,bottom:Math.max(demo&&s.groups.length>1?up.bottom+SEAM+lowerH:lp.bottom,HEAD+groupH(merged))};
 joining=null;palette=false;say("");s.selected=result.gate;
 let relocation=null;
 if(demo&&s.groups.length>1){const isolated=s.groups.find(g=>g.id!==merged.id);if(isolated){const from={...pose(isolated)};isolated.pose={cx:merged.pose.cx,bottom:merged.pose.bottom+groupH(isolated)+84};relocation={id:isolated.id,from}}}

 const reduce=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
 if(reduce||typeof requestAnimationFrame!=="function"){
  finishAssembly(s,result);render();return true
 }
  assembly={...result,origins,relocation,progress:0};render();
 let start=null;
 const advance=time=>{
  if(!assembly)return;
  if(start===null)start=time;
  assembly.progress=Math.min(1,(time-start)/1450);
  if(assembly.progress===1){finishAssembly(s,assembly);assembly=null;if(!valid(s))throw Error("Invalid assembly");render();return}
  scene();requestAnimationFrame(advance)
 };
 requestAnimationFrame(advance);return true
}
function startDrag(e,opts,host){
 if(assembly||gateMotion||separation||demo||drag||e.button!==0)return;
 const p=opts.source?s.groups.find(g=>g.id===opts.source):null;
 drag={...opts,host,pointer:e.pointerId,x:e.clientX,y:e.clientY,ghost:null,target:null,origin:p?{...pose(p)}:null,start:scenePoint(e),moving:false,canvasHeight:Number($("lab-scene").getAttribute("viewBox")?.split(" ").at(-1))||370};
 host.setPointerCapture?.(e.pointerId);
}
function moveDrag(e){
 const d=drag;if(!d||d.pointer!==e.pointerId||d.gateTap||d.detachTap||d.accessoryTap)return;
 if(!d.ghost&&!d.moving&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;
 if(d.source){
  const g=s.groups.find(g=>g.id===d.source),p=scenePoint(e);if(!g||!p||!d.start)return;
  if(!d.moving){d.moving=true;joining=null;s.selected=g.ids[0];}
  g.pose={cx:clamp(d.origin.cx+p.x-d.start.x,112,245),bottom:clamp(d.origin.bottom+p.y-d.start.y,HEAD+groupH(g),Math.max(370,d.canvasHeight)+80)};
  d.target=targetFor(e,d.source);scene();e.preventDefault();return
 }
 if(!d.ghost){d.ghost=ghostFor(d);joining=null}
 d.ghost.style.left=e.clientX+"px";d.ghost.style.top=e.clientY+"px";
 d.target=targetFor(e,d.source);
 clearGuide();if(d.target)drawSnapGuide($("lab-scene"),d.target);
 e.preventDefault()
}
function endDrag(e){
 const d=drag;if(!d||d.pointer!==e.pointerId)return;drag=null;
 if(d.moving){
  const g=s.groups.find(g=>g.id===d.source);if(!g)return;
  const end={...pose(g)};g.pose=d.origin;
  if(e.type==="pointerup"){save();g.pose=end;const target=d.target;
   if(target){if(target.side==="above")startAssembly(g.id,target.id,{saved:true});else startAssembly(target.id,g.id,{saved:true});}
  }
  suppressCupClick=true;setTimeout(()=>{suppressCupClick=false},200);render();return
 }
 if(!d.ghost){
  if(e.type==="pointerup"&&d.capacity&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<12){
   suppressCupClick=true;setTimeout(()=>{suppressCupClick=false},350);tapSize(d.capacity);return
  }
  if(e.type==="pointerup"&&d.host===$("lab-scene")&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<12){
   if(d.gateTap)membrane(d.gateTap);else if(d.accessoryTap)accessoryAction(d.accessoryTap.group,d.accessoryTap.kind);else if(d.detachTap)startSeparation(d.detachTap.group,d.detachTap.index);else if(d.tapId)select(d.tapId);
   suppressCupClick=true;setTimeout(()=>{suppressCupClick=false},200)
  }
  return
 }
 d.ghost.remove();clearGuide();suppressCupClick=true;
 setTimeout(()=>{suppressCupClick=false},350);
 if(e.type!=="pointerup")return;
 const target=targetFor(e,d.source);
 if(d.capacity){
  const box=$("lab-stage").getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)return;
  save();
  if(!addCup(s,d.capacity)){history.pop();return}
  const added=group();
  const p=scenePoint(e);if(p)added.pose={cx:clamp(p.x,112,245),bottom:Math.max(HEAD+groupH(added),p.y)};
  if(target&&startAssembly(added.id,target.id,{saved:true}))return;
  palette=false;render();
 }else if(target){
  if(target.side==="above")startAssembly(d.source,target.id);
  else startAssembly(target.id,d.source);
 }
}
function tapSize(capacity){
 if(assembly||gateMotion||separation||(demo&&!demo.acting)||s.cups.length>=MAX_CUPS)return;
 const dest=group()||s.groups[0];
 save();
 if(!addCup(s,capacity)){history.pop();return}
 const added=group();
 if(dest&&startAssembly(added.id,dest.id,{saved:true}))return;
 palette=false;say("");render()
}
function renderShelf(){
 const el=$("lab-shelf");el.hidden=!palette;el.replaceChildren();
 $("lab-parts").setAttribute("aria-expanded",String(palette));$("lab-parts-symbol").textContent=palette?"−":"+";$("lab-parts").disabled=!!assembly||s.cups.length>=MAX_CUPS;
 if(!palette)return;
 for(const capacity of CAPACITIES){
  const b=button(el,"",()=>{if(suppressCupClick||assembly)return;tapSize(capacity)},{disabled:s.cups.length>=MAX_CUPS,aria:"Stack "+volume(capacity)+" cup"});
  b.className="lab-size";
  const preview=svg(b,"svg",{viewBox:"0 0 72 80","aria-hidden":"true"});
  const sc=.27,h=cupHeight(capacity/250)*sc;
  drawCup(preview,{cx:36,top:55-h,height:h,scale:sc,p:100,capacity:capacity/250,id:"shelf-"+capacity,showCapacity:false});
  const name=document.createElement("span");name.textContent=volume(capacity);b.append(name);
  b.addEventListener("pointerdown",e=>startDrag(e,{capacity},b));
  b.addEventListener("pointermove",moveDrag);b.addEventListener("pointerup",endDrag);b.addEventListener("pointercancel",endDrag);b.addEventListener("lostpointercapture",endDrag);
 }
}
$("lab-parts").addEventListener("click",()=>{if(assembly||gateMotion||separation||demo)return;palette=!palette;renderShelf()});
const stage=$("lab-scene");
stage.addEventListener("pointerdown",e=>{
 const accessory=e.target.closest?.("[data-accessory]");
 if(accessory){startDrag(e,{accessoryTap:{group:Number(accessory.getAttribute("data-group")),kind:accessory.getAttribute("data-accessory")}},stage);return}
 const seam=e.target.closest?.("[data-detach]");
 if(seam){startDrag(e,{detachTap:{group:Number(seam.getAttribute("data-detach")),index:Number(seam.getAttribute("data-index"))}},stage);return}
 const gate=e.target.closest?.("[data-gate]");
 if(gate){startDrag(e,{gateTap:Number(gate.getAttribute("data-gate"))},stage);return}
 const hit=e.target.closest?.("[data-body]");if(!hit)return;
 const id=Number(hit.getAttribute("data-body")),g=groupOf(s,id);if(g)startDrag(e,{source:g.id,tapId:id},stage);
});
stage.addEventListener("pointermove",moveDrag);stage.addEventListener("pointerup",endDrag);stage.addEventListener("pointercancel",endDrag);stage.addEventListener("lostpointercapture",endDrag);
function context(){
 const el=$("lab-context");el.replaceChildren();$("lab-tools").hidden=true;const c=selected(),g=group();if(!c||!g)return;
 if(assembly||gateMotion||separation||demo)return;
 if(joining){$("lab-tools").hidden=false;button(el,"cancel stack",()=>{joining=null;say("");render()});return}
 if(s.groups.length>1){button(el,"↑ Stack above",()=>beginJoin("above"));button(el,"↓ Stack below",()=>beginJoin("below"))}
 if(g.ids.length===1&&!amount(c)&&!g.top&&s.cups.length>1)button(el,"Remove cup",()=>mutate(()=>removeCup(s,c.id)));
 $("lab-tools").hidden=!el.children.length;

}
function renderAccessories(){
 const el=$("lab-accessories");el.replaceChildren();const g=group();if(!g)return;
 const defs=[
  {name:"Top lid",on:g.top,draw:(r)=>drawLid(r,{cx:34,cy:20,scale:.25}),act:()=>{g.top=!g.top;if(s.pouring?.group===g.id&&g.top)s.pouring=null}}
 ];
 for(const item of defs){
  const b=button(el,"",()=>mutate(item.act),{pressed:item.on,disabled:!!demo||!!assembly||!!gateMotion||!!separation,aria:(item.on?"Remove ":"Place ")+item.name});
  const icon=svg(b,"svg",{viewBox:"0 0 68 37","aria-hidden":"true"});item.draw(icon);
  const text=document.createElement("span");text.textContent=item.name;b.append(text);
  const mark=document.createElement("span");mark.className="accessory-mark";mark.textContent=item.on?"✓":"";b.append(mark)
 }
}
function readout(){
 const c=selected(),g=group();
 $("lab-selection").textContent=c?volume(c.capacity)+" cup · membrane "+(c.closed?"closed":"open"):"No cup selected";
 $("lab-volume").textContent=c?volume(amount(c))+" cup inside":"";
 $("lab-contained").textContent="in cups "+volume(sum(totals(s)));$("lab-contained").hidden=!!demo;
 $("lab-released").textContent=volume(sum(s.released))+" cup"+(sum(s.released)>1000?"s":"")+" released";$("lab-released").hidden=!sum(s.released)||!!demo;
 $("lab-spill").textContent="spill "+volume(sum(s.spill));$("lab-spill").hidden=!sum(s.spill)||!!demo;
 for(const k of Object.keys(ingredients)){const b=$("bag-"+k);if(b){b.textContent=s.pouring?.kind===k?"Stop":s.bags[k]?"Pour flour":"Refill";const parent=b.parentElement;parent?.setAttribute("aria-pressed",String(s.pouring?.kind===k));parent?.setAttribute("aria-label",s.pouring?.kind===k?"Stop pouring "+k:"Pour "+k)}}
 $("lab-undo").disabled=!!demo||!!assembly||!!gateMotion||!!separation||!history.length;$("lab-reset").disabled=!!demo||!!assembly||!!gateMotion||!!separation;
 $("lab-demo").disabled=!!assembly||!!gateMotion||!!separation||!!drag||!!bagDrag||!!demo?.waiting;
 $("lab-parts").disabled=!!demo||!!assembly||!!gateMotion||!!separation||s.cups.length>=MAX_CUPS;
 syncDemo();

}
function render(){renderBags();renderShelf();context();renderAccessories();scene();readout();$("lab-message").textContent=message}
$("lab-reset").addEventListener("click",()=>{if(assembly||gateMotion||separation||demo)return;save();s=fresh();joining=null;palette=false;say("");render()});
$("lab-undo").addEventListener("click",()=>{if(!assembly&&!gateMotion&&!separation&&!demo&&history.length){s=history.pop();s.pouring=null;s.flows=[];joining=null;say("");render()}});
// Demonstration runs actual sandbox operations, not pre-rendered states.
// A visitor may leave at any settled step and continue with the same objects.
function animateMembrane(id,closed){
 const c=cupOf(s,id);if(!c||c.closed===closed||assembly||gateMotion||separation)return;
 save();s.selected=id;
 if(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches||typeof requestAnimationFrame!=="function"){c.closed=closed;render();return}
 gateMotion={id,pos:c.closed?100:0};const from=gateMotion.pos,to=closed?100:0;
 render();let start=null;
 function advance(time){
  if(!gateMotion)return;if(start===null)start=time;
  const q=Math.min(1,(time-start)/650);
  gateMotion.pos=Math.round((from+(to-from)*q)/5)*5;
  if(q===1){c.closed=closed;gateMotion=null;render();return}
  scene();requestAnimationFrame(advance)
 }
 requestAnimationFrame(advance)
}
const demoSteps=[
 {label:"Build your storage.",run:()=>{}},
 {label:"Add a ¼-cup module.",run:()=>tapSize(250)},
 {label:"Add a 2-cup reservoir.",run:()=>tapSize(2000)},
 {label:"Fill with flour.",run:()=>{demo.waiting=true;startPour(groupOf(s,1),"flour")}},
 {label:"Measure ¾ cup.",run:()=>animateMembrane(3,true)},
 {label:"Release ¾ cup.",run:()=>{demo.waiting=true;animateMembrane(1,false)}},
 {label:"Close the bottom.",run:()=>animateMembrane(1,true)},
 {label:"Refill from above.",run:()=>{demo.waiting=true;animateMembrane(3,false)}},
 {label:"Seal above the middle cup.",run:()=>animateMembrane(3,true)},
 {label:"Isolate ¼ cup.",run:()=>animateMembrane(2,true)},
 {label:"Unlock the upper section.",run:()=>startSeparation(groupOf(s,3).id,1)},
 {label:"Remove the ¼-cup portion.",run:()=>startSeparation(groupOf(s,2).id,1)},
 {label:"Reassemble.",run:()=>{demo.waiting=true;startAssembly(groupOf(s,3).id,groupOf(s,1).id)}}
];
function demoBusy(){return !!(assembly||gateMotion||separation||demo?.waiting)}
function syncDemo(){
 const active=!!demo,busy=demoBusy(),done=active&&demo.step===demoSteps.length-1&&!busy;
 $("lab-panel").setAttribute("data-demo",String(active));
 $("lab-heading").textContent=active?"demo":"sandbox";
 $("demo-count").hidden=!active;$("demo-narration").hidden=!active;$("lab-dock").hidden=active;
 $("lab-undo").hidden=active;$("lab-reset").hidden=active;
 for(const id of ["demo-prev","demo-explore","demo-exit"])$(id).hidden=!active;
 const primary=$("lab-demo");
 const name=!active?"Play demonstration":busy?"Step in progress":done?"Continue exploring":"Next demonstration step";
 primary.setAttribute("aria-label",name);primary.setAttribute("title",name);
 primary.setAttribute("data-busy",String(active&&busy));
 // One SVG path, no competing text or SVG hidden-state behavior on Safari.
 const shape=$("demo-play-shape");
 shape.setAttribute("d",!active?"M8 5l12 7-12 7z":busy?"M4 10.5h3v3H4z M10.5 10.5h3v3h-3z M17 10.5h3v3h-3z":done?"M4 12l5 5L20 6": "M6 5l10 7-10 7z M17 5h2v14h-2z");
 shape.setAttribute("fill",done?"none":"currentColor");
 shape.setAttribute("stroke",done?"currentColor":"none");
 shape.setAttribute("stroke-width","2");
 if(!active)return;
 primary.disabled=busy;
 $("demo-step").textContent=demoSteps[demo.step].label;
 $("demo-count").textContent=(demo.step+1)+" / "+demoSteps.length;
 $("demo-prev").disabled=busy||demo.step===0;
 $("demo-explore").disabled=busy;
 $("demo-exit").disabled=busy;
}
function withStageAnchor(change){
 const stage=$("lab-stage");const before=stage.getBoundingClientRect?.().top;
 change();
 const after=stage.getBoundingClientRect?.().top;
 if(Number.isFinite(before)&&Number.isFinite(after)&&Math.abs(after-before)>1&&typeof window!=="undefined")window.scrollBy(0,after-before);
}
function enterDemo(){
 if(demo||assembly||gateMotion||separation||drag||bagDrag)return;
 const previous={s:clone(s),history:history.slice(),palette,joining};
 previous.s.pouring=null;previous.s.flows=[];
 withStageAnchor(()=>{demo={previous,step:0,snapshots:[],waiting:false,acting:false};s=fresh(500);history=[];joining=null;palette=false;say("");render()})
}
function advanceDemo(){
 if(!demo||demoBusy()||demo.step>=demoSteps.length-1)return;
 demo.snapshots.push(clone(s));demo.step++;demo.acting=true;
 try{demoSteps[demo.step].run()}finally{demo.acting=false}
 readout()
}
function retreatDemo(){
 if(!demo||demoBusy()||!demo.step)return;
 s=demo.snapshots.pop();demo.step--;demo.waiting=false;history=[];render()
}
function exitDemo(keep){
 if(!demo||demoBusy())return;
 const old=demo.previous;
 withStageAnchor(()=>{demo=null;
 if(!keep){s=old.s;history=old.history;palette=old.palette;joining=old.joining}
 else {history=[];palette=false;joining=null}
 say("");render()})
}
$("lab-demo").addEventListener("click",()=>{if(!demo)enterDemo();else if(!demoBusy()&&demo.step===demoSteps.length-1)exitDemo(true);else advanceDemo()});
$("demo-prev").addEventListener("click",retreatDemo);
$("demo-exit").addEventListener("click",()=>exitDemo(false));
$("demo-explore").addEventListener("click",()=>exitDemo(true));

render();
// The state clock runs independently of UI actions; pause/resume is not a task step.
setInterval(()=>{
 // Do not transfer across an unseated joint. Once the lock has engaged, the retracting membrane permits flow.
 if(separation||(assembly&&assembly.progress<.66)||(demo&&!demo.waiting&&!gateMotion&&!assembly&&!s.flows.length))return;
 const pouring=!!s.pouring,wasFlowing=s.flows.length>0,changed=tick(s,membraneClosure);frame++;
 if(changed||wasFlowing){if(!valid(s))throw Error("Ingredient conservation failure");scene();readout()}
 if(pouring&&!s.pouring){context();readout()}
 if(demo?.waiting&&!assembly&&!gateMotion&&!separation&&!s.pouring&&!s.flows.length){demo.waiting=false;readout()}
},100);
