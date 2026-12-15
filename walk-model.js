export const terms = Object.freeze({"cup":"cup","membrane":"membrane","ring":"thumb tab","anchor":"fixed anchor","attachment":"moving attachment","cord":"cord","track":"retaining track","connector":"stack lock","topLid":"top lid","baseLid":"base lid"});
export function amountText(n){const whole=Math.floor(n/4),frac=["","¼","½","¾"][n%4];return (whole?String(whole)+(frac?" ":""):"")+frac||"0"}
export function newWalk(){return {phase:"build",nextId:4,cups:[{id:1,capacity:2,flour:0,closed:false},{id:2,capacity:4,flour:0,closed:false},{id:3,capacity:8,flour:0,closed:false}],groups:[],target:null,mode:null,step:0,dispensed:0,initial:0,cap:0}}
export function copy(s){return JSON.parse(JSON.stringify(s))}
export function totalFlour(s){return s.cups.reduce((v,c)=>v+c.flour,0)+s.dispensed}
export function getCup(s,id){const c=s.cups.find(c=>c.id===id);if(!c)throw Error("Unknown cup");return c}
export function main(s){return s.groups[0]}
export function sum(s,ids){return ids.reduce((n,id)=>n+getCup(s,id).capacity,0)}
export function settle(s,g){
 let segment=[];
 function drain(){let amount=segment.reduce((n,id)=>n+getCup(s,id).flour,0);
 for(let i=segment.length-1;i>=0;i--){const c=getCup(s,segment[i]);c.flour=Math.min(c.capacity,amount);amount-=c.flour}if(amount)throw Error("Overflow");segment=[]}
 for(const id of g.ids){segment.push(id);if(getCup(s,id).closed)drain()}
 if(segment.length){if(!g.base&&!getCup(s,g.ids[g.ids.length-1]).closed){s.dispensed+=segment.reduce((n,id)=>n+getCup(s,id).flour,0);for(const id of segment)getCup(s,id).flour=0}else drain()}
}
export function choices(s){const ids=main(s).ids;return ids.map((id,i)=>({id,mode:i===ids.length-1?"bottom":i===0?"relocate":"middle",enabled:i!==0||ids.length===1||getCup(s,id).capacity<=sum(s,ids.slice(1))}))}
export function steps(s){
 const t=amountText(getCup(s,s.target).capacity)+" cup";
 const ids=main(s)?.ids||[], above=s.above;
 if(s.mode==="bottom")return [
 ...(above?[["sealAbove","Close above"]]:[]),
 ["sealTarget","Close "+t+" membrane"],
 ["removeBase","Remove base lid"],
 ["chooseDispense",""],];
 if(s.mode==="middle")return [["sealAbove","Close above"],["sealTarget","Close "+t+" membrane"],["liftUpper","Detach upper stack"],["liftTarget","Detach "+t],["chooseMiddle",""]];
 return [["removeTop","Remove top lid"],["detachEmpty","Detach empty "+t],["replaceTop","Replace top lid"],["sealTarget","Close empty cup"],["sealSource","Close source membrane"],["transferBase","Move base lid to empty cup"],["moveBase","Move cup to bottom"],["lockBase","Twist to lock"],["openSource","Open above"],["sealSource","Close above"],["removeBase","Remove base lid"],["chooseDispense",""]];
}
export function act(state,action,value){
 const s=copy(state);
 if(action==="reset")return newWalk();
 if(s.phase==="build"){
 if(action==="add"&&[1,2,4,8,16].includes(value)&&s.cups.length<5)s.cups.push({id:s.nextId++,capacity:value,flour:0,closed:false});
 else if(action==="remove"&&s.cups.length>1)s.cups=s.cups.filter(c=>c.id!==value);
 else if(action==="up"||action==="down"){const i=s.cups.findIndex(c=>c.id===value),j=i+(action==="up"?-1:1);if(i>=0&&j>=0&&j<s.cups.length)[s.cups[i],s.cups[j]]=[s.cups[j],s.cups[i]]}
 else if(action==="stack"&&s.cups.length){s.groups=[{ids:s.cups.map(c=>c.id),base:true,top:false}];s.phase="lock";s.cap=sum(s,main(s).ids)}
 else return state;return s
 }
 if(s.phase==="lock"&&action==="lock"){s.phase="choose";return s}
 if(s.phase==="choose"&&action==="choose"){
 const ch=choices(s).find(x=>x.id===value&&x.enabled);if(!ch)return state;
 s.target=ch.id;s.mode=ch.mode;const ids=main(s).ids,i=ids.indexOf(ch.id);s.above=ids[i-1]||null;s.source=ids[ids.length-1];s.phase="fill";return s
 }
 if(s.phase==="fill"&&action==="fill"){
 let left=s.mode==="relocate"?s.cap-getCup(s,s.target).capacity:s.cap;
 s.initial=left;for(let i=main(s).ids.length-1;i>=0;i--){const c=getCup(s,main(s).ids[i]);c.flour=Math.min(c.capacity,left);left-=c.flour}
 main(s).top=true;s.phase="run";return s
 }
 if(s.phase!=="run")return state;
 const expected=steps(s)[s.step]?.[0];if(expected!==action&&!(expected==="chooseDispense"&&["detach","release"].includes(action))&&!(expected==="chooseMiddle"&&["keep","pour"].includes(action)))return state;
 const t=getCup(s,s.target),g=main(s);
 if(action==="sealAbove")getCup(s,s.above).closed=true;
 if(action==="sealTarget")t.closed=true;
 if(action==="removeBase")g.base=false;
 if(action==="liftUpper"){const i=g.ids.indexOf(t.id);const upper=g.ids.splice(0,i);s.groups.push({ids:upper,base:false,top:g.top});g.top=false}
 if(action==="liftTarget"){if(g.ids[0]!==t.id||!t.closed)throw Error("Unsafe detach");g.ids.shift();s.groups.push({ids:[t.id],base:false,top:false})}
 if(action==="keep")s.phase="done";
 if(action==="pour"){const targetGroup=s.groups.find(x=>x.ids.length===1&&x.ids[0]===t.id);t.closed=false;settle(s,targetGroup);s.phase="done"}
 if(action==="removeTop")g.top=false;
 if(action==="replaceTop")g.top=true;
 if(action==="detachEmpty"){if(t.flour!==0||g.ids[0]!==t.id)throw Error("Nonempty top");g.ids.shift();s.groups.push({ids:[t.id],base:false,top:false})}
 if(action==="sealSource")getCup(s,s.source).closed=true;
 if(action==="transferBase"){const dest=s.groups.find(x=>x.ids.length===1&&x.ids[0]===t.id);if(!dest||!getCup(s,s.source).closed||!t.closed)throw Error("Unsafe lid transfer");g.base=false;dest.base=true}
 if(action==="moveBase"){const i=s.groups.findIndex(x=>x.ids.length===1&&x.ids[0]===t.id);if(i<1||!getCup(s,s.source).closed||!t.closed)throw Error("Unsafe base move");g.ids.push(t.id);s.groups.splice(i,1);g.base=true}
 if(action==="openSource"){getCup(s,s.source).closed=false;settle(s,g)}
 if(action==="detach"){if(g.ids[g.ids.length-1]!==t.id||!t.closed)throw Error("Unsafe detach");g.ids.pop();s.groups.push({ids:[t.id],base:false,top:false});if(!g.ids.length)s.groups.shift();s.phase="done"}
 if(action==="release"){t.closed=false;settle(s,g);s.phase="done"}
 s.step++;if(totalFlour(s)!==s.initial)throw Error("Flour conservation");return s
}
