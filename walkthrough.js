import {design} from "./model.js";
import {drawCup,drawLid,cupHeight} from "./app.js";
import {amountText,newWalk,act,choices,steps,getCup} from "./walk-model.js";
const $=id=>document.getElementById(id),NS="http://www.w3.org/2000/svg";
let state=newWalk(),history=[],scenario="build",lastAction="",motion=1,motionToken=0;
function svg(parent,tag,attrs={},text){const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==undefined)el.textContent=text;parent.append(el);return el}
function text(root,x,y,value,attrs={}){return svg(root,"text",{x,y,fill:"currentColor","text-anchor":"middle","font-size":12,...attrs},value)}
function button(parent,label,action,{primary=false,disabled=false,aria=label,detail=null}={}){const el=document.createElement("button");el.type="button";el.textContent=label;el.setAttribute("aria-label",aria);el.disabled=disabled;if(primary)el.className="primary";if(detail){const small=document.createElement("small");small.textContent=detail;el.append(small)}el.addEventListener("click",action);parent.append(el);return el}
function change(action,value){const next=act(state,action,value);if(next===state)return;history.push(state);lastAction=action;state=next;motionToken++;motion=1;render();if(["lock","lockBase","stack"].includes(action)&&typeof requestAnimationFrame==="function"&&!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches){const token=motionToken;let start=null;motion=0;scene();const frame=time=>{if(token!==motionToken)return;if(start===null)start=time;motion=Math.min(1,(time-start)/500);scene();if(motion<1)requestAnimationFrame(frame)};requestAnimationFrame(frame)}}
function name(n){return amountText(n)+" cup"+(n>4?"s":"")}
// These examples run the actual same state transitions as the custom builder.
const demos=[
 ["build","build"],["detach","bottom / detach"],["release","bottom / release"],["middle","middle"],["relocate","empty top"]
];
function selectDemo(key){
 history=[];motionToken++;motion=1;lastAction="";scenario=key;state=newWalk();
 if(key!=="build"){
  // Fixed 1/2, 1, 2 cup stack makes every scenario reproducible.
  state=act(act(state,"stack"),"lock");
  const id=key==="middle"?2:key==="relocate"?1:3;
  state=act(state,"choose",id);
  state=act(state,"fill");
 }
 render();
}
function scene(){
 const root=$("walk-scene");root.replaceChildren();
 const groups=state.phase==="build"?[{ids:state.cups.map(c=>c.id),base:false,top:false}]:state.groups.filter(g=>g.ids.length);
 const rawGap=state.phase==="build"?24:design.cupView.seam*.7;
 const h=c=>cupHeight(c.capacity)*1.2;
 // Fixed geometry across steps for a given selected stack. Narrow multi-group layout changes projection, not capacities.
 const allH=state.cups.reduce((n,c)=>n+h(c),0)+Math.max(0,state.cups.length-1)*24;
 const k=Math.min(1,205/allH),sc=groups.length===1?.79:groups.length===2?.60:.43;
 const gap=rawGap*k+(lastAction==="stack"?(1-motion)*18*k:0);
 const centers=groups.length===1?[170]:groups.length===2?[88,252]:[57,170,283];
 const height=g=>g.ids.reduce((n,id)=>n+h(getCup(state,id))*k,0)+gap*Math.max(0,g.ids.length-1);
 const bottom=235,coords=new Map();
 for(let j=0;j<groups.length;j++){
  const g=groups[j],cx=centers[j];let top=bottom-height(g);
  if(g.top)drawLid(root,{cx,cy:top-3,scale:sc});
  for(let i=0;i<g.ids.length;i++){
   const id=g.ids[i],c=getCup(state,id),hh=h(c)*k,prev=i?getCup(state,g.ids[i-1]):null;
   coords.set(id,{cx,top,bottom:top+hh,sc});
   // Do not depict separate piles between open membranes: only draw a free surface at the top of a connected fill.
   drawCup(root,{cx,top,height:hh,scale:sc,p:c.closed?100:0,flour:c.flour,capacity:c.capacity,selected:state.target===id,id:"walk-"+id,rotation:state.phase==="lock"?0:(g.ids.length-1-i)*design.stack.illustrativeRotation*(lastAction==="lock"?motion:1)+(lastAction==="lockBase"&&id===state.target?(1-motion)*-design.stack.illustrativeRotation:0),surface:!prev||prev.closed||prev.flour===0});
   if(state.phase==="choose"){
    const ch=choices(state).find(x=>x.id===id);
    if(ch?.enabled){const hit=svg(root,"rect",{x:cx-design.radius*sc,y:top,width:design.radius*sc*2,height:hh,fill:"transparent",cursor:"pointer"});hit.addEventListener("click",()=>change("choose",id))}
   }
   if(c.closed)svg(root,"path",{d:"M"+(cx-design.radius*sc*.82)+" "+(top+hh)+" H"+(cx+design.radius*sc*.82),stroke:"#6f9b80","stroke-width":1.8});
   top+=hh+gap;
  }
  if(g.base)drawLid(root,{cx,cy:bottom+design.rimDepth*sc*Math.sin(design.cupView.tilt)+3,scale:sc});
  if(state.phase==="run"||state.phase==="done")text(root,cx,284,name(g.ids.reduce((n,id)=>n+getCup(state,id).flour,0)),{fill:"#d8c9a8","font-size":11});
 }
 if(state.phase==="build"||state.phase==="lock"||state.phase==="choose"||state.phase==="fill")text(root,170,289,name(state.cups.reduce((n,c)=>n+c.capacity,0)),{"font-size":13});
 if(state.phase==="run"){
  const a=steps(state)[state.step]?.[0];
  const id=a==="sealAbove"?state.above:["sealSource","openSource"].includes(a)?state.source:["sealTarget","liftTarget","chooseDispense","chooseMiddle","detachEmpty"].includes(a)?state.target:null;
  const p=coords.get(id);
  if(p){const x=p.cx+design.outerRadius*p.sc+5,y=p.bottom;svg(root,"path",{d:"M"+x+" "+y+" h12 m-5 -4 l5 4 -5 4",fill:"none",stroke:"#c29b60","stroke-width":1.5})}
 }
 if(lastAction==="openSource"&&state.phase==="run"){
  const p=coords.get(state.target);
  if(p)for(let i=0;i<14;i++)svg(root,"circle",{cx:p.cx+(i%5-2)*2.2,cy:p.top+3+(i*7)%Math.max(5,p.bottom-p.top-5),r:.9,fill:"#f4ead0",class:"flow-grain",style:"animation-delay:"+(-i*.045)+"s"});
 }
 if(state.dispensed>0){
  const p=coords.get(state.target),cx=p?.cx||170,y=304;
  svg(root,"path",{d:"M"+(cx-37)+" "+y+" Q"+cx+" "+(y+18)+" "+(cx+37)+" "+y+" L"+(cx+29)+" "+(y+15)+" Q"+cx+" "+(y+26)+" "+(cx-29)+" "+(y+15)+"Z",fill:"#697a6e",stroke:"#a3b4a7"});
  svg(root,"ellipse",{cx,cy:y,rx:37,ry:7,fill:"#e2d3b5",stroke:"#f0e5d0"});
  text(root,cx,294,name(state.dispensed)+" dispensed",{"font-size":10,fill:"#e2d3b5"});
  if(p&&["release","pour"].includes(lastAction))for(let i=0;i<18;i++)svg(root,"circle",{cx:cx+(i%5-2)*1.6,cy:p.bottom+9+(i*11)%Math.max(8,y-p.bottom-20),r:1,fill:"#f4ead0",class:"flow-grain",style:"animation-delay:"+(-i*.04)+"s"});
 }
}
function render(){
 const nav=$("walk-scenarios");nav.replaceChildren();for(const [key,title] of demos){const b=button(nav,title,()=>selectDemo(key));b.setAttribute("aria-pressed",String(scenario===key))}
 const build=$("walk-build"),actions=$("walk-actions");build.replaceChildren();actions.replaceChildren();$("walk-back").disabled=!history.length;
 const title=$("walk-title"),progress=$("walk-progress");
 if(state.phase==="build"){
  title.textContent="build your flour bin";progress.textContent="1 / 4";
  const add=document.createElement("div");add.className="walk-add";build.append(add);
  for(const n of [1,2,4,8,16])button(add,"+ "+amountText(n),()=>change("add",n),{disabled:state.cups.length>=5,aria:"Add "+name(n)});
  const list=document.createElement("div");list.className="walk-list";build.append(list);
  state.cups.forEach((c,i)=>{const row=document.createElement("div");row.className="walk-row";list.append(row);const span=document.createElement("span");span.textContent=name(c.capacity);row.append(span);button(row,"↑",()=>change("up",c.id),{disabled:i===0,aria:"Move "+name(c.capacity)+" up"});button(row,"↓",()=>change("down",c.id),{disabled:i===state.cups.length-1,aria:"Move "+name(c.capacity)+" down"});button(row,"×",()=>change("remove",c.id),{disabled:state.cups.length===1,aria:"Remove "+name(c.capacity)})});
  button(actions,"stack cups",()=>change("stack"),{primary:true});
 }else if(state.phase==="lock"){
  title.textContent="twist to lock";progress.textContent="1 / 4";button(actions,"twist to lock",()=>change("lock"),{primary:true});
 }else if(state.phase==="choose"){
  title.textContent="choose a cup";progress.textContent="2 / 4";
  for(const ch of choices(state)){const c=getCup(state,ch.id),detail=ch.mode==="bottom"?"bottom":ch.mode==="middle"?"middle":"move empty top to bottom";button(actions,name(c.capacity),()=>change("choose",ch.id),{disabled:!ch.enabled,detail:ch.enabled?detail:"not enough flour below",aria:name(c.capacity)+", "+detail})}
 }else if(state.phase==="fill"){
  title.textContent="fill with flour";progress.textContent="3 / 4";const n=state.mode==="relocate"?state.cap-getCup(state,state.target).capacity:state.cap;button(actions,"add "+name(n),()=>change("fill"),{primary:true});
 }else if(state.phase==="run"){
  const ss=steps(state),current=ss[state.step];title.textContent=state.mode==="relocate"?"move & fill":state.mode==="middle"?"isolate middle cup":"measure & dispense";progress.textContent=(state.step+1)+" / "+ss.length;
  if(current[0]==="chooseDispense"||current[0]==="chooseMiddle"){if(scenario!=="release")button(actions,current[0]==="chooseMiddle"?"keep cup":"detach cup",()=>change(current[0]==="chooseMiddle"?"keep":"detach"),{primary:true});if(scenario!=="detach")button(actions,"open membrane",()=>change(current[0]==="chooseMiddle"?"pour":"release"),{primary:true})}
  else button(actions,current[1],()=>change(current[0]),{primary:true});
 }else{
  title.textContent="measured";progress.textContent="✓";button(actions,"try again",()=>selectDemo(scenario),{primary:true});
 }
 scene();
}
$("walk-reset").addEventListener("click",()=>selectDemo(scenario));$("walk-back").addEventListener("click",()=>{if(history.length){state=history.pop();lastAction="";motionToken++;motion=1;render()}});render();
