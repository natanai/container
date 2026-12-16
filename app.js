import {design,membraneModel,project,triangles,terms,lockOrientation} from "./model.js";
const $=id=>document.getElementById(id);
const S="http://www.w3.org/2000/svg";
function node(tag,attrs={},content){const e=document.createElementNS(S,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(content!==undefined)e.textContent=content;return e}
function add(root,tag,attrs,content){const e=node(tag,attrs,content);root.append(e);return e}
function line(root,d,stroke="#828282",width=1,extra={}){return add(root,"path",{d,stroke,"stroke-width":width,fill:"none",...extra})}
function label(root,x,y,text,attrs={}){return add(root,"text",{x,y,"font-size":11,fill:"currentColor",...attrs},text)}
function ell(root,cx,cy,rx,ry,fill,stroke,extra={}){return add(root,"ellipse",{cx,cy,rx,ry,fill,stroke,...extra})}
const d=design;
const cache=new Map();
function mesh(p){if(!cache.has(p))cache.set(p,membraneModel(p));return cache.get(p)}
// All views use the same projected geometry and material palette.
const rad=a=>a*Math.PI/180;
const arcPoints=(r,a,b,proj,n=64)=>Array.from({length:n+1},(_,i)=>{const q=a+(b-a)*i/n;return proj([r*Math.cos(q),r*Math.sin(q),0]).join(",")});
function band(root,proj,inner,outer,a,b,fill,stroke,width=.8){
 const pts=arcPoints(outer,a,b,proj).concat(arcPoints(inner,b,a,proj));
 return add(root,"polygon",{points:pts.join(" "),fill,stroke,"stroke-width":width,"stroke-linejoin":"round"});
}
export function drawGate(root,{p=84,tilt=d.angledTilt,cx=170,cy=144,scale=1.25,annotations=false,locked=false,id="rim",rotation=0,compact=false,moving=false}={}){
 const angle=rad(rotation),t=Math.cos(tilt),rx=d.outerRadius*scale,ry=rx*t;
 const proj=([x,y,z])=>project([x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle),z],tilt,scale,cx,cy);
 const interactive=id==="main-rim"||/^lab-\d+-gate$/.test(id);
 const signal=moving?"var(--motion)":interactive?"var(--focus)":"#dddddd";
 const m=mesh(p),tip=-Math.PI+m.sweep,anchor=proj([-d.radius,0,0]),mover=proj([d.radius*Math.cos(tip),d.radius*Math.sin(tip),0]);
 const defs=add(root,"defs",{}),grad=add(defs,"linearGradient",{id,x1:0,y1:0,x2:0,y2:1});
 add(grad,"stop",{offset:0,"stop-color":"#d2d2d2"});add(grad,"stop",{offset:1,"stop-color":"#919191"});
 // Annular housing: its center is genuinely transparent, never a solid disk.
 const depth=d.rimDepth*scale*Math.sin(tilt),inner=d.radius*scale,iy=inner*t;
 if(tilt)add(root,"path",{d:"M"+(cx-rx)+" "+cy+" A"+rx+" "+ry+" 0 0 0 "+(cx+rx)+" "+cy+" V"+(cy+depth)+" A"+rx+" "+ry+" 0 0 1 "+(cx-rx)+" "+(cy+depth)+"Z",fill:"#606060",stroke:"#8f8f8f","stroke-width":.65});
 const ring="M"+(cx-rx)+" "+cy+" a"+rx+" "+ry+" 0 1 0 "+(rx*2)+" 0 a"+rx+" "+ry+" 0 1 0 "+(-rx*2)+" 0 Z M"+(cx-inner)+" "+cy+" a"+inner+" "+iy+" 0 1 0 "+(inner*2)+" 0 a"+inner+" "+iy+" 0 1 0 "+(-inner*2)+" 0 Z";
 add(root,"path",{d:ring,fill:"url(#"+id+")","fill-rule":"evenodd",stroke:"#8f8f8f","stroke-width":.8});
 // The approved mesh has no storage collision model. At open, depict the intended parked fabric as a schematic within the track, not a dangling mesh.
 if(p===0){
  band(root,proj,d.radius+1,d.trackRadius+2,-Math.PI-.19,-Math.PI+.26,"#555555",moving?"var(--motion)":"#bbbbbb",.65);
  for(let i=0;i<5;i++){const a=-Math.PI-.13+i*.08;line(root,"M"+proj([(d.radius+1)*Math.cos(a),(d.radius+1)*Math.sin(a),0]).join(" ")+" L"+proj([d.trackRadius*Math.cos(a),d.trackRadius*Math.sin(a),0]).join(" "),"#676767",.6)}
 }else{
  const meshGroup=add(root,"g",{});
  const clip=add(defs,"clipPath",{id:id+"-passage"});ell(clip,cx,cy,inner,iy,"#fff","none");
  // Only cup views clip the mesh to the passage; the standalone study retains its deformable surface.
  if(compact)meshGroup.setAttribute("clip-path","url(#"+id+"-passage)");
  for(const tr of triangles(m,tilt,proj))add(meshGroup,"polygon",{points:tr.points,fill:"hsl(0,0%,"+tr.shade+"%)",stroke:moving?"var(--motion)":"hsl(0,0%,"+(tr.shade-4)+"%)","stroke-width":.30});
 }
 ell(root,cx,cy,d.trackRadius*scale,d.trackRadius*scale*t,"none","#767676",{"stroke-width":.8});
 add(root,"polyline",{points:arcPoints(d.radius,-Math.PI,tip,proj).join(" "),fill:"none",stroke:"#727272","stroke-width":1.8*scale});
 add(root,"polyline",{points:arcPoints(d.cordRadius,tip,Math.PI,proj).join(" "),fill:"none",stroke:"#5f5f5f","stroke-width":1.4*scale});
 add(root,"circle",{cx:anchor[0],cy:anchor[1],r:2.6*scale,fill:"#525252",stroke:"#a4a4a4","stroke-width":.5});
 add(root,"circle",{cx:mover[0],cy:mover[1],r:3*scale,fill:signal,stroke:"#111111","stroke-width":.7});
 // Small curved grip, flush with outer edge. Ribs are projected in the same coordinate system.
 const half=rad(d.grip.arcDegrees)/2;
 const grip=band(root,proj,d.outerRadius-d.grip.radialWidth,d.outerRadius,tip-half,tip+half,"#242424",signal,1.15);
 if(id==="main-rim"||/^lab-\d+-gate$/.test(id)){
  grip.setAttribute("class","live-grip");
  grip.setAttribute("data-grip","true");
  if(id!=="main-rim")grip.setAttribute("data-gate",id.split("-")[1]);
  const hit=add(root,"polygon",{points:grip.getAttribute("points"),fill:"transparent",stroke:"transparent","stroke-width":compact?16:20,"pointer-events":"all",class:"live-grip-hit","data-grip":"true"});
  if(id!=="main-rim")hit.setAttribute("data-gate",id.split("-")[1]);
 }
 for(let i=0;i<d.grip.ribs;i++){
  const a=tip+(i-1)*half*.55,pt=r=>proj([r*Math.cos(a),r*Math.sin(a),0]);
  line(root,"M"+pt(d.outerRadius-d.grip.radialWidth+1).join(" ")+" L"+pt(d.outerRadius-1).join(" "),"#cecece",Math.max(.5,scale*.85),{"pointer-events":"none"})
 }
 if(annotations){
 line(root,"M"+anchor[0]+" "+(anchor[1]-4)+" L25 47 H83");label(root,13,36,terms.anchor,{"font-size":10});
 label(root,170,18,terms.track,{"text-anchor":"middle"});line(root,"M170 24 V31");
 label(root,170,318,locked?"latched (concept)":p===0?"parked membrane":p===100?"extended membrane":"unfolding membrane",{"font-size":12,"text-anchor":"middle"});
 }
}
let position=d.defaultPosition,view=d.initialView,locked=false,showLabels=false,gateMoving=false,gateTimer=null;
function renderMembrane(){const svg=$("gate");svg.replaceChildren();drawGate(svg,{p:position,tilt:view==="top"?0:d.angledTilt,annotations:showLabels,locked,id:"main-rim",moving:gateMoving});svg.setAttribute("data-motion",String(gateMoving));
 $("percent").textContent=position===0?"○":position===100?"●":position+"%";$("percent").setAttribute("aria-label",position===0?"Membrane open":position===100?"Membrane closed":position+" percent closed");$("release").setAttribute("aria-pressed",String(position===0));$("close-gate").setAttribute("aria-pressed",String(position===100));$("close-gate").disabled=position===100;$("position").setAttribute("aria-valuetext",position+" percent closed");$("position").value=position;$("position").disabled=locked;$("release").disabled=position===0;
 for(const b of document.querySelectorAll("[data-view]"))b.setAttribute("aria-pressed",String(b.dataset.view===view));
}
$("position").addEventListener("input",e=>{gateMotion++;clearTimeout(gateTimer);gateMoving=true;position=Number(e.target.value);locked=position===100;renderMembrane();gateTimer=setTimeout(()=>{gateMoving=false;renderMembrane()},150)});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",()=>{view=b.dataset.view;renderMembrane()});
let gateMotion=0;
function animateGate(target){
 const token=++gateMotion,from=position;clearTimeout(gateTimer);gateMoving=false;
 if(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches||typeof requestAnimationFrame!=="function"){position=target;locked=target===100;renderMembrane();return}
 let start=null;locked=false;gateMoving=true;
 function frame(time){
  if(token!==gateMotion)return;
  if(start===null)start=time;const q=Math.min(1,(time-start)/650);
  position=Math.round(from+(target-from)*q);locked=position===100;gateMoving=q<1;renderMembrane();
  if(q<1)requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
$("release").addEventListener("click",()=>animateGate(0));
$("close-gate").addEventListener("click",()=>animateGate(100));
$("gate").addEventListener("click",e=>{if(e.target.closest?.("[data-grip]"))animateGate(position===100?0:100)});
renderMembrane();
export function cupHeight(capacity){return Math.max(12,capacity*d.cupView.heightPerCup/4)}
export function drawCup(root,{cx,top,height,scale=.5,p=0,flour=0,capacity=4,selected=false,id="cup",rotation=0,surface=true,contents=null,moving=false,membraneMoving=false,showCapacity=true}){
 const tilt=d.cupView.tilt,r=d.radius*scale,e=r*Math.cos(tilt),bottom=top+height,angle=d.cupView.orientation+rotation;
 const wall="#aaaaaa",outline=moving?"var(--motion)":selected?"var(--focus)":wall;
 if(moving)root=add(root,"g",{class:"motion-part"});
 const defs=add(root,"defs",{}),g=add(defs,"linearGradient",{id:id+"-wall",x1:0,y1:0,x2:1,y2:0});
 for(const [offset,color,opacity] of [[0,"#aaaaaa",.28],[.09,"#aaaaaa",.09],[.55,"#aaaaaa",.035],[.92,"#aaaaaa",.12],[1,"#aaaaaa",.28]])add(g,"stop",{offset,"stop-color":color,"stop-opacity":opacity});
 const silhouette="M"+(cx-r)+" "+top+" V"+bottom+" A"+r+" "+e+" 0 0 0 "+(cx+r)+" "+bottom+" V"+top+" A"+r+" "+e+" 0 0 0 "+(cx-r)+" "+top+"Z";
 add(root,"path",{d:silhouette,fill:"url(#"+id+"-wall)",stroke:"none"});
 drawGate(root,{p,tilt,cx,cy:bottom,scale,id:id+"-gate",rotation:angle,compact:true,moving:membraneMoving||moving});
 if(flour>0){
  const w=r-2,layers=contents||[{amount:flour,color:"#d2d2d2",surface:"#e5e5e5"}];
  let filled=0;
  for(let i=0;i<layers.length;i++){
   const item=layers[i],lower=bottom-height*filled/capacity;
   filled+=item.amount;const fy=bottom-height*Math.min(1,filled/capacity);
   add(root,"path",{d:"M"+(cx-w)+" "+fy+" V"+lower+" A"+w+" "+e+" 0 0 0 "+(cx+w)+" "+lower+" V"+fy+"Z",fill:item.color,stroke:"none"});
   if(i===layers.length-1&&surface)ell(root,cx,fy,w,e*.86,item.surface||item.color,"#cccccc",{"stroke-width":.5});
  }
 }
 // Front wall highlights and actual rim, with no solid floor when the gate is open.
 line(root,"M"+(cx-r)+" "+top+" V"+bottom+" M"+(cx+r)+" "+top+" V"+bottom,outline,1.05);
 ell(root,cx,top,r,e,"none",outline,{"stroke-width":selected?1.9:1.1});
 ell(root,cx,top,r-2,Math.max(.2,e-.9),"none","#808080",{"stroke-width":.6});
 line(root,"M"+(cx-r+3)+" "+(top+e*.25)+" V"+(bottom-e*.25),"#cdcdcd",.6,{opacity:.65});
 // Circumferential markers rotate with the complete cup, not just an arrow.
 const projectSide=(a,z)=>[cx+r*Math.cos(a),z+e*Math.sin(a)];
 for(let i=0;i<d.stack.lugCount;i++){
  const a=rad(angle+60+i*360/d.stack.lugCount);
  if(Math.sin(a)<0)continue;
  const [x,y]=projectSide(a,bottom+depthFor(scale));
  add(root,"rect",{x:x-3*scale,y:y-1.7*scale,width:6*scale,height:3.4*scale,fill:"#bdbdbd",stroke:"#626262","stroke-width":.5});
 }
 const n=capacity%4===0?String(capacity/4):({1:"¼",2:"½",3:"¾"}[capacity]||String(capacity/4));
 const a=rad(90+rotation),[lx]=projectSide(a,top);
 if(showCapacity&&Math.sin(a)>.1)label(root,lx,top+height*.5+3,n,{"text-anchor":"middle","font-size":Math.min(13,Math.max(9,height*.48)),fill:flour>0?"#494949":"#d7d7d7",opacity:Math.min(1,Math.sin(a)*1.5)});
 // A fine circumferential witness mark visibly moves during twist.
 const witness=rad(angle+110);
 if(Math.sin(witness)>0){const [x,y]=projectSide(witness,top);line(root,"M"+x+" "+(y-1)+" v4","#dddddd",1.5)}
}
const depthFor=s=>d.rimDepth*s*Math.sin(d.cupView.tilt);
export function drawLid(root,{cx,cy,scale=.5}){
 const r=d.outerRadius*scale*.96,e=r*Math.cos(d.cupView.tilt);
 add(root,"path",{d:"M"+(cx-r)+" "+cy+" V"+(cy+3)+" A"+r+" "+e+" 0 0 0 "+(cx+r)+" "+(cy+3)+" V"+cy,fill:"#7e7e7e",stroke:"#a8a8a8","stroke-width":.7});
 ell(root,cx,cy,r,e,"#bfbfbf","#a8a8a8",{"stroke-width":.7});
}
function rotationArrow(root,cx,cy,r,e,reverse=false,active=false){
 const signal=active?"var(--motion)":"#aaaaaa";
 const a=reverse?2.85:.3,b=reverse?.3:2.85,proj=([x,y])=>[cx+x,cy+y*e/r];
 const points=arcPoints(r,a,b,proj,36);
 add(root,"polyline",{points:points.join(" "),fill:"none",stroke:signal,"stroke-width":1.7});
 const end=points.at(-1).split(",").map(Number),prev=points.at(-3).split(",").map(Number),v=[end[0]-prev[0],end[1]-prev[1]],l=Math.hypot(...v)||1,ux=v[0]/l,uy=v[1]/l;
 add(root,"path",{d:"M"+(end[0]-7*ux-3*uy)+" "+(end[1]-7*uy+3*ux)+" L"+end.join(" ")+" L"+(end[0]-7*ux+3*uy)+" "+(end[1]-7*uy-3*ux),stroke:signal,"stroke-width":1.7,fill:"none"});
}
let stackMoving=false,stackTimer=null;
function stack(){
 const root=$("stack");root.replaceChildren();
 const q=Number($("join").value)/100,seated=Math.min(1,q/.66),turn=Math.max(0,(q-.66)/.34),gap=38*(1-seated);
 const scale=.72,cx=170,heights=d.stack.exampleVolumes.map(v=>cupHeight(v*4)*1.16);
 const seam=d.cupView.seam*scale,base=310;
 let bottom=base,layout=[];
 for(let i=heights.length-1;i>=0;i--){layout.unshift({i,top:bottom-heights[i],height:heights[i]});bottom-=heights[i]+gap+seam}
 for(const m of layout){
  const rotation=lockOrientation(turn,heights.length-1-m.i);
  drawCup(root,{cx,top:m.top,height:m.height,scale,p:0,capacity:d.stack.exampleVolumes[m.i]*4,id:"stack-"+m.i,rotation,moving:stackMoving&&m.i<heights.length-1,showCapacity:false});
  const ly=m.top+m.height/2,edge=cx-d.radius*scale;line(root,"M"+(edge-3)+" "+ly+" H"+(edge-16),"#777777",.8);label(root,edge-22,ly+4,d.stack.exampleVolumes[m.i]===.5?"½ cup":d.stack.exampleVolumes[m.i]+" cup"+(d.stack.exampleVolumes[m.i]===1?"":"s"),{"text-anchor":"end","font-size":12,fill:"#eeeeee"});
  if(m.i<heights.length-1&&gap>16){const y=m.top+m.height+seam+gap*.5;line(root,"M170 "+(y-4)+" v9 m-4 -4 l4 4 4 -4",stackMoving?"var(--motion)":"#aaaaaa",1.3)}
 }
 if(q>=.66&&q<1)rotationArrow(root,cx,layout[1].top,d.outerRadius*scale+11,22,false,stackMoving);
 // Each joined interface gets its own lock indicator; the bottom rim is not a joint.
 if(q===1)for(const lower of layout.slice(1))label(root,260,lower.top+5,"✓",{fill:"#c3c3c3","font-size":15});
 $("joinState").textContent=q===1?"locked":q===0?"separated":q<.66?"aligning":"turning";$("separate-stack").setAttribute("aria-pressed",String(q===0));$("lock-stack").setAttribute("aria-pressed",String(q===1));$("separate-stack").disabled=q===0;$("lock-stack").disabled=q===1;
 $("join").setAttribute("aria-valuetext",q===1?"Proposed lock engaged":q===0?"Separated":q<.66?"Align and seat":"Rotate to engage");
}
function connector(){
 const root=$("connector");root.replaceChildren();
 const q=Number($("join").value)/100,turn=Math.max(0,(q-.66)/.34),seated=Math.min(1,q/.66),cx=150,cy=67;
 const proj=([x,y])=>[cx+x,cy+y];
 // Fixed receiving rim with three entry/retaining slots; rotating lugs are in a separate layer.
 band(root,proj,35,52,0,2*Math.PI,"#6e6e6e","#c1c1c1",1);
 for(let i=0;i<d.stack.lugCount;i++){
  const a=rad(lockOrientation(0,1,-90+i*120));
  band(root,proj,36,49,a-rad(8),a+rad(d.stack.illustrativeRotation+9),"#050505","#bcbcbc",.6);
  band(root,proj,35,52,a-rad(8),a+rad(8),"#050505","#b5b5b5",.6);
 }
 const r=40+12*(1-seated);
 for(let i=0;i<d.stack.lugCount;i++){
  const a=rad(lockOrientation(turn,1,-90+i*120));
  band(root,proj,r-5,r+5,a-rad(6),a+rad(6),"#bbbbbb",stackMoving?"var(--motion)":"#777777",.8);
 }
 const a=rad(lockOrientation(turn,1,-90));
 line(root,"M"+proj([53*Math.cos(a),53*Math.sin(a)]).join(" ")+" L"+proj([59*Math.cos(a),59*Math.sin(a)]).join(" "),stackMoving?"var(--motion)":"#dddddd",2);
 if(q>=.66&&q<1)rotationArrow(root,cx,cy,62,62,false,stackMoving);
 label(root,cx,139,q===1?"locked":q<.66?"align":"twist",{"text-anchor":"middle","font-size":10,fill:"#aeaeae"});
}
let stackMotion=0;
function animateStack(target){
 const token=++stackMotion,from=Number($("join").value);clearTimeout(stackTimer);stackMoving=false;
 const update=q=>{$("join").value=String(q);stack();connector()};
 if(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches||typeof requestAnimationFrame!=="function"){update(target);return}
 let start=null;stackMoving=true;
 function frame(time){if(token!==stackMotion)return;if(start===null)start=time;const q=Math.min(1,(time-start)/950);stackMoving=q<1;update(Math.round(from+(target-from)*q));if(q<1)requestAnimationFrame(frame)}
 requestAnimationFrame(frame)
}
$("join").addEventListener("input",()=>{stackMotion++;clearTimeout(stackTimer);stackMoving=true;stack();connector();stackTimer=setTimeout(()=>{stackMoving=false;stack();connector()},150)});$("separate-stack").addEventListener("click",()=>animateStack(0));$("lock-stack").addEventListener("click",()=>animateStack(100));stack();connector();
$("labels").addEventListener("click",()=>{showLabels=!showLabels;$("labels").setAttribute("aria-pressed",String(showLabels));$("legend").hidden=!showLabels;renderMembrane();stack();connector()});
