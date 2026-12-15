import {design,membraneModel,project,triangles} from "./model.js";
import {terms} from "./walk-model.js";
const $=id=>document.getElementById(id);
const S="http://www.w3.org/2000/svg";
function node(tag,attrs={},content){const e=document.createElementNS(S,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(content!==undefined)e.textContent=content;return e}
function add(root,tag,attrs,content){const e=node(tag,attrs,content);root.append(e);return e}
function line(root,d,stroke="#71887a",width=1,extra={}){return add(root,"path",{d,stroke,"stroke-width":width,fill:"none",...extra})}
function label(root,x,y,text,attrs={}){return add(root,"text",{x,y,"font-size":11,fill:"currentColor",...attrs},text)}
function ell(root,cx,cy,rx,ry,fill,stroke,extra={}){return add(root,"ellipse",{cx,cy,rx,ry,fill,stroke,...extra})}
const d=design;
const cache=new Map();
function mesh(p){if(!cache.has(p))cache.set(p,membraneModel(p));return cache.get(p)}
export function drawGate(root,{p=84,tilt=d.angledTilt,cx=170,cy=144,scale=1.25,annotations=false,locked=false,id="rim"}={}){
 const model=mesh(p),proj=v=>project(v,tilt,scale,cx,cy);
 const t=Math.cos(tilt),rx=d.outerRadius*scale,ry=rx*t;
 const tip=-Math.PI+model.sweep,anchor=proj([-d.radius,0,0]),mover=proj([d.radius*Math.cos(tip),d.radius*Math.sin(tip),0]),tab=proj([d.tabRadius*Math.cos(tip),d.tabRadius*Math.sin(tip),0]);
 const arc=(r,a,b)=>Array.from({length:65},(_,i)=>{let q=a+(b-a)*i/64;return proj([r*Math.cos(q),r*Math.sin(q),0]).join(",")}).join(" ");
 const defs=add(root,"defs",{}),grad=add(defs,"linearGradient",{id,x1:0,y1:0,x2:.8,y2:1});
 add(grad,"stop",{offset:0,"stop-color":"#f0eee8"});add(grad,"stop",{offset:1,"stop-color":"#b5b5aa"});
 if(tilt){const depth=d.rimDepth*scale*Math.sin(tilt);add(root,"path",{d:"M"+(cx-rx)+" "+cy+" A"+rx+" "+ry+" 0 0 0 "+(cx+rx)+" "+cy+" V"+(cy+depth)+" A"+rx+" "+ry+" 0 0 1 "+(cx-rx)+" "+(cy+depth)+"Z",fill:"#a2a69e",stroke:"#7f8982"})}
 ell(root,cx,cy,rx,ry,"url(#"+id+")","#8b968d",{"stroke-width":1.3});
 ell(root,cx,cy,d.radius*scale,d.radius*scale*t,"#858e86","#748277",{"fill-opacity":.15});
 for(const tr of triangles(model,tilt,proj))add(root,"polygon",{points:tr.points,fill:"hsl(153,17%,"+tr.shade+"%)",stroke:"hsl(153,17%,"+(tr.shade-4)+"%)","stroke-width":.38});
 add(root,"polyline",{points:arc(d.radius,-Math.PI,tip),fill:"none",stroke:"#567c66","stroke-width":3});
 ell(root,cx,cy,d.trackRadius*scale,d.trackRadius*scale*t,"none","#909e92",{"stroke-width":1.5});
 add(root,"polyline",{points:arc(d.cordRadius,tip,Math.PI),fill:"none",stroke:"#555e57","stroke-width":2.4,"stroke-linecap":"round"});
 line(root,"M"+mover.join(" ")+" L"+tab.join(" "),"#555e57",2.5);
 add(root,"rect",{x:anchor[0]-5,y:anchor[1]-8,width:10,height:16,rx:2,fill:"#365c47",stroke:"#234c37"});
 add(root,"circle",{cx:mover[0],cy:mover[1],r:5,fill:"#c29b60",stroke:"#866334","stroke-width":1.5});
 const g=add(root,"g",{transform:"translate("+tab.join(",")+") rotate("+(tip*180/Math.PI+90)+")"});
 add(g,"rect",{x:-13,y:-9,width:26,height:18,rx:4,fill:"#63786a",stroke:"#465e50"});
 for(const x of [-6,0,6])line(g,"M"+x+" -4 V4","#bac9bc",1.5);
 if(annotations){
 line(root,"M"+anchor[0]+" "+(anchor[1]-10)+" L25 47 H83");label(root,13,36,terms.anchor,{"font-size":10});
 label(root,170,18,terms.track,{"text-anchor":"middle"});line(root,"M170 24 V31");
 label(root,170,318,locked?"Locked closed":p===0?"Membrane gathered at the anchor":p===100?"Membrane fully extended":"Membrane progressively unfolding",{"font-size":12,"text-anchor":"middle"});
 }
}
let position=d.defaultPosition,view=d.initialView,locked=false,showLabels=false;
function renderMembrane(){const svg=$("gate");svg.replaceChildren();drawGate(svg,{p:position,tilt:view==="top"?0:d.angledTilt,annotations:showLabels,locked,id:"main-rim"});
 $("percent").textContent=position+"%";$("position").setAttribute("aria-valuetext",position+" percent closed");$("position").value=position;$("position").disabled=locked;$("release").disabled=position===0;
 for(const b of document.querySelectorAll("[data-view]"))b.setAttribute("aria-pressed",String(b.dataset.view===view));
}
$("position").addEventListener("input",e=>{position=Number(e.target.value);locked=position===100;renderMembrane()});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",()=>{view=b.dataset.view;renderMembrane()});
$("release").addEventListener("click",()=>{position=0;locked=false;renderMembrane()});
renderMembrane();
// Shared cup renderer for both the stack study and walkthrough.
export function drawCup(root,{cx,top,height,scale=.5,p=0,flour=0,capacity=4,selected=false,id="cup",rotation=0}){
 const t=1.43,r=d.radius*scale,e=r*Math.cos(t),outer=d.outerRadius*scale,bottom=top+height;
 const wall="#9aaba3";
 // Back wall, gate, contents, and front wall. Shallow projection prevents the exaggerated overlaps in the earlier study.
 add(root,"path",{d:"M"+(cx-r)+" "+top+" V"+bottom+" A"+r+" "+e+" 0 0 0 "+(cx+r)+" "+bottom+" V"+top+"Z",fill:"#b5c5c0","fill-opacity":.10,stroke:wall});
 drawGate(root,{p,tilt:t,cx,cy:bottom,scale,id:id+"-gate"});
 if(flour>0){
  const fy=bottom-height*Math.min(1,flour/capacity),w=r-1;
  add(root,"path",{d:"M"+(cx-w)+" "+fy+" V"+(bottom-e*.25)+" Q"+cx+" "+(bottom+e*.7)+" "+(cx+w)+" "+(bottom-e*.25)+" V"+fy+"Z",fill:"#e0d0ae",stroke:"none"});
  ell(root,cx,fy,w,e,"#efe3c8","#d5c5a4",{"stroke-width":.5});
 }
 add(root,"path",{d:"M"+(cx-r)+" "+top+" V"+bottom+" M"+(cx+r)+" "+top+" V"+bottom,fill:"none",stroke:wall,"stroke-width":1.2});
 ell(root,cx,top,r,e,"none",wall,{"stroke-width":1.2});
 ell(root,cx,top,r+2,e+1,"none",selected?"#c29b60":"#b2bdb4",{"stroke-width":selected?2:1});
 // Keep the proposed stack-lock features outside the ingredient passage.
 const sy=bottom+e*.45+5*scale;
 line(root,"M"+(cx-outer*.86)+" "+sy+" A"+(outer*.86)+" "+(e*.65)+" 0 0 0 "+(cx+outer*.86)+" "+sy,"#8b998e",2*scale);
 for(let i=0;i<d.stack.lugCount;i++){
  const a=(i*360/d.stack.lugCount+rotation)*Math.PI/180;
  if(Math.sin(a)<-.08)continue;
  add(root,"rect",{x:cx+outer*.79*Math.cos(a)-3,y:sy+e*.45*Math.sin(a)-1.5,width:6,height:3,rx:.7,fill:"#6b8071",stroke:"#465e50","stroke-width":.6});
 }
 const n=capacity%4===0?String(capacity/4):({1:"¼",2:"½",3:"¾"}[capacity]||String(capacity/4));
 label(root,cx,top+height*.5+3,n,{"text-anchor":"middle","font-size":Math.min(12,Math.max(8,height*.45)),fill:flour>0?"#635941":"#c5cec5"});
}
export function drawLid(root,{cx,cy,scale=.5}){
 const r=d.outerRadius*scale*.93,e=r*Math.cos(1.43);
 add(root,"path",{d:"M"+(cx-r)+" "+cy+" V"+(cy+4)+" A"+r+" "+e+" 0 0 0 "+(cx+r)+" "+(cy+4)+" V"+cy,fill:"#a0a79d",stroke:"#839085"});
 ell(root,cx,cy,r,e,"#d6dbd1","#88968a");
}
function stack(){
 const root=$("stack");root.replaceChildren();
 const q=Number($("join").value)/100,seated=Math.min(1,q/.72),turn=Math.max(0,(q-.72)/.28),gap=44*(1-seated);
 const scale=.62,cx=170,heights=d.stack.exampleVolumes.map(v=>Math.max(22,v*44));
 const extent=heights.reduce((a,b)=>a+b,0)+(gap+5)*(heights.length-1);
 let top=22+(290-extent)/2;
 for(let i=0;i<heights.length;i++){
  drawCup(root,{cx,top,height:heights[i],scale,p:0,capacity:d.stack.exampleVolumes[i]*4,id:"stack-"+i,rotation:(heights.length-1-i)*turn*d.stack.illustrativeRotation});
  if(i<heights.length-1&&gap>18){const y=top+heights[i]+gap*.5;line(root,"M170 "+(y-5)+" V"+(y+5)+" M166 "+(y+1)+" L170 "+(y+5)+" L174 "+(y+1),"#829589",1.3)}
  if(showLabels)label(root,255,top+heights[i]*.5+4,"cup",{"font-size":10});
  top+=heights[i]+gap+5;
 }
 $("joinState").textContent=q===1?"locked":q===0?"apart":q<.72?"align":"turn";
 $("join").setAttribute("aria-valuetext",q===1?"Proposed lock engaged":q===0?"Separated":q<.72?"Align and seat":"Rotate to engage");
}
function connector(){
 const root=$("connector");root.replaceChildren();
 const q=Number($("join").value)/100,seated=Math.min(1,q/.72),turn=Math.max(0,(q-.72)/.28);
 // Unwrapped bayonet slot: a lug enters at the open top, travels down, then slides sideways beneath a retaining shoulder.
 const entry=112,lugX=entry+turn*76,lugY=18+seated*68;
 add(root,"path",{d:"M56 47 H102 V97 H198 V76 H122 V47 H244 V120 H56Z",fill:"#aebbb0",stroke:"#87988a"});
 // The negative space is the slot. The lug is viewed radially, so its stem is behind this surface.
 if(q===0)line(root,"M"+lugX+" "+(lugY-8)+" V2","#829589",1.2,{"stroke-dasharray":"2 2"});
 add(root,"rect",{x:lugX-8,y:lugY-8,width:16,height:16,rx:1,fill:"#63786a",stroke:"#c6d0c6"});
 if(q<.72)line(root,"M112 51 V68 M108 64 L112 68 L116 64","#c29b60",1.3);
 else if(q<1)line(root,"M135 86 H180 M175 82 L180 86 L175 90","#c29b60",1.3);
 if(showLabels){label(root,150,140,"stack lock · unwrapped slot",{"font-size":10,"text-anchor":"middle"});label(root,lugX+13,lugY-10,"lug",{"font-size":9})}
}
$("join").addEventListener("input",()=>{stack();connector()});stack();connector();
$("labels").addEventListener("click",()=>{showLabels=!showLabels;$("labels").setAttribute("aria-pressed",String(showLabels));$("legend").hidden=!showLabels;renderMembrane();stack();connector()});
