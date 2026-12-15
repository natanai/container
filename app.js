import {design,membraneModel,project,triangles} from "./model.js";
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
function drawGate(root,{p=84,tilt=d.angledTilt,cx=170,cy=144,scale=1.25,annotations=false,locked=false,id="rim"}={}){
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
 line(root,"M"+anchor[0]+" "+(anchor[1]-10)+" L25 47 H83");label(root,13,36,"Fixed anchor",{"font-size":10});
 label(root,170,18,"Circular retaining track",{"text-anchor":"middle"});line(root,"M170 24 V31");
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
// Stack uses the same gate renderer, radius and membrane model, not a second shutter design.
const scale=.79,tilt=d.angledTilt,cx=158,rx=d.radius*scale,ry=rx*Math.cos(tilt);
function body(root,top,bottom){
 add(root,"path",{d:"M"+(cx-rx)+" "+top+" V"+bottom+" A"+rx+" "+ry+" 0 0 0 "+(cx+rx)+" "+bottom+" V"+top+" A"+rx+" "+ry+" 0 0 1 "+(cx-rx)+" "+top+"Z",fill:"#b5c5c0","fill-opacity":.14,stroke:"#87988f","stroke-width":1.2});
 ell(root,cx,top,rx,ry,"#b5c5c0","#87988f",{"fill-opacity":.05});
}
function drawLugs(root,cy,rotation){
 const count=d.stack.lugCount;
 for(let i=0;i<count;i++){
 const a=(i*360/count+rotation)*Math.PI/180;
 const pt=project([(d.radius+5)*Math.cos(a),(d.radius+5)*Math.sin(a),0],tilt,scale,cx,cy);
 add(root,"rect",{x:pt[0]-7,y:pt[1]-3,width:14,height:6,rx:2,fill:"#63786a",stroke:"#465e50"});
 }
}
function stack(){
 const root=$("stack");root.replaceChildren();
 const engage=Number($("join").value)/100, gap=22*(1-engage);
 const volumes=d.stack.exampleVolumes;
 // Fixed illustration scale, not calibrated volume or mechanical tolerance.
 const heights=volumes.map(v=>v*46);
 const base=326;
 let bottom=base;
 const modules=[];
 for(let i=volumes.length-1;i>=0;i--){
 const top=bottom-heights[i];modules.unshift({i,top,bottom,v:volumes[i]});bottom=top-gap;
 }
 // Back-to-front order: upper module first, lower module next.
 for(const m of modules){
 body(root,m.top,m.bottom);
 drawGate(root,{p:0,tilt,cx,cy:m.bottom,scale,id:"stack-rim-"+m.i});
 drawLugs(root,m.bottom+6,engage*d.stack.illustrativeRotation);
 if(showLabels)label(root,260,m.top+Math.max(9,(m.bottom-m.top)*.5),m.v===.5?"½ cup":m.v+" cup"+(m.v===1?"":"s"),{"font-size":12});
 }
 if(showLabels)label(root,158,410,engage===1?"Stacked · proposed lock":engage===0?"Separated modules":"Aligning and engaging",{"text-anchor":"middle","font-size":12});
 $("joinState").textContent=Math.round(engage*100)+"%";$("join").setAttribute("aria-valuetext",engage===1?"Assembled, proposed lock":engage===0?"Separated":"Engaging");
}
$("join").addEventListener("input",stack);stack();
function connector(){
 const root=$("connector");root.replaceChildren();
 const p=Number($("join").value)/100;
 // Schematic sectional interface: independent body connector, not an engineered CAD profile.
 const gap=32*(1-p), y=70+gap;
 add(root,"path",{d:"M42 20 H101 V41 H86 V64 H42Z",fill:"#d5dbd3",stroke:"#87988a"});
 add(root,"path",{d:"M42 "+y+" H75 V"+(y-8)+" H102 V"+(y+12)+" H86 V"+(y+42)+" H42Z",fill:"#aebbb0",stroke:"#87988a"});
 add(root,"rect",{x:76,y:y-4,width:13,height:6,rx:1,fill:"#63786a"});
 if(showLabels){line(root,"M101 42 H139","#83958a");label(root,145,45,"Upper rim",{"font-size":10});
 line(root,"M95 "+(y+8)+" H139","#83958a");label(root,145,y+11,"Lower connector",{"font-size":10});
 line(root,"M85 "+(y-1)+" L119 145 H139","#83958a");label(root,145,148,"Proposed lug",{"font-size":10});
 label(root,18,180,"Sectional concept · not to scale",{"font-size":10});}
}
$("join").addEventListener("input",connector);connector();
$("labels").addEventListener("click",()=>{showLabels=!showLabels;$("labels").setAttribute("aria-pressed",String(showLabels));$("legend").hidden=!showLabels;renderMembrane();stack();connector()});
