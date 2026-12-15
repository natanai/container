import {design} from "./model.js";
import {drawCup,drawLid} from "./app.js";
import {amountText,newWalk,act,choices,steps,getCup} from "./walk-model.js";
const $=id=>document.getElementById(id),NS="http://www.w3.org/2000/svg";
let state=newWalk(),history=[];
function svg(parent,tag,attrs={},text){const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==undefined)el.textContent=text;parent.append(el);return el}
function text(root,x,y,value,attrs={}){return svg(root,"text",{x,y,fill:"currentColor","text-anchor":"middle","font-size":12,...attrs},value)}
function button(parent,label,action,{primary=false,disabled=false,aria=label,detail=null}={}){const el=document.createElement("button");el.type="button";el.textContent=label;el.setAttribute("aria-label",aria);el.disabled=disabled;if(primary)el.className="primary";if(detail){const small=document.createElement("small");small.textContent=detail;el.append(small)}el.addEventListener("click",action);parent.append(el);return el}
function change(action,value){const next=act(state,action,value);if(next===state)return;history.push(state);state=next;render()}
function name(n){return amountText(n)+" cup"+(n>4?"s":"")}
function scene(){
 const root=$("walk-scene");root.replaceChildren();
 const groups=state.phase==="build"?[{ids:state.cups.map(c=>c.id),base:false,top:false}]:state.groups.filter(g=>g.ids.length);
 const gap=state.phase==="build"?22:5,h=c=>Math.max(24,c.capacity*10),height=g=>g.ids.reduce((n,id)=>n+h(getCup(state,id)),0)+gap*Math.max(0,g.ids.length-1);
 const maxH=Math.max(1,...groups.map(height)),k=Math.min(1,242/maxH),sc=groups.length===1?.60:groups.length===2?.47:.38;
 const centers=groups.length===1?[170]:groups.length===2?[88,252]:[60,170,280];
 for(let j=0;j<groups.length;j++){
  const g=groups[j],cx=centers[j],bottom=278;let top=bottom-height(g)*k;
  if(g.top)drawLid(root,{cx,cy:top-5,scale:sc});
  for(const id of g.ids){
   const c=getCup(state,id),hh=h(c)*k;
   drawCup(root,{cx,top,height:hh,scale:sc,p:c.closed?100:0,flour:c.flour,capacity:c.capacity,selected:state.target===id,id:"walk-"+id});
   // Show membrane state independently of the flour fill; small marker outside the wall.
   if(c.closed)svg(root,"path",{d:"M"+(cx-design.radius*sc*.8)+" "+(top+hh)+" H"+(cx+design.radius*sc*.8),stroke:"#759e85","stroke-width":3});
   if(state.phase==="choose"){const ch=choices(state).find(x=>x.id===id);if(ch?.enabled){const hit=svg(root,"rect",{x:cx-design.radius*sc,y:top,width:design.radius*sc*2,height:hh,fill:"transparent",cursor:"pointer"});hit.addEventListener("click",()=>change("choose",id))}}
   top+=hh+gap*k;
  }
  if(g.base)drawLid(root,{cx,cy:bottom+13,scale:sc});
  if(state.phase==="run"||state.phase==="done")text(root,cx,317,name(g.ids.reduce((n,id)=>n+getCup(state,id).flour,0)),{fill:"#d8c9a8","font-size":11});
 }
 if(state.phase==="build"||state.phase==="choose"||state.phase==="fill")text(root,170,323,name(state.cups.reduce((n,c)=>n+c.capacity,0)),{"font-size":13});
 if(state.dispensed>0){
  const y=345;svg(root,"path",{d:"M120 "+y+" Q170 "+(y+15)+" 220 "+y+" L211 "+(y+19)+" Q170 "+(y+30)+" 129 "+(y+19)+"Z",fill:"#8c9890",stroke:"#adb6ac"});
  svg(root,"ellipse",{cx:170,cy:y,rx:50,ry:9,fill:"#e2d3b5",stroke:"#f0e5d0"});text(root,170,y-12,name(state.dispensed)+" dispensed",{"font-size":11,fill:"#e2d3b5"});
 }
}
function render(){
 const build=$("walk-build"),actions=$("walk-actions");build.replaceChildren();actions.replaceChildren();$("walk-back").disabled=!history.length;
 const title=$("walk-title"),progress=$("walk-progress");
 if(state.phase==="build"){
  title.textContent="build your flour bin";progress.textContent="1 / 4";
  const add=document.createElement("div");add.className="walk-add";build.append(add);
  for(const n of [1,2,4,8,16])button(add,"+ "+amountText(n),()=>change("add",n),{disabled:state.cups.length>=5,aria:"Add "+name(n)});
  const list=document.createElement("div");list.className="walk-list";build.append(list);
  state.cups.forEach((c,i)=>{const row=document.createElement("div");row.className="walk-row";list.append(row);const span=document.createElement("span");span.textContent=name(c.capacity);row.append(span);button(row,"↑",()=>change("up",c.id),{disabled:i===0,aria:"Move "+name(c.capacity)+" up"});button(row,"↓",()=>change("down",c.id),{disabled:i===state.cups.length-1,aria:"Move "+name(c.capacity)+" down"});button(row,"×",()=>change("remove",c.id),{disabled:state.cups.length===1,aria:"Remove "+name(c.capacity)})});
  button(actions,"stack cups",()=>change("stack"),{primary:true});
 }else if(state.phase==="choose"){
  title.textContent="choose a cup";progress.textContent="2 / 4";
  for(const ch of choices(state)){const c=getCup(state,ch.id),detail=ch.mode==="bottom"?"bottom":ch.mode==="middle"?"middle":"move empty top to bottom";button(actions,name(c.capacity),()=>change("choose",ch.id),{disabled:!ch.enabled,detail:ch.enabled?detail:"not enough flour below",aria:name(c.capacity)+", "+detail})}
 }else if(state.phase==="fill"){
  title.textContent="fill with flour";progress.textContent="3 / 4";const n=state.mode==="relocate"?state.cap-getCup(state,state.target).capacity:state.cap;button(actions,"add "+name(n),()=>change("fill"),{primary:true});
 }else if(state.phase==="run"){
  const ss=steps(state),current=ss[state.step];title.textContent=state.mode==="relocate"?"move & fill":state.mode==="middle"?"isolate middle cup":"measure & dispense";progress.textContent=(state.step+1)+" / "+ss.length;
  if(current[0]==="chooseDispense"||current[0]==="chooseMiddle"){button(actions,current[0]==="chooseMiddle"?"keep cup":"detach cup",()=>change(current[0]==="chooseMiddle"?"keep":"detach"),{primary:true});button(actions,"open membrane",()=>change(current[0]==="chooseMiddle"?"pour":"release"),{primary:true})}
  else button(actions,current[1],()=>change(current[0]),{primary:true});
 }else{
  title.textContent="measured";progress.textContent="✓";button(actions,"try again",()=>{const sizes=state.cups.map(c=>c.capacity);history=[];state=newWalk();state.cups=sizes.map((capacity,i)=>({id:i+1,capacity,flour:0,closed:false}));state.nextId=sizes.length+1;render()},{primary:true});
 }
 scene();
}
$("walk-reset").addEventListener("click",()=>{history=[];state=newWalk();render()});$("walk-back").addEventListener("click",()=>{if(history.length){state=history.pop();render()}});render();
