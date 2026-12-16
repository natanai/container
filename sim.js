import {design,lockOrientation} from "./model.js";
import {drawCup,drawLid,cupHeight} from "./app.js";
import {UNIT,CAPACITIES,MAX_CUPS,ingredients,amount,groupOf,cupOf,fresh,addCup,tick,split,canJoin,join,removeCup,totals,valid,volume,assemble,finishAssembly,reachableRoom} from "./sim-model.js";
const $=id=>document.getElementById(id),NS="http://www.w3.org/2000/svg";
let s=fresh(),history=[],joining=null,message="",frame=0,bagDrag=null,suppressBagClick=false;
let palette=false,assembly=null,drag=null,sceneLayout=[],suppressCupClick=false;
let demo=null,gateMotion=null;
const sum=o=>Object.values(o).reduce((n,v)=>n+v,0);
const selected=()=>cupOf(s,s.selected);
const group=()=>groupOf(s,s.selected);
const clone=x=>JSON.parse(JSON.stringify(x));
function save(){history.push(clone(s));if(history.length>60)history.shift()}
function say(value){message=value;$("lab-message").textContent=value}
function mutate(fn,notice=""){if(assembly||gateMotion||drag?.ghost||(demo&&!demo.acting))return;save();if(fn()===false){history.pop();return}joining=null;say(notice);if(!valid(s))throw Error("Invalid lab state");render()}
function svg(root,tag,attrs={},text){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;root.append(e);return e}
function label(root,x,y,value,attrs={}){return svg(root,"text",{x,y,fill:"#c2c2c2","text-anchor":"middle","font-size":11,...attrs},value)}
function button(root,name,fn,{disabled=false,pressed=null,warning=false,aria=name}={}){
 const b=document.createElement("button");b.type="button";b.textContent=name;b.disabled=disabled;b.setAttribute("aria-label",aria);
 if(pressed!==null)b.setAttribute("aria-pressed",String(pressed));if(warning)b.className="lab-warn";
 b.addEventListener("click",fn);root.append(b);return b
}
function select(id){
 if(assembly||gateMotion||suppressCupClick||demo)return;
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
 if(assembly||gateMotion||suppressCupClick||demo)return;
 if(joining){select(id);return}
 animateMembrane(id,!cupOf(s,id).closed)
}
function beginJoin(side){if(assembly||demo)return;const g=group();if(!g)return;joining={id:g.id,side};say("Tap another stack.");render()}
function bagArt(root,kind,x=0,y=0,scale=1,angle=0,moving=angle!==0){
 const g=svg(root,"g",{transform:"translate("+x+" "+y+") rotate("+angle+") scale("+scale+")",...(moving?{class:"motion-part"}:{})});
 const material=ingredients[kind];
 svg(g,"path",{d:"M-13 -17 L13 -17 L10 -9 Q17 0 17 17 Q17 21 12 21 H-12 Q-17 21 -17 17 Q-17 0 -10 -9Z",fill:material.color,stroke:"#9e9e9e","stroke-width":.8});
 svg(g,"path",{d:"M-13 -17 H13 M-11 -13 H11 M-12 17 H12",stroke:"#9e9e9e",fill:"none","stroke-width":1});
 svg(g,"rect",{x:-11,y:-3,width:22,height:14,rx:0,fill:"#333333"});
 label(g,0,6,"F",{fill:"#eeeeee","font-size":10,"font-weight":650});
 return g
}
function hit(root,attrs,fn,description){
 const rect=svg(root,"rect",{...attrs,fill:"transparent",class:"lab-hit",tabindex:0,role:"button","aria-label":description});
 rect.addEventListener("click",fn);rect.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fn()}});return rect
}
// Status and actuator are the same visible control; draw last so adjacent cups cannot hide it.
function gateControl(root,{id,cx,cy,cell,sc,pos,moving=false,groupId,index,hasLower}){
 const closed=pos===100,open=pos===0,w=cell<200?49:64,h=32;
 const x=cx+design.outerRadius*sc+4,y=cy-h/2;
 const color=moving?"var(--motion)":"#e5e5e5";
 const bg=closed?"#181818":"#000000";
 const name=closed?"closed":open?"open":"moving";
 if(demo){
  svg(root,"circle",{cx:x+5,cy,r:3.4,fill:closed?color:"none",stroke:color,"stroke-width":1.2});
  label(root,x+13,cy+3.5,name,{"text-anchor":"start","font-size":10.5,fill:color});return
 }
 const hitWidth=w;
 const b=hit(root,{x,y,width:hitWidth,height:h,rx:0,"data-cup":id,"data-gate":id},()=>membrane(id),(closed?"Open":"Close")+" "+volume(cupOf(s,id).capacity)+" cup membrane");
 b.setAttribute("fill",bg);b.setAttribute("stroke",moving?"var(--motion)":"#777777");b.setAttribute("stroke-width",".8");b.setAttribute("aria-pressed",String(closed));b.setAttribute("class","lab-hit gate-control");
 svg(root,"circle",{cx:x+8,cy:cy,r:3.4,fill:closed?color:"none",stroke:color,"stroke-width":1.2,"pointer-events":"none"});
 label(root,x+(w+7)/2,cy+3.4,name,{"font-size":cell<200?9.1:10.5,"font-weight":550,fill:color,"pointer-events":"none"});
 if(hasLower){
  const xx=Math.max(2,cx-design.outerRadius*sc-27),ww=25,sy=cy-11;
  const detach=hit(root,{x:xx,y:sy,width:ww,height:22,rx:0,"data-detach":groupId,"data-index":index},()=>{if(!suppressCupClick)mutate(()=>split(s,groupId,index))},"Detach cups at this seam");
  detach.setAttribute("fill","#0f0f0f");detach.setAttribute("stroke","#717171");detach.setAttribute("class","lab-hit seam-control");
  svg(root,"path",{d:"M"+(xx+11.5)+" "+(cy-4)+" v-5 m-3 3 l3 -3 3 3 M"+(xx+11.5)+" "+(cy+4)+" v5 m-3 -3 l3 3 3 -3",stroke:"#cdcdcd",fill:"none","stroke-width":1.25,"stroke-linecap":"round","stroke-linejoin":"round","pointer-events":"none"});
 }
}
function accessoryAction(groupId,kind){
 const g=s.groups.find(g=>g.id===groupId);if(!g)return false;
 return mutate(()=>{
  if(!g.ids.includes(s.selected))s.selected=g.ids.at(-1);
  if(kind==="top"){g.top=!g.top;if(g.top&&s.pouring?.group===g.id)s.pouring=null}
  else if(kind==="base")g.base=!g.base;
 
 });
}
function sceneAccessory(root,g,kind,x,y,w,h){
 if(demo)return;
 hit(root,{x:x-w/2,y:y-h/2,width:w,height:h,rx:0,"data-accessory":kind,"data-group":g.id},()=>{if(!suppressCupClick)accessoryAction(g.id,kind)},"Remove "+(kind+" lid"));
}
function scene(){
 const root=$("lab-scene");root.replaceChildren();sceneLayout=[];const n=s.groups.length;
 if(!n){root.setAttribute("viewBox","0 0 360 370");label(root,180,125,"+");return}
 // A bench with independent stacks. Keep equal diameters/heights at any given zoom.
 const cols=Math.min(n,2),cell=360/cols,sc=n===1?.82:.39;
 const canvasHeight=370,baseDatum=234;
 const seam=design.cupView.seam*sc,hr=c=>Math.max(44,cupHeight(c.capacity/250)*sc);
 const gh=g=>g.ids.reduce((v,id)=>v+hr(cupOf(s,id)),0)+Math.max(0,g.ids.length-1)*seam;
 const layout=new Map(),controls=[],capacities=[];let rowY=0;
 for(let start=0;start<n;start+=cols){
  const row=s.groups.slice(start,start+cols),rowH=Math.max(...row.map(gh)),baseline=rowY+Math.max(n===1?baseDatum:70,58+rowH);
  let rowBottom=baseline+30;
  for(let j=0;j<row.length;j++){
   const g=row[j],offset=(360-cell*row.length)/2,cx=offset+cell*(j+.5)-(n===1?18:8),top0=baseline-gh(g);let top=top0;
   sceneLayout.push({id:g.id,cx,top:top0,bottom:baseline,sc,cell});
   const selectedGroup=group()?.id===g.id;
   
   if(joining&&g.id!==joining.id)svg(root,"rect",{x:offset+cell*j+3,y:rowY+4,width:cell-6,height:baseline-rowY+24,rx:0,class:"lab-join-target"});
   if(g.base)drawLid(root,{cx,cy:baseline+design.rimDepth*sc*Math.sin(design.cupView.tilt)+7,scale:sc});
   for(let i=0;i<g.ids.length;i++){
    const id=g.ids[i],c=cupOf(s,id),h=hr(c),prev=i?cupOf(s,g.ids[i-1]):null;
    layout.set(id,{cx,top,bottom:top+h,sc,group:g.id});
    const moving=assembly?.moving.includes(id), progress=assembly?.progress||0;
    const seating=assembly?Math.min(1,progress/0.26):1;
    const turning=assembly?Math.max(0,Math.min(1,(progress-.26)/.33)):0;
    const opening=assembly?Math.max(0,Math.min(1,(progress-.66)/.34)):0;
    const cupMoving=!!moving&&progress<.59,membraneMoving=gateMotion?.id===id||(assembly?.gate===id&&progress>=.66&&progress<1&&assembly.wasClosed);
    const pos=gateMotion?.id===id?gateMotion.pos:assembly?.gate===id&&assembly.wasClosed?Math.round((100*(1-opening))/10)*10:(c.closed?100:0);
    const y=top-(moving?26*(1-seating):0);
    // Approach the entry angle before seating; the lock turn ends at the lower cup’s orientation.
    const entry=moving?lockOrientation(0,1,assembly.targetRotation):c.rotation;
    const rotation=moving?(progress<.26?c.rotation+(entry-c.rotation)*seating:lockOrientation(turning,1,assembly.targetRotation)):c.rotation;
    drawCup(root,{cx,top:y,height:h,scale:sc,p:pos,flour:amount(c)/250,capacity:c.capacity/250,contents:c.layers.map(l=>({amount:l.amount/250,...ingredients[l.kind]})),selected:s.selected===id&&s.groups.length>1,id:(demo?"demo-":"lab-")+id,rotation,showCapacity:false,surface:!prev||prev.closed||!amount(prev),moving:cupMoving,membraneMoving});
    // Canonical renderer works in quarter-cup visual units, while quantities remain thousandths.
    if(assembly?.gate===id&&progress>=.26&&progress<.59){const rr=design.outerRadius*sc+8,ey=rr*.24;svg(root,"path",{d:"M"+(cx-rr)+" "+(y+h)+" A"+rr+" "+ey+" 0 0 0 "+(cx+rr*.82)+" "+(y+h+ey*.6)+" l-8 1 m8 -1 l-3 7",stroke:"var(--motion)","stroke-width":1.8,fill:"none","pointer-events":"none"})}
    // Minimum tap target; actual gate has its own compact hit region.
    if(!demo)hit(root,{x:cx-design.radius*sc,y:top,width:design.radius*sc*2,height:Math.max(5,h-5),"data-cup":id,"data-body":id},()=>select(id),volume(c.capacity)+" cup, "+volume(amount(c))+" filled");
    capacities.push({cx,cy:y+h/2,sc,cell,capacity:c.capacity,moving:cupMoving});
    controls.push({id,cx,cy:y+h,cell,sc,pos,moving:cupMoving||membraneMoving,groupId:g.id,index:i+1,hasLower:i<g.ids.length-1});
    top+=h+seam;
   }
   const rimRadius=design.outerRadius*sc,ellipseDepth=rimRadius*Math.cos(design.cupView.tilt),rimDepth=design.rimDepth*sc*Math.sin(design.cupView.tilt);
   if(g.top){const y=top0-4;drawLid(root,{cx,cy:y,scale:sc});sceneAccessory(root,g,"top",cx,y-ellipseDepth*.5,rimRadius*1.8,Math.max(18,ellipseDepth))}
   // Keep an unobstructed fall zone below the mechanism, with no catch vessel.
   let bottomY=baseline+ellipseDepth+rimDepth;
   if(g.base){const y=baseline+rimDepth+7;sceneAccessory(root,g,"base",cx,y+ellipseDepth*.6,rimRadius*1.8,Math.max(17,ellipseDepth*.8));bottomY=Math.max(bottomY,y+ellipseDepth+4)}
   const drainY=bottomY+(n===1?48:demo?12:32);
   bottomY=drainY;
   const last=layout.get(g.ids.at(-1));if(last)last.drainY=drainY;
   const fill=g.ids.reduce((v,id)=>v+amount(cupOf(s,id)),0),cap=g.ids.reduce((v,id)=>v+cupOf(s,id).capacity,0);
   const captionY=bottomY+16;
   if(!demo)label(root,cx,captionY,volume(fill)+" / "+volume(cap)+" cup",{"font-size":11,fill:selectedGroup?"#e5e5e5":"#afafaf","font-weight":selectedGroup?600:400});
   if(!demo&&selectedGroup&&s.groups.length>1)svg(root,"path",{d:"M"+(cx-12)+" "+(captionY+5)+" h24",stroke:"var(--focus)","stroke-width":1.4,"pointer-events":"none"});
   rowBottom=Math.max(rowBottom,demo?bottomY+12:captionY+12);
   if(s.pouring?.group===g.id){bagArt(root,s.pouring.kind,cx+Math.min(cell*.26,45),top0-30,.72,-42,!assembly&&!gateMotion);if(!demo)hit(root,{x:cx+Math.min(cell*.26,45)-20,y:top0-48,width:40,height:40},()=>{if(!demo){s.pouring=null;render()}},"Stop pouring")}
  }
  rowY=rowBottom+8;
 }
 root.setAttribute("viewBox","0 0 360 "+Math.max(canvasHeight,Math.ceil(rowY)));
 for(const c of capacities){
  const edge=c.cx-design.radius*c.sc,outer=c.cx-design.outerRadius*c.sc;
  const x=outer-5,y=c.cy,color=c.moving?"var(--motion)":"#eeeeee";
  svg(root,"path",{d:"M"+(edge-2)+" "+y+" H"+(x+2),stroke:"#777777","stroke-width":.7,"pointer-events":"none"});
  const text=volume(c.capacity)+(c.cell>=200?(c.capacity>1000?" cups":" cup"):"");
  label(root,x-2,y+4,text,{"text-anchor":"end","font-size":c.cell>=200?12:11.5,"font-weight":600,fill:color,"pointer-events":"none"});
 }
 for(const control of controls)gateControl(root,control);
 if(drag?.target)drawSnapGuide(root,drag.target);
 for(const f of assembly||gateMotion?[]:s.flows){
  const to=layout.get(f.to),from=layout.get(f.from);
  const p=to||from;if(!p)continue;
  const y1=from?from.bottom:to.top-29,y2=to?to.top+Math.min(8,(to.bottom-to.top)*.3):(from.drainY||from.bottom+25);
  const count=f.to?Math.min(12,Math.max(3,Math.ceil(f.amount/15))):Math.min(32,Math.max(8,Math.ceil(f.amount/4))),material=ingredients[f.kind];
  for(let i=0;i<count;i++){
   const q=((i*17+frame*29)%100)/100;
   svg(root,"circle",{cx:p.cx+((i*19)%17-8)*Math.max(.55,p.sc)*(f.to?1:1+q),cy:y1+(y2-y1)*q,r:material.grain*.8,fill:"var(--motion)",opacity:f.to?.95:Math.max(.08,1-q*q),class:"lab-flow"});
  }
 }
}
function startPour(g,kind){
 if(!g||g.top||!s.bags[kind]||joining||assembly||gateMotion||(demo&&!demo.acting))return false;
 if(reachableRoom(s,g)===0){say("Cup is full.");return false}
 save();s.ingredient=kind;s.pouring={group:g.id,kind,stopAtFull:true};say("");render();return true
}
function tapBag(kind){
 if(assembly||gateMotion||demo)return;
 if(s.pouring?.kind===kind){s.pouring=null;say("");render();return}
 const g=group()||s.groups[0];
 if(!g){say("Add a cup.");return}
 if(g.top){say("Remove the top lid to pour.");return}
 if(!s.bags[kind]){mutate(()=>{s.bags[kind]=8000;s.ingredient=kind});return}
 startPour(g,kind)
}
function attachBagGesture(b,kind){
 b.addEventListener("pointerdown",e=>{
  if(assembly||gateMotion||demo||e.button!==0)return;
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
  const b=button(el,"",()=>{if(suppressBagClick||assembly)return;tapBag(kind)},{disabled:!!demo||!!assembly||!!gateMotion,pressed:s.pouring?.kind===kind,aria:s.pouring?.kind===kind?"Stop pouring "+kind:"Pour "+kind});b.className="lab-bag";attachBagGesture(b,kind);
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
  const radius=design.outerRadius*l.sc;
  if(Math.abs(p.x-l.cx)>Math.min(l.cell*.49,radius+20))continue;
  // The dragged cup's bottom follows the finger. Accept the rim and a generous area around it.
  const topDist=Math.abs(p.y-l.top);
  if(!g.top&&(!source||canJoin(s,source,g))&&p.y>=l.top-60&&p.y<=l.top+Math.max(22,Math.min(62,(l.bottom-l.top)*.65))){
   if(!best||topDist<best.dist)best={...l,side:"above",dist:topDist};
  }
  // A detached stack can also be placed under an existing one; the bottom must be unobstructed.
  if(source&&canJoin(s,g,source)&&p.y>l.bottom+12&&p.y<l.bottom+72){
   const dist=Math.abs(p.y-l.bottom-30);
   if(!best||dist<best.dist)best={...l,side:"below",dist};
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
 if(assembly)return false;
 const u=s.groups.find(g=>g.id===upperId),l=s.groups.find(g=>g.id===lowerId);
 if(!canJoin(s,u,l))return false;
 if(!saved)save();
 const result=assemble(s,upperId,lowerId);if(!result)return false;
 joining=null;palette=false;say("");s.selected=result.gate;
 const reduce=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
 if(reduce||typeof requestAnimationFrame!=="function"){
  finishAssembly(s,result);render();return true
 }
 assembly={...result,progress:0};render();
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
 if(assembly||gateMotion||demo||drag||e.button!==0)return;
 drag={...opts,host,pointer:e.pointerId,x:e.clientX,y:e.clientY,ghost:null,target:null};
 host.setPointerCapture?.(e.pointerId);
}
function moveDrag(e){
 const d=drag;if(!d||d.pointer!==e.pointerId||d.gateTap||d.detachTap||d.accessoryTap)return;
 if(!d.ghost&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;
 if(!d.ghost){d.ghost=ghostFor(d);joining=null}
 d.ghost.style.left=e.clientX+"px";d.ghost.style.top=e.clientY+"px";
 d.target=targetFor(e,d.source);
 clearGuide();if(d.target)drawSnapGuide($("lab-scene"),d.target);
 e.preventDefault()
}
function endDrag(e){
 const d=drag;if(!d||d.pointer!==e.pointerId)return;drag=null;
 if(!d.ghost){
  if(e.type==="pointerup"&&d.capacity&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<12){
   suppressCupClick=true;setTimeout(()=>{suppressCupClick=false},350);tapSize(d.capacity);return
  }
  if(e.type==="pointerup"&&d.host===$("lab-scene")&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<12){
   if(d.gateTap)membrane(d.gateTap);else if(d.accessoryTap)accessoryAction(d.accessoryTap.group,d.accessoryTap.kind);else if(d.detachTap)mutate(()=>split(s,d.detachTap.group,d.detachTap.index));else if(d.tapId)select(d.tapId);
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
  if(target&&startAssembly(added.id,target.id,{saved:true}))return;
  palette=false;render();
 }else if(target){
  if(target.side==="above")startAssembly(d.source,target.id);
  else startAssembly(target.id,d.source);
 }
}
function tapSize(capacity){
 if(assembly||gateMotion||(demo&&!demo.acting)||s.cups.length>=MAX_CUPS)return;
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
$("lab-parts").addEventListener("click",()=>{if(assembly||gateMotion||demo)return;palette=!palette;renderShelf()});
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
 if(assembly||gateMotion||demo)return;
 if(joining){$("lab-tools").hidden=false;button(el,"cancel stack",()=>{joining=null;say("");render()});return}
 if(s.groups.length>1){button(el,"↑ Stack above",()=>beginJoin("above"));button(el,"↓ Stack below",()=>beginJoin("below"))}
 if(g.ids.length===1&&!amount(c)&&!g.top&&!g.base&&s.cups.length>1)button(el,"Remove cup",()=>mutate(()=>removeCup(s,c.id)));
 $("lab-tools").hidden=!el.children.length;

}
function renderAccessories(){
 const el=$("lab-accessories");el.replaceChildren();const g=group();if(!g)return;
 const defs=[
  {name:"Top lid",on:g.top,draw:(r)=>drawLid(r,{cx:34,cy:20,scale:.25}),act:()=>{g.top=!g.top;if(s.pouring?.group===g.id&&g.top)s.pouring=null}},
  {name:"Base lid",on:g.base,draw:(r)=>drawLid(r,{cx:34,cy:20,scale:.25}),act:()=>{g.base=!g.base}}
 ];
 for(const item of defs){
  const b=button(el,"",()=>mutate(item.act),{pressed:item.on,disabled:!!demo||!!assembly||!!gateMotion,aria:(item.on?"Remove ":"Place ")+item.name});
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
 $("lab-undo").disabled=!!demo||!!assembly||!!gateMotion||!history.length;$("lab-reset").disabled=!!demo||!!assembly||!!gateMotion;
 $("lab-demo").disabled=!!demo||!!assembly||!!gateMotion||!!drag||!!bagDrag;
 $("lab-parts").disabled=!!demo||!!assembly||!!gateMotion||s.cups.length>=MAX_CUPS;
 syncDemo();

}
function render(){renderBags();renderShelf();context();renderAccessories();scene();readout();$("lab-message").textContent=message}
$("lab-reset").addEventListener("click",()=>{if(assembly||gateMotion||demo)return;save();s=fresh();joining=null;palette=false;say("");render()});
$("lab-undo").addEventListener("click",()=>{if(!assembly&&!gateMotion&&!demo&&history.length){s=history.pop();s.pouring=null;s.flows=[];joining=null;say("");render()}});
// Demonstration runs actual sandbox operations, not pre-rendered states.
// A visitor may leave at any settled step and continue with the same objects.
function animateMembrane(id,closed){
 const c=cupOf(s,id);if(!c||c.closed===closed||assembly||gateMotion)return;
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
 {label:"Build your storage.",detail:"Start with a ½-cup module.",run:()=>{}},
 {label:"Add a ¼-cup module.",detail:"Choose the measurements you use.",run:()=>tapSize(250)},
 {label:"Add a 2-cup reservoir.",detail:"The locked cups form one container.",run:()=>tapSize(2000)},
 {label:"Fill with flour.",detail:"Open membranes let flour fill the whole stack.",run:()=>{demo.waiting=true;startPour(groupOf(s,1),"flour")}},
 {label:"Measure ¾ cup.",detail:"Seal above the two lower modules.",run:()=>animateMembrane(3,true)},
 {label:"Dispense without disassembling.",detail:"Open the bottom to release ¾ cup.",settled:"¾ cup released.",run:()=>{demo.waiting=true;animateMembrane(1,false)}},
 {label:"Close the bottom.",detail:"The measuring space is ready to refill.",run:()=>animateMembrane(1,true)},
 {label:"Refill from above.",detail:"Open the reservoir membrane. Flour fills the lower cups again.",run:()=>{demo.waiting=true;animateMembrane(3,false)}},
 {label:"Seal above the middle cup.",detail:"Keep the remaining flour in the reservoir.",run:()=>animateMembrane(3,true)},
 {label:"Isolate ¼ cup.",detail:"Close its bottom to retain the measured portion.",run:()=>animateMembrane(2,true)},
 {label:"Unlock the upper section.",detail:"The reservoir stays sealed.",run:()=>{split(s,groupOf(s,3).id,1);s.selected=2;render()}},
 {label:"Remove the ¼-cup portion.",detail:"A measured cup, ready to use.",run:()=>{split(s,groupOf(s,2).id,1);s.selected=2;render()}},
 {label:"Reassemble.",detail:"Lock the reservoir back onto the base.",settled:"The remaining flour stays in storage.",run:()=>startAssembly(groupOf(s,3).id,groupOf(s,1).id)}
];
function demoBusy(){return !!(assembly||gateMotion||demo?.waiting)}
function syncDemo(){
 const active=!!demo,busy=demoBusy();
 $("lab-panel").setAttribute("data-demo",String(active));$("lab-heading").textContent=active?"demonstration":"sandbox";$("lab-top-actions").hidden=active;
 $("demo-caption").hidden=!active;$("demo-narration").hidden=!active;$("demo-nav").hidden=!active;$("lab-dock").hidden=active;
 if(!active)return;
 const done=demo.step===demoSteps.length-1&&!busy;
 const step=demoSteps[demo.step];
 $("demo-step").textContent=step.label;
 $("demo-detail").textContent=!busy&&step.settled?step.settled:step.detail;
 $("demo-count").textContent=(demo.step+1)+" / "+demoSteps.length;
 $("demo-prev").disabled=busy||demo.step===0;
 $("demo-next").disabled=busy;
 $("demo-next").textContent=busy?"…":done?"Explore ›":"Next ›";
 $("demo-next").setAttribute("aria-label",done?"Continue exploring":"Next demonstration step");
 $("demo-explore").hidden=done;$("demo-explore").disabled=busy;$("demo-exit").disabled=busy;
}
function withStageAnchor(change){
 const stage=$("lab-stage");const before=stage.getBoundingClientRect?.().top;
 change();
 const after=stage.getBoundingClientRect?.().top;
 if(Number.isFinite(before)&&Number.isFinite(after)&&Math.abs(after-before)>1&&typeof window!=="undefined")window.scrollBy(0,after-before);
}
function enterDemo(){
 if(demo||assembly||gateMotion||drag||bagDrag)return;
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
$("lab-demo").addEventListener("click",enterDemo);
$("demo-next").addEventListener("click",()=>{if(demo&&!demoBusy()&&demo.step===demoSteps.length-1)exitDemo(true);else advanceDemo()});
$("demo-prev").addEventListener("click",retreatDemo);
$("demo-exit").addEventListener("click",()=>exitDemo(false));
$("demo-explore").addEventListener("click",()=>exitDemo(true));

render();
// The state clock runs independently of UI actions; pause/resume is not a task step.
setInterval(()=>{
 if(assembly||gateMotion||(demo&&!demo.waiting))return;
 const pouring=!!s.pouring,wasFlowing=s.flows.length>0,changed=tick(s);frame++;
 if(changed||wasFlowing){if(!valid(s))throw Error("Ingredient conservation failure");scene();readout()}
 if(pouring&&!s.pouring){context();readout()}
 if(demo?.waiting&&!s.pouring&&!s.flows.length){demo.waiting=false;readout()}
},100);
