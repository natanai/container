// Canonical illustration geometry. These are visual units, not CAD dimensions.
// Original membrane motion study preserved from the approved conversation.
export const design = Object.freeze({
  revision: "concept-01",
  radius: 90, outerRadius: 111.2, trackRadius: 96.8, cordRadius: 97, tabRadius: 107,
  grip: Object.freeze({arcDegrees: 15, radialWidth: 6, ribs: 3}),
  cupView: Object.freeze({tilt: 1.17, orientation: -48, heightPerCup: 44, seam: 8}),
  rimDepth: 9.6, sectors: 28, radialSteps: 5, iterations: 150,
  initialSweep: .13, gravityStep: .075, angledTilt: .79,
  defaultPosition: 84, initialView: "angled",
  gate: Object.freeze({fixedAnchors: 1, movingAttachments: 1, operatingCords: 1}),
  stack: Object.freeze({exampleVolumes: [2,1,.5], connector: "proposed bayonet-style rim", status:"unverified", engagementDepth: 8, lugCount: 3, illustrativeRotation: 25}),
  status: Object.freeze({membrane:"Approved visual concept; unverified mechanism", connector:"Proposed geometry; not approved or tested", physical:"No validated sealing, retraction, load or volumetric performance"})
});
// The locked pose is the reference; entry is one lock turn before it.
// Multiple simultaneous junctions have cumulative entry offsets, not cumulative locked offsets.
export function lockOrientation(turn,interfaces=1,target=0){
 return target-(1-Math.max(0,Math.min(1,turn)))*interfaces*design.stack.illustrativeRotation;
}
export function membraneModel(p){
 const N=design.sectors,M=design.radialSteps,R=design.radius,rest=[[0,0,0]],pts=[],edges=[],faces=[];
 const idx=(r,i)=>1+(r-1)*N+(i+N)%N;
 const start=-Math.PI;
 const f=p/100;
 const sweep=(design.initialSweep+(2*Math.PI*(N-1)/N-design.initialSweep)*f);
 for(let j=1;j<=M;j++)for(let i=0;i<N;i++){let a=start+i*2*Math.PI/N;rest.push([R*j/M*Math.cos(a),R*j/M*Math.sin(a),0]);}
 const cx=rest[0][0]-R*(1-f)*.8,cy=0;
 pts.push([cx,cy,R*(1-f)*1.05+4]);
 for(let j=1;j<=M;j++)for(let i=0;i<N;i++){
 let t=j/M,a=start+sweep*i/(N-1);
 pts.push([cx*(1-t)+R*t*Math.cos(a),cy*(1-t)+R*t*Math.sin(a)+(1-f)*Math.sin(i*2.4)*Math.sin(Math.PI*t)*9,R*(1-t)*(1-f)*1.05+Math.sin(Math.PI*t)*(2+8*(1-f)*(1+Math.cos(i*2.4)))]);
 }
 function edge(a,b){let d=Math.hypot(rest[a][0]-rest[b][0],rest[a][1]-rest[b][1]);edges.push([a,b,d]);}
 for(let i=0;i<N;i++){edge(0,idx(1,i));faces.push([0,idx(1,i),idx(1,i+1)]);}
 for(let j=1;j<=M;j++)for(let i=0;i<N;i++){
 edge(idx(j,i),idx(j,i+1));
 if(j<M){edge(idx(j,i),idx(j+1,i));edge(idx(j,i),idx(j+1,i+1));edge(idx(j,i+1),idx(j+1,i));faces.push([idx(j,i),idx(j+1,i),idx(j+1,i+1)]);faces.push([idx(j,i),idx(j+1,i+1),idx(j,i+1)]);}
 }
 const boundary=1+(M-1)*N;
 for(let i=0;i<N;i++){let a=start+sweep*i/(N-1);pts[boundary+i]=[R*Math.cos(a),R*Math.sin(a),0];}
 for(let k=0;k<design.iterations;k++){
 for(let i=0;i<boundary;i++)pts[i][2]+=design.gravityStep;
 for(const [a,b,d] of edges){
 const A=pts[a],B=pts[b],wa=a<boundary?1:0,wb=b<boundary?1:0;
 if(!wa&&!wb)continue;
 let dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],l=Math.hypot(dx,dy,dz);
 if(l<.00001)continue;
 let q=(l-d)/l/(wa+wb)*.85;
 for(let n=0;n<3;n++){let v=[dx,dy,dz][n]*q;A[n]+=v*wa;B[n]-=v*wb;}
 }
 for(let i=0;i<boundary;i++){let a=pts[i],r=Math.hypot(a[0],a[1]);if(r>R){a[0]*=R/r;a[1]*=R/r;}a[2]=Math.max(0,a[2]);}
 }
 return {pts,faces,sweep};
}
export function project([x,y,z],tilt,scale=1.25,cx=170,cy=144){return [cx+x*scale,cy+(y*Math.cos(tilt)+z*Math.sin(tilt))*scale]}
export function triangles(model,tilt,proj){
 return model.faces.map((face,i)=>{const a=model.pts[face[0]],b=model.pts[face[1]],c=model.pts[face[2]],u=b.map((v,j)=>v-a[j]),v=c.map((v,j)=>v-a[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;const light=Math.abs((n[0]*-.35+n[1]*-.25+n[2]*.9)/l);return {i,points:face.map(j=>proj(model.pts[j]).join(",")).join(" "),shade:48+light*29,depth:face.reduce((s,j)=>s+model.pts[j][1]*Math.sin(tilt)-model.pts[j][2]*Math.cos(tilt),0)/3}}).sort((a,b)=>a.depth-b.depth)
}

export const terms=Object.freeze({cup:"cup",membrane:"membrane",ring:"thumb tab",anchor:"fixed anchor",attachment:"moving attachment",cord:"cord",track:"retaining track",connector:"stack lock",topLid:"top lid",baseLid:"base lid"});
