'use strict';
const PORT=1,STARBOARD=-1;
const SIDE_WORD=['starboard','centreline','port'];
const sideName=z=>SIDE_WORD[Math.sign(+z)+1];
const sideSign=word=>(word==='port'?PORT:STARBOARD);
function superellipseFullness(n){
const N=256;
let a=0;
for(let i=0;i<N;i++){
const y=(i+0.5) / N;
a+=Math.pow(Math.max(0,1-Math.pow(y,n)),1 / n);
}
return a / N;
}
function exponentForCm(cm){
let lo=0.6,hi=24.0;
for(let i=0;i<40;i++){
const mid=(lo+hi) / 2;
if(superellipseFullness(mid)<cm)lo=mid;else hi=mid;
}
return(lo+hi) / 2;
}
function fullness(u,p,endF,endA){
const s=Math.abs(2*u-1);
const f=1-Math.pow(s,p);
const end=u<0.5?endF:endA;
return end+(1-end)*f;
}
function ropeMesh(segs,r,mat){
const pos=[],idx=[];
const up=new THREE.Vector3(0,1,0),tmp=new THREE.Vector3();
segs.forEach(([a,b])=>{
const d=tmp.copy(b).sub(a);
if(d.lengthSq()<1e-9)return;
d.normalize();
const n1=new THREE.Vector3().crossVectors(d,Math.abs(d.y)>0.95?new THREE.Vector3(1,0,0):up).normalize();
const n2=new THREE.Vector3().crossVectors(d,n1).normalize();
const base0=pos.length / 3;
for(const P of[a,b])
for(const[s1,s2]of[[1,1],[1,-1],[-1,-1],[-1,1]])
pos.push(P.x+(n1.x*s1+n2.x*s2)*r,
P.y+(n1.y*s1+n2.y*s2)*r,
P.z+(n1.z*s1+n2.z*s2)*r);
for(let f=0;f<4;f++){
const c=(f+1)%4;
idx.push(base0+f,base0+4+f,base0+c,base0+c,base0+4+f,base0+4+c);
}
});
if(!pos.length)return null;
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);g.computeVertexNormals();
return new THREE.Mesh(g,mat);
}
function coilGeometry(pins,railT){
const pos=[],idx=[],N=22,M=6,tube=0.024;
const loop=(cx,cy,cz,a,b)=>{
const b0=pos.length / 3;
for(let k=0;k<N;k++){
const th=k / N*Math.PI*2,cs=Math.cos(th),sn=Math.sin(th);
const tx=-a*sn,ty=b*cs,tl=Math.hypot(tx,ty),nx=ty / tl,ny=-tx / tl;
for(let j=0;j<M;j++){
const ph=j / M*Math.PI*2,c2=Math.cos(ph)*tube,s2=Math.sin(ph)*tube;
pos.push(cx+a*cs+nx*c2,cy+b*sn+ny*c2,cz+s2);
}
}
for(let k=0;k<N;k++)for(let j=0;j<M;j++){
const a0=b0+k*M+j,a1=b0+k*M+(j+1)%M;
const c0=b0+((k+1)%N)*M+j,c1=b0+((k+1)%N)*M+(j+1)%M;
idx.push(a0,c0,a1,a1,c0,c1);
}
};
for(const p of pins){
const sgn=Math.sign(p.z)||1;
if(p.coil){const at=pos.length;loop(0,0,0,0.085,p.coil.b);loop(0,-0.02,0.035,0.06,p.coil.b-0.03);
for(let k=at;k<pos.length;k+=3){const[a,b,c]=[pos[k],pos[k+1],pos[k+2]];pos[k]=p.x+p.coil.dx+Math.sign(p.coil.dx)*c;pos[k+1]=p.y-0.085-p.coil.b+b;pos[k+2]=p.z-Math.sign(p.coil.dx)*a;}continue;}
const top=p.y-0.105;
loop(p.x,top-0.275,p.z,0.10,0.275);
loop(p.x,top-0.230,p.z-sgn*0.05,0.065,0.230);
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);g.computeVertexNormals();
return g;
}
function ringMesh(rings,mat){
const pos=[],idx=[],N=14;
rings.forEach(({cx,cy,r,h,tilt})=>{
const s=Math.sin(tilt||0),c=Math.cos(tilt||0);
const base0=pos.length / 3;
for(const dy of[-h / 2,h / 2])
for(let k=0;k<N;k++){
const a=k / N*Math.PI*2;
const lx=Math.cos(a)*r;
pos.push(cx+lx*c-dy*s,cy+lx*s+dy*c,Math.sin(a)*r);
}
for(let k=0;k<N;k++){
const k2=(k+1)%N;
idx.push(base0+k,base0+N+k,base0+k2,
base0+k2,base0+N+k,base0+N+k2);
}
});
if(!pos.length)return null;
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);g.computeVertexNormals();
return new THREE.Mesh(g,mat);
}
function sheerTableFn(S){
const T=S.sheerTable;
if(!(T&&T.gunDeckOverRabbetFt&&T.deadFlatAbaftFpFt&&S.perpendiculars))return null;
const drop=(S.deck&&S.deck.belowSheerM)||0;
const key=JSON.stringify([T,S.lwl,S.loa,S.freeboard,drop,S.perpendiculars,S.tierPorts,(S.masts||[]).map(m=>m.at),S.forefoot,S.run,S.stemRake,S.sternRake]);
if(S.__sheerTable&&S.__sheerTable.key===key)return S.__sheerTable.fn;
const base=Object.assign({},S);delete base.sheerTable;delete base.__sheerTable;
const H0=hullSurface(base),P=steelPerpendiculars(base,H0);
if(!P||!(P.lpp>0))return null;
const FT=0.3048,F=a=>a[0]+a[1] / 12,g=T.gunDeckOverRabbetFt;
const xa=0,xm=F(T.deadFlatAbaftFpFt),xb=P.lpp / FT;
const ya=F(g.afore),ym=F(g.midships),yb=F(g.abaft);
const d=2*(xa*(ym-yb)+xm*(yb-ya)+xb*(ya-ym));
const xc=((xa*xa+ya*ya)*(ym-yb)+(xm*xm+ym*ym)*(yb-ya)+(xb*xb+yb*yb)*(ya-ym)) / d;
const yc=((xa*xa+ya*ya)*(xb-xm)+(xm*xm+ym*ym)*(xa-xb)+(xb*xb+yb*yb)*(xm-xa)) / d;
const R=Math.hypot(xa-xc,ya-yc);
const sweepFt=xf=>yc-Math.sqrt(Math.max(0,R*R-(xf-xc)*(xf-xc)));
const yAt=u=>sweepFt(((u-0.5)*S.lwl+H0.rake(u)-P.fp) / FT)*FT;
const W=T.waterlineOverRabbetFt,lu=T.levelAtU!=null?T.levelAtU:0.5;
const off=W?(F(T.betweenDecksFt.midships)+F(T.upperPlankFt)-F(T.upperRoundUpFt)-F(W))*FT+drop
:S.freeboard-yAt(lu);
const fn=u=>yAt(u)+off;
S.__sheerTable={key,fn,fp:P.fp,ap:P.ap,lpp:P.lpp,deadFlatX:P.fp+xm*FT,xc:P.fp+xc*FT,R:R*FT};
return fn;
}
function hullSurface(S){
const nExp=exponentForCm(S.cm);
const halfB=S.beam / 2;
const plan=railPlan(S);
const wl=u=>plan?plan(u):fullness(u,S.wlPower,stemPlanEnd(S),sternPlanEnd(S));
const keel=u=>{
const fore=1-Math.pow(Math.max(0,(S.forefoot-u) / S.forefoot),2)*S.riseF;
const aft=1-Math.pow(Math.max(0,(u-(1-S.run)) / S.run),2)*S.riseA;
return Math.max(0.06,Math.min(fore,aft));
};
const STB=SR0=>SR0?null:sheerTableFn(S);
const SR=S.sheerRead&&Array.isArray(S.sheerRead.stations)&&S.sheerRead.stations.length>=2
?pchip(S.sheerRead.stations.map(([u,r])=>({u,r}))):null;
const STF=STB(SR);
const sheer=u=>{
const s=Math.abs(2*u-1);
const rise=u<0.5?S.sheerBow:S.sheerStern;
const base=SR?SR(u):STF?STF(u):S.freeboard+rise*Math.pow(s,2.8);
if(S.sternSteps)
for(const st of S.sternSteps.steps)
if(u>=st.u[0]&&u<=st.u[1]&&st.deckM!==undefined)
return Math.min(base,st.deckM);
return base;
};
const stepTop=u=>{
if(!S.sternSteps)return null;
for(const st of S.sternSteps.steps)
if(u>=st.u[0]&&u<=st.u[1]){
const t=(u-st.u[0]) / (st.u[1]-st.u[0]);
return st.topM[0]+(st.topM[1]-st.topM[0])*t;
}
return null;
};
const islandOf=u=>{
if(!(S.islands&&S.islands.list))return null;
for(const isl of S.islands.list)if(u>=isl.u[0]&&u<=isl.u[1])return isl;
return null;
};
const poopU0=isl=>{
const P=isl&&isl.poop;
if(!P)return Infinity;
const x=u=>(u-0.5)*S.lwl+rake(u),xw=x(isl.u[1])-P.lengthM;
let a=isl.u[0],b=isl.u[1];
for(let i=0;i<40;i++){const m=(a+b) / 2;if(x(m)<xw)a=m;else b=m;}
return(a+b) / 2;
};
const poopOf=u=>{
const isl=islandOf(u);
if(!(isl&&isl.poop))return null;
const u0=poopU0(isl);
return u>=u0?{P:isl.poop,u0,t:(u-u0) / Math.max(1e-6,isl.u[1]-u0),isl}:null;
};
const poopDeck=u=>{const q=poopOf(u);return q?islandDeck(u)+q.P.overDeckM[0]+(q.P.overDeckM[1]-q.P.overDeckM[0])*q.t:null;};
const topDeck=u=>{const p=poopDeck(u);return p!==null?p:islandDeck(u);};
const islandTop=u=>{
const isl=islandOf(u);
if(!isl)return null;
if(isl.poop){const q=poopOf(u);if(q)return sheer(u)+q.P.overSheerM[0]+(q.P.overSheerM[1]-q.P.overSheerM[0])*q.t;}
const t=(u-isl.u[0]) / Math.max(1e-6,isl.u[1]-isl.u[0]);
if(isl.overSheerM)return sheer(u)+isl.overSheerM[0]+(isl.overSheerM[1]-isl.overSheerM[0])*t;
return isl.topM[0]+(isl.topM[1]-isl.topM[0])*t;
};
const islandDeck=u=>{
const isl=islandOf(u);
if(!isl)return null;
const o=isl.overDeckM;
return o?deck(u)+o[0]+(o[1]-o[0])*(u-isl.u[0]) / Math.max(1e-6,isl.u[1]-isl.u[0])
:islandTop(u)-(isl.railM||S.islands.railM||1.0);
};
const islandRailM=u=>{const t=islandTop(u);return t===null?null:t-topDeck(u);};
const wellTop=u=>{
const W=S.islands&&S.islands.wells;
if(!W)return null;
for(const w of W)
if(u>=w.u[0]&&u<=w.u[1]){
const t=(u-w.u[0]) / Math.max(1e-6,w.u[1]-w.u[0]);
return w.topM[0]+(w.topM[1]-w.topM[0])*t;
}
return null;
};
const tumble=u=>S.tumblehome*fullness(u,1.4,0.55,0.7);
const rakeAllow=((S.stemRake||0)+(S.sternRake||0))*S.loa;
const rakeScale=rakeAllow>0
?Math.min(1,Math.max(0,S.loa-S.lwl) / rakeAllow):1;
const SP=S.sternpost&&S.sternpost.form==='straight'&&S.sternpost.angleToKeelDeg!=null
?S.sternpost:null;
const postTan=SP?Math.tan((SP.angleToKeelDeg-90)*Math.PI / 180):0;
const stemLine=stemLineOf(S);
const rake=u=>{
if(u<S.forefoot){
const k=(S.forefoot-u) / S.forefoot;
if(stemLine)return(stemLine.at(sheer(0.0))[0]+S.lwl / 2)*k*k;
return-S.stemRake*rakeScale*k*k*S.loa;
}
if(u>1-S.run){
const k=(u-(1-S.run)) / S.run;
return(SP?sheer(1.0)*postTan:S.sternRake*rakeScale*S.loa)*k*k;
}
return 0;
};
const deckDrop=(S.deck&&S.deck.belowSheerM)||0;
const deckLine=deckLineFromBeams(S);
const deck=u=>{
if(deckLine)return deckLine(u);
if(!deckDrop)return sheer(u);
if(S.deck.level)return S.freeboard-deckDrop;
return sheer(u)-deckDrop;
};
return{nExp,halfB,wl,keel,sheer,deck,tumble,rake,stepTop,islandTop,islandDeck,islandRailM,islandOf,poopU0,poopOf,poopDeck,topDeck,wellTop,section:sectionRows(S),
straightPost:SP,postTan,stemLine};
}
function deckEdge(S,H,u){
const yD=H.deck(u),fb=H.sheer(u);
if(yD>=fb-1e-6||fb<=0)return surfacePoint(S,H,u,1);
const k=Math.max(0,yD / fb);
return surfacePoint(S,H,u,0.62+0.38*k);
}
function hullStations(S,NU){
const us=[];
for(let i=0;i<=NU;i++)us.push(i / NU);
if(S.sternSteps){
const E=1e-5;
for(const st of S.sternSteps.steps){
const b=st.u[0];
if(b>0&&b<1)us.push(b-E,b+E);
}
us.sort((a,b)=>a-b);
}
const dl=deckLineFromBeams(S);
if(dl&&dl.breakU!==undefined&&dl.breakU>0&&dl.breakU<1){
const E=1e-5;
us.push(dl.breakU-E,dl.breakU+E);
us.sort((a,b)=>a-b);
}
if(S.bodies){const X=bodyTable(S).foreU;for(const t of[0.02,0.06,0.14,0.4,0.75])us.push(t*X);us.sort((a,b)=>a-b);}
return us;
}
function sideOver(S,H,u,y){
const uc=Math.max(0,Math.min(1,u)),z=Math.abs(surfacePoint(S,H,uc,1.0)[2]);
const BT=bodyTable(S);
if(!BT||y<=H.sheer(uc))return z;
return z+BT.half(uc,y)-BT.half(uc,H.sheer(uc));
}
function buildKeelGeometry(S){
const H=hullSurface(S);
const pos=[],idx=[];
const NU=96,sided=0.055*S.beam / 2;
for(let i=0;i<=NU;i++){
const u=i / NU;
const p=surfacePoint(S,H,u,0);
const depth=i===0||i===NU?0.02:0.055*S.draught+0.02;
pos.push(p[0],p[1]-depth,-sided,p[0],p[1]-depth,sided,
p[0],p[1]+0.01,sided,p[0],p[1]+0.01,-sided);
}
for(let i=0;i<NU;i++){
const a=i*4,b=a+4;
for(let f=0;f<4;f++){
const c=(f+1)%4;
idx.push(a+f,b+f,a+c,a+c,b+f,b+c);
}
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);g.computeVertexNormals();
return g;
}
function beamRows(S){
if(!(S.deck&&S.deck.throughBeams))return[];
const n=S.deck.throughBeams;
if(S.deck.beamStations){
const SL=stemLineOf(S),heads=S.deck.beamHeadsFromHeelM,hts=S.deck.beamHeightsFromKeelM;
return S.deck.beamStations.map((s,i)=>{
let u=s.u!==undefined?s.u:frameU(S,s.spant);
if(SL&&SL.datumX!=null&&heads&&heads[i]!=null){
const z=(hts&&hts[i]!=null?hts[i]:S.freeboard+S.draught)-S.draught;
const ux=SL.uAtX(SL.datumX-heads[i],z);if(ux!=null)u=ux;
}
return{u,st:s};
}).sort((a,b)=>a.u-b.u);
}
const us=S.deck.beamsAtU||Array.from({length:n},(_,i)=>n===1?0.5:0.14+0.70*i / (n-1));
return us.map(u=>({u,st:null}));
}
function beamStations(S){return beamRows(S).map(r=>r.u);}
function deckLineFromBeams(S){
const D=S.deck;if(!(D&&D.beamHeightsFromKeelM&&D.beamStations))return null;
const rows=beamRows(S),hs=D.beamHeightsFromKeelM;
if(rows.length!==hs.length)return null;
const datum=-S.draught,over=D.deckAboveBeamCentreM!=null?D.deckAboveBeamCentreM:0.5;
const pts=rows.map(r=>({u:r.u,r:datum+hs[D.beamStations.indexOf(r.st)]+over}));
const nFd=Math.min(pts.length-2,(D.foredeck&&D.foredeck.beams)||0);
const main=pts.slice(nFd),fore=pts.slice(0,nFd);
const line=main.length>=2?pchip(main):(()=>main[0].r);
if(!nFd)return line;
const sq=D.beamSidedM||0.30;
const aft=fore[fore.length-1];
const uBreak=aft.u+sq / 2 / S.lwl;
const foreLine=fore.length>=2?pchip(fore):(()=>aft.r);
const fn=u=>u<=uBreak?foreLine(u):line(u);
fn.breakU=uBreak;fn.foreY=aft.r;
return fn;
}
function deckOverBeamTop(S){
const D=S.deck||{};
if(D.beamHeightsFromKeelM&&D.deckAboveBeamCentreM!=null)return D.deckAboveBeamCentreM-(D.beamSidedM||0.30) / 2;
return 0.02;
}
function stemSweep(S){
const T=S.stem&&S.stem.form==='swept'?S.stem:null;
if(!T)return null;
const FT=0.3048,f=v=>v[0]+v[1] / 12,wl=f(T.waterlineOverRabbetFt),up=f(T.centreUpFt),R=up+f(T.mouldedFt);
const hOf=y=>y>=0?wl+y / FT:wl*(1+y / S.draught),yOf=h=>h>=wl?(h-wl)*FT:(h / wl-1)*S.draught;
const foreX=y=>{const d=Math.max(0,up-hOf(y));return T.fpX+FT*(f(T.centreAbaftFt)-Math.sqrt(Math.max(0,R*R-d*d)));};
return{foreX,hOf,yOf,X0:foreX(yOf(up)),mouldM:f(T.mouldedFt)*FT,yHead:yOf(f(T.headFt)),fpX:T.fpX};
}
function bowspritOf(S,H){
const W=stemSweep(S),B=S.beam,G=spritOf(S,H);
if(G)return{x0:G.x0,y0:G.y0,steeve:G.steeve,heelM:G.bed,G};
if(W&&S.bowspritStiveIn){
const steeve=Math.asin(S.bowspritStiveIn / 36),r=B*0.020,y0=W.yHead+r / Math.cos(steeve),dk=H.deck(0.04)+r;
return{x0:W.X0,y0,steeve,heelM:Math.max(0,(y0-dk) / Math.sin(steeve))};
}
const isl=H.islandOf(0.02),y0=isl&&isl.spritHeel!=='main'?H.islandDeck(0.02):H.deck(0.02);
return{x0:-S.lwl / 2+H.rake(0.02),y0,steeve:(S.steeve||22)*Math.PI / 180,heelM:0};
}
function stemLineOf(S){
const SW=stemSweep(S);
if(SW){
const at=y=>[SW.foreX(y)+SW.mouldM,y,0],yFoot=-S.draught*Math.max(0.06,1-(S.riseF||0))-0.055*S.draught-0.02;
const offAt=z=>at(z)[0]+S.lwl / 2,kOf=u=>Math.max(0,(S.forefoot-u) / S.forefoot),xOf=(u,z)=>(u-0.5)*S.lwl+offAt(z)*kOf(u)*kOf(u);
const uAtX=(x,z)=>{if(x<xOf(0,z))return null;if(x>=xOf(S.forefoot,z))return x / S.lwl+0.5;
let lo=0,hi=S.forefoot;for(let it=0;it<40;it++){const m=(lo+hi) / 2;if(xOf(m,z)<x)lo=m;else hi=m;}return(lo+hi) / 2;};
return{tan:0,yFoot,yHead:SW.yHead,at,xFoot:at(yFoot)[0],datumX:null,offAt,kOf,uAtX,swept:SW,sidedM:S.stem.sidedM};
}
const ST=S.stem&&S.stem.form==='straight'&&S.stem.angleToKeelDeg!=null?S.stem:null;
if(!ST)return null;
const SP=S.sternpost&&S.sternpost.form==='straight'&&S.sternpost.angleToKeelDeg!=null?S.sternpost:null;
const postTan=SP?Math.tan((SP.angleToKeelDeg-90)*Math.PI / 180):0;
const keelF=Math.max(0.06,1-(S.riseF||0)),keelA=Math.max(0.06,1-(S.riseA||0));
const sheer0=S.freeboard+(S.sheerBow||0);
const tan=Math.tan((ST.angleToKeelDeg-90)*Math.PI / 180);
const keelDepth=0.055*S.draught+0.02,t=0.05*S.draught;
const yFoot=-S.draught*keelF-keelDepth;
const yHead=ST.headAboveKeelM!=null?ST.headAboveKeelM-S.draught:sheer0;
let xFoot,datumX=null;
if(SP&&SP.footAbaftStationDatumM!=null&&ST.footForwardOfStationDatumM!=null){
const yPostFoot=-S.draught*keelA-keelDepth;
datumX=S.lwl / 2+yPostFoot*postTan+t-SP.footAbaftStationDatumM;
xFoot=datumX-ST.footForwardOfStationDatumM+t;
}else xFoot=-S.lwl / 2+yFoot*tan;
const at=y=>[xFoot-(y-yFoot)*tan,y,0];
const offAt=z=>at(z)[0]+S.lwl / 2;
const kOf=u=>Math.max(0,(S.forefoot-u) / S.forefoot);
const xOf=(u,z)=>(u-0.5)*S.lwl+offAt(z)*kOf(u)*kOf(u);
const uAtX=(x,z)=>{
if(x<xOf(0,z))return null;
if(x>=xOf(S.forefoot,z))return x / S.lwl+0.5;
let lo=0,hi=S.forefoot;
for(let it=0;it<40;it++){const m=(lo+hi) / 2;if(xOf(m,z)<x)lo=m;else hi=m;}
return(lo+hi) / 2;
};
return{tan,yFoot,yHead,at,xFoot,datumX,offAt,kOf,uAtX};
}
function frameStations(S,NF){
const rs=S.frames&&S.frames.roomAndSpaceM;
if(!rs)return Array.from({length:NF},(_,f)=>0.055+(f / (NF-1))*0.89);
const L=S.lwl,n=Math.max(2,Math.floor(0.89*L / rs)+1);
const us0=Array.from({length:n},(_,f)=>0.055+(f / (n-1))*0.89);
const SL=stemLineOf(S);
const us=SL?us0.map(u=>SL.uAtX((u-0.5)*L,0)).filter(u=>u!=null):us0;
const keep=((S.frames.sidedM||0.18)+((S.deck&&S.deck.kneeSidedM)||0.20)) / 2+0.05;
const beams=beamStations(S);
return us.filter(u=>!beams.some(b=>Math.abs(u-b)*L<keep));
}
function frameOrigin(S){return S.frames&&S.frames.originU!==undefined?S.frames.originU:0.055;}
function frameNumber(S,u){
const rs=S.frames&&S.frames.roomAndSpaceM;if(!rs)return 0;
const n=Math.max(2,Math.floor(0.89*S.lwl / rs)+1);
const SL=stemLineOf(S);
if(SL)u=u+SL.offAt(0)*SL.kOf(u)*SL.kOf(u) / S.lwl;
return Math.round((u-frameOrigin(S)) / 0.89*(n-1));
}
function frameU(S,k){
const rs=S.frames&&S.frames.roomAndSpaceM;if(!rs)return 0.5;
const n=Math.max(2,Math.floor(0.89*S.lwl / rs)+1);
const u=frameOrigin(S)+0.89*k / (n-1);
const SL=stemLineOf(S);
if(SL){const ux=SL.uAtX((u-0.5)*S.lwl,0);if(ux!=null)return ux;}
return u;
}
function uAtXV(S,H,x,v,u){
const x0=surfacePoint(S,H,u,v)[0];
if(Math.abs(x0-x)<1e-6)return u;
let lo=Math.max(0,u-0.3),hi=Math.min(1,u+0.3);
if(surfacePoint(S,H,lo,v)[0]>x){lo=0;if(surfacePoint(S,H,0,v)[0]>x)return null;}
if(surfacePoint(S,H,hi,v)[0]<x){hi=1;if(surfacePoint(S,H,1,v)[0]<x)return null;}
for(let it=0;it<30;it++){const m=(lo+hi) / 2;if(surfacePoint(S,H,m,v)[0]<x)lo=m;else hi=m;}
return(lo+hi) / 2;
}
function sectionRows(S){
const sec=S.section;if(!sec||!sec.stations||!sec.stations.length)return null;
const F0=sec.floorHalfFrac||0,n0=sec.power||2.2;
return sec.stations.map(s=>({
u:s.u!==undefined?s.u:frameU(S,s.spant),
F:s.floorHalfFrac!==undefined?s.floorHalfFrac:F0,
n:s.power!==undefined?s.power:n0})).sort((a,b)=>a.u-b.u);
}
function sectionAt(S,rows,u){
if(!rows)return{F:S.section.floorHalfFrac||0,n:S.section.power||2.2};
if(u<=rows[0].u)return rows[0];
const last=rows[rows.length-1];if(u>=last.u)return last;
for(let i=1;i<rows.length;i++)if(u<=rows[i].u){
const a=rows[i-1],b=rows[i],f=(u-a.u) / Math.max(1e-9,b.u-a.u);
return{F:a.F+(b.F-a.F)*f,n:a.n+(b.n-a.n)*f};
}
return last;
}
function stemPlanEnd(S){
const ST=S.stem;
if(ST&&ST.form==='straight'&&ST.hoodEndHalfBreadthM!=null)
return Math.min(S.stemFineness,ST.hoodEndHalfBreadthM / (S.beam / 2));
return S.stemFineness;
}
function sternPlanEnd(S){
const SP=S.sternpost;
if(SP&&SP.form==='straight'&&SP.hoodEndHalfBreadthM!=null)
return Math.min(S.sternFineness,SP.hoodEndHalfBreadthM / (S.beam / 2));
return S.sternFineness;
}
function railRows(S){
const sec=S.section;if(!sec||!sec.stations)return null;
const rows=sec.stations.filter(s=>s.railHalfFrac!==undefined)
.map(s=>({u:s.u!==undefined?s.u:frameU(S,s.spant),r:s.railHalfFrac}))
.sort((a,b)=>a.u-b.u);
return rows.length?rows:null;
}
function pchip(pts){
const n=pts.length,h=[],d=[],m=new Array(n);
for(let i=0;i<n-1;i++){h.push(pts[i+1].u-pts[i].u);d.push((pts[i+1].r-pts[i].r) / h[i]);}
m[0]=d[0];m[n-1]=d[n-2];
for(let i=1;i<n-1;i++){
if(d[i-1]*d[i]<=0)m[i]=0;
else{const w1=2*h[i]+h[i-1],w2=h[i]+2*h[i-1];m[i]=(w1+w2) / (w1 / d[i-1]+w2 / d[i]);}
}
return u=>{
if(u<=pts[0].u)return pts[0].r;
if(u>=pts[n-1].u)return pts[n-1].r;
let i=0;while(i<n-2&&u>pts[i+1].u)i++;
const t=(u-pts[i].u) / h[i],t2=t*t,t3=t2*t;
return(2*t3-3*t2+1)*pts[i].r+(t3-2*t2+t)*h[i]*m[i]
+(-2*t3+3*t2)*pts[i+1].r+(t3-t2)*h[i]*m[i+1];
};
}
function railPlan(S){
const rows=railRows(S);if(!rows)return null;
return pchip([{u:0,r:stemPlanEnd(S)}].concat(rows,[{u:1,r:sternPlanEnd(S)}]));
}
function buildFramesGeometry(S,NF=26,onlyU){
const H=hullSurface(S);
const pos=[],idx=[];
const NV=26;
const REC=!!(S.frames&&S.frames.roomAndSpaceM);
const half=REC?(S.frames.sidedM||0.18) / 2:0.016*S.lwl / 2;
const us=onlyU!==undefined?[onlyU]:frameStations(S,NF);
let base=0;
for(const u of us){
const xF=surfacePoint(S,H,u,0.62)[0];
const uAtV=v=>{
const x0=surfacePoint(S,H,u,v)[0];
if(Math.abs(x0-xF)<1e-6)return u;
let lo=Math.max(0,u-0.3),hi=Math.min(1,u+0.3);
if(surfacePoint(S,H,lo,v)[0]>xF){lo=0;if(surfacePoint(S,H,0,v)[0]>xF)return null;}
if(surfacePoint(S,H,hi,v)[0]<xF){hi=1;if(surfacePoint(S,H,1,v)[0]<xF)return null;}
for(let it=0;it<30;it++){const m=(lo+hi) / 2;if(surfacePoint(S,H,m,v)[0]<xF)lo=m;else hi=m;}
return(lo+hi) / 2;
};
const P=v=>{const uu=uAtV(v);return uu==null?null:surfacePoint(S,H,uu,v);};
for(let sgn=-1;sgn<=1;sgn+=2){
if(!REC){
let nSt=0;
for(let j=0;j<=NV;j++){
const v=j / NV;
const p=P(v);if(!p)continue;
const plank=S.beam*0.020;
const inset=plank+S.beam*0.006;
const z=Math.max(0,Math.abs(p[2])-inset);
for(let e=-1;e<=1;e+=2)
pos.push(p[0]+e*half,p[1],sgn*z);
nSt++;
}
for(let j=0;j+1<nSt;j++){
const a=base+j*2;
if(sgn>0)idx.push(a,a+1,a+2,a+2,a+1,a+3);
else idx.push(a,a+2,a+1,a+2,a+3,a+1);
}
base+=nSt*2;
continue;
}
const gap=0.05,m=S.frames.mouldedM||0.20;
const fb0=H.sheer(u),vTop0=fb0>0.3?0.62+0.38*(1-0.10 / fb0):1;
const uTop=uAtV(vTop0),fb=uTop==null?fb0:H.sheer(uTop);
const vTop=fb>0.3?0.62+0.38*(1-0.10 / fb):1;
const sec=v=>{const p=P(v);return p?[p[0],p[1],Math.abs(p[2])]:null;};
const frac=S.frames.headSidedFrac||1,taper=S.frames.headTaperM||0,round=!!S.frames.headRound;
const rr=frac*half;
const TAB=96,tv=[],ty=[];
for(let j=0;j<=TAB;j++){const v=j / TAB*vTop;const q=sec(v);if(!q)continue;tv.push(v);ty.push(q[1]);}
if(ty.length<2)continue;
const NT=ty.length-1,yTop=ty[NT],yKeel=ty[0],vLow=tv[0];
const cut=vLow>1e-9;
const vAtY=y=>{
if(y<=yKeel)return vLow;if(y>=yTop)return vTop;
let j=1;while(j<NT&&ty[j]<y)j++;
const f=Math.max(0,Math.min(1,(y-ty[j-1]) / Math.max(1e-6,ty[j]-ty[j-1])));
return tv[j-1]+f*(tv[j]-tv[j-1]);
};
const fno=frameNumber(S,u);
const longSide=((fno+(sgn>0?0:1))%2)===0;
const yKeelTrue=surfacePoint(S,H,u,0)[1];
const laps=(S.frames.laps||[]).map(lp=>{
const lift=(lp.altM&&longSide)?lp.altM:0;
const yNext=lp.headAboveKeelM!=null?yKeelTrue+lp.headAboveKeelM+lift:yTop-lp.headBelowM+lift;
return{yNext,lapM:lp.lapM||0};
}).sort((a,b)=>b.yNext-a.yNext);
const timbers=[];
let yH=yTop;
laps.forEach((lp,i)=>{
timbers.push({yHead:yH,yFoot:Math.max(yKeel,lp.yNext-lp.lapM),dx:(i%2)?-2*half:0});
yH=lp.yNext;
});
timbers.push({yHead:yH,yFoot:yKeel,dx:(laps.length%2)?-2*half:0});
for(const T of timbers){
if(T.yHead<=yKeel+0.02)continue;
const vF=vAtY(T.yFoot),vH=vAtY(T.yHead);
const vs=[vF,vH];
for(let j=0;j<=NV;j++){const v=vLow+j / NV*(vTop-vLow);if(v>vF+1e-6&&v<vH-1e-6)vs.push(v);}
if(round&&rr>0)
for(const hb of[0.75,0.5,0.25,0.08]){const v=vAtY(T.yHead-hb*rr);if(v>vF+1e-6&&v<vH-1e-6)vs.push(v);}
vs.sort((a,b)=>a-b);
const NS=vs.length-1;
for(let j=0;j<=NS;j++){
const v=vs[j];
const uu=uAtV(v),secU=(u2,v2)=>{const q=surfacePoint(S,H,u2,v2);return[q[0],q[1],Math.abs(q[2])];};
const p=sec(v),pa=secU(uu==null?u:uu,Math.max(0,v-0.01)),pb=secU(uu==null?u:uu,Math.min(vTop,v+0.01));
let tz=pb[2]-pa[2],tyy=pb[1]-pa[1];
const tl=Math.hypot(tz,tyy)||1;tz /=tl;tyy /=tl;
const nz=-tyy,ny=tz;
const zo=Math.max(0,p[2]+gap*nz),yo=p[1]+gap*ny;
const zi=Math.max(0,zo+m*nz),yi=yo+m*ny;
const hBelow=Math.max(0,T.yHead-p[1]);
let hj=half;
if(taper>0&&frac<1)hj*=1-(1-frac)*Math.max(0,1-hBelow / taper);
if(round&&hBelow<rr)hj*=Math.max(0.2,Math.sqrt(Math.max(0,1-((rr-hBelow) / rr)**2)));
const x=p[0]+T.dx;
pos.push(x-hj,yo,sgn*zo,x+hj,yo,sgn*zo,
x+hj,yi,sgn*zi,x-hj,yi,sgn*zi);
}
for(let j=0;j<NS;j++){
const a=base+j*4,b=a+4;
for(let f=0;f<4;f++){
const c=(f+1)%4;
idx.push(a+f,b+f,a+c,a+c,b+f,b+c);
}
}
const t=base+NS*4;
idx.push(t,t+1,t+2,t,t+2,t+3);
if(T.yFoot>yKeel+1e-6||cut)
idx.push(base,base+2,base+1,base,base+3,base+2);
base+=(NS+1)*4;
}
}
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);g.computeVertexNormals();
return g;
}
function buildStemGeometry(S,aft){
const H=hullSurface(S);
const pos=[],idx=[];
const N=26,sided=0.055*S.beam / 2;
const STEEL=S.build==='steel'||S.build==='iron';
const inset=STEEL?(aft?-1.05:1.05):0;
const SPL=aft?straightPostLine(S,H):(H.stemLine||null);
const fTop=(()=>{
const QG=aft&&!SPL&&S.sternLights?quarterGallerySpec(S,H):null,fb=H.sheer(1.0),rows=S.sternLights||0;
if(!aft||SPL||!rows)return 1;
const yT=QG&&QG.taffrailY!==null?QG.lowerCounterY
:(QG&&QG.storeys.length===rows?QG.storeys[0].lightY:fb*(rows===1?0.55:0.42))-fb*0.08-0.05;
let a=0,b=1;
for(let k=0;k<40;k++){const m=(a+b) / 2;if(surfacePoint(S,H,1-(1-m)*0.10,m)[1]<yT)a=m;else b=m;}
return(a+b) / 2;
})();
for(let i=0;i<=N;i++){
const f=i / N*fTop;
const u=aft?1-(1-f)*0.10:f*0.10;
const v=aft?f:1-f;
const p=SPL?SPL.at(SPL.yFoot+f*(SPL.yHead-SPL.yFoot))
:surfacePoint(S,H,u,Math.max(0,Math.min(1,v)));
const t=0.05*S.draught;
const swM=SPL&&SPL.swept?SPL.swept.mouldM:0;
const x0=swM?p[0]-swM:p[0]+(inset-1)*t,x1=swM?p[0]+0.25:p[0]+(inset+1)*t;
let sF=sided,sA=sided;
if(swM){const R=SPL.sidedM,k=Math.max(0,Math.min(1,(p[1]-R.lowY) / Math.max(0.01,SPL.yHead-R.lowY)));sF=sA=(p[1]<R.lowY?R.keel+(R.low-R.keel)*Math.max(0,(p[1]-SPL.yFoot) / (R.lowY-SPL.yFoot)):R.low+(R.head-R.low)*k) / 2;}
if(STEEL){
const vv=Math.max(0,Math.min(1,v));
const bF=Math.abs(surfacePoint(S,H,
Math.max(0,Math.min(1,u+(x0-p[0]) / S.lwl)),vv)[2]);
const bA=Math.abs(surfacePoint(S,H,
Math.max(0,Math.min(1,u+(x1-p[0]) / S.lwl)),vv)[2]);
sF=Math.min(sided,Math.max(0.015,bF*0.5));
sA=Math.min(sided,Math.max(0.015,bA*0.5));
}
pos.push(x0,p[1],-sF,x0,p[1],sF,
x1,p[1],sA,x1,p[1],-sA);
}
for(let i=0;i<N;i++){
const a=i*4,b=a+4;
const up=pos[b*3+1]>pos[a*3+1];
for(let f=0;f<4;f++){
const c=(f+1)%4;
if(up)idx.push(a+f,a+c,b+f,a+c,b+c,b+f);
else idx.push(a+f,b+f,a+c,a+c,b+f,b+c);
}
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);g.computeVertexNormals();
return g;
}
function waleProudM(S,H,vMid){
if(S.wale&&S.wale.proudM>0)return{m:S.wale.proudM,from:'record'};
const p=surfacePoint(S,H,0.5,vMid);
return{m:Math.max(0.01,0.018*Math.abs(p[2])),from:'class default'};
}
function buildWaleGeometry(S,v0,thick,vAt){
const H=hullSurface(S);
const pos=[],idx=[];
const US=S.bodies?hullStations(S,420).filter(u=>u>=0.0006&&u<=0.997):null;
const NU=US?US.length-1:120;
const vLo=u=>vAt?vAt(u)-vAt.halfV(u):v0-0.5*thick;
const vHi=u=>vAt?vAt(u)+vAt.halfV(u):v0+0.5*thick;
const PR=waleProudM(S,H,0.5*(vLo(0.5)+vHi(0.5)));
const nrm=(u,v)=>{
if(US){const e=Math.max(1e-5,Math.min(6e-4,u*0.2)),p=surfacePoint(S,H,u-e,v),q=surfacePoint(S,H,Math.min(1,u+e),v),c=surfacePoint(S,H,u,v-0.01),d=surfacePoint(S,H,u,Math.min(1,v+0.01));
const A=new THREE.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]),N=A.cross(new THREE.Vector3(d[0]-c[0],d[1]-c[1],d[2]-c[2])).normalize();
if(N.z<0)N.negate();return[N.y,N.z,N.x];}
const a=surfacePoint(S,H,u,Math.max(0,v-0.01)),b=surfacePoint(S,H,u,Math.min(1,v+0.01));
let ty=b[1]-a[1],tz=Math.abs(b[2])-Math.abs(a[2]);
const L=Math.hypot(ty,tz)||1;ty /=L;tz /=L;
return[-tz,ty];
};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const tri=(a,b,c)=>{
const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
return[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
};
const strip=(A,B,want)=>{
const b0=pos.length / 3;
for(let i=0;i<=NU;i++)pos.push(...A[i], ...B[i]);
const m=NU>>1;
const flip=dot(tri(A[m],B[m],A[m+1]),want)<0;
for(let i=0;i<NU;i++){
const a=b0+i*2;
if(!flip)idx.push(a,a+1,a+2,a+2,a+1,a+3);
else idx.push(a,a+2,a+1,a+2,a+3,a+1);
}
};
const cap=(q,want)=>{
const b0=pos.length / 3;
q.forEach(pt=>pos.push(...pt));
if(dot(tri(q[0],q[1],q[2]),want)>=0)idx.push(b0,b0+1,b0+2,b0,b0+2,b0+3);
else idx.push(b0,b0+2,b0+1,b0,b0+3,b0+2);
};
for(let sgn=-1;sgn<=1;sgn+=2){
const Ti=[],To=[],Bo=[],Bi=[];
let nMid=null;
for(let i=0;i<=NU;i++){
const u=US?US[i]:0.012+(i / NU)*0.976;
const vh=vHi(u),vl=vLo(u);
const pt=surfacePoint(S,H,u,vh),pb=surfacePoint(S,H,u,vl);
const nt=nrm(u,vh),nb=nrm(u,vl);
Ti.push([pt[0],pt[1],sgn*pt[2]]);
To.push([pt[0]+PR.m*(nt[2]||0),pt[1]+PR.m*nt[0],sgn*(pt[2]+PR.m*nt[1])]);
Bo.push([pb[0]+PR.m*(nb[2]||0),pb[1]+PR.m*nb[0],sgn*(pb[2]+PR.m*nb[1])]);
Bi.push([pb[0],pb[1],sgn*pb[2]]);
if(i===NU>>1)nMid=[0,0.5*(nt[0]+nb[0]),sgn*0.5*(nt[1]+nb[1])];
}
strip(Ti,To,[0,1,0]);
strip(To,Bo,nMid);
strip(Bo,Bi,[0,-1,0]);
const away=(k,k2)=>[To[k][0]-To[k2][0],0,0];
cap([Ti[0],To[0],Bo[0],Bi[0]],away(0,1));
cap([Ti[NU],To[NU],Bo[NU],Bi[NU]],away(NU,NU-1));
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);g.computeVertexNormals();
g.userData.waleProud=PR.from;g.userData.waleProudM=PR.m;
return g;
}
function sideBands(S){
const P=S.paintBands;
const vf=f=>0.62+0.38*f;
if(P&&Array.isArray(P.bands)&&P.bands.length){
const ochre=P.bands.filter(b=>b[0]==='ochre');
const black=P.bands.filter(b=>b[0]==='black');
const tiers=ochre.map(b=>({lo:vf(b[1]),hi:vf(b[2]),port:vf(0.5*(b[1]+b[2]))}));
const wales=[];
if(black[0])wales.push({v0:vf(black[0][2])-0.015,thick:0.030});
if(black[1])wales.push({v0:vf(0.5*(black[1][1]+black[1][2])),thick:0.026});
while(wales.length<2)wales.push(wales.length?{v0:0.760,thick:0.026}:{v0:0.655,thick:0.030});
return{tiers,wales,soft:0.004,from:'record'};
}
const tiers=[];
for(let d=0;d<4;d++){
const c=0.62+0.10+d*0.115;
tiers.push({lo:c-0.041,hi:c+0.041,port:c});
}
return{tiers,wales:[{v0:0.655,thick:0.030},{v0:0.760,thick:0.026}],soft:0.011,from:'class'};
}
function vAtY(S,H,u,y){
let a=0,b=1;
for(let i=0;i<30;i++){const m=(a+b) / 2;if(surfacePoint(S,H,u,m)[1]<y)a=m;else b=m;}
return(a+b) / 2;
}
function hawseCentres(HW){
const s=HW&&HW.sidingsM;
if(s&&s.apron>0&&s.knightHead>0&&Array.isArray(s.pieces)&&s.pieces.length===4){
const c1=s.apron / 2+s.knightHead+s.pieces[0];
return[c1,c1+s.pieces[1]+s.pieces[2]];
}
return Array.isArray(HW&&HW.centresM)?HW.centresM:[];
}
const KNEE_TH=S=>S.headTable?(S.headTable.kneeSidedFt[0][0]+S.headTable.kneeSidedFt[0][1] / 12)*0.3048:S.beam*0.035;
function cheekLines(S,H){
const CK=S.cheeks;if(!CK)return null;
H=H||hullSurface(S);
const vPort=sideBands(S).tiers[0].port;
const yLine=u=>surfacePoint(S,H,u,vPort)[1];
const zAtY=(u,y)=>Math.abs(surfacePoint(S,H,u,vAtY(S,H,u,y))[2]);
const half=KNEE_TH(S) / 2;
let a=0.0002,b=0.2;const y0=yLine(0.01);
for(let i=0;i<40;i++){const m=(a+b) / 2;if(zAtY(m,y0)<half)a=m;else b=m;}
const uT=(a+b) / 2;
const sideU=[uT],sideAcc=[0];
{let acc=0,u=uT,prev=surfacePoint(S,H,uT,vPort);
while(acc<CK.armSideM&&u<0.3){u+=0.0004;const p=surfacePoint(S,H,u,vPort);
acc+=Math.hypot(p[0]-prev[0],p[2]-prev[2]);prev=p;sideU.push(u);sideAcc.push(acc);}}
const sideLen=sideAcc[sideAcc.length-1],uAft=sideU[sideU.length-1];
const arcAt=u=>{if(u<=uT)return 0;let i=1;while(i<sideU.length-1&&sideU[i]<u)i++;
const t=Math.max(0,Math.min(1,(u-sideU[i-1]) / (sideU[i]-sideU[i-1])));return sideAcc[i-1]+(sideAcc[i]-sideAcc[i-1])*t;};
const uAtArc=r=>{let i=1;while(i<sideAcc.length-1&&sideAcc[i]<r)i++;
const t=Math.max(0,Math.min(1,(r-sideAcc[i-1]) / Math.max(1e-9,sideAcc[i]-sideAcc[i-1])));return sideU[i-1]+(sideU[i]-sideU[i-1])*t;};
const total=CK.armSideM+CK.armKneeM;
const sOf=u=>CK.armSideM*(1-arcAt(u) / sideLen);
const dep=(which,s)=>{const P=CK[which].sidedM;return P[0]+(P[1]-P[0])*s / total;};
const mould=(which,s)=>{const P=CK[which].mouldedM;return P[0]+(P[1]-P[0])*s / total;};
const dStem=dep('lower',CK.armSideM);
const lowerSide=(which,yRef)=>which==='lower'?yRef-CK.stemGapM / 2-dStem:yRef+CK.stemGapM / 2;
const lowerTop=u=>lowerSide('lower',yLine(u))+dep('lower',sOf(u));
const upperBot=u=>lowerSide('upper',yLine(u));
return{CK,uT,yT:yLine(uT),uAft,sideLen,total,half,yLine,sOf,uAtArc,dep,mould,lowerSide,lowerTop,upperBot,
holeY:u=>(lowerTop(u)+upperBot(u)) / 2};
}
function hawseHoles(S,H){
const HW=S.hawse,CS=hawseCentres(HW);
if(!HW||!(HW.diaM>0)||!CS.length)return{holes:[],aftU:0};
H=H||hullSurface(S);
const vPort=sideBands(S).tiers[0].port;
const zAt=(u,y)=>Math.abs(surfacePoint(S,H,u,vAtY(S,H,u,y))[2]);
const holes=[];
const CL=S.cheeks?cheekLines(S,H):null;
const yAtU=u=>(CL?CL.holeY(u):surfacePoint(S,H,u,vPort)[1]);
for(const c of CS){
let u=0.03,y=yAtU(u);
for(let it=0;it<5;it++){
let a=0.0005,b=0.3;
for(let i=0;i<40;i++){const m=(a+b) / 2;if(zAt(m,y)<c)a=m;else b=m;}
u=(a+b) / 2;y=yAtU(u);
}
const v=vAtY(S,H,u,y);
holes.push({c,u,v,p:surfacePoint(S,H,u,v)});
}
const last=holes.reduce((m,h)=>(h.u>m.u?h:m),holes[0]);
const dxdu=Math.abs(surfacePoint(S,H,last.u+0.002,last.v)[0]-last.p[0]) / 0.002;
const aftU=last.u+(HW.diaM / 2+(HW.pipeThickM||0.03)+0.10) / dxdu;
return{holes,aftU};
}
function tierPortRows(S){
const T=sideBands(S).tiers,rec=Array.isArray(S.tierPorts)?S.tierPorts:[];
let H=null;
return T.map((t,d)=>{
const R=rec[d];
if(!R||!(R.hM>0))return{lo:t.port-0.023,hi:t.port+0.023,port:t.port,from:'class'};
H=H||hullSurface(S);
const r=portRowAt(S,H,R,0.5);
return{lo:r.lo,hi:r.hi,port:r.port,from:'record'};
});
}
function portRowAt(S,H,R,u){
const y=H.deck(u)-(R.deckBelowM||0)+R.sillM,lo=vAtY(S,H,u,y),hi=vAtY(S,H,u,y+R.hM);
return{sill:y,head:y+R.hM,lo,hi,port:(lo+hi) / 2};
}
function steelPerpendiculars(S,H){
const P=S.perpendiculars;
if(!P||!Array.isArray(S.masts)||S.masts.length<3)return null;
H=H||hullSurface(S);
const L=S.lwl,ms=S.masts.map(m=>m.at).sort((a,b)=>a-b);
const mx=ms.map(u=>(u-0.5)*L+H.rake(u));
const T=(Array.isArray(S.tierPorts)?S.tierPorts:[]).find(t=>t&&t.foreM>0&&t.aftM>0&&t.nSide>0&&!t.aftOpen);
const lpp=T?T.foreM+T.nSide*T.wM+(T.nSide-1)*T.clearM+T.aftM:null;
const est=[mx[0]-P.foreMastM,mx[1]-P.mainMastM];
if(lpp)est.push(mx[ms.length-1]+P.mizzenAftM-lpp);
const fp=est.reduce((a,b)=>a+b,0) / est.length;
return{fp,ap:lpp?fp+lpp:null,lpp,mastX:mx.map(x=>+x.toFixed(3)),resid:est.map(e=>+(e-fp).toFixed(3))};
}
function tierPortStations(S){
const rec=Array.isArray(S.tierPorts)?S.tierPorts:[];
if(!rec.some(t=>t&&t.foreM>0))return[];
const H=hullSurface(S),perp=steelPerpendiculars(S,H),rows=tierPortRows(S);
const uAt=(x,v)=>{let a=0,b=1;for(let i=0;i<40;i++){const m=(a+b) / 2;if(surfacePoint(S,H,m,v)[0]<x)a=m;else b=m;}return(a+b) / 2;};
return rows.map((row,d)=>{
const R=rec[d];
if(!R||!(R.foreM>0)||!perp)return null;
const ports=[];
for(let k=0;k<R.nSide;k++){
const x0=perp.fp+R.foreM+k*(R.wM+R.clearM),x1=x0+R.wM;
let q=row,u=uAt((x0+x1) / 2,row.port);
for(let i=0;i<3;i++){q=portRowAt(S,H,R,u);u=uAt((x0+x1) / 2,q.port);}
ports.push({x:+((x0+x1) / 2).toFixed(4),x0,x1,u,uLo:uAt(x0,q.port),uHi:uAt(x1,q.port),lo:q.lo,hi:q.hi,v:q.port,sill:q.sill,head:q.head});
}
return{ports,perp,from:'record'};
});
}
function gunHousing(len,r){
const c=r / (0.5+GUN_BARREL.t.vent / 14),D=c*20 / 21;
const{pts}=gunBarrelProfile(len,r);
const yT=-len / 2+len*3 / 7,yB=-len / 2,axHalf=0.1524;
const drop=3.875*D-0.00635;
const aft=pts.filter(q=>q[1]>=yB-axHalf&&q[1]<=yB+axHalf),fwd=pts.filter(q=>q[1]>yT);
const depth=th=>Math.max(...aft.map(([q,y])=>(yT-y)*Math.sin(th)+q*Math.cos(th)));
let a=0,b=0.8;
for(let i=0;i<40;i++){const m=(a+b) / 2;if(depth(m)<drop)a=m;else b=m;}
const theta=(a+b) / 2;
const rise=Math.max(...fwd.map(([q,y])=>(y-yT)*Math.sin(theta)+q*Math.cos(theta)));
return{theta,rise,drop,calibre:c,shot:D};
}
function waleFinish(S){
const f=S.wale&&S.wale.finish;
if(f==='tarred')return{color:new THREE.Color().setRGB(0.180,0.178,0.172),finish:f,from:'record'};
if(f==='withHull')return{color:new THREE.Color(S.topside||'#5b4a33'),finish:f,from:'record'};
if(f==='bright')return{color:new THREE.Color(0x6b5334),finish:f,from:'record'};
return{color:new THREE.Color(0x3d2f1f),finish:'unknown',from:'class fallback'};
}
function readWaleV(S,H){
const W=S.waleRead;
if(!(W&&Array.isArray(W.stations)&&W.stations.length>=2))return null;
const hAt=pchip(W.stations.map(([u,r])=>({u,r})));
const d=W.depthM>0?W.depthM:0.026 / 0.38*S.freeboard;
const fb=u=>Math.max(0.5,H.sheer(u));
const vAt=u=>0.62+0.38*hAt(u) / fb(u);
vAt.halfV=u=>0.38*(d / 2) / fb(u);
vAt.hAt=hAt;
return vAt;
}
function steeringOf(S){
if(S.steering)return S.steering;
return(S.build==='steel'||S.build==='iron')?'steel'
:S.build==='bulkhead'?'median':'stern';
}
function buildQuarterRudderGeometry(S,sgn){
const H=hullSurface(S);
const uM=0.945;
const pm=surfacePoint(S,H,uM,1.0);
const chord=Math.max(0.35,S.draught*0.38);
const r=chord*0.16;
const rake=0.22;
const yHead=pm[1]+Math.max(0.8,pm[1]*0.55);
const yHeel=-S.draught*0.92;
const yT=0.12*pm[1];
const xAt=y=>pm[0]+rake*(y-pm[1]);
const uOf=x=>Math.min(1,Math.max(0.8,x / S.lwl+0.5));
const uLo=uOf(xAt(yHeel)-chord*0.55),uHi=uOf(xAt(yT)+chord*0.55);
let zClear=0;
for(let i=0;i<=12;i++)for(let j=0;j<=8;j++)
zClear=Math.max(zClear,Math.abs(
surfacePoint(S,H,uLo+(uHi-uLo)*i / 12,j / 8)[2]));
const w=chord*0.05;
const zP=sgn*Math.max(pm[2]+r*0.55,zClear+w+r*0.6);
const pos=[],idx=[];
const N=8;
const ringY=(y,rr)=>{const b=pos.length / 3;
for(let i=0;i<N;i++){const a=i / N*Math.PI*2;
pos.push(xAt(y)+Math.cos(a)*rr,y,zP+Math.sin(a)*rr);}
return b;};
const ringZ=(z,rr)=>{const b=pos.length / 3;
for(let i=0;i<N;i++){const a=i / N*Math.PI*2;
pos.push(xAt(yHead)+Math.cos(a)*rr,yHead+Math.sin(a)*rr,z);}
return b;};
const tube=(a,b2,flip)=>{for(let i=0;i<N;i++){const j=(i+1)%N;
if(flip)idx.push(a+i,b2+i,a+j,a+j,b2+i,b2+j);
else idx.push(a+i,a+j,b2+i,a+j,b2+j,b2+i);}};
const rHead=ringY(yHead,r*0.85),rHeel=ringY(yHeel+chord*0.25,r*0.8);
tube(rHead,rHeel,false);
for(let i=1;i+1<N;i++)idx.push(rHead,rHead+i+1,rHead+i);
for(let i=1;i+1<N;i++)idx.push(rHeel,rHeel+i,rHeel+i+1);
const tLen=Math.min(Math.max(0.8,S.beam*0.22),Math.abs(zP)*0.8);
const t0=ringZ(zP,r*0.5);
const t1=ringZ(zP-sgn*tLen,r*0.45);
tube(t0,t1,sgn>0);
for(let i=1;i+1<N;i++)
if(sgn>0)idx.push(t1,t1+i+1,t1+i);
else idx.push(t1,t1+i,t1+i+1);
const prism=(pts,zA,zB)=>{
const b0=pos.length / 3;
const lo=Math.min(zA,zB),hi=Math.max(zA,zB);
pts.forEach(q=>pos.push(q[0],q[1],lo,q[0],q[1],hi));
const n=pts.length;
for(let i=0;i<n;i++){
const a=b0+i*2,b2=b0+((i+1)%n)*2;
idx.push(a,a+1,b2,b2,a+1,b2+1);
}
for(let i=1;i+1<n;i++)
idx.push(b0,b0+i*2,b0+(i+1)*2,b0+1,b0+(i+1)*2+1,b0+i*2+1);
};
prism([[xAt(yT),yT],
[xAt(yT)+chord*0.50,yT-chord*0.35],
[xAt(yHeel)+chord*0.55,yHeel+chord*0.30],
[xAt(yHeel),yHeel],
[xAt(yHeel)-chord*0.45,yHeel+chord*0.30],
[xAt(yT)-chord*0.40,yT-chord*0.35]],
zP-w,zP+w);
const yB=pm[1]-0.10;
prism([[xAt(yB)-chord*0.15,yB+chord*0.11],
[xAt(yB)+chord*0.15,yB+chord*0.11],
[xAt(yB)+chord*0.15,yB-chord*0.11],
[xAt(yB)-chord*0.15,yB-chord*0.11]],
sgn*(pm[2]-0.10),zP);
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);g.computeVertexNormals();
return g;
}
function buildRudderGeometry(S){
const H=hullSurface(S);
const p=surfacePoint(S,H,1.0,0);
const kind=steeringOf(S);
const STEEL=kind==='steel';
const BULK=kind==='median';
const top=STEEL?-S.draught*0.08:H.sheer(1.0)*(BULK?0.60:0.35);
const depth=-S.draught*(STEEL?0.95:BULK?1.25:0.92);
const w=0.030*S.beam*(STEEL?0.45:1.0);
const chord=S.lwl*(STEEL?0.035:BULK?0.095:0.055);
if(STEEL){
const FS=[0.00,0.03,0.10,0.25,0.45,0.65,0.82,1.00];
const FF=[0.00,0.55,0.85,1.00,0.92,0.72,0.45,0.06];
const rows=[
{y:top,xLE:p[0]-chord*1.6,xTE:p[0]-chord*0.6},
{y:depth,xLE:p[0]-chord*1.45,xTE:p[0]-chord*0.75},
];
const ring=r=>{
const q=[];
for(let i=FS.length-1;i>=0;i--)
q.push([r.xLE+FS[i]*(r.xTE-r.xLE),r.y,-FF[i]*w]);
for(let i=1;i<FS.length;i++)
q.push([r.xLE+FS[i]*(r.xTE-r.xLE),r.y,FF[i]*w]);
return q;
};
const rT=ring(rows[0]),rB=ring(rows[1]),n=rT.length,tri=[];
for(let i=0;i<n;i++){
const j=(i+1)%n;
tri.push(rT[i],rB[i],rB[j],rT[i],rB[j],rT[j]);
}
const cen=r=>r.reduce((a,q2)=>[a[0]+q2[0] / n,a[1]+q2[1] / n,
a[2]+q2[2] / n],[0,0,0]);
const cT=cen(rT),cB=cen(rB);
for(let i=0;i<n;i++){
const j=(i+1)%n;
tri.push(cT,rT[i],rT[j]);
tri.push(cB,rB[j],rB[i]);
}
const flat=[];
for(const q of tri)flat.push(q[0],q[1],q[2]);
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.Float32BufferAttribute(flat,3));
geo.computeVertexNormals();
return geo;
}
const pos=[],idx=[];
const pts=BULK
?[[p[0]+chord*0.02,top],[p[0]+chord*0.42,top],
[p[0]+chord*0.92,-S.draught*0.10],[p[0]+chord*0.92,depth],
[p[0]+chord*0.02,depth]]
:[[p[0],top],[p[0]+chord*0.55,top],
[p[0]+chord,depth],[p[0],depth]];
const postLean=q=>q[1]>0?H.rake(1.0)*Math.min(1,q[1] / H.sheer(1.0)):0;
pts.forEach(q=>pos.push(q[0]+postLean(q),q[1],-w,q[0]+postLean(q),q[1],w));
const n=pts.length;
for(let i=0;i<n;i++){
const a=i*2,b=((i+1)%n)*2;
idx.push(a,a+1,b,b,a+1,b+1);
}
for(let i=1;i+1<n;i++)
idx.push(0,i*2,(i+1)*2,1,(i+1)*2+1,i*2+1);
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);g.computeVertexNormals();
return g;
}
function straightPostLine(S,H){
const SP=S.sternpost;
if(!SP||SP.form!=='straight'||!H.straightPost)return null;
const keelDepth=0.055*S.draught+0.02;
const yFoot=-S.draught*H.keel(1.0)-keelDepth;
const yHead=SP.headAboveKeelM!=null?SP.headAboveKeelM-S.draught:H.sheer(1.0);
const at=y=>[S.lwl / 2+y*H.postTan,y,0];
const t=0.05*S.draught;
const datumX=SP.footAbaftStationDatumM!=null?at(yFoot)[0]+t-SP.footAbaftStationDatumM:null;
return{tan:H.postTan,yFoot,yHead,at,datumX};
}
function castleGeom(S,H){
const C=S.castle;if(!C||!C.plan)return null;
const P=C.plan,L=S.lwl;
const dH=C.deckHM||1.95,rH=C.railHM||1.0;
const uHelm=(S.rudder&&S.rudder.tillerAtU)||
(S.windlass&&S.windlass.atU?S.windlass.atU+0.03:null)||
((C.fromU||0.7)+(C.toU||0.95)) / 2;
const yAfter=H.deck(Math.min(1,uHelm));
const yDeck=C.deckAboveKeelM!=null?-S.draught+C.deckAboveKeelM:yAfter+dH;
const t=0.05*S.draught;
const b=surfacePoint(S,H,1.0,1.0);
const xPost=b[0]+t;
const SPL=straightPostLine(S,H);
const STm=C.stationsFromHeelM||null;
const xA=STm&&STm.aftEdge!=null&&SPL&&SPL.datumX!=null
?SPL.datumX-STm.aftEdge
:xPost+(C.overhangAftM!=null?C.overhangAftM:0.7);
const ST=C.stationsU||null;
const xAt0=u=>(u-0.5)*L+H.rake(u);
const xT=ST&&ST.aftPartFwd!=null?xAt0(ST.aftPartFwd):xA-P.aftLenM;
const xF=ST&&ST.wingFwd!=null?xAt0(ST.wingFwd):xT-P.sideLenM;
const aftLen=xA-xT,sideLen=xT-xF;
const wF=P.aftBreadthFwdM / 2,wA=P.aftBreadthAftM / 2;
const wC=x=>x>=xT?wF+(wA-wF)*(x-xT) / aftLen:wF;
const wIn=wF-P.sideBreadthM;
const uAtX=x=>{
let lo=0.3,hi=1.4;
for(let i=0;i<40;i++){const m=(lo+hi) / 2;if((m-0.5)*L+H.rake(m)<x)lo=m;else hi=m;}
return(lo+hi) / 2;
};
return{xA,xT,xF,yDeck,wC,wIn,wF,wA,dH:yDeck-yAfter,rH,xPost,uAtX,plan:P,nBoards:C.wallBoards||17,aftLen,sideLen};
}
function buildTimberRudder(S,group,timber,tag){
const H=hullSurface(S);
const add=(m,nm)=>{m.name=nm;group.add(tag(m,'rudder',nm));};
const R=S.rudder||{};
const t=0.05*S.draught;
const sided=0.055*S.beam / 2;
const SPL=straightPostLine(S,H);
const postPt=f=>{
if(SPL){const y=SPL.yFoot+f*(H.sheer(1.0)-SPL.yFoot);return[SPL.at(y)[0]+t,y];}
if(f<=1){
const p=surfacePoint(S,H,1-(1-f)*0.10,f);
return[p[0]+t,p[1]];
}
const a=surfacePoint(S,H,0.998,0.98),b=surfacePoint(S,H,1.0,1.0);
const dx=(b[0]-a[0]) / 0.02,dy=(b[1]-a[1]) / 0.02;
return[b[0]+t+dx*(f-1),b[1]+dy*(f-1)];
};
const yr=S.year||1500;
const chordF=R.chordFootM||0.055*S.lwl;
const chordH=R.chordHeadM||chordF*0.55;
const nHang=R.hangings||(yr<1500?4:yr<1700?5:6);
const yFoot=-S.draught*0.92;
let fFoot=0.02;
for(let f=0.02;f<1;f+=0.01){if(postPt(f)[1]>=yFoot){fFoot=f;break;}}
const castle=S.castle&&S.castle.fromU!=null;
const CGr=castle?castleGeom(S,H):null;
const uHand=R.tillerAtU||((S.windlass&&S.windlass.atU)?S.windlass.atU+0.03:0.85);
const yTiller=CGr?Math.min(CGr.yDeck-0.55,H.deck(Math.min(1,uHand))+1.25)
:castle?H.sheer(S.castle.toU)+(S.castle.deckHM||1.95)-0.55
:H.sheer(1.0)*0.35;
let fHead=1.0;
if(postPt(1.0)[1]<yTiller){
for(let f=1.0;f<2.5;f+=0.01){if(postPt(f)[1]>=yTiller+0.12){fHead=f;break;}}
}else{
for(let f=fFoot;f<=1.0;f+=0.01){fHead=f;if(postPt(f)[1]>=yTiller)break;}
}
const NS=22;
const fAt=k=>fFoot+(fHead-fFoot)*k / NS;
const frame=f=>{
const a=postPt(Math.max(fFoot,f-0.01)),b=postPt(f+0.01);
const tx=b[0]-a[0],ty=b[1]-a[1],m=Math.hypot(tx,ty)||1;
return{p:postPt(f),tx:tx / m,ty:ty / m,nx:1,ny:0};
};
const chordAt=f=>{
const q=Math.max(0,Math.min(1,(f-fFoot) / (1-fFoot)));
return chordF+(chordH-chordF)*q;
};
const loft=(f0,f1,c0,c1,hw,n)=>{
const secs=[];
for(let k=0;k<=n;k++){
const f=f0+(f1-f0)*k / n,F=frame(f),c=chordAt(f);
const a0=F.p[0]+F.nx*c*c0,a1=F.p[1]+F.ny*c*c0;
const b0=F.p[0]+F.nx*c*c1,b1=F.p[1]+F.ny*c*c1;
secs.push([[a0,a1,-hw],[b0,b1,-hw],[b0,b1,hw],[a0,a1,hw]]);
}
const tri=[];
const quad=(A,B,C,D)=>tri.push(A,B,C,A,C,D);
for(let k=0;k<n;k++){
const s0=secs[k],s1=secs[k+1];
for(let e=0;e<4;e++){
const g=(e+1)%4;
quad(s0[e],s1[e],s1[g],s0[g]);
}
}
const s0=secs[0],s1=secs[n];
quad(s0[0],s0[3],s0[2],s0[1]);
quad(s1[0],s1[1],s1[2],s1[3]);
const flat=[];for(const q of tri)flat.push(q[0],q[1],q[2]);
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(flat,3));
g.computeVertexNormals();
return g;
};
const oak=tone=>new THREE.MeshStandardMaterial({
color:timber.color.clone().multiplyScalar(tone),roughness:0.88});
const iron=new THREE.MeshStandardMaterial({color:0x2b2622,roughness:0.62,metalness:0.35});
const hwS=sided*0.75;
const stockC=Math.min(0.30,chordF*0.55);
const pieces=[];
let cAcc=stockC;
pieces.push({c0:0,c1:stockC / chordF,hw:hwS,tone:0.92,nm:'rudder-stock'});
const nBack=Math.max(1,Math.round((chordF-stockC) / 0.28));
for(let i=0;i<nBack;i++){
const cw=(chordF-stockC) / nBack;
pieces.push({c0:(cAcc+0.012) / chordF,c1:(cAcc+cw) / chordF,
hw:hwS*(0.62-0.14*i / Math.max(1,nBack-1)),
tone:1.0+0.10*((i*3)%2),nm:'rudder-plank'});
cAcc+=cw;
}
for(const pc of pieces){
const top=pc.nm==='rudder-stock'?fHead:Math.min(fHead,1.0);
add(new THREE.Mesh(loft(fFoot,top,pc.c0,pc.c1,pc.hw,NS),oak(pc.tone)),pc.nm);
}
const fTop=Math.min(fHead,1.0);
const bandC=yr<1500?0.98:0.66;
const yBot=postPt(fFoot)[1],yTop=postPt(fTop)[1];
const nH=R.hangings||Math.max(2,Math.min(nHang,Math.floor((yTop-yBot) / 0.55)));
const fAtY=yq=>{let best=fFoot;for(let f=fFoot;f<=fTop;f+=0.005){best=f;if(postPt(f)[1]>=yq)break;}return best;};
for(let i=0;i<nH;i++){
const yq=yBot+(yTop-yBot)*(0.10+0.80*i / Math.max(1,nH-1));
const f=fAtY(yq);
const df=0.012;
add(new THREE.Mesh(loft(f-df,f+df,0,bandC,hwS+0.012,2),iron),'rudder-band');
const F=frame(f);
const kn=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.22,10),iron);
kn.position.set(F.p[0]-t*0.15,F.p[1],0);
kn.rotation.z=-Math.atan2(F.tx,F.ty);
add(kn,'rudder-pintle');
for(const sg of[-1,1]){
const pl=new THREE.Mesh(new THREE.BoxGeometry(0.35,0.07,0.012),iron);
pl.position.set(F.p[0]-t-0.16,F.p[1]-0.14,sg*(sided+0.006));
pl.rotation.z=-Math.atan2(F.tx,F.ty)*0.15;
add(pl,'rudder-gudgeon');
}
}
if(castle){
const Fh=frame(fHead-0.02);
const xHead=Fh.p[0]+Fh.nx*chordH*0.45,yHead=yTiller;
const uEnd=R.tillerAtU||((S.windlass&&S.windlass.atU)?S.windlass.atU+0.03:0.85);
const xEnd=(uEnd-0.5)*S.lwl+H.rake(uEnd);
const len=xHead-xEnd;
const tg=new THREE.BoxGeometry(len,0.13,0.13);
const pa=tg.attributes.position;
for(let i=0;i<pa.count;i++){
const q=(pa.getX(i)+len / 2) / len;
pa.setY(i,pa.getY(i)*(0.62+0.38*q));pa.setZ(i,pa.getZ(i)*(0.62+0.38*q));
}
tg.computeVertexNormals();
const tl=new THREE.Mesh(tg,oak(1.06));
tl.position.set(xEnd+len / 2,yHead,0);
add(tl,'rudder-tiller');
}
}
const BODIES=new WeakMap();
function bodyTable(S){
const T=S.bodies;
if(!T)return null;
if(BODIES.has(T))return BODIES.get(T);
const FT=0.3048,f=v=>v[0]+v[1] / 12,lpp=f(T.lppFt),R=T.upperSweepFt,halfB=f(T.fore.mainHalfFt[0]),NH=240,HM=56;
const secs=[];
for(const[B,aft]of[[T.fore,0],[T.aft,1]])for(let i=0;i<B.timbers.length;i++){
const raw=[[0,0.75]];
B.diagonal.forEach((D,k)=>{
const L=B.diagonalsFt[k][i];if(!L)return;
const hu=f(D.up),dx=D.base?f(D.base):halfB,dy=D.base?-hu:f(D.side)-hu,n=Math.hypot(dx,dy);
raw.push([hu+dy*f(L) / n,dx*f(L) / n]);
});
const M=f(B.mainHalfFt[i]),t=f(B.topTimberHalfFt[i]),ub=f(B.upperBreadthFt[i]),tt=f(B.topTimberFt[i]);
const ts=B.topsideFt[i]?f(B.topsideFt[i]):tt+3,th=f(B.topsideHalfFt[i]);
raw.push([f(B.lowerBreadthFt[i]),M],[ub,M]);
if(M-t>1.5)raw.push([ub+5,M-(R-Math.sqrt(R*R-25))]);
raw.push([tt,t],[ts,th]);
const pts=raw.map(([u,r])=>({u,r})).sort((a,b)=>a.u-b.u).filter((p,k,a)=>!k||p.u-a[k-1].u>0.05);
const p=pchip(pts),m=(th-t) / (ts-tt),hs=[];
for(let k=0;k<=NH;k++){const h=HM*k / NH;hs.push(h>ts?th+m*(h-ts):p(h));}
secs.push({name:B.timbers[i],u:aft?1-f(B.stationFt[i]) / lpp:f(B.stationFt[i]) / lpp,hs,pts,top:ts});
}
secs.sort((a,b)=>a.u-b.u);
const n=secs.length,WING=f(T.aft.lowerBreadthFt[T.aft.timbers.length-1])+0.75,X=secs.map(s=>s.u),du=X.slice(1).map((x,i)=>x-X[i]);
const rows=[];
for(let k=0;k<=NH;k++){
const y=secs.map(s=>s.hs[k]),d=du.map((w,i)=>(y[i+1]-y[i]) / w),m=[d[0]];
for(let i=1;i<n-1;i++)m.push(d[i-1]*d[i]<=0?0:(2*du[i]+du[i-1]+du[i]+2*du[i-1]) / ((2*du[i]+du[i-1]) / d[i-1]+(du[i]+2*du[i-1]) / d[i]));
m.push(d[n-2]);
rows.push({y,m,p:Math.max(0.22,Math.min(1,d[0]*X[0] / Math.max(0.2,y[0])))});
}
const at=(k,u)=>{
const{y,m,p}=rows[k];
if(u<=X[0])return y[0]*Math.pow(Math.max(0,u) / X[0],p);
if(u>=X[n-1]){
const t=Math.min(1,(u-X[n-1]) / (1-X[n-1])),h=HM*k / NH,on=Math.max(0.4,y[n-1]+m[n-1]*(u-X[n-1]));
const tuck=Math.sqrt(Math.max(0,Math.min(1,(h-(WING-8)) / 8))),end=0.4+(Math.max(0.4,y[n-1]+m[n-1]*(1-X[n-1]))-0.4)*tuck;
return on+(end-Math.max(0.4,y[n-1]+m[n-1]*(1-X[n-1])))*t*t;
}
let i=0;while(u>X[i+1])i++;
const t=(u-X[i]) / du[i],t2=t*t,t3=t2*t;
return(2*t3-3*t2+1)*y[i]+(t3-2*t2+t)*du[i]*m[i]+(-2*t3+3*t2)*y[i+1]+(t3-t2)*du[i]*m[i+1];
};
const half=(u,h)=>{
const q=Math.max(0,Math.min(NH-1e-6,h / HM*NH)),k=Math.floor(q),w=q-k;
return FT*((1-w)*at(k,u)+w*at(k+1,u));
};
const W=S.sheerTable&&S.sheerTable.waterlineOverRabbetFt,wl=W?f(W):f(T.fore.topTimberFt[0])-S.freeboard / FT;
const out={secs,half:(u,y)=>half(u,y>=0?wl+y / FT:wl*(1+y / S.draught)),wl,foreU:X[0]};
BODIES.set(T,out);
return out;
}
function surfacePoint(S,H,u,v){
const L=S.lwl;
const b=Math.max(H.halfB*H.wl(u),
0.4*0.055*S.beam / 2*Math.max(0,1-u / 0.05));
const t=S.draught*H.keel(u);
const deckHalf=b*(1-H.tumble(u));
const fb=H.sheer(u);
const flared=S.section&&S.section.form==='flared';
const sec=flared?sectionAt(S,H.section,u):null;
const flaredY=(h,v)=>{
const D=t+fb,F=sec.F,n=sec.n;
const hf=Math.max(0,Math.min(1,h / D));
const s=Math.min(1,v / 0.02);
return b*(F*s+(1-F)*Math.pow(Math.max(0,1-Math.pow(1-hf,n)),1 / n));
};
let y,z,rakeF=0;
if(v<=0.62){
const k=v / 0.62;
z=-t*(1-k);
const yy=Math.pow(Math.max(0,1-Math.pow(1-k,H.nExp)),1 / H.nExp);
y=flared?flaredY(z+t,v):b*yy;
}else{
const k=(v-0.62) / 0.38;
z=fb*k;
rakeF=k;
y=flared?flaredY(z+t,v):b+(deckHalf-b)*Math.pow(k,0.9);
if(S.transom){
const runStart=1-S.run;
if(u>runStart){
const t=(u-runStart) / S.run;
y+=(S.beam / 2)*S.transom*t*t*Math.pow(k,0.75);
}
}
if(S.bowFlare){
const span=Math.max(S.forefoot,0.18);
if(u<span){
const kb=(span-u) / span;
y+=(S.beam / 2)*S.bowFlare*Math.pow(kb,1.7)*Math.pow(k,1.3);
}
}
if(S.sternRound){
const runStart=1-S.run;
if(u>runStart){
const t=(u-runStart) / S.run;
y*=1-S.sternRound*Math.pow(t,2.0)*Math.pow(k,1.5);
}
}
}
if(H.straightPost&&u>1-S.run&&fb>0)rakeF=z / fb;
const BT=bodyTable(S);
if(BT){const w=1-Math.min(1,v / 0.005);
y=Math.hypot(BT.half(Math.max(0,Math.min(1,u)),z)*(1-w*w),v>0?0.4*0.055*S.beam / 2*Math.max(0,1-u / 0.05):0);}
if(H.stemLine&&u<S.forefoot){
const k=(S.forefoot-u) / S.forefoot;
return[(u-0.5)*L+(H.stemLine.at(z)[0]+L / 2)*k*k,z,y];
}
return[(u-0.5)*L+H.rake(u)*rakeF,z,y];
}
function buildHullGeometry(S,NU=120,NV=34){
const H=hullSurface(S);
const pos=[],nor=[],uvs=[],idx=[];
const pointAt=(u,v)=>surfacePoint(S,H,u,v);
const US=hullStations(S,NU);
const brks=S.sternSteps?S.sternSteps.steps.map(st=>st.u[0]).filter(b=>b>0&&b<1):[];
const nearBrk=u=>{for(const b of brks)if(Math.abs(u-b)<1e-4)return b;return null;};
for(let i=0;i<US.length;i++){
const u=US[i];
for(let j=0;j<=NV;j++){
const v=j / NV;
const[x,z,y]=pointAt(u,v);
pos.push(x,z,y);
uvs.push(u,v);
const e=1 / (NU*2),f=1 / (NV*2);
let uF=Math.min(1,u+e),uB=Math.max(0,u-e);
const bk=nearBrk(u);
if(bk!==null){if(u<=bk)uF=u;else uB=u;}
const a=pointAt(uF,v),a2=pointAt(uB,v);
const c=pointAt(u,Math.min(1,v+f)),c2=pointAt(u,Math.max(0,v-f));
const du=[a[0]-a2[0],a[1]-a2[1],a[2]-a2[2]];
const dv=[c[0]-c2[0],c[1]-c2[1],c[2]-c2[2]];
let nx=du[1]*dv[2]-du[2]*dv[1];
let ny=du[2]*dv[0]-du[0]*dv[2];
let nz=du[0]*dv[1]-du[1]*dv[0];
const ln=Math.hypot(nx,ny,nz)||1;
nor.push(nx / ln,ny / ln,nz / ln);
}
}
const row=NV+1;
const risers=[];
for(let i=0;i<US.length-1;i++)
if(US[i+1]-US[i]<1e-4)
risers.push([i,H.sheer(US[i])>H.sheer(US[i+1])?1:-1]);
const riserAt=new Set(risers.map(r=>r[0]));
for(let i=0;i<US.length-1;i++){
if(riserAt.has(i))continue;
for(let j=0;j<NV;j++){
const a=i*row+j,b=a+row,c=a+1,d=b+1;
idx.push(a,b,c,c,b,d);
}
}
for(const[i,sgn]of risers){
const base=pos.length / 3;
for(const k of[i,i+1])for(let j=0;j<=NV;j++){
const p=k*row+j;
pos.push(pos[p*3],pos[p*3+1],pos[p*3+2]);
nor.push(sgn,0,0);
uvs.push(uvs[p*2],uvs[p*2+1]);
}
const P=k=>[pos[k*3],pos[k*3+1],pos[k*3+2]];
const triNx=(a,b,c)=>{
const A=P(a),B=P(b),C=P(c);
const e1=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],e2=[C[0]-A[0],C[1]-A[1],C[2]-A[2]];
const nx=e1[1]*e2[2]-e1[2]*e2[1],ny=e1[2]*e2[0]-e1[0]*e2[2],nz=e1[0]*e2[1]-e1[1]*e2[0];
return Math.abs(nx)>Math.abs(ny)+Math.abs(nz)?nx:0;
};
const put=(a,b,c,ar,br,cr)=>{
const nx=triNx(a,b,c);
if(nx===0)idx.push(a,b,c);
else if(nx*sgn>0)idx.push(ar,br,cr);
else idx.push(ar,cr,br);
};
for(let j=0;j<NV;j++){
const aS=i*row+j,bS=aS+row,cS=aS+1,dS=bS+1;
const aR=base+j,bR=aR+row,cR=aR+1,dR=bR+1;
put(aS,bS,cS,aR,bR,cR);
put(cS,bS,dS,cR,bR,dR);
}
}
const n0=pos.length / 3;
for(let i=0;i<n0;i++){
pos.push(pos[i*3],pos[i*3+1],-pos[i*3+2]);
nor.push(nor[i*3],nor[i*3+1],-nor[i*3+2]);
uvs.push(uvs[i*2],uvs[i*2+1]);
}
const m=idx.length;
for(let i=0;i<m;i+=3){
idx.push(idx[i]+n0,idx[i+2]+n0,idx[i+1]+n0);
}
for(const end of[0,1]){
const nx=end===0?-1:1;
const base=pos.length / 3;
for(let j=0;j<=NV;j++){
const[x,z,y]=pointAt(end,j / NV);
pos.push(x,z,y);nor.push(nx,0,0);uvs.push(end,j / NV);
pos.push(x,z,-y);nor.push(nx,0,0);uvs.push(end,j / NV);
}
for(let j=0;j<NV;j++){
const a=base+j*2;
if(end===0)idx.push(a,a+2,a+1,a+1,a+2,a+3);
else idx.push(a,a+1,a+2,a+2,a+1,a+3);
}
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
g.setIndex(idx);
return g;
}
const DECK_COVERINGS={
teak:{mode:1,col:0x8a7250,plankW:0.09,buttL:2.4,
name:'Weather deck — laid teak'},
hinoki:{mode:1,col:0xb3a17c,plankW:0.127,buttL:7.0,
name:'Weather deck — laid hinoki'},
pine:{mode:1,col:0xc0ad84,plankW:0.127,buttL:6.5,
name:'Weather deck — laid pine'},
wood:{mode:1,col:0xa08a66,plankW:0.15,buttL:6.5,
name:'Weather deck — laid planking'},
steel:{mode:2,col:0x494e54,plankW:0,buttL:1,
name:'Weather deck — painted steel'},
bare:{mode:0,col:0xa08a66,plankW:0,buttL:1,
name:'Deck — bare timber'},
};
function capstanStations(S){
const C=S.capstan;
if(!C||C.form==='spill')return[];
const B=S.beam,clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
const list=C.stations&&C.stations.length?C.stations
:[{atU:C.atU!=null?C.atU:0.62,classStation:C.atU==null}];
return list.map(st=>({
name:st.name||null,what:st.what||null,u:st.atU,classStation:!!st.classStation,
D:st.drumDiaM||C.drumDiaM||clampN(B*0.11,0.95,1.55),
bars:st.bars||C.bars||6,
}));
}
function deckCovering(S){
const rec=S.deck&&S.deck.covering;
if(rec&&DECK_COVERINGS[rec])
return Object.assign({kind:rec,recorded:true,
run:S.deck.plankRun==='athwart'?1:0,
what:DECK_COVERINGS[rec].name.replace('Weather deck — ','The covering is ')
+', from the record. '+(S.deck.provenance||'')},DECK_COVERINGS[rec]);
const heurSteel=(S.build==='steel'||S.build==='iron')
&&(S.deckSteel!==undefined?S.deckSteel:!!(S.flightDeck||S.containers));
const kind=heurSteel?'steel':S.deckLaid===false?'bare':'wood';
return Object.assign({kind,recorded:false,
what:'INFERRED — no recorded covering: '+(heurSteel
?'a working steel motor ship’s weather deck is bare painted plate.'
:kind==='bare'?'this hull carries no laid deck at all.'
:'a planked ship’s weather deck is laid fore-and-aft. Plank dimensions are '
+'class defaults, below what the sources can resolve.')},DECK_COVERINGS[kind]);
}
function buildDeckGeometry(S,NU=120){
const H=hullSurface(S);
const pos=[],nor=[],uvs=[],idx=[];
const US=hullStations(S,NU);
for(let i=0;i<US.length;i++){
const u=US[i];
const edge=deckEdge(S,H,u);
const b=edge[2],fb=edge[1],x=edge[0];
for(let j=0;j<=8;j++){
const k=j / 8;
const y=b*(1-2*k);
const camber=Math.cos((k-0.5)*Math.PI)*b*0.035;
pos.push(x,fb+camber,y);
nor.push(0,1,0);
uvs.push(u,k);
}
}
for(let i=0;i<US.length-1;i++){
if(US[i+1]-US[i]<1e-4)continue;
for(let j=0;j<8;j++){
const a=i*9+j,b=a+9,c=a+1,d=b+1;
idx.push(a,b,c,c,b,d);
}
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
g.setIndex(idx);
return g;
}
function buildOpenHullGeometry(S,NU=96,which){
const H=hullSurface(S);
const tw=S.build==='dugout'?Math.max(0.03,S.beam*0.045)
:Math.max(0.02,S.beam*0.020);
const tb=S.build==='dugout'?tw*1.8
:Math.max(0.04,S.draught*0.06);
const NV=7;
const K=NV+3;
const pos=[],idx=[];
const US=hullStations(S,NU);
const wantRim=which!=='cavity',wantCav=which!=='rim';
const eligible=u=>u>0.05&&u<0.95
&&S.draught*H.keel(u)>tb*1.4
&&surfacePoint(S,H,u,1)[2]-tw>0.01;
let i0=-1,i1=-1;
for(let i=0;i<US.length;i++)
if(eligible(US[i])){if(i0<0)i0=i;i1=i;}
if(i0<0||i1-i0<4)
return wantRim?buildDeckGeometry(S,NU):new THREE.BufferGeometry();
const section=i=>{
const u=US[i];
const s=(i-i0) / (i1-i0);
const ss=t=>{const c=Math.min(1,Math.max(0,t / 0.12));return c*c*(3-2*c);};
const a=ss(s)*ss(1-s);
const t=S.draught*H.keel(u);
const vF=0.62*tb / t;
const edge=surfacePoint(S,H,u,1);
const yiTop=Math.max(0,edge[2]-tw);
const open=[];
for(let j=0;j<=NV;j++){
const p=surfacePoint(S,H,u,1-(1-vF)*j / NV);
open.push([p[0],p[1],Math.max(0,p[2]-tw)]);
}
const fl=open[NV];
open.push([fl[0],fl[1],fl[2]*0.5],[fl[0],fl[1],0]);
const out=[];
for(let k=0;k<K;k++){
const cz=yiTop*(1-k / (K-1));
out.push([edge[0]+(open[k][0]-edge[0])*a,
edge[1]+(open[k][1]-edge[1])*a,
cz+(open[k][2]-cz)*a]);
}
out.rimInner=yiTop;out.edge=edge;
return out;
};
const quad=(sgn,a,b,c,d)=>{
if(sgn>0)idx.push(a,b,c,c,b,d);else idx.push(a,c,b,b,c,d);
};
for(const sgn of[1,-1]){
if(wantRim){
const base=pos.length / 3;
for(let i=0;i<US.length;i++){
const e=surfacePoint(S,H,US[i],1);
const inner=(i>=i0&&i<=i1)?Math.max(0,e[2]-tw):0;
pos.push(e[0],e[1],sgn*e[2],e[0],e[1],sgn*inner);
}
for(let i=0;i<US.length-1;i++){
if(US[i+1]-US[i]<1e-4)continue;
const a=base+i*2;
quad(sgn,a,a+2,a+1,a+3);
}
}
if(wantCav){
const cav=pos.length / 3;
for(let i=i0;i<=i1;i++){
const row=section(i);
for(const p of row)pos.push(p[0],p[1],sgn*p[2]);
}
for(let i=0;i<i1-i0;i++){
if(US[i0+i+1]-US[i0+i]<1e-4)continue;
for(let k=0;k<K-1;k++){
const a=cav+i*K+k;
quad(sgn,a,a+K,a+1,a+K+1);
}
}
}
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);
g.computeVertexNormals();
return g;
}
function buildSternTerraces(S,group,hullMat){
if(!S.sternSteps)return;
const H=hullSurface(S);
const g=new THREE.Group();
const E=1e-5,TH=0.15;
const capH=S.capM||0.2;
const steel=hex=>new ShipMaterial({
vertexShader:SHADERS['STEEL_VERT.vert'],fragmentShader:SHADERS['STEEL_FRAG.frag'],
side:THREE.DoubleSide,
uniforms:{ ...SHIP_LIGHT,
uCol:{value:new THREE.Color(hex)}}});
const white=steel(S.topside||'#e4e2dc');
const capMat=steel('#4a5057');
const cover=deckCovering(S);
const tread=cover.recorded&&cover.mode===1?steel(cover.col):white;
const glassMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.60,
side:THREE.DoubleSide});
const gLo=new THREE.Color(0x272e35),gHi=new THREE.Color(0x4a545d);
const glassQuad=(x,z0,z1,y0,y1)=>{
const gg=new THREE.BufferGeometry();
gg.setAttribute('position',new THREE.Float32BufferAttribute(
[x,y0,z0,x,y0,z1,x,y1,z1,x,y1,z0],3));
gg.setAttribute('color',new THREE.Float32BufferAttribute(
[gLo.r,gLo.g,gLo.b,gLo.r,gLo.g,gLo.b,
gHi.r,gHi.g,gHi.b,gHi.r,gHi.g,gHi.b],3));
gg.setIndex([0,1,2,0,2,3]);gg.computeVertexNormals();
return new THREE.Mesh(gg,glassMat);
};
const loft=(secs,mat,wrap,ends)=>{
const pos=[],idx=[];
const P=secs[0].length;
for(const sec of secs)for(const p of sec)pos.push(p[0],p[1],p[2]);
for(let i=0;i<secs.length-1;i++)
for(let f=0;f<(wrap?P:P-1);f++){
const c=(f+1)%P;
idx.push(i*P+f,(i+1)*P+f,i*P+c,
i*P+c,(i+1)*P+f,(i+1)*P+c);
}
if(ends){
const l=(secs.length-1)*P;
idx.push(0,1,2,0,2,3,l,l+2,l+1,l,l+3,l+2);
}
const gg=new THREE.BufferGeometry();
gg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
gg.setIndex(idx);gg.computeVertexNormals();
return new THREE.Mesh(gg,mat);
};
const edgeAt=u=>surfacePoint(S,H,u,1);
for(let si=0;si<S.sternSteps.steps.length;si++){
const st=S.sternSteps.steps[si];
const u0=st.u[0]+E,u1=st.u[1]-E;
const N=Math.max(2,Math.ceil((u1-u0)*S.lwl / 2));
for(const sgn of[-1,1]){
const wall=[],cap=[];
for(let i=0;i<=N;i++){
const u=u0+(i / N)*(u1-u0);
const p=edgeAt(u);
const x=p[0],fb=p[1],ye=Math.abs(p[2]);
const top=H.stepTop(u);
wall.push([[x,fb-0.3,sgn*(ye-TH)],[x,top-capH,sgn*(ye-TH)],
[x,top-capH,sgn*ye],[x,fb-0.3,sgn*ye]]);
cap.push([[x,top-capH,sgn*(ye-TH-0.02)],[x,top,sgn*(ye-TH-0.02)],
[x,top,sgn*(ye+0.03)],[x,top-capH,sgn*(ye+0.03)]]);
}
g.add(tag(loft(wall,white,true,true),'terrace'));
g.add(tag(loft(cap,capMat,true,true),'terrace'));
}
const b=st.u[0];
const dF=H.sheer(b-E),dA=H.sheer(b+E);
if(dF-dA>0.02){
const eF=edgeAt(b-E),eA=edgeAt(b+E);
const rows=[[],[]];
for(let k=0;k<=8;k++){
const kk=k / 8;
rows[0].push([eF[0],eF[1]+Math.cos((kk-0.5)*Math.PI)*eF[2]*0.035,
eF[2]*(1-2*kk)]);
rows[1].push([eA[0],eA[1]+Math.cos((kk-0.5)*Math.PI)*eA[2]*0.035,
eA[2]*(1-2*kk)]);
}
g.add(tag(loft(rows,white,false,false),'terrace'));
const zwA=Math.abs(eA[2]),zwF=Math.abs(eF[2]);
const crownAt=(z,edgeY,zw)=>edgeY+0.035*zw*Math.cos(z*Math.PI / (2*zw));
if(dF-dA>2.0){
const xg=eA[0]+0.025;
const head=dF-0.45;
const sill=crownAt(0,dA,zwA)+1.0;
const zBand=zwA*0.72;
const doorTag=(m,nm,what)=>tag(m,'terrace',nm,what);
g.add(doorTag(glassQuad(xg,-zBand,-1.55,sill,head),'Terrace glazing',
'The tinted band across the house’s aft face, looking down the terraces. '
+'The delivery photograph reads this wall dark against the white; the pane '
+'arrangement is inferred — the plate’s scale cannot place it.'));
g.add(doorTag(glassQuad(xg,1.55,zBand,sill,head),'Terrace glazing',
'The tinted band across the house’s aft face, looking down the terraces. '
+'The delivery photograph reads this wall dark against the white; the pane '
+'arrangement is inferred — the plate’s scale cannot place it.'));
for(const sgn of[-1,1])
g.add(doorTag(glassQuad(xg,sgn*0.10,sgn*1.45,
crownAt(sgn*0.8,dA,zwA)+0.02,head),
'Terrace doors',
'Glazed doors from the saloon onto the highest terrace, glass to the sill. '
+'Attested by the dark aft face in the delivery photograph; their exact '
+'width is inferred.'));
}else if(dF-dA>0.25){
for(const sgn of[-1,1]){
const zs=sgn*(zwA-1.75);
const yb=crownAt(zs,dA,zwA),yt=crownAt(zs,dF,zwF);
const dl=yt-yb;
const n=Math.max(2,Math.round(dl / 0.19)),rise=dl / n,treadD=0.28;
const flight=new THREE.Group();
for(let j=0;j<n;j++){
const hgt=(yt-j*rise)-yb;
const step=new THREE.Mesh(new THREE.BoxGeometry(treadD,hgt,1.3),tread);
step.position.set(eA[0]+0.02+(j+0.5)*treadD,yb+hgt / 2,zs);
flight.add(step);
}
g.add(tag(flight,'stair','Terrace stair',
cover.recorded&&cover.mode===1
?'Twin flights closing each terrace break, trodden in the deck’s own '
+'recorded covering — a yacht’s flights match the floors they join. '
+'Tread and rise are the builder’s convention; no plate resolves them.'
:undefined));
}
}
}
}
const pT=edgeAt(1-E);
const xT=pT[0],fbT=pT[1],bT=Math.abs(pT[2]),topT=H.stepTop(1);
if(topT!==null&&topT>fbT+0.1){
const secs=[];
for(let k=0;k<=8;k++){
const y=bT*(1-2*k / 8);
secs.push([[xT-TH,fbT-0.3,y],[xT-TH,topT-capH,y],
[xT,topT-capH,y],[xT,fbT-0.3,y]]);
}
g.add(tag(loft(secs,white,true,true),'terrace'));
const capS=[];
for(let k=0;k<=8;k++){
const y=bT*(1-2*k / 8);
capS.push([[xT-TH-0.02,topT-capH,y],[xT-TH-0.02,topT,y],
[xT+0.03,topT,y],[xT+0.03,topT-capH,y]]);
}
g.add(tag(loft(capS,capMat,true,true),'terrace'));
}
group.add(g);
}
const HULL_VERT=SHADERS['HULL_VERT.vert'];
const HULL_FRAG=SHADERS['HULL_FRAG.frag'];
function gaffTopmastOf(mk,lower){
return(mk.rig==='gaff'&&mk.topmast&&mk.truckM!==undefined&&mk.capFrac!==undefined)
?mk.truckM-0.88*lower:lower*0.52;
}
function squareStackOf(mk,lower,whole,S){
{const row=sparRowOf(S,mk);if(row)return{top:FTIN(row.topmastFt),tg:FTIN(row.topgallantFt),from:'sparTable'};}
const MH=mk.mastHeightsM;
const twoPiece=mk.only===2&&MH&&MH.truck===undefined;
if(mk.rig==='square'&&MH&&MH.top>0&&MH.crosstrees>MH.top&&(MH.truck>MH.crosstrees||twoPiece)){
const top=MH.crosstrees-0.88*lower;
return{top,tg:twoPiece?top*0.50:MH.truck-0.88*(lower+top),from:'mastHeightsM'};
}
const W=whole!==undefined?whole:lower;
return{top:W*0.60,tg:W*0.30,from:'steel'};
}
function sparRowOf(S,mk){
const T=S&&S.sparTable,i=T&&S.masts?S.masts.indexOf(mk):-1;
return i>=0&&T.masts[i]?T.masts[i]:null;
}
const FTIN=p=>(p[0]*12+p[1])*0.0254;
const YARD_QUARTERS=[[0,1],[0.25,30 / 31],[0.5,7 / 8],[0.75,7 / 10],[1,3 / 7]];
function alongRows(rows,t){
for(let i=1;i<rows.length;i++)if(t<=rows[i][0]){const[a,ka]=rows[i-1],[b,kb]=rows[i];return ka+(kb-ka)*Math.max(0,Math.min(1,(t-a) / Math.max(1e-6,b-a)));}
return rows[rows.length-1][1];
}
function sparProfile(diaIn,from,head,topmast){
const q=k=>from+(head-from)*k,r=diaIn*0.0254 / 2,hound=topmast?head-0.6*(1-head):head;
const rows=[[0,1],[from,1],[q(0.25),60 / 61],[q(0.5),14 / 15],[q(0.75),6 / 7]];
if(topmast){if(hound>q(0.75))rows.push([hound,13 / 16]);rows.push([head,9 / 13],[1,6 / 11]);}
else rows.push([head,3 / 4],[1,5 / 8]);
return{rows,at:t=>r*alongRows(rows,t)};
}
function mastStepOf(S,mk){
const row=sparRowOf(S,mk);
if(row&&row.step&&S.sheerTable){
const st=row.step;
return hullSurface(S).deck(mk.at)+FTIN(S.sheerTable.waterlineOverRabbetFt)-(st.cuttingDownIn+st.keelsonIn+st.stepIn)*0.0254;
}
if(!S||!S.mastStep||!(S.mastStep.belowDeckM>0)||!mk||!isSteelLength(mk))return 0;
return S.mastStep.belowDeckM;
}
function isSteelLength(mk){
if(mk.rig==='square'&&mk.mastHeightsM&&mk.mastHeightsM.top>0)return false;
if(mk.rig==='lateen'&&mk.lateenTopmast&&mk.lateenTopmast.topOfLower>0&&mk.mastHeightsM&&mk.mastHeightsM.top>0)return false;
if(mk.rig==='gaff'&&mk.topmast&&mk.truckM!==undefined&&mk.capFrac!==undefined)return false;
if(mk.truckWLM!==undefined&&(mk.rig==='pole'||mk.rig==='none'))return false;
if(mk.truckM!==undefined&&mk.rig==='square')return false;
return mk.heightM===undefined;
}
function lowerHeadOf(S,mk,lower){
const stepM=mastStepOf(S,mk);
if(!(stepM>0)||mk.rig!=='square'||!(lower>0))
return{top:0.90,heel:0.88,shroud:0.97,headM:lower*0.10,inPerYd:null,from:'class'};
const ats=(S.masts||[]).map(m2=>m2.at);
const mizzen=ats.length>=3&&mk.at===Math.max(...ats);
const inPerYd=mizzen?4:5;
const headM=(lower+stepM)*inPerYd / 36;
return{top:1-headM / lower,heel:1-1.2*headM / lower,shroud:1-0.85*headM / lower,
headM,inPerYd,from:'steel'};
}
function upperHeadsOf(S,mk,top,tg){
const stepM=mastStepOf(S,mk);
const R=mk.topmastHeadRead;
const read=R?{mast:R.mast,plateName:R.plateName,share:R.share,bound:R.bound,inPerYd:R.inPerYd,
inPerYdBound:R.inPerYdBound,verdict:R.verdict}:null;
if(!(stepM>0)||mk.rig!=='square'||!(top>0))
return{tm:{cross:0.97,heel:0.88,headM:top*0.12,inPerYd:null,from:'class',read},
tg:{hounds:0.95,headM:(tg||0)*0.05,inPerYd:null,from:'class'}};
const ats=(S.masts||[]).map(m2=>m2.at);
const mizzen=ats.length>=3&&mk.at===Math.max(...ats);
const tmRate=mizzen?3.5:4,tmHead=top*tmRate / 36,tgHead=(tg||0)*3.5 / 36;
return{tm:{cross:1-tmHead / top,heel:1-1.2*tmHead / top,headM:tmHead,inPerYd:tmRate,from:'steel',read},
tg:{hounds:tg>0?1-tgHead / tg:0.95,headM:tgHead,inPerYd:3.5,from:'steel'}};
}
function mastLowerOf(mk,steelMain,footY,S){
{const row=sparRowOf(S,mk);if(row)return FTIN(row.lengthFt)-mastStepOf(S,mk);}
if(mk.rig==='square'&&mk.mastHeightsM&&mk.mastHeightsM.top>0)return mk.mastHeightsM.top / 0.90;
if(mk.rig==='lateen'&&mk.lateenTopmast&&mk.lateenTopmast.topOfLower>0&&mk.mastHeightsM&&mk.mastHeightsM.top>0)
return mk.mastHeightsM.top / mk.lateenTopmast.topOfLower;
if(mk.rig==='gaff'&&mk.topmast&&mk.truckM!==undefined&&mk.capFrac!==undefined)
return mk.truckM*mk.capFrac;
if(mk.truckWLM!==undefined&&(mk.rig==='pole'||mk.rig==='none'))
return footY!==undefined?mk.truckWLM-footY:0;
if(mk.truckM!==undefined&&mk.rig==='square'){
const K=mk.only===1?1.0
:mk.only===2?0.88+0.60
:0.88*(1+0.60)+0.30;
return mk.truckM / K;
}
return mk.heightM!==undefined?mk.heightM:(mk.height||0)*steelMain-mastStepOf(S,mk);
}
function buildRig(S,group,mats,FINE,FURLED){
const L=S.lwl,B=S.beam;
const H=hullSurface(S);
const deckAt=u=>H.deck(u);
const deckMax=(uA,uB)=>{
const a=Math.max(0,Math.min(uA,uB)),b=Math.min(1,Math.max(uA,uB));
let m=-Infinity;
for(let k=0;k<=8;k++)m=Math.max(m,deckAt(a+(b-a)*k / 8));
return m;
};
const triA2=(P,Q,R)=>
Math.abs((Q[0]-P[0])*(R[1]-P[1])-(R[0]-P[0])*(Q[1]-P[1])) / 2;
const woodDark=mats.spar,canvas=mats.canvas;
const ropeMat=mats.ropeSolid||woodDark;
const BELAY=FINE?bulwarkFurnitureSpec(S,H):null;
const belayPins=BELAY&&BELAY.pinRail?BELAY.pins.map(p=>Object.assign({used:null,rail:'pin'},p)):[];
const belayed=[];
const leadTo=(list,from,uu,sgn,part,mi,fallback,rail='pin')=>{
let best=null,bd=1e9;
if(belayPins.length){
const xw=(Math.max(0.03,Math.min(0.965,uu))-0.5)*L;
for(const p of belayPins){if(p.sgn!==sgn||p.used||(p.rail||'pin')!==rail)continue;
const d=Math.abs(p.x-xw);if(d<bd){bd=d;best=p;}}
}
if(!best){list.push([from,fallback()]);return null;}
best.used=part;
const head=new THREE.Vector3(best.x,best.y+BELAY.pinH / 2-0.03,best.z);
const R3=q=>[+q.x.toFixed(3),+q.y.toFixed(3),+q.z.toFixed(3)];
const rec={part,mast:mi,side:sideName(sgn),rail:best.rail||'pin',pin:R3(best),head:R3(head),from:R3(from),lead:'direct'};
if(best.foot==='bitts')rec.foot='bitts';
if(best.coil)rec.coil=best.coil;
if(best.thru){const th=new THREE.Vector3(...best.thru);list.push([from,th],[th,head]);rec.lead='through the deck';rec.thru=R3(th);rec.yDeck=best.yDeck;belayed.push(rec);return rec;}
const capHalf=Math.abs(surfacePoint(S,H,best.u,1)[2]);
if(Math.abs(from.z)>capHalf+0.05){
const rc=S.capM?S.capM / 1.6:B*0.016;
const capBase=(()=>{const it=(S.build==='steel'||S.build==='iron')?null:H.islandTop(best.u);return it!==null?it:H.sheer(best.u);})();
const fair=new THREE.Vector3(best.x,capBase+rc*1.6+0.02,sgn*(capHalf-rc*0.35));
list.push([from,fair],[fair,head]);rec.lead='over the cap';rec.fair=R3(fair);
}else list.push([from,head]);
belayed.push(rec);
return rec;
};
const freeOn=(sgn,rail)=>belayPins.some(p=>p.sgn===sgn&&!p.used&&(p.rail||'pin')===rail);
const addBitts=(mi,u,xm,rM)=>{
const M=mastBittsLayout(S,H,mi,xm);
const R=M.R,pins=[],cut=R.scuttle;
for(const P of M.pairs){
const n=Math.max(2,Math.floor((P.half-0.10) / R.pinPitchM)),y=P.yTop-R.crossDeepM / 2+0.03;
for(const sgn of[-1,1])for(let k=0;k<=n;k++){
const z=P.half-0.08-k*R.pinPitchM;
if(z<0.08||Math.abs(z-P.zPost)<R.squareM / 2+0.04)continue;
const free=z>P.zPost||(P.sg>0&&!cut);
const b=Math.min(0.17,(y-0.085-0.13-(P.yDeck+P.camber)) / 2-0.012);
const p={x:P.xCross,y,z:sgn*z,sgn,u,rail:free?'fife':'fife-fore',foot:'bitts',mast:mi,used:null,
coil:{dx:+(P.sg*(R.crossBroadM / 2+0.03)).toFixed(3),b:+b.toFixed(3)}};
if(cut){const f=(P.xCross-M.pairs[0].xCross) / (M.pairs[1].xCross-M.pairs[0].xCross),w=0.5*cut.lenM-0.10;
p.thru=[M.x+(f?w*(1-0.3*k):-w*(1-0.3*k)),M.yWork+0.04,sgn*(M.zScuttle+0.14-0.03*k)];p.yDeck=+P.yDeck.toFixed(3);}
pins.push(p);
}
}
belayPins.push(...pins);
const rec={mast:mi,u,bitts:M,mastR:+rM.toFixed(3),x:+M.x.toFixed(3),pins:pins.map(p=>[p.x,p.y,p.z].map(q=>+q.toFixed(3)))};
BELAY.fifeRails.push(rec);return rec;
};
const addFifeRail=(mi,u,xm,yD,rM)=>{
if(!belayPins.length||!BELAY)return null;
if(S.mastBitts&&S.mastBitts.masts[mi])return addBitts(mi,u,xm,rM);
const FR=S.fifeRail||{},{yPin,pinPitch}=BELAY,postS=0.10;
const yF=yD+(FR.heightM||yPin+0.10);
const zS=rM+(FR.halfM||0.70),xF=xm-rM-(FR.foreM||0.55),xA=xm+rM+(FR.aftM||0.85);
const rails=[{a:[xF,yF,-zS],b:[xF,yF,zS]}];
for(const sgn of[-1,1])rails.push({a:[xF,yF,sgn*zS],b:[xA,yF,sgn*zS]});
const posts=[];
for(const sgn of[-1,1]){posts.push([xF,sgn*zS],[xA,sgn*zS]);if(xA-xF>1.4)posts.push([(xF+xA) / 2,sgn*zS]);}
const pins=[];
for(const sgn of[-1,1]){
const x0=xF+postS,x1=xA-postS,np=Math.max(1,Math.floor((x1-x0) / pinPitch));
for(let k=0;k<=np;k++){const xp=x0+(x1-x0)*k / np;
if(posts.some(p=>Math.abs(p[0]-xp)<postS&&p[1]===sgn*zS))continue;
pins.push({x:xp,y:yF+0.05,z:sgn*zS,sgn,u,rail:'fife',mast:mi,used:null});}
}
{const z0=-zS+postS,z1=zS-postS,np=Math.max(1,Math.floor((z1-z0) / pinPitch));
for(let k=0;k<=np;k++){const zp=z0+(z1-z0)*k / np;
pins.push({x:xF,y:yF+0.05,z:zp,sgn:zp<0?-1:1,u,rail:'fife-fore',mast:mi,used:null});}}
belayPins.push(...pins);
const R3a=a=>a.map(q=>+q.toFixed(3));
const rec={mast:mi,u,x:+xm.toFixed(3),yDeck:+yD.toFixed(3),mastR:+rM.toFixed(3),yRail:+yF.toFixed(3),
halfZ:+zS.toFixed(3),xFore:+xF.toFixed(3),xAft:+xA.toFixed(3),postS,
rails:rails.map(r=>({a:R3a(r.a),b:R3a(r.b)})),posts:posts.map(R3a),pins:pins.map(p=>R3a([p.x,p.y,p.z])),
from:(FR.heightM||FR.foreM||FR.aftM||FR.halfM)?'record: hull.fifeRail'+(FR.provenance?' — '+FR.provenance:'')
:'class: the rail 0.10 m over the pin rail ('+yPin.toFixed(2)+' + 0.10 m over the deck), 0.55 m before the mast and 0.85 m abaft it, 0.70 m off its side; posts 0.10 m square; a pin every '+pinPitch.toFixed(2)+' m'
+(FR.provenance?' — '+FR.provenance:'; no plate of this ship has been read for it')};
BELAY.fifeRails.push(rec);return rec;
};
S.__belay=belayPins.length?{spec:BELAY,belayed,leadTo,addFifeRail}:null;
const railAt=(uu,sgn)=>{
const uc=Math.max(0.03,Math.min(0.965,uu));
const hz=Math.abs(surfacePoint(S,H,uc,1)[2])*0.96;
const dI=FINE&&S.islands?H.topDeck(uc):null;
return new THREE.Vector3((uc-0.5)*L,(dI!==null?dI:deckAt(uc))+B*0.012,sgn*hz);
};
const cyl=(x,y0,y1,r0,r1,mat,tiltZ=0)=>{
const h=y1-y0;
const g=new THREE.CylinderGeometry(r1,r0,h,9,1,true);
const m=new THREE.Mesh(g,mat);
m.position.set(x,y0+h / 2,0);
m.rotation.z=tiltZ;
group.add(tag(m,'mast'));
return m;
};
const TRIM=S.trim!==undefined?S.trim:0.34;
const sails=[],spars=[],mastTops=[],stayMasts=[];
S.masts.forEach((mk,mi)=>{
const u=mk.at;
let nextAt;
S.masts.forEach((m2,j)=>{
if(j!==mi&&m2.at>u+1e-4&&(nextAt===undefined||m2.at<nextAt))nextAt=m2.at;
});
let obstruct=nextAt!==undefined?nextAt:Infinity;
drawnFunnelStations(S).forEach(fu=>{
if(fu>u+1e-4&&fu<obstruct)obstruct=fu;
});
const openAft=obstruct===Infinity;
const gapAft=(Math.min(obstruct,1.04)-u)*L;
const x=(u-0.5)*L+H.rake(u);
let base=deckAt(u);
if(S.mastStep==='house'&&S.decks){
const HT=linerHouse(S);
for(const t of HT.tiers)if(u>=t.uA&&u<=t.uB)base=Math.max(base,t.y1);
}
if(S.doubleHull){
const PL=platformOf(S,H);
if(PL&&x>=PL.x0&&x<=PL.x1)base=Math.max(base,PL.topAt(x));
}
const rakeRad=(mk.rake||0)*Math.PI / 180;
const tanRake=Math.tan(rakeRad);
const mxA=h=>x+tanRake*(h-base);
const steelMain=(S.lwl+S.beam) / 2;
const lower=mastLowerOf(mk,steelMain,base,S);
const stepM=mastStepOf(S,mk);
const LF=lowerHeadOf(S,mk,lower);
const mainLower=S.masts.reduce((mx,m2)=>
Math.max(mx,mastLowerOf(m2,steelMain,deckAt(m2.at),S)),0)
||lower||1;
const isMizzen=mk.at===Math.max(...S.masts.map(m2=>m2.at))&&S.masts.length>=3
&&!S.iron&&S.masts.some(m2=>m2.rig==='square')&&lower<mainLower*0.95
&&(mk.rig==='square'||mk.rig==='gaff'||mk.rig==='lateen');
const mScale=lower / mainLower;
const dScale=[isMizzen?Math.min(mScale,0.60):mScale,
isMizzen?Math.min(mScale,0.70):mScale,
isMizzen?Math.min(mScale,0.70):mScale];
const{top,tg}=squareStackOf(mk,lower,lower+stepM,S),SROW=sparRowOf(S,mk);
const UH=upperHeadsOf(S,mk,top,tg);
const heelOf=si=>si===0?LF.heel:si===1?UH.tm.heel:0.88;
let y=base;
let capY=base;
const mastYards=[];
const mastDiscs=[];
if(FINE&&mk.rig==='square'&&(mk.only?Math.min(mk.only,3):3)>=3&&mk.topmastTop
&&typeof mk.topmastTop.ofFootToHead==='number'&&mk.topmastTop.ofLowerTop>0){
const tmH=base+lower*LF.heel+top,yT=base+mk.topmastTop.ofFootToHead*(tmH-base);
mastDiscs.push({x:mxA(yT),y:yT,r:B*0.20*mk.topmastTop.ofLowerTop,year:S.year||0,mastR:null,name:'Topmast top'});
}
const segHeads=[];
let prevYard=deckMax(u-0.10,u+0.10)+lower*0.13;
let lastYardTop=-Infinity;
let uncrossedAbove=false;
const crossYard=(yy,yardLen,kind,hoist,listName,fracRec,courseRec,hoistRec)=>{
const RATE={course:0.700,topsail:0.625,topgallant:0.600,royal:0.600};
const yRowX=SROW&&!Array.isArray(mk.yards)?SROW.yards[hoist&&typeof hoist==='object'?(hoist.tie>=2?'topgallant':hoist.tie===1?'topsail':'course'):'course']:null;
const slingsD=yRowX?yRowX.in*0.0254:S.iron?yardLen / 50
:yardLen*(RATE[kind]||0.625) / 36;
if(fracRec&&typeof fracRec.onCap==='number')yy=fracRec.onCap+slingsD / 2+0.02;
const setY=yy;
let loweredRec=null;
const readHere=!!(fracRec&&fracRec.from==='record');
const bareRec=(courseRec&&isMizzen&&mk.crossjackSail!==true)
?{mast:mi,sail:false,from:mk.crossjackProvenance?mk.crossjackProvenance.split(':')[0]:'class (r315)'}
:null;
if(FURLED&&hoist&&typeof hoist==='object'&&hoist.tie>=1&&!readHere){
const capBelow=segHeads[hoist.tie-1]!==undefined?segHeads[hoist.tie-1]:-Infinity;
const floor=Math.max(capBelow,lastYardTop);
const yl=floor+slingsD / 2+0.02;
if(isFinite(floor)&&yl<yy){
loweredRec={mast:mi,name:listName||kind,setY:+setY.toFixed(3),onto:lastYardTop>capBelow?'the yard below':'the cap',
floorY:+floor.toFixed(3),tie:hoist.tie,
from:'class (r314): a furled topsail yard is lowered onto its cap; read off Eckersberg\'s 1828 Asow '
+'(main, fore and mizzen topsail yards on their lower caps, rows 1190/1215, 1315/1340, 1260/1283); '
+'applied to every yard that rides a tie over section 1 or higher'};
yy=yl;
}
}
const yg=new THREE.CylinderGeometry(slingsD / 2,slingsD / 2,yardLen,16,8);
const ym=new THREE.Mesh(yg,woodDark);
const yp=yg.attributes.position;
const taperK=t=>S.iron&&!yRowX
?(t<0.5?1.0:1.0-((t-0.5) / 0.5)*0.5)
:alongRows(YARD_QUARTERS,t);
for(let i=0;i<yp.count;i++){
const t=Math.abs(yp.getY(i)) / (yardLen / 2);
const k=taperK(Math.min(1,t));
yp.setX(i,yp.getX(i)*k);yp.setZ(i,yp.getZ(i)*k);
}
yg.computeVertexNormals();
ym.quaternion
.setFromAxisAngle(new THREE.Vector3(0,1,0),TRIM)
.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI / 2));
const mastRs=mastRAt(yy);
const rRoll=FURLED&&!bareRec
?Math.max(0.05,Math.sqrt(((yardLen*0.96)*((setY-prevYard)*0.97)*0.055)
/ (Math.PI*Math.max(yardLen*0.96,0.1))))
:0;
const OFF=mastRs+slingsD / 2;
const nX=-Math.cos(rakeRad),nY=Math.sin(rakeRad);
const dX=Math.sin(rakeRad),dY=Math.cos(rakeRad);
const yX=mxA(yy)+nX*OFF,yY=yy+nY*OFF;
ym.position.set(yX,yY,0);
if(bareRec)ym.userData.bare=Object.assign(bareRec,{y:+yY.toFixed(3)});
const HELD=(S.iron&&hoist==='fixed')?'truss':'parrel';
ym.userData.slung={mastX:+x.toFixed(3),axisX:+mxA(yy).toFixed(3),axisY:+yy.toFixed(3),
off:+OFF.toFixed(3),mastR:+mastRs.toFixed(3),yardR:+(slingsD / 2).toFixed(3),
rollR:+rRoll.toFixed(3),furled:FURLED,rakeDeg:mk.rake||0,side:'fore',
sideFrom:'class: a square yard lies before its mast, held to it by a parrel or a truss, '
+'and the wind abaft the beam presses it onto the pole; the offset is the two radii, '
+'and no plate reads it',
held:HELD,
heldFrom:'class (round 258): the iron hull\'s fixed lower yard on an iron truss, every '
+'hoisting yard and every yard of the wooden rig on a rope parrel; the truss\'s own '
+'throw is not modelled and the yard lies against the pole',
stow:FURLED?{on:'the top of the yard, leaned forward',lean0Deg:20,
clearM:+(0.03+0.06*mastRs).toFixed(3),
stowFrom:'class (round 259): the harbour stow rolls the cloth onto the top of the yard '
+'and trices the bunt up at the slings before the mast; the roll leans forward off '
+'the top by 20°, and by more where the bunt would else stand into the pole; no '
+'plate reads it'}:null};
if(fracRec)ym.userData.yardFrac=Object.assign(fracRec,{y:yY,yPlan:yy});
if(courseRec)ym.userData.courseAt=Object.assign(courseRec,{y:yY,yPlan:yy});
if(hoistRec)ym.userData.hoistAt=Object.assign(hoistRec,{y:yY,yPlan:yy,setY:+setY.toFixed(3)});
if(hoist&&typeof hoist==='object'&&hoist.tie>=1)
ym.userData.lowered=loweredRec?Object.assign(loweredRec,{y:+yY.toFixed(3)})
:{mast:mi,furled:FURLED,lowered:false,tie:hoist.tie,y:+yY.toFixed(3),
why:!FURLED?'set':readHere?'record: the plate reads where this yard hangs':'set at or under its rest'};
group.add(tag(ym,'yard'));
if(S.iron)ym.userData.part={ ...ym.userData.part,
what:'A rolled '+(S.build==='steel'?'steel':'iron')+' tube, parallel '
+'through its middle half and coned to half its slings diameter at the arms. '
+'Cut at length/50 at the slings, length/100 at the arms — the rate the Peking '
+'re-masting cut every steel yard to in 2017, and Great Eastern\'s 1858 iron '
+'lower yard holds at 50.4. An attested rate applied to this spar\'s own '
+'length: the rate is the record\'s, the figure DERIVED from it.'};
spars.push({u,x:ym.position.x,y:yY,half:yardLen / 2,mast:mi,
armX:Math.sin(TRIM)*yardLen / 2,armZ:Math.cos(TRIM)*yardLen / 2});
{
const C=new THREE.Vector3(mxA(yy),yy,0);
const N=new THREE.Vector3(nX,nY,0);
const sT=Math.sin(TRIM),cT=Math.cos(TRIM);
if(HELD==='truss'){
const iron=mats.iron||woodDark;
const rNeck=Math.max(0.02,slingsD*0.22);
const bandR=mastRs+0.015,bandH=Math.max(0.12,slingsD*1.4);
const band=new THREE.Mesh(new THREE.CylinderGeometry(bandR,bandR,bandH,14,1,true),iron);
band.position.copy(C);band.rotation.z=-rakeRad;
group.add(tag(band,'truss','Truss band'));
const neck=new THREE.Mesh(new THREE.CylinderGeometry(rNeck,rNeck,OFF,10),iron);
neck.position.copy(C).addScaledVector(N,OFF / 2);neck.rotation.z=Math.atan2(-nX,nY);
group.add(tag(neck,'truss','Truss goose-neck'));
const ybR=slingsD / 2+0.012,ybH=Math.max(0.15,slingsD*1.6);
const yb=new THREE.Mesh(new THREE.CylinderGeometry(ybR,ybR,ybH,14,1,true),iron);
yb.position.copy(C).addScaledVector(N,OFF);yb.quaternion.copy(ym.quaternion);
group.add(tag(yb,'truss','Truss yard band'));
}else{
const rPar=0.010+B*0.0004,Rp=mastRs+rPar,face=OFF-slingsD / 2;
const arc=[];
for(let a=50;a<=310;a+=20){
const ca=Math.cos(a*Math.PI / 180),sa=Math.sin(a*Math.PI / 180);
arc.push(C.clone().addScaledVector(N,Rp*ca).setZ(Rp*sa));
}
const end=sg=>C.clone().addScaledVector(N,face)
.add(new THREE.Vector3(sT*sg*Rp*0.766,0,cT*sg*Rp*0.766));
const pts=[end(1), ...arc,end(-1)];
const segs=[];for(let i=0;i+1<pts.length;i++)segs.push([pts[i],pts[i+1]]);
const par=ropeMesh(segs,rPar,ropeMat);
if(par)group.add(tag(par,'parrel'));
}
}
const drop=setY-prevYard;
prevYard=setY;
lastYardTop=yY+slingsD / 2+2*rRoll;
mastYards.push({yy:yY,cx:ym.position.x,half:yardLen / 2,drop,hoist,r:slingsD / 2,name:listName||kind,kind,bare:!!bareRec});
if(bareRec){
}else if(FURLED){
const sT2=Math.sin(TRIM),cT2=Math.cos(TRIM),w2=yardLen*0.48;
const onYard=fm=>{fm.userData.onYard={x:+ym.position.x.toFixed(3),y:+yY.toFixed(3),mast:mi};return fm;};
sails.push(onYard(makeFurl(
new THREE.Vector3(ym.position.x-sT2*w2,yY,-cT2*w2),
new THREE.Vector3(ym.position.x+sT2*w2,yY,cT2*w2),
(yardLen*0.96)*(drop*0.97),furlMat(mats),group,{bunt:true,
seat:{dir:new THREE.Vector3(dX,dY,0),fwd:new THREE.Vector3(nX,nY,0),
sparRAt:t=>(slingsD / 2)*taperK(Math.min(1,Math.abs(2*t-1)*0.96)),
lean0:20*Math.PI / 180,clear:0.03+0.06*mastRs,
card:'A square sail is rolled onto the TOP of its yard and the gaskets passed '
+'round both; the bunt, the body of the cloth, is triced up at the slings, on '
+'the yard before the mast.'}})));
}else{
const RF=(mk.reefs&&(mk.reefs[listName||kind]||mk.reefs[kind]))||null;
const rbands=RF&&Array.isArray(RF.bands)?RF.bands.filter(b=>b>0.02&&b<0.98):[];
const sqW=yardLen*0.96,sqH=drop*0.97;
const reef=rbands.length?{bands:rbands,bandM:RF.bandM||0.30,pitchM:RF.pitchM||0.75,
n:Math.max(2,Math.round(sqW / (RF.pitchM||0.75))),tier:listName||kind,mast:mi,
from:'record: masts[].reefs.'+(listName||kind)+(RF.bandM?'':'; the band\'s width the class 0.30 m')+(RF.pitchM?'':'; the points\' pitch the class 0.75 m')}:null;
const sq=makeSail(yX,yY,sqW,sqH,canvas,group,'square',TRIM,reef,mastDiscs);
sq.userData.mastX=x;sq.userData.yardY=yY;
sq.userData.mast=mi;sq.userData.yardR=slingsD / 2;
mastYards[mastYards.length-1].sail=sq;
sails.push(sq);
if(reef){
const ang=Math.PI / 2+TRIM,ca=Math.cos(ang),sa=Math.sin(ang);
const toHull=(lx,ly,lz)=>new THREE.Vector3(yX+lx*ca+lz*sa,yY+ly,-lx*sa+lz*ca);
const R=q=>[+q.x.toFixed(3),+q.y.toFixed(3),+q.z.toFixed(3)];
const surf=sq.userData.surface,tail=0.45,segs=[],eyelets=[],foreEnds=[],aftEnds=[],clothAtTail=[];
for(const at of reef.bands)for(let k=0;k<reef.n;k++){
const u=(k+0.5) / reef.n,sw=Math.sin(k*2.3)*0.04;
const[lx,ly,lz]=surf(u,at),[tx,ty,tz]=surf(u,Math.min(1,at+tail / sqH));
const E=toHull(lx,ly,lz),Ef=toHull(lx,ly,lz-0.012),Ea=toHull(lx,ly,lz+0.012);
const F1=toHull(lx+sw,ly-tail*0.5,(lz+tz) / 2-0.06),F2=toHull(lx+sw*1.6,ty,tz-0.12);
const A1=toHull(lx-sw,ly-tail*0.5,(lz+tz) / 2+0.06),A2=toHull(lx-sw*1.4,ty,tz+0.07);
segs.push([Ef,F1],[F1,F2],[Ea,A1],[A1,A2]);
eyelets.push(R(E));foreEnds.push(R(F2));aftEnds.push(R(A2));clothAtTail.push(R(toHull(tx,ty,tz)));
}
const rp=ropeMesh(segs,0.009+B*0.0002,ropeMat);
if(rp){
rp.userData.reef={mast:mi,tier:reef.tier,bands:reef.bands,n:reef.n,pitchM:reef.pitchM,bandM:reef.bandM,tailM:tail,
eyelets,foreEnds,aftEnds,clothAtTail,from:reef.from,state:'set'};
group.add(tag(rp,'reefPoint',null,PARTS.reefPoint.what+` ${eyelets.length} points on the ${reef.tier}: ${reef.n} across each of ${reef.bands.length} band(s) at ${reef.pitchM.toFixed(2)} m, the tails ${tail} m — ${reef.from}.`));
}
}
}
};
const segs=mk.rig==='lateen'?[]
:(mk.rig==='pole'||mk.rig==='none')?[lower]
:(mk.rig==='crabclaw'||mk.rig==='junk')?[lower]
:mk.rig==='gaff'?(mk.topmast?[lower,gaffTopmastOf(mk,lower)]:[lower])
:[lower,top,tg];
const poleM=segs.reduce((a2,s2)=>a2+s2,0);
let segR;
if(S.iron&&mk.rig!=='lateen'){
const tubeDia=mk.diaM!==undefined?mk.diaM:poleM / 55;
const r0=tubeDia / 2;
const oneTube=mk.rig==='square'&&(S.year||0)>=1890;
segR=segs.map((s2,si2)=>
si2===0?(segs.length>1?{a:r0,b:r0*0.96}
:{a:r0,b:r0*0.38})
:si2===1?(oneTube?{a:r0*0.96,b:r0*0.58}
:{a:r0*0.52,b:r0*0.36})
:{a:r0*0.48,b:r0*0.14});
}else{
segR=segs.map((s2,si2)=>{
const rr=(mk.diaM!==undefined&&si2===0)?mk.diaM / 2
:[B*0.030*dScale[0],B*0.020*dScale[1],
B*0.013*dScale[2]][si2];
if(SROW&&mk.rig==='square'){
const pr=si2===0?sparProfile(SROW.diaIn,0,LF.top)
:si2===1?sparProfile(SROW.topmastIn,lower*(1-LF.heel) / top,UH.tm.cross,true)
:sparProfile(SROW.topgallantIn,top*(1-UH.tm.heel) / tg,UH.tg.hounds,true);
return{a:pr.at(0),b:pr.at(1),prof:pr};
}
return{a:rr,b:rr*0.7};
});
}
const radii=segR.map(s2=>s2.a);
const mastRAt=h=>{
let y0=base;
for(let si=0;si<segs.length;si++){
if(h<=y0+segs[si]||si===segs.length-1){
const t=Math.max(0,Math.min(1,(h-y0) / segs[si]));
if(segR[si].prof)return segR[si].prof.at(t);
return segR[si].a+(segR[si].b-segR[si].a)*t;
}
y0+=segs[si]*heelOf(si);
}
return segR[0].a;
};
const fifeBase=(()=>{const d=hullSurface(S).topDeck(u);return d===null?base:d;})();
if(mk.rig==='square'&&S.__belay)S.__belay.addFifeRail(mi,u,mxA(fifeBase),fifeBase,mastRAt(fifeBase));
segs.forEach((seg,si)=>{
if(mk.only&&si>=mk.only)return;
const mastMat=S.mastLivery==='buff'
?(mats.mastBuff||(mats.mastBuff=new THREE.MeshStandardMaterial(
{color:new THREE.Color(S.buff||0xd8cfbb),roughness:0.60})))
:(typeof S.mastLivery==='string'&&S.mastLivery[0]==='#')
?(mats.mastOwn||(mats.mastOwn=new THREE.MeshStandardMaterial(
{color:new THREE.Color(S.mastLivery),roughness:0.55,metalness:0.15})))
:S.mastLivery
?(si===0?(mats.mastWhite||(mats.mastWhite=new THREE.MeshStandardMaterial(
{color:0xdedad0,roughness:0.58})))
:(mats.mastBlack||(mats.mastBlack=new THREE.MeshStandardMaterial(
{color:0x1e2022,roughness:0.52,metalness:0.20}))))
:S.turrets?(mats.mastGrey||(mats.mastGrey=new THREE.MeshStandardMaterial(
{color:0x5a6067,roughness:0.55,metalness:0.30})))
:woodDark;
const segLen=seg / Math.cos(rakeRad);
const m=cyl(0,y+seg / 2-segLen / 2,y+seg / 2+segLen / 2,
segR[si].a,segR[si].b,mastMat,-rakeRad);
if(segR[si].prof){
const R=segR[si].prof.rows.filter((r,k,A)=>!k||r[0]>A[k-1][0]+1e-4),n=R.length-1;
m.geometry.dispose();m.geometry=new THREE.CylinderGeometry(1,1,segLen,14,n,true);
const a=m.geometry.attributes.position;
for(let i=0;i<a.count;i++){const k=n-Math.round((a.getY(i) / segLen+0.5)*n),j=n-k,rr=segR[si].prof.at(R[j][0]);a.setXYZ(i,a.getX(i)*rr,(R[j][0]-0.5)*segLen,a.getZ(i)*rr);}
m.geometry.computeVertexNormals();
m.userData.sparRow={mi,si};
}
m.position.x=mxA(y+seg / 2);
m.userData.seg={mi,si,footY:y,headY:y+seg,footX:mxA(y),headX:mxA(y+seg),
rakeDeg:mk.rake||0,lengthM:segLen};
if(si===0&&isSteelLength(mk))
m.userData.step=stepM>0
?{belowDeckM:stepM,wholeM:+(lower+stepM).toFixed(3),from:SROW?'record (hull.sparTable)':'record (hull.mastStep)'}
:{belowDeckM:0,wholeM:+lower.toFixed(3),from:'unknown (class fallback): the whole Steel length stands on the deck'};
if(si===0&&mk.rig==='square')
m.userData.head={headM:+LF.headM.toFixed(3),topY:+(y+seg*LF.top).toFixed(3),heelY:+(y+seg*LF.heel).toFixed(3),
inPerYd:LF.inPerYd,from:LF.from==='steel'
?'Steel 1794: '+LF.inPerYd+' in to every yard of the whole mast, heel to head'
:'class: the top at 0.90 and the topmast heel at 0.88 of the span over the deck'};
if(si===1&&mk.rig==='square')
m.userData.head={headM:+UH.tm.headM.toFixed(3),crossY:+(y+seg*UH.tm.cross).toFixed(3),heelY:+(y+seg*UH.tm.heel).toFixed(3),
inPerYd:UH.tm.inPerYd,from:UH.tm.from==='steel'
?'Steel 1794: '+UH.tm.inPerYd+' in to every yard of the topmast; the crosstrees one head under the cap, the topgallant heel 1.2 heads'
:'class: the crosstrees at 0.97 and the topgallant heel at 0.88 of the topmast',
read:UH.tm.read};
if(si===2&&mk.rig==='square')
m.userData.head={headM:+UH.tg.headM.toFixed(3),houndsY:+(y+seg*UH.tg.hounds).toFixed(3),inPerYd:UH.tg.inPerYd,
from:UH.tg.from==='steel'?'Steel 1794: 3 1/2 in to every yard of the topgallant mast, over its hounds'
:'class: the hounds at 0.95 of the topgallant mast'};
if(S.iron)m.userData.part={ ...m.userData.part,
name:mk.wood?'Wooden mast':S.build==='steel'?'Steel mast':'Iron mast',
what:mk.diaM!==undefined
?(mk.wood
?'The one wooden mast on the ship, and it is wooden for a reason: the standard '
+'compass stood near it, and a wrought-iron tube alongside would have pulled '
+'the needle. Her diameter is the record\'s — 2 ft 9 in — and her stays were '
+'hemp where every iron mast carried 7½-inch wire.'
:'A wrought-iron tube, not a tree: two half-round plates butt-riveted, with '
+'iron discs riveted inside for stiffness. The diameter drawn here is the '
+'recorded one — Great Eastern\'s six masts, named Monday to Saturday, are '
+'on the record at 2 ft 9 in to 3 ft 6 in through. The wooden topmast above '
+'the tube is a sending-down spar, and the white-to-black paint joint marks '
+'where the iron ends and the wood begins.')
:(mk.rig==='square'&&(S.year||0)>=1890)
?'A rolled steel tube. Lower mast and topmast are one piece — Preussen\'s record: '
+'all masts and spars of steel tube except the wooden spanker gaff — and only '
+'the topgallant stenge above the doubling steps down and can be struck. No '
+'record of this tube\'s diameter was in reach, so it is DERIVED at pole '
+'length / 55, the proportion Great Eastern\'s attested tubes hold.'
:'A riveted '+(S.build==='steel'?'steel':'iron')+' tube. No record of '
+'its diameter was in reach of this model, so the drawn figure is DERIVED at '
+'pole length / 55, the proportion held by the one attested set of iron tubes '
+'(Great Eastern\'s, 1858). A derived figure, labelled as one.'};
if(FINE&&si===0&&mk.rig==='square'&&!S.iron&&radii[0]*2>0.55&&!mk.oneTree){
const ironHoops=(S.year||0)>=1800;
const rings=[],hoops=[];
const lo=seg*0.14,hi=seg*0.76;
const n=Math.max(4,Math.round((hi-lo) / 2.6));
for(let i=0;i<n;i++){
const t=(lo+(hi-lo)*(i+0.5) / n) / seg;
const rT=segR[0].prof?segR[0].prof.at(t):radii[0]*(1-0.3*t);
const cyy=y+seg*t,cx=mxA(cyy);
if(ironHoops)
rings.push({cx,cy:cyy,r:rT+0.013,h:0.10,tilt:-rakeRad});
else{
rings.push({cx,cy:cyy,r:rT+0.028,h:0.30,tilt:-rakeRad});
for(const sg of[-1,1])
hoops.push({cx:mxA(cyy+sg*0.21),cy:cyy+sg*0.21,
r:rT+0.035,h:0.06,tilt:-rakeRad});
}
}
const rm=ringMesh(rings,ironHoops
?(mats.ironBand||(mats.ironBand=new THREE.MeshStandardMaterial(
{color:0x23262a,roughness:0.45,metalness:0.55})))
:ropeMat);
if(rm)group.add(tag(rm,ironHoops?'mastband':'woolding'));
const hm=ringMesh(hoops,mats.woodPale||woodDark);
if(hm)group.add(tag(hm,'woolding','Woolding hoops'));
}
if(FINE&&si===0&&mk.rig==='junk'&&!S.iron&&radii[0]*2>0.55){
const rings=[];
const lo=seg*0.10,hi=seg*0.86;
const n=Math.max(3,Math.round((hi-lo) / 2.6));
for(let i=0;i<n;i++){
const t=(lo+(hi-lo)*(i+0.5) / n) / seg;
const rT=radii[0]*(1-0.3*t);
rings.push({cx:mxA(y+seg*t),cy:y+seg*t,
r:rT+0.015,h:0.14,tilt:-rakeRad});
}
const rm=ringMesh(rings,mats.ironBand||(mats.ironBand=
new THREE.MeshStandardMaterial(
{color:0x23262a,roughness:0.45,metalness:0.55})));
if(rm)group.add(tag(rm,'mastband','Iron mast straps',
'A great junk\'s mast is compound — no single fir yields a pole a metre through, '
+'so several spars are bound together with flat iron straps, the usual fitting '
+'on a working junk\'s mast. An 1842 Shanghai junk\'s mainmast measured 1.12 m '
+'through a little above the deck, and carried no shrouds or stays at all: the '
+'unstayed pole and its straps take the whole thrust of the sail. Strap spacing '
+'here is derived from the structural interval; the straps themselves are the '
+'record\'s (Needham, Science and Civilisation in China IV:3).'));
}
if(FINE&&mk.rig==='pole'&&mk.crowsNest&&si===0){
const CN=typeof mk.crowsNest==='object'?mk.crowsNest:null;
const nestWhat=CN
?'The lookout station, on the fore side of the foremast about 13 m above the forecastle deck. Fleet and Lee were in Titanic\'s when they sighted the iceberg — without binoculars, the ship\'s glasses having been locked in a cabinet whose key left with an officer reassigned at Southampton.'
:'The lookout station, about two thirds up the foremast. Fleet and Lee were in Titanic\'s when they sighted the iceberg — without binoculars, the ship\'s glasses having been locked in a cabinet whose key left with an officer reassigned at Southampton.';
if(CN){
const rN=CN.foreM / 2,rMast=segR[si].a+(segR[si].b-segR[si].a)*((CN.yM-y) / seg);
const nestMat=(mats.woodPale||woodDark).clone();
nestMat.side=THREE.DoubleSide;
const nx=mxA(CN.yM)-rMast+0.04-rN;
const nest=new THREE.Mesh(new THREE.CylinderGeometry(rN,rN*0.92,CN.heightM,16,1,true),nestMat);
nest.position.set(nx,CN.yM,0);
group.add(tag(nest,'mast',"Crow's nest",nestWhat));
const floor=new THREE.Mesh(new THREE.CircleGeometry(rN*0.92,16),nestMat);
floor.rotation.x=Math.PI / 2;
floor.position.set(nx,CN.yM-CN.heightM*0.46,0);
group.add(tag(floor,'mast',"Crow's nest",nestWhat));
}else{
const nest=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.028,B*0.024,B*0.045,12,1,true),
mats.woodPale||woodDark);
nest.position.set(mxA(y+seg*0.66),y+seg*0.66,0);
group.add(tag(nest,'mast',"Crow's nest",nestWhat));
}
}
const topNone=!!(mk.top&&mk.top.form==='none');
if(FINE&&mk.rig==='square'&&si===0&&(S.year||0)>=1100&&!topNone){
const topR=B*0.20,headR=segR[0].prof?segR[0].prof.at(LF.top):radii[0]*0.7;
const bsk=mk.top&&mk.top.form==='basket'?mk.top:null;
if(bsk){
const pole=bsk.poleAboveRimM!==undefined?bsk.poleAboveRimM:0.55;
const bY=y+seg-pole-bsk.heightM;
const mastRAt=segR[si].a+(segR[si].b-segR[si].a)*((bY-y) / seg);
const bt=buildBasketTop(bsk,mastMat,mats,mastRAt);
bt.position.set(mxA(bY),bY,0);
bt.rotation.z=-rakeRad;
group.add(bt);
if(bsk.cross){
const span=bsk.cross.spanM||0.6,staff=bsk.cross.staffM||0.5;
const th=span*0.12;
const cm=mats.crossPale||(mats.crossPale=new THREE.MeshStandardMaterial(
{color:0xe6e2da,roughness:0.55}));
const cg=new THREE.Group();
const st=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.045,staff,8),mastMat);
st.position.y=staff / 2;
cg.add(st);
const arm=new THREE.Mesh(new THREE.BoxGeometry(span,th,th*0.45),cm);
arm.position.y=staff+span / 2;
cg.add(arm);
const post=new THREE.Mesh(new THREE.BoxGeometry(th,span,th*0.45),cm);
post.position.y=staff+span / 2;
cg.add(post);
const tY=y+seg;
cg.position.set(mxA(tY),tY,0);
cg.rotation.z=-rakeRad;
group.add(tag(cg,'cross'));
}
}else{
const tp=buildTop(topR,mats.woodPale,headR,S.year);
tp.position.set(mxA(y+seg*LF.top),y+seg*LF.top,0);
tp.userData.mast=mi;tp.userData.lowerTop=true;
group.add(tp);
mastDiscs.push({x:mxA(y+seg*LF.top),y:y+seg*LF.top,r:topR,year:S.year||0,mastR:headR,name:'Top'});
}
if(mk.only!==1){
const chH=seg*0.085,chD=radii[0]*2.1,chW=radii[0]*0.5;
const topY=seg*LF.top-topR*0.22;
for(const sz of[-1,1]){
const cg=new THREE.BoxGeometry(chD,chH,chW);
const cp=cg.attributes.position;
for(let i=0;i<cp.count;i++)
if(cp.getY(i)<0)cp.setX(i,cp.getX(i)*0.35);
cg.computeVertexNormals();
const ck=new THREE.Mesh(cg,mastMat);
const hy=topY-chH / 2;
ck.position.set(mxA(y+hy),y+hy,sz*(headR+chW*0.5));
ck.rotation.z=-rakeRad;
group.add(tag(ck,'cheek'));
}
}
}
if(FINE&&mk.rig==='square'&&si===0&&mk.only===1
&&S.year!==undefined&&S.year<1100){
const hR=radii[0]*0.7;
const kg=new THREE.Group();
const blkH=hR*4.2,blkW=hR*3.0,blkD=hR*2.2;
const blk=new THREE.Mesh(new THREE.BoxGeometry(blkD,blkH,blkW),mastMat);
kg.add(blk);
const lip=new THREE.Mesh(
new THREE.BoxGeometry(blkD*1.18,hR*0.7,blkW*1.18),mastMat);
lip.position.y=blkH / 2-hR*0.35;
kg.add(lip);
const slotMat=mats.slotDark||(mats.slotDark=new THREE.MeshStandardMaterial(
{color:0x17120c,roughness:0.95}));
const slot=new THREE.Mesh(
new THREE.BoxGeometry(blkD*1.02,blkH*0.52,hR*0.42),slotMat);
slot.position.y=-hR*0.3;
kg.add(slot);
const pin=new THREE.Mesh(
new THREE.CylinderGeometry(hR*0.26,hR*0.26,blkW*1.12,8),slotMat);
pin.rotation.x=Math.PI / 2;
pin.position.y=-hR*0.3;
kg.add(pin);
const hY=y+seg-blkH / 2;
kg.position.set(mxA(hY),hY,0);
kg.rotation.z=-rakeRad;
group.add(tag(kg,'karchesion'));
}
if(FINE&&si===0&&topNone&&mk.top.masthead==='semi'){
const hR=segR[0].b;
const sg3=new THREE.Group();
const blkH=hR*3.6,blkD=hR*2.8,blkW=hR*2.3;
const cheekW=(blkW-hR*0.5) / 2;
for(const zz of[1,-1]){
const ck=new THREE.Mesh(new THREE.BoxGeometry(blkD,blkH,cheekW),mastMat);
ck.position.z=zz*(hR*0.25+cheekW / 2);
sg3.add(ck);
}
for(const yy of[1,-1]){
const cap=new THREE.Mesh(new THREE.BoxGeometry(blkD,hR*0.55,hR*0.5),mastMat);
cap.position.y=yy*(blkH / 2-hR*0.275);
sg3.add(cap);
}
const slotMat3=mats.slotDark||(mats.slotDark=new THREE.MeshStandardMaterial(
{color:0x17120c,roughness:0.95}));
const shv=new THREE.Mesh(new THREE.CylinderGeometry(blkH*0.30,blkH*0.30,hR*0.46,16),slotMat3);
shv.rotation.x=Math.PI / 2;
sg3.add(shv);
const pin3=new THREE.Mesh(new THREE.CylinderGeometry(hR*0.22,hR*0.22,blkW*1.12,8),slotMat3);
pin3.rotation.x=Math.PI / 2;
sg3.add(pin3);
const hY=y+seg-blkH / 2;
sg3.position.set(mxA(hY),hY,0);
sg3.rotation.z=-rakeRad;
sg3.userData.mast=mi;
sg3.userData.semi={mast:mi,headY:+(y+seg).toFixed(3),blkH:+blkH.toFixed(3),poleR:+hR.toFixed(3),
from:'derived from the pole (r327); the place is the record\'s, the form the tradition\'s'};
group.add(tag(sg3,'semi'));
}
if(FINE&&mk.rig==='junk'&&si===0){
const hR=segR[0].b;
const sg2=new THREE.Group();
const slotMat2=mats.slotDark||(mats.slotDark=new THREE.MeshStandardMaterial(
{color:0x17120c,roughness:0.95}));
for(const zz of[1,-1]){
const slot=new THREE.Mesh(
new THREE.BoxGeometry(hR*3.4,hR*1.5,hR*0.42),slotMat2);
slot.position.z=zz*hR*0.33;
sg2.add(slot);
}
const pin=new THREE.Mesh(
new THREE.CylinderGeometry(hR*0.26,hR*0.26,hR*2.9,8),slotMat2);
pin.rotation.x=Math.PI / 2;
sg2.add(pin);
const hY=y+seg*0.965;
sg2.position.set(mxA(hY),hY,0);
sg2.rotation.z=-rakeRad;
group.add(tag(sg2,'sheave'));
}
if(FINE&&S.corbis&&si===0&&lower===mainLower){
const wicker=mats.wicker||(mats.wicker=new THREE.MeshStandardMaterial(
{color:0x8a7148,roughness:0.92,side:THREE.DoubleSide}));
const cb=new THREE.Group();
const bk=new THREE.Mesh(
new THREE.CylinderGeometry(0.34,0.25,0.52,12,1,true),wicker);
const bt=new THREE.Mesh(new THREE.CircleGeometry(0.25,12),wicker);
bt.rotation.x=-Math.PI / 2;bt.position.y=-0.26;
bk.add(bt);
const rim=new THREE.Mesh(new THREE.TorusGeometry(0.34,0.03,6,16),wicker);
rim.rotation.x=Math.PI / 2;rim.position.y=0.26;
bk.add(rim);
cb.add(bk);
const hang=radii[0]*0.7+0.42;
const lan=new THREE.Mesh(
new THREE.CylinderGeometry(0.012,0.012,1.0,5),ropeMat);
lan.position.set(0,0.54,-hang*0.5);
lan.rotation.x=-0.96;
cb.add(lan);
cb.position.set(mxA(y+seg*0.94),y+seg*0.94,hang);
group.add(tag(cb,'corbis'));
}
if(mk.rig==='square'&&!mk.yards){
const courseL=mk.courseYardM!==undefined?mk.courseYardM:(lower+stepM)*0.875;
const yRow=SROW?SROW.yards[si===0?'course':si===1?'topsail':'topgallant']:null;
const yardLen=yRow?FTIN(yRow.ft)
:si===0?courseL
:si===1?courseL*0.714
:courseL*0.714*0.667;
const tiers=mk.only||3;
let courseAt=tiers===1?0.90:tiers===2?0.72:0.60;
if(tiers===1&&si===0&&mk.sail&&mk.sail.areaM2){
const areaM2=mk.sail.areaM2+(mk.sail.bonnetsM2||[]).reduce((a2,b2)=>a2+b2,0);
const depth=areaM2 / (yardLen*0.96);
courseAt=Math.min(0.90,(prevYard+depth-y) / seg);
}
let courseRec=null;
if(si===0&&tiers>1){
const rd=(mk.courseRead&&typeof mk.courseRead.ofDeckToTop==='number')?mk.courseRead:null;
if(rd)courseAt=rd.ofDeckToTop*LF.top;
courseRec={mast:mi,base:y,seg,frac:courseAt,topAt:LF.top,from:rd?'record':'class'};
}
let hoistRec=null,hoistY=y+seg*(si===1?UH.tm.heel:0.88);
if(si>=1&&tiers>1&&!Array.isArray(mk.yards)){
const key=si===1?'topmast':'topgallantMast';
const hr=mk.hoistRead&&mk.hoistRead[key];
if(hr&&typeof hr.ofFootToHead==='number')hoistY=base+hr.ofFootToHead*(y+seg-base);
hoistRec={mast:mi,section:key,si,base,head:y+seg,frac:hr&&typeof hr.ofFootToHead==='number'?hr.ofFootToHead:null,
from:hr&&typeof hr.ofFootToHead==='number'?'record':'class'};
}
const secKey=si===1?'topmast':si===2?'topgallantMast':null;
if(secKey&&!FURLED&&Array.isArray(mk.uncrossedAtSea)&&mk.uncrossedAtSea.includes(secKey)){
uncrossedAbove=true;
m.userData.uncrossed={mast:mi,section:secKey,si,from:'record'};
}else
crossYard(si===0?y+seg*courseAt:hoistY,yardLen,
si===0?(isMizzen?'topsail':'course')
:si===1?'topsail':'topgallant',
si>0||tiers===1?{tie:si}
:isMizzen?'fixed':S.iron?'fixed':'jeers',undefined,undefined,courseRec,hoistRec);
}
capY=y+seg;
segHeads[si]=capY;
y+=seg*heelOf(si);
});
if(mk.rig==='square'&&mk.yards){
const T=capY-base;
const PLAN={
course:[0.36,1.000,'course'],
ltop:[0.50,0.93,'topsail'],
utop:[0.62,0.85,'topsail'],
top:[0.55,0.88,'topsail'],
ltg:[0.73,0.73,'topgallant'],
utg:[0.83,0.62,'topgallant'],
tg:[0.76,0.68,'topgallant'],
royal:[0.92,0.50,'royal'],
};
const HOIST={course:'fixed',ltop:'fixed',ltg:'fixed',
top:{tie:1},utop:{tie:1},
tg:{tie:2},utg:{tie:2},royal:{tie:2}};
const courseL=mk.courseYardM!==undefined?mk.courseYardM:(lower+stepM)*0.875;
const fracOf=nm=>(mk.yardFracs&&typeof mk.yardFracs[nm]==='number')?mk.yardFracs[nm]:PLAN[nm][0];
const isRec=nm=>!!(mk.yardFracs&&typeof mk.yardFracs[nm]==='number');
const order=mk.yards.filter(nm=>PLAN[nm]).sort((a,b)=>fracOf(a)-fracOf(b));
const anyRead=order.some(nm=>nm!=='course'&&isRec(nm));
const FIXED_ON={ltop:0,ltg:1};
const placed={};
const lastSec=segHeads.length-1;
if(!anyRead&&lastSec>=1){
const groups={};
order.forEach(nm=>{
if(nm==='course')return;
if(FIXED_ON[nm]!==undefined){
const k=FIXED_ON[nm];
if(k<lastSec)placed[nm]={onCap:segHeads[k],sec:k+1,rule:'fixed on the cap of section '+k};
return;
}
const sc=Math.min(HOIST[nm].tie,lastSec);
(groups[sc]=groups[sc]||[]).push(nm);
});
Object.keys(groups).forEach(k=>{const sc=+k,G=groups[k];
const atrip=segHeads[sc]-0.12*segs[sc],floor=segHeads[sc-1];
G.forEach((nm,i)=>{placed[nm]={atY:floor+(atrip-floor)*(i+1) / G.length,sec:sc,atrip,floor,
rule:G.length===1?'atrip at 0.88 of section '+sc:'section '+sc+' shared by '+G.length+' hoisting yards, '+(i+1)+' of '+G.length+' parts of its run over the cap below'};});
});
}
order.forEach(nm=>{const[,r,kind]=PLAN[nm],f=fracOf(nm),pl=placed[nm];
const rec={name:nm,kind,frac:f,from:isRec(nm)?'record':pl?'section':'plan',
base,T,hoist:HOIST[nm]==='fixed'?'fixed':'tie',mast:mi};
if(pl)Object.assign(rec,{sec:pl.sec,rule:pl.rule,planY:+(base+T*f).toFixed(3)},
pl.onCap!==undefined?{onCap:+pl.onCap.toFixed(3)}:{atrip:+pl.atrip.toFixed(3),floorY:+pl.floor.toFixed(3)});
crossYard(pl&&pl.atY!==undefined?pl.atY:base+T*f,courseL*r,
kind==='course'&&isMizzen?'topsail':kind,HOIST[nm],nm,rec);});
}
if(FINE&&mk.rig==='square'&&mastYards.length){
const mx=mxA;
const sT=Math.sin(TRIM),cT=Math.cos(TRIM);
const V3=(px,py,pz)=>new THREE.Vector3(px,py,pz);
const rail=railAt;
const lifts=[],sheets=[],tacks=[],hals=[],jeers=[];
const clewlines=[],buntlines=[],gearBlocks=[],gearRec={clews:[],bunts:[],tiers:[]};
const upperIdx={1:0,[-1]:0};
const lead=(list,from,uu,sgn,part)=>leadTo(list,from,uu,sgn,part,mi,()=>rail(uu,sgn));
const belaysOf=part=>belayed.filter(b=>b.part===part&&b.mast===mi);
mastYards.forEach((yd,k)=>{
const above=mastYards[k+1];
const hL=above?above.yy
:(uncrossedAbove&&yd.hoist&&typeof yd.hoist==='object'&&segHeads[yd.hoist.tie]!==undefined)?segHeads[yd.hoist.tie]
:Math.min(capY,yd.yy+yd.half*0.9);
for(const sgn of[1,-1])
lifts.push([V3(yd.cx+sgn*sT*yd.half,yd.yy,sgn*cT*yd.half),
V3(mx(hL),hL,0)]);
const fifeHere=S.__belay&&S.__belay.spec.fifeRails.some(f=>f.mast===mi);
const tierName=yd.name||(k===0?'course':((mk.yards||[])[k]||('tier '+k)));
const upper=k>0;
const CG=upper?((mk.upperGear||{})[tierName]||(mk.upperGear||{})[yd.kind]||{}):(mk.courseGear||{});
const gq=upper?((fifeHere&&CG.clewAt)||(fifeHere?0.17:0.45)):(CG.garnetAt||0.45);
const w2=yd.half*(FURLED?gq:0.96);
const clewY=FURLED?yd.yy-0.4:yd.yy-yd.drop*0.97;
const clews={};
for(const sgn of[1,-1]){
const clew=V3(yd.cx+sgn*sT*w2,clewY,sgn*cT*w2);clews[sgn]=clew;
if(k===0){
if(!yd.bare){
lead(sheets,clew,u+0.17,sgn,'sheet');
const HT=mi===0&&S.headTable&&!FURLED?headLayout(S,H):null;
if(HT){const bk=boomkinOf(S,H,HT).tip(sgn),fa=V3(HT.X(HT.dBeak)-0.05,HT.Y(HT.f(S.headTable.planksheerFt))+0.45,sgn*4.0);
tacks.push([clew,bk],[bk,fa]);lead(tacks,fa,u-0.15,sgn,'tack');}
else lead(tacks,clew,u-0.15,sgn,'tack');
}
}else{
const below=mastYards[k-1];
sheets.push([clew,V3(below.cx+sgn*sT*below.half,below.yy,
sgn*cT*below.half)]);
}
}
if(fifeHere&&!yd.bare){
const buntAt=(Array.isArray(CG.buntlineAt)&&CG.buntlineAt.length)?CG.buntlineAt:(k<=1?[0.30,0.65]:[0.40]);
const width=yd.half*2*0.96,height=yd.drop*0.97,half=yd.half;
const sailPt=(sgn,t,v,proud)=>{
const uu=0.5-sgn*t / 2,arch=Math.sin(Math.PI*uu);
const xw=(uu-0.5)*width*(1-0.022*arch*0.55);
const footY=-height+0.085*height*arch,y=footY*v;
const chord=Math.pow(arch,0.72)*(1.0+0.30*Math.cos(Math.PI*(uu-0.40)));
const depth=width*0.115*(0.35+0.65*Math.pow(v,0.75));
const zb=heldBySpar(Math.max(0,chord)*depth+leechBow(uu,v,width),height*v*SQ_HEAD)+proud
+(yd.sail&&yd.sail.userData.drapeAt?yd.sail.userData.drapeAt(uu,v):0);
return V3(yd.cx-xw*sT-zb*cT,yd.yy+y,-xw*cT+zb*sT);
};
const L0=(segHeads[0]!==undefined?segHeads[0]:capY)-base;
const jb=base+L0*(LF.top-0.04);
const topY=base+L0*LF.top;
const topR=B*0.20,topAft=(S.year||0)>=1710?topR*0.70:topR;
const R3=q=>[+q.x.toFixed(3),+q.y.toFixed(3),+q.z.toFixed(3)];
const PROUD=0.14;
const tierRec={k,name:tierName,clews:[],bunts:[],leads:[],clewAt:gq,
clewFrom:upper?(CG.clewAt?'record: masts[].upperGear.'+tierName+'.clewAt':'class: the quarter block at 0.17 of the half-yard')
:(CG.garnetAt?'record: masts[].courseGear.garnetAt':'class: 0.45 of the half-yard'),
buntlineAt:buntAt,
buntlineFrom:Array.isArray(CG.buntlineAt)?'record: masts[].'+(upper?'upperGear.'+tierName:'courseGear')+'.buntlineAt'
:(k<=1?'class: 0.30 and 0.65 of the half-yard':'class: 0.40 of the half-yard'),
overTop:upper&&yd.yy>topY};
const fall=(list,from,sgn,part)=>{
let end=from;
if(tierRec.overTop){
const j=upperIdx[sgn]++;
const RB=V3(mx(topY)+topAft+0.18+0.06*j,topY+0.12,sgn*(0.22+0.07*j));
const LB=V3(RB.x,topY-0.45-0.05*j,RB.z);
list.push([from,RB],[RB,LB]);end=LB;
gearBlocks.push([part+' lead over the top\'s rim',RB],[part+' lead under the top',LB]);
tierRec.leads.push({side:sideName(sgn),part,rim:R3(RB),under:R3(LB)});
}
const rail=freeOn(sgn,'fife')?'fife':'pin';
const rec=leadTo(list,end,u+0.01,sgn,part,mi,()=>end,rail);
if(rec)rec.tier=k;
};
for(const sgn of[1,-1]){
const GB=V3(yd.cx+sgn*sT*gq*half,yd.yy-yd.r-0.05,sgn*cT*gq*half);
const MB=V3(mx(yd.yy),yd.yy-yd.r-0.10,sgn*(mastRAt(yd.yy)+0.15));
const clew=clews[sgn];
if(FURLED)clewlines.push([clew,GB]);
else{let prev=clew;
for(let j=1;j<=4;j++){const t=1+(gq-1)*j / 4,v=1-j / 4;
const p=j<4?sailPt(sgn,t,v,PROUD):GB;clewlines.push([prev,p]);prev=p;}}
clewlines.push([GB,MB]);
fall(clewlines,MB,sgn,'clewline');
gearBlocks.push([upper?'clewline quarter block':'clew garnet block',GB],[upper?'clewline lead':'clew garnet lead',MB]);
tierRec.clews.push({side:sideName(sgn),clew:R3(clew),block:R3(GB),mastBlock:R3(MB)});
buntAt.forEach((f,j)=>{
const TB=upper
?V3(yd.cx+sgn*sT*(0.06+0.05*j)*half,yd.yy-yd.r-0.05,sgn*cT*(0.06+0.05*j)*half)
:V3(mx(jb-0.15*j),jb-0.15*j,sgn*(mastRAt(jb-0.15*j)+0.18+0.10*j));
const tIn=upper?0.06+0.05*j:0.06;
let foot;
if(FURLED){foot=V3(yd.cx+sgn*sT*f*half-cT*0.30,yd.yy+0.30,sgn*cT*f*half+sT*0.30);buntlines.push([foot,TB]);}
else{foot=sailPt(sgn,f,1,PROUD);let prev=foot;
for(let q=1;q<=4;q++){const t=f+(tIn-f)*q / 4,v=1-q / 4;
const p=sailPt(sgn,t,v,PROUD);buntlines.push([prev,p]);prev=p;}
buntlines.push([prev,TB]);}
if(upper){
const MBb=V3(mx(yd.yy),yd.yy-yd.r-0.10-0.06*(j+1),sgn*(mastRAt(yd.yy)+0.15+0.06*(j+1)));
buntlines.push([TB,MBb]);gearBlocks.push(['buntline block',TB],['buntline lead',MBb]);
fall(buntlines,MBb,sgn,'buntline');
tierRec.bunts.push({side:sideName(sgn),at:f,foot:R3(foot),top:R3(TB),mastBlock:R3(MBb)});
}else{
fall(buntlines,TB,sgn,'buntline');
gearBlocks.push(['buntline block',TB]);
tierRec.bunts.push({side:sideName(sgn),at:f,foot:R3(foot),top:R3(TB)});
}
});
}
tierRec.yard={cx:+yd.cx.toFixed(3),yy:+yd.yy.toFixed(3),half:+half.toFixed(3),r:+yd.r.toFixed(3)};
gearRec.tiers.push(tierRec);
if(!upper)Object.assign(gearRec,{mast:mi,state:FURLED?'furled':'set',garnetAt:gq,clews:tierRec.clews,bunts:tierRec.bunts,
garnetFrom:tierRec.clewFrom,buntlineAt:buntAt,buntlineFrom:tierRec.buntlineFrom,
leadFrom:'class: the garnet in under the yard to the mast, the buntlines to blocks under the top, every fall down the mast\'s side abaft the yard to the fife rail; an upper sail\'s lines to blocks under its own yard, in to the mast, over the top\'s after rim and down to the fife rail or, when it is full, the pin rail (r283)',
provenance:CG.provenance||null,upperProvenance:(mk.upperGear&&mk.upperGear.provenance)||null,
yard:tierRec.yard,topBlockY:+jb.toFixed(3),topY:+topY.toFixed(3)});
}
if(yd.hoist&&yd.hoist.tie!==undefined){
const sgn=k%2?1:-1;
const hy=segHeads[yd.hoist.tie]!==undefined?segHeads[yd.hoist.tie]:capY;
const hd=V3(mx(hy),hy,0);
hals.push([V3(yd.cx,yd.yy,0),hd]);
lead(hals,hd,u+0.05+0.015*k,sgn,'halyard');
}else if(yd.hoist==='jeers'&&segHeads[0]!==undefined){
const jb=base+(segHeads[0]-base)*0.86;
const zo=Math.max(0.25,B*0.03);
const dY=deckAt(u)+B*0.012;
for(const sgn of[1,-1]){
const blk=V3(yd.cx+sgn*sT*zo*1.5,yd.yy,sgn*cT*zo*1.5);
jeers.push([V3(mx(jb),jb,sgn*zo),blk]);
leadTo(jeers,blk,u+0.02,sgn,'jeers',mi,()=>V3((u+0.02-0.5)*L,dY,sgn*zo),'fife');
}
}
});
const rr=B*0.0004;
const lm=ropeMesh(lifts,0.012+rr,ropeMat);if(lm)group.add(tag(lm,'lift'));
const belayTag=(m,part)=>{const bl=belaysOf(part);m.userData.belays=bl;
const where=bl.length&&bl.every(b=>b.foot==='bitts')?'in the cross-pieces of the bitts round the mast':bl.every(b=>b.rail==='fife')?'on the fife rail at the mast’s foot':'on the pin rail';
return tag(m,part,null,bl.length?PARTS[part].what+
` Made fast to ${bl.length === 1 ? 'a belaying pin' : bl.length + ' belaying pins'} ${where}`+
`${bl.some(b => b.lead !== 'direct') ? ', led over the cap' : ''}; the fall is coiled on the pin (r277).`:null);};
const sm=ropeMesh(sheets,0.013+rr,ropeMat);if(sm)group.add(belayTag(sm,'sheet'));
const tm=ropeMesh(tacks,0.013+rr,ropeMat);if(tm)group.add(belayTag(tm,'tack'));
const hm=ropeMesh(hals,0.011+rr,ropeMat);if(hm)group.add(belayTag(hm,'halyard'));
const jm2=ropeMesh(jeers,0.015+rr,ropeMat);if(jm2)group.add(belayTag(jm2,'jeers'));
if(clewlines.length||buntlines.length){
const nUp=gearRec.tiers.filter(t=>t.k>0).length,footName=S.mastBitts&&S.mastBitts.masts[mi]?'bitts':'fife rail';
const gearCard=what=>what+(gearRec.provenance?' The course\'s read off a plate of this ship: '+gearRec.provenance.split('. ')[0]+'.':' The course\'s drawn to class figures; no plate of this ship has been read for them.')
+(nUp?(gearRec.upperProvenance?' The '+nUp+' upper sail'+(nUp>1?'s\'':'\'s')+' read off a plate: '+gearRec.upperProvenance.split('. ')[0]+'.':' The upper sails\' drawn to class figures.'):'')
+' The falls come down the mast\'s side abaft the yard to the '+footName+(nUp?', the upper sails\' over the top\'s after rim, and to the bulwark\'s pin rail when no pin is free there':'')+'.';
const cm=ropeMesh(clewlines,0.012+rr,ropeMat);
if(cm){cm.userData.courseGear=gearRec;cm.userData.belays=belaysOf('clewline');
group.add(tag(cm,'clewline',null,gearCard(PARTS.clewline.what)+` ${gearRec.tiers.length} tier(s): ${gearRec.tiers.map(t => t.name).join(', ')}. Made fast to ${cm.userData.belays.length} belaying pins (${cm.userData.belays.filter(b => b.rail === 'fife').length} on the ${footName}); the falls are coiled there.`));}
const bm3=ropeMesh(buntlines,0.011+rr,ropeMat);
if(bm3){bm3.userData.courseGear=gearRec;bm3.userData.belays=belaysOf('buntline');
group.add(tag(bm3,'buntline',null,gearCard(PARTS.buntline.what)+` ${gearRec.tiers.reduce((n, t) => n + t.bunts.length, 0)} buntlines on ${gearRec.tiers.length} tier(s) (${gearRec.tiers.map(t => t.name + ' ' + t.buntlineAt.length + ' a side').join(', ')}), made fast to ${bm3.userData.belays.length} belaying pins (${bm3.userData.belays.filter(b => b.rail === 'fife').length} on the ${footName}); the falls are coiled there.`));}
const rB=(0.14+B*0.004) / 2,lB=0.08+B*0.004;
const Pp=[],Nn=[],Ii=[];let off0=0;
for(const[,p]of gearBlocks){
const gg=new THREE.CapsuleGeometry(rB,lB,2,8);gg.translate(p.x,p.y,p.z);
const pa=gg.attributes.position.array,na=gg.attributes.normal.array,ia=gg.index.array;
for(let q=0;q<pa.length;q++){Pp.push(pa[q]);Nn.push(na[q]);}
for(let q=0;q<ia.length;q++)Ii.push(ia[q]+off0);
off0+=gg.attributes.position.count;
}
const bg=new THREE.BufferGeometry();
bg.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));
bg.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));
bg.setIndex(Ii);
const gbm=new THREE.Mesh(bg,woodDark);
const R3b=q=>[+q.x.toFixed(3),+q.y.toFixed(3),+q.z.toFixed(3)];
gbm.userData.blocks=gearBlocks.map(([role,p])=>({role,at:R3b(p),mast:mi}));
group.add(tag(gbm,'block',null,PARTS.block.what+` ${gearBlocks.length} on this mast for the square sails' gear: on the course a clew garnet block under the yard and its lead at the mast each side and a block under the top for every buntline (r281); on each upper sail a quarter block and a buntline block under its own yard each side, their leads at the mast, and a block over and under the top's after rim for every fall that comes down from above the top (r283).`));
}
}
const segL=segHeads.length?(segs[segHeads.length-1]||0):0;
const truckY=segHeads.length
?segHeads[segHeads.length-1]-segL*0.04
:y+(lower*0.14);
const truckX=mxA(truckY);
if(mk.rig==='square'){
mastTops.push({u,x:truckX,y:truckY,mi,ax:mxA,rAt:mastRAt,base,
eyes:base+lower*LF.shroud,topY:base+lower*LF.top,capY:base+lower,
tmHead:segs.length>=2?base+lower*LF.heel+top*UH.tm.cross:null,
tgHead:segHeads.length>=3?base+lower*LF.heel+top*UH.tm.heel+tg*UH.tg.hounds:null});
stayMasts[mi]={x,ax:mxA,base,T:capY-base};
}
else if(mk.rig==='gaff'&&segs.length)
mastTops.push({u,x:truckX,y:truckY,gaff:true});
if(mk.tripod&&(mk.rig==='none'||mk.rig==='pole')){
const legMat=S.turrets
?(mats.mastGrey||(mats.mastGrey=new THREE.MeshStandardMaterial(
{color:0x5a6067,roughness:0.55,metalness:0.30})))
:woodDark;
const yJoin=base+lower*0.62;
const dirn=mk.tripod===-1?-1:1;
const legRun=dirn*Math.tan((mk.tripodRake!==undefined?mk.tripodRake:26)
*Math.PI / 180)*(lower*0.62);
const spread=Math.min(B*0.13,lower*0.10);
for(const sgn of[1,-1]){
const uFoot=Math.max(0.02,Math.min(0.98,u+legRun / L));
const foot=new THREE.Vector3(x+legRun,deckAt(uFoot)-0.4,sgn*spread);
const head=new THREE.Vector3(x,yJoin,0);
const dir=new THREE.Vector3().subVectors(head,foot);
const len=dir.length();
const leg=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.011,B*0.014,len,8),legMat);
leg.position.copy(foot).addScaledVector(dir,0.5);
leg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
group.add(tag(leg,'mast','Tripod leg',
'One of the two struts that brace the pole. A pole mast on a turbine ship vibrates too much to hold a rangefinder steady, so the fire-control top stands on three legs.'));
}
const stp=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.085,B*0.072,2.1,14),legMat);
stp.position.set(x,yJoin+1.05,0);
group.add(tag(stp,'mast','Spotting top',
'The fire-control position at the masthead: observers here spot the fall of shot and correct the guns. On Dreadnought this mast stood abaft the fore funnel, so at speed the top filled with hot smoke — the famous flaw that her successors inherited for a decade.'));
}
let lateenHead=null;
let crabHead=null;
const lateenMizzen=mk.rig==='square'&&mk.lateenMizzen===true;
if(mk.rig==='lateen'||lateenMizzen){
const mixed=(S.masts||[]).some(m=>m.rig==='square');
const lr=(mixed&&mk.lateenRead&&typeof mk.lateenRead.yardOfMastSpacing==='number')?mk.lateenRead:null;
const d2t=lr?lower*(lr.topAtOfLower||0.90):0;
let spacing=0;
if(lr){
const fwd=(S.masts||[]).filter(m2=>m2.at<mk.at).sort((a2,b2)=>b2.at-a2.at)[0];
spacing=fwd?x-((fwd.at-0.5)*L+H.rake(fwd.at)):0;
}
const yardLen=lr?lr.yardOfMastSpacing*spacing:mixed?lower*1.15:L*mScale;
const th=lr?lr.angleDeg*Math.PI / 180:mixed?0.98:0.785;
const dir=[Math.cos(th),Math.sin(th)];
const sling=[x,base+dir[1]*yardLen / 3];
const heelX=lr?x-lr.heelAheadOfMastSpacing*spacing:x-dir[0]*yardLen / 3;
const heelU=Math.max(0,Math.min(1,heelX / L+0.5));
let lo=0,hi=1;
for(let it=0;it<40;it++){const m=(lo+hi) / 2;if((m-0.5)*L+H.rake(m)<heelX)lo=m;else hi=m;}
const rdHeel=raisedDeckAt(S,H,(lo+hi) / 2);
const heelDeck=Math.max(deckMax(heelU,u),rdHeel?rdHeel.y:-Infinity);
const heel=[heelX,heelDeck+B*0.045];
const heelOn=rdHeel&&rdHeel.y>deckMax(heelU,u)
?{on:rdHeel.what,u:+heelU.toFixed(4),deckY:+rdHeel.y.toFixed(3),from:'r351: the highest deck under the heel'}
:{on:'the hull’s own deck',u:+heelU.toFixed(4),deckY:+deckMax(heelU,u).toFixed(3)};
const peakPt=[heel[0]+dir[0]*yardLen,heel[1]+dir[1]*yardLen];
const ylen=Math.hypot(peakPt[0]-heel[0],peakPt[1]-heel[1]);
const mzD=mixed?(mainLower*0.875*0.700 / 36)*2 / 3:0;
const rYheel=mixed?mzD*0.50:B*0.011,rYpeak=mixed?mzD*0.21:B*0.005;
const rYs=rYheel+(rYpeak-rYheel) / 3;
const tanR=Math.tan(rakeRad);
const mxL=h=>x+tanR*(h-base);
const sAlong=(x-heel[0]+tanR*(heel[1]-base)) / (dir[0]-tanR*dir[1]);
const slingY=heel[1]+dir[1]*sAlong;
const slingX=mxL(slingY);
const headroom=Math.max(0.45,10*rYs);
const hounds=mixed?Math.max(slingY+headroom*0.5,base+lower*0.97):slingY+headroom*0.5;
const mh=lateenMizzen?lower
:mixed?Math.max(slingY+headroom,hounds+headroom*0.5)-base:slingY+headroom-base;
const mRtop=B*0.020*dScale[0],mRbot=B*0.032*dScale[0];
const mastRl=lateenMizzen?mastRAt
:h=>mRbot+(mRtop-mRbot)*Math.max(0,Math.min(1,(h-base) / mh));
const mm=new THREE.Mesh(new THREE.CylinderGeometry(mRtop,mRbot,mh / Math.cos(rakeRad),18),woodDark);
mm.position.set(mxL(base+mh / 2),base+mh / 2,0);
mm.rotation.z=-rakeRad;
if(!lateenMizzen){
group.add(tag(mm,'mast'));
lateenHead={y:base+mh,hounds,x:mxL(hounds),rakeDeg:mk.rake||0};
}
const LT=(!lateenMizzen&&mixed&&mk.lateenTopmast&&mk.lateenTopmast.headOverTop>0
&&mk.lateenTopmast.topOfLower>0&&mk.lateenTopmast.topDiaOfTopHeight>0)?mk.lateenTopmast:null;
if(LT){
const ltY=base+lower*LT.topOfLower;
const ltR=LT.topDiaOfTopHeight*(ltY-base) / 2;
const ltHead=ltY+LT.headOverTop*(ltY-base);
const ltHeel=base+lower*0.88;
const ltRb=mastRl(ltY)*0.62,ltRt=ltRb*0.55;
const tpL=buildTop(ltR,mats.woodPale,mastRl(ltY),S.year);
tpL.position.set(mxL(ltY),ltY,0);
tpL.userData.mast=mi;
tpL.userData.lateenTop={mast:mi,y:+ltY.toFixed(4),base:+base.toFixed(4),r:+ltR.toFixed(4),
head:+ltHead.toFixed(4),heel:+ltHeel.toFixed(4),from:'record'};
group.add(tag(tpL,'top','Mizzen top',
'A small round top at the head of the lateen mizzen. It spreads the shrouds of the mizzen topmast '
+"above it. Read off Hollar's etching of a fluyt (1647)."));
const tmLen=ltHead-ltHeel;
const tmL=new THREE.Mesh(new THREE.CylinderGeometry(ltRt,ltRb,tmLen / Math.cos(rakeRad),12),woodDark);
tmL.position.set(mxL(ltHeel+tmLen / 2),ltHeel+tmLen / 2,0);
tmL.rotation.z=-rakeRad;
tmL.userData.lateenTopmast={mast:mi,heel:+ltHeel.toFixed(4),head:+ltHead.toFixed(4),sail:false};
group.add(tag(tmL,'mast','Mizzen topmast',
'A bare topmast fidded over the lateen mizzen. It crosses no yard and sets no sail; Hollar draws a '
+'pennant staff at its head. Dutch ships of the 1640s often set a small square topsail here; '
+'the fluyt he drew did not.'));
if(FINE){
const lSegs=[],nL=2;
for(let s2=0;s2<nL;s2++){
const f=(s2+1) / (nL+1);
for(const side of[1,-1])
lSegs.push([new THREE.Vector3(mxL(ltY)+(f-0.5)*ltR,ltY+ltR*0.05,side*ltR*0.85),
new THREE.Vector3(mxL(ltHead-tmLen*0.06),ltHead-tmLen*0.06,side*(ltRt*1.6+0.012))]);
}
const lsm=ropeMesh(lSegs,0.012+B*0.0005,ropeMat);
if(lsm){lsm.userData.lateenTopmastShrouds={mast:mi,n:lSegs.length};group.add(tag(lsm,'shroud','Mizzen topmast shrouds'));}
}
}
const ym=new THREE.Mesh(new THREE.CylinderGeometry(rYpeak,rYheel,ylen,14),woodDark);
ym.position.set((heel[0]+peakPt[0]) / 2,(heel[1]+peakPt[1]) / 2,0);
ym.rotation.z=-Math.atan2(peakPt[0]-heel[0],peakPt[1]-heel[1]);
const xStem=-0.455*L;
const along=Math.max(0,Math.min(yardLen*0.5,(xStem-heel[0]) / dir[0]));
const tack=[heel[0]+dir[0]*along,heel[1]+dir[1]*along];
const clewX=tack[0]+yardLen*0.62;
const clewU=Math.max(0,Math.min(1,clewX / L+0.5));
let castleRail=-Infinity;
for(let k=0;k<=8;k++){
const ct=castleTopAt(S,H,Math.max(0,Math.min(1,u+(clewU-u)*k / 8)));
if(ct)castleRail=Math.max(castleRail,ct.y+ct.railH+0.5);
}
const clew=[clewX,Math.max(deckMax(u,clewU)+Math.max(H.sheer(0.5)*0.10,B*0.10),castleRail)];
const SHEET=FURLED?0:TRIM*1.5;
const areaF=S.settee
?triA2(tack,peakPt,clew)*(1-S.settee*0.35)
:triA2(tack,peakPt,clew);
const lenF=Math.hypot(peakPt[0]-tack[0],peakPt[1]-tack[1]);
const rRoll=Math.max(0.05,Math.sqrt((areaF*0.055) / (Math.PI*Math.max(lenF,0.1))));
const OFF=mastRl(slingY)+rYs;
const beside=new THREE.Group();
beside.position.set(0,0,OFF);
group.add(beside);
ym.userData.lateen={
mastX:+x.toFixed(3),slingY:+slingY.toFixed(3),slingX:+slingX.toFixed(3),mastHeadY:+(base+mh).toFixed(3),
rakeDeg:mk.rake||0,mastHeadX:+mxL(base+mh).toFixed(3),
onSquareMast:lateenMizzen,mast:mi,
yardLen:+yardLen.toFixed(3),angleDeg:+(th*180 / Math.PI).toFixed(2),baseY:+base.toFixed(3),
heel:[+heel[0].toFixed(3),+heel[1].toFixed(3)],peak:[+peakPt[0].toFixed(3),+peakPt[1].toFixed(3)],
d2t:lr?+d2t.toFixed(3):null,spacing:lr?+spacing.toFixed(3):null,slingOfD2T:lr?+((slingY-base) / d2t).toFixed(3):null,
yardFrom:lr?'record lateenRead':(mixed?'class: mixed-hull lateen mizzen, read from no plate':'class: lateen main'),
headroom:+headroom.toFixed(3),headroomFrom:'class: ten yard-radii at the sling, not under 0.45 m; no plate reads it',
off:+OFF.toFixed(3),mastR:+mastRl(slingY).toFixed(3),yardR:+rYs.toFixed(3),
rollR:FURLED?+rRoll.toFixed(3):0,furled:FURLED,
side:'port',sideFrom:'class: to leeward of the fleet\'s wind, the side every fore-and-aft cloth is sheeted to; no record names the side',
sheetDeg:+(SHEET*180 / Math.PI).toFixed(1),
stow:FURLED?{on:'the lower side of the yard, leaned outboard of the mast',lean0Deg:20,
clearM:+(0.03+0.06*mastRl(slingY)).toFixed(3),
stowFrom:'class (round 260): the cloth is brailed to the yard aloft and the roll lashed '
+'along it on the sail\'s own side; the roll leans outboard off that side by 20°, and '
+'by more where it would else stand into the pole the yard lies against; no plate '
+'reads it'}:null};
ym.userData.heelOn=heelOn;
beside.add(tag(ym,'yard','Lateen yard'));
{
const rPar=0.010+B*0.0004,Rp=mastRl(slingY)+rPar,zFace=OFF-rYs;
const e1=[Math.cos(rakeRad),-Math.sin(rakeRad)];
const arc=[];
for(let a=50;a<=310;a+=20){
const sa=Math.sin(a*Math.PI / 180),ca=Math.cos(a*Math.PI / 180);
arc.push(new THREE.Vector3(slingX+Rp*sa*e1[0],slingY+Rp*sa*e1[1],Rp*ca));
}
const pts=[new THREE.Vector3(arc[0].x,arc[0].y,zFace), ...arc,
new THREE.Vector3(arc[arc.length-1].x,arc[arc.length-1].y,zFace)];
const segs=[];
for(let i=0;i+1<pts.length;i++)segs.push([pts[i],pts[i+1]]);
const par=ropeMesh(segs,rPar,ropeMat);
if(par)group.add(tag(par,'parrel'));
}
const sheetG=new THREE.Group();
sheetG.position.set(heel[0],heel[1],0);
sheetG.quaternion.setFromAxisAngle(new THREE.Vector3(dir[0],dir[1],0).normalize(),-SHEET);
beside.add(sheetG);
const rel=P=>[P[0]-heel[0],P[1]-heel[1]];
const clewHull=new THREE.Vector3(clew[0]-heel[0],clew[1]-heel[1],0)
.applyQuaternion(sheetG.quaternion).add(new THREE.Vector3(heel[0],heel[1],OFF));
{
const se=deckEdge(S,H,1);
const xAft=se[0],ROOM=0.30,ABAFT=0.60;
const needOut=clewHull.x>xAft-ROOM;
const ctS=castleTopAt(S,H,0.985);
const crown=(S.sternLights||S.gunDecks)?B*0.055+B*0.011:0;
const islT1=H.islandTop(1);
const poopTop=ctS?ctS.y+ctS.railH
:islT1!==null?islT1+((S.sternLights||S.gunDecks)?B*0.055*0.35+B*0.011:0)
:H.sheer(1)+crown;
const rO=Math.max(0.05,rYheel*0.55);
const quarterZ=ctS?ctS.half*0.85:se[2]*0.85;
let lead,outl=null;
if(needOut){
const len=Math.max(1.83,Math.min(2.74,clewHull.x+ABAFT-xAft+0.6));
const xIn=xAft-0.6,xOut=xIn+len,yO=poopTop+rO;
const om=new THREE.Mesh(new THREE.CylinderGeometry(rO*0.8,rO,len,10),woodDark);
om.rotation.z=Math.PI / 2;
om.position.set((xIn+xOut) / 2,yO,quarterZ);
outl={xIn:+xIn.toFixed(3),xOut:+xOut.toFixed(3),y:+yO.toFixed(3),z:+quarterZ.toFixed(3),r:+rO.toFixed(3),
len:+len.toFixed(3),past:+(xOut-xAft).toFixed(3),mast:mi,
lenFrom:'Mainwaring 1644: two or three yards long, as they have occasion to use it; class: long enough to stand 0.6 m abaft the clew',
sideFrom:'class: on the lee quarter, the side the lateen is sheeted to; Mainwaring says only that it stands right out astern'};
om.userData.outlicker=outl;
group.add(tag(om,'outlicker'));
lead={end:new THREE.Vector3(xOut-0.08,yO,quarterZ),block:new THREE.Vector3(xOut-0.30,yO+rO+0.05,quarterZ),
fall:new THREE.Vector3(xIn+0.15,yO+rO,quarterZ)};
}else{
const uC=Math.max(0,Math.min(1,(clewHull.x+L / 2) / L));
const ctC=castleTopAt(S,H,uC);
const yR=ctC?ctC.y+ctC.railH:H.sheer(uC);
const zR=(ctC?ctC.half:deckEdge(S,H,uC)[2])*0.96;
lead={end:new THREE.Vector3(clewHull.x,yR,zR),block:new THREE.Vector3(clewHull.x+0.25,yR+0.05,zR),
fall:new THREE.Vector3(clewHull.x+0.25,(ctC?ctC.y:H.deck(uC))+0.4,zR*0.9)};
}
ym.userData.lateen.clew=[+clewHull.x.toFixed(3),+clewHull.y.toFixed(3),+clewHull.z.toFixed(3)];
ym.userData.lateen.sheet={lead:needOut?'outlicker':'rail',xAft:+xAft.toFixed(3),
end:[+lead.end.x.toFixed(3),+lead.end.y.toFixed(3),+lead.end.z.toFixed(3)],
room:+(xAft-clewHull.x).toFixed(3),drawn:!FURLED,
from:'Mainwaring 1644 (Outlicker, Sheets): the sheet hauls the clew down and aft; where there is no room within-board, an outlicker'};
if(!FURLED){
const ck=clewHull.clone();
const segs=[[lead.end,ck],[ck,lead.block],[lead.block,lead.fall]];
const shm=ropeMesh(segs,0.012+B*0.0004,ropeMat);
if(shm){shm.userData.lateenSheet={mast:mi,lead:needOut?'outlicker':'rail'};group.add(tag(shm,'lateenSheet'));}
}
}
if(FURLED){
const area=S.settee
?triA2(tack,peakPt,clew)*(1-S.settee*0.35)
:triA2(tack,peakPt,clew);
const dn=new THREE.Vector3(dir[1],-dir[0],0).normalize();
if(dn.y>0)dn.negate();
sails.push(makeFurl(new THREE.Vector3(tack[0],tack[1],0),
new THREE.Vector3(peakPt[0],peakPt[1],0),
area,furlMat(mats),beside,{
seat:{dir:dn,fwd:new THREE.Vector3(0,0,1),
sparRAt:t=>rYheel+(rYpeak-rYheel)*Math.min(1,(along+t*lenF) / Math.max(ylen,1e-6)),
lean0:20*Math.PI / 180,clear:0.03+0.06*mastRl(slingY),
card:'A lateen is brailed up to its yard aloft and the roll lashed along it '
+'on the sail\'s own side of the spar, leaning outboard of the mast the '
+'yard lies against.'}}));
}else if(S.settee){
const throat=[tack[0]+(peakPt[0]-tack[0])*S.settee,
tack[1]+(peakPt[1]-tack[1])*S.settee];
const foreft=[tack[0]+(clew[0]-tack[0])*S.settee*0.55,
tack[1]+(clew[1]-tack[1])*S.settee*0.55];
const cl=makeQuadSail(rel(foreft),rel(throat),rel(peakPt),rel(clew),sheetG,0.075,['head']);
cl.userData.mastX=+x.toFixed(3);
cl.userData.besideMast=true;
sails.push(cl);
}else{
const cl=makeTriSail(rel(tack),rel(peakPt),rel(clew),sheetG,0.055);
cl.userData.mastX=+x.toFixed(3);
cl.userData.besideMast=true;
sails.push(cl);
}
}
if(mk.rig==='crabclaw'){
const SG=mk.sail&&mk.sail.yard>0&&mk.sail.boom>0?mk.sail:null;
const RAD=Math.PI / 180;
const aB0=SG?SG.boomAngle*RAD:0.46;
const poleTop=base+poleM;
const tackH=base+(SG&&SG.tackUp!==undefined?SG.tackUp:0.2);
const nA=[Math.cos(rakeRad),-Math.sin(rakeRad)];
const uA=[Math.sin(rakeRad),Math.cos(rakeRad)];
const axisAt=h=>[x+Math.tan(rakeRad)*(h-base),h];
crabHead={poleTop,axisAt,mastRAt,uA,
band:mk.shroudHead&&mk.shroudHead.firstUnderHeadM!==undefined&&mk.shroudHead.lastUnderHeadM!==undefined
?[mk.shroudHead.firstUnderHeadM,mk.shroudHead.lastUnderHeadM]:null};
const LEECH=SG?Math.min(1,Math.max(0.4,SG.leechRatio||0.88)):0.640;
const pull=SG?1-1.5*(1-LEECH):(S.leechPull||0.46);
const sparLen=SG?SG.yard
:S.sailAreaEach?Math.sqrt(2*S.sailAreaEach / (Math.sin((Math.PI / 2-rakeRad)-aB0)*LEECH))
:L*0.98;
const boomLen=SG?SG.boom:sparLen;
const clothLuff=SG&&SG.cloth>0?Math.min(SG.cloth,sparLen):sparLen;
const rYheel=Math.max(B*0.014,sparLen*0.0043),rYtip=rYheel*0.5;
const rBheel=Math.max(B*0.014,boomLen*0.0043),rBtip=rBheel*0.5;
const yardRAt=sAlong=>rYheel+(rYtip-rYheel)*Math.max(0,Math.min(1,sAlong / Math.max(sparLen,1e-6)));
const rMheel=mastRAt(tackH),rMhead=mastRAt(poleTop-0.05);
const sHead=(poleTop-tackH) / Math.cos(rakeRad);
const offHeel=rMheel+rYheel,offHead=rMhead+yardRAt(sHead);
const lean=Math.atan2(offHeel-offHead,sHead);
const aY=(Math.PI / 2-rakeRad)+lean;
const spread=aY-aB0;
const axT=axisAt(tackH);
const tack=[axT[0]+nA[0]*offHeel,axT[1]+nA[1]*offHeel];
const lashH0=tackH+0.25,lashH1=poleTop-0.12;
const nLash=Math.max(2,Math.round((lashH1-lashH0) / 2.6)+1);
const aB=FURLED?aY-0.10:aB0;
const tipY=[tack[0]+Math.cos(aY)*sparLen,tack[1]+Math.sin(aY)*sparLen];
const tipB=[tack[0]+Math.cos(aB)*boomLen,tack[1]+Math.sin(aB)*boomLen];
const peakC=[tack[0]+Math.cos(aY)*clothLuff,tack[1]+Math.sin(aY)*clothLuff];
const clothArea=0.5*clothLuff*boomLen*Math.sin(spread)*LEECH;
const SHEET=FURLED?0:TRIM*1.5;
const sheetG=new THREE.Group();
sheetG.position.set(tack[0],tack[1],0);
sheetG.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(aY),Math.sin(aY),0).normalize(),-SHEET);
group.add(sheetG);
const rel=P=>[P[0]-tack[0],P[1]-tack[1]];
[[tipY,'Yard'],[tipB,'Boom']].forEach(([tip,nm])=>{
const len2=Math.hypot(tip[0]-tack[0],tip[1]-tack[1]);
const g2=new THREE.CylinderGeometry(nm==='Yard'?rYtip:rBtip,nm==='Yard'?rYheel:rBheel,len2,14);
const m2=new THREE.Mesh(g2,woodDark);
const inSheet=nm==='Boom';
const P0=inSheet?[0,0]:tack,P1=inSheet?rel(tip):tip;
m2.position.set((P0[0]+P1[0]) / 2,(P0[1]+P1[1]) / 2,0);
m2.rotation.z=-Math.atan2(P1[0]-P0[0],P1[1]-P0[1]);
if(nm==='Yard')m2.userData.crabclaw={
at:mk.at,mastX:+x.toFixed(3),fromRecord:!!SG,
tack:[+tack[0].toFixed(3),+tack[1].toFixed(3)],
yardTip:[+tipY[0].toFixed(3),+tipY[1].toFixed(3)],boomTip:[+tipB[0].toFixed(3),+tipB[1].toFixed(3)],
peak:[+peakC[0].toFixed(3),+peakC[1].toFixed(3)],
yard:+sparLen.toFixed(3),boom:+boomLen.toFixed(3),cloth:+clothLuff.toFixed(3),
yardAngle:+(aY / RAD).toFixed(2),boomAngle:+(aB0 / RAD).toFixed(2),leech:+LEECH.toFixed(3),area:+clothArea.toFixed(2),
sheetDeg:+(SHEET / RAD).toFixed(1),sheetSide:SHEET?sideName(SHEET):'none',sheetFrom:'class: the fleet\'s wind, 1.5 TRIM as the junk\'s lug; +z is port (round 254, r254/side.json)',
lashed:{offHeel:+offHeel.toFixed(3),offHead:+offHead.toFixed(3),mastRheel:+rMheel.toFixed(3),mastRhead:+rMhead.toFixed(3),
yardRheel:+rYheel.toFixed(3),yardRtip:+rYtip.toFixed(3),leanDeg:+(lean / RAD).toFixed(2),tackH:+tackH.toFixed(3),poleTop:+poleTop.toFixed(3),lashings:nLash,
mastHeightM:+poleM.toFixed(3),mastHeightRec:mk.heightM!==undefined?mk.heightM:null,
tipOverHead:+(tipY[1]-poleTop).toFixed(3),tipOverHeadRec:SG&&SG.tipOverHeadM!==undefined?SG.tipOverHeadM:null,
from:'READ off the 2009 broadside at 8x (52 ± 2 px/m): the yard lies against the mast\'s after face, lashed to it at the heel, at mid-height and at the masthead (round 261, 0y³⁶); the offset is the two radii off the drawn spars, no plate reads a gap; the lashings\' count and turns are class figures'}};
(inSheet?sheetG:group).add(tag(m2,'yard',nm));
});
{
const ropeM=mats.ropeSolid||woodDark;
const rr=Math.max(0.008,Math.min(0.014,rYheel*0.2));
const Oval=class extends THREE.Curve{
constructor(a,b){super();this.a=a;this.b=b;}
getPoint(t,o=new THREE.Vector3()){const th=t*Math.PI*2;return o.set(this.a*Math.cos(th),this.b*Math.sin(th),0);}
};
const basis=new THREE.Matrix4().makeBasis(new THREE.Vector3(nA[0],nA[1],0),new THREE.Vector3(0,0,-1),new THREE.Vector3(uA[0],uA[1],0));
for(let i=0;i<nLash;i++){
const h=lashH0+(lashH1-lashH0)*i / (nLash-1);
const rM=mastRAt(h),rY=yardRAt((h-tackH) / Math.cos(rakeRad));
const off=offHeel+(offHead-offHeel)*(h-tackH) / Math.max(poleTop-tackH,1e-6);
const semiA=(rM+off+rY) / 2+rr,semiZ=Math.max(rM,rY)+rr;
const cA=(off+rY-rM) / 2;
const ax=axisAt(h);
for(let k=-1;k<=1;k++){
const ring=new THREE.Mesh(new THREE.TubeGeometry(new Oval(semiA,semiZ),28,rr,6,true),ropeM);
ring.quaternion.setFromRotationMatrix(basis);
ring.position.set(ax[0]+nA[0]*cA+uA[0]*k*2.1*rr,ax[1]+nA[1]*cA+uA[1]*k*2.1*rr,0);
ring.userData.yardLashing={mastX:+x.toFixed(3),h:+h.toFixed(3),i,n:nLash,turn:k+1};
group.add(tag(ring,'yardLashing'));
}
}
}
const MH=mk.masthead||null;
if(MH&&(MH.blocks>0||MH.horn)){
const fw=[-nA[0],-nA[1]];
const ropeM=mats.ropeSolid||woodDark;
const rr=Math.max(0.008,Math.min(0.014,rYheel*0.2));
const up3=new THREE.Vector3(uA[0],uA[1],0);
const bl=MH.blockM||0.13,bw=bl*0.62;
const hTop=poleTop-(MH.firstUnderHeadM!==undefined?MH.firstUnderHeadM:0.34);
const hBot=poleTop-(MH.lastUnderHeadM!==undefined?MH.lastUnderHeadM:1.3);
const nB=MH.blocks|0;
for(let i=0;i<nB;i++){
const h=hTop+(hBot-hTop)*(nB>1?i / (nB-1):0);
const ax=axisAt(h),rM=mastRAt(h);
const strop=new THREE.Mesh(new THREE.TorusGeometry(rM+rr,rr,6,24),ropeM);
strop.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),up3);
strop.position.set(ax[0],ax[1],0);
strop.userData.mastheadFitting={mastX:+x.toFixed(3),kind:'strop',i,n:nB,h:+h.toFixed(3)};
group.add(tag(strop,'mastheadBlock','Block strop'));
const blk=new THREE.Mesh(new THREE.CapsuleGeometry(bw / 2,Math.max(0.01,bl-bw),3,10),woodDark);
blk.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),up3);
const cB=[ax[0]+fw[0]*(rM+bw / 2)-uA[0]*(rr+bl / 2),ax[1]+fw[1]*(rM+bw / 2)-uA[1]*(rr+bl / 2)];
blk.position.set(cB[0],cB[1],0);
blk.userData.mastheadFitting={mastX:+x.toFixed(3),kind:'block',i,n:nB,h:+h.toFixed(3),
centre:[+cB[0].toFixed(3),+cB[1].toFixed(3)],lengthM:+bl.toFixed(3),breadthM:+bw.toFixed(3),
underHead:+(poleTop-h).toFixed(3),side:'forward',poleTop:+poleTop.toFixed(3),
from:'READ off the 2009 broadside at 8x, 53.5 px/m (round 263, 0y⁴²): a column of four blocks down the forward face from 0.34 m under the head; the strop is a class figure'};
group.add(tag(blk,'mastheadBlock'));
}
if(MH.horn){
const hL=MH.hornM||0.37,proud=MH.hornProudM!==undefined?MH.hornProudM:0.13;
const rMh=mastRAt(poleTop-0.02),axH=axisAt(poleTop-0.02);
const P0=[axH[0]+fw[0]*rMh,axH[1]+fw[1]*rMh];
const dz=Math.sqrt(Math.max(0,hL*hL-proud*proud));
const P1=[P0[0]+fw[0]*proud-uA[0]*dz,P0[1]+fw[1]*proud-uA[1]*dz];
const horn=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.022,hL,10),woodDark);
horn.position.set((P0[0]+P1[0]) / 2,(P0[1]+P1[1]) / 2,0);
horn.rotation.z=-Math.atan2(P0[0]-P1[0],P0[1]-P1[1]);
horn.userData.mastheadFitting={mastX:+x.toFixed(3),kind:'horn',h:+axH[1].toFixed(3),lengthM:+hL.toFixed(3),proudM:+proud.toFixed(3),
top:[+P0[0].toFixed(3),+P0[1].toFixed(3)],foot:[+P1[0].toFixed(3),+P1[1].toFixed(3)],poleTop:+poleTop.toFixed(3),side:'forward',
from:'READ off the 2009 broadside at 8x, 53.5 px/m (round 263, 0y⁴²): a short stiff piece at the head, its foot 0.11–0.15 m proud of the forward face 0.37 m down; its function is not readable'};
group.add(tag(horn,'mastheadHorn'));
}
}
if(FURLED){
sails.push(makeFurl(new THREE.Vector3(tack[0],tack[1],0),
new THREE.Vector3(peakC[0],peakC[1],0),
clothArea,furlMat(mats),group,{
seat:{dir:new THREE.Vector3(Math.sin(aY),-Math.cos(aY),0),fwd:new THREE.Vector3(0,0,1),
sparRAt:t=>yardRAt(t*clothLuff),lean0:0,plane:false,
card:'A crab claw closes on its own yard: the boom is hauled up against it and '
+'the cloth rolled to the yard on its after side, the mast standing clear on '
+'the other side of the spar the yard is lashed to.'}}));
}else{
const cl=makeTriSail([0,0],rel(peakC),rel(tipB),sheetG,0.075,pull,true);
cl.userData.mastX=+x.toFixed(3);
sails.push(cl);
}
}
if(mk.rig==='gaff'||(mk.rig==='square'&&mk.spanker)){
const boomL=openAft
?Math.max(lower*0.16,Math.min(lower*0.62,gapAft*1.6))
:Math.max(lower*0.16,Math.min(lower*0.62,gapAft*0.78));
const gaffL=mk.gaffFrac!=null?lower*mk.gaffFrac:Math.min(lower*0.42,boomL*0.72);
const gaffFrom=mk.gaffFrac!=null?'record: gaffFrac':'class: the lesser of 0.42 of the lower mast and 0.72 of the boom';
const BOOMLESS=mk.gaffStow==='brailed';
const BRAILED=BOOMLESS||(FURLED&&mk.furlStow==='brailed');
const peak=0.62;
const DEG=Math.PI / 180;
const BOOM_COCK_MIN=4*DEG;
const mastX=mxA;
const mastR=mastRAt;
const AP=S.aftPlatform;
const rBoom=B*0.016;
const footRec=mk.boomFootM!=null?base+mk.boomFootM:null;
const BOOM_OVER_DECK=1.4;
const overTop=footRec==null&&!S.iron&&S.build!=='steel'&&S.build!=='iron'?H.topDeck(u):null;
const footY=footRec!=null?footRec:Math.max(base+lower*0.11,overTop!==null?overTop+BOOM_OVER_DECK:-Infinity);
const footX=mastX(footY);
const xBoxNear=(AP&&AP.u!=null&&AP.u>u)?(AP.u-0.5)*L-(AP.boxWM||0.8) / 2:null;
const overPlat=xBoxNear!=null&&footX+boomL*Math.cos(BOOM_COCK_MIN)>=xBoxNear;
const platTop=overPlat
?deckAt(AP.u)+(AP.floorM||3.0)+0.06+(AP.boxHM||1.0)+0.15+rBoom:-Infinity;
const cockClear=overPlat?Math.atan2(platTop-footY,xBoxNear-footX):-Infinity;
const sternX=(0.5)*L+H.rake(1),qgS=overTop!==null?quarterGallerySpec(S,H):null;
const sternTop=overTop===null||H.islandTop(1)===null||footX+boomL*Math.cos(BOOM_COCK_MIN)<sternX?null
:Math.max(H.islandTop(1)+B*0.055*0.35+B*0.011,qgS&&qgS.taffrailY!==null?qgS.taffrailY+B*0.007:-Infinity);
const cockStern=sternTop===null?-Infinity:Math.atan2(sternTop+0.10+rBoom-footY,sternX-footX);
const cock=Math.max(BOOM_COCK_MIN,cockClear,cockStern);
const cockFrom=cock<=BOOM_COCK_MIN+1e-9?'class minimum':cockStern>cockClear?"the taffrail's clearance":"the platform's clearance";
const cosC=Math.cos(cock),sinC=Math.sin(cock);
const bm2=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.012,B*0.016,boomL,14),woodDark);
bm2.rotation.z=-(Math.PI / 2-cock);
bm2.position.set(footX+cosC*boomL / 2,footY+sinC*boomL / 2,0);
const clewX=footX+cosC*boomL,clewY=footY+sinC*boomL;
const liftY=base+lower*0.97,liftX=mastX(liftY);
bm2.userData.gaffBoom={
at:mk.at,mastX:+x.toFixed(3),cockDeg:+(cock / DEG).toFixed(2),cockFrom,
cockMinDeg:+(BOOM_COCK_MIN / DEG).toFixed(2),
footM:+(footY-base).toFixed(3),footFrom:footRec!=null?'record: boomFootM':'class: 0.11 of the lower mast',
foot:[+footX.toFixed(3),+footY.toFixed(3)],clew:[+clewX.toFixed(3),+clewY.toFixed(3)],
liftHead:[+liftX.toFixed(3),+liftY.toFixed(3)],
overPlatform:overPlat,platTop:overPlat?+platTop.toFixed(3):null,boomL:+boomL.toFixed(3)};
if(!BOOMLESS)group.add(tag(bm2,'yard','Boom',
`The boom rises ${(cock / DEG).toFixed(1)}° aft from its jaws ${(footY - base).toFixed(2)} m over the deck `+
`(${footRec != null ? 'the record’s plate read' : 'a class share of the lower mast'}), held up at its outer end `+
`by a topping lift from the lower masthead; the angle is ${cockFrom === 'class minimum'
? 'the class minimum, a figure no plate of this ship has yet been read for'
: cockFrom === "the taffrail's clearance" ? 'what carries it over the taffrail by a hand’s breadth'
: 'what clears the compass platform’s box by a hand’s breadth at its near face'}.`));
const liftMesh=ropeMesh([[new THREE.Vector3(clewX,clewY,0),new THREE.Vector3(liftX,liftY,0)]],
0.012+B*0.0006,ropeMat);
if(liftMesh&&!BOOMLESS)group.add(tag(liftMesh,'toppingLift'));
const gy=base+lower*(mk.throatFrac!=null?mk.throatFrac:(mk.rig==='square'?0.55:0.86));
const rT=mastR(gy),rF=mastR(footY);
const setThroat=[mastX(gy)+Math.cos(peak)*rT,gy+Math.sin(peak)*rT];
const setPeak=[mastX(gy)+Math.cos(peak)*gaffL,gy+Math.sin(peak)*gaffL];
const tack=[footX+rF,footY],clew=[clewX,clewY];
const quadArea=triA2(tack,setThroat,setPeak)+triA2(tack,setPeak,clew);
const hoistGaff=(org,ang)=>{
const cA=Math.cos(ang),sA=Math.sin(ang);
const G=f=>new THREE.Vector3(org[0]+cA*f*gaffL,org[1]+sA*f*gaffL,0);
const blkAt=h=>new THREE.Vector3(mastX(h)+mastR(h)+0.12+B*0.006,h,0);
const fr=mk.rig==='square'?[0.80,0.83,0.86]:[0.93,0.955,0.985];
const TB=blkAt(base+lower*fr[0]),PA=blkAt(base+lower*fr[1]),PB=blkAt(base+lower*fr[2]);
const GT=G(Math.min(0.15,(mastR(org[1])+0.2) / gaffL)),G1=G(0.50),G2=G(0.85);
const off=(p,z)=>new THREE.Vector3(p.x,p.y,p.z+z);
const R3=q=>[+q.x.toFixed(3),+q.y.toFixed(3),+q.z.toFixed(3)];
const uF=u+0.05;
const zT=0.035;
const thr=[[off(GT,zT),off(TB,zT)],[off(TB,-zT),off(GT,-zT)]];
leadTo(thr,TB,uF,-1,'throat halyard',mi,()=>railAt(uF,-1));
const zP=-0.05;
const pk=[[off(G2,zP),off(PB,zP)],[off(PB,zP),off(G1,zP)],[off(G1,zP),off(PA,zP)]];
leadTo(pk,PA,uF,1,'peak halyard',mi,()=>railAt(uF,1));
const rec={at:mk.at,mast:mi,state:FURLED?'furled':'set',gaffL:+gaffL.toFixed(3),
gaffOrigin:[+org[0].toFixed(3),+org[1].toFixed(3)],gaffDeg:+(ang*180 / Math.PI).toFixed(2),
throatBlock:R3(TB),jawsBlock:R3(GT),peakBlocks:[R3(PA),R3(PB)],spans:[R3(G1),R3(G2)],
blockFrom:mk.rig==='square'?'class: under the top, 0.80–0.86 of the lower mast':'class: under the cap, 0.93–0.985 of the lower mast',
sides:{throat:sideName(-1),peak:sideName(1)},
sidesFrom:'class convention: throat to starboard, peak to port; no plate of this ship read'};
const bel=part=>belayed.filter(b=>b.part===part&&b.mast===mi);
const rr=0.011+B*0.0004;
const card=(part,what)=>{const bl=bel(part);
return what+(bl.length
?` Made fast to a belaying pin on the ${bl[0].side} pin rail abaft the mast; the fall is coiled on the pin.`
:` The fall ends at the deck edge abaft the mast on the ${part === 'throat halyard' ? sideName(-1) : sideName(1)} side; this hull draws no pin rail.`)
+' Which side each halyard belays is a class convention of the gaff rig, not a plate read of this ship.';};
const tm=ropeMesh(thr,rr,ropeMat);
if(tm){tm.userData.belays=bel('throat halyard');tm.userData.gaffHal=Object.assign({role:'throat'},rec);
group.add(tag(tm,'throatHalyard',null,card('throat halyard',PARTS.throatHalyard.what)));}
const pm=ropeMesh(pk,rr,ropeMat);
if(pm){pm.userData.belays=bel('peak halyard');pm.userData.gaffHal=Object.assign({role:'peak'},rec);
group.add(tag(pm,'peakHalyard',null,card('peak halyard',PARTS.peakHalyard.what)));}
const rB=(0.14+B*0.004) / 2,lB=0.08+B*0.004;
const turns=[['throat block',TB],['jaws block',GT],['lower peak block',PA],['upper peak block',PB],['inner span',G1],['outer span',G2]];
const Pp=[],Nn=[],Ii=[];let off0=0;
for(const[,p]of turns){
const g=new THREE.CapsuleGeometry(rB,lB,2,8);g.translate(p.x,p.y,p.z);
const pa=g.attributes.position.array,na=g.attributes.normal.array,ia=g.index.array;
for(let k=0;k<pa.length;k++){Pp.push(pa[k]);Nn.push(na[k]);}
for(let k=0;k<ia.length;k++)Ii.push(ia[k]+off0);
off0+=g.attributes.position.count;
}
const bg=new THREE.BufferGeometry();
bg.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));
bg.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));
bg.setIndex(Ii);
const bm=new THREE.Mesh(bg,woodDark);
bm.userData.blocks=turns.map(([role,p])=>({role,at:R3(p),mast:mi}));
group.add(tag(bm,'block',null,PARTS.block.what+
` Six on this mast: the throat halyard's pair (jaws and masthead), the peak halyard's two on the masthead and its two spans on the gaff — ${rec.blockFrom}.`));
};
if(BRAILED){
const gm=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.008,B*0.012,gaffL,14),woodDark);
gm.rotation.z=-(Math.PI / 2-peak);
gm.position.set(mastX(gy)+Math.cos(peak)*gaffL / 2,gy+Math.sin(peak)*gaffL / 2,0);
gm.userData.gaff={at:mk.at,mast:mi,origin:[+mastX(gy).toFixed(3),+gy.toFixed(3)],deg:+(peak*180 / Math.PI).toFixed(2),
lengthM:+gaffL.toFixed(3),state:'brailed',gaffFrom,throatFrac:mk.throatFrac!=null?mk.throatFrac:null};
group.add(tag(gm,'yard','Gaff'));
hoistGaff([mastX(gy),gy],peak);
const luff=gy-footY,area=0.75*gaffL*luff;
const rb=Math.max(0.05,Math.sqrt((area*0.035) / (Math.PI*Math.max(luff,0.1))));
const bA=new THREE.Vector3(mastX(footY)+mastR(footY)+rb,footY,0);
const bB=new THREE.Vector3(mastX(gy)+mastR(gy)+rb,gy,0);
const br=makeFurl(bA,bB,area,furlMat(mats),group,{radius:rb,name:'Brailed sail',
card:BOOMLESS
?'This sail is loose-footed and is stowed by its brails, lines that haul the leech and foot in to the mast while the gaff stays aloft. She carries no boom on this mast. Hurley\u2019s plates show it this way.'
:'This sail is stowed by its brails, lines that haul the leech and foot in to the mast while the gaff stays aloft. The boom stays where it is, held up by its topping lift. Hurley\u2019s plates of her in the ice show the sail stowed this way.'});
if(br){br.userData.brailed={mast:mi,at:mk.at,boom:!BOOMLESS,foot:[+bA.x.toFixed(3),+bA.y.toFixed(3)],head:[+bB.x.toFixed(3),+bB.y.toFixed(3)],r:+rb.toFixed(3)};}
sails.push(br);
}else if(FURLED){
const r=Math.max(0.05,Math.sqrt((quadArea*0.035) / (Math.PI*Math.max(boomL,0.1))));
const nX=-sinC*r*1.1,nY=cosC*r*1.1;
sails.push(makeFurl(new THREE.Vector3(footX+nX,footY+nY,0),
new THREE.Vector3(clewX+nX,clewY+nY,0),
quadArea,furlMat(mats),group,{radius:r}));
const rest=cock+0.13;
const gm=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.008,B*0.012,gaffL,14),woodDark);
gm.rotation.z=-(Math.PI / 2-rest);
const gfY=footY+cosC*r*2.2,gfX=mastX(gfY);
gm.position.set(gfX+Math.cos(rest)*gaffL / 2,
gfY+Math.sin(rest)*gaffL / 2,0);
gm.userData.gaff={at:mk.at,mast:mi,origin:[+gfX.toFixed(3),+gfY.toFixed(3)],deg:+(rest*180 / Math.PI).toFixed(2),lengthM:+gaffL.toFixed(3),state:'furled'};
group.add(tag(gm,'yard','Gaff'));
hoistGaff([gfX,gfY],rest);
}else{
const gm=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.008,B*0.012,gaffL,14),woodDark);
gm.rotation.z=-(Math.PI / 2-peak);
gm.position.set(mastX(gy)+Math.cos(peak)*gaffL / 2,gy+Math.sin(peak)*gaffL / 2,0);
gm.userData.gaff={at:mk.at,mast:mi,origin:[+mastX(gy).toFixed(3),+gy.toFixed(3)],deg:+(peak*180 / Math.PI).toFixed(2),lengthM:+gaffL.toFixed(3),state:'set',
gaffFrom,throatFrac:mk.throatFrac!=null?mk.throatFrac:null};
group.add(tag(gm,'yard','Gaff'));
hoistGaff([mastX(gy),gy],peak);
const gq=makeQuadSail(tack,setThroat,setPeak,clew,group,0.075);
gq.userData.mastX=x;gq.userData.luffOnMast=true;
sails.push(gq);
if(mk.topmast&&mk.topsail){
const topSeg=lower*0.52;
const truckY=base+lower*0.88+topSeg*0.96;
const tA=gy+lower*0.015;
const gt=makeTriSail([mastX(tA)+mastR(tA),tA],[mastX(truckY)+mastR(truckY),truckY],
setPeak,group,0.035,0.92);
gt.userData.mastX=x;gt.userData.luffOnMast=true;
sails.push(gt);
}
}
}
if(mk.rig==='junk'){
const nb=5;
const THB=26*Math.PI / 180;
const THY=60*Math.PI / 180;
const castleTop=(S.poop&&S.poop.length===3&&
u>=S.poop[0]-0.02&&u<=S.poop[1]+0.02)
?B*0.115*S.poop[2]*1.10:0;
const footY=base+lower*0.14+castleTop;
const boom=Math.min(lower*0.66,(base+lower*0.97-footY) / 1.244);
const luffH=boom*(2 / 3);
const yardL=boom*(2 / 3);
const xF=-0.08*boom;
const mastRj=h=>segR[0].a+(segR[0].b-segR[0].a)
*Math.max(0,Math.min(1,(h-base) / lower));
const rBoomJ=B*0.0050;
const OFF=mastRj(base+lower*0.14)+rBoomJ;
const lug=new THREE.Group();
lug.position.set(mxA(0),0,0);
lug.rotation.set(0,-TRIM*1.5,-rakeRad,'ZYX');
group.add(lug);
const side=new THREE.Group();
side.position.set(0,0,OFF);
lug.add(side);
const toLug=P=>P.clone().sub(lug.position)
.applyAxisAngle(new THREE.Vector3(0,0,1),rakeRad)
.applyAxisAngle(new THREE.Vector3(0,1,0),TRIM*1.5);
const fwd=[],aft=[];
if(FURLED){
const dyS=B*0.014;
for(let k=0;k<=nb;k++){
fwd.push([xF,footY+k*dyS]);
aft.push([xF+boom,footY+k*dyS]);
}
fwd.push([xF,footY+(nb+1)*dyS]);
aft.push([xF+yardL,footY+(nb+1)*dyS]);
}else{
for(let k=0;k<=nb;k++){
const a=THB*Math.pow(k / nb,1.4);
const f=[xF,footY+luffH*(k / (nb+1))];
fwd.push(f);
aft.push([f[0]+boom*Math.cos(a),f[1]+boom*Math.sin(a)]);
}
fwd.push([xF,footY+luffH]);
aft.push([xF+yardL*Math.cos(THY),footY+luffH+yardL*Math.sin(THY)]);
}
for(let k=0;k<fwd.length;k++){
const dx=aft[k][0]-fwd[k][0],dy=aft[k][1]-fwd[k][1];
const len=Math.hypot(dx,dy);
const r=B*(k===0?0.0050:k===nb+1?0.0042:0.0032);
const bg=new THREE.CylinderGeometry(r,r,len,12);
const bm=new THREE.Mesh(bg,woodDark);
bm.rotation.z=Math.PI / 2+Math.atan2(dy,dx);
bm.position.set((fwd[k][0]+aft[k][0]) / 2,(fwd[k][1]+aft[k][1]) / 2,0);
if(k===0)bm.userData.lug={
mastX:+x.toFixed(3),rakeDeg:mk.rake||0,off:+OFF.toFixed(3),
mastR:+mastRj(footY).toFixed(3),sparR:+rBoomJ.toFixed(3),
side:'port',sideFrom:'class: to leeward of the fleet\'s wind; no record names the side; +z is port (round 254, r254/side.json)',
sheetDeg:+(TRIM*1.5*180 / Math.PI).toFixed(1)};
side.add(tag(bm,'yard',k===0?'Boom':(k===nb+1?'Yard':'Batten '+k)));
}
const parrelSegs=[],rPar=0.010+B*0.0004;
for(let k=0;k<fwd.length;k++){
const dx=aft[k][0]-fwd[k][0],dy=aft[k][1]-fwd[k][1];
const yk=fwd[k][1]+(dx>1e-6?dy*(-fwd[k][0] / dx):0);
const rk=B*(k===0?0.0050:k===nb+1?0.0042:0.0032);
const R=mastRj(yk)+rPar,zFace=OFF-rk;
const arc=[];
for(let a=50;a<=310;a+=20)
arc.push(new THREE.Vector3(R*Math.sin(a*Math.PI / 180),yk,R*Math.cos(a*Math.PI / 180)));
const pts=[new THREE.Vector3(arc[0].x,yk,zFace), ...arc,
new THREE.Vector3(arc[arc.length-1].x,yk,zFace)];
for(let i=0;i+1<pts.length;i++)parrelSegs.push([pts[i],pts[i+1]]);
}
const par=ropeMesh(parrelSegs,rPar,ropeMat);
if(par)lug.add(tag(par,'parrel'));
if(FURLED){
const dyS=B*0.014;
for(let k=0;k<=nb;k++){
const y0=(fwd[k][1]+fwd[k+1][1]) / 2;
const lenK=Math.min(aft[k][0],aft[k+1][0])-xF;
sails.push(makeFurl(new THREE.Vector3(xF,y0,0),
new THREE.Vector3(xF+lenK,y0,0),
0,furlMat(mats),side,{radius:dyS*0.85}));
}
}else{
for(let k=0;k<=nb;k++){
const pq=makeQuadSail(fwd[k],fwd[k+1],aft[k+1],aft[k],side,0.030,['head','foot']);
pq.userData.mastX=x;pq.userData.besideMast=true;
sails.push(pq);
}
}
const shX=xF+Math.min(boom*1.16,gapAft*0.90);
const sheetPt=toLug(new THREE.Vector3(x+shX,base+castleTop+B*0.012,0));
const shSegs=[];
for(let k=0;k<=nb;k++)
shSegs.push([new THREE.Vector3(aft[k][0],aft[k][1],OFF),sheetPt]);
const sh=ropeMesh(shSegs,0.012+B*0.0005,ropeMat);
if(sh)lug.add(tag(sh,'sheet'));
const slings=new THREE.Vector3(
(fwd[nb+1][0]+aft[nb+1][0]) / 2,(fwd[nb+1][1]+aft[nb+1][1]) / 2,OFF);
const shv=new THREE.Vector3(0,base+lower*0.965,0);
const hal=ropeMesh([[slings,shv],
[shv,toLug(new THREE.Vector3(x+B*0.05,base+castleTop+B*0.012,
B*0.03))]],
0.016+B*0.0005,ropeMat);
if(hal)lug.add(tag(hal,'halyard'));
}
if(mk.shrouds){
const half=Math.abs(surfacePoint(S,H,u,1)[2]);
const topY=lateenHead?lateenHead.hounds:base+lower*LF.shroud;
const shroudPts=[[],[]];
const shroudSegs=[],ratSegs=[];
const SF=mk.shroudFixing&&mk.shroudFixing.stationsU&&mk.shroudFixing.stationsU.length
?mk.shroudFixing:null;
const sfLo=SF?Math.min(...SF.stationsU):0,sfHi=SF?Math.max(...SF.stationsU):0;
const sfY=SF?-S.draught+(SF.boardsAboveKeelM?SF.boardsAboveKeelM[1]:SF.waleTopAboveKeelM+0.6):0;
const FT=shroudFeet(S,H,mk,FINE);
const CT=FT.castle;
const onDeadeyes=FT.kind==='deadeyes',onTackle=FT.kind==='tackle',onLashing=FT.kind==='lashing';
const tackles=[],lashings=[];
const CH=crabHead&&crabHead.band?crabHead:null;
const BE=mk.shroudFoot&&mk.shroudFoot.block==='bullseye'
?{len:mk.shroudFoot.lengthM||0.36,wid:mk.shroudFoot.breadthM||0.22,thk:mk.shroudFoot.thicknessM||0.05}:null;
const rrS=0.018+B*0.0009;
const eyes=[];
for(let s=0;s<mk.shrouds;s++){
const chX=FT.xs[s];
const hEye=CH?CH.poleTop-(CH.band[0]+(CH.band[1]-CH.band[0])*(s+0.5) / mk.shrouds):0;
const axEye=CH?CH.axisAt(hEye):null,rEye=CH?CH.mastRAt(hEye):0;
if(CH)eyes.push({s,h:hEye,ax:axEye,r:rEye,underHead:CH.poleTop-hEye,poleTop:CH.poleTop});
const us=SF?sfLo+(sfHi-sfLo)*(s+0.5) / mk.shrouds:0;
const sfX=SF?(us-0.5)*L+H.rake(us):0;
const sfZ=SF?halfAtHeight(S,H,us,sfY)+(SF.waleSidedM||0.15)+(SF.stanchionMouldedM||0.15)+0.05:0;
[1,-1].forEach((side,si2)=>{
const b=CH?new THREE.Vector3(axEye[0],hEye,side*(rEye+rrS))
:new THREE.Vector3(lateenHead?lateenHead.x:mxA(base+lower),topY,side*B*0.03);
let a;
if(SF)a=new THREE.Vector3(sfX,sfY,side*sfZ);
else if(onDeadeyes)a=new THREE.Vector3(chX,(FT.ys?FT.ys[s]:FT.y)+FT.r,side*(FT.zs?FT.zs[s]:FT.z));
else if(onTackle){
const st=FT.seats[s];
const seat=new THREE.Vector3(st.x,st.y,side*st.z);
const dir=new THREE.Vector3().subVectors(b,seat).normalize();
const lo=seat.clone().addScaledVector(dir,FT.block*0.5+0.04);
const hi=lo.clone().addScaledVector(dir,FT.drift+FT.block);
a=hi.clone().addScaledVector(dir,FT.block*0.5);
tackles.push({lo,hi,dir,side,s});
}else if(onLashing){
const st=FT.seats[s];
const seat=new THREE.Vector3(st.x,st.y,side*st.z);
const dir=new THREE.Vector3().subVectors(b,seat).normalize();
const eyeP=seat.clone().addScaledVector(dir,FT.lash);
a=BE?eyeP.clone().addScaledVector(dir,BE.len / 2):eyeP;
lashings.push({eye:eyeP,seat,dir,side,s,timber:st.timber});
}else a=new THREE.Vector3(chX,base,side*half*1.06);
shroudSegs.push([a,b]);
shroudPts[si2].push([a,b]);
});
}
const shr=ropeMesh(shroudSegs,0.018+B*0.0009,ropeMat);
if(shr){
shr.userData.segs=shroudSegs.map(([p,q])=>[[p.x,p.y,p.z],[q.x,q.y,q.z]]);
shr.userData.mast=mi;
shr.userData.castleFoot=CT?{end:CT.end,tier:CT.tier,y:CT.y}:null;
shr.userData.feetKind=FT.kind;
shr.userData.heads=eyes.map(e=>({shroud:e.s,h:+e.h.toFixed(3),underHead:+e.underHead.toFixed(3),poleTop:+e.poleTop.toFixed(3)}));
group.add(tag(shr,'shroud'));
}
if(eyes.length){
const upC=new THREE.Vector3(CH.uA[0],CH.uA[1],0);
for(const e of eyes){
const col=new THREE.Mesh(new THREE.TorusGeometry(e.r+rrS,rrS,6,24),ropeMat);
col.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),upC);
col.position.set(e.ax[0],e.ax[1],0);
col.userData.shroudEye={mast:mi,shroud:e.s,h:+e.h.toFixed(3),underHead:+e.underHead.toFixed(3),poleTop:+e.poleTop.toFixed(3),poleR:+e.r.toFixed(3),
from:'READ off the 2009 broadside at 8x, 53.5 px/m (round 264, 0y⁴³): the shrouds converge on the pole in a band under the block column; the collar and the pairs\' order are class figures'};
group.add(tag(col,'shroudEye'));
}
}
if(tackles.length){
const tg=new THREE.Group(),falls=[];
const bl=FT.block,up=new THREE.Vector3(0,1,0);
for(const T of tackles){
const across=new THREE.Vector3().crossVectors(T.dir,new THREE.Vector3(0,0,T.side)).normalize();
for(const[c,upper]of[[T.lo,false],[T.hi,true]]){
const bk=new THREE.Mesh(new THREE.BoxGeometry(bl*0.55,bl,bl*0.38),woodDark);
bk.quaternion.setFromUnitVectors(up,T.dir);
bk.position.copy(c);
bk.userData.block={mast:mi,shroud:T.s,side:T.side,upper,len:bl};
tg.add(bk);
}
const a0=T.lo.clone().addScaledVector(T.dir,bl*0.5),b0=T.hi.clone().addScaledVector(T.dir,-bl*0.5);
for(const k of[-0.3,0,0.3]){
const off=across.clone().multiplyScalar(k*bl);
falls.push([a0.clone().add(off),b0.clone().add(off)]);
}
}
const fm=ropeMesh(falls,0.008+B*0.0006,ropeMat);
if(fm)tg.add(fm);
tg.userData.mast=mi;
group.add(tag(tg,'tackle'));
}
if(lashings.length){
const lg=new THREE.Group(),turns=[];
const rr=0.006+B*0.0006;
const SHARED_OFF=3.4;
for(const Lh of lashings){
const T=Lh.timber,hw=T.lenX / 2+rr,zc=Lh.seat.z;
let eye;
if(BE){
const hole=Math.max(0.03,Math.min(BE.wid*0.3,0.08));
const Rt=(BE.wid / 2+hole / 2) / 2,rt=(BE.wid / 2-hole / 2) / 2;
eye=new THREE.Mesh(new THREE.TorusGeometry(Rt,rt,8,20),woodDark);
const Yb=Lh.dir.clone().normalize();
const Zb=new THREE.Vector3().crossVectors(Yb,new THREE.Vector3(1,0,0)).normalize();
const Xb=new THREE.Vector3().crossVectors(Yb,Zb).normalize();
eye.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xb,Yb,Zb));
eye.scale.set(1,BE.len / BE.wid,BE.thk / (2*rt));
eye.position.copy(Lh.eye);
const rim=new THREE.Mesh(new THREE.TorusGeometry(BE.wid / 2+rrS*0.8,rrS*0.9,6,20),ropeMat);
rim.quaternion.copy(eye.quaternion);rim.scale.set(1,BE.len / BE.wid,1);rim.position.copy(Lh.eye);
lg.add(rim);
}else{
eye=new THREE.Mesh(new THREE.TorusGeometry(0.03+B*0.01,rr*1.2,6,12),ropeMat);
eye.position.copy(Lh.eye);
const axis=new THREE.Vector3().crossVectors(Lh.dir,new THREE.Vector3(0,0,1)).normalize();
if(axis.lengthSq()>0.5)eye.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),axis);
}
eye.userData.lash={mast:mi,shroud:Lh.s,side:Lh.side,eye:[Lh.eye.x,Lh.eye.y,Lh.eye.z],
seat:[Lh.seat.x,Lh.seat.y,Lh.seat.z],timber:T,
bullseye:BE?{lengthM:BE.len,breadthM:BE.wid,thicknessM:BE.thk}:null};
lg.add(eye);
const nT=BE?Math.max(2,Math.min(4,Math.round(mk.shroudFoot.turns||3))):3;
const ks=nT===2?[-0.5,0.5]:nT===4?[-1.5,-0.5,0.5,1.5]:[-1,0,1];
let HB=null;
if(BE){
const Yb=Lh.dir.clone().normalize();
const Zb=new THREE.Vector3().crossVectors(Yb,new THREE.Vector3(1,0,0)).normalize();
const Zo=Zb.z*Lh.side>=0?Zb:Zb.clone().negate();
const Xb=new THREE.Vector3().crossVectors(Yb,Zo).normalize();
HB={Yb,Zo,Xb,face:BE.thk / 2+rr,tip:BE.len / 2+rr*2};
}
for(const k of ks){
const z=zc+(k+(T.what==='crossbeam'?(T.rank||0)*SHARED_OFF*Lh.side:0))*rr*2.2;
const p=[new THREE.Vector3(T.x-hw,T.yTop+rr,z),new THREE.Vector3(T.x-hw,T.yBot-rr,z),
new THREE.Vector3(T.x+hw,T.yBot-rr,z),new THREE.Vector3(T.x+hw,T.yTop+rr,z)];
if(HB){
const o=HB.Xb.clone().multiplyScalar(k*rr*2.2);
const pIn=Lh.eye.clone().add(o).addScaledVector(HB.Zo,-HB.face),pOut=Lh.eye.clone().add(o).addScaledVector(HB.Zo,HB.face);
const tOut=pOut.clone().addScaledVector(HB.Yb,-HB.tip),tIn=pIn.clone().addScaledVector(HB.Yb,-HB.tip);
turns.push([pIn,pOut],[pOut,tOut],[tOut,p[0]],[p[0],p[1]],[p[1],p[2]],[p[2],p[3]],[p[3],tIn],[tIn,pIn]);
}else turns.push([Lh.eye,p[0]],[p[0],p[1]],[p[1],p[2]],[p[2],p[3]],[p[3],Lh.eye]);
}
}
const tm=ropeMesh(turns,rr,ropeMat);
if(tm){tm.userData.falls={mast:mi,rove:!!BE,turns:BE?Math.max(2,Math.min(4,Math.round(mk.shroudFoot.turns||3))):3,ropeR:rr,lashRead:!!FT.lashRead,lash:FT.lash,
sharedOffsetM:+(SHARED_OFF*rr*2.2).toFixed(4),sharedOffsetSide:'outboard',
beams:lashings.filter(Lh=>Lh.side>0&&Lh.timber.what==='crossbeam').map(Lh=>({u:+(+Lh.timber.u).toFixed(3),rank:Lh.timber.rank||0,
sharers:Lh.timber.sharers||1,sharedWith:Lh.timber.sharedWith||[],offsetM:+((Lh.timber.rank||0)*SHARED_OFF*rr*2.2).toFixed(4)}))};lg.add(tm);}
lg.userData.mast=mi;
group.add(tag(lg,'shroudLashing'));
}
const RAT=0.3302;
if(mk.rig==='square')shroudPts.forEach(side=>{
if(side.length<2)return;
const rise=topY-base;
for(let h=RAT;h<rise*0.86;h+=RAT){
const t=h / rise;
const pts=side.map(([a,b])=>new THREE.Vector3(
a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t));
for(let i=0;i<pts.length-1;i++)ratSegs.push([pts[i],pts[i+1]]);
}
});
const rats=ropeMesh(ratSegs,0.017+B*0.0006,ropeMat);
if(rats)group.add(tag(rats,'ratline'));
const tiersDrawn=mk.rig==='square'
?(mk.only?Math.min(mk.only,segs.length):segs.length):1;
if(FINE&&mk.rig==='square'&&tiersDrawn>=2){
const platX=mxA(base+lower*LF.top);
const platY=base+lower*LF.top;
const platR=B*0.20;
const mxAt=mxA;
const topHead=base+lower*LF.heel+top*UH.tm.cross;
const TT=mk.topmastTop&&typeof mk.topmastTop.ofFootToHead==='number'&&mk.topmastTop.ofLowerTop>0?mk.topmastTop:null;
const tmHeadY=base+lower*LF.heel+top;
const ttY=TT?base+TT.ofFootToHead*(tmHeadY-base):0;
const ttR=TT?platR*TT.ofLowerTop:0;
const shHead=TT?ttY-ttR*0.25:topHead;
const futt=[],upPts=[[],[]],upSegs=[],upRats=[],tgSegs=[];
for(let s=0;s<mk.shrouds;s++){
const f=(s+1) / (mk.shrouds+1);
[1,-1].forEach((side,si2)=>{
const[a,b]=shroudPts[si2][s];
const stave=new THREE.Vector3().lerpVectors(a,b,0.80);
futt.push([stave,new THREE.Vector3(platX+(f-0.5)*platR*0.9,
platY,side*platR*0.85)]);
});
}
const nT=Math.max(2,Math.round(mk.shrouds*0.6));
for(let s=0;s<nT;s++){
const f=(s+1) / (nT+1);
[1,-1].forEach((side,si2)=>{
const a=new THREE.Vector3(platX+(f-0.5)*platR*1.0,
platY+B*0.01,side*platR*0.85);
const b=new THREE.Vector3(mxAt(shHead),shHead,side*B*0.022);
upSegs.push([a,b]);
upPts[si2].push([a,b]);
});
}
upPts.forEach(side=>{
if(side.length<2)return;
const rise=shHead-platY;
for(let h=RAT;h<rise*0.86;h+=RAT){
const t=h / rise;
const pts=side.map(([a,b])=>new THREE.Vector3().lerpVectors(a,b,t));
for(let i=0;i<pts.length-1;i++)upRats.push([pts[i],pts[i+1]]);
}
});
if(tiersDrawn>=3&&TT){
const tp=buildTop(ttR,mats.woodPale,(segR[1]?segR[1].b:B*0.014),S.year);
tp.position.set(mxAt(ttY),ttY,0);
tp.userData.topmastTop={mast:mi,y:+ttY.toFixed(4),base:+base.toFixed(4),head:+tmHeadY.toFixed(4),
r:+ttR.toFixed(4),lowerR:+platR.toFixed(4),shroudHeadY:+shHead.toFixed(4),from:'record'};
group.add(tag(tp,'top','Topmast top',
'A small round top on the topmast, under its cap, about half the width of the lower top. '
+'Ships carried one before about 1700; it spreads the topgallant shrouds, which set up at its rim. '
+"Read off Hocker's rig diagram of Vasa (1628)."));
const tgHead=base+lower*LF.heel+top*UH.tm.heel+tg*UH.tg.hounds;
const nG=Math.max(2,Math.round(mk.shrouds*0.35));
for(let s=0;s<nG;s++){
const f=(s+1) / (nG+1);
for(const side of[1,-1])
tgSegs.push([new THREE.Vector3(mxAt(ttY)+(f-0.5)*ttR,ttY+ttR*0.05,side*ttR*0.85),
new THREE.Vector3(mxAt(tgHead),tgHead,side*B*0.014)]);
}
}else if(tiersDrawn>=3){
const ctR=B*0.085;
const ct=new THREE.Group();
for(const dx of[-1,1]){
const bar=new THREE.Mesh(
new THREE.BoxGeometry(B*0.022,B*0.014,ctR*2.3),
mats.woodPale||woodDark);
bar.position.set(mxAt(topHead)+dx*B*0.020,topHead,0);
ct.add(bar);
}
ct.userData.mast=mi;
ct.userData.crossY=+topHead.toFixed(4);
group.add(tag(ct,'top','Crosstrees',
'The light spreaders at the topmast head — trestletrees and crosstrees without '
+'a platform. They spread the topgallant shrouds the way the top spreads the '
+"topmast's, one storey further up."));
const tgHead=base+lower*LF.heel+top*UH.tm.heel+tg*UH.tg.hounds;
const nG=Math.max(2,Math.round(mk.shrouds*0.35));
for(let s=0;s<nG;s++){
const f=(s+1) / (nG+1);
for(const side of[1,-1])
tgSegs.push([new THREE.Vector3(mxAt(topHead)+(f-0.5)*ctR,
topHead+B*0.008,side*ctR*0.9),
new THREE.Vector3(mxAt(tgHead),tgHead,side*B*0.014)]);
}
}
const fu=ropeMesh(futt,0.014+B*0.0006,ropeMat);
if(fu)group.add(tag(fu,'shroud','Futtock shrouds'));
const up=ropeMesh(upSegs,0.014+B*0.0007,ropeMat);
if(up){up.userData.topmastShrouds={mast:mi,headY:+shHead.toFixed(4)};group.add(tag(up,'shroud','Topmast shrouds'));}
const ur=ropeMesh(upRats,0.014+B*0.0005,ropeMat);
if(ur)group.add(tag(ur,'ratline','Topmast ratlines'));
const tgm=ropeMesh(tgSegs,0.010+B*0.0004,ropeMat);
if(tgm){tgm.userData.topgallantShrouds={mast:mi};group.add(tag(tgm,'shroud','Topgallant shrouds'));}
}
const gaffTopSeg=mk.rig==='gaff'&&mk.topmast&&segs.length>=2?segs[1]:0;
if(FINE&&gaffTopSeg>0&&onDeadeyes&&shroudPts[0].length){
const ctY=base+lower*0.975;
const ctR=B*0.085;
const tmFoot=base+lower*0.88;
const tmHounds=tmFoot+gaffTopSeg*0.93;
const ct=new THREE.Group();
for(const dx of[-1,1]){
const bar=new THREE.Mesh(
new THREE.BoxGeometry(B*0.016,B*0.011,ctR*2.3),
mats.woodPale||woodDark);
bar.position.set(mxA(ctY)+dx*B*0.018,ctY,0);
ct.add(bar);
}
ct.userData.gaffCrosstrees={mi,y:+ctY.toFixed(4),x:+mxA(ctY).toFixed(4),halfSpanM:+(ctR*1.15).toFixed(4)};
group.add(tag(ct,'top','Crosstrees at the lower masthead',
'Two light timbers athwart the lower masthead, on the trestletrees under the cap. '
+'They spread the topmast shrouds so that the shrouds pull on the topmast from '
+'out to each side; led straight down the mast, a shroud would hold nothing. '
+'The spread is a class figure, not read from a plate of this ship (r305).'));
const tSegs=[],built=[];
[1,-1].forEach((side,si2)=>{
const feet=shroudPts[si2].map(([a])=>a);
const aft=feet.reduce((m,a)=>(a.x>m.x?a:m),feet[0]);
const xs=feet.map(a=>a.x).sort((p,q)=>p-q);
const pitch=xs.length>1?(xs[xs.length-1]-xs[0]) / (xs.length-1):B*0.08;
const fx=aft.x+pitch;
const uA=aft.x / L+0.5,uF=fx / L+0.5;
const off=Math.abs(aft.z)-halfAtHeight(S,H,uA,aft.y);
const foot=new THREE.Vector3(fx,aft.y,side*(halfAtHeight(S,H,uF,aft.y)+off));
const tip=new THREE.Vector3(mxA(ctY),ctY+B*0.0055,side*ctR*1.12);
const head=new THREE.Vector3(mxA(tmHounds),tmHounds,side*(mastRAt(tmHounds)+0.014+B*0.0007));
tSegs.push([head,tip],[tip,foot]);
built.push({side,head:[head.x,head.y,head.z],tip:[tip.x,tip.y,tip.z],foot:[foot.x,foot.y,foot.z],
aftShroudFoot:[aft.x,aft.y,aft.z]});
});
const tsm=ropeMesh(tSegs,0.014+B*0.0007,ropeMat);
if(tsm){
tsm.userData.gaffTopShrouds={mi,tmFoot:+tmFoot.toFixed(4),tmHead:+(tmFoot+gaffTopSeg).toFixed(4),
hounds:+tmHounds.toFixed(4),ct:+ctY.toFixed(4),built};
group.add(tag(tsm,'shroud','Gaff topmast shrouds',
'One shroud a side from the topmast\'s hounds, out over the end of the crosstree and '
+'down to the rail one shroud-space abaft the lower shrouds. It holds the topmast '
+'against the sideways pull of the gaff topsail and the spring stay. No ratlines: '
+'a gaff topsail is worked from the deck. The lead is a class rule (r305).'));
}
}
}
});
S.masts.forEach((mk,mi)=>{
if(!mk.staysails||!mi)return;
const aftM=stayMasts[mi],fwdM=stayMasts[mi-1];
if(!aftM||!fwdM)return;
for(let k=0;k<mk.staysails;k++){
const t=mk.staysails===1?0.5:k / (mk.staysails-1);
const hiY=aftM.base+aftM.T*(0.55+0.38*t),loY=fwdM.base+fwdM.T*(0.33+0.38*t);
const hi=[aftM.ax(hiY),hiY],lo=[fwdM.ax(loY),loY];
if(S.staysails&&S.staysails.masts[mi]&&S.staysails.masts[mi][k]){buildCutStaysail(S,H,group,mats,mastTops,S.staysails.masts[mi][k],mi,k,{FURLED,FINE});continue;}
const onStay=mk.staysailOn&&S.standing?standingLayout(S,H,mastTops,S.standing).stays.find(q=>q.mi===mi&&q.name===mk.staysailOn[k]):null;
if(onStay){const a=onStay.pts[0],b=onStay.pts[1],dn=onStay.rr+0.05;hi[0]=a.x;hi[1]=a.y-dn;lo[0]=b.x;lo[1]=b.y-dn;}
const st=onStay&&FINE?null:ropeMesh([[new THREE.Vector3(lo[0],lo[1],0),
new THREE.Vector3(hi[0],hi[1],0)]],0.016+B*0.0005,ropeMat);
if(st)st.userData.staysail={mi,k,aftT:aftM.T,aftBase:aftM.base,fwdT:fwdM.T,fwdBase:fwdM.base,
hiY:+hi[1].toFixed(4),loY:+lo[1].toFixed(4)};
if(st)group.add(tag(st,'stay'));
const at=f=>[lo[0]+(hi[0]-lo[0])*f,lo[1]+(hi[1]-lo[1])*f];
const tack=at(0.08),head=at(0.90);
const clew=[hi[0]-(hi[0]-lo[0])*0.24,lo[1]+(hi[1]-lo[1])*0.10];
const ss=FURLED
?makeFurl(new THREE.Vector3(at(0.04)[0],at(0.04)[1],0),
new THREE.Vector3(at(0.28)[0],at(0.28)[1],0),
triA2(tack,head,clew),furlMat(mats),group,{})
:makeTriSail(tack,head,clew,group,0.028,0.96);
if(ss&&onStay)ss.userData.staysailOn={mi,k,name:onStay.name};
if(ss)ss.position.z=onStay?0:(k-(mk.staysails-1) / 2)*B*0.020;
}
});
if(S.bowsprit){
const u0=0.02,BSP=bowspritOf(S,H);
const x0=BSP.x0;
const SG=BSP.G||null,len=SG?SG.len:L*S.bowsprit;
const islS=H.islandOf(u0);
const spritDeck=BSP.heelM?BSP.y0:islS&&islS.spritHeel!=='main'?H.islandDeck(u0):deckAt(u0);
const steeve=BSP.steeve;
const bg=SG?sparGeometry(SG,Array.from({length:13},(_,k)=>[len*k / 12,0,SG.R(len*k / 12)])):new THREE.CylinderGeometry(B*0.010,B*0.020,len,16);
if(SG){const hm=new THREE.Mesh(sparGeometry(SG,Array.from({length:5},(_,k)=>[-SG.bed*(1-k / 4),0,SG.R(-SG.bed*(1-k / 4))])),woodDark);hm.userData.spritHeel=SG.bed;group.add(tag(hm,'bowsprit','Bowsprit, its heel inboard'));}
else if(BSP.heelM){const hg=new THREE.Mesh(new THREE.CylinderGeometry(B*0.020,B*0.020,BSP.heelM,16),woodDark);
hg.rotation.z=Math.PI / 2-steeve;hg.position.set(x0+Math.cos(steeve)*BSP.heelM / 2,spritDeck-Math.sin(steeve)*BSP.heelM / 2,0);hg.userData.spritHeel=BSP.heelM;group.add(tag(hg,'bowsprit','Bowsprit, its heel inboard'));}
const bm=new THREE.Mesh(bg,woodDark);
if(!SG){bm.rotation.z=Math.PI / 2-steeve;
bm.position.set(x0-Math.cos(steeve)*len / 2,
spritDeck+Math.sin(steeve)*len / 2,0);}
group.add(tag(bm,'bowsprit'));
if(SG)buildSpritGear(S,H,group,mats,SG);
const spritAt=f=>[x0-Math.cos(steeve)*len*f,
spritDeck+Math.sin(steeve)*len*f];
if(S.headsails&&!SG){
const bobX=BSP.heelM?headLayout(S,H):null;
const stemFoot=bobX?new THREE.Vector3(bobX.X(S.headTable.bobstayAtFt[0]),bobX.Y(S.headTable.bobstayAtFt[1]),0):new THREE.Vector3(x0+B*0.03,0.5,0);
const bobSegs=[0.52,0.93].map(f=>{
const p=spritAt(f);
return[stemFoot,new THREE.Vector3(p[0],p[1]-B*0.012,0)];
});
const bob=ropeMesh(bobSegs,0.030+B*0.0008,ropeMat);
if(bob)group.add(tag(bob,'stay','Bobstay',
'The chain from the stem at the waterline that holds the bowsprit DOWN. Every '
+'headsail stay pulls up on the spar; this is the counter-pull that keeps it in '
+'the ship.'));
}
if(S.headsails&&S.masts&&S.masts.length){
const fm=S.masts[0];
const steelMain=(S.lwl+S.beam) / 2;
const fbase=deckAt(fm.at);
const flower=mastLowerOf(fm,steelMain,fbase,S);
const fx=(fm.at-0.5)*L+H.rake(fm.at);
const hounds=fbase+flower*0.78;
const truck=fbase+(fm.topmast?flower*0.88+flower*0.52*0.80
:fm.rig==='square'?flower*lowerHeadOf(S,fm,flower).heel+squareStackOf(fm,flower,flower+mastStepOf(S,fm),S).top*0.72
:flower*0.94);
const n=S.headsails;
for(let k=0;k<n;k++){
const t=n===1?0.6:k / (n-1);
const jib=SG&&k===n-1,sTack=!SG?0:jib?SG.s0+(SG.s1-SG.s0)*0.95:SG.len*0.90;
const tackV=SG?SG.at(sTack,jib?SG.off+SG.rj(sTack)+0.06:SG.overBoom(sTack)+0.06):null;
const tack=SG?[tackV.x,tackV.y]:spritAt(0.10+0.86*t);
const headY=hounds+(truck-hounds)*(SG?(n===1?1:0.72+0.28*t):t);
const head=[fx+Math.tan((fm.rake||0)*Math.PI / 180)*(headY-fbase),headY];
if(S.staysails&&S.staysails.head&&SG){const M0=mastTops.find(q=>q.mi===0);head[1]=M0.tmHead+(jib?0.60:-0.10);head[0]=M0.ax(head[1]);}
if(S.staysails&&S.staysails.head&&S.staysails.head[k]&&SG){buildCutStaysail(S,H,group,mats,mastTops,S.staysails.head[k],0,k,{FURLED,FINE},{tack,head,sTack,SG});continue;}
const staySeg=[new THREE.Vector3(tack[0],tack[1],0),
new THREE.Vector3(head[0],head[1],0)];
const st=ropeMesh([staySeg],0.020+B*0.0006,ropeMat);
if(st)group.add(tag(st,'stay'));
const luff=Math.hypot(head[0]-tack[0],head[1]-tack[1]);
const clew=[tack[0]+(fx-tack[0])*0.52,tack[1]+luff*0.13];
let hs;
if(FURLED){
const luff2=Math.hypot(head[0]-tack[0],head[1]-tack[1]);
const halfF=Math.min(0.14,(luff2*0.075) / len);
const fT=0.10+0.86*t;
const onSpar=sq=>{const p=SG.at(sq,SG.overBoom(sq)+0.10-B*0.012 / Math.cos(steeve));return[p.x,p.y];};
const bA=SG?onSpar(sTack-2.6):spritAt(Math.max(0.02,fT-halfF)),bB=SG?onSpar(sTack-0.1):spritAt(Math.min(0.98,fT+halfF));
hs=makeFurl(new THREE.Vector3(bA[0],bA[1]+B*0.012,0),
new THREE.Vector3(bB[0],bB[1]+B*0.012,0),
triA2(tack,head,clew),furlMat(mats),group,{});
}else{
hs=makeTriSail(tack,head,clew,group,0.020,0.97);
}
if(hs)hs.position.z=(k-(n-1) / 2)*B*0.032;
}
}
}
S.__spars=spars;S.__mastTops=mastTops;
return sails;
}
function staysailCut(R,clothIn){
const k=R.scale,Y=0.9144*k,c=clothIn*0.0254*k;
const tack=[0,-(R.footGoreIn||0)*R.foot*0.0254*k],clew=[R.foot*c,0],peek=[R.foot*c,R.leechYd*Y];
const nock=R.buntYd?[(R.gored||0)*c,R.buntYd*Y]:tack;
const d=[peek[0]-nock[0],peek[1]-nock[1]],edge=Math.hypot(d[0],d[1]),cs=d[0] / edge,sn=d[1] / edge;
const loc=p=>{const x=p[0]-nock[0],y=p[1]-nock[1];return[x*cs+y*sn,-x*sn+y*cs];};
return{tack:loc(tack),nock:[0,0],peek:[edge,0],clew:loc(clew),edge};
}
function staysailStay(S,H,mastTops,R,mi){
const V=(x,y,z)=>new THREE.Vector3(x,y,z||0),Q=standingLayout(S,H,mastTops,S.standing).stays,st=n=>Q.find(q=>q.name===n);
const own=st(R.on);if(own)return{lo:own.pts[1].clone(),hi:own.pts[0].clone(),rr:own.rr,own:false};
const m=mastTops.find(q=>q.mi===mi),f=mastTops.find(q=>q.mi===mi-1),rr=(R.stayCircM||0.1) / (2*Math.PI);
if(R.stay==='middle'){
const y=(st('Main topmast stay').pts[1].y+st('Main topgallant stay').pts[1].y) / 2,hy=st('Main topmast stay').pts[0].y-0.02;
return{lo:V(f.ax(y)+f.rAt(y)+rr,y),hi:V(m.ax(hy),hy,m.rAt(hy)+rr+0.05),rr,own:true,ring:{p:V(f.ax(y),y),r:f.rAt(y)}};
}
const T=st('Main topgallant stay'),d=T.pts[1].clone().sub(T.pts[0]).normalize(),y=f.tmHead-0.95;
return{lo:V(f.ax(y)+f.rAt(y)+rr+0.05,y),hi:T.pts[0].clone().addScaledVector(d,6*0.3048),rr,own:true,ring:{p:V(f.ax(y),y),r:f.rAt(y)}};
}
function buildCutStaysail(S,H,group,mats,mastTops,R,mi,k,{FURLED,FINE},HD){
const V=(x,y,z)=>new THREE.Vector3(x,y,z||0),ropeMat=mats.ropeSolid||mats.spar,L=S.lwl,B=S.beam,cut=staysailCut(R,S.staysails.clothIn);
const ST=HD?{lo:V(HD.tack[0],HD.tack[1]),hi:V(HD.head[0],HD.head[1]),rr:0.020+B*0.0006,own:true}:staysailStay(S,H,mastTops,R,mi);
if(ST.own||!FINE){
const m=ropeMesh([[ST.lo,ST.hi]],ST.rr,ropeMat);
if(m){m.userData.staysailStay={name:R.on,mi,pts:[ST.hi.toArray(),ST.lo.toArray()]};
group.add(tag(m,'stay',R.on,`The rope the ${R.name[0].toLowerCase() + R.name.slice(1)} is bent to with hanks. The sail is hoisted and hauled down along it.`));}
if(ST.ring){const t=new THREE.Mesh(new THREE.TorusGeometry(ST.ring.r+ST.rr,ST.rr,8,20),ropeMat);t.rotation.x=Math.PI / 2;t.position.copy(ST.ring.p);group.add(tag(t,'stayFit',`Strap of the ${R.on[0].toLowerCase() + R.on.slice(1)}`));}
}
const X=ST.hi.clone().sub(ST.lo),len=X.length();X.normalize();
const th=R.leeDeg*Math.PI / 180,Y0=V(-X.y,X.x,0).normalize(),Z0=V(0,0,1),Z=new THREE.Vector3(),Y=new THREE.Vector3();
Y.copy(Y0).multiplyScalar(Math.cos(th)).addScaledVector(Z0,-Math.sin(th));Z.crossVectors(X,Y).normalize();Y.crossVectors(Z,X);
const dn=ST.rr+0.05,sPeek=HD?Math.min(len-0.3,cut.edge+0.15):len-R.downM;
const O=ST.lo.clone().addScaledVector(X,sPeek-cut.edge).addScaledVector(Y0,-dn);
const M=new THREE.Matrix4().makeBasis(X,Y,Z).setPosition(O),at=p=>V(p[0],p[1]).applyMatrix4(M);
const C3={tack:at(cut.tack),nock:at(cut.nock),peek:at(cut.peek),clew:at(cut.clew)};
const info={name:R.name,on:R.on,mi,k,head:!!HD,sNock:sPeek-cut.edge,len};
let o;
if(FURLED){
const area=Math.abs(shoelace([cut.tack,cut.nock,cut.peek,cut.clew]));
if(HD){const SG=HD.SG,on=q=>{const p=SG.at(q,SG.overBoom(q)+0.10);return V(p.x,p.y);};o=makeFurl(on(HD.sTack-(k?7.5:2.8)),on(HD.sTack-0.1),area,furlMat(mats),group,{});}
else o=makeFurl(ST.lo.clone().addScaledVector(X,Math.max(0.6,len*0.06)).addScaledVector(Y0,-dn+0.02),ST.lo.clone().addScaledVector(X,len*0.30).addScaledVector(Y0,-dn+0.02),area,furlMat(mats),group,{});
if(o)o.userData.staysailOn={mi,k,name:R.on};
return;
}
o=R.buntYd?makeQuadSail(cut.tack,cut.nock,cut.peek,cut.clew,group,0.024,['head'],0.12):makeTriSail(cut.tack,cut.peek,cut.clew,group,0.018,0.98);
o.applyMatrix4(M);
o.userData.part={ ...o.userData.part,name:R.name};
o.userData.staysailOn={mi,k,name:R.on,head:!!HD};
o.userData.staysailCut=info;
if(!FINE)return;
const uOf=x=>{let a=0.001,b=0.999;for(let i=0;i<40;i++){const q=(a+b) / 2;if((q-0.5)*L+H.rake(q)<x)a=q;else b=q;}return(a+b) / 2;};
const gun=(x,s)=>{const u=uOf(x),it=H.islandTop(u),y=Math.max(H.sheer(u),it===null?-1e9:it)+0.45;return V(x,y,s*(sideOver(S,H,u,y)-0.08));};
const shroudPt=(m,y,s)=>{
if(y>m.topY){const f=(y-m.topY) / (m.tmHead-m.topY),R0=B*0.20;return V(m.ax(m.topY)+R0*0.62,m.topY,s*R0*0.95).lerp(V(m.ax(m.tmHead),m.tmHead,s*m.rAt(m.tmHead)),f);}
const mk=S.masts[m.mi],x1=shroudFeet(S,H,mk,true).chan.x1-2.2,t=channelTopAt(S,H,x1),C=channelRecordOf(S,mk),foot=V(t.x,t.y,s*(t.z+C.breadthM));
return V(m.ax(m.topY),m.topY,s*0.35).lerp(foot,(m.topY-y) / (m.topY-foot.y));};
const ends={halyard:[[C3.peek,ST.hi.clone().addScaledVector(X,-0.7).addScaledVector(Y0,ST.rr+0.04)]],tack:[],sheet:[]};
const put=(w,from,s)=>!w?null:w.gunX!==undefined?gun(w.gunX,s):w.shroud!==undefined?shroudPt(mastTops.find(q=>q.mi===w.shroud),from.y-(w.below||1.5),s)
:w.deckX!==undefined?(()=>{const u=uOf(w.deckX),t=H.topDeck(u);return V(w.deckX,(t===null?H.deck(u)+deckCamberAt(S,H,u,0):t)+0.02,0);})():null;
if(R.tackTo)for(const s of R.tackTo.deckX!==undefined?[1]:[1,-1]){const e=put(R.tackTo,C3.tack,s);if(e)ends.tack.push([C3.tack,e]);}
if(HD)ends.tack=ends.halyard=[];
if(R.sheetTo){const e=put(R.sheetTo,C3.clew,1);if(e)ends.sheet.push([C3.clew,e]);}
for(const kind of['halyard','tack','sheet']){if(!ends[kind].length)continue;
const m=ropeMesh(ends[kind],0.016,ropeMat);if(!m)continue;
m.userData.staysailGear={kind,name:R.name,segs:ends[kind].map(q=>q.map(p=>p.toArray().map(x=>+x.toFixed(3))))};
group.add(tag(m,'staysailGear',`${R.name}: ${kind}`));}
const bl=new THREE.SphereGeometry(0.11,10,8);bl.scale(1,1.2,0.7);
for(const p of[C3.clew, ...ends.sheet.map(q=>q[1]), ...ends.tack.map(q=>q[1])]){const b=new THREE.Mesh(bl,mats.woodDark);b.position.copy(p);group.add(tag(b,'staysailGear',`${R.name}: block`));}
}
function shoelace(P){let a=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];});return a / 2;}
function buildCoils(S,group,mats){
const bel=S.__belay;if(!bel||!bel.belayed.length)return;
const belayed=bel.belayed,BELAY=bel.spec,ropeMat=mats.ropeSolid||mats.spar;
const cm=new THREE.Mesh(coilGeometry(belayed.map(b=>({x:b.pin[0],y:b.pin[1],z:b.pin[2],coil:b.coil})),BELAY.railT),ropeMat);
cm.userData.coils=belayed.map(b=>({part:b.part,side:b.side,pin:b.pin,
top:+(b.coil?b.pin[1]-0.085+0.024:b.pin[1]-0.105+0.024).toFixed(3),bottom:+(b.coil?b.pin[1]-0.085-2*b.coil.b-0.024:b.pin[1]-0.105-0.55-0.024).toFixed(3)}));
group.add(tag(cm,'coil','Coils',
`The falls of ${belayed.length} lines (${[...new Set(belayed.map(b => b.part))].map(p => { const n = belayed.filter(b => b.part === p).length; return n + ' ' + p + (n > 1 ? 's' : ''); }).join(', ')}) `+
'coiled and hung on their belaying pins under their rail — the pin rail along the bulwark, the fife rail at a mast’s foot, or the cross-piece of its bitts: a 0.55 m hank a pin, a class figure — a coil is sized to the hand that makes it up, not to the ship.'));
}
class SharedV3 extends THREE.Vector3{clone(){return this;}}
class SharedV2 extends THREE.Vector2{clone(){return this;}}
const SHIP_LIGHT={uSun:{value:new SharedV3(0.5,0.72,0.42).normalize()},uUp:{value:new SharedV3(0,1,0)},
uLightK:{value:new SharedV2(1,1)},uSunC:{value:new SharedV3(1,1,1)}};
function setLight(dir,up,sunK,skyK,tint){
if(tint)SHIP_LIGHT.uSunC.value.copy(tint);else SHIP_LIGHT.uSunC.value.set(1,1,1);
SHIP_LIGHT.uSun.value.copy(dir).normalize();
if(up)SHIP_LIGHT.uUp.value.copy(up).normalize();else SHIP_LIGHT.uUp.value.set(0,1,0);
SHIP_LIGHT.uLightK.value.set(sunK===undefined?1:sunK,skyK===undefined?1:skyK);
}
class ShipMaterial extends THREE.ShaderMaterial{
constructor(p){super(p);this.lights=true;
const U=THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
for(const k in U)if(!this.uniforms[k])this.uniforms[k]=U[k];}
}
function castShadows(obj){
obj.traverse(o=>{if(o.isMesh){o.castShadow=![].concat(o.material).some(m=>m&&m.colorWrite===false);o.receiveShadow=true;}});
}
function fitSun(light,dir,C,r){
const c=light.shadow.camera;
if(c.right!==r){c.left=-r;c.right=r;c.top=r;c.bottom=-r;c.near=r;c.far=r*5;c.updateProjectionMatrix();}
light.position.copy(dir).normalize().multiplyScalar(r*3).add(C);
light.target.position.copy(C);light.target.updateMatrixWorld();
light.shadow.bias=-0.0011;
light.shadow.normalBias=2.5*2*r / light.shadow.mapSize.x;
}
const SAIL_VERT=SHADERS['SAIL_VERT.vert'];
const SAIL_FRAG=SHADERS['SAIL_FRAG.frag'];
function makeSail(x,yTop,width,height,mat,group,kind,trim,reef,discs){
const NW=28,NH=20;
const pos=[],uvs=[],idx=[];
const roach=kind==='square'?0.085:0.03;
const hollow=0.022;
const cloth0=(u,v)=>{
const arch=Math.sin(Math.PI*u);
const xw=(u-0.5)*width*(1-hollow*arch*0.55);
const footY=-height+roach*height*arch;
const y=footY*v;
const chord=Math.pow(arch,0.72)*(1.0+0.30*Math.cos(Math.PI*(u-0.40)));
const depth=width*0.115*(0.35+0.65*Math.pow(v,0.75));
let z=Math.max(0,chord)*depth+leechBow(u,v,width);
const p=[xw,y],hw=width / 2,K=[[-hw,0],[hw,0],[hw,-height],[-hw,-height]];
const crease=cornerFan(p,K[0],K[1],K[3])+cornerFan(p,K[1],K[2],K[0])+cornerFan(p,K[2],K[3],K[1])+cornerFan(p,K[3],K[0],K[2]);
const slack=Math.sin(u*Math.PI*2.0+v*4.0)*arch*Math.pow(v,2.0)*width*0.005;
z=heldBySpar(z+crease+slack,height*v*SQ_HEAD);
return[xw,y,z];
};
const drapes=[];
if(kind==='square'&&Array.isArray(discs)&&discs.length){
const CLR=0.04,ang=Math.PI / 2+(trim||0),cA=Math.cos(ang),sA=Math.sin(ang);
const NS=240;
for(const d of discs){
const dx=d.x-x,dy=d.y-yTop;
const pts=topOutline(d.r,d.year,d.mastR).map(([px,py,pz,h0,h1])=>{
const hx=dx+px,hz=pz;
return{lx:hx*cA-hz*sA,lz:hx*sA+hz*cA,y0:dy+h0,y1:dy+h1,rho:CLR+py};
}).filter(p=>p.y0<=0&&p.y1>=-height);
if(!pts.length)continue;
const P=new Float64Array(NS+1),VA=new Float64Array(NS+1).fill(1),VB=new Float64Array(NS+1),X=new Float64Array(NS+1);
let any=0;
const R=d.r;
for(let k=0;k<=NS;k++){
const u=k / NS,xw=cloth0(u,0)[0],footY=cloth0(u,1)[1];
X[k]=xw;
let need=0;
for(const p of pts){
const q=xw-p.lx;
if(Math.abs(q)>=p.rho)continue;
const va=Math.max(0,p.y1 / footY-1 / NH),vb=Math.min(1,p.y0 / footY+1 / NH);
if(vb<=va)continue;
if(va<VA[k])VA[k]=va;if(vb>VB[k])VB[k]=vb;
const zFront=p.lz-Math.sqrt(p.rho*p.rho-q*q);
for(let t=0;t<=4;t++){
const v=va+(vb-va)*t / 4;
need=Math.max(need,-cloth0(u,v)[2]-zFront);
}
}
P[k]=need;if(need>any)any=need;
}
let last=-1;
for(let k=0;k<=NS;k++)if(VB[k]>VA[k])last=k;else if(last>=0){VA[k]=VA[last];VB[k]=VB[last];}
last=-1;
for(let k=NS;k>=0;k--)if(VB[k]>VA[k])last=k;else if(last>=0){VA[k]=VA[last];VB[k]=VB[last];}
if(!(any>0))continue;
const Ps=new Float64Array(NS+1);
for(let k=0;k<=NS;k++){
let m=0;
for(let k2=0;k2<=NS;k2++)if(P[k2]>0)m=Math.max(m,P[k2]*Math.max(0,1-Math.abs(X[k]-X[k2]) / R));
Ps[k]=m;
}
drapes.push({Ps,VA,VB,d,push:any});
}
}
const drapeAt=(u,v)=>{
if(!drapes.length)return 0;
let D=0;
const f=Math.min(1,Math.max(0,u))*240,k=Math.min(239,Math.floor(f)),w=f-k;
for(const dr of drapes){
const p=dr.Ps[k]*(1-w)+dr.Ps[k+1]*w;
if(!(p>0))continue;
const va=Math.max(dr.VA[k],1 / NH),vb=dr.VB[k];
const T=v<va?Math.sin(Math.PI / 2*v / va):v>vb?Math.sin(Math.PI / 2*(1-v) / (1-vb)):1;
D=Math.max(D,p*Math.max(0,T));
}
return D;
};
for(let i=0;i<=NW;i++){
const u=i / NW;
for(let j=0;j<=NH;j++){
const v=j / NH;
const[xw,y,z]=cloth0(u,v);
pos.push(xw,y,-(z+drapeAt(u,v)));
uvs.push(u,v);
}
}
const row=NH+1;
for(let i=0;i<NW;i++)
for(let j=0;j<NH;j++){
const a=i*row+j;
idx.push(a,a+row,a+1,a+1,a+row,a+row+1);
}
const surface=(u,v)=>{
const[xw,y,z]=cloth0(u,v);
return[xw,y,-(z+drapeAt(u,v))];
};
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
g.setIndex(idx);
g.computeVertexNormals();
const rb=reef&&Array.isArray(reef.bands)?reef.bands.slice(0,3):[];
const sailMat=new ShipMaterial({
vertexShader:SAIL_VERT,fragmentShader:SAIL_FRAG,side:THREE.DoubleSide,
uniforms:{uPanels:{value:Math.max(4,Math.round(width / 0.61))},
...SHIP_LIGHT,
uReefOn:{value:rb.length?1:0},uReefAt:{value:new THREE.Vector3(rb[0]!==undefined?rb[0]:-1,rb[1]!==undefined?rb[1]:-1,rb[2]!==undefined?rb[2]:-1)},
uReefN:{value:rb.length},uReefW:{value:rb.length?reef.bandM / 2:0},uReefPitch:{value:rb.length?reef.n:1},
uSailM:{value:new THREE.Vector2(width,height)}},
});
const m=new THREE.Mesh(g,sailMat);
m.userData.surface=surface;m.userData.grid={NW,NH};
m.userData.drapeAt=drapes.length?drapeAt:null;
m.userData.drape=drapes.map(dr=>({name:dr.d.name,y:+dr.d.y.toFixed(3),r:+dr.d.r.toFixed(3),pushM:+dr.push.toFixed(3),
clearM:0.04,from:'class: the cloth bears on the top, 4 cm off its outline'}));
m.userData.reef=rb.length?{bands:rb,n:reef.n,pitchM:reef.pitchM,bandM:reef.bandM,widthM:+width.toFixed(3),dropM:+height.toFixed(3),tier:reef.tier,mast:reef.mast,from:reef.from}:null;
m.position.set(x,yTop,0);
if(kind==='square')m.rotation.y=Math.PI / 2+(trim||0);
m.userData.kind=kind;
group.add(tag(m,'sail',null,rb.length?PARTS.sail.what+` This ${reef.tier} carries ${rb.length === 1 ? 'one reef band' : rb.length + ' reef bands'} at ${rb.map(b => b.toFixed(2)).join(', ')} of its drop — a doubled strip ${reef.bandM.toFixed(2)} m wide with ${reef.n} eyelets across it at ${reef.pitchM.toFixed(2)} m, the reef points rove through them — ${reef.from}.`:null));
return m;
}
function distToLine(P,A,B){
const dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy);
return L>1e-9?Math.abs(dx*(P[1]-A[1])-dy*(P[0]-A[0])) / L
:Math.hypot(P[0]-A[0],P[1]-A[1]);
}
function heldBySpar(z,d){
const cap=d*0.58;
return cap>1e-9?z / Math.pow(1+Math.pow(Math.abs(z) / cap,4),0.25):0;
}
const SQ_HEAD=0.78;
function leechBow(u,v,width){return width*0.022*Math.sin(Math.PI*v)*(1-Math.sin(Math.PI*u));}
const CREASES=5,CREASE_STEEP=36;
function cornerFan(P,C,E1,E2){
const a=[E1[0]-C[0],E1[1]-C[1]],b=[E2[0]-C[0],E2[1]-C[1]],r=[P[0]-C[0],P[1]-C[1]];
const d=Math.hypot(r[0],r[1]),s=0.2*Math.min(Math.hypot(a[0],a[1]),Math.hypot(b[0],b[1]));
if(d<1e-6||s<1e-6)return 0;
const ang=(p,q)=>Math.atan2(p[0]*q[1]-p[1]*q[0],p[0]*q[0]+p[1]*q[1]);
const whole=ang(a,b),f=Math.min(1,Math.max(0,ang(a,r) / whole)),q=d / s;
return Math.sin(Math.PI*CREASES*f)*q*q*Math.exp(2*(1-q))*(2*Math.abs(whole)*s / CREASES) / CREASE_STEEP;
}
function makeTriSail(A,B,C,group,belly,leechPull,footSpar){
const N=30,pos=[],uvs=[],idx=[];
const lerp=(P,Q,t)=>[P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t];
const head=Math.hypot(B[0]-A[0],B[1]-A[1]);
const pull=leechPull===undefined?1.0:leechPull;
const ctrl=[A[0]+((B[0]+C[0]) / 2-A[0])*pull,
A[1]+((B[1]+C[1]) / 2-A[1])*pull];
const DEPTH=1.15;
for(let i=0;i<=N;i++){
const sA=i / N;
const w=[(1-sA)*(1-sA)*B[0]+2*sA*(1-sA)*ctrl[0]+sA*sA*C[0],
(1-sA)*(1-sA)*B[1]+2*sA*(1-sA)*ctrl[1]+sA*sA*C[1]];
const Hd=w;
const span=Math.sin(Math.PI*Math.pow(sA,0.62));
for(let j=0;j<=N;j++){
const t=1-j / N;
const P=lerp(A,Hd,t);
const draft=Math.sin(Math.PI*Math.pow(t,0.72));
const sag=Math.pow(t,2.2)*(0.55+0.80*Math.pow(1-sA,1.4));
const prof=draft*0.82+sag*0.40;
let z=prof*span*head*belly*DEPTH;
const slack=Math.min(1.0,belly / 0.055);
z+=(cornerFan(P,A,B,C)+cornerFan(P,B,C,A)+cornerFan(P,C,A,B))*slack;
z+=Math.sin(sA*5.0+t*4.0)*span*Math.pow(t,1.5)*head*0.005*slack;
let dSpar=distToLine(P,A,B);
if(footSpar)dSpar=Math.min(dSpar,distToLine(P,A,C));
z=heldBySpar(z,dSpar);
pos.push(P[0],P[1],z);
if(footSpar)uvs.push(sA,t);else uvs.push(t,sA);
}
}
const row=N+1;
for(let i=0;i<N;i++)
for(let j=0;j<N;j++){
const a=i*row+j;
idx.push(a,a+row,a+1,a+1,a+row,a+row+1);
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
g.setIndex(idx);
g.computeVertexNormals();
const m=new THREE.Mesh(g,new ShipMaterial({
vertexShader:SAIL_VERT,fragmentShader:SAIL_FRAG,side:THREE.DoubleSide,
uniforms:{uPanels:{value:Math.max(4,Math.round((footSpar?head:distToLine(A,B,C)) / 0.61))},
...SHIP_LIGHT},
}));
m.userData.kind='tri';
m.userData.held=footSpar?['head','foot']:['head'];
group.add(tag(m,'sail'));
return m;
}
function makeQuadSail(A,B,C,D,group,belly,held,slackK){
const HELD=held||['luff','head'],slack=slackK===undefined?1:slackK;
const N=30,pos=[],uvs=[],idx=[];
const lerp=(P,Q,t)=>[P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t];
const chord=Math.hypot(D[0]-A[0],D[1]-A[1]);
const DEPTH=1.15;
for(let i=0;i<=N;i++){
const su=i / N;
const foot=lerp(A,D,su),head=lerp(B,C,su);
for(let j=0;j<=N;j++){
const sv=j / N;
const P=lerp(foot,head,sv);
const draft=Math.sin(Math.PI*Math.pow(su,0.72));
const vert=Math.sin(Math.PI*Math.pow(sv,0.62));
const sag=Math.pow(su,2.2)*(0.50+0.70*Math.pow(sv,1.4))*
Math.sin(Math.PI*Math.pow(sv,0.75));
let z=(draft*vert*0.82+sag*0.40)*chord*belly*DEPTH;
z+=(cornerFan(P,A,B,D)+cornerFan(P,B,C,A)+cornerFan(P,C,D,B)+cornerFan(P,D,A,C))*slack;
z+=Math.sin(su*5.0+sv*4.0)*draft*vert*chord*0.005*slack;
let dSpar=Infinity;
if(HELD.includes('head'))dSpar=Math.min(dSpar,distToLine(P,B,C));
if(HELD.includes('luff'))dSpar=Math.min(dSpar,distToLine(P,A,B));
if(HELD.includes('foot'))dSpar=Math.min(dSpar,distToLine(P,A,D));
z=heldBySpar(z,dSpar);
pos.push(P[0],P[1],z);
uvs.push(su,1-sv);
}
}
const row=N+1;
for(let i=0;i<N;i++)
for(let j=0;j<N;j++){
const a=i*row+j;
idx.push(a,a+row,a+1,a+1,a+row,a+row+1);
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
g.setIndex(idx);
g.computeVertexNormals();
const m=new THREE.Mesh(g,new ShipMaterial({
vertexShader:SAIL_VERT,fragmentShader:SAIL_FRAG,side:THREE.DoubleSide,
uniforms:{uPanels:{value:Math.max(4,Math.round(chord / 0.61))},
...SHIP_LIGHT},
}));
m.userData.kind='quad';
m.userData.held=HELD.slice();
group.add(tag(m,'sail'));
return m;
}
function makeFurl(A,B,area,mat,group,o){
o=o||{};
const axis=new THREE.Vector3().subVectors(B,A);
const len=axis.length();
if(len<0.05)return null;
axis.multiplyScalar(1 / len);
const r0=o.radius!==undefined?o.radius
:Math.max(0.05,Math.sqrt((area*0.055) / (Math.PI*Math.max(len,0.1))));
const up=Math.abs(axis.y)>0.94?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);
const e1=new THREE.Vector3().crossVectors(up,axis).normalize();
const e2=new THREE.Vector3().crossVectors(axis,e1).normalize();
const NA=Math.max(24,Math.min(64,Math.round(len / 0.5))),NR=12;
const nG=Math.max(3,Math.round(len / 2.0));
const pos=[],idx=[];
for(let i=0;i<=NA;i++){
const t=i / NA;
let R=r0*Math.pow(Math.max(0,Math.sin(Math.PI*t)),0.30);
if(o.bunt)R*=0.72+0.68*Math.exp(-Math.pow((t-0.5) / 0.16,2));
const Rs=R;
R*=1-0.24*Math.pow(0.5+0.5*Math.cos(2*Math.PI*t*nG),5.0);
const P=new THREE.Vector3().copy(A).addScaledVector(axis,t*len);
if(o.seat){
const sparR=o.seat.sparRAt?o.seat.sparRAt(t):o.seat.sparR;
const need=(1.085*Rs+o.seat.clear-sparR) / Math.max(sparR+Rs,1e-6);
const lean=o.seat.plane===false?o.seat.lean0:Math.max(o.seat.lean0,Math.asin(Math.max(-1,Math.min(1,need))));
P.addScaledVector(o.seat.dir,(sparR+Rs)*Math.cos(lean))
.addScaledVector(o.seat.fwd,(sparR+Rs)*Math.sin(lean));
}else{
P.addScaledVector(e2,-r0*0.30);
}
for(let j=0;j<=NR;j++){
const th=(j / NR)*Math.PI*2;
const rr=R*(1+0.05*Math.sin(th*5+t*31)+0.035*Math.sin(th*9-t*57));
pos.push(P.x+(e1.x*Math.cos(th)+e2.x*Math.sin(th))*rr,
P.y+(e1.y*Math.cos(th)+e2.y*Math.sin(th))*rr,
P.z+(e1.z*Math.cos(th)+e2.z*Math.sin(th))*rr);
}
}
const row=NR+1;
for(let i=0;i<NA;i++)
for(let j=0;j<NR;j++){
const a=i*row+j;
idx.push(a,a+1,a+row,a+1,a+row+1,a+row);
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);
g.computeVertexNormals();
const m=new THREE.Mesh(g,mat);
m.userData.kind='furl';
group.add(tag(m,'sail',o.name||'Furled sail',
'The canvas stowed: rolled along the spar it is bent to and lashed with gaskets. The '
+'roll\'s girth is the sail\'s own area put back on the spar, which is why a course '
+'stows fat and a royal thin.'
+(o.seat&&o.seat.card?' '+o.seat.card:'')
+(o.card?' '+o.card:'')));
return m;
}
function furlMat(mats){
return mats.furl||(mats.furl=new THREE.MeshStandardMaterial(
{color:new THREE.Color(0.185,0.163,0.118),roughness:0.94}));
}
const PARTS={
boat:{stage:6,name:"Ship's boat",
what:'Stowed under curved davits on the boat deck. The davits curve because the '
+'boat must clear a side that flares or tumbles home on the way down. The '
+'NUMBER of them was set by Board of Trade rules scaling boats to tonnage '
+'rather than to people, unrevised as ships grew — which is how Titanic '
+'sailed legally with 20 boats for 2,224 aboard.'},
stowage:{stage:7,name:'Stowed gear',
what:'Gear lying on the floor of an open hull. A hull with no deck hides '
+'nothing: what she carries sits in the bottom, in sight over the rail.'},
vent:{stage:4,name:'Cowl ventilator',
what:'Turned into the wind to drive air below decks. Before mechanical '
+'ventilation, a coal-fired boiler room, a galley and several hundred people '
+'all breathed through fittings like these — which is why a period deck '
+'photograph looks crowded with enormous trumpets.'},
flightdeck:{stage:4,name:'Flight deck',
what:'The one warship surface whose shape is set by something other than the sea. '
+'It overhangs the hull on both sides, and the landing strip is angled to port '
+'so a pilot who misses the wires flies off and goes round again.'},
island:{stage:4,name:'The island',
what:'Everything that cannot go under the flight deck: bridge, flying control, '
+'uptakes and radar. Small, and to starboard, because a going-around aircraft '
+'swings to port.'},
hangar:{stage:4,name:'Hangar and gallery decks',
what:'The space between the hull and the flight deck is built, not air: the '
+'hangar bays and the gallery decks around them. The deck-edge lifts open '
+'into it, which is why its sides are doors.'},
aircraft:{stage:7,name:'Deck park',
what:'The air wing is what the ship is FOR, and some of it lives on deck: '
+'parked with wings folded, clear of the angled deck and the foul line, '
+'because a landing aircraft owns everything inside them.'},
screw:{stage:3,name:'Screw',
what:'Manganese bronze, below the waterline — the one golden thing on a grey '
+'hull, and what she has instead of everything the sailing fleet carried '
+'aloft. Visible only in dry dock, which is where the Shipwright builds her.'},
turret:{stage:4,name:'Main battery',
what:'The turret revolves on a barbette — an armoured cylinder running down to the '
+'magazine. Mounted on the centreline and superfiring, one raised behind '
+'another, so both can bear ahead.'},
aa:{stage:4,name:'High-angle battery',
what:'Twin high-angle guns on open mounts along the superstructure edge, barrels '
+'elevated the way no surface gun ever points. By the time this ship was laid '
+'down the fight she was built for had moved into the air, and her upperworks '
+'grew the guns to answer it.'},
catapult:{stage:4,name:'Aircraft catapult',
what:'The quarterdeck is a runway eighteen metres long. A cordite charge throws a '
+'floatplane off the beam before the deck ends; the crane at the stern lifts '
+'it back aboard after it lands on the sea. Every battleship carried her own '
+'eyes — over the horizon is where the guns outrange the rangefinder.'},
floatplane:{stage:7,name:'Floatplane',
what:'The ship\'s reconnaissance aircraft, on a single main float so it can land '
+'on the open sea and be craned back aboard. It spots the fall of shot beyond '
+'the horizon — the guns outrange the rangefinder, and until radar this was '
+'the only answer.'},
aaLight:{stage:4,name:'Light anti-aircraft battery',
what:'Triple 25 mm automatic guns in shielded mounts on raised bandstands along '
+'the amidships structure — the close-in layer under the heavy high-angle '
+'battery. She completed with eight of these mounts; by 1945 refits had '
+'multiplied the barrels sixfold, which is a fair record of how the war at '
+'sea actually went.'},
searchlight:{stage:4,name:'Searchlight platform',
what:'Arc searchlights on platforms winged out from the tower. Night action was '
+'doctrine — the battle line trained to fight in the dark, and before radar '
+'the only way to lay guns at night was to hold the enemy in one of these '
+'beams. A metre and a half of carbon-arc mirror, worked from a director.'},
hatch:{stage:4,name:'Stowage hatch',
what:'On a big-gun ship the quarterdeck gear lives BELOW. The muzzle blast of the '
+'main battery would wreck an open boat or a parked aircraft, so boats and '
+'floatplanes stow under the deck and come up through these flush hatches to '
+'the crane — which is why her decks look so strangely empty for a ship with '
+'a crew of three thousand.'},
net:{stage:4,name:'Torpedo net defence',
what:'A moored battleship\'s answer to the locomotive torpedo: steel booms forty '
+'feet long, hinged along the side, swung out at anchor to hang a steel-wire '
+'net clear of the hull. At sea the booms stow in a row of diagonals against '
+'the plating with the net rolled on its shelf — the row is most of what '
+'dates a photograph of her. Fitted from completion; landed early in the '
+'war, when net-cutting pistols and the drag on speed had beaten the idea.'},
wing:{stage:6,name:'Wing sail',
what:'A rigid aerofoil in place of canvas. Nothing to sheet, nothing to reef and '
+'nothing to tear, which is what lets the vessel sail for months uncrewed. '
+'The tail vane behind it works as a weathervane: the wing pivots freely and '
+'the tail holds it at a set angle to the apparent wind, so it finds and '
+'keeps its own trim through every windshift.'},
solar:{stage:6,name:'Solar array',
what:'Power for the instruments, the computer and the satellite link. With wind '
+'for propulsion and sun for electricity, the endurance limit stops being '
+'fuel or food and becomes fouling and machinery.'},
sensor:{stage:6,name:'Instrument mast',
what:'Anemometer, satellite antenna and cameras above; echo sounders and a CTD '
+'below the waterline. The cargo of this vessel is data.'},
keel:{stage:0,name:'Keel',
what:'The backbone: one continuous timber from stem to sternpost, and the first '
+'thing laid down. Everything else is measured from it. Its depth below the '
+'planking also resists leeway — a hull without one slides sideways.'},
stempost:{stage:0,name:'Stem and sternpost',
what:'The curved timbers rising from each end of the keel. The rake of the stem '
+'is one of the strongest signals of period and of where a ship was built.'},
frames:{stage:1,name:'Frames',
what:'The ribs. Each is a composite of several curved timbers scarfed together, '
+'raised on the keel at a fixed interval called the room and space. In a '
+'carvel ship these decide the shape BEFORE any plank is cut.'},
planking:{stage:2,name:'Planking',
what:'The skin. In carvel work the planks meet edge to edge on the frames and the '
+'seams are caulked; in clinker work they overlap and are riveted to each '
+'other, and the shell is built first. Carvel can be scaled up; clinker cannot.'},
crossbeam:{stage:3,name:'Crossbeams',
what:'The lashed beams that tie the two hulls into one vessel. They are lashed, '
+'not fastened rigid, on purpose: the joint has to WORK in a seaway, and a '
+'rigid one would tear the hulls apart. Coir lashing can be re-served at sea; '
+'a broken iron bolt cannot.'},
platform:{stage:3,name:'Platform',
what:'The deck between the hulls, and the only flat space aboard. It carries the '
+'crew, the water, the fire hearth, the breeding pigs and the seed stock — '
+'and it is what made the Pacific settleable rather than merely crossable.'},
container:{stage:3,name:'Containers',
what:'The cargo IS the architecture. Eight feet by eight foot six by twenty or '
+'forty, with corner castings identical everywhere on earth since 1968 — and '
+'that standard, not the ship, is the invention. The hull is a rack built to '
+'fit it. Loading a break-bulk freighter took a gang of dockers several days; '
+'the same tonnage in boxes takes hours.'},
superstructure:{stage:3,name:'Superstructure',
what:'On a passenger ship the HULL is the smaller half. Titanic\'s boat deck stands '
+'19 m above the waterline and the accommodation below it is most of what she '
+'is — 46,328 tons of which comparatively little is hold. Each tier steps in '
+'fore and aft, because the decks must taper as the hull does and because a '
+'stepped profile sheds the wind that a slab would catch.'},
bulb:{stage:2,name:'Bulbous bow',
what:'A bulb below the waterline forward, making its own wave a little ahead of '
+'the bow wave and out of phase with it, so the two partly cancel. Worth '
+'several per cent on a hull burning a hundred tonnes of fuel a day, which '
+'is the entire reason every ship of this kind built since the 1960s has one.'},
forecast:{stage:3,name:'Forecastle',
what:'The raised deck right forward, carrying the windlass and the mooring gear. '
+'It also keeps green water off the forward container stack — which is the '
+'stack that goes overboard when one does.'},
lashing:{stage:7,name:'Lashing bridge',
what:'A steel gantry between bays that the deck stacks are lashed to. Without it '
+'the rods can only reach the second tier, and everything above that is held '
+'down by the corner castings and hope.'},
bridge:{stage:3,name:'Accommodation and bridge',
what:'Pushed to one end so nothing blocks the crane runs. The bridge has to see '
+'over a stack that may be twelve boxes high, which is why it stands where it '
+'does — and why the newest ships have moved it FORWARD of the boxes instead.'},
livery:{stage:7,name:'Livery',
what:'The operator’s name painted on the shell and the ship’s own name and port '
+'on the stern. On a ship whose hull is a fifteen-metre wall of plate, the '
+'lettering is the largest single mark on her — sized to be read from another '
+'ship, not from a quay.'},
paddle:{stage:4,name:'Paddle wheels',
what:'Great Eastern\'s are 17 m across — taller than a house — each wheel hanging '
+'thirty flat boards of 13 feet by 3 on its radial arms. She carried a 7.3 m '
+'SCREW as well, and that is why she is such an odd ship: paddles are '
+'efficient in smooth water and useless the moment a roll lifts one clear, a '
+'screw works in any sea but was unproven at that size, so Brunel fitted both '
+'and let them share the work.'},
paddlebox:{stage:4,name:'Paddle box',
what:'The housing over the top half of the wheel. A 17 m wheel turning at speed '
+'throws a continuous sheet of water and coal-dirty spray that would sweep '
+'the deck clean; the box contains it. Being the largest object on the '
+'ship\'s side, it is also the one owners decorated — fluted, vented, '
+'gilded, and lettered with the company\'s name.'},
oar:{stage:4,name:'Oars',
what:'The sail is for fair winds; the OARS are what she is. A trireme pulls 170 '
+'of them on three levels, and the whole hull exists to hold them at the '
+'right height above the water — which is why she is 37 m long, 3.8 m wide '
+'at the waterline, and carries almost no cargo. The outrigger takes the top '
+'bank outboard, and is why her famous 5.5 m beam is measured over the '
+'outriggers rather than over the planking.'},
spur:{stage:3,name:'Spur',
what:'The long beak at the bow, riding above the water. It is NOT a ram: the '
+'underwater bronze ram died with antiquity, and what replaced it is a '
+'boarding bridge — the spur crosses the enemy\'s rail, locks the two hulls '
+'together, and the soldiers go over it. Its length also fixes the gun\'s '
+'minimum range: the courser fires past it at a target the spur is about '
+'to touch.'},
apostis:{stage:3,name:'Rowing frame',
what:'The rectangular frame the oars actually pivot on, standing well outboard '
+'of the planking on crossbeams — the reason a galley\'s fighting beam is '
+'nearly two metres more than her hull\'s. The hull is a canoe; the frame '
+'is the engine room bolted on top of it. Between the benches runs the '
+'corsia, the raised central gangway, the only way fore and aft.'},
bench:{stage:4,name:'Rowing bench',
what:'One bench, one great oar, three to four men — rowing a scaloccio, standing '
+'into the stroke and falling back. The older way, alla sensile, put three '
+'separate oars on each bench with one skilled man on each; a scaloccio '
+'needs only the inboard man to be a rower, and the rest to pull. That is '
+'why every fleet converted to it, and why chained men could row it.'},
gundeck:{stage:5,name:'Gun deck',
what:'The deck built across the rowing frame, over the rowers\' heads — the '
+'reason the galleass exists. Guns stand on it and fire outboard over the '
+'oars, the broadside a war galley structurally cannot mount because her '
+'sides at gun height are full of oars. At Lepanto the fire from six of '
+'these decks broke up the Ottoman line\'s order before the fleets '
+'touched, which is why the galleasses were stationed ahead of the line.'},
sangjang:{stage:5,name:'Sangjang wall',
what:'The heavy plank belt between the hull\'s gunwale and the fighting deck '
+'above it. The rowers on the oar deck work behind it, under cover; a '
+'boarding party that has climbed the two metres of hull side finds another '
+'storey of timber standing over the rail. The old drawings paint a dragon '
+'along this belt and cut a row of small ports just under the deck line.'},
maku:{stage:5,name:'Maku',
what:'The cloth band hung from the fighting deck\'s overhung edge over the '
+'oar band — white under a dark scalloped hem in the Busan scroll, which '
+'dresses hull after hull of the anchored fleet in it and hangs the '
+'atakebune\'s in the same cut, inverted, under sail. Dress and '
+'concealment both: an arquebusier behind it cannot be counted.'},
sama:{stage:5,name:'Sama',
what:'A loophole cut in the shield wall, one of a row down each side — the '
+'arquebus and the bow fire from behind the planking. On a hull too light '
+'to bear cannon recoil, these slots are the broadside.'},
tower:{stage:5,name:'Commander\'s tower',
what:'The janggundae, the roofed pavilion standing on the fighting deck '
+'amidships. The commander fights the ship from it, in sight of his own '
+'crew and the rest of the squadron — a Joseon fleet was signalled by '
+'flag and drum from these towers. Every surviving drawing of a '
+'panokseon shows it standing clear above the bulwarks.'},
arrumbada:{stage:3,name:'Bow platform',
what:'The fighting platform over the bow, spanning the full width of the rowing '
+'frame. The guns stand on it and the boarding party masses on it, over the '
+'heel of the spur. All of a galley\'s violence is concentrated on these few '
+'square metres of deck; everything abaft it is propulsion.'},
fortress:{stage:3,name:'Bow fortress',
what:'The round fighting deck the Arsenal built over the bow in the 1570–71 '
+'conversions, its parapet sweeping from one rail around the stem to the '
+'other. The heavy battery stands on it and fires ahead and on both bows '
+'through ports in the curve — an arc of fire, not a single axis, which is '
+'why an Ottoman line could not row past without losing its dressing.'},
canopy:{stage:7,name:'Stern awning',
what:'Canvas arched over the poop, where the captain and the officers live — '
+'the only cover aboard a ship whose entire deck is benches. Struck before '
+'action, like the rig.'},
anchor:{stage:3,name:'Bower anchor',
what:'A 74\'s best bower weighs about 3.7 tonnes, and half the machinery in her '
+'bow exists to move it: cathead, fish davit, capstan, and a 24-inch cable too '
+'thick to pass round the capstan at all — it has to be nipped to a lighter '
+'messenger line. The STOCK is set at right angles to the arms, and that 90° '
+'is the whole invention: it rolls the anchor over until a fluke bites. '
+'Without it the thing lies flat and drags. The arms leave the foot of the shank '
+'at 60° to it, rising toward the ring, and each carries a triangular iron palm on '
+'its upper face (Falconer, 1769). The stock is oak, two pieces of timber set up on the '
+'shank by six iron hoops, and it is heavy: Cotsell (1856) makes it as long as the shank, '
+'an inch thick for every foot of that length in the middle and half that at the ends, so '
+'an 18-foot stock is 18 inches square where it crosses the shank. '
+'On the iron steamer and Preussen it is iron: a round bar with a ball at each end and '
+'one end bent square, keyed through the shank with a forelock so it could be drawn and '
+'laid along the shank for stowage. Cotsell (1856) records the Royal Navy fitting iron '
+'stocks to anchors of up to 15 cwt in 1807 and 60 cwt by 1852, because a wooden stock '
+'got in the way aboard a steamer. '
+'At sea the ring hangs from the cathead and the anchor is fished: the inner arm is '
+'hauled up the side until its fluke can be laid on the gunwale, the top of the side, '
+'and a chain called the shank-painter holds it there (Steel, 1794; Lever, 1808). The '
+'shank then runs aft along the side and the stock stands nearly upright beside the bow. '
+'The outer arm points away from the ship, so the crown stands off the side by most of an '
+'arm\'s length. On the 74 the point rests on the forecastle\'s rail, at the head of the '
+'bill-board, a board fixed to the side above the fore channel. Steel (1822) puts '
+'a lining of plank on the side under the channel, where the point drags on the way up.'},
grapnel:{stage:3,name:'Grapnel anchor',
what:'The Indian Ocean\'s own ground tackle, and the one anchor in this fleet '
+'lifted from its own ship\'s wreck: a wooden shank carrying four wrought-'
+'iron arms that cross at two levels, with a heavy cast-iron bell between '
+'them for weight — the Belitung ship\'s anchor, drawn to the excavation '
+'drawing\'s own scale. A grapnel needs no stock: whichever way it lands, '
+'an arm points down and bites. It lives loose on deck at the bow, a coir '
+'cable bent to the shank head, and the crew works it by direct pull.'},
stoneAnchor:{stage:3,name:'Stone anchor',
what:'The Chinese sea-ship\'s ground tackle in an eyewitness\'s one sentence '
+'(Xu Jing, 1124): below the bow winch hangs the anchor-stone, clamped on '
+'its two sides by two wooden hooks, on a rattan cable thick as a rafter '
+'and five hundred feet long. The form drawn here is that sentence\'s own '
+'object as excavation recovered it: two shank timbers pegged together '
+'with cross battens, each sweeping out to a curved fluke point, and the '
+'stone wedged crosswise through the gap between them — its ends standing '
+'out both sides as the stock, so a fluke always points down to bite. One '
+'such anchor came up off the Korean coast still jointed, stone and arm '
+'together, from the sea road Chinese traders sailed to Goryeo. There is '
+'no iron in it anywhere; the wood rotted off every other stone found.'},
ironAnchors:{stage:3,name:'Four-claw anchor',
what:'The Chinese sea anchor as the Tiangong kaiwu forges it: four claws '
+'made first, then joined section by section to a wrought-iron shank — '
+'the largest single thing under furnace and hammer, welded by crews '
+'on a timber stage with chain slings. No stock and no wood anywhere: '
+'whichever way it lands, a claw points down and bites. A state grain '
+'ship carried five or six; the mightiest, the "house-guarding anchor" '
+'of about 500 catties, went down only in the last extremity, and the '
+'crew\'s name for its cable — ben shen, the ship\'s own life — says '
+'what hung on it. The cables themselves are split green bamboo, '
+'boiled and twisted.'},
woodAnchor:{stage:3,name:'Wooden anchor and its stone',
what:'The Korean tradition\'s ground tackle: an oak shank — the 닻채 — with '
+'hook-arms spread from it like branches, usually four, two hung to a '
+'side; a crossbar fixed through the head where the cable bends on; and '
+'a long rectangular stone lashed across the frame, because oak alone '
+'will not sink — the stone carries the anchor down and drives the hooks '
+'into the tidal mud. The West Sea keeps the record of the type: 154 '
+'anchor stones lifted off Taean and Incheon since 2008, rope grooves '
+'still cut in them, the largest over two metres and 300 to 700 kg, and '
+'the wooden anchors found beside them carbon-dated from the second '
+'century BC into this ship\'s own dynasty. Her navy\'s album draws the '
+'anchor on the warship plate beside mast, oars and rudder.'},
yotsumeAnchor:{stage:3,name:'Yotsume-ikari',
what:'The wasen tradition\'s ground tackle: the four-claw forged iron anchor, '
+'named for its making — a square iron bar split at the foot and the '
+'quarters bent outward into claws, an elongated ring at the head carrying '
+'the free ring the cable bends to. No stock and no wood: whichever way it '
+'lands, a claw points down and bites. Iron on a warship is the era\'s own '
+'pattern — from the early 15th century the warships and special ships '
+'carried the four-claw iron anchor alongside the wood-stone anchors that '
+'stayed the ordinary ships\' mainstay into the mid-1600s — and the Busan '
+'scroll of 1593 draws the anchored barrier fleet riding to its cables, '
+'the anchor itself at the line\'s end, claws recurved. Forty-nine survive '
+'in one measured corpus, 1.05 to 3.03 m; none of them a Sengoku '
+'warship\'s. The corpus measures its members: the arms are flat forged '
+'bars, about a thirtieth of the length wide at the root and thinning to '
+'a blade at the point, and its one weighed anchor — 2.8 m, raised off '
+'Kozushima, 330-340 kg on a forklift — sets the class\'s weight. The '
+'drawn iron weighs that record: the shank, the one member the corpus '
+'table leaves unmeasured, is solved to carry the recorded mass.'},
anchorLining:{stage:3,name:'Anchor-lining',
what:'Planking on the side under the fore channel. When the anchor is fished, its inner arm '
+'is hauled up the side and the point drags over this planking. Steel (1822) lays the '
+'lining out from the anchor itself: its middle lies on the curve the point makes as the '
+'anchor swings from the cathead, and its after side runs straight down from the channel. '
+'It stands on an oak bolster bolted to the side, and the bolster runs two feet further '
+'forward so that a man can stand on it while the anchor is fished. Above the channel is '
+'the bill-board, a board on the side running from the channel up to the top of the side. '
+'The point of the stowed anchor rests on it.'},
catStopper:{stage:3,name:'Anchor stopper',
what:'The rope the anchor hangs by at sea. Steel (1794) clinches one end round the cathead, passes '
+'the other down through the anchor\'s ring and back up over a thumb cleat on the cathead, and '
+'makes it fast there; the end is hitched round a timber-head forward of the cathead. The cat '
+'tackle that hoisted the anchor is unhooked once the stopper holds it.'},
shankPainter:{stage:3,name:'Shank-painter',
what:'A chain bolted through the topside abaft the cathead (Steel 1822). It is passed under the '
+'anchor\'s inner arm and round the shank, and made fast with two or three turns, so that the '
+'shank and the flukes are held up against the side while the stopper holds the ring.'},
cathead:{stage:3,name:'Cathead',
what:'The beam standing out over the bow that the anchor hangs from. Weighing '
+'is a tackle problem: the ring must be caught, lifted clear of the water '
+'and swung outboard of the planking, and the cathead is the crane that '
+'does it — its sheaves take the cat tackle, and the anchor rides fished '
+'along the topside from its tip until the next letting-go. Ancient ships '
+'had them too: Torr (1894) has the anchors hung from catheads a little abaft '
+'the hawse-holes. An iron ship\'s cathead is an iron beam, and on a ship with '
+'a forecastle it stands on the forecastle deck. Steel (1822) tabulates the cathead '
+'for every rate. The 74\'s is 0.44 m by 0.42 m in section and reaches 2.6 m out from '
+'the side. It rises 6 inches in every foot of its length, and its underside rests on '
+'the forecastle deck where it passes through the side.'},
headCheek:{stage:3,name:'Cheeks of the head',
what:'The two knees on each side of the bow that bind the knee of the head to the ship. Each has '
+'one arm along the side and one along the knee, and the hawse-holes stand between them. Steel '
+'(1822) gives a 74 two a side, 2 ft 6 in apart at the stem, with arms 11 ft 9 in long on the side '
+'and at least 6 ft 3 in on the knee. The lower cheek is 1 ft deep at its after end and 7 in at its '
+'fore end, and stands 1 ft 2 in off the side, thinning to 5 in forward. For the 74, Steel lets '
+'the hawse-holes fix the height of the lower cheek. Here each hole stands in the middle of the gap, '
+'with 4 to 5 in of solid wood, the bolster, above and below it. The rise of the arms on the knee is a '
+'class shape, because Steel\'s plate of the head is not online.'},
hawse:{stage:3,name:'Hawse-holes',
what:'The holes in the bow that the anchor cables run out through. Steel (1822) gives a 74 '
+'two on each side of the stem. Each is 17 inches across inside a lead pipe 1.5 inches thick, '
+'and the two stand 18 inches apart. Each hole is cut on the joint between two of the four '
+'hawse pieces, the upright timbers of the bow beside the stem, so that it takes half the '
+'wood out of each timber and the whole of neither. At sea the cables were unbent from the '
+'anchors and the holes were closed from inside with plugs and blind bucklers. The East '
+'Indiaman\'s holes are Steel\'s for an East India ship of 1,257 tons: 15 inches across in a '
+'pipe 1.25 inches thick. His table is of about 1805 and her hull is of 1620, so the size is '
+'his and not a record of a ship of her own century.'},
head:{stage:4,name:'Head and beakhead',
what:'The timbers and rails built out before the stem. The knee of the head carries the figure and takes the '
+'gammoning, the rope that lashes the bowsprit down. The rails and the head timbers carry a floor of '
+'gratings. The crew\'s privies, the seats of ease, stand on it over the water.'},
transom:{stage:2,name:'Transom',
what:'The square tuck closing the hull across the stern above the waterline. It '
+'flares as it rises, so a square-sterned ship is widest at her taffrail — '
+'which is also what gives her the flat canvas for a stern that could be '
+'recognised at a mile.'},
bowtransom:{stage:2,name:'Bow transom',
what:'A bulkhead-built hull does not come to a stem. The forwardmost bulkhead is '
+'the bow, planked straight across — the flat face that makes a junk '
+'unmistakable from ahead, and the reason the build needs no keel-and-stem '
+'backbone to hang the planking on.'},
sterntransom:{stage:2,name:'Stern transom',
what:'The aftermost bulkhead, planked across and carried up with the sheer. The '
+'rudder hangs just abaft it on the centreline, working in the open notch '
+'the two quarters leave between them.'},
poop:{stage:4,name:'Aft castle',
what:'The tiered quarters over the after deck. On the treasure ships this was '
+'the embassy itself: envoys, clerks, pilots and the shrine to Tianfei, the '
+'sailors\' goddess, all lived here above the helm.'},
sheet:{stage:6,name:'Sheets',
what:'The rope at each clew — a sail\'s lower corner — that trims it to the '
+'wind. Each square sail sheets to the arms of the yard below it (the '
+'sheave in the yardarm is what the arm is for); the course sheets aft to '
+'the rail. A battened lug carries a sheetlet to every batten end, gathered '
+'through blocks to a single fall — the whole sail worked by a few hands on '
+'deck, which is why no junk ever needed men aloft.'},
lateenSheet:{stage:6,name:'Lateen sheet',
what:'The rope that hauls a lateen\'s clew, its lower after corner, down and aft. '
+'Its standing part is made fast on deck under the clew, it is rove through '
+'the sheet block at the clew and back through a block beside the standing part, '
+'and its fall is hauled on deck. Where the clew stands abaft the stern, the '
+'sheet leads to an outlicker over the stern instead.'},
outlicker:{stage:6,name:'Outlicker',
what:'A short spar made fast on top of the poop and standing straight out astern, '
+'for the mizzen sheet. Mainwaring\'s Seaman\'s Dictionary (1644): it is "some '
+'two or three yards long", the sheet\'s standing part is made fast at its outer '
+'end and the sheet rove through a block seized near that end, and it is used '
+'where "the mizen mast is placed so far aft that there is not room enough '
+'within-board to haul down the sheet flat". He says "generally all Newcastle '
+'carvels have them" and that it is "seldom used in great ships".'},
parrel:{stage:6,name:'Parrels',
what:'The rope loop that holds a spar to its mast and lets it slide up and down '
+'it: round the mast and made fast to the spar either side. On a battened '
+'lug every batten has one, so the whole sail hangs on ONE side of the mast '
+'and is hoisted and dropped along it — the mast stands beside the canvas, '
+'never through it. Hasler and McLeod, Practical Junk Rig (1988), call the '
+'batten parrel the fitting that makes the rig work at all. A lateen yard has '
+'one at its sling: the yard lies against the mast\'s lee side and the parrel '
+'holds it there while the halyard from the masthead takes its weight. A square '
+'yard has one too — Falconer, 1780: "a machine used to fasten the sail-yards to '
+'the masts, in such a manner as that they may be easily hoisted or lowered". '
+'The yard lies on the mast\'s fore face and the loop goes round the after side, '
+'so with the wind abaft the beam the sail presses the yard onto the pole and the '
+'mast takes the drive.'},
yardLashing:{stage:6,name:'Yard lashing',
what:'Turns of rope round the mast and the luff spar together, holding the spar against '
+'the pole\'s after face. A crab-claw yard is not slung from its mast: it is lashed '
+'along it, at the heel, at mid-height and at the masthead, and stands on above the '
+'head as a free spar.'},
mastheadBlock:{stage:6,name:'Masthead block',
what:'One of the blocks stacked down the forward face of a crab-claw mast under its head, '
+'each on a rope strop round the pole. The 2009 photograph of Hōkūleʻa shows four on '
+'each mast over about a metre, with the shrouds fanning from them; which of them '
+'takes the halyard and which the shrouds\' tackles the plate does not resolve, so '
+'the record names the count, the size and the band and not the function.'},
mastheadHorn:{stage:6,name:'Masthead horn',
what:'A short stiff piece at the very head of a crab-claw mast, its top at the masthead '
+'and its foot standing a hand\'s breadth proud of the forward face. The photograph '
+'shows it on both masts and does not say what it is for; it is drawn as read.'},
truss:{stage:6,name:'Truss',
what:'The iron fitting that holds a lower yard to its mast on the nineteenth-century '
+'rig, where a rope parrel and truss pendants held it before: a band round the '
+'mast, a band round the middle of the yard, and a goose-neck between them on '
+'which the yard braces round and cocks up. The lower yard is not hoisted — it '
+'hangs in chain slings from the masthead and the truss carries its thrust into '
+'the mast — so it has no tie and no jeers.'},
halyard:{stage:6,name:'Halyard',
what:'The line that hoists the yard, and it must go over a masthead to do it: '
+'the tie leads up from the yard\'s slings, through the sheave in the head '
+'of the yard\'s own mast section — Falconer\'s 1780 dictionary keeps a '
+'word just for the topmast\'s, the encornail, "the sheave-hole in a '
+'top-mast-head, through which the top-sail-tye is reeved" — and only then '
+'falls to the rail. On a junk it is the one heavy lift aboard: sail, '
+'battens, boom and yard all rise on it over the sheave in the pole\'s own '
+'head, and reefing is simply letting it go.'},
jeers:{stage:6,name:'Jeers',
what:'The heaviest purchase on the ship. Falconer, 1780: "an assemblage of '
+'tackles, by which the lower yards of a ship are hoisted up along the '
+'mast" — in a ship of war "two strong tackles, each of which has two '
+'blocks, viz. one fastened to the lower-mast-head, and the other to the '
+'middle of the yard", the falls leading down to the deck. The course '
+'yard, tons of timber, hangs in these; the drawing leads both falls down '
+'their own side where Falconer crosses them behind the mast.'},
clewline:{stage:6,name:'Clewlines',
what:'The line from each clew of a square sail up the fore face of the canvas to a block under '
+'its own yard — the clew garnet, about half-way out along the half-yard, on the course; the '
+'quarter block beside the slings on a topsail or a topgallant — in under the yard to the '
+'mast and down to the rail. Hauled, it brings the clew up to the yard: the first thing '
+'done to take a square sail in (r281, r283).'},
buntline:{stage:6,name:'Buntlines',
what:'The lines bent to cringles along the foot of a square sail that run up its FORE face — to '
+'blocks under the top from a course, to blocks under the sail\'s own yard at the slings from '
+'a topsail or a topgallant — and down the mast to the rail. Hauled, they lift the body '
+'of the sail — the bunt — up to the yard so it can be furled; on a set sail they lie '
+'slack along the canvas, the lines a plate shows running up the face of every square '
+'sail on Endurance\'s fore mast (r281, r283).'},
reefPoint:{stage:7,name:'Reef points',
what:'Short lines rove through the eyelets of a reef band, a tail hanging on each face of the '
+'sail. To shorten sail the yard is lowered, the band is hauled up to it and each point is '
+'tied round the yard over the gathered cloth — a reef. On a set sail the tails hang loose '
+'along the band, the row of marks a plate shows across Endurance\'s topsail (r284).'},
sheave:{stage:4,name:'Masthead sheave',
what:'The Chinese masthead: no top, no block, no fitting at all — the sheave '
+'turns in a slot cut through the head of the pole itself, on a pin '
+'through both cheeks. Needham records junk halyards running through '
+'"sheave pins passing through both masts and securing double halyard '
+'sheaves", so two slots are drawn. Sizes are DERIVED from the pole; no '
+'measured junk masthead was in reach of this model.'},
sternlight:{stage:3,name:'Stern lights',
what:'The great windows across the transom, and the only real glazing in the ship. '
+'Everywhere else light comes through a gunport or a grating, so the captain\'s '
+'cabin is the one place aboard you can read without a candle. Each tier is a '
+'pierced sash wall: lights nearly shoulder to shoulder, each a grid of small '
+'panes set behind its glazing bars — crown glass cast no metre sheet. Grid, '
+'pier and pitch are record fields; on the 74 they are read off the RMG Bellona '
+'model (SLR0338) at ~55 px/m, and the record says which ships carry a class '
+'default instead.'},
taffrail:{stage:3,name:'Taffrail',
what:'The rail crowning the stern, carried up over the sheer and rising toward the '
+'centre with the poop\'s own camber. It is the highest timber of the hull '
+'proper, and on a man-of-war it carried the carved work and the stern '
+'lanterns by which one ship knew another at night.'},
gallery:{stage:3,name:'Quarter galleries',
what:'A bay built out on the side at each after corner of the stern, with its own windows. '
+'It carried the cabins across the stern round the corner, and it held the officers\' privies.'},
funnel:{stage:3,name:'Funnel',
what:'Not decoration and not arbitrary: its HEIGHT is set by the draught a boiler '
+'needs, because the taller the stack the harder it pulls air through the '
+'grate. That is why early steamers carry a funnel out of all proportion to '
+'the ship, and why forced draught later let them shrink. The rig alongside '
+'is not vestigial either — until compound engines cut coal consumption '
+'threefold, sail is what got you home when the bunkers ran dry.'},
cluster:{stage:3,name:'Mast and stack cluster',
what:'The exhaust rank, signal mast and communications radomes, packed amidships '
+'in one sculpted cluster — a modern motor vessel’s whole topside identity '
+'in one place, as much her silhouette as four buff funnels were Titanic’s. '
+'No published drawing gives these heights: every figure is DERIVED from the '
+'photograph on this card, scaled against the recorded length. Derived '
+'figures, labelled as such.'},
roundhouse:{stage:3,name:'Roundhouse',
what:'A deck over the after part of the quarterdeck, with the cabins under it. Steel (1805) calls it the roundhouse. It was also called the poop.'},
breastwork:{stage:3,name:'Breast rail',
what:'The rail across the end of a raised deck, where it looks down into the waist. The breast beam under it is the deck\'s end.'},
belfry:{stage:3,name:'Belfry',
what:'The frame the ship\'s bell hangs in, at the after end of the forecastle. The bell was struck every half-hour.'},
deckWay:{stage:3,name:'Ladderway',
what:'An opening in a deck with a ladder in it.'},
deckGrating:{stage:3,name:'Deck gratings',
what:'Lattice covers over the spaces between two beams. Air and light go down through them.'},
braceBitts:{stage:3,name:'Brace bitts',
what:'Two posts and a cross-piece abaft the main mast, for making ropes fast.'},
mastBitts:{stage:3,name:'Jeer and topsail-sheet bitts',
what:'Two pairs of posts round a mast, one pair before it and one abaft it, each with a cross-piece. The heavy ropes that come down the mast are made fast here: the jeers, which hoist the lower yard, the topsail sheets, and the clew garnets, which haul the corners of the lower sail up to its yard. The posts go down through the deck and step on the beams of the deck below.'},
mastScuttle:{stage:3,name:'Scuttles beside the mast',
what:'Openings in the quarterdeck, one on each side of the main mast. Steel (1805) puts them there for lifting the pumps out.'},
galleyFunnel:{stage:3,name:'Galley funnel',
what:'The chimney of the ship\'s cooking hearth, which stands under the forecastle.'},
portLid:{stage:3,name:'Port lids',
what:'A shutter over each gun-deck port, hinged at the top and hauled up level when the port is open. Steel (1805) gives every gun-deck port of a 74 a lid of English oak on two iron hinges 4 in broad, with a lining 1 1/8 in thick that fits into the opening. Two port ropes run from rings on the lid up through lead pipes in the side, one over each hinge, to tackles on the gun deck. Steel gives no lid to the upper-deck ports, whose sills stand twice as high over the water. Eckersberg painted the lids of the Russian 74 Asow (1828) raised over her lower ports, in the ochre of the band around them.'},
gunGear:{stage:3,name:'Breechings and gun tackles',
what:'The ropes that hold a gun at its port. The breeching passes round the button at the gun\'s breech, through a ring on each side of the carriage, and is clinched to a ring-bolt in the ship\'s side on each side of the port (Steel, 1794). It stops the recoil. It is long enough for the muzzle to come just inside the side, where the gun is loaded, so with the gun run out the slack lies on the deck. The tackles haul the gun out: one block hooks to the carriage, the other to the side, and the end of each rope is laid on the deck beside the carriage in fakes. Steel gives no sizes for these ropes; the model\'s are assumed.'},
islandGun:{stage:3,name:'Quarterdeck guns',
what:'The guns on the quarterdeck, one in each port cut in its barricade. Steel (1805) '
+'gives a 74 seven such ports a side, 2 ft 9 in wide and 2 ft 6 in deep, with the sill '
+'1 ft 10 in over the deck. He gives their number and size but not their stations; the '
+'model spaces them evenly between the breast and the quarter gallery.'},
gunCarriage:{stage:3,name:'Gun carriages',
what:'Each quarterdeck gun rides a truck carriage: two stepped cheeks joined by a transom '
+'and two axletrees, on four solid wooden trucks. Falconer (1769) gives the transom as two '
+'shot diameters high and one broad, the trucks as broad as the cheeks, and the cheeks\' height '
+'as whatever brings the gun to its port. Muller (1768) lays the rest off the gun itself: the '
+'cheeks a calibre thick, as far apart as the second reinforce ring at the trunnions and the base '
+'ring at the breech, so they open toward the rear; 4.5 shot diameters high before and half that '
+'behind, stepped four times; long enough to run from the fore truck to the button. The '
+'trucks take up whatever height the port leaves. The upper-deck guns are laid as Muller lays a '
+'lower tier\'s: with the breech let down onto the hind axletree, the muzzle touches the top of the '
+'port, so it cannot push the port lid open when the ship rolls. That puts each axis 0.90 m over '
+'the deck, low in a port 0.81 m deep whose sill is 0.61 m up (Steel, 1805). Muller gives no such '
+'rule for a quarterdeck; its guns stand on his standard carriage, with trucks four shot across. '
+'Each truck stands on the deck under it, which rises toward the middle of the ship.'},
gun:{stage:3,name:'Great guns',
what:'An iron 32-pounder for sea service was 9 ft 6 in (2.9 m) long and weighed 2.7 tonnes; an 18-pounder was '
+'9 ft long and weighed 2.1 tonnes; a 9-pounder was 8 ft 5 in long and weighed 1.2 tonnes (Falconer, 1769, from a '
+'measurement of 1753). Falconer gives a 74 all three: 32-pounders on the lower deck, 18-pounders on the upper '
+'and 9-pounders on the quarterdeck. Run out, a third of the barrel stands outside the ship. Each barrel is turned to General Armstrong\'s rule for '
+'iron guns, as Muller gives it (1768): a base ring, two reinforces and the chase, '
+'their lengths in sevenths of the gun, the metal thinning from 16 fourteenths of '
+'the bore at the vent to 8 at the muzzle, which swells out again at its mouth; '
+'behind the base ring the cascabel and its button, which the breeching is made fast to (Falconer, BREECHING).'},
stay:{stage:5,name:'Stays and backstays',
what:'Standing rigging in the fore-and-aft plane. Stays run FORWARD from each '
+'masthead and stop it falling aft; backstays run aft and take the forward '
+'push of a following wind. The foremast stays lead to the bowsprit — which '
+'is the entire reason a bowsprit exists.'},
stayFit:{stage:5,name:'Hearts and deadeyes of the stays',
what:'The blocks that set up the stays and backstays. A lower stay ends in a heart, a flat oval block with '
+'one hole, and a lanyard rove between it and a second heart on a collar draws the stay tight. A '
+'topmast stay runs through a block or a thimble on the mast ahead and down to the deck. A backstay '
+'ends in a small deadeye, with another on the channel below it.'},
brace:{stage:6,name:'Braces',
what:'Running rigging from each yard ARM, leading aft. Hauling one brace and '
+'easing the other swings the yard round to meet the wind at an angle. They '
+'are the reason a square-rigger can sail anything other than dead downwind.'},
wellBulwark:{stage:3,name:'Well-deck bulwark',
what:'The side plating carried on up past a well deck, between a raised end and the house. '
+'It holds a breaking sea off the deck and stands about chest high on the people there.'},
washPort:{stage:3,name:'Wash ports',
what:'Openings cut through a well-deck bulwark at the deck, so a sea that breaks over the bow '
+'drains off the well and over the side. Doors hinged at their heads close them from '
+'outboard; where the doors were taken off, bars across the opening stop a person going through.'},
islandRail:{stage:3,name:'Raised-deck rail',
what:'The open rail round the edge of a raised deck: stanchions carrying three bars.'},
rail:{stage:3,name:'Rail',
what:'The capping timber round the deck edge, following the sheer. It finishes '
+'the tops of the frames and is what everyone aboard actually holds on to.'},
bulwarkStanchion:{stage:3,name:'Bulwark stanchion',
what:'The timbers a wooden bulwark is planked on: the frames\' top timbers carried up '
+'past the deck, standing exposed inside the wall from the deck to the underside '
+'of the cap. The planking is fastened to their outer faces; the pin rail to their '
+'inner faces (r276).'},
pinRail:{stage:3,name:'Pin rail',
what:'The timber bolted along the inside of the bulwark at waist height, bored for the '
+'belaying pins the running rigging is made fast to. A sixteenth-century fitting: '
+'earlier ships belayed to cleats and beam heads (r276).'},
fifeRail:{stage:3,name:'Fife rail',
what:'The rail on turned posts round the foot of a square-rigged mast, at waist height, '
+'bored for belaying pins: the falls that come down the mast — the jeers, and on '
+'many ships the topsail halyards, buntlines and clewlines — are made fast here, '
+'where a watch can get its weight on them. Drawn as a U open aft (r280).'},
terrace:{stage:3,name:'Stern terraces',
what:'The stepped after decks and their solid bulwarks, descending from the main '
+'deck to a low platform at the transom. Each step is a deck you can stand '
+'on, walled by a faired steel parapet whose cap line is what the broadside '
+'photograph actually shows.'},
stair:{stage:3,name:'Terrace stair',
what:'Twin flights against the riser at each break, closed risers in the yacht '
+'manner, tops flush with the deck above. They stand behind the next '
+'bulwark aft, which is why a broadside cannot see them.'},
waterway:{stage:3,name:'Waterway',
what:'The margin plank at the deck edge, thicker than the deck it borders and '
+'standing a little proud of it. The gutter its inboard edge makes against '
+'the deck carries shipped water aft along the bulwark to the scuppers, '
+'which is what names it. It is tarred with the seams, so it reads as a '
+'dark band framing the deck — on a teak-decked liner as much as on a '
+'seventy-four.'},
grating:{stage:3,name:'Grating',
what:'A lattice hatch cover. It has to be open, because the only ventilation for '
+'the decks below comes through it — and it has to be strong enough to walk '
+'on and to take a sea aboard. In heavy weather they were battened down under '
+'tarpaulin, which is where the phrase comes from.'},
capstan:{stage:3,name:'Capstan',
what:'A vertical winch turned by bars, drawn from the record: whelp timbers run '
+'from drumhead to deck, flaring like buttresses to enlarge the sweep, with '
+'chocks wedged between and two iron pawls on deck to stop the recoil '
+'(Falconer 1769). The bars ship through square holes at breast height — '
+'the whole machine is sized to the men who walk it round. The medieval '
+'form is the other way up: the Bremen cog\'s own Gangspill, recovered with '
+'the wreck (DSM, oak, 56 cm by 176 cm), is a single spindle whose rope ran '
+'round a cone at the foot while the handspikes shipped through rectangular '
+'holes in the head above it; it stood on the aftcastle deck. Hulls whose '
+'traditions used other gear carry no capstan.'},
windlass:{stage:3,name:'Windlass',
what:'A horizontal winch: an eight-square barrel turned by handspikes '
+'thrust into holes bored through its body, the crew rising together on '
+'the bars to a song. On the cog it lies athwartships at the aftcastle, '
+'forward of the helm — the reconstructed Bremen ship carries it there. '
+'On the Chinese seagoing tradition it lies at the bow between the two '
+'mooring posts: Xu Jing watched one worked in 1124, winding a rattan '
+'cable as thick as a rafter, and the Tiangong Kaiwu of 1637 names the '
+'machine that breaks out the iron anchors. The Korean horong is the '
+'same machine at the bow with its own working: two long bars pass '
+'clean through the drum, crossed, and four men heave at the four '
+'ends — the album of the Joseon navy drew it around 1797, and the '
+'rebuilt grain ship of 2011 works it still. On the Roman grain run '
+'the machines stand in a gear list: Lucian\'s visitor, walking the '
+'giant Isis at Piraeus around AD 165, counts the anchors and their '
+'winding machines among the ship\'s wonders. Drawn only where the '
+'record attests one.'},
castle:{stage:4,name:'Aftcastle',
what:'The raised fighting and command deck over the stern. The Bremen cog\'s '
+'came up with the wreck and was rebuilt from its own timbers: an after part '
+'trapezoidal in plan, 4.75 m long and 7.2 m broad at its forward edge, with '
+'two narrow decked wings running forward along the sides and the main deck '
+'open between them. It is wider than the hull under it, so it stands on '
+'beams whose ends reach out past the planking, the after posts on two stern '
+'beams, and it is walled with vertical boards — the starboard wall\'s 17 '
+'boards were counted from their nail holes. Beneath the deck a windlass in '
+'its middle and the helmsman behind it between two long side cabins, unable '
+'to see his own sail; on top a capstan. Drawn only where the record attests '
+'one; this hull has no forecastle because the wreck has none.'},
castles:{stage:4,name:'Castles',
what:'The walled decks over the bow and the stern that make a nau read as one: '
+'the hull\'s own side carried up a deck at the forecastle and in steps at '
+'the aftcastle, each tier planked over and railed round. They were '
+'fighting platforms first and quarters second, and the reason the type '
+'stood so tall at both ends.'},
boat:{stage:3,name:"Ship's boat",
what:'Stowed on skids amidships. It carried men, stores and water between ship and '
+'shore, and it was used to lay out and weigh anchors. Bligh sailed the Bounty\'s '
+'launch 6,700 km to Timor after the mutiny of 1789.'},
top:{stage:4,name:'Top',
what:'The platform at the head of the lower mast, carried on trestletrees and '
+'crosstrees. It spreads the topmast shrouds — giving the upper mast a wide '
+'enough base to be stayed at all — and doubles as a fighting platform for '
+'musketeers. Nelson was shot by a man in one. It is a medieval invention: '
+'no classical ship carried one, and the earliest among these types are on '
+'the 13th-century seals of the cog towns. Its form is dated: round and '
+'walled like a basket while it was a fighting position, and from about 1710 '
+'a planked platform, rounded forward and square aft, with the lubber\'s hole '
+'cut round the masthead.'},
cross:{stage:4,name:'Cross at the truck',
what:'A cross on a short staff at the masthead. The Elbing seal of 1350 draws '
+'one over the top, and both Bremen replicas carry one; the Arbeitskreis '
+'historischer Schiffbau reads it as the sign of a peaceful merchantman and '
+'says in the same sentence that the reading cannot be proved. The Ubena\'s is '
+'a white cross patt\u00e9e; this one is drawn pale at the record\'s span.'},
corbis:{stage:4,name:'The corbis',
what:'The basket hung at the mainmast head — the thing that named the ship. '
+'Festus: cargo ships are called corbitae "because baskets used to be hung '
+'at the top of their mast as their sign". Roman merchantmen carried no '
+'masthead platform at all; the lookout stood at the bow, and the masthead '
+'carried the halyard sheaves, the lifts — and, on this type, its own name '
+'in wicker.'},
karchesion:{stage:4,name:'Karchesion',
what:'The masthead itself, by its ancient name. Asclepiades of Myrlea, quoted '
+'by Athenaeus: the foot of the mast is the heel, the middle is the neck, '
+'and the head is the karchesion — the same word as a two-handled drinking '
+'cup, which is roughly its shape. It is the block the yard hoists to: a '
+'sheave turns on a pin through the head, the halyard runs over it and '
+'falls to the rail. No ancient masthead survives, so the block\'s form and '
+'size here are DERIVED from the pole; the reconstruction Olympias carries '
+'the same gear in the same place.'},
semi:{stage:4,name:'Semi (masthead sheave block)',
what:'The sheave block at the head of a Japanese mast, called the semi, the cicada. '
+'A Japanese mast carried no top. The halyard that hoists the yard runs up from '
+'the yard, over the sheave in this block and down to the deck; on the Edo cargo '
+'ships the lines that lifted the boat and the anchor ran through it too. No '
+'Sengoku masthead survives, and the Busan scroll of 1593 draws this one too '
+'small to show a block, so the block is drawn as the Edo ships carried it and '
+'its form and size are derived from the pole.'},
deadeye:{stage:5,name:'Deadeyes',
what:'Blocks with three holes, in pairs, rove with lanyards. They are how a shroud '
+'is SET UP: hemp stretches, so standing rigging needs constant re-tensioning, '
+'and a deadeye pair is a hand-powered turnbuckle you can adjust at sea.'},
tackle:{stage:5,name:'Shroud tackles',
what:'Two blocks and a fall at the foot of each shroud on a lateen-rigged hull: the '
+'shroud ends in the upper block, the lower hooks to a ringbolt on the rail, '
+'and the fall rove between them sets the shroud up. When a lateen-rigged ship '
+'tacks the yard is passed round the mast, and the shrouds that will be to '
+'leeward are slacked or cast off and set up again on the other side; a tackle '
+'can be let go and set up in a minute, and a deadeye pair cannot. Galleys, '
+'dhows and the lateen caravel set up this way. A class default here, read '
+'from no plate.'},
shroudLashing:{stage:5,name:'Shroud lashings',
what:'An eye at the foot of each shroud on a lashed double canoe, and a lanyard of '
+'several turns from the eye round the crossbeam just outboard of the hull\'s '
+'rail — the same joint that holds the beam to the hull. It is how a rig with no '
+'metal in it sets its shrouds up: the turns are hove taut and seized, and taken '
+'up again when the fibre stretches. On Hōkūleʻa every shroud lands on the '
+'hull\'s rail at a beam end (the Polynesian Voyaging Society\'s 2009 broadside), and '
+'the 2010 plates of her moored at Honolulu Community College show what the eye is: a '
+'teardrop hardwood heart with one hole, about 0.36 m long, the shroud\'s end seized '
+'round its rim and the lanyard rove through the hole in three or four falls to the '
+'beam\'s end. The heart is drawn where the record reads one, each fall passing through '
+'its hole and down its face to the beam, and its hole stands over the beam at the height '
+'the record reads — 0.45 m along the shroud on Hōkūleʻa, off the one foot the deck plate '
+'shows down to the timber it wraps; the plate shows two farther feet hanging higher. On a beam one '
+'mast has to itself the turns wrap it under the heart, at the beam\'s end; on the two beams both '
+'masts take, the after mast\'s turns wrap the beam outboard of the forward mast\'s, on both sides '
+'— a class choice, since the deck plate looks along the rail and cannot separate them.'},
shroudEye:{stage:5,name:'Shroud collars',
what:'Where a crab-claw mast\'s shrouds leave the pole: a turn of rope round it for each '
+'pair, one a side, in the band the plate reads under the masthead\'s blocks — on '
+'Hōkūleʻa 1.1–1.7 m under the fore head and 0.8–1.3 m under the main\'s, off the '
+'Polynesian Voyaging Society\'s 2009 broadside at 8x. The shrouds do not go to the '
+'head: the yard is lashed up the after face and the halyard\'s blocks hang down the '
+'forward face, and the shrouds fan from under them. How each shroud is made fast '
+'there — an eye seized round the pole, or a hitch to a collar — the plate does not '
+'resolve; the collar is the model\'s.'},
channelWale:{stage:5,name:'Channel wale',
what:'The timber outside the planking that the shrouds set up to on a cog: a wale '
+'at the castle\'s forward corner with stanchions standing on it up to the '
+'castle rail, boards between them over the shrouds\' lower ends, and '
+'crosspieces above the sheer. On the Bremen cog the three outer stanchions, '
+'two inner ones, two crosspieces and both boards were recovered, so the '
+'shrouds\' fixing points are the find\'s own — well abaft the mast.'},
channel:{stage:5,name:'Channels',
what:'Shelves bolted to the outside of the hull at deck level. They exist to push '
+'the shrouds OUTBOARD, widening the angle at which the standing rigging '
+'pulls down on the masthead. A wider base means a mast that can carry more '
+'sail without being wrung out of the ship. The 74\'s channels are laid from Steel\'s '
+'table of 1805. Her main channel is 37 ft 6 in long and 1 ft 8 in broad, and starts 10 in '
+'forward of the mast. Its upper edge is level with the top-timber line, above the upper-deck '
+'ports, so the ports open under it.'},
wale:{stage:2,name:'Wales',
what:'Thickened longitudinal strakes running the length of the hull — the girders '
+'that stop a long wooden ship from hogging, drooping at the ends under its '
+'own buoyancy distribution.'},
deck:{stage:3,name:'Deck',
what:'Not just a floor: the deck ties the two sides of the hull together against '
+'the sea trying to squeeze them in, and it is the platform the guns stand on. '
+'Its camber sheds water to the sides.'},
logtop:{stage:1,name:'The log, before hollowing',
what:'The felled trunk\'s upper face. The hollowing stage removes it — burning '
+'and adze work take everything inside the rim, and what remains of this '
+'surface afterwards is the rim itself.'},
quarterRudder:{stage:3,name:'Quarter rudders',
what:'A steering oar grown into a fitting: one over each quarter, its loom '
+'working against a through-beam at the rail, its blade standing down '
+'beside the run. The whole ancient Mediterranean steered this way — a '
+'pair, handled together by one helmsman — and the sewn ships of the '
+'Indian Ocean lashed theirs on, having no iron to hang a pintle with. '
+'It is not a lesser rudder: it balances about its own shaft, so it turns '
+'light in the hand, and it lifts clear in shoal water. What replaced it '
+'was cheaper to build heavy — a sternpost hinge grows with the ship.'},
rudder:{stage:3,name:'Rudder',
what:'Hung on pintles down the sternpost: a stock at the leading edge with back '
+'pieces fastened to it, iron straps across the blade at each hanging, and '
+'on the post the gudgeons the pintles drop into. Two of the Bremen cog\'s '
+'gudgeons survive (DSM I/10393/08): a tube with a clamp whose plates grip the '
+'post; four were needed, and the upper two were never nailed on, so she sank '
+'with her rudder not yet hung. Her head rose past the top strake to the '
+'castle\'s after beam and the tiller ran forward under the castle deck to a '
+'helmsman who could see neither the sea nor his own sail. '
+'The stern-hung rudder reached northern '
+'Europe about 1200 and replaced the steering oar; it is what let ships grow '
+'beyond the size one person could steer with an oar over the quarter. China '
+'was there a millennium earlier: the Han pottery boat models of the first '
+'century show an axial rudder at the transom, slung on tackles in a trunk '
+'rather than hung on pintles, so it could be raised in shoal water — and on '
+'the great junks lowered below the bottom, where it is also the leeway board '
+'of a hull that has no deep keel to grip the water.'},
mast:{stage:4,name:'Mast',
what:'Built in stepped sections — lower mast, topmast, topgallant — each fidded '
+'alongside the head of the one below through the doubling, so it can be sent '
+'down in heavy weather. Steel 1794: the main mast is half the sum of the '
+'lower deck length and the extreme breadth.'},
woolding:{stage:4,name:'Wooldings',
what:'Rope bands hooped round the lower mast. No single tree yields a mast most '
+'of a metre through, so a big ship\'s lower mast is MADE — several timbers '
+'coaked together — and the assembly must be bound or it works apart at sea. '
+'Each woolding is about a dozen turns of tarred rope hove taut and nailed, '
+'pinched between two thin wooden hoops. Iron hoops replaced them from about '
+'1800.'},
mastband:{stage:4,name:'Mast hoops',
what:'Iron hoops shrunk onto a made wooden mast — driven on hot, they grip as '
+'they cool. They do the work rope wooldings did before about 1800: binding '
+'the separate timbers of a built-up lower mast into one spar.'},
cheek:{stage:4,name:'Cheeks',
what:'Timber knees bolted to either side of the masthead at the hounds. Their '
+'upper faces carry the trestletrees, and everything above — crosstrees, top '
+'platform, the fidded heel of the topmast, the men stationed aloft — bears '
+'on those two faces.'},
bowsprit:{stage:4,name:'Bowsprit',
what:'A spar that slopes up and forward over the bow. The stays of the fore mast and its topmast are made '
+'fast to it, and they hold those masts against falling aft.'},
jibBoom:{stage:4,name:'Jib-boom',
what:'A spar run out over the end of the bowsprit, through a round hole in the bowsprit\'s cap. The jib\'s '
+'tack and the fore topgallant stay are made fast near its end.'},
spritYard:{stage:4,name:'Spritsail yard',
what:'The yard slung across under the bowsprit. It sets the spritsail, and it spreads the guys that hold '
+'the jib-boom sideways. It is drawn with no sail.'},
staysailGear:{stage:5,name:'Staysail gear',
what:'A halyard hoists the sail along its stay, a tack holds its fore corner and a sheet its after corner. The '
+'sheet is drawn on the lee side only.'},
shroud:{stage:5,name:'Shrouds',
what:'Standing rigging: fixed ropes from the masthead down to the channels on the '
+"hull's side, taking the sideways pull of the sails. Tarred against rot — "
+'reddish-brown, not black; black tar is petroleum and a century too late.'},
ratline:{stage:5,name:'Ratlines',
what:'Light lines seized across the shrouds to make a ladder aloft. Steel 1794 '
+'gives the spacing outright: thirteen inches, one comfortable rung.'},
toppingLift:{stage:6,name:'Topping lift',
what:'The rope from the lower masthead to the outer end of a gaff boom that carries '
+'the spar\'s weight and holds that end up. It is why a working boom rises aft, '
+'and what the crew top the boom up with to clear the deck when the sail is stowed (r275).'},
throatHalyard:{stage:6,name:'Throat halyard',
what:'The tackle that hoists the gaff by its jaws: a block on the jaws, a block '
+'hung under the lower masthead on the mast\'s after side, and the fall down '
+'the mast to the deck. It carries the weight of the gaff and of the luff it '
+'stretches; the peak halyard only angles the spar (r279).'},
peakHalyard:{stage:6,name:'Peak halyard',
what:'The rope that peaks the gaff up: from a span on the spar near its peak, up '
+'through a block on the masthead, down to a second span nearer the jaws, up '
+'through a lower masthead block, and the fall down to the deck. Ease it and '
+'the peak drops; it is the line the crew set the sail\'s angle with (r279).'},
block:{stage:6,name:'Blocks',
what:'The pulleys the running rigging turns through: a wooden shell round a sheave, '
+'stropped with rope or iron to the spar or the mast it hangs from. A rope '
+'that turns a corner in the air with no block at the corner is drawn wrong (r279).'},
coil:{stage:6,name:'Coils',
what:'The fall of a line made fast to a belaying pin, coiled and hung on the pin '
+'under the rail so the deck stays clear and the line can be cast off and run '
+'with one hand. A pin with no coil on it has nothing belayed to it (r277).'},
lift:{stage:6,name:'Lifts',
what:'The ropes from each yardarm up to the masthead that carry the yard\'s '
+'weight and hold it square. With the sail furled they are all that holds '
+'the arms up, and they are why every sail plan ever drawn shows a V of '
+'rope over each tier of canvas.'},
tack:{stage:6,name:'Tacks',
what:'The rope that hauls a course\'s clew forward and down. On the wind the '
+'weather tack is hauled hard to the bow: it gives the lowest sail a taut '
+'leading edge, which is what turns loose canvas into something that can '
+'drive a ship across the wind rather than only before it.'},
yard:{stage:6,name:'Yard',
what:'The spar a square sail hangs from, slung across the mast and braced round to '
+'trim the sail to the wind. Steel 1794: the main yard is seven eighths of the '
+'main mast, and as thick as its own length asks — seven tenths of an inch to '
+'every yard of length at the slings for a course yard, lighter rates aloft. '
+'It is octagonal amidships and tapers to two fifths at the arms.'},
sail:{stage:7,name:'Sail',
what:'Flax canvas, sewn from bolts twenty-four inches wide — the standard enacted '
+'in 1746 — so the cloths themselves scale the sail for you. Square sails drive '
+'a ship downwind; fore-and-aft sails let it work up to windward.'},
deckhouse:{stage:5,name:'Deckhouse',
what:'On a big wooden ship the hold is cargo, all of it, so the crew lives on '
+'deck: galley, cabins and the engine room stand in white houses on the '
+'weather deck. The forward house holds the donkey boiler and hoisting '
+'engine — the machinery that let thirteen hands work a six-master\'s gear.'},
helm:{stage:5,name:'The wheel',
what:'Right aft, in the open, where the helmsman can watch the leeches and the '
+'sea coming up astern. On the great schooners it drove the rudder through a '
+'screw gear under the wheel box — one man could hold a ship of nearly four '
+'thousand tons.'},
compassPlatform:{stage:5,name:'Compass platform',
what:'A raised platform on an open lattice frame at the stern with a hooded box on it, '
+'as Hurley\'s 1915 plate shows. Read as the standard compass on its platform, clear '
+'of the engine\'s iron: a reading of the plate, not a record.'},
};
function tag(o,key,extra,what){
if(!o)return o;
const P=PARTS[key];
o.userData.part={key,stage:P.stage,name:extra||P.name,what:what||P.what};
return o;
}
function bulwarkFurnitureSpec(S,H){
const openHull=deckCovering(S).mode===0;
const frameTimbers=!!(S.frames&&S.frames.roomAndSpaceM);
const steelShip=S.build==='steel'||S.build==='iron';
if(openHull||!S.deck||!(S.deck.belowSheerM>0.3)||frameTimbers||steelShip)return null;
const L=S.lwl;
const deckAtU=u=>{const d=H.topDeck(u);return d===null?H.deck(u):d;};
const railAtU=u=>{const t=H.islandTop(u);return t===null?H.sheer(u):t;};
const BW=S.bulwark||{};
const pitch=BW.stanchionPitchM||1.2;
const sided=BW.stanchionSidedM||0.12,moulded=BW.stanchionMouldedM||0.15,gap=0.05;
const yPin=BW.pinRailM||0.95,pinRail=(S.year||0)>=1600;
const railW=0.16,railT=0.06,pinPitch=0.25,pinS=0.035,pinH=0.45;
const read={
pitchM:pitch,pitchFrom:BW.stanchionPitchM?'record: bulwark.stanchionPitchM':'class: 1.2 m, about four feet',
sidedM:sided,mouldedM:moulded,gapM:gap,
pinRailM:pinRail?yPin:null,
pinRailFrom:!pinRail?'none: depicted before 1600, before belaying pins'
:BW.pinRailM?'record: bulwark.pinRailM':'class: 0.95 m over the deck',
pinPitchM:pinPitch,stanchionsX:[]};
const skinAt=(u,y)=>{const fb=H.sheer(u);
if(S.bodies&&y>fb){const p=surfacePoint(S,H,u,1);return[p[0],y,sideOver(S,H,u,y)];}
return surfacePoint(S,H,u,fb>0?Math.max(0.62,Math.min(1,0.62+0.38*y / fb)):1);};
const wallAt=u=>H.stepTop(u)===null&&railAtU(u)-deckAtU(u)>=0.3;
const stations=[];
for(let k=0;;k++){
const u=0.05+k*pitch / L;
if(u>0.95)break;
if(!wallAt(u))continue;
stations.push({u,fb:railAtU(u),yD:deckAtU(u)});
}
for(const isl of((S.islands&&S.islands.list)||[]))for(const ue of(isl.poop?[...isl.u,H.poopU0(isl)]:isl.u)){
if(ue<=0||ue>=1)continue;
for(const uu of[ue-0.08 / L,ue+0.08 / L])
if(uu>0.035&&uu<0.965&&wallAt(uu)&&!stations.some(st=>Math.abs(st.u-uu)<0.3 / L&&H.islandOf(st.u)===H.islandOf(uu)))
stations.push({u:uu,fb:railAtU(uu),yD:deckAtU(uu)});
}
stations.sort((a,b)=>a.u-b.u);
const runs=[],pins=[];
if(pinRail&&stations.length){
const NU=90;
for(const sgn of[-1,1]){
let run=[];
const flush=()=>{
if(run.length<2){run=[];return;}
runs.push({sgn,pts:run});
const x0=run[0].x,x1=run[run.length-1].x,n=Math.max(1,Math.floor((x1-x0) / pinPitch));
for(let k=0;k<=n;k++){
const x=x0+(x1-x0)*(k / n);
let j=0;while(j<run.length-2&&run[j+1].x<x)j++;
const t=(x-run[j].x) / Math.max(1e-6,run[j+1].x-run[j].x);
const y=run[j].y+(run[j+1].y-run[j].y)*t,zi=run[j].zi+(run[j+1].zi-run[j].zi)*t;
const u=run[j].u+(run[j+1].u-run[j].u)*t;
pins.push({x,y:y+0.05,z:sgn*(zi+railW / 2),sgn,u});
}
run=[];
};
let lastIsl;
for(let i=0;i<=NU;i++){
const u=0.035+(i / NU)*0.93;
const yD=deckAtU(u);
const isl=(H.poopOf(u)||{}).P||H.islandOf(u);
if(i&&isl!==lastIsl)flush();
lastIsl=isl;
if(!wallAt(u)||railAtU(u)-yD<yPin+0.15){flush();continue;}
const p=skinAt(u,yD+yPin);
run.push({u,x:p[0],y:yD+yPin,zi:Math.abs(p[2])-gap-moulded-railW});
}
flush();
}
}
return{BW,pitch,sided,moulded,gap,yPin,pinRail,railW,railT,pinPitch,pinS,pinH,
read,skinAt,stations,runs,pins,fifeRails:[]};
}
function buildFittings(S,group,mats){
const timberShip=!(S.build==='iron'||S.build==='steel');
const laidDeck=deckCovering(S).mode===1;
const openHull=deckCovering(S).mode===0;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const deckAtU=u=>H.deck(u);
const halfAtU=u=>Math.abs(deckEdge(S,H,u)[2]);
const capH=S.capM?S.capM:B*0.016*1.6;
const timberIsland=!(S.build==='steel'||S.build==='iron');
const railAtU=u=>{const w=H.wellTop(u);if(w!==null)return w-capH;
const it=timberIsland?H.islandTop(u):null;return it!==null?it:H.sheer(u);};
const railHalfAtU=u=>Math.abs(surfacePoint(S,H,u,1)[2]);
const wood=mats.woodDark,pale=mats.woodPale||mats.woodDark;
if(!openHull){
const pos=[],idx=[];
const NU=90;let base=0;
const T=S.decks?linerHouse(S):null;
const t0=T&&T.tiers.length?T.tiers[0]:null;
const open=(u)=>{
if(H.stepTop(u)!==null)return false;
if(H.islandTop(u)!==null)return timberIsland;
if(!t0||u<t0.uA||u>t0.uB)return true;
return halfAtU(u)-t0.half(u)>B*0.045;
};
for(const sgn of[-1,1]){
let run=[];
const flush=()=>{
if(run.length<2){run=[];return;}
const start=base;
for(const q of run){
const r=S.capM?S.capM / 1.6:B*0.016;
if(S.bodies){
const at=u=>{const c=Math.max(0,Math.min(1,u));return[(c-0.5)*L+H.rake(c),sideOver(S,H,c,railAtU(q.u))];};
const e=Math.max(1e-5,Math.min(6e-4,q.u*0.2)),p0=at(q.u-e),p1=at(q.u+e),tl=Math.hypot(p1[0]-p0[0],p1[1]-p0[1])||1;
const nx=-(p1[1]-p0[1]) / tl,nz=(p1[0]-p0[0]) / tl,iz=Math.max(0,q.hb-nz*r);
pos.push(q.x-nx*r,q.y,sgn*iz,q.x-nx*r,q.y+r*1.6,sgn*iz,q.x+nx*r*0.3,q.y+r*1.6,sgn*(q.hb+nz*r*0.3),q.x+nx*r*0.3,q.y,sgn*(q.hb+nz*r*0.3));
continue;
}
pos.push(q.x,q.y,sgn*(q.hb-r),q.x,q.y+r*1.6,sgn*(q.hb-r),
q.x,q.y+r*1.6,sgn*(q.hb+r*0.3),q.x,q.y,sgn*(q.hb+r*0.3));
}
for(let i=0;i<run.length-1;i++){
const a=start+i*4,b=a+4;
for(let f=0;f<4;f++){
const c=(f+1)%4;
idx.push(a+f,b+f,a+c,a+c,b+f,b+c);
}
}
base+=run.length*4;
run=[];
};
let lastIslC;
const Ucap=[];
for(let i=0;i<=NU;i++)Ucap.push(0.035+(i / NU)*0.93);
if(S.bodies)for(const u of hullStations(S,420))if(u<0.035||u>0.965)Ucap.push(u);
if(timberIsland)for(const isl of((S.islands&&S.islands.list)||[]))for(const ue of(isl.poop?[...isl.u,H.poopU0(isl)]:isl.u))
if(ue>0&&ue<1)Ucap.push(ue-0.08 / L,ue+0.08 / L);
Ucap.sort((a,b)=>a-b);
for(let i=0;i<Ucap.length;i++){
const u=Ucap[i];
const islC=(H.poopOf(u)||{}).P||H.islandOf(u);
if(i&&islC!==lastIslC)flush();
lastIslC=islC;
if(!open(u)){flush();continue;}
run.push({u,x:(u-0.5)*L+H.rake(u),y:railAtU(u),hb:sideOver(S,H,u,railAtU(u))});
}
flush();
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);g.computeVertexNormals();
const railMat=(S.build==='steel'||S.build==='iron')
?new THREE.MeshStandardMaterial({color:0x4a5057,roughness:0.58,metalness:0.42})
:pale;
group.add(tag(new THREE.Mesh(g,railMat),'rail'));
}
const BF=(S.__belay&&S.__belay.spec)||bulwarkFurnitureSpec(S,H);
if(BF){
const{BW,pitch,sided,moulded,gap,yPin,pinRail,railW,railT,pinPitch,pinS,pinH,
read,skinAt,stations}=BF;
const UP=new THREE.Vector3(0,1,0);
for(const sgn of[-1,1])for(const st of stations){
const pf=skinAt(st.u,st.yD),ph=skinAt(st.u,st.fb-0.05);
const foot=new THREE.Vector3(pf[0],st.yD,sgn*(Math.abs(pf[2])-gap-moulded / 2));
const head=new THREE.Vector3(ph[0],st.fb-0.05,sgn*(Math.abs(ph[2])-gap-moulded / 2));
const dir=head.clone().sub(foot),h=dir.length();dir.normalize();
const m=new THREE.Mesh(new THREE.BoxGeometry(sided,h,moulded),wood);
m.position.copy(foot).addScaledVector(dir,h / 2);
m.quaternion.setFromUnitVectors(UP,dir);
m.userData.bulwarkFurniture=read;
m.userData.bulwarkStanchion={u:+st.u.toFixed(4),side:sideName(sgn),
foot:[+foot.x.toFixed(3),+foot.y.toFixed(3),+foot.z.toFixed(3)],
head:[+head.x.toFixed(3),+head.y.toFixed(3),+head.z.toFixed(3)]};
group.add(tag(m,'bulwarkStanchion','Bulwark stanchion',
`A ${sided.toFixed(2)} by ${moulded.toFixed(2)} m timber standing inside the bulwark from the deck to a hand `+
`under the cap, one every ${pitch.toFixed(2)} m (${BW.stanchionPitchM ? 'the record’s pitch' : 'the class pitch; no plate of this ship has been read for it'}); `+
`the planking is fastened outside it${pinRail ? ', the pin rail inside' : ''}.`));
if(sgn>0)read.stanchionsX.push(+foot.x.toFixed(3));
}
if(pinRail&&stations.length){
const pos=[],idx=[],ppos=[],pidx=[];
let base=0;
const pushBoxTo=(ppos,pidx,cx,cy,cz,sx,sy,sz)=>{
const X=sx / 2,Y=sy / 2,Z=sz / 2,b0=ppos.length / 3;
const F=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,1,0],[0,0,-1]],[[0,1,0],[0,0,1],[1,0,0]],
[[0,-1,0],[0,0,-1],[1,0,0]],[[0,0,1],[0,1,0],[-1,0,0]],[[0,0,-1],[0,1,0],[1,0,0]]];
F.forEach(([n,a,b],f)=>{
for(const[sa,sb]of[[-1,-1],[1,-1],[1,1],[-1,1]])
ppos.push(cx+X*(n[0]+sa*a[0]+sb*b[0]),cy+Y*(n[1]+sa*a[1]+sb*b[1]),cz+Z*(n[2]+sa*a[2]+sb*b[2]));
const o=b0+f*4;pidx.push(o,o+1,o+2,o,o+2,o+3);
});
};
const pushBox=(...a)=>pushBoxTo(ppos,pidx, ...a);
for(const{sgn,pts:run}of BF.runs){
const start=base;
for(const q of run)
pos.push(q.x,q.y-railT / 2,sgn*(q.zi+railW),q.x,q.y+railT / 2,sgn*(q.zi+railW),
q.x,q.y+railT / 2,sgn*q.zi,q.x,q.y-railT / 2,sgn*q.zi);
for(let i=0;i<run.length-1;i++){
const a=start+i*4,b=a+4;
for(let f=0;f<4;f++){const c=(f+1)%4;idx.push(a+f,b+f,a+c,a+c,b+f,b+c);}
}
base+=run.length*4;
}
for(const p of BF.pins)pushBox(p.x,p.y,p.z,pinS,pinH,pinS);
const mkG=(P,I)=>{const gg=new THREE.BufferGeometry();
gg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));gg.setIndex(I);gg.computeVertexNormals();return gg;};
const railMesh=new THREE.Mesh(mkG(pos,idx),wood);
railMesh.userData.bulwarkFurniture=read;
group.add(tag(railMesh,'pinRail','Pin rail',
`The rail along the inside of the bulwark, ${yPin.toFixed(2)} m over the deck (${BW.pinRailM ? 'the record’s height' : 'the class height, a waist; no plate of this ship has been read for it'}), `+
`${railW.toFixed(2)} wide on the stanchions’ inner faces, bored for a belaying pin every ${pinPitch.toFixed(2)} m.`));
const pinsMesh=new THREE.Mesh(mkG(ppos,pidx),wood);
pinsMesh.userData.bulwarkFurniture=read;
pinsMesh.userData.pins=BF.pins.map(p=>[+p.x.toFixed(3),+p.y.toFixed(3),+p.z.toFixed(3)]);
group.add(tag(pinsMesh,'pinRail','Belaying pins',
`The pins standing through the pin rail, ${pinH.toFixed(2)} m long, one every ${pinPitch.toFixed(2)} m; a line is made fast with figure-of-eight turns round the pin above and below the rail.`));
for(const fr of BF.fifeRails||[]){
if(fr.bitts){buildMastBitts(S,group,fr,{wood,mats,mkG,pushBoxTo,pinS,pinH});continue;}
const fpos=[],fidx=[],fppos=[],fpidx=[];
for(const r of fr.rails){
const alongZ=Math.abs(r.b[2]-r.a[2])>Math.abs(r.b[0]-r.a[0]);
const len=alongZ?Math.abs(r.b[2]-r.a[2])+railW:Math.abs(r.b[0]-r.a[0])+railW;
pushBoxTo(fpos,fidx,(r.a[0]+r.b[0]) / 2,fr.yRail,(r.a[2]+r.b[2]) / 2,alongZ?railW:len,railT,alongZ?len:railW);
}
const hP=fr.yRail-railT / 2-fr.yDeck;
for(const p of fr.posts)pushBoxTo(fpos,fidx,p[0],fr.yDeck+hP / 2,p[1],fr.postS,hP,fr.postS);
for(const p of fr.pins)pushBoxTo(fppos,fpidx,p[0],p[1],p[2],pinS,pinH,pinS);
const railM=new THREE.Mesh(mkG(fpos,fidx),wood);
railM.userData.bulwarkFurniture=read;railM.userData.fifeRail=fr;
group.add(tag(railM,'fifeRail','Fife rail',
`The rail round the foot of mast ${fr.mast}, ${(fr.yRail - fr.yDeck).toFixed(2)} m over the deck on ${fr.posts.length} posts, open aft: `+
`${fr.from.startsWith('record') ? 'the record’s figures' : 'class figures — no plate of this ship shows the foot of this mast'}; `+
`the falls that come down the mast are made fast to its pins.`));
const pinsM2=new THREE.Mesh(mkG(fppos,fpidx),wood);
pinsM2.userData.bulwarkFurniture=read;pinsM2.userData.fifeRail=fr;
pinsM2.userData.pins=fr.pins.slice();
group.add(tag(pinsM2,'fifeRail','Fife rail pins',
`${fr.pins.length} belaying pins standing through the fife rail of mast ${fr.mast}, one every ${pinPitch.toFixed(2)} m along its three rails.`));
}
}
}
if(S.deck&&S.deck.throughBeams){
const n=S.deck.throughBeams;
const sq=S.deck.beamSidedM||0.30,proud=S.deck.beamProudM||0.25;
const rows=beamRows(S),us=rows.map(r=>r.u);
const endGrain=mats.endGrain||(mats.endGrain=(()=>{
const c=document.createElement('canvas');c.width=c.height=64;
const ctx=c.getContext('2d');
ctx.fillStyle='#846b4b';ctx.fillRect(0,0,64,64);
ctx.strokeStyle='rgba(52, 34, 18, 0.55)';ctx.lineWidth=1.1;
for(let r=2.5;r<74;r+=3.2+0.9*((r*1.7)%1)){
ctx.beginPath();ctx.ellipse(40,44,r,r*0.84,0.25,0,Math.PI*2);ctx.stroke();
}
ctx.strokeStyle='rgba(30, 20, 10, 0.85)';ctx.lineWidth=1.5;
for(const a of[0.35,2.05,3.95]){
ctx.beginPath();ctx.moveTo(40,44);ctx.lineTo(40+44*Math.cos(a),44+44*Math.sin(a));ctx.stroke();
}
const tex=new THREE.CanvasTexture(c);
if('colorSpace'in tex)tex.colorSpace=THREE.SRGBColorSpace;
return new THREE.MeshStandardMaterial({map:tex,roughness:0.93});
})());
us.forEach((u,i)=>{
const e=deckEdge(S,H,u);
const du=sq / 2 / S.lwl;
const exit=Math.max(Math.abs(e[2]),Math.abs(deckEdge(S,H,u-du)[2]),Math.abs(deckEdge(S,H,u+du)[2]));
const half=exit+proud;
const bm=new THREE.Mesh(new THREE.BoxGeometry(sq,sq,half*2),
[wood,wood,wood,wood,endGrain,endGrain]);
const gapT=deckOverBeamTop(S);
bm.position.set(e[0],deckAtU(u)-gapT-sq / 2,0);
bm.name='deck-beam';
const kS=S.deck.kneeSidedM||0.20,kM=0.22,gap=0.05;
const uTop=uAtXV(S,H,e[0],1,u),uT=uTop==null?u:uTop;
const yTop=railAtU(uT)-0.10,yFoot=deckAtU(u)-gapT;
for(const sgn of[-1,1]){
const zD=Math.abs(e[2])-gap-kM / 2;
const zT=railHalfAtU(uT)-gap-kM / 2;
const len=Math.hypot(yTop-yFoot,zT-zD);
if(len<0.25)continue;
const kg=new THREE.Group();
const vert=new THREE.Mesh(new THREE.BoxGeometry(kS,len,kM),wood);
vert.position.set(0,(yTop+yFoot) / 2,sgn*(zD+zT) / 2);
vert.rotation.x=sgn*Math.atan2(zT-zD,yTop-yFoot);
const armL=Math.min(0.9,Math.abs(e[2])*0.35);
const arm=new THREE.Mesh(new THREE.BoxGeometry(kS,0.18,armL),wood);
arm.position.set(0,yFoot+0.09,sgn*(Math.abs(e[2])-gap-armL / 2));
vert.name='deck-knee';arm.name='deck-knee-arm';
kg.add(vert,arm);kg.position.x=e[0];kg.name='knee';
group.add(tag(kg,'crossbeam','Standing knee at through-beam '+(i+1)+', '+sideName(sgn),
'A grown knee standing on the beam and against the inside of the planking, up to the '
+'top strake — Lahn, Blatt 3, draws one at every beam end. Sidings are class defaults.'));
}
const st=rows[i].st;
const where=st?(st.spant!==undefined?' Spant '+st.spant:' u '+st.u)+(st.derived?' — '+st.derived:", the record's")
:S.deck.beamsAtU?" the record's":' a CLASS DEFAULT, the beams spread evenly over the deck';
group.add(tag(bm,'crossbeam','Through-beam '+(i+1)+' of '+n+' (Durchbalken'+(st&&st.name?', '+st.name:'')+')',
'An athwartship deck beam whose heads pass through the planking and stand '
+Math.round(proud*100)+' cm proud of the hull side — the beam-ended profile '
+'every cog seal draws. Count from the record; its station'+where
+'; '+Math.round(sq*100)+' cm square is a class default below what the plates resolve.'));
});
if(S.deck.beamHeightsFromKeelM&&S.deck.deckAboveBeamCentreM!=null){
const cs=0.20,yOff=0.02+cs / 2;
const dl=deckLineFromBeams(S);
for(let i=0;i+1<us.length;i++){
const uA=us[i],uB=us[i+1];
if(dl&&dl.breakU!==undefined&&uA<dl.breakU&&uB>dl.breakU)continue;
const xA=(uA-0.5)*L+H.rake(uA)+sq / 2,xB=(uB-0.5)*L+H.rake(uB)-sq / 2;
if(xB-xA<0.3)continue;
const half=Math.min(Math.abs(deckEdge(S,H,uA)[2]),Math.abs(deckEdge(S,H,uB)[2]))-0.6;
const NS=12,pts=[];
for(let k=0;k<=NS;k++){const u=uA+(uB-uA)*k / NS;pts.push([(u-0.5)*L+H.rake(u),deckAtU(u)-yOff]);}
for(const zc of[-half,-half / 3,half / 3,half]){
const g=new THREE.BufferGeometry();const pos=[],idx=[];
pts.forEach((p,k)=>{
const x=Math.max(xA,Math.min(xB,p[0]));
pos.push(x,p[1]+cs / 2,zc-cs / 2,x,p[1]+cs / 2,zc+cs / 2,x,p[1]-cs / 2,zc+cs / 2,x,p[1]-cs / 2,zc-cs / 2);
if(k){const a=(k-1)*4,b=k*4;for(let f=0;f<4;f++){const c=(f+1)%4;idx.push(a+f,a+c,b+f,a+c,b+c,b+f);}}
});
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
const cm=new THREE.Mesh(g,wood);cm.name='deck-carling';
group.add(tag(cm,'crossbeam','Carling between through-beams '+(i+1)+' and '+(i+2),
'A fore-and-aft timber on the beams, under the deck planking — Lahn, Blatt 3, draws four '
+'on each beam; the deck is planked across them. Their spacing and the 20 cm siding are class defaults.'));
}
}
}
}
if(deckCovering(S).mode===1){
const pos=[],idx=[];
const NU=90;let vbase=0;
const w=Math.min(Math.max(B*0.02,0.15),0.45);
for(const sgn of[-1,1]){
for(let i=0;i<=NU;i++){
const u=0.035+(i / NU)*0.93;
const e=deckEdge(S,H,u);
const x=e[0],fb=e[1],hb=e[2];
const wu=Math.min(w,hb*0.55);
const yT=fb+0.034,yB=fb-0.012;
pos.push(x,yT,sgn*(hb-wu),x,yT,sgn*hb,
x,yB,sgn*hb,x,yB,sgn*(hb-wu));
}
for(let i=0;i<NU;i++){
const a=vbase+i*4,b=a+4;
for(let f=0;f<4;f++){
const c=(f+1)%4;
idx.push(a+f,b+f,a+c,a+c,b+f,b+c);
}
}
vbase+=(NU+1)*4;
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);g.computeVertexNormals();
const wwMat=new THREE.MeshStandardMaterial({color:0x3a2c1c,roughness:0.88});
group.add(tag(new THREE.Mesh(g,wwMat),'waterway'));
}
if(S.capstan&&S.capstan.form==='spill'){
const R=S.capstan;
const onCastle=!!(R.onCastle&&S.castle&&S.castle.fromU!=null);
const u=R.atU!=null?R.atU
:onCastle?(S.castle.fromU+S.castle.toU) / 2:0.62;
const CGs=onCastle?castleGeom(S,H):null;
const deckY=CGs?CGs.yDeck:onCastle?deckAtU(u)+(S.castle.deckHM||1.95):deckAtU(u);
const Db=R.diaM||0.56,Ht=R.heightM||1.76;
const coneH=0.46*Ht,headH=Ht-coneH;
const rFoot=Db / 2,rNeck=0.36*Db,rHead=0.48*Db;
const cg=new THREE.Group();
const step=new THREE.Mesh(new THREE.BoxGeometry(Db*1.5,0.10,Db*1.5),wood);
step.name='spill-step';step.position.y=deckY+0.05;cg.add(step);
const cone=new THREE.Mesh(new THREE.CylinderGeometry(rNeck,rFoot,coneH,16),wood);
cone.name='spill-cone';cone.position.y=deckY+coneH / 2;cg.add(cone);
const hGeo=new THREE.CylinderGeometry(rHead,rHead,headH,8).toNonIndexed();
hGeo.computeVertexNormals();
const head=new THREE.Mesh(hGeo,wood);
head.name='spill-head';head.position.y=deckY+coneH+headH / 2;
cg.add(head);
const nB=R.bars||2,spL=2.0;
for(let i=0;i<nB;i++){
const sp=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,spL,8),pale);
sp.name='spill-bar';
sp.rotation.z=Math.PI / 2;sp.rotation.y=(i / nB)*Math.PI;
sp.position.y=deckY+coneH+headH*(0.42+0.26*(i / Math.max(1,nB-1)));
cg.add(sp);
}
cg.position.x=(u-0.5)*L+(onCastle?H.rake(u):0);
group.add(tag(cg,'capstan'));
}
for(const ST of capstanStations(S)){
const u=ST.u,y=deckAtU(u);
const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
const D=ST.D;
const H=clampN(0.86*D,1.15,1.35);
const headT=0.30*H,whelpH=H-headT;
const nW=S.capstan.whelps||6,nB=ST.bars;
const body=S.capstan.paint==='red'
?(mats.capRed||(mats.capRed=new THREE.MeshStandardMaterial(
{color:0x7a3226,roughness:0.72})))
:wood;
const iron=mats.capIron||(mats.capIron=new THREE.MeshStandardMaterial(
{color:0x2a2d31,roughness:0.52,metalness:0.55}));
const cg=new THREE.Group();
const core=new THREE.Mesh(new THREE.CylinderGeometry(D*0.16,D*0.16,whelpH,12),body);
core.name='cap-core';core.position.y=y+whelpH / 2;cg.add(core);
const wp=new THREE.Shape();
wp.moveTo(D*0.13,0);wp.lineTo(D*0.50,0);
wp.lineTo(D*0.455,whelpH*0.38);wp.lineTo(D*0.41,whelpH);
wp.lineTo(D*0.13,whelpH);wp.closePath();
const wGeo=new THREE.ExtrudeGeometry(wp,{depth:D*0.15,bevelEnabled:false});
wGeo.translate(0,0,-D*0.075);
for(let i=0;i<nW;i++){
const w=new THREE.Mesh(wGeo,body);
w.name='cap-whelp';w.position.y=y;w.rotation.y=-(i / nW)*Math.PI*2;
cg.add(w);
}
const ch=new THREE.Shape();
ch.moveTo(D*0.16,0);ch.lineTo(D*0.40,0);
ch.lineTo(D*0.37,whelpH*0.14);ch.lineTo(D*0.16,whelpH*0.14);ch.closePath();
const chGeo=new THREE.ExtrudeGeometry(ch,{depth:D*0.13,bevelEnabled:false});
chGeo.translate(0,0,-D*0.065);
for(let i=0;i<nW;i++){
const a=((i+0.5) / nW)*Math.PI*2;
for(const yy of[y+whelpH*0.02,y+whelpH*0.82]){
const c=new THREE.Mesh(chGeo,body);
c.name='cap-chock';c.position.y=yy;c.rotation.y=-a;
cg.add(c);
}
}
const head=new THREE.Mesh(
new THREE.CylinderGeometry(D*0.50,D*0.46,headT,20),body);
head.name='cap-head';head.position.y=y+whelpH+headT / 2;cg.add(head);
const barY=y+H-headT / 2;
for(let i=0;i<nB;i++){
const a=(i / nB)*Math.PI*2;
const bar=new THREE.Mesh(
new THREE.CylinderGeometry(D*0.020,D*0.026,D*2.1,8),pale);
bar.name='cap-bar';
bar.rotation.z=Math.PI / 2;bar.rotation.y=a;
bar.position.set(Math.cos(a)*D*1.35,barY,Math.sin(a)*D*1.35);
cg.add(bar);
}
for(const sgn of[1,-1]){
const p=new THREE.Mesh(new THREE.BoxGeometry(D*0.22,D*0.05,D*0.06),iron);
p.name='cap-pawl';
const a=(0.5 / nW)*Math.PI*2+(sgn>0?0:Math.PI);
p.position.set(Math.cos(a)*D*0.52,y+D*0.025,Math.sin(a)*D*0.52);
p.rotation.y=-a;
cg.add(p);
}
cg.position.x=(u-0.5)*L;
cg.userData.capstanStation={name:ST.name,u,drumDiaM:D,bars:nB,barTipM:D*1.35+D*1.05,barY:barY-y,
classStation:!!ST.classStation};
group.add(tag(cg,'capstan',ST.name||undefined,ST.what||undefined));
}
if(S.windlass){
const u=S.windlass.atU||0.5,y=deckAtU(u);
const clampW=(v,a,b)=>Math.max(a,Math.min(b,v));
const len=S.windlass.barrelLenM||B*0.55;
const D=S.windlass.barrelDiaM||0.5;
const axisY=y+clampW(0.30+D / 2,0.45,0.90);
const wg=new THREE.Group();
const bGeo=new THREE.CylinderGeometry(D / 2,D / 2,len,8,1).toNonIndexed();
bGeo.computeVertexNormals();
const bar=new THREE.Mesh(bGeo,wood);
bar.name='win-barrel';bar.rotation.x=Math.PI / 2;
bar.position.y=axisY;wg.add(bar);
const stH=S.windlass.postHM||(axisY-y)+D*0.42;
for(const sg of[1,-1]){
const st=new THREE.Mesh(new THREE.BoxGeometry(0.30,stH,0.26),wood);
st.name='win-standard';
st.position.set(0,y+stH / 2,sg*(len / 2+0.13));
wg.add(st);
const j=new THREE.Mesh(
new THREE.CylinderGeometry(D*0.18,D*0.18,0.32,10),wood);
j.name='win-journal';j.rotation.x=Math.PI / 2;
j.position.set(0,axisY,sg*(len / 2+0.10));
wg.add(j);
}
if(S.windlass.throughBars){
for(const[zf,ang]of[[-0.20,1.15],[0.28,-1.15]]){
const spL=2.0;
const sp=new THREE.Mesh(
new THREE.CylinderGeometry(0.028,0.028,spL,8),pale);
sp.name='win-bar';
sp.rotation.z=ang;
sp.position.set(0,axisY,zf*len);
wg.add(sp);
}
}else{
const underCastle=S.castle&&u>S.castle.fromU&&u<S.castle.toU;
const restAngs=underCastle?[[-0.22,1.18],[0.30,-1.18]]
:[[-0.22,0.55],[0.30,-0.35]];
for(const[zf,ang]of restAngs){
const spL=1.7,seat=0.22;
const sp=new THREE.Mesh(
new THREE.CylinderGeometry(0.022,0.030,spL,8),pale);
sp.name='win-spike';
sp.rotation.z=ang;
const dx=-Math.sin(ang),dy=Math.cos(ang);
sp.position.set(dx*(spL / 2-seat),axisY+dy*(spL / 2-seat),zf*len);
wg.add(sp);
}
}
wg.position.x=(u-0.5)*L;
group.add(tag(wg,'windlass'));
}
const CG=castleGeom(S,H);
if(CG){
const{xA,xT,xF,yDeck,wC,wIn,wF,wA,rH,xPost,uAtX,plan:P}=CG;
const cg=new THREE.Group();
const afterdeckAtX=x=>deckAtU(Math.min(1,uAtX(x)));
const hullHalfAtX=x=>{const u=uAtX(x);return u>=1?0:halfAtU(u);};
const box=(len,h,w,x,y,z,nm,rotY,mat)=>{
const m=new THREE.Mesh(new THREE.BoxGeometry(len,h,w),mat||wood);
m.position.set(x,y,z);if(rotY)m.rotation.y=rotY;m.name=nm;cg.add(m);return m;
};
const base=new THREE.Color(deckCovering(S).col).multiplyScalar(0.88);
const plankW=0.30;let pi=0;
const strip=(x0,x1,zLo,zHi,tone)=>{
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute([
x0,yDeck,zLo(x0),x1,yDeck,zLo(x1),x1,yDeck,zHi(x1),x0,yDeck,zHi(x0)],3));
g.setIndex([0,2,1,0,3,2]);g.computeVertexNormals();
const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({
color:tone,roughness:0.86,side:THREE.DoubleSide}));
m.name='castle-deck';cg.add(m);
};
for(let x0=xF;x0<xA-0.02;x0+=plankW,pi++){
const x1=Math.min(xA,x0+plankW-0.012);
const tone=base.clone().multiplyScalar(0.90+0.18*((pi*7)%5) / 4);
if(x0>=xT-1e-6)strip(x0,x1,x=>-wC(x),x=>wC(x),tone);
else{strip(x0,x1,()=>wIn,()=>wF,tone);strip(x0,x1,()=>-wF,()=>-wIn,tone);}
}
const yL=yDeck-0.12,taper=Math.atan2(wF-wA,CG.aftLen);
for(const sg of[1,-1]){
box(xA-xF,0.20,0.16,(xA+xF) / 2,yL,sg*(wIn+0.10),'castle-longitudinal');
box(xT-xF,0.20,0.16,(xT+xF) / 2,yL,sg*(wF-0.14),'castle-longitudinal');
box(CG.aftLen / Math.cos(taper),0.20,0.16,(xA+xT) / 2,yL,
sg*((wF+wA) / 2-0.14),'castle-longitudinal',sg*taper);
}
box(CG.aftLen,0.20,0.16,(xA+xT) / 2,yL,0,'castle-longitudinal');
const yQ=yDeck-0.44;
const rows=[xPost-0.35,xPost-2.6,xT,xF+CG.sideLen / 2,xF+0.15];
rows.forEach((xr,i)=>{
const w=wC(xr),yDk=afterdeckAtX(xr);
box(0.22,0.22,2*w,xr,yQ+0.11,0,'castle-beam');
if(i<2){
box(0.26,0.26,2*w-0.1,xr,yDk+0.13,0,'castle-heckbalken');
const pH=Math.max(0.2,yQ-(yDk+0.26));
for(const sg of[1,-1])box(0.18,pH,0.18,xr,yDk+0.26+pH / 2,sg*(w-0.2),'castle-post');
}else{
const zP=Math.min(w-0.2,hullHalfAtX(xr)-0.28),pH=Math.max(0.2,yQ-yDk);
for(const sg of[1,-1])box(0.18,pH,0.18,xr,yDk+pH / 2,sg*zP,'castle-post');
}
});
const boardT=0.045,nB=CG.nBoards;
const boardMat=k=>{const m=wood.clone();m.color=wood.color.clone().multiplyScalar(0.90+0.16*((k*5)%7) / 6);return m;};
const runAng=(x0,z0,x1,z1)=>Math.atan2(-(z1-z0),x1-x0);
const boardRun=(x0,z0,x1,z1,n,yLo,yHi,nm)=>{
const len=Math.hypot(x1-x0,z1-z0),ang=runAng(x0,z0,x1,z1),bw=len / n;
for(let k=0;k<n;k++){
const q=(k+0.5) / n;
box(bw-0.012,yHi-yLo,boardT,x0+(x1-x0)*q,(yLo+yHi) / 2,z0+(z1-z0)*q,nm,ang,boardMat(k));
}
box(len,0.06,0.10,(x0+x1) / 2,yHi+0.03,(z0+z1) / 2,'castle-rail',ang);
};
const lowerRun=(x0,z0,x1,z1)=>{
const len=Math.hypot(x1-x0,z1-z0),ang=runAng(x0,z0,x1,z1);
for(let c=0;c<4;c++)
box(len,0.14,0.05,(x0+x1) / 2,yDeck-0.02-0.075-c*0.15,(z0+z1) / 2,'castle-wall-lower',ang);
};
const pitch=Math.hypot(CG.aftLen,wF-wA) / nB;
for(const sg of[1,-1]){
boardRun(xT,sg*wF,xA,sg*wA,nB,yDeck,yDeck+rH,'castle-wall');
lowerRun(xT,sg*wF,xA,sg*wA);
boardRun(xF,sg*wF,xT,sg*wF,Math.max(3,Math.round(CG.sideLen / pitch)),yDeck,yDeck+rH*0.6,'castle-wall-wing');
lowerRun(xF,sg*wF,xT,sg*wF);
}
boardRun(xA,-wA,xA,wA,Math.max(3,Math.round(2*wA / pitch)),yDeck,yDeck+rH,'castle-wall-aft');
for(const c of[0,1,2,3]){
if(c===0){box(0.05,0.14,2*wA,xA,yDeck-0.02-0.075,0,'castle-wall-lower');continue;}
for(const sg of[1,-1])
box(0.05,0.14,wA-0.35,xA,yDeck-0.02-0.075-c*0.15,sg*(0.35+(wA-0.35) / 2),'castle-wall-lower');
}
const railRun=(x0,z0,x1,z1,nm)=>{
const len=Math.hypot(x1-x0,z1-z0),ang=runAng(x0,z0,x1,z1),n=Math.max(2,Math.round(len / 0.7));
for(let k=0;k<=n;k++){const q=k / n;box(0.07,rH,0.07,x0+(x1-x0)*q,yDeck+rH / 2,z0+(z1-z0)*q,'castle-stanchion');}
for(const fr of[0.5,1.0])box(len,0.08,0.08,(x0+x1) / 2,yDeck+rH*fr,(z0+z1) / 2,nm,ang);
};
for(const sg of[1,-1]){
railRun(xF+0.04,sg*(wIn+0.04),xT-0.04,sg*(wIn+0.04),'castle-rail');
railRun(xF+0.04,sg*(wIn+0.04),xF+0.04,sg*(wF-0.06),'castle-rail');
}
railRun(xT+0.04,-wIn,xT+0.04,wIn,'castle-breastrail');
const winU=S.windlass?(S.windlass.atU||0.5):uAtX(xT);
const xWind=(winU-0.5)*L+H.rake(winU);
const cbF=Math.max(xT+0.2,xWind+(S.windlass?(S.windlass.barrelDiaM||0.6) / 2:0)+0.35);
const cbT=Math.min(xPost-0.5,xA-0.6),zIn=0.75;
if(cbT-cbF>1.0)for(const sg of[1,-1]){
const cp=[],ci=[];const NW=Math.max(3,Math.round((cbT-cbF) / 0.8));
for(let k=0;k<=NW;k++){
const x=cbF+(cbT-cbF)*k / NW;
cp.push(x,afterdeckAtX(x)-0.02,sg*zIn,x,yDeck-0.02,sg*zIn);
}
for(let k=0;k<NW;k++){const a=k*2,b=a+2;ci.push(a,b,a+1,a+1,b,b+1);}
const cw=new THREE.BufferGeometry();
cw.setAttribute('position',new THREE.Float32BufferAttribute(cp,3));
cw.setIndex(ci);cw.computeVertexNormals();
const cm=new THREE.Mesh(cw,wood);cm.material=wood.clone();
cm.material.side=THREE.DoubleSide;cm.name='castle-cabin';cg.add(cm);
for(const[x,nm]of[[cbF,'castle-cabin-fwd'],[cbT,'castle-cabin-aft']]){
const wOut=Math.max(zIn+0.3,hullHalfAtX(x)-0.02),hW=yDeck-afterdeckAtX(x);
box(0.05,hW-0.04,wOut-zIn,x,afterdeckAtX(x)+hW / 2-0.02,sg*(zIn+(wOut-zIn) / 2),nm);
}
box(0.65,1.35,0.04,cbF+0.4,afterdeckAtX(cbF+0.4)+0.7,sg*(zIn-0.005),'castle-door',0,
new THREE.MeshStandardMaterial({color:0x241a10,roughness:0.95}));
}
group.add(tag(cg,'castle'));
}else
if(S.castle&&S.castle.fromU!=null&&S.castle.toU!=null){
const cF=S.castle.fromU,cT=S.castle.toU;
const dH=S.castle.deckHM||1.95,rH=S.castle.railHM||1.0;
const cg=new THREE.Group();
const xAt=u=>(u-0.5)*L+H.rake(u);
const wAt=u=>halfAtU(u)-0.06;
const dY=u=>deckAtU(u)+dH;
const NS=Math.max(6,Math.round((cT-cF)*L / 0.8));
const base=new THREE.Color(deckCovering(S).col).multiplyScalar(0.88);
const wMax=wAt(cF),plankW=0.30;
let pi=0;
for(let zc=-wMax+plankW / 2;zc<wMax;zc+=plankW,pi++){
const dp=[],di=[];let n=0;
for(let k=0;k<=NS;k++){
const u=cF+(cT-cF)*k / NS,w=wAt(u);
const z0=Math.max(-w,Math.min(w,zc-plankW / 2));
const z1=Math.max(-w,Math.min(w,zc+plankW / 2-0.012));
dp.push(xAt(u),dY(u),z0,xAt(u),dY(u),z1);n++;
}
for(let k=0;k+1<n;k++){const a=k*2,b=a+2;di.push(a,b,a+1,a+1,b,b+1);}
const dg=new THREE.BufferGeometry();
dg.setAttribute('position',new THREE.Float32BufferAttribute(dp,3));
dg.setIndex(di);dg.computeVertexNormals();
const tone=base.clone().multiplyScalar(0.90+0.18*((pi*7)%5) / 4);
const pm=new THREE.Mesh(dg,new THREE.MeshStandardMaterial({
color:tone,roughness:0.86,side:THREE.DoubleSide}));
pm.name='castle-deck';cg.add(pm);
}
const NB=Math.max(4,Math.round((cT-cF)*L / 1.2));
for(let k=0;k<=NB;k++){
const u=cF+(cT-cF)*k / NB;
const bm=new THREE.Mesh(
new THREE.BoxGeometry(0.20,0.20,2*(halfAtU(u)+0.18)),wood);
bm.name='castle-beam';
bm.position.set(xAt(u),dY(u)-0.11,0);cg.add(bm);
for(const sg of[1,-1]){
const pH=dY(u)-0.20-deckAtU(u);
const post=new THREE.Mesh(new THREE.BoxGeometry(0.18,pH,0.18),wood);
post.name='castle-post';
post.position.set(xAt(u),deckAtU(u)+pH / 2,sg*(wAt(u)-0.16));cg.add(post);
}
}
for(const sg of[1,-1]){
for(const frac of[0.5,1.0]){
const rp=[],ri=[];
for(let k=0;k<=NS;k++){
const u=cF+(cT-cF)*k / NS,z=sg*(wAt(u)-0.08);
rp.push(xAt(u),dY(u)+rH*frac-0.045,z,xAt(u),dY(u)+rH*frac+0.045,z);
}
for(let k=0;k<NS;k++){const a=k*2,b=a+2;ri.push(a,b,a+1,a+1,b,b+1);}
const rg=new THREE.BufferGeometry();
rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));
rg.setIndex(ri);rg.computeVertexNormals();
const rm=new THREE.Mesh(rg,wood);rm.material=wood.clone();
rm.material.side=THREE.DoubleSide;rm.name='castle-rail';cg.add(rm);
}
const NR=Math.max(6,Math.round((cT-cF)*L / 0.7));
for(let k=0;k<=NR;k++){
const u=cF+(cT-cF)*k / NR;
const st=new THREE.Mesh(new THREE.BoxGeometry(0.07,rH,0.07),wood);
st.name='castle-stanchion';
st.position.set(xAt(u),dY(u)+rH / 2,sg*(wAt(u)-0.08));cg.add(st);
}
}
for(const[u,nm]of[[cF+0.004,'castle-breastrail'],[cT-0.004,'castle-taffrail']]){
const rl=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.09,2*(wAt(u)-0.08)),wood);
rl.name=nm;rl.position.set(xAt(u),dY(u)+rH,0);cg.add(rl);
const NC=Math.max(3,Math.round(2*wAt(u) / 0.7));
for(let k=0;k<=NC;k++){
const z=-(wAt(u)-0.08)+k*(2*(wAt(u)-0.08)) / NC;
const st=new THREE.Mesh(new THREE.BoxGeometry(0.07,rH,0.07),wood);
st.name='castle-stanchion';
st.position.set(xAt(u),dY(u)+rH / 2,z);cg.add(st);
}
}
const winU=S.windlass?(S.windlass.atU||0.5):cF;
const cbF=Math.min(cT-0.03,Math.max(cF+0.02,winU+0.025));
const cbT=cT-0.01,zIn=0.75;
for(const sg of[1,-1]){
const cp=[],ci=[];const NW=Math.max(3,Math.round((cbT-cbF)*L / 0.8));
for(let k=0;k<=NW;k++){
const u=cbF+(cbT-cbF)*k / NW;
cp.push(xAt(u),deckAtU(u)-0.02,sg*zIn,xAt(u),dY(u)-0.02,sg*zIn);
}
for(let k=0;k<NW;k++){const a=k*2,b=a+2;ci.push(a,b,a+1,a+1,b,b+1);}
const cw=new THREE.BufferGeometry();
cw.setAttribute('position',new THREE.Float32BufferAttribute(cp,3));
cw.setIndex(ci);cw.computeVertexNormals();
const cm=new THREE.Mesh(cw,wood);cm.material=wood.clone();
cm.material.side=THREE.DoubleSide;cm.name='castle-cabin';cg.add(cm);
for(const[u,nm]of[[cbF,'castle-cabin-fwd'],[cbT,'castle-cabin-aft']]){
const wOut=wAt(u)-0.02,hW=dY(u)-deckAtU(u);
const ew=new THREE.Mesh(new THREE.BoxGeometry(0.05,hW-0.04,wOut-zIn),wood);
ew.name=nm;
ew.position.set(xAt(u),deckAtU(u)+hW / 2-0.02,sg*(zIn+(wOut-zIn) / 2));
cg.add(ew);
}
const door=new THREE.Mesh(new THREE.BoxGeometry(0.65,1.35,0.04),
new THREE.MeshStandardMaterial({color:0x241a10,roughness:0.95}));
door.name='castle-door';
door.position.set(xAt(cbF+0.012),deckAtU(cbF+0.012)+0.7,sg*(zIn-0.005));
cg.add(door);
}
group.add(tag(cg,'castle'));
}
if(S.grapnel){
const gp=S.grapnel;
const u=gp.atU||0.10,yD=deckAtU(u);
const span=gp.spanM||1.72;
const bellD=gp.bellDiaM||0.55,bellH=gp.bellHM||0.13;
const shankL=gp.shankM||1.8;
const armD=gp.armDiaM||0.10,shD=gp.shankDiaM||0.16;
const ironG=mats.capIron||(mats.capIron=new THREE.MeshStandardMaterial(
{color:0x2a2622,roughness:0.62,metalness:0.45}));
const g=new THREE.Group();
for(const[lvl,dirZ]of[[1,false],[-1,true]]){
const yA=lvl*(bellH / 2+armD*0.55);
for(const sg of[1,-1]){
const arm=new THREE.Mesh(
new THREE.CylinderGeometry(armD*0.40,armD*0.50,span / 2,10),ironG);
arm.name='grap-arm';
if(dirZ){arm.rotation.x=Math.PI / 2;arm.position.set(0,yA,sg*span / 4);}
else{arm.rotation.z=Math.PI / 2;arm.position.set(sg*span / 4,yA,0);}
g.add(arm);
const tip=new THREE.Mesh(new THREE.SphereGeometry(armD*0.62,10,8),ironG);
tip.name='grap-tip';
tip.position.set(dirZ?0:sg*span / 2,yA,dirZ?sg*span / 2:0);
g.add(tip);
}
}
const bell=new THREE.Mesh(
new THREE.CylinderGeometry(shD*0.62,bellD / 2,bellH,16),ironG);
bell.name='grap-bell';
g.add(bell);
const yLo=-(bellH / 2+armD+0.12);
const sh=new THREE.Mesh(
new THREE.CylinderGeometry(shD*0.44,shD*0.50,shankL,12),wood);
sh.name='grap-shank';
sh.position.y=yLo+shankL / 2;
g.add(sh);
const hC=span / 2*0.707+armD*0.62;
const tilt=Math.asin(Math.max(0,Math.min(0.6,(hC-shD / 2) / shankL)));
const q=new THREE.Quaternion()
.setFromAxisAngle(new THREE.Vector3(0,1,0),gp.yaw!=null?gp.yaw:0.30);
q.multiply(new THREE.Quaternion()
.setFromAxisAngle(new THREE.Vector3(0,0,1),-(Math.PI / 2+tilt)));
q.multiply(new THREE.Quaternion()
.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI / 4));
g.quaternion.copy(q);
g.position.set((u-0.5)*L,yD,gp.offZ||0);
g.updateMatrixWorld(true);
const bb=new THREE.Box3().setFromObject(g);
g.position.y+=(yD-bb.min.y);
g.updateMatrixWorld(true);
const headW=new THREE.Vector3(0,yLo+shankL,0).applyMatrix4(g.matrixWorld);
const coilC=new THREE.Vector3(headW.x+0.10,0,headW.z-0.45);
coilC.y=deckAtU(coilC.x / L+0.5)+0.055;
const coil=new THREE.Mesh(
new THREE.TorusGeometry(0.26,0.055,8,20),mats.ropeSolid||wood);
coil.name='grap-coil';
coil.rotation.x=Math.PI / 2;
coil.position.copy(coilC);
const mid=headW.clone().lerp(coilC,0.5);
mid.y=deckAtU(mid.x / L+0.5)+0.06;
const cable=ropeMesh([[headW,mid],[mid,coilC.clone().add(new THREE.Vector3(0,0.03,0))]],
0.028,mats.ropeSolid||wood);
const ag=new THREE.Group();
ag.add(g);ag.add(coil);
if(cable){cable.name='grap-cable';ag.add(cable);}
group.add(tag(ag,'grapnel'));
}
if(S.stoneAnchor){
const sa=S.stoneAnchor;
const u=(sa.atU!=null)?sa.atU:-0.02;
const armL=sa.armLenM||1.49,armW=sa.armWM||0.16,
armD=sa.armDM||0.15;
const hornM=sa.hornM||0.81,hornOff=sa.hornOffM||0.285;
const seatM=sa.seatM||1.15;
const batt=sa.battenM||[0.58,0.90,1.37];
const stoneL=sa.stoneLenM||1.09,stoneW=sa.stoneWM||0.29,
stoneT=sa.stoneTM||0.10;
const cabR=(sa.cableDiaM||0.10) / 2;
const offZ=sa.offZ||0;
const stoneM=mats.anchStone||(mats.anchStone=new THREE.MeshStandardMaterial(
{color:0x7d7a70,roughness:0.92,metalness:0.02}));
const g=new THREE.Group();
const bodyL=armL-hornM;
for(const sg of[1,-1]){
const zc=sg*(stoneT+armD) / 2;
const body=new THREE.Mesh(new THREE.BoxGeometry(armW,bodyL,armD),wood);
body.name='st-cheek';
body.position.set(0,-(hornM+bodyL / 2),zc);
g.add(body);
const NSEG=5,tipL=0.12;
const zAt=t=>zc+sg*hornOff*t*t;
const yAt=t=>-hornM*(1-t);
const dAt=t=>armD*(1-t)+0.07*t;
const tCap=1-tipL / hornM;
for(let i=0;i<NSEG;i++){
const t0=tCap*i / NSEG,t1=tCap*(i+1) / NSEG;
const dy=yAt(t1)-yAt(t0),dz=zAt(t1)-zAt(t0);
const seg=new THREE.Mesh(
new THREE.BoxGeometry(armW,Math.hypot(dy,dz)+0.02,
dAt((t0+t1) / 2)),wood);
seg.name='st-cheek';
seg.rotation.x=Math.atan2(dz,dy);
seg.position.set(0,(yAt(t0)+yAt(t1)) / 2,(zAt(t0)+zAt(t1)) / 2);
g.add(seg);
}
const dyT=yAt(1)-yAt(tCap),dzT=zAt(1)-zAt(tCap);
const tip=new THREE.Mesh(
new THREE.ConeGeometry(dAt(tCap)*0.5,tipL,10),wood);
tip.name='st-tip';
tip.rotation.x=Math.atan2(dzT,dyT);
tip.position.set(0,(yAt(tCap)+yAt(1)) / 2,(zAt(tCap)+zAt(1)) / 2);
g.add(tip);
}
const stone=new THREE.Mesh(
new THREE.BoxGeometry(stoneL,stoneW,stoneT),stoneM);
stone.name='st-stone';
stone.position.set(0,-seatM,0);
g.add(stone);
for(const by of batt){
const b=new THREE.Mesh(
new THREE.BoxGeometry(0.06,0.055,stoneT+2*armD+0.04),wood);
b.name='st-batten';
b.position.set(0,-by,0);
g.add(b);
}
const uH=Math.max(0,u),uT=Math.max(0,u-(armL+0.6) / L);
const slope=(uH-uT)>1e-6
?(deckAtU(uH)-deckAtU(uT)) / ((uH-uT)*L):0;
g.rotation.z=-Math.PI / 2+Math.atan(slope);
g.rotation.x=0.87;
const yD=deckAtU(uH);
g.position.set((u-0.5)*L,yD,offZ);
g.updateMatrixWorld(true);
const bb=new THREE.Box3().setFromObject(g);
g.position.y+=(yD-bb.min.y);
g.updateMatrixWorld(true);
const yBend=-(batt.length>1?batt[1]:0.90);
const wrap=new THREE.Mesh(
new THREE.TorusGeometry(0.055+cabR,cabR,8,20),mats.ropeSolid||wood);
wrap.name='st-cable';
wrap.position.set(0,yBend,0);
g.add(wrap);
g.updateMatrixWorld(true);
const bend=new THREE.Vector3(0,yBend+0.09,0).applyMatrix4(g.matrixWorld);
const wl=S.windlass;
const uW=wl?(wl.atU||0.10):0.10;
const barrelPt=new THREE.Vector3(
(uW-0.5)*L-(wl?(wl.barrelDiaM||0.5):0.5) / 2,
deckAtU(uW)+0.30+(wl?(wl.barrelDiaM||0.5):0.5) / 2,offZ*0.4);
const cable=ropeMesh([[bend,barrelPt]],cabR,mats.ropeSolid||wood);
const ag=new THREE.Group();
ag.add(g);
if(cable){cable.name='st-cable';ag.add(cable);}
group.add(tag(ag,'stoneAnchor'));
}
if(S.ironAnchors){
const ia=S.ironAnchors;
const ironG=mats.capIron||(mats.capIron=new THREE.MeshStandardMaterial(
{color:0x2a2622,roughness:0.62,metalness:0.45}));
const ag=new THREE.Group();
const wl=S.windlass;
const uW=wl?(wl.atU||0.10):0.10;
const wLen=wl?(wl.barrelLenM||B*0.55):B*0.55;
const wDia=wl?(wl.barrelDiaM||0.5):0.5;
const IA_P={
crownR:0.0391,
ringR:0.0216,ringT:0.0095,
claw:[[0.000,0.035],[0.140,0.060],
[0.260,0.135],[0.315,0.180]],
tip:[0.339,0.201],
shTop:0.01932,shBot:0.0253,
clawS:[0.01838,0.01838,0.01562,0.01103]
};
const iaFrus=(r0,r1,h)=>Math.PI*h / 3*(r0*r0+r0*r1+r1*r1);
const iaVolF=(t)=>{
let v=4 / 3*Math.PI*Math.pow(IA_P.crownR,3)
+2*Math.PI*Math.PI*IA_P.ringR*IA_P.ringT*IA_P.ringT;
const ringC=1-IA_P.crownR-IA_P.ringR-IA_P.ringT;
v+=iaFrus(IA_P.shBot*t,IA_P.shTop*t,ringC-IA_P.ringR);
let c=0;
for(let s=0;s+1<IA_P.claw.length;s++)
c+=iaFrus(IA_P.clawS[s]*t,IA_P.clawS[s+1]*t,
Math.hypot(IA_P.claw[s+1][0]-IA_P.claw[s][0],
IA_P.claw[s+1][1]-IA_P.claw[s][1]));
const last=IA_P.claw[IA_P.claw.length-1];
c+=Math.PI*Math.pow(IA_P.clawS[3]*t,2)
*Math.hypot(IA_P.tip[0]-last[0],IA_P.tip[1]-last[1]) / 3;
return v+4*c;
};
const makeAnchor=(fullL,kg)=>{
const need=kg / (7850*fullL*fullL*fullL);
let lo=0.2,hi=6;
for(let i=0;i<48;i++){
const mid=(lo+hi) / 2;
if(iaVolF(mid)<need)lo=mid;else hi=mid;
}
const t=(lo+hi) / 2;
const g2=new THREE.Group();
g2.name='ia-grp';
const crown=new THREE.Mesh(
new THREE.SphereGeometry(fullL*IA_P.crownR,10,8),ironG);
crown.name='ia-crown';g2.add(crown);
const ringC=fullL*(1-IA_P.crownR-IA_P.ringR-IA_P.ringT);
const shankL=ringC-fullL*IA_P.ringR;
const sh=new THREE.Mesh(
new THREE.CylinderGeometry(fullL*IA_P.shTop*t,fullL*IA_P.shBot*t,
shankL,10),ironG);
sh.name='ia-shank';sh.position.y=shankL / 2;g2.add(sh);
const ring=new THREE.Mesh(
new THREE.TorusGeometry(fullL*IA_P.ringR,fullL*IA_P.ringT,8,18),ironG);
ring.name='ia-ring';ring.position.y=ringC;g2.add(ring);
for(let k=0;k<4;k++){
const cg2=new THREE.Group();
cg2.rotation.y=k*Math.PI / 2;
const P=IA_P.claw.map((p,pi)=>
[p[0]*fullL,p[1]*fullL,IA_P.clawS[pi]*t*fullL]);
for(let s=0;s+1<P.length;s++){
const[x0,y0,r0]=P[s],[x1,y1,r1]=P[s+1];
const dl=Math.hypot(x1-x0,y1-y0);
const seg=new THREE.Mesh(
new THREE.CylinderGeometry(r1,r0,dl,8),ironG);
seg.name='ia-claw';
seg.rotation.z=-Math.atan2(x1-x0,y1-y0);
seg.position.set((x0+x1) / 2,(y0+y1) / 2,0);
cg2.add(seg);
}
const[xb,yb,rb]=P[P.length-1];
const xt=IA_P.tip[0]*fullL,yt=IA_P.tip[1]*fullL;
const ch=Math.hypot(xt-xb,yt-yb);
const tip=new THREE.Mesh(new THREE.ConeGeometry(rb,ch,8),ironG);
tip.name='ia-tip';
tip.rotation.z=-Math.atan2(xt-xb,yt-yb);
tip.position.set((xb+xt) / 2,(yb+yt) / 2,0);
cg2.add(tip);
g2.add(cg2);
}
return g2;
};
const stow=(g2,fullL,u,offZ,surf)=>{
const sAt=surf||deckAtU;
const uA=Math.min(1,u+fullL / L);
const s=(uA-u)>1e-6
?(sAt(uA)-sAt(u)) / ((uA-u)*L):0;
const q=new THREE.Quaternion()
.setFromAxisAngle(new THREE.Vector3(0,1,0),ia.yaw||0);
q.multiply(new THREE.Quaternion().setFromAxisAngle(
new THREE.Vector3(0,0,1),-Math.PI / 2+Math.atan(s)));
q.multiply(new THREE.Quaternion().setFromAxisAngle(
new THREE.Vector3(0,1,0),Math.PI / 4));
g2.quaternion.copy(q);
const yD=sAt(u);
g2.position.set((u-0.5)*L,yD,offZ);
g2.updateMatrixWorld(true);
const bb=new THREE.Box3().setFromObject(g2);
g2.position.y+=(yD-bb.min.y);
g2.updateMatrixWorld(true);
return new THREE.Vector3(
0,fullL*(1-IA_P.crownR-IA_P.ringR-IA_P.ringT),0)
.applyMatrix4(g2.matrixWorld);
};
const cableTo=(from,to,r)=>{
const mid=from.clone().lerp(to,0.5);
mid.y=deckAtU(Math.max(0,Math.min(1,mid.x / L+0.5)))+0.07;
const c=ropeMesh([[from,mid],[mid,to]],r,mats.ropeSolid||wood);
if(c){c.name='ia-cable';ag.add(c);}
};
if(ia.sheetLenM!==0){
const fL=ia.sheetLenM||1.86;
const g2=makeAnchor(fL,ia.sheetKg||295);
const ringP=stow(g2,fL,ia.sheetAtU!=null?ia.sheetAtU:0.030,0);
ag.add(g2);
const barrelPt=new THREE.Vector3(
(uW-0.5)*L-wLen*0.18,deckAtU(uW)+0.30+wDia / 2,0);
cableTo(ringP,barrelPt,0.035);
}
if(ia.bowerLenM!==0){
const fL=ia.bowerLenM||1.57;
for(const sg of[1,-1]){
const g2=makeAnchor(fL,ia.bowerKg||177);
const ringP=stow(g2,fL,ia.pairAtU!=null?ia.pairAtU:0.060,
sg*(ia.pairOffZ||2.4));
ag.add(g2);
const postPt=new THREE.Vector3(
(uW-0.5)*L,deckAtU(uW)+0.55,sg*(wLen / 2+0.13));
cableTo(ringP,postPt,0.030);
}
}
if(ia.sternAtU!=null&&ia.sternLenM!==0&&S.poop&&S.poop.length===3){
const fL=ia.sternLenM||1.57;
const dhP=B*0.115;
const poopTop=u=>deckAtU(u)+dhP*(S.poop[2]+0.02);
const ropeM=mats.ropeSolid||wood;
for(const sg of[1,-1]){
const g2=makeAnchor(fL,ia.sternKg||177);
const zA=sg*(ia.sternOffZ||2.4);
const ringP=stow(g2,fL,ia.sternAtU,zA,poopTop);
ag.add(g2);
const cu=ia.sternAtU+(fL+0.55) / L;
const coilC=new THREE.Vector3(
(cu-0.5)*L,poopTop(cu)+0.055,sg*((ia.sternOffZ||2.4)-0.55));
const segs=[];
for(let k=0;k<10;k++){
const a1=(k / 10)*2*Math.PI,a2=((k+1) / 10)*2*Math.PI;
for(const[rr,dy]of[[0.33,0],[0.24,0.055]])
segs.push([new THREE.Vector3(coilC.x+Math.cos(a1)*rr,coilC.y+dy,
coilC.z+Math.sin(a1)*rr),
new THREE.Vector3(coilC.x+Math.cos(a2)*rr,coilC.y+dy,
coilC.z+Math.sin(a2)*rr)]);
}
const coil=ropeMesh(segs,0.030,ropeM);
if(coil){coil.name='ia-coil';ag.add(coil);}
const cEnd=new THREE.Vector3(coilC.x,coilC.y+0.09,coilC.z+sg*0.33);
const cMid=ringP.clone().lerp(cEnd,0.5);
cMid.y=Math.max(cEnd.y+0.05,ringP.y-0.18);
const cb=ropeMesh([[ringP,cMid],[cMid,cEnd]],0.030,ropeM);
if(cb){cb.name='ia-cable';ag.add(cb);}
}
}
group.add(tag(ag,'ironAnchors'));
}
if(S.woodAnchor){
const wa=S.woodAnchor;
const u=(wa.atU!=null)?wa.atU:0.05;
const stoneL=wa.stoneLenM||2.0;
const stoneH=wa.stoneWM||(wa.stoneSecM||0.30)*0.83;
const stoneT=wa.stoneTM||wa.stoneSecM||0.30;
const ST_RATIO=0.51;
const shankL=wa.shankM||stoneL / ST_RATIO,shD=0.20;
const ARM_LEN=1.90,ARM_SEC=0.196;
const armD=wa.armSecM||ARM_SEC;
const nArms=wa.arms||2;
const cabR=(wa.cableDiaM||0.10) / 2;
const offZ=wa.offZ||0;
const stoneM=mats.anchStone||(mats.anchStone=new THREE.MeshStandardMaterial(
{color:0x7d7a70,roughness:0.92,metalness:0.02}));
const ropeM=mats.ropeSolid||wood;
const ai=new THREE.Group();
const shank=new THREE.Mesh(
new THREE.CylinderGeometry(shD*0.42,shD*0.55,shankL,10),wood);
shank.name='wa-shank';
shank.position.y=-shankL / 2;
ai.add(shank);
for(const yS of[-0.05,-0.10,-0.15]){
const sz=new THREE.Mesh(
new THREE.TorusGeometry(shD*0.53,0.022,8,20),ropeM);
sz.name='wa-seize';
sz.rotation.x=Math.PI / 2;
sz.position.set(0,yS,0);
ai.add(sz);
}
const ST_FRAC=0.55;
const yStone=-shankL*(1-ST_FRAC);
const zStone=shD*0.55+stoneT / 2;
const stone=new THREE.Mesh(
new THREE.BoxGeometry(stoneL,stoneH,stoneT),stoneM);
stone.name='wa-stone';
stone.position.set(0,yStone,zStone);
ai.add(stone);
const TH=0.38;
const XA_FRAC=0.35;
const yX=-shankL*(1-XA_FRAC);
const BL=(yStone-stoneH / 2-yX) / Math.cos(TH)+armD*0.4;
const HL=wa.armM||Math.max(ARM_LEN-BL-1.1*armD,armD*2);
const SEP=shankL*0.058;
const pairs=(nArms>=4)
?[[0,SEP,[1,-1]],[Math.PI / 2,-SEP,[1,-1]]]
:[[0,SEP,[1]],[0,-SEP,[-1]]];
for(const[ph,st,sgs]of pairs)for(const sg of sgs){
const yXp=yX+st;
const dir=new THREE.Vector3(
sg*Math.sin(TH)*Math.cos(ph),Math.cos(TH),
sg*Math.sin(TH)*Math.sin(ph));
const timber=new THREE.Mesh(
new THREE.CylinderGeometry(armD*0.45,armD*0.55,BL+HL,10),wood);
timber.name='wa-arm';
timber.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
timber.position.set(0,yXp,0);
timber.position.addScaledVector(dir,(BL-HL) / 2);
ai.add(timber);
const tip=new THREE.Mesh(
new THREE.ConeGeometry(armD*0.42,armD*1.2,10),wood);
tip.name='wa-tip';
tip.quaternion.setFromUnitVectors(
new THREE.Vector3(0,1,0),dir.clone().negate());
tip.position.set(0,yXp,0);
tip.position.addScaledVector(dir,-(HL+armD*0.5));
ai.add(tip);
}
for(const yW of[yX+SEP,yX-SEP]){
const whip=new THREE.Mesh(
new THREE.TorusGeometry(shD*0.8,0.025,8,20),ropeM);
whip.name='wa-whip';
whip.rotation.x=Math.PI / 2;
whip.position.set(0,yW,0);
ai.add(whip);
}
for(const[ph,st]of pairs){
const nrm=new THREE.Vector3(-Math.sin(ph),0,Math.cos(ph));
for(const dy of[0.07,-0.07]){
const peg=new THREE.Mesh(
new THREE.CylinderGeometry(0.018,0.018,shD+0.16,8),wood);
peg.name='wa-peg';
peg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),nrm);
peg.position.set(0,yX+st+dy,0);
ai.add(peg);
}
}
const spread=new THREE.Mesh(
new THREE.BoxGeometry(Math.min(1.35,stoneL*0.68),0.05,0.16),wood);
spread.name='wa-spread';
spread.rotation.z=0.14;spread.rotation.y=0.25;
spread.position.set(0.05,yX-0.28,0.05);
ai.add(spread);
const zHalfAll=(zStone+stoneT / 2+shD*0.55) / 2;
const addTurn=(x,tilt,wrapShank)=>{
const holder=new THREE.Group();
const t=new THREE.Mesh(new THREE.TorusGeometry(1,0.022,8,24),ropeM);
t.name='wa-band';
t.rotation.y=Math.PI / 2;
if(wrapShank){
t.scale.set(zHalfAll+0.03,stoneH*0.63,1);
t.position.z=zHalfAll-shD*0.55;
}else{
t.scale.set(stoneT*0.62,stoneH*0.63,1);
t.position.z=zStone;
}
holder.add(t);
holder.rotation.z=tilt;
holder.position.set(x,yStone,0);
ai.add(holder);
};
for(const sgx of[1,-1]){
addTurn(sgx*stoneL*0.280,0,false);
addTurn(sgx*stoneL*0.335,0,false);
addTurn(sgx*stoneL*0.150,sgx*0.42,true);
addTurn(sgx*stoneL*0.050,-sgx*0.42,true);
}
ai.rotation.y=Math.PI / 4;
const g=new THREE.Group();
g.add(ai);
const cosYaw=Math.cos(wa.yaw||0);
const uH=Math.max(0,u),uT=Math.max(0,u-(shankL+0.6)*cosYaw / L);
const slope=(uH-uT)>1e-6
?(deckAtU(uH)-deckAtU(uT)) / ((uH-uT)*L):0;
g.rotation.z=-Math.PI / 2+Math.atan(slope*cosYaw);
if(wa.yaw)g.rotation.y=wa.yaw;
const yD=deckAtU(uH);
g.position.set((u-0.5)*L,yD,offZ);
g.updateMatrixWorld(true);
const bb=new THREE.Box3().setFromObject(g);
g.position.y+=(yD-bb.min.y);
g.updateMatrixWorld(true);
const head=new THREE.Vector3(0,0,0).applyMatrix4(g.matrixWorld)
.add(new THREE.Vector3(0.05,0.06,0));
const wl=S.windlass;
const uW=wl?(wl.atU||0.10):0.10;
const barrelPt=new THREE.Vector3(
(uW-0.5)*L-(wl?(wl.barrelDiaM||0.5):0.5) / 2+0.18,
deckAtU(uW)+0.30+(wl?(wl.barrelDiaM||0.5):0.5) / 2,offZ*0.4);
const cable=ropeMesh([[head,barrelPt]],cabR,mats.ropeSolid||wood);
const ag=new THREE.Group();
ag.add(g);
if(cable){cable.name='wa-cable';ag.add(cable);}
group.add(tag(ag,'woodAnchor'));
}
if(S.yotsumeAnchor){
const ya=S.yotsumeAnchor;
const lenM=ya.lenM||2.0;
const u=(ya.atU!=null)?ya.atU:0.045;
const offZ=ya.offZ||0;
const ironG=mats.capIron||(mats.capIron=new THREE.MeshStandardMaterial(
{color:0x2a2622,roughness:0.62,metalness:0.45}));
const ag=new THREE.Group();
const YA_P={
arW0:0.0346,arT0:0.0198,
arW1:0.0220,arT1:0.0058,
rSemiV:0.0818,rSemiH:0.0353,rBar:0.0056,
acR:0.0590,acBar:0.0079,
shRw:0.0491,shRt:0.0764,
shMw:0.0214,shMt:0.0303
};
const armF=ya.armFrac||0.30;
const yaW=(f)=>YA_P.arW0+(YA_P.arW1-YA_P.arW0)*f;
const yaT=(f)=>YA_P.arT0+(YA_P.arT1-YA_P.arT0)*f;
const F1=0.62 / 1.04,F2=0.88 / 1.04;
const w0=yaW(0),w1=yaW(F1),w2=yaW(F2);
const zs1=(yaT(0) / w0+yaT(F1) / w1) / 2;
const zs2=(yaT(F1) / w1+yaT(F2) / w2) / 2;
const zsT=yaT(F2) / w2;
const shankL=lenM*(1-2*YA_P.rSemiV);
const yaKg=ya.kg||Math.round(335*Math.pow(lenM / 2.8,3));
const sqFrus=(wa,wb,h)=>h / 3*(wa*wa+wa*wb+wb*wb);
let vOther=4*(zs1*sqFrus(w0,w1,0.62*armF)
+zs2*sqFrus(w1,w2,0.26*armF)
+zsT*w2*w2*0.16*armF / 3)
+2*Math.PI*Math.PI*(YA_P.rSemiH-YA_P.rBar)*YA_P.rBar*YA_P.rBar
*(YA_P.rSemiV / YA_P.rSemiH)
+2*Math.PI*Math.PI*YA_P.acR*YA_P.acBar*YA_P.acBar;
vOther*=lenM*lenM*lenM;
const shWr=YA_P.shRw*lenM,shTr=YA_P.shRt*lenM;
const shWm=YA_P.shMw*lenM,shTm=YA_P.shMt*lenM;
const shRr=shTr / shWr,shRm=shTm / shWm;
const shWmid=(shWr+shWm) / 2,shRmid=(shRr+shRm) / 2;
const zsA=(shRr+shRmid) / 2,zsB=(shRmid+shRm) / 2;
const vPrism=shRm*shWm*shWm*shankL;
const vTaper=zsA*sqFrus(shWr,shWmid,shankL / 2)
+zsB*sqFrus(shWmid,shWm,shankL / 2);
const shH=shankL*Math.max(0.05,Math.min(1,
(yaKg / 7850-vOther-vPrism) / (vTaper-vPrism)));
const ai=new THREE.Group();
ai.name='ya-grp';
const shBar=(wa,wb,h,zs)=>{
const geo=new THREE.CylinderGeometry(wb / Math.SQRT2,wa / Math.SQRT2,h,4);
geo.rotateY(Math.PI / 4);
const m=new THREE.Mesh(geo,ironG);
m.scale.x=zs;
m.name='ya-shank';
return m;
};
const shA=shBar(shWr,shWmid,shH / 2,zsA);
shA.position.y=shH / 4;
const shB=shBar(shWmid,shWm,shH / 2,zsB);
shB.position.y=shH*0.75;
const shC=shBar(shWm,shWm,shankL-shH,shRm);
shC.position.y=shH+(shankL-shH) / 2;
ai.add(shA);ai.add(shB);ai.add(shC);
const arR=lenM*(YA_P.rSemiH-YA_P.rBar),arBar=lenM*YA_P.rBar;
const ring=new THREE.Mesh(
new THREE.TorusGeometry(arR,arBar,8,20),ironG);
ring.name='ya-ring';
ring.scale.y=YA_P.rSemiV / YA_P.rSemiH;
ring.position.y=lenM-lenM*YA_P.rSemiV-lenM*0.01;
ai.add(ring);
const acR=lenM*YA_P.acR,acBar=lenM*YA_P.acBar;
const acr=new THREE.Mesh(
new THREE.TorusGeometry(acR,acBar,8,20),ironG);
acr.name='ya-acring';
acr.rotation.y=Math.PI / 2;
acr.position.y=lenM-acR-2*acBar;
ai.add(acr);
const armL=lenM*armF;
const rectSeg=(wa,wb,h,zs)=>{
const geo=new THREE.CylinderGeometry(
wb / Math.SQRT2,wa / Math.SQRT2,h,4);
geo.rotateY(Math.PI / 4);
const m=new THREE.Mesh(geo,ironG);
m.scale.x=zs;
return m;
};
for(let k=0;k<4;k++){
const cg2=new THREE.Group();
cg2.rotation.y=k*Math.PI / 2+Math.PI / 4;
const a1=1.62,l1=armL*0.62;
const s1=rectSeg(w0*lenM,w1*lenM,l1,zs1);
s1.name='ya-arm';s1.rotation.z=-a1;
s1.position.set(Math.sin(a1)*l1 / 2,Math.cos(a1)*l1 / 2,0);
cg2.add(s1);
const P1x=Math.sin(a1)*l1,P1y=Math.cos(a1)*l1;
const a2=0.90,l2=armL*0.26;
const s2=rectSeg(w1*lenM,w2*lenM,l2,zs2);
s2.name='ya-arm';s2.rotation.z=-a2;
s2.position.set(P1x+Math.sin(a2)*l2 / 2,P1y+Math.cos(a2)*l2 / 2,0);
cg2.add(s2);
const ch=armL*0.16;
const tipGeo=new THREE.ConeGeometry(w2*lenM / Math.SQRT2,ch,4);
tipGeo.rotateY(Math.PI / 4);
const tip=new THREE.Mesh(tipGeo,ironG);
tip.scale.x=zsT;
tip.name='ya-tip';tip.rotation.z=-a2;
tip.position.set(P1x+Math.sin(a2)*(l2+ch / 2-0.01),
P1y+Math.cos(a2)*(l2+ch / 2-0.01),0);
cg2.add(tip);
ai.add(cg2);
}
const g=new THREE.Group();
g.add(ai);
const cosYaw=Math.cos(ya.yaw||0);
const uH2=Math.min(1,u+lenM*cosYaw / L);
const slope=(uH2-u)>1e-6
?(deckAtU(uH2)-deckAtU(u)) / ((uH2-u)*L):0;
const q=new THREE.Quaternion()
.setFromAxisAngle(new THREE.Vector3(0,1,0),ya.yaw||0);
q.multiply(new THREE.Quaternion().setFromAxisAngle(
new THREE.Vector3(0,0,1),-Math.PI / 2+Math.atan(slope*cosYaw)));
q.multiply(new THREE.Quaternion().setFromAxisAngle(
new THREE.Vector3(0,1,0),Math.PI / 4));
g.quaternion.copy(q);
const yD=deckAtU(u);
g.position.set((u-0.5)*L,yD,offZ);
g.updateMatrixWorld(true);
const bb=new THREE.Box3().setFromObject(g);
g.position.y+=(yD-bb.min.y);
g.updateMatrixWorld(true);
const NOBEAR={stay:1,shroud:1,halyard:1,brace:1,lift:1,
sheet:1,tack:1,ratline:1,oar:1};
group.updateMatrixWorld(true);
const bb2=new THREE.Box3().setFromObject(g);
const bbc=bb2.getCenter(new THREE.Vector3());
const rc=new THREE.Raycaster();
rc.set(new THREE.Vector3(bbc.x,bb2.max.y+2,bbc.z),new THREE.Vector3(0,-1,0));
const seat=rc.intersectObject(group,true).filter(h=>{
for(let e=h.object;e;e=e.parent)if(e===g)return false;
for(let e=h.object;e;e=e.parent)
if(e.userData&&e.userData.part)return!NOBEAR[e.userData.part.key];
return true;
});
if(seat.length){
g.position.y+=(seat[0].point.y-bb2.min.y);
g.updateMatrixWorld(true);
}
const ringP=new THREE.Vector3(0,lenM-acR-2*acBar,0)
.applyMatrix4(ai.matrixWorld);
const cabR=(ya.cableDiaM||0.06) / 2;
const ropeM=mats.ropeSolid||wood;
const cu=Math.max(0,Math.min(1,(ringP.x / L)+0.5));
const coilZ=ringP.z-Math.sign(ringP.z||1)*0.75;
const coilC=new THREE.Vector3(
(cu-0.5)*L,deckAtU(cu)+0.05,coilZ);
rc.set(new THREE.Vector3(coilC.x,coilC.y+3,coilC.z),new THREE.Vector3(0,-1,0));
const cSeat=rc.intersectObject(group,true).filter(h=>{
for(let e=h.object;e;e=e.parent)if(e===g)return false;
for(let e=h.object;e;e=e.parent)
if(e.userData&&e.userData.part)return!NOBEAR[e.userData.part.key];
return true;
});
if(cSeat.length)coilC.y=cSeat[0].point.y+0.05;
const segs=[];
for(let k=0;k<10;k++){
const b1=(k / 10)*2*Math.PI,b2=((k+1) / 10)*2*Math.PI;
for(const[rr,dy]of[[0.30,0],[0.22,0.05]])
segs.push([new THREE.Vector3(coilC.x+Math.cos(b1)*rr,coilC.y+dy,
coilC.z+Math.sin(b1)*rr),
new THREE.Vector3(coilC.x+Math.cos(b2)*rr,coilC.y+dy,
coilC.z+Math.sin(b2)*rr)]);
}
const coil=ropeMesh(segs,cabR,ropeM);
if(coil){coil.name='ya-coil';ag.add(coil);}
const cEnd=new THREE.Vector3(coilC.x,coilC.y+0.08,coilC.z);
const cMid=ringP.clone().lerp(cEnd,0.5);
cMid.y=Math.max(cEnd.y+0.04,ringP.y-0.15);
const cb=ropeMesh([[ringP,cMid],[cMid,cEnd]],cabR,ropeM);
if(cb){cb.name='ya-cable';ag.add(cb);}
ag.add(g);
group.add(tag(ag,'yotsumeAnchor'));
}
if(S.deckhouses&&S.deckhouses.length){
const white=mats.houseWhite||(mats.houseWhite=new THREE.MeshStandardMaterial(
{color:0xd8d3c5,roughness:0.68}));
const glass=mats.houseGlass||(mats.houseGlass=new THREE.MeshStandardMaterial(
{color:0x22262c,roughness:0.35,metalness:0.15}));
for(const hs of S.deckhouses){
const um=(hs.a+hs.b) / 2;
const hx=(um-0.5)*L;
const hl=(hs.b-hs.a)*L;
const hw=halfAtU(um)*2*(hs.wF||0.66);
const yb=Math.min(deckAtU(hs.a),deckAtU(um),deckAtU(hs.b))-0.5;
const hh=hs.hM+0.5;
const hg=new THREE.Group();
const walls=new THREE.Mesh(new THREE.BoxGeometry(hl,hh,hw),white);
walls.position.set(hx,yb+hh / 2,0);
hg.add(walls);
const roof=new THREE.Mesh(
new THREE.BoxGeometry(hl+B*0.024,B*0.012,hw+B*0.024),pale);
roof.position.set(hx,yb+hh+B*0.006,0);
hg.add(roof);
const nw=Math.max(2,Math.round(hl / 2.6));
for(let i=0;i<nw;i++){
const wx=hx-hl / 2+(i+0.5)*(hl / nw);
for(const sgn of[-1,1]){
const win=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.62,0.06),glass);
win.position.set(wx,yb+hh*0.68,sgn*(hw / 2+0.01));
hg.add(win);
}
}
group.add(tag(hg,'deckhouse'));
}
}
if(S.helmAt!==undefined){
const u=S.helmAt,y=deckAtU(u),x=(u-0.5)*L;
const R=Math.max(0.55,B*0.048);
const hg=new THREE.Group();
const box=new THREE.Mesh(new THREE.BoxGeometry(R*1.6,R*0.9,R*0.9),pale);
box.position.set(x+R*0.9,y+R*0.45,0);
hg.add(box);
const wg=new THREE.Group();
wg.position.set(x,y+R*1.35,0);
wg.rotation.y=Math.PI / 2;
const rim=new THREE.Mesh(new THREE.TorusGeometry(R*0.62,R*0.055,10,26),wood);
wg.add(rim);
for(let i=0;i<5;i++){
const a=i*Math.PI / 5;
const sp=new THREE.Mesh(
new THREE.CylinderGeometry(R*0.035,R*0.035,R*1.5,8),wood);
sp.rotation.z=a;
wg.add(sp);
}
hg.add(wg);
group.add(tag(hg,'helm'));
}
if(S.aftPlatform&&S.aftPlatform.u!=null){
const P=S.aftPlatform,u=P.u;
const x=(u-0.5)*L,y=deckAtU(u);
const w=P.wM||1.5,hF=P.floorM||3.0,hw=w / 2;
const bw=P.boxWM||0.8,bh=P.boxHM||1.0;
const leg=Math.max(0.06,B*0.010),brace=leg*0.6;
const pg=new THREE.Group();
const bar=(A,Bp,t,m)=>{
const d=new THREE.Vector3().subVectors(Bp,A),len=d.length();
const mesh=new THREE.Mesh(new THREE.BoxGeometry(len,t,t),m);
mesh.position.copy(A).addScaledVector(d,0.5);
mesh.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),d.normalize());
return mesh;
};
const V=(px,py,pz)=>new THREE.Vector3(px,py,pz);
const c=hw-leg / 2;
for(const sx of[-1,1])for(const sz of[-1,1]){
const lg=new THREE.Mesh(new THREE.BoxGeometry(leg,hF,leg),pale);
lg.position.set(x+sx*c,y+hF / 2,sz*c);
pg.add(lg);
}
const corners=[[-c,-c],[c,-c],[c,c],[-c,c]];
for(let k=0;k<4;k++){
const[ax,az]=corners[k],[bx,bz]=corners[(k+1)%4];
pg.add(bar(V(x+ax,y+hF*0.5,az),V(x+bx,y+hF,bz),brace,pale));
pg.add(bar(V(x+ax,y+hF,az),V(x+bx,y+hF*0.5,bz),brace,pale));
pg.add(bar(V(x+ax,y+hF*0.5,az),V(x+bx,y+hF*0.5,bz),brace,pale));
}
const floor=new THREE.Mesh(new THREE.BoxGeometry(w,0.06,w),pale);
floor.position.set(x,y+hF+0.03,0);
pg.add(floor);
const box=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bw),wood);
box.position.set(x,y+hF+0.06+bh / 2,0);
pg.add(box);
group.add(tag(pg,'compassPlatform'));
}
if(timberShip&&laidDeck&&S.lwl>25&&S.skidBoat!==false){
const bl0=Math.max(STEEL_LONG_BOATS[0][0]*0.3048,Math.min(STEEL_LONG_BOATS[4][0]*0.3048,L*0.17));
let bl=bl0;
let u=0.46,boomed=false;
{
const xOf=q=>(q-0.5)*L+H.rake(q),c=0.9;
const feet=(S.masts||[]).map(m=>xOf(m.at)).sort((a,b)=>a-b);
const x0=(u-0.5)*L;
let wLo=0.20,wHi=0.80;
for(const isl of((S.islands&&S.islands.list)||[])){
if((isl.u[0]+isl.u[1]) / 2<0.5)wLo=Math.max(wLo,isl.u[1]);
else wHi=Math.min(wHi,isl.u[0]);
}
const islC=wLo>0.20||wHi<0.80?0.3:0;
boomed=wLo>0.20&&wHi<0.80;
const lo=islC?xOf(wLo)+islC:(0.20-0.5)*L,hi=islC?xOf(wHi)-islC:(0.80-0.5)*L;
if(feet.some(xm=>Math.abs(xm-x0)<bl / 2+0.35)||x0-bl / 2<lo||x0+bl / 2>hi){
const edges=[lo, ...feet.filter(xm=>xm>lo&&xm<hi),hi];
const gaps=[];
for(let k=0;k+1<edges.length;k++){
const a=edges[k]+(k===0?0:c),b=edges[k+1]-(k+1===edges.length-1?0:c);
if(b>a)gaps.push([a,b]);
}
const fit=gaps.filter(([a,b])=>b-a>=bl)
.map(([a,b])=>Math.min(b-bl / 2,Math.max(a+bl / 2,x0)))
.sort((p1,p2)=>Math.abs(p1-x0)-Math.abs(p2-x0));
if(fit.length)u=0.5+fit[0] / L;
else{
const w=gaps.sort((g1,g2)=>(g2[1]-g2[0])-(g1[1]-g1[0]))[0];
if(w&&w[1]-w[0]>=bl / 2){bl=w[1]-w[0];u=0.5+(w[0]+w[1]) / 2 / L;}
}
}
}
const K=longBoat(bl),boatSpec=K.spec;
const shellM=pale.clone();shellM.side=THREE.DoubleSide;
const bm=new THREE.Mesh(buildHullGeometry(boatSpec,40,14),shellM);
buildBoatInside(K,bm,pale,wood);
const keelLow=boatSpec.draught+K.keelDeep,xB=(u-0.5)*L,xD=q=>(q-0.5)*L+H.rake(q);
const uDeck=x=>{let a=0,b=1;for(let i=0;i<30;i++){const m=(a+b) / 2;if(xD(m)<x)a=m;else b=m;}return(a+b) / 2;};
const skids=[-0.24,0.24].map(d=>{
const uq=boomed?u+d*bl / L:uDeck(xB+d*bl),half=boomed?railHalfAtU(uq):Math.min(K.beam*0.55,Math.abs(deckEdge(S,H,uq)[2])-0.1);
return{x:xB+d*bl,half,foot:boomed?railAtU(uq)+capH:deckAtU(uq)+deckCamberAt(S,H,uq,half),crown:boomed?railAtU(uq)+capH:deckAtU(uq)+deckCamberAt(S,H,uq,0)};
});
bm.position.set(xB,0,0);
bm.userData.skidBoat={u:+u.toFixed(4),lengthM:+bl.toFixed(3),moved:u!==0.46||bl!==bl0,overWaist:boomed,table:'Steel long-boats'};
group.add(tag(bm,'boat',null,PARTS.boat.what+` She is ${bl.toFixed(1)} m long and ${K.beam.toFixed(1)} m broad, with the breadth, depth, keel, ribs and thwarts Steel's table of 1805 gives a long-boat of that length.`
+(S.year&&(S.year<1700||S.year>1860)?' The table is English and of another time; here it gives the class shape.':'')));
bm.userData.boatSeat={skids,boomed,keelLow,xB,bl,uDeck};seatBoat(S,H,group,mats,[]);
}
if(S.davitBoats&&S.davitBoats.length){
const iron=new THREE.MeshStandardMaterial(
{color:0x2a2723,roughness:0.55,metalness:0.45});
for(const db of S.davitBoats){
const bl=db.lM;
const bb=bl / 3.4;
const qSpec={
loa:bl,lwl:bl*0.94,beam:bb,draught:bl*0.075,freeboard:bl*0.105,
cm:0.62,wlPower:2.6,stemFineness:0.06,sternFineness:0.42,transom:0.20,
forefoot:0.26,run:0.30,riseF:0.55,riseA:0.30,sheerBow:0.9,sheerStern:0.6,
tumblehome:0.0,stemRake:0.06,sternRake:0.02,strakes:9,masts:[],
};
const qGeo=buildHullGeometry(qSpec,40,14);
for(const sgn of[-1,1]){
const[bx,railY,railZ]=surfacePoint(S,H,db.u,1);
const bz=sgn*(railZ+bb*0.55);
const keelY=railY+0.25;
const bm=new THREE.Mesh(qGeo,pale);
bm.position.set(bx,keelY+bl*0.075,bz);
group.add(tag(bm,'boat','Quarter boat',
'The sea boat, swung outboard in radial davits and kept there at sea: a boat '
+'stowed inboard takes minutes of tackle work to launch, and a man overboard '
+'has seconds. Canvas-covered against spray and, down here, against ice.'));
const headY=keelY+bl*0.075+bl*0.105+0.55;
const reach=Math.abs(bz)-(railZ-0.12);
for(const e of[-1,1]){
const dx=bx+e*bl*0.46;
const postZ=sgn*(railZ-0.12);
const hp=headY-(railY-0.5);
const post=new THREE.Mesh(
new THREE.CylinderGeometry(0.055,0.068,hp,10),iron);
post.position.set(dx,railY-0.5+hp / 2,postZ);
group.add(tag(post,'boat','Davit'));
const arc=new THREE.Mesh(
new THREE.TorusGeometry(reach,0.052,8,14,Math.PI / 2),iron);
arc.rotation.y=sgn*Math.PI / 2;
arc.position.set(dx,headY,postZ+sgn*reach);
group.add(tag(arc,'boat','Davit'));
const tipY=headY+reach;
const endY=keelY+bl*0.075+bl*0.105;
const fall=new THREE.Mesh(
new THREE.CylinderGeometry(0.018,0.018,tipY-endY,6),iron);
fall.position.set(dx,(tipY+endY) / 2,bz);
group.add(tag(fall,'boat','Davit fall'));
}
}
}
}
}
function topOutline(r,year,mastR){
const zT=mastR?mastR+r*0.055:r*0.13,thick=r*0.09,out=[];
const step=Math.max(0.03,r*0.04),rho=step*0.6;
const edge=(x0,z0,x1,z1,h0,h1)=>{
const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0) / step));
for(let i=0;i<=n;i++)out.push([x0+(x1-x0)*i / n,rho,z0+(z1-z0)*i / n,h0,h1]);
};
const walled=(year||0)<1710;
const hTop=walled?thick / 2+r*0.5:thick / 2;
const n=Math.ceil(2*Math.PI*r / step);
for(let i=0;i<n;i++){
const a=2*Math.PI*i / n,px=r*Math.cos(a),pz=r*Math.sin(a);
if(!walled&&px>0)continue;
out.push([px,rho,pz,-thick / 2,hTop]);
}
if(!walled){edge(0,-r,r*0.70,-r,-thick / 2,hTop);edge(0,r,r*0.70,r,-thick / 2,hTop);edge(r*0.70,-r,r*0.70,r,-thick / 2,hTop);}
for(const sz of[-1,1]){
const z0=sz*zT-r*0.055,z1=sz*zT+r*0.055,h0=-r*0.22,h1=-r*0.09;
edge(-r*0.75,z0,r*0.75,z0,h0,h1);edge(-r*0.75,z1,r*0.75,z1,h0,h1);
edge(-r*0.75,z0,-r*0.75,z1,h0,h1);edge(r*0.75,z0,r*0.75,z1,h0,h1);
}
for(const sx of[-1,1]){
const x0=sx*r*0.40-r*0.07,x1=sx*r*0.40+r*0.07,h0=-r*0.125,h1=-r*0.025;
edge(x0,-r*0.95,x0,r*0.95,h0,h1);edge(x1,-r*0.95,x1,r*0.95,h0,h1);
edge(x0,-r*0.95,x1,-r*0.95,h0,h1);edge(x0,r*0.95,x1,r*0.95,h0,h1);
}
return out;
}
function buildTop(r,mat,mastR,year){
const g=new THREE.Group();
const zT=mastR?mastR+r*0.055:r*0.13;
const thick=r*0.09;
if((year||0)>=1710){
const aft=r*0.70;
const sh=new THREE.Shape();
sh.moveTo(aft,-r);
sh.lineTo(0,-r);
sh.absarc(0,0,r,Math.PI*1.5,Math.PI*0.5,true);
sh.lineTo(aft,r);
sh.lineTo(aft,-r);
const hx=r*0.32,hz=Math.max(r*0.07,zT-r*0.055);
const hole=new THREE.Path();
hole.moveTo(-hx,-hz);hole.lineTo(hx,-hz);hole.lineTo(hx,hz);hole.lineTo(-hx,hz);
hole.lineTo(-hx,-hz);
sh.holes.push(hole);
const plat=new THREE.Mesh(
new THREE.ExtrudeGeometry(sh,{depth:thick,bevelEnabled:false,curveSegments:14}),mat);
plat.rotation.x=Math.PI / 2;
plat.position.y=thick / 2;
g.add(plat);
}else{
const plat=new THREE.Mesh(new THREE.CylinderGeometry(r,r*0.92,thick,14),mat);
g.add(plat);
const ring=new THREE.Shape();
ring.absarc(0,0,r,0,Math.PI*2,false);
const inner=new THREE.Path();
inner.absarc(0,0,r*0.94,0,Math.PI*2,true);
ring.holes.push(inner);
const wall=new THREE.Mesh(
new THREE.ExtrudeGeometry(ring,{depth:r*0.5,bevelEnabled:false,curveSegments:14}),mat);
wall.rotation.x=-Math.PI / 2;
wall.position.y=thick / 2;
g.add(wall);
}
for(const sz of[-1,1]){
const t=new THREE.Mesh(new THREE.BoxGeometry(r*1.5,r*0.13,r*0.11),mat);
t.position.set(0,-r*0.155,sz*zT);
g.add(t);
}
for(const sx of[-1,1]){
const t=new THREE.Mesh(new THREE.BoxGeometry(r*0.14,r*0.10,r*1.9),mat);
t.position.set(sx*r*0.40,-r*0.075,0);
g.add(t);
}
return tag(g,'top');
}
function buildBasketTop(spec,mat,mats,mastR){
const g=new THREE.Group();
const rimR=spec.rimDiaM / 2,baseR=spec.baseDiaM / 2,h=spec.heightM;
const n=spec.staves||24;
const wallMat=mats.basketWall||(mats.basketWall=(()=>{
const m2=mat.clone();m2.side=THREE.DoubleSide;return m2;})());
const wall=new THREE.Mesh(new THREE.CylinderGeometry(rimR,baseR,h,n,1,true),wallMat);
wall.position.y=h / 2;
g.add(wall);
const floor=new THREE.Mesh(new THREE.RingGeometry(Math.min(mastR*1.02,baseR*0.8),baseR,n),wallMat);
floor.rotation.x=-Math.PI / 2;
floor.position.y=0.03;
g.add(floor);
const mh=h*0.12,sw=2*Math.PI*rimR / n*0.9,flare=Math.atan2(rimR-baseR,h);
for(let i=0;i<n;i+=2){
const a=(i+0.5) / n*Math.PI*2;
const rr=rimR+(mh / 2)*Math.tan(flare);
const mer=new THREE.Mesh(new THREE.BoxGeometry(sw,mh,0.05),mat);
mer.position.set(Math.sin(a)*rr,h+mh / 2,Math.cos(a)*rr);
mer.rotation.set(flare,a,0,'YXZ');
g.add(mer);
}
for(const f of[0.08,0.62]){
const hoop=new THREE.Mesh(
new THREE.TorusGeometry(baseR+(rimR-baseR)*f+0.01,0.025,6,n),mat);
hoop.rotation.x=Math.PI / 2;
hoop.position.y=h*f;
g.add(hoop);
}
return tag(g,'top','Basket top',
'The lookout\'s basket at the masthead: a staved bucket flaring to a battlemented rim, '
+'the mast through its floor and the pole standing clear above it. The Elbing seal of '
+'1350 draws it so, and the Ubena von Bremen carries one. The wreck gives nothing above '
+'the deck \u2014 Lahn\'s plate draws the mast as its broken stump \u2014 so the form is the '
+'seals\' and the size is the replica\'s, read off the Kiel 2007 photograph: about 1.8 m '
+'across the rim, 1.35 m deep, on a mast about half a metre through at the hounds.');
}
function halfAtHeight(S,H,u,y){
let lo=0.02,hi=1.0;
for(let i=0;i<28;i++){
const m=(lo+hi) / 2;
if(surfacePoint(S,H,u,m)[1]<y)lo=m;else hi=m;
}
return Math.abs(surfacePoint(S,H,u,(lo+hi) / 2)[2]);
}
function buildChannelWale(S,H,F,group,timber){
const L=S.lwl,y0=-S.draught;
const xAt=u=>(u-0.5)*L+H.rake(u);
const yTop=y0+(F.stanchionTopAboveKeelM||5.9);
const dW=F.waleDepthM||0.17,sW=F.waleSidedM||0.15;
const yWaleTop=y0+F.waleTopAboveKeelM,yWaleBot=yWaleTop-dW;
const sided=F.stanchionSidedM||0.09,moulded=F.stanchionMouldedM||0.15;
const us=F.stationsU.slice().sort((a,b)=>a-b);
const xs=us.map(xAt);
const xFwd=Math.min(...xs),xAft=Math.max(...xs),xMid=(xFwd+xAft) / 2;
const uMid=(us[0]+us[us.length-1]) / 2;
const boards=F.boardsAboveKeelM||[F.waleTopAboveKeelM,F.waleTopAboveKeelM+0.6];
const ySheer=y0+boards[1];
const cross=F.crosspiecesAboveKeelM||[];
const uW=F.waleU||[us[us.length-1],us[0]];
const uW0=Math.max(...uW),uW1=Math.min(...uW);
for(const sgn of[-1,1]){
const gr=new THREE.Group();
const box=(lx,ly,lz,x,y,z,nm,rotX,rotY)=>{
const m=new THREE.Mesh(new THREE.BoxGeometry(lx,ly,lz),timber);
m.position.set(x,y,z);
if(rotX)m.rotation.x=rotX;
if(rotY)m.rotation.y=rotY;
m.name=nm;gr.add(m);return m;
};
const yc=yWaleTop-dW / 2,NW=6;
for(let k=0;k<NW;k++){
const ua=uW0+(uW1-uW0)*k / NW,ub=uW0+(uW1-uW0)*(k+1) / NW;
const xa=xAt(ua),xb=xAt(ub);
const za=halfAtHeight(S,H,ua,yc)+sW / 2,zb=halfAtHeight(S,H,ub,yc)+sW / 2;
const len=Math.hypot(xb-xa,zb-za)+0.03,ang=Math.atan2(-sgn*(zb-za),xb-xa);
box(len,dW,sW,(xa+xb) / 2,yc,sgn*(za+zb) / 2,'channel-wale',0,ang);
}
const zLo=halfAtHeight(S,H,uMid,yWaleBot)+sW,zHi=halfAtHeight(S,H,uMid,ySheer)+sW;
const lean=Math.atan2(zHi-zLo,ySheer-yWaleBot);
const zOn=y=>zLo+Math.tan(lean)*(y-yWaleBot);
const rot=sgn*lean;
const hS=(yTop-yWaleBot) / Math.cos(lean),yS=(yTop+yWaleBot) / 2;
for(const x of xs)box(sided,hS,moulded,x,yS,sgn*(zOn(yS)+moulded / 2),'channel-wale-stanchion',rot);
const nB=F.boards||2,bh=(boards[1]-boards[0]) / nB;
for(let k=0;k<nB;k++){
const yb=y0+boards[0]+(k+0.5)*bh;
box(xAft-xFwd,bh-0.015,0.03,xMid,yb,sgn*(zOn(yb)+moulded+0.015),'channel-wale-board',rot);
}
for(const h of cross){
const yq=y0+h;
box(xAft-xFwd,0.10,0.10,xMid,yq,sgn*(zOn(yq)+moulded / 2),'channel-wale-crosspiece',rot);
}
if(cross.length>=2){
const yA=y0+cross[0]+0.05,yB=y0+cross[1]-0.05,n=Math.max(2,Math.round((xAft-xFwd) / 0.3));
const ym=(yA+yB) / 2;
for(let k=0;k<n;k++){
const xc=xFwd+(k+0.5)*(xAft-xFwd) / n;
box((xAft-xFwd) / n-0.012,yB-yA,0.03,xc,ym,sgn*(zOn(ym)+moulded+0.015),'channel-wale-board',rot);
}
}
const nIn=F.innerStanchions||0;
const yC=S.castle&&S.castle.deckAboveKeelM!=null?y0+S.castle.deckAboveKeelM:yTop;
for(let i=0;i<nIn&&i<xs.length;i++){
const yD=H.deck(us[i]);
const zi=Math.abs(surfacePoint(S,H,us[i],1)[2])-0.25;
box(0.12,yC-yD,0.12,xs[i],(yC+yD) / 2,sgn*zi,'channel-wale-inner-stanchion');
}
group.add(tag(gr,'channelWale','Channel wale, '+sideName(sgn)));
}
}
function buildDeadeyes(xs,r,mat){
const g=new THREE.Group();
for(const x of xs){
const d=new THREE.Mesh(new THREE.CylinderGeometry(r,r,r*0.5,16),mat);
d.rotation.x=Math.PI / 2;
d.position.x=x;
g.add(d);
}
return tag(g,'deadeye');
}
const STEEL_LONG_BOATS=[
[19,85,34,39,40,40,3.75,5,5,1.75,2.25,2,10,3,2],[22,90,42,50,51,45,4.375,5.5,5.5,2.5,2.5,2.75,10,3.25,2.25],
[26,105,44,57,58,63,4.75,5.75,6,2.75,3,3.25,11,3.5,2.5],[30,111,49,64,65,68,5,6,6.5,3,3.5,3.75,11,3.75,2.5],
[32,114,51,66,67,71,5.5,6.5,7,3,3.75,4,12,4,2.5]];
function longBoat(bl){
const T=STEEL_LONG_BOATS,ft=bl / 0.3048,q=Math.max(19,Math.min(32,ft)),i=Math.max(0,Math.min(3,T.findIndex(r=>r[0]>q)-1+(q>=32?5:0)));
const w=(q-T[i][0]) / (T[i+1][0]-T[i][0]),k=Math.min(1,ft / 19),[beam,mid,afore,abaft,trans,keelSided,keelDeep,stem,rib,gunD,gunT,thB,thT,afT]=
T[i].slice(1).map((v,j)=>(v+(T[i+1][j+1]-v)*w)*0.0254*k);
return{beam,keelSided,keelDeep,stem,rib,gunD,gunT,thB,thT,afT,spec:{
loa:bl,lwl:bl*0.94,beam,draught:mid*0.42,freeboard:mid*0.58,sheerBow:afore-mid,sheerStern:abaft-mid,
cm:0.66,wlPower:2.6,stemFineness:0.06,sternFineness:(trans / beam-0.305) / 0.76,transom:0.20,
forefoot:0.22,run:0.24,riseF:0.55,riseA:0.30,tumblehome:0.0,stemRake:0.06,sternRake:0.02,strakes:9,masts:[]}};
}
function buildBoatInside(K,bm,pale,wood){
const spec=K.spec,Hb=hullSurface(spec),L=spec.lwl,sp=(u,v)=>surfacePoint(spec,Hb,u,v),V=p=>new THREE.Vector3(...p);
const yKeel=sp(0.5,0)[1],side=(u,y,e)=>{const q=sp(u,vAtY(spec,Hb,u,y));return[q[0],y,e*Math.abs(q[2])];};
const add=(m,name)=>{if(!m)return;m.name=name;bm.add(m);};
const rail=[],ribs=[],N=40,nr=Math.max(6,Math.round(L / 0.5)),rr=K.rib / 2,gr=(K.gunD+K.gunT) / 4;
const inner=(u,v,d)=>{
const p=V(sp(u,v)),a=V(sp(Math.min(1,u+0.025),v)).sub(V(sp(u-0.025,v))),c=V(sp(u,Math.min(1,v+0.03))).sub(V(sp(u,Math.max(0,v-0.03))));
const s=Math.sign(p.z)||1;p.z*=s;a.z*=s;c.z*=s;
const n=a.cross(c).normalize();if(n.z<0)n.negate();
p.addScaledVector(n,-d);p.z=Math.max(0,p.z);return p;
};
for(const e of[-1,1]){
const g=k=>{const p=inner(Math.max(0.001,k / N),1,0);return p.setZ(e*Math.max(0,p.z-gr*0.6));};
for(let k=0;k<N;k++)rail.push([g(k),g(k+1)]);
if(e>0){const q=g(N);rail.push([q,q.clone().setZ(-q.z)]);}
for(let k=1;k<nr;k++){
const u=Math.round(40*(0.06+0.9*k / nr)) / 40,at=j=>{const p=inner(u,j / 14,rr*1.5+0.012);p.z*=e;return p;};
for(let j=2;j<13;j++)ribs.push([at(j),at(j+1)]);}
}
add(ropeMesh(rail,gr,wood),'boat-gunwale');add(ropeMesh(ribs,rr,wood),'boat-ribs');
const box=[],nT=Math.max(3,Math.round(L*0.62 / 1.0)),nMain=Math.round((nT-1)*0.4);
for(let k=0;k<nT;k++){
const u=0.20+0.62*k / (nT-1),yS=Hb.sheer(u),y=yS-0.25*(yS-yKeel),c=side(u,y,1),tb=k===nMain?K.thB:K.thB*0.83,tt=k===nMain?K.thT:K.afT;
const half=Math.min(...[-1,1].map(d=>side(u+d*tb / 2 / L,y-tt,1)[2]));
const q=new THREE.BoxGeometry(tb,tt,2*half-0.04);q.translate(c[0],y-tt / 2,0);box.push(q);
}
for(const q of box)add(new THREE.Mesh(q,wood),'boat-thwart');
{
const path=[],dp=[],P=(u,v,d)=>{const q=sp(u,v);path.push(new THREE.Vector2(q[0],q[1]));dp.push(d);};
for(let j=14;j>0;j--)P(0,j / 14,K.stem);
for(let k=0;k<=40;k++)P(k / 40,0,K.keelDeep);
for(let j=1;j<=14;j++)P(1,j / 14,K.keelDeep*0.8);
const pos=[],idx=[],h=K.keelSided / 2,n=path.length;
path.forEach((p,k)=>{const a=path[Math.max(0,k-1)],b=path[Math.min(n-1,k+1)],d=new THREE.Vector2(b.x-a.x,b.y-a.y).normalize();
const ox=d.y,oy=-d.x;
for(const[o,z]of[[-0.02,-h],[-0.02,h],[dp[k],h],[dp[k],-h]])pos.push(p.x+ox*o,p.y+oy*o,z);
if(k)for(let j=0;j<4;j++){const q=4*k-4+j,c=4*k-4+(j+1)%4;idx.push(q,c,q+4,c,c+4,q+4);}});
idx.push(0,2,1,0,3,2);const e=4*n-4;idx.push(e,e+1,e+2,e,e+2,e+3);
const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
const m=new THREE.Mesh(g,wood);add(m,'boat-keel');
}
const pos=[],idx=[],n=16;
for(let k=0;k<=n;k++){const u=0.16+0.70*k / n,y=yKeel+0.22*(Hb.sheer(u)-yKeel),q=side(u,y,1);const b=q[2]*0.90;pos.push(q[0],y,-b,q[0],y,b,q[0],y-0.02,b,q[0],y-0.02,-b);
if(k)for(let j=0;j<4;j++){const a=4*k-4+j,c=4*k-4+(j+1)%4;idx.push(a,c,a+4,c,c+4,a+4);}}
const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
add(new THREE.Mesh(g,wood),'boat-bottom-boards');
}
function gunSize(G,B,k){
if(G&&G.lb>0&&G.lenM>0)
return{len:G.lenM,r:0.1016*Math.cbrt(G.lb / 9)*1.05*(0.5+GUN_BARREL.t.vent / 14),lb:G.lb,from:'record'};
return{len:B*0.19*k,r:B*0.017*k,lb:null,from:'class'};
}
function deckCamberAt(S,H,u,z){
const b=Math.abs(deckEdge(S,H,u)[2]),a=Math.max(0,Math.min(8,4*(1-z / b))),j=Math.min(7,Math.floor(a));
const c=i=>Math.sin(i*Math.PI / 8)*b*0.035;
return c(j)+(c(j+1)-c(j))*(a-j);
}
function buildGuns(S,group,mats){
const mat=mats.iron||mats.woodDark;
const H=hullSurface(S);
const decks=S.gunDecks||0;
if(!decks)return;
const g=new THREE.Group();
const sizes=(S.guns&&S.guns.tiers)||[],gear=[];
const cg=new THREE.Group(),cMat=carriageMat(S);
const rows=tierPortRows(S),stations=tierPortStations(S);
for(let d=0;d<decks;d++){
const tier=sideBands(S).tiers[d];
if(!tier)continue;
const{len,r,lb,from}=gunSize(sizes[d],S.beam,1),house=gunHousing(len,r);
const row=rows[d],v=row.port;
if(v>0.985)continue;
const st=stations[d];
const cov=st?(S.tierPorts[d].coveredAft||0):0;
const us=st?st.ports.slice(0,st.ports.length-cov):Array.from({length:26},(_,k)=>({u:(k+0.5) / 26,lo:row.lo,hi:row.hi,v}));
for(const port of us){
const u=port.u;
const aftLimit=Math.min(0.88,1-(S.run||0.3)-0.02);
if(!st&&(u<0.13||u>aftLimit))continue;
const p=surfacePoint(S,H,u,port.v);
for(const sgn of[-1,1]){
const bar=new THREE.Mesh(gunBarrelGeometry(len,r),mat);
bar.rotation.x=sgn*Math.PI / 2;
bar.userData.tierGun={deck:d,u,lenM:len,station:st?'record':'class',lb,size:from};
let q=p;
if(p[1]-r>H.deck(u)){
const head=surfacePoint(S,H,u,port.hi)[1],sill=surfacePoint(S,H,u,port.lo)[1],yA=head-house.rise;
q=surfacePoint(S,H,u,vAtY(S,H,u,yA));
bar.userData.tierGun.laid={rule:'housed',head:+head.toFixed(4),sill:+sill.toFixed(4),axis:+yA.toFixed(4),
rise:+house.rise.toFixed(4),thetaDeg:+(house.theta*180 / Math.PI).toFixed(2),port:row.from,
contested:`Muller lays the housed breech on the hind axletree; the model's bed lies on it ${(0.8 * house.calibre).toFixed(3)} m thick, and laid on the bed the gun would stand higher`};
const zF=Math.abs(q[2]);
let ud=u;for(let i=0;i<4;i++)ud+=(q[0]-deckEdge(S,H,ud)[0]) / S.lwl;
const yD=H.deck(ud),rise=(k,dx=0)=>H.deck(ud+dx / S.lwl)-yD+deckCamberAt(S,H,ud+dx / S.lwl,zF-k);
const car=gunCarriage(q[0],yD,yA,zF,sgn,len,r,cMat,rise);
cg.add(car);
if(st)gear.push({car,rise,lb,wM:S.tierPorts[d].wM,sill,side:(dx,y)=>{let uu=u+dx / S.lwl,w;
for(let i=0;i<8;i++){w=surfacePoint(S,H,uu,0.62+0.38*Math.min(1,y / H.sheer(uu)));uu+=(q[0]+dx-w[0]) / S.lwl;}return[w[0],Math.abs(w[2])];}});
}
bar.position.set(q[0],q[1],sgn*(Math.abs(q[2])-len / 6));
g.add(bar);
}
}
}
group.add(tag(g,'gun'));
if(cg.children.length)group.add(tag(cg,'gunCarriage'));
buildGunGear(group,gear,mats);
}
function buildPortLids(S,group,mats){
const rec=Array.isArray(S.tierPorts)?S.tierPorts:[];
if(!rec.some(t=>t&&t.lid))return;
const H=hullSurface(S),ST=tierPortStations(S),g=new THREE.Group(),UP=new THREE.Vector3(0,1,0);
const wood={pos:[],idx:[]},iron={pos:[],idx:[]},rings=[],ropes=[],pipes=[];
const box=(G,o,A,B,C,a0,a1,b0,b1,c0,c1)=>{
const P=(a,b,c)=>[o.x+A.x*a+B.x*b+C.x*c,o.y+A.y*a+B.y*b+C.y*c,o.z+A.z*a+B.z*b+C.z*c];
const flip=new THREE.Vector3().crossVectors(A,B).dot(C)<0;
for(const q of[[P(a0,b0,c0),P(a0,b1,c0),P(a1,b1,c0),P(a1,b0,c0)],[P(a0,b0,c1),P(a1,b0,c1),P(a1,b1,c1),P(a0,b1,c1)],
[P(a0,b0,c0),P(a1,b0,c0),P(a1,b0,c1),P(a0,b0,c1)],[P(a0,b1,c0),P(a0,b1,c1),P(a1,b1,c1),P(a1,b1,c0)],
[P(a0,b0,c0),P(a0,b0,c1),P(a0,b1,c1),P(a0,b1,c0)],[P(a1,b0,c0),P(a1,b1,c0),P(a1,b1,c1),P(a1,b0,c1)]]){
const k=G.pos.length / 3;q.forEach(v=>G.pos.push(...v));
if(flip)G.idx.push(k,k+2,k+1,k,k+3,k+2);else G.idx.push(k,k+1,k+2,k,k+2,k+3);
}
};
const lids=[];
rec.forEach((R,d)=>{
if(!R||!R.lid||!ST[d])return;
const D=R.lid,ports=ST[d].ports;
ports.forEach((p,k)=>{
const at=(u,y)=>{const q=surfacePoint(S,H,u,vAtY(S,H,u,y));return new THREE.Vector3(q[0],y,Math.abs(q[2]));};
const endPort=k===0||k===ports.length-1;
const slope=endPort?(H.deck(p.uHi)-H.deck(p.uLo)) / (p.x1-p.x0):0;
const a=at(p.uLo,p.head),b=at(p.uHi,p.head);
for(const sgn of[-1,1]){
const M=v=>new THREE.Vector3(v.x,v.y,sgn*v.z),pa=M(a),pb=M(b);
const T=new THREE.Vector3(pb.x-pa.x,0,pb.z-pa.z).normalize();
const N=new THREE.Vector3(-T.z,0,T.x);if(N.z*sgn<0)N.negate();
T.y=slope;T.normalize();
const V=new THREE.Vector3().crossVectors(T,N);if(V.y<0)V.negate();
const tl=D.liningM,tp=D.plankM,stop=D.stopM,w=R.wM,gap=0.01;
const o=M(a).add(M(b)).multiplyScalar(0.5);o.y=p.head+Math.abs(slope)*(w / 2+stop)+gap;
let off=0;
for(const u of[p.uLo-stop / S.lwl,p.u,p.uHi+stop / S.lwl])for(const dy of[0,tl+tp+D.hingeThickM])
off=Math.max(off,M(at(u,o.y+dy)).sub(o).dot(N));
const n0=off+gap;
box(wood,o,T,N,V,-(w / 2-0.01),w / 2-0.01,n0+0.02,n0+R.hM-0.01,0,tl);
box(wood,o,T,N,V,-(w / 2+stop),w / 2+stop,n0,n0+R.hM+stop,tl,tl+tp);
const lid={deck:d,k,sgn,x:p.x,under:+o.y.toFixed(4),head:+p.head.toFixed(4),n0:+n0.toFixed(4),out:+(R.hM+stop).toFixed(4)};
for(const side of[-1,1]){
const c=side*w*0.30,hb=D.hingeBroadM / 2;
box(iron,o,T,N,V,c-hb,c+hb,n0-gap,n0+(R.hM+stop)*0.82,tl+tp,tl+tp+D.hingeThickM);
const rg=o.clone().addScaledVector(T,c).addScaledVector(N,n0+(R.hM+stop)*0.90).addScaledVector(V,tl+tp+D.ringClearM / 2);
const rr=D.ringClearM / 2+0.0127,Pr=[];
for(let i=0;i<=8;i++)Pr.push(rg.clone().addScaledVector(T,rr*Math.cos(i*Math.PI / 4)).addScaledVector(V,rr*Math.sin(i*Math.PI / 4)));
for(let i=0;i<8;i++)rings.push([Pr[i],Pr[i+1]]);
const yH=o.y+tl+tp+D.pipeUpM,xH=o.x+T.x*c+N.x*n0;
let ua=0.005,ub=0.995;for(let i=0;i<30;i++){const m=(ua+ub) / 2;if(at(m,yH).x<xH)ua=m;else ub=m;}
const hole=M(at((ua+ub) / 2,yH));
pipes.push([hole.clone().addScaledVector(N,-0.03),hole.clone().addScaledVector(N,0.025)]);
ropes.push([rg.clone().addScaledVector(V,rr),hole.clone().addScaledVector(N,0.02)]);
if(side>0)lid.hole=hole.toArray().map(v=>+v.toFixed(4));
}
lids.push(lid);
}
});
});
const ochre=new THREE.MeshStandardMaterial({roughness:0.82});ochre.color.setRGB(0.240,0.172,0.112);
const geo=G=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(G.pos,3));q.setIndex(G.idx);q.computeVertexNormals();return q;};
const ironMat=mats.iron||mats.woodDark,w=new THREE.Mesh(geo(wood),ochre),ir=new THREE.Mesh(geo(iron),ironMat);
w.userData.solid=true;ir.userData.solid=true;w.name='port-lids';w.userData.portLids=lids;
g.add(w);g.add(ir);
const add=(segs,r,m,name)=>{const q=ropeMesh(segs,r,m);if(q){q.name=name;g.add(q);}};
add(rings,0.0127,ironMat,'port-lid-rings');add(pipes,0.026,ironMat,'port-lid-pipes');
add(ropes,0.0127,mats.ropeSolid||mats.spar,'port-ropes');
group.add(tag(g,'portLid'));
}
const GUN_BARREL={
t:{vent:16,r1end:14.5,r2beg:13.5,r2end:12.5,chBeg:11.5,muzzle:8},
rise:0.05,cascabel:2.25
};
function gunBarrelProfile(len,r){
const c=r / (0.5+GUN_BARREL.t.vent / 14),Lc=len / c,R=t=>0.5+t / 14,T=GUN_BARREL.t;
const x1=Lc*2 / 7,x2=Lc*3 / 7+1,rise=GUN_BARREL.rise;
const R2ring=R(T.r2end)+rise,xm=Lc-2*R2ring;
const P=[];
const pt=(rad,x,sharp)=>{P.push([rad,x]);if(sharp)P.push([rad,x]);};
const xb=-GUN_BARREL.cascabel+0.55,rb=0.55,rn=0.375,th1=Math.PI-Math.asin(rn / rb);
for(let k=0;k<=8;k++){const th=th1*k / 8;pt(rb*Math.sin(th),xb-rb*Math.cos(th),k===8);}
pt(rn,-0.85,true);pt(0.75,-0.85,true);pt(0.75,-0.72,true);
for(let k=1;k<=6;k++){const ph=Math.PI / 2*k / 6;pt(0.75+(R(T.vent)+0.06-0.75)*Math.sin(ph),-0.72*Math.cos(ph),k===6);}
const Rb=(R(T.r1end)+rise)+((R(T.r1end)+rise)-R2ring)*(x1-0.135) / (x2-x1);
pt(Rb,0,true);pt(Rb,0.27,true);
pt(Rb-0.03,0.33);pt((Rb+R(T.vent)) / 2,0.45);pt(R(T.vent)+0.02,0.56);pt(R(T.vent),0.62,true);
const lin=(x,xa,ra,xb2,rb2)=>ra+(rb2-ra)*(x-xa) / (xb2-xa);
const rV=x=>lin(x,0.62,R(T.vent),x1,R(T.r1end));
const astragal=(xa,rAt)=>{
const a=rAt(xa),b=rAt(xa+0.2);
pt(a,xa,true);pt(a+0.025,xa,true);pt(a+0.025,xa+0.04);
pt(a+0.06,xa+0.07);pt(a+0.07,xa+0.10);pt(a+0.06,xa+0.13);
pt(b+0.025,xa+0.16,true);pt(b+0.025,xa+0.2,true);pt(b,xa+0.2,true);
};
astragal(1.42,rV);
pt(R(T.r1end),x1-0.21,true);pt(R(T.r1end)+rise,x1-0.21,true);pt(R(T.r1end)+rise,x1,true);
pt(R(T.r1end)+rise-0.03,x1+0.07);pt((R(T.r1end)+R(T.r2beg)) / 2,x1+0.15);pt(R(T.r2beg)+0.01,x1+0.22);pt(R(T.r2beg),x1+0.26,true);
pt(R(T.r2end),x2-0.21,true);pt(R2ring,x2-0.21,true);pt(R2ring,x2,true);
pt(R2ring-0.03,x2+0.07);pt((R(T.r2end)+R(T.chBeg)) / 2+0.01,x2+0.15);pt(R(T.chBeg)+0.01,x2+0.22);pt(R(T.chBeg),x2+0.26,true);
const rC=x=>lin(x,x2+0.26,R(T.chBeg),xm,R(T.muzzle));
astragal(x2+1.06,rC);
astragal(xm-0.2,rC);
const xs0=xm+0.15,xs1=Lc-0.5;
for(let k=0;k<=6;k++){const t=k / 6;pt(R(T.muzzle)+(R2ring-R(T.muzzle))*Math.pow(t,2.2),xs0+(xs1-xs0)*t,k===6);}
pt(R2ring,Lc-0.32,true);pt(R2ring-0.05,Lc-0.32,true);pt(R2ring-0.05,Lc-0.24,true);
pt(R2ring-0.09,Lc-0.17);pt(R2ring-0.12,Lc-0.06,true);pt(R2ring-0.12,Lc,true);
pt(0.5,Lc,true);pt(0.5,Lc-4,true);pt(0,Lc-4);
return{c,Lc,x1,x2,xm,pts:P.map(([rad,x])=>[rad*c,(x-Lc / 2)*c])};
}
function gunBarrelRadiusAt(len,r,s){
const{pts}=gunBarrelProfile(len,r),y=s-len / 2;
let best=0;
for(let i=0;i+1<pts.length;i++){
const[ra,ya]=pts[i],[rb,yb]=pts[i+1];
if(yb<=ya)continue;
if(y>=ya&&y<=yb)best=Math.max(best,ra+(rb-ra)*(y-ya) / (yb-ya));
}
return best;
}
const GUN_BARREL_GEO=new Map();
function gunBarrelGeometry(len,r,seg){
const k=`${len.toFixed(4)}|${r.toFixed(4)}|${seg || 16}`;
if(!GUN_BARREL_GEO.has(k)){
const pr=gunBarrelProfile(len,r);
const geo=new THREE.LatheGeometry(pr.pts.map(([rad,y])=>new THREE.Vector2(rad,y)),seg||16);
geo.userData={gunBarrel:{len,r,calibre:pr.c}};
GUN_BARREL_GEO.set(k,geo);
}
return GUN_BARREL_GEO.get(k);
}
function standingLayout(S,H,mastTops,R){
const L=S.lwl,B=S.beam,V=(x,y,z)=>new THREE.Vector3(x,y,z||0);
const out={stays:[],backstays:[]};
const walk=u=>{const d=H.topDeck(u);return d===null?H.deck(u):d;};
const{steeve,x0,y0:sd}=bowspritOf(S,H),len=L*(S.bowsprit||0),SG=bowspritOf(S,H).G||null;
const sprit=f=>SG?{p:SG.at(f*SG.len),r:SG.R(f*SG.len),s:f*SG.len}:({p:V(x0-Math.cos(steeve)*len*f,sd+Math.sin(steeve)*len*f),r:B*(0.020-0.010*f)});
const headOf=(m,from,back)=>from==='lower'?m.topY:from==='topmast'?(m.tmHead===null?null:m.tmHead+(back?-0.15:0.5)):m.tgHead===null?null:m.tgHead+(back?0:0.25);
const lift=(S1,m,aim)=>{
if(S1.from==='lower')return;
const s=Math.max(0,(S1.head.y-aim.y) / Math.abs(S1.head.x-aim.x));
const h=S1.from==='topmast'?m.tmHead+Math.max(0.35,s*B*0.033+B*0.007+S1.rr+0.03):m.tgHead+Math.max(0.2,s*0.42-0.05);
S1.head.set(m.ax(h),h,0);
};
mastTops.forEach(m=>{
const M=m.mi!==undefined?R.masts[m.mi]:null;if(!M)return;
const ahead=mastTops.find(q=>q.mi===m.mi-1);
(M.stays||[]).forEach(st=>{
const hy=headOf(m,st.from);if(hy===null||hy===undefined)return;
const rr=st.circM / (2*Math.PI),head=V(m.ax(hy),hy),q=st.to,S1={name:st.name,mi:m.mi,from:st.from,rr,to:q,head,pts:null,fit:[],rings:[],lanyards:[],legs:[],heartM:st.heartM||0};
const hearts=(A,ra,towards)=>{
const d=towards.clone().sub(A).normalize(),rh=st.heartM / 2,gap=0.45;
const lo=A.clone().addScaledVector(d,ra+rh+0.02),hi=lo.clone().addScaledVector(d,2*rh+gap);
S1.fit.push({kind:'heart',p:lo,r:rh},{kind:'heart',p:hi,r:rh});
for(const k of[-0.5,0,0.5])S1.lanyards.push([lo.clone().add(V(0,0,k*rh)),hi.clone().add(V(0,0,k*rh))]);
return hi.clone().addScaledVector(d,rh*0.8);
};
if(q.on==='bowsprit'){
const a=sprit(q.f);
S1.rings.push({p:a.p,r:a.r,axis:V(-Math.cos(steeve),Math.sin(steeve)),rr:st.collarM / (2*Math.PI)});
if(SG&&a.s>SG.s0){
const A=SG.at(a.s,SG.off+SG.rj(a.s));S1.pts=[head,hearts(A,0.03,head)];
for(const s of[-1,1]){const rr2=st.collarM / (2*Math.PI);S1.legs.push({a:S1.fit[0].p.clone().add(V(0,0,s*st.heartM*0.42)),mid:SG.at(a.s,SG.off*0.5,s*(Math.max(a.r,SG.rj(a.s))+rr2+0.02)),b:SG.at(a.s,0,s*(a.r+rr2)),rr:rr2});}
}else S1.pts=[head,hearts(a.p,a.r,head)];
}else if(q.on==='jibBoom'){
const e=SG?SG.at(SG.s0+(SG.s1-SG.s0)*q.f,SG.off+SG.rj(SG.s0+(SG.s1-SG.s0)*q.f)+rr+0.02):sprit(0.99).p;lift(S1,m,e);S1.pts=[head,e];
S1.fit.push({kind:'block',p:e.clone(),r:0.07});
}else if(q.on==='stem'){
const a=sprit(q.f),tu=H.islandTop(0.01),top=V(a.p.x,Math.max(a.p.y+a.r+0.05,(tu===null?H.sheer(0.01):Math.max(tu,H.sheer(0.01)))+q.overStemM),0);
const t0=(head.x-ahead.ax(head.y)) / (head.x-top.x),yc=head.y+(top.y-head.y)*t0;
const t=(head.x-ahead.ax(yc)) / (head.x-top.x),y2=head.y+(top.y-head.y)*t;
const by=V(ahead.ax(y2),y2,q.side*(ahead.rAt(y2)+rr+0.02));
S1.pts=[head,by,hearts(top,0.05,by)];
S1.passes={mi:ahead.mi,side:q.side,y:y2};
for(const s of[-1,1])S1.legs.push({a:S1.fit[0].p.clone().add(V(0,0,s*st.heartM*0.45)),b:V(a.p.x-0.55,a.p.y-0.62,s*0.20),rr:st.collarM / (2*Math.PI)});
S1.legs.forEach((lg,i)=>{const s=i?1:-1;const mid=V(a.p.x-0.1,a.p.y,s*(a.r+lg.rr+0.02));lg.mid=mid;});
}else if(q.on==='mast'){
const dy=walk(ahead.u),h=dy+q.overDeckM,A=V(ahead.ax(h),h),ra=ahead.rAt(h);
S1.rings.push({p:A,r:ra,axis:V(0,1,0),rr:st.collarM / (2*Math.PI)});
S1.pts=[head,hearts(A,ra,head)];
}else if(q.on==='bees'){
const a=sprit(q.f),e=V(a.p.x,a.p.y+(q.side?0:a.r+rr+0.01),q.side*(a.r+rr+0.02));if(SG&&q.side){const bt=SG.R(SG.len) / 2,zb=SG.R(a.s)*0.72+SG.R(SG.len)*2 / 3-0.02;e.copy(SG.at(a.s,SG.R(a.s)*0.72+bt*0.52+rr,q.side*zb));}
lift(S1,m,e);S1.pts=[head,e];
if(!SG||!q.side)S1.fit.push({kind:'bee',p:q.side?V(a.p.x,a.p.y,q.side*(a.r+0.03)):e.clone(),r:q.side?0.12:0.06});
}else if(q.on==='lead'){
const dk=walk(ahead.u);
let h=q.at==='cap'?ahead.topY+0.55:q.at==='bibs'?ahead.topY-(0.155+0.11)*B*0.20-0.30:q.at==='topmast'?ahead.tmHead-0.35:dk+q.at;
const rb=st.blockM / 2;
lift(S1,m,V(ahead.ax(h),h));
if(q.at==='bibs'){
const R0=B*0.20,ex=ahead.ax(ahead.topY)+R0*0.70+0.05,ey=ahead.topY-R0*0.045-rr-0.06;
const px=ahead.ax(h)+ahead.rAt(h)+0.05+rb;h=Math.min(h,ey-(head.y-ey) / (head.x-ex)*(ex-px));
}
const A=V(ahead.ax(h),h),ra=ahead.rAt(h),z=(q.side||0)*0.14;
S1.rings.push({p:A,r:ra,axis:V(0,1,0),rr:st.collarM / (2*Math.PI)});
const P=V(A.x+ra+0.05+rb,h,z);
S1.fit.push({kind:'block',p:P,r:rb});
let end;
if(q.down==='deck'){const x=ahead.ax(dk)+ahead.rAt(dk)+(q.boltM||0.26);
let ua=0.001,ub=0.999;for(let i=0;i<40;i++){const um=(ua+ub) / 2;if((um-0.5)*L+H.rake(um)<x)ua=um;else ub=um;}const uE=(ua+ub) / 2;
end=V(x,(H.topDeck(uE)===null?H.deck(uE)+deckCamberAt(S,H,uE,z):H.topDeck(uE))+0.01,z);S1.fit.push({kind:'bolt',p:end.clone(),r:0.05});}
else if(q.down==='top'){const y=ahead.topY+0.25;end=V(ahead.ax(y)+ahead.rAt(y)+0.10+rb,y,z);S1.fit.push({kind:'block',p:end.clone(),r:rb*0.6});S1.rings.push({p:V(ahead.ax(y),y),r:ahead.rAt(y),axis:V(0,1,0),rr:rr*0.8});}
else{const y=h-q.down;end=V(ahead.ax(y)+ahead.rAt(y)+0.05+rb,y,z);S1.fit.push({kind:'block',p:end.clone(),r:rb*0.6});S1.rings.push({p:V(ahead.ax(y),y),r:ahead.rAt(y),axis:V(0,1,0),rr:rr*0.8});}
S1.pts=[head,P,end];S1.down=q.down;
}
out.stays.push(S1);
});
const mk=S.masts[m.mi],C=channelRecordOf(S,mk),n=mk.shrouds;
if(C&&M.backstays){
const xm=(mk.at-0.5)*L+H.rake(mk.at),FT=shroudFeet(S,H,mk,true),x1=FT.chan.x1,pitch=FT.pitch;
M.backstays.forEach(bs=>{
const hy=headOf(m,bs.from,true);if(!hy)return;
const rr=bs.circM / (2*Math.PI),rd=bs.deadeyeM / 2;
for(let k=0;k<bs.pairs;k++)for(const side of[1,-1]){
const fx=bs.from==='topmast'?x1-pitch*(bs.feet?bs.feet[k]:k+1):x1-rd*1.25-k*rd*2.3;
const t=channelTopAt(S,H,fx);if(!t)continue;
const lo=V(t.x,t.y+C.thickInM+rd,side*(t.z+C.breadthM-0.05));
const head=V(m.ax(hy),hy,side*(m.rAt(hy)+rr)),d=head.clone().sub(lo).normalize();
const hi=lo.clone().addScaledVector(d,2*rd+0.32),foot=hi.clone().addScaledVector(d,rd*0.8);
const pts=[head];
const tt=(head.y-m.topY) / (head.y-foot.y),p=head.clone().lerp(foot,tt),R0=B*0.20,ax=m.ax(m.topY);
const inside=p.x-ax<=R0*0.70+rr&&p.x-ax>=0&&Math.abs(p.z)<R0+rr+0.02;
if(inside)pts.push(V(p.x,m.topY,side*(R0+rr+0.02)));
pts.push(foot);
out.backstays.push({mi:m.mi,from:bs.from,k,side,rr,rd,head,foot,lo,hi,pts,onRim:inside});
}
});
}
});
return out;
}
function buildStandingRig(S,H,group,mats,mastTops,R){
const ropeMat=mats.ropeSolid||mats.spar,V=(x,y,z)=>new THREE.Vector3(x,y,z||0);
const Q=standingLayout(S,H,mastTops,R);
const pl=a=>a.map(p=>[+p.x.toFixed(3),+p.y.toFixed(3),+p.z.toFixed(3)]);
const chain=pts=>pts.slice(1).map((p,i)=>[pts[i],p]);
const WHERE={bowsprit:'set up with two hearts to a collar round the bowsprit',stem:'led past the fore mast and set up with two hearts over the bowsprit, to a collar through the knee of the head',
mast:'set up with two hearts to a collar round the mast ahead',bees:'led to the bees at the end of the bowsprit',jibBoom:'led through a thimble at the end of the jib-boom',lead:'led through a block on the mast ahead and made fast below it'};
for(const st of Q.stays){
const m=ropeMesh(chain(st.pts),st.rr,ropeMat);if(!m)continue;
m.userData.standingStay={mi:st.mi,name:st.name,from:st.from,on:st.to.on,pts:pl(st.pts),circM:+(st.rr*2*Math.PI).toFixed(4),down:st.down===undefined?null:st.down,passes:st.passes||null};
group.add(tag(m,'stay',st.name,`The ${st.name[0].toLowerCase() + st.name.slice(1)}, ${Math.round(st.rr * 2 * Math.PI / 0.0254 * 2) / 2} inches round, holds its mast against falling aft. It is ${WHERE[st.to.on]}.`));
const f=new THREE.Group();
for(const r of st.rings){
const g=new THREE.Mesh(new THREE.TorusGeometry(r.r+r.rr,r.rr,8,24),ropeMat);
g.quaternion.setFromUnitVectors(V(0,0,1),r.axis.clone().normalize());g.position.copy(r.p);f.add(g);
}
for(const k of st.fit){
const th=k.kind==='heart'?k.r*0.55:k.kind==='bolt'?0.04:k.r*0.8;
const d=new THREE.Mesh(new THREE.CylinderGeometry(k.r,k.r,th,18),k.kind==='bolt'?mats.iron:mats.woodDark);
d.rotation.x=Math.PI / 2;d.position.copy(k.p);if(k.kind==='bolt')d.position.y+=k.r*0.6;
d.userData.stayFit={kind:k.kind,name:st.name};f.add(d);
}
const ly=ropeMesh(st.lanyards,Math.max(0.012,st.rr*0.33),ropeMat);if(ly)f.add(ly);
for(const lg of st.legs){const lm=ropeMesh(chain([lg.a,lg.mid,lg.b]),lg.rr,ropeMat);if(lm)f.add(lm);}
if(f.children.length)group.add(tag(f,'stayFit',`Setting up of the ${st.name[0].toLowerCase() + st.name.slice(1)}`));
}
const by={};
for(const b of Q.backstays)(by[b.mi+b.from]=by[b.mi+b.from]||[]).push(b);
for(const list of Object.values(by)){
const b0=list[0],nm=['Fore','Main','Mizen'][b0.mi]+(b0.from==='topmast'?' topmast backstays':' topgallant backstays');
const m=ropeMesh([].concat(...list.map(b=>chain(b.pts))),b0.rr,ropeMat);if(!m)continue;
m.userData.standingBackstays={mi:b0.mi,from:b0.from,circM:+(b0.rr*2*Math.PI).toFixed(4),list:list.map(b=>({side:b.side,k:b.k,pts:pl(b.pts),lo:pl([b.lo])[0],rd:b.rd,onRim:b.onRim}))};
group.add(tag(m,'stay',nm,`${list.length / 2} a side. They run from the head of the ${b0.from === 'topmast' ? 'topmast' : 'topgallant mast'} down to the channel, abaft the mast, and hold it against the pull of the sails when the wind is aft.`));
const f=new THREE.Group(),geo=new THREE.CylinderGeometry(b0.rd,b0.rd,b0.rd*0.55,14),ly=[];
for(const b of list)for(const p of[b.lo,b.hi]){const d=new THREE.Mesh(geo,mats.woodDark);d.rotation.x=Math.PI / 2;d.position.copy(p);d.userData.stayFit={kind:'deadeye',name:nm};f.add(d);}
for(const b of list)for(const k of[-0.4,0,0.4])ly.push([b.lo.clone().add(V(k*b.rd)),b.hi.clone().add(V(k*b.rd))]);
const lm=ropeMesh(ly,0.010,ropeMat);if(lm)f.add(lm);
group.add(tag(f,'stayFit',`Deadeyes of the ${nm[0].toLowerCase() + nm.slice(1)}`));
}
}
function buildRigging(S,group,mats,spars,mastTops){
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const ropeMat=mats.ropeSolid||mats.spar;
const staySegs=[],braceSegs=[];
const line=(a,b)=>[new THREE.Vector3(a[0],a[1],a[2]||0),
new THREE.Vector3(b[0],b[1],b[2]||0)];
const deckAt=u=>H.deck(u);
const standing=S.standing&&S.standing.masts?S.standing:null;
if(standing)buildStandingRig(S,H,group,mats,mastTops,standing);
mastTops.forEach((m,i)=>{
if(m.gaff){
const prev=mastTops[i-1];
if(prev)staySegs.push(line([m.x,m.y],[prev.x,prev.y-0.4]));
else if(S.bowsprit&&!S.headsails){
const stv=(S.steeve||22)*Math.PI / 180;
const blen=L*S.bowsprit;
staySegs.push(line([m.x,m.y],
[-L / 2-Math.cos(stv)*blen*0.9,deckAt(0.02)+Math.sin(stv)*blen*0.9]));
}
return;
}
if(standing&&m.mi!==undefined&&standing.masts[m.mi])return;
const aheadU=i===0?0.03:mastTops[i-1].u;
const ax=(aheadU-0.5)*L;
const ay=i===0?deckAt(0.06)+(S.bowsprit?S.beam*0.20:0):deckAt(aheadU);
staySegs.push(line([m.x,m.y],[ax,ay]));
const bu=Math.min(0.96,m.u+0.20);
const bx=(bu-0.5)*L,by=deckAt(bu);
const hb=Math.abs(surfacePoint(S,H,bu,1)[2]);
for(const sgn of[-1,1])staySegs.push(line([m.x,m.y,0],[bx,by,sgn*hb]));
});
const bel=S.__belay;
spars.forEach(sp=>{
const bu=Math.min(0.97,sp.u+0.26);
const bx=(bu-0.5)*L,by=deckAt(bu);
for(const sgn of[-1,1]){
const from=new THREE.Vector3(sp.x+sgn*(sp.armX||0),sp.y,sgn*(sp.armZ!==undefined?sp.armZ:sp.half));
const old=()=>new THREE.Vector3(bx,by+sp.half*0.10,sgn*sp.half*0.30);
if(bel)bel.leadTo(braceSegs,from,bu,sgn,'brace',sp.mast,old);
else braceSegs.push([from,old()]);
}
});
const st=ropeMesh(staySegs,0.020+B*0.0009,ropeMat);
if(st)group.add(tag(st,'stay'));
const br=ropeMesh(braceSegs,0.010+B*0.0004,ropeMat);
if(br){
const bl=bel?bel.belayed.filter(b=>b.part==='brace'):null;
if(bl)br.userData.belays=bl;
group.add(tag(br,'brace',null,bl&&bl.length?PARTS.brace.what+
` Made fast to ${bl.length === 1 ? 'a belaying pin' : bl.length + ' belaying pins'} on the pin rail`+
`${bl.some(b => b.lead !== 'direct') ? ', led over the cap' : ''}; each fall is coiled on its pin (r278).`:null));
}
}
function linerHouse(S){
const n=S.decks||0;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const base=H.deck(0.5),dh=S.deckM||Math.min(B*0.105,3.0),inset=B*0.055;
const[hA,hB]=(S.houseAt&&S.houseAt.length===2)?S.houseAt:[0.10,0.90];
const crest=(S.houseCrest&&S.houseCrest.length===2)?S.houseCrest
:[hA+0.024*(n-1) / n,hB-0.14*(n-1) / n];
const mkPin=(edge,first,last,rec)=>{
const pin={0:first,[n-1]:last};
for(const k in(rec||{})){
const ti=+k;
if(ti>0&&ti<n-1)pin[ti]=rec[k];
}
const idx=Object.keys(pin).map(Number).sort((a,b)=>a-b);
return i=>{
if(pin[i]!==undefined)return pin[i];
let lo=idx[0],hi=idx[idx.length-1];
for(const q of idx)if(q<i)lo=q;
for(let j=idx.length-1;j>=0;j--)if(idx[j]>i)hi=idx[j];
return pin[lo]+(pin[hi]-pin[lo])*(i-lo) / (hi-lo);
};
};
const aftAt=mkPin('aft',hB,crest[1],S.tierAftU);
const foreAt=mkPin('fore',hA,crest[0],S.tierForeU);
const floorY=i=>(i>=n)?(S.houseTopM!==undefined?S.houseTopM:base+dh*n)
:(i<=0)?base
:(S.tierFloorsM&&S.tierFloorsM[i-1]!==undefined)?S.tierFloorsM[i-1]
:base+dh*i;
const tiers=[];
const ns=S.shellTiers||0;
const recessTier=(S.boatsRecessed&&S.boats)?ns:-1;
const taper=S.houseTaper!==undefined?S.houseTaper:0.16;
const qAtX=(x)=>{
if(x<=-0.5*L+H.rake(0))return 0;
if(x>=0.5*L+H.rake(1))return 1;
let lo=0,hi=1;
for(let it=0;it<32;it++){
const q=(lo+hi) / 2;
if((q-0.5)*L+H.rake(q)<x)lo=q;else hi=q;
}
return(lo+hi) / 2;
};
for(let i=0;i<n;i++){
const shell=i<ns;
const wid=shell?B:B*(1-taper*(0.5+i / n));
const ins=shell?B*0.015:(taper<0.06?B*0.015:inset);
const f=n>1?i / (n-1):0;
const uA=foreAt(i),uB=aftAt(i);
const half=(u)=>{
const uu=qAtX((u-0.5)*L);
return Math.max(B*0.06,Math.min(wid / 2,
Math.abs(surfacePoint(S,H,uu,1.0)[2])-ins));
};
const uAHead=S.houseRamp
?(i<n-1?foreAt(i+1)
:Math.min(uA+(n>1?uA-foreAt(n-2):0.02),
uA+(uB-uA)*0.45))
:undefined;
const wr=S.tierWings?S.tierWings[i]:undefined;
const rr=S.tierRound?S.tierRound[i]:undefined;
const wingUi=(wr&&wr.aftU>uB+1e-6)?wr.aftU:undefined;
const pitchU=((S.tierBands&&S.tierBands.pitchM)||2.6) / L;
const rrOK=rr&&rr.sagittaM>0.01&&
uB+rr.sagittaM / L<
(wingUi!==undefined?wingUi:(i?tiers[i-1].uB:uB))-pitchU;
tiers.push({uA,uB,uAHead,y0:floorY(i),y1:floorY(i+1),half,shell,
recess:i===recessTier,
wingU:wingUi,
wingDepth:wr?wr.depthM:undefined,
roundM:rrOK?rr.sagittaM:undefined});
}
return{n,base,dh,top:floorY(n),tiers,
recorded:!!(S.houseAt&&S.houseAt.length===2)};
}
function buildSuperstructure(S,group,hullMat){
const n=S.decks||0;
if(!n)return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const white=new THREE.MeshStandardMaterial({color:0xe4e2dc,roughness:0.60});
const g=new THREE.Group();
const T=linerHouse(S);
const cover=deckCovering(S);
const roofsLaid=!!(S.deck&&S.deck.roofs);
const roofsBareTop=!!(S.deck&&S.deck.roofs==='terraces');
const roofDeckMat=(hullMat&&roofsLaid&&cover.recorded&&cover.mode===1)
?new ShipMaterial({
vertexShader:SHADERS['DECK_VERT.vert'],fragmentShader:SHADERS['DECK_FRAG.frag'],
uniforms:{ ...SHIP_LIGHT,
uCol:{value:new THREE.Color(cover.col)},
uMode:{value:cover.mode},
uPlankW:{value:cover.plankW||1},
uButtL:{value:cover.buttL||1}}})
:null;
const paneW=B*0.075;
const face=new THREE.Color(0xe4e2dc);
const glass=new THREE.Color(0x6d7a86);
const wallMat=new THREE.MeshStandardMaterial({
vertexColors:true,roughness:0.60,side:THREE.DoubleSide});
const plateMat=new THREE.MeshStandardMaterial({
color:0xe4e2dc,roughness:0.60,side:THREE.DoubleSide});
const wallLoft=(path,y0,y1,rows,band,pw,mulFrac,faceCol,glassSpec,shear,grp)=>{
const tp=[],tc=[],ti=[];
const R=rows.length;
const fc=faceCol||face;
let s=0;
for(let k=0;k<path.length;k++){
if(k)s+=Math.hypot(path[k].x-path[k-1].x,path[k].z-path[k-1].z);
const frac=((s / pw)%1+1)%1;
const isMul=frac<mulFrac;
for(const rf of rows){
const inBand=rf>band[0]&&rf<band[1];
let glazed=!isMul;
if(grp){
const uu=(path[k].x+(shear?shear(path[k],rf):0)) / grp.L+0.5;
glazed=false;
for(const gr of grp.groups){
const relM=(uu-gr[0])*grp.L;
const spanM=(gr[1]-gr[0])*grp.L;
if(relM>2e-4&&relM<spanM-2e-4){
const p=gr[2]||0;
glazed=!p||relM%p<=p*(1-(gr[3]||0))+1e-3;
break;
}
}
}
const c=(inBand&&glazed)
?(glassSpec
?glassSpec.lo.clone().lerp(glassSpec.hi,
(rf-band[0]) / Math.max(0.001,band[1]-band[0]))
:glass)
:fc;
tp.push(path[k].x+(shear?shear(path[k],rf):0),
y0+rf*(y1-y0),path[k].z);
tc.push(c.r,c.g,c.b);
}
}
for(let k=0;k+1<path.length;k++)
for(let r=0;r+1<R;r++){
const a=k*R+r,b=(k+1)*R+r;
ti.push(a,b,a+1,a+1,b,b+1);
}
const gg=new THREE.BufferGeometry();
gg.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));
gg.setAttribute('color',new THREE.Float32BufferAttribute(tc,3));
gg.setIndex(ti);gg.computeVertexNormals();
return new THREE.Mesh(gg,wallMat);
};
const capPts=(t,h,st)=>{
const xF=(t.uB-0.5)*L;
const s=t.roundM||0;
const N=Math.max(6,Math.round(2*h / st));
const out=[];
if(s>0.01&&s<h*0.9){
const R=(h*h+s*s) / (2*s);
const xc=xF+s-R;
for(let k=1;k<=N;k++){
const z=h-2*h*k / N;
out.push({x:xc+Math.sqrt(Math.max(0,R*R-z*z)),z});
}
}else{
for(let k=1;k<=N;k++)out.push({x:xF,z:h-2*h*k / N});
}
return out;
};
const perim=(t,step)=>{
const st=step||paneW*0.5;
const pts=[];
if(t.wingU!==undefined){
const dep=t.wingDepth||B*0.1;
const inz=(u)=>Math.max(B*0.04,t.half(u)-dep);
const chU=Math.min((S.tierBands&&S.tierBands.pitchM)||paneW*2,
(t.wingU-t.uB)*L*0.6) / L;
const leg=(u0,u1,zf)=>{
const N=Math.max(8,Math.round(Math.abs(u1-u0)*L / st));
for(let k=pts.length?1:0;k<=N;k++){
const u=u0+(u1-u0)*k / N;
pts.push({x:(u-0.5)*L,z:zf(u)});
}
};
leg(t.uA,t.wingU,u=>t.half(u));
pts.push({x:(t.wingU-chU-0.5)*L,z:inz(t.wingU-chU)});
leg(t.wingU-chU,t.uB,u=>inz(u));
for(const q of capPts(t,inz(t.uB),st))pts.push(q);
leg(t.uB,t.wingU-chU,u=>-inz(u));
pts.push({x:(t.wingU-0.5)*L,z:-t.half(t.wingU)});
leg(t.wingU,t.uA,u=>-t.half(u));
const hf=t.half(t.uA),NF=Math.max(6,Math.round(2*hf / st));
for(let k=1;k<=NF;k++)
pts.push({x:(t.uA-0.5)*L,z:-hf+2*hf*k / NF});
return pts;
}
const NU=Math.max(60,Math.round((t.uB-t.uA)*L / st));
for(let k=0;k<=NU;k++){
const u=t.uA+(t.uB-t.uA)*k / NU;
pts.push({x:(u-0.5)*L,z:t.half(u)});
}
for(const q of capPts(t,t.half(t.uB),st))pts.push(q);
for(let k=1;k<=NU;k++){
const u=t.uB-(t.uB-t.uA)*k / NU;
pts.push({x:(u-0.5)*L,z:-t.half(u)});
}
const hf=t.half(t.uA),NF=Math.max(6,Math.round(2*hf / st));
for(let k=1;k<=NF;k++)
pts.push({x:(t.uA-0.5)*L,z:-hf+2*hf*k / NF});
return pts;
};
const snapBand=(pts,pitch,pierFrac)=>{
if(!pitch||pitch<=0)return pts;
const eps=0.001;
const out=[pts[0]];
let s=0;
for(let k=1;k<pts.length;k++){
const a=pts[k-1],b=pts[k];
const seg=Math.hypot(b.x-a.x,b.z-a.z);
if(seg>1e-9){
const n0=Math.floor(s / pitch);
for(let n=n0;n<=Math.floor((s+seg) / pitch)+1;n++){
for(const f of[0,pierFrac]){
const sb=(n+f)*pitch;
if(sb<=s+eps||sb>=s+seg-eps)continue;
for(const d of[-eps,+eps]){
const t2=(sb+d-s) / seg;
out.push({x:a.x+(b.x-a.x)*t2,z:a.z+(b.z-a.z)*t2});
}
}
}
s+=seg;
}
out.push(b);
}
return out;
};
const snapGroupsX=(pts,groups,spanL)=>{
const edges=[];
for(const gr of groups){
const x0=(gr[0]-0.5)*spanL,x1=(gr[1]-0.5)*spanL;
edges.push(x0,x1);
const pitch=gr[2]||0;
if(pitch>0){
const light=pitch*(1-(gr[3]||0));
const span=(gr[1]-gr[0])*spanL;
for(let sM=0;sM<=span;sM+=pitch){
if(sM>0)edges.push(x0+sM);
if(sM+light<span)edges.push(x0+sM+light);
}
}
}
const eps=0.001,out=[pts[0]];
for(let k=1;k<pts.length;k++){
const a=pts[k-1],b=pts[k];
const dx=b.x-a.x;
if(Math.abs(dx)>1e-9){
const cross=edges
.map(xe=>(xe-a.x) / dx)
.filter(t2=>t2>1e-6&&t2<1-1e-6)
.sort((p,q)=>p-q);
for(const t2 of cross){
for(const d of[-eps,+eps]){
const tt=t2+d / Math.abs(dx);
if(tt<=0||tt>=1)continue;
out.push({x:a.x+dx*tt,z:a.z+(b.z-a.z)*tt});
}
}
}
out.push(b);
}
return out;
};
const roofPlate=(t,y,bare)=>{
const pts=perim(t);
const sh=new THREE.Shape();
sh.moveTo(pts[0].x,pts[0].z);
for(let k=1;k<pts.length;k++)sh.lineTo(pts[k].x,pts[k].z);
const gg=new THREE.ShapeGeometry(sh);
gg.rotateX(Math.PI / 2);
gg.translate(0,y,0);
if(roofDeckMat&&!bare){
const ix=gg.getIndex().array;
for(let k=0;k+2<ix.length;k+=3){
const t2=ix[k+1];ix[k+1]=ix[k+2];ix[k+2]=t2;
}
const na=gg.getAttribute('normal');
for(let k=0;k<na.count;k++)na.setXYZ(k,0,1,0);
return tag(new THREE.Mesh(gg,roofDeckMat),'superstructure',
cover.name.replace('Weather deck','House deck'),cover.what);
}
return new THREE.Mesh(gg,plateMat);
};
const up=new THREE.Vector3(0,1,0);
const railRun=(pts,y)=>{
const step=B*0.22,Q=[];
let acc=0;
Q.push(pts[0]);
for(let k=1;k<pts.length;k++){
acc+=Math.hypot(pts[k].x-pts[k-1].x,pts[k].z-pts[k-1].z);
if(acc>=step||k===pts.length-1){Q.push(pts[k]);acc=0;}
}
const dh=T.dh;
for(const q of Q){
const st=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.004,B*0.004,dh*0.30,5),white);
st.position.set(q.x,y+dh*0.15,q.z);
g.add(st);
}
for(let k=0;k+1<Q.length;k++){
const a=Q[k],b=Q[k+1];
const len=Math.hypot(b.x-a.x,b.z-a.z);
if(len<0.01)continue;
const dir=new THREE.Vector3(b.x-a.x,0,b.z-a.z).normalize();
for(const h of[0.10,0.20,0.30]){
const bar=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.0035,B*0.0035,len,5),white);
bar.position.set((a.x+b.x) / 2,y+dh*h,(a.z+b.z) / 2);
bar.quaternion.setFromUnitVectors(up,dir);
g.add(bar);
}
}
};
const screen=S.fantailScreen;
const glassMat=screen?new THREE.MeshStandardMaterial({
color:0xaebfca,roughness:0.22,metalness:0.08,
transparent:true,opacity:0.42,depthWrite:false,
side:THREE.DoubleSide}):null;
const screenRailMat=screen?new THREE.MeshStandardMaterial({
color:0x4a3826,roughness:0.55}):null;
const windscreen=(pts,y)=>{
const hM=screen.hM,lean=Math.tan(screen.leanDeg*Math.PI / 180)*hM;
const off=pts.map((p,k)=>{
const a=pts[Math.max(0,k-1)],b=pts[Math.min(pts.length-1,k+1)];
let nx=-(b.z-a.z),nz=b.x-a.x;
const nl=Math.hypot(nx,nz)||1;
return{x:nx / nl*lean,z:nz / nl*lean};
});
const sp=[],si=[];
for(let k=0;k<pts.length;k++)
sp.push(pts[k].x,y,pts[k].z,
pts[k].x+off[k].x,y+hM,pts[k].z+off[k].z);
for(let k=0;k+1<pts.length;k++)
si.push(2*k,2*k+2,2*k+1,2*k+1,2*k+2,2*k+3);
const sg=new THREE.BufferGeometry();
sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
sg.setIndex(si);sg.computeVertexNormals();
const strip=new THREE.Mesh(sg,glassMat);
strip.name='fantailScreen';
g.add(strip);
const post=k=>{
const d=new THREE.Vector3(off[k].x,hM,off[k].z);
const len=d.length();
const st2=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.003,B*0.003,len,5),white);
st2.position.set(pts[k].x+off[k].x / 2,y+hM / 2,pts[k].z+off[k].z / 2);
st2.quaternion.setFromUnitVectors(up,d.normalize());
g.add(st2);
};
let acc=0;
post(0);
for(let k=1;k<pts.length;k++){
acc+=Math.hypot(pts[k].x-pts[k-1].x,pts[k].z-pts[k-1].z);
if(acc>=2.0||k===pts.length-1){post(k);acc=0;}
}
for(let k=0;k+1<pts.length;k++){
const ax=pts[k].x+off[k].x,az=pts[k].z+off[k].z;
const bx=pts[k+1].x+off[k+1].x,bz=pts[k+1].z+off[k+1].z;
const len=Math.hypot(bx-ax,bz-az);
if(len<0.01)continue;
const dir=new THREE.Vector3(bx-ax,0,bz-az).normalize();
const bar=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.0045,B*0.0045,len,6),screenRailMat);
bar.position.set((ax+bx) / 2,y+hM,(az+bz) / 2);
bar.quaternion.setFromUnitVectors(up,dir);
g.add(bar);
}
};
const rows=[0.0,0.46,0.475,0.665,0.68,1.0];
const shellCol=new THREE.Color(S.shellTopside||S.topside||'#3a3a3c');
const recessCol=new THREE.Color(0x24272b);
const TB=S.tierBands;
const SB=S.shellBands;
for(let i=0;i<T.n;i++){
const t=T.tiers[i];
const bandRec=(TB&&!t.recess&&i>=TB.from&&i<=TB.to)?TB
:((SB&&t.shell&&!t.recess)?SB:null);
const xF=(t.uA-0.5)*L;
const rampShear=t.uAHead!==undefined
?(pt,rf)=>(Math.abs(pt.x-xF)<1e-6?rf*(t.uAHead-t.uA)*L:0)
:null;
const tCeil=t.uAHead!==undefined
?{uA:t.uAHead,uB:t.uB,half:t.half,
wingU:t.wingU,wingDepth:t.wingDepth,roundM:t.roundM}:t;
if(bandRec){
const lo=new THREE.Color(bandRec.kind==='balcony'?0x20262b:0x272e35);
const hi=new THREE.Color(bandRec.kind==='balcony'?0x424c54:0x4a545d);
const bm=bandRec.bandsM?bandRec.bandsM[i]:null;
const tierH=t.y1-t.y0;
const bBot=bm?Math.max(0.02,(bm[0]-t.y0) / tierH):bandRec.bot;
const bTop=bm?Math.min(0.98,(bm[1]-t.y0) / tierH):bandRec.top;
const bRows=[0.0,bBot,bBot+0.02,bTop-0.02,bTop,1.0];
const pf=bandRec.pierFrac!==undefined?bandRec.pierFrac:0.16;
const pitch=bandRec.pitchM||paneW;
const bStep=Math.max(0.6,pitch*0.5);
const grpList=bandRec.groups?bandRec.groups[i]:null;
if(grpList){
g.add(wallLoft(snapGroupsX(perim(t,bStep),grpList,L),t.y0,t.y1,bRows,
[bBot,bTop],pitch,pf,
t.shell?shellCol:null,{lo,hi},rampShear,
{L,groups:grpList}));
}else{
g.add(wallLoft(snapBand(perim(t,bStep),pitch,pf),t.y0,t.y1,bRows,
[bBot,bTop],pitch,pf,
t.shell?shellCol:null,{lo,hi},rampShear));
}
}else{
g.add(wallLoft(perim(t),t.y0,t.y1,rows,t.recess?[2,3]:[0.46,0.68],paneW,0.52,
t.recess?recessCol:(t.shell?shellCol:null),null,rampShear));
}
g.add(roofPlate(tCeil,t.y1,roofsBareTop&&i===T.n-1));
if(i===T.n-1){
railRun(perim(tCeil),t.y1);
}else{
const tAbove=T.tiers[i+1];
const promPath=(uEnd,uStart,capAt)=>{
const pr=[];
const NP=Math.max(4,Math.round(Math.abs(uStart-uEnd)*L / (paneW*0.5)));
for(let k=0;k<=NP;k++){
const u=uEnd+(uStart-uEnd)*k / NP;
pr.push({x:(u-0.5)*L,z:t.half(u)});
}
if(t.roundM!==undefined&&capAt===t.uB){
for(const q of capPts(t,t.half(capAt),paneW*0.5))pr.push(q);
}else{
pr.push({x:(capAt-0.5)*L,z:-t.half(capAt)});
}
for(let k=NP;k>=0;k--){
const u=uEnd+(uStart-uEnd)*k / NP;
pr.push({x:(u-0.5)*L,z:-t.half(u)});
}
return pr;
};
const promenade=(uEnd,uStart,capAt)=>railRun(promPath(uEnd,uStart,capAt),t.y1);
const aStart=tAbove.wingU!==undefined?tAbove.wingU:tAbove.uB;
if(t.wingU!==undefined){
if(t.wingU>aStart+0.012){
const dep=t.wingDepth||B*0.1;
const inz=(u)=>Math.max(B*0.04,t.half(u)-dep);
const chU=Math.min((S.tierBands&&S.tierBands.pitchM)||paneW*2,
(t.wingU-t.uB)*L*0.6) / L;
const wp=[];
const wleg=(u0,u1,zf)=>{
const N=Math.max(4,Math.round(Math.abs(u1-u0)*L / (paneW*0.5)));
for(let k=wp.length?1:0;k<=N;k++){
const u=u0+(u1-u0)*k / N;
wp.push({x:(u-0.5)*L,z:zf(u)});
}
};
wleg(aStart,t.wingU,u=>t.half(u));
wp.push({x:(t.wingU-chU-0.5)*L,z:inz(t.wingU-chU)});
wleg(t.wingU-chU,Math.max(t.uB,aStart),u=>inz(u));
const capAt=Math.max(t.uB,aStart),hn=inz(capAt);
if(t.roundM!==undefined&&capAt===t.uB){
for(const q of capPts(t,hn,paneW*0.5))wp.push(q);
}else{
wp.push({x:(capAt-0.5)*L,z:-hn});
}
wleg(Math.max(t.uB,aStart),t.wingU-chU,u=>-inz(u));
wp.push({x:(t.wingU-0.5)*L,z:-t.half(t.wingU)});
wleg(t.wingU,aStart,u=>-t.half(u));
railRun(wp,t.y1);
}
}else if(t.uB>aStart+0.012){
if(screen&&screen.tier===i)windscreen(promPath(aStart,t.uB,t.uB),t.y1);
else promenade(aStart,t.uB,t.uB);
}
const fFront=t.uAHead!==undefined?t.uAHead:t.uA;
if(fFront<tAbove.uA-0.012)promenade(tAbove.uA,fFront,fFront);
}
}
const livery=S.sternLivery;
const shellsN=T.tiers.filter(t=>t.shell).length;
if(livery&&livery.strakes>0&&shellsN>0){
const kL=Math.min(livery.strakes,shellsN);
const topY=T.tiers[kL-1].y1;
const t0=T.tiers[0];
const xTip=(t0.uB-0.5)*L;
const xKnee=Math.max((livery.fromU-0.5)*L,(t0.uA-0.5)*L+1);
const yAt=x=>T.base+(topY-T.base)*
Math.min(1,Math.max(0,(x-xKnee) / Math.max(1e-6,xTip-xKnee)));
const liveryCol=new THREE.Color(S.topside||'#1d1d1f');
for(let i=0;i<kL;i++){
const t=T.tiers[i];
const xA=xKnee+(t.y0-T.base) / Math.max(1e-6,topY-T.base)*(xTip-xKnee);
const uA=Math.max(t.uA,xA / L+0.5),uB=t.uB;
if(uB-uA<1e-4)continue;
const pts=[];
const NU=Math.max(12,Math.round((uB-uA)*L));
for(let q=0;q<=NU;q++){
const u=uA+(uB-uA)*q / NU;
pts.push({x:(u-0.5)*L,z:t.half(u)});
}
const hb=t.half(uB),NB=Math.max(8,Math.round(2*hb));
for(let q=1;q<=NB;q++)
pts.push({x:(uB-0.5)*L,z:hb-2*hb*q / NB});
for(let q=1;q<=NU;q++){
const u=uB-(uB-uA)*q / NU;
pts.push({x:(u-0.5)*L,z:-t.half(u)});
}
const sp=[],sc=[],si=[];
for(let q=0;q<pts.length;q++){
const a=pts[Math.max(0,q-1)],b=pts[Math.min(pts.length-1,q+1)];
let nx=-(b.z-a.z),nz=b.x-a.x;
const nl=Math.hypot(nx,nz)||1;
nx=nx / nl*0.03;nz=nz / nl*0.03;
const yTop=Math.min(t.y1,yAt(pts[q].x));
sp.push(pts[q].x+nx,t.y0,pts[q].z+nz,
pts[q].x+nx,yTop,pts[q].z+nz);
sc.push(liveryCol.r,liveryCol.g,liveryCol.b,
liveryCol.r,liveryCol.g,liveryCol.b);
}
for(let q=0;q+1<pts.length;q++)
si.push(2*q,2*q+2,2*q+1,2*q+1,2*q+2,2*q+3);
const sg=new THREE.BufferGeometry();
sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
sg.setAttribute('color',new THREE.Float32BufferAttribute(sc,3));
sg.setIndex(si);sg.computeVertexNormals();
const strip=new THREE.Mesh(sg,wallMat);
strip.name='sternLivery';
g.add(strip);
}
}
const top=T.tiers[T.n-1];
if(S.cluster&&S.cluster.blockU){group.add(tag(g,'superstructure'));return;}
const bg=new THREE.Group();
const uW0=top.uA+0.004;
const uW1=Math.min(top.uB,uW0+(S.bridgeM?S.bridgeM / L:0.030));
const whHalf=Math.min(B*(S.bridgeHalf||0.27),top.half(uW0)-B*0.01);
const whT={
uA:uW0,uB:uW1,half:()=>whHalf,
};
const whH=T.dh*0.92;
bg.add(wallLoft(perim(whT),T.top,T.top+whH,
[0.0,0.30,0.33,0.82,0.85,1.0],[0.30,0.85],paneW*1.5,0.30));
bg.add(roofPlate(whT,T.top+whH,roofsBareTop));
const wingBeam=S.bridgeBeamM||0;
for(const sgn of[-1,1]){
const uMid=(uW0+uW1) / 2;
const hullHalf=wingBeam?wingBeam / 2
:Math.abs(surfacePoint(S,H,uMid,1.0)[2]);
if(hullHalf>whHalf+B*0.02){
const wing=new THREE.Mesh(
new THREE.BoxGeometry((uW1-uW0)*L,T.dh*0.06,hullHalf-whHalf),plateMat);
wing.position.set((uMid-0.5)*L,T.top+T.dh*0.03,sgn*(whHalf+hullHalf) / 2);
bg.add(wing);
const wx0=(uW0-0.5)*L,wx1=(uW1-0.5)*L;
const wpts=[{x:wx0,z:sgn*whHalf},{x:wx0,z:sgn*hullHalf},
{x:wx1,z:sgn*hullHalf},{x:wx1,z:sgn*whHalf}];
if(wingBeam>0){
const par=new THREE.Mesh(
new THREE.BoxGeometry((uW1-uW0)*L,T.dh*0.34,B*0.012),plateMat);
par.position.set((uMid-0.5)*L,T.top+T.dh*0.23,sgn*hullHalf);
bg.add(par);
const end=new THREE.Mesh(
new THREE.BoxGeometry(B*0.012,T.dh*0.34,hullHalf-whHalf),plateMat);
end.position.set((uW0-0.5)*L,T.top+T.dh*0.23,sgn*(whHalf+hullHalf) / 2);
bg.add(end);
}else{
railRun(wpts,T.top+T.dh*0.06);
}
}
}
const bTag=tag(bg,'bridge','Navigating bridge');
bTag.userData.part.what=
'The ship is conned from here: a wheelhouse at the forward end of the boat deck, more '
+'glass than wall, with wings running out to — and on a modern ship past — her sides, '
+'because a beam this wide is brought alongside a pier by an officer standing at its '
+'very edge, watching the plating go home.';
g.add(bTag);
const works=S.topWorks||[];
if(works.length){
const wg=new THREE.Group();
const dark=new THREE.MeshStandardMaterial({color:0x24272b,roughness:0.62,metalness:0.30});
for(const w of works){
const uM=(w.u0+w.u1) / 2;
const len=Math.max(1,(w.u1-w.u0)*L);
const half=Math.max(B*0.05,top.half(uM)*(w.half!==undefined?w.half:0.55));
const x=(uM-0.5)*L,h=w.hM;
if(w.kind==='dome'){
const d=new THREE.Mesh(
new THREE.SphereGeometry(Math.min(h,len / 2),16,10,0,Math.PI*2,0,Math.PI / 2),
plateMat);
d.position.set(x,T.top,0);
wg.add(tag(d,'bridge','Radome',
'A radar scanner under a weatherproof shell. She carries more than one because a '
+'single set blind astern of her own funnel is no use in the Western Approaches.'));
}else if(w.kind==='uptake'){
const c=new THREE.Mesh(
new THREE.CylinderGeometry(len*0.34,len*0.40,h,14),dark);
c.position.set(x,T.top+h / 2,0);
wg.add(tag(c,'funnel','Gas turbine uptake',
'The gas turbines do not sit in the machinery spaces at all — they are in a housing '
+'abaft the funnel, because their intake and exhaust are too big to trunk that far '
+'down through a passenger ship.'));
}else{
const wt={uA:w.u0,uB:w.u1,half:()=>half};
const band=w.kind==='casing'?null:[0.34,0.80];
wg.add(wallLoft(perim(wt,Math.max(0.6,paneW*0.5)),T.top,T.top+h,
band?[0.0,band[0],band[0]+0.03,band[1]-0.03,band[1],1.0]
:[0.0,0.5,1.0],
band||[2,3],paneW*1.3,0.42));
wg.add(roofPlate(wt,T.top+h,roofsBareTop));
}
}
const wTag=tag(wg,'superstructure','Deck works');
wTag.userData.part.what=
'What stands on the open top deck: machinery casings, the funnel housing, radar, and '
+'the deckhouses over the public rooms. Their positions and heights are read off a '
+'scale profile of the ship, one structure at a time.';
g.add(wTag);
}
if(S.funnels&&!(S.year>=1950)){
const cowl=new THREE.MeshStandardMaterial({color:0xb8483a,roughness:0.55,metalness:0.15});
const fst=drawnFunnelStations(S);
const caseR=S.beam*0.115*1.34;
for(const f of[0.16,0.30,0.44,0.58,0.72,0.86]){
const u=top.uA+f*(top.uB-top.uA);
if(fst.some(uf=>Math.abs(u-uf)*L<caseR+B*0.06))continue;
for(const side of[-1,1]){
const z=side*top.half(u)*0.62;
const stem=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.017,B*0.019,B*0.15,10),white);
stem.position.set((u-0.5)*L,T.top+B*0.075,z);
g.add(tag(stem,'vent','Cowl ventilator'));
const bell=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.038,B*0.017,B*0.055,12,1,true),cowl);
bell.position.set((u-0.5)*L,T.top+B*0.165,z);
bell.rotation.z=side*0.55;
g.add(tag(bell,'vent','Cowl ventilator',
'Turned into the wind to drive air below. With a coal-fired boiler room, a galley and several hundred people under the deck and no mechanical ventilation at all, a ship needed a great many of them.'));
}
}
}
group.add(tag(g,'superstructure'));
}
function carriageMat(S,fallback){
const red=S.gunCarriage&&S.gunCarriage.paint==='red';
return red?new THREE.MeshStandardMaterial({color:0x7a3226,roughness:0.72})
:new THREE.MeshStandardMaterial({color:0x54402a,roughness:0.78});
}
function gunCarriage(x,yDeck,yAxis,zFace,sgn,len,r,mat,riseAt=()=>0){
const T=GUN_BARREL.t,c=r / (0.5+T.vent / 14);
const D=c*20 / 21;
const pr=gunBarrelProfile(len,r);
const Rb=Math.max(...pr.pts.map(p=>p[0]));
const R2=(0.5+T.r2end / 14+GUN_BARREL.rise)*c;
const sD=len*2 / 3,sT=sD-len*3 / 7,sR=sD+GUN_BARREL.cascabel*c;
const slope=(Rb-R2) / (sD-sT),half=s=>R2+slope*(s-sT),wC=c;
const yTop=yAxis+0.00635,hF0=4.5*D,RFmin=D;
const riseF=riseAt(sT-0.5*c),riseH=riseAt(sD);
let RF=yTop-hF0-yDeck-riseF,hF=hF0;
if(RF<RFmin){RF=RFmin;hF=yTop-yDeck-riseF-RF;}
const hR=hF / 2,RH=RF*3.5 / 4;
const y0=yTop-hF-yDeck;
const sAF=sT-0.5*c,sAH=sD,sF=sAF-RF,axB=0.3048;
const hAF=1.75*D;
const parts=[],M=new THREE.Matrix4();
const put=(geo,lx,ly,ls)=>{
geo.applyMatrix4(M.makeTranslation(lx,ly,ls));parts.push(geo);};
const sMid=(sF+sR) / 2,q=Math.min(D,hF / 3),yT=y0+hF;
for(const side of[-1,1]){
const sh=new THREE.Shape();
sh.moveTo(sF,y0);sh.lineTo(sF,yT-q);
for(let k=1;k<=6;k++){const a=Math.PI / 2*k / 6;sh.lineTo(sF+q-q*Math.cos(a),yT-q+q*Math.sin(a));}
sh.lineTo(sMid,yT);
for(let k=1;k<=4;k++){
const yk=yT-(hF-hR)*k / 4;
sh.lineTo(sMid+(sR-sMid)*(k-1) / 4,yk);sh.lineTo(sMid+(sR-sMid)*k / 4,yk);
}
sh.lineTo(sR,y0);
const h0=sAH-axB / 2,h1=sAF+axB / 2,dep=0.5*D;
sh.lineTo(h0,y0);
for(let k=1;k<12;k++){const t=k / 12;sh.lineTo(h0+(h1-h0)*t,y0+dep*Math.sin(Math.PI*t));}
sh.lineTo(h1,y0);sh.lineTo(sF,y0);
const geo=new THREE.ExtrudeGeometry(sh,{depth:wC,bevelEnabled:false});
geo.applyMatrix4(M.makeRotationY(-Math.PI / 2));
geo.applyMatrix4(M.makeTranslation(side>0?R2+wC:-R2,0,0));
const k=side*slope;
geo.applyMatrix4(new THREE.Matrix4().set(1,0,k,-k*sT,0,1,0,0,0,0,1,0,0,0,0,1));
parts.push(geo);
}
const armOut=s=>half(s)+wC+0.012+wC;
put(new THREE.BoxGeometry(2*(half(sAF)+wC),hAF,axB),0,y0,sAF);
const hindTop=y0+0.625*D,hindBot=riseH+RH-0.625*D;
put(new THREE.BoxGeometry(2*(half(sAH)+wC),hindTop-hindBot,axB),0,(hindTop+hindBot) / 2,sAH);
for(const[R,sA,up]of[[RF,sAF,riseF],[RH,sAH,riseH]]){
const arm=new THREE.CylinderGeometry(D / 2,D / 2,2*armOut(sA)+0.03,10);
arm.applyMatrix4(M.makeRotationZ(Math.PI / 2));put(arm,0,R+up,sA);
for(const side of[-1,1]){
const t=new THREE.CylinderGeometry(R,R,wC,16);
t.applyMatrix4(M.makeRotationZ(Math.PI / 2));
put(t,side*(half(sA)+wC+0.012+wC / 2),R+up,sA);
}
}
put(new THREE.BoxGeometry(2*half(sAF),2*D,D),0,y0+hF / 2,sAF);
const yBed=hindTop+0.4*c,sBed0=sT+0.1;
put(new THREE.BoxGeometry(2*half(sBed0),0.8*c,sR-sBed0-0.05),0,yBed,(sR+sBed0-0.05) / 2);
const sB=len*2 / 3-0.12;
let rB=0;
for(let k=0;k<=16;k++)rB=Math.max(rB,gunBarrelRadiusAt(len,r,len*2 / 3-(Math.min(sR-0.17,sB)-0.16+0.32*k / 16)));
const qH=Math.max(0.02,(yAxis-yDeck)-rB-(yBed+0.4*c));
put(new THREE.BoxGeometry(1.6*R2,qH,0.32),0,yBed+0.4*c+qH / 2,Math.min(sR-0.17,sB));
const tr=new THREE.CylinderGeometry(0.5*c,0.5*c,2*(half(sT)+wC)+0.04,12);
tr.applyMatrix4(M.makeRotationZ(Math.PI / 2));
put(tr,0,yAxis-yDeck,sT);
let n=0;const ga=parts.map(g=>{const qq=g.index?g.toNonIndexed():g;qq.computeVertexNormals();n+=qq.attributes.position.count;return qq;});
const pos=new Float32Array(n*3),nor=new Float32Array(n*3);let o=0;
for(const qq of ga){pos.set(qq.attributes.position.array,o*3);nor.set(qq.attributes.normal.array,o*3);o+=qq.attributes.position.count;}
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
geo.applyMatrix4(new THREE.Matrix4().makeScale(-sgn,1,-sgn));
geo.applyMatrix4(new THREE.Matrix4().makeTranslation(x,yDeck,sgn*zFace));
const m=new THREE.Mesh(geo,mat);
m.userData.carriage={x,sgn,yDeck,yAxis,zFace,sF,sR,sT,
sAF,sAH,sMid,len,wC,c,y0,hF,RF,RH,riseF,riseH,outFore:half(sMid)+wC,outHind:half(sAH)+wC,truckOut:armOut(sAF),
muller:{calibre:+c.toFixed(4),shot:+D.toFixed(4),halfFore:+R2.toFixed(4),halfHind:+Rb.toFixed(4),
hFore:+hF.toFixed(4),hRule:+hF0.toFixed(4),truckFore:+RF.toFixed(4),truckHind:+RH.toFixed(4),
truckForeShot:+(2*RF / D).toFixed(2),
contested:Math.abs(hF-hF0)>0.005?`side pieces ${(hF - hF0).toFixed(3)} m off Muller's 4.5 shot: the trucks are held to the 2-shot floor`:null}};
return m;
}
function buildGunGear(group,list,mats){
if(!list.length)return;
const V=(a,b,c)=>new THREE.Vector3(a,b,c),breech=[],fall=[],iron=[],blocks=[],caps=[],read=[];
const ball=new THREE.SphereGeometry(1,8,6),up=V(0,1,0),M=new THREE.Matrix4();
for(const{car,rise,lb,wM,sill,side}of list){
const K=car.userData.carriage,rb=K.c / 6,rt=0.011,R={x:K.x,sgn:K.sgn};
const at=(dx,y,s)=>V(K.x+dx,K.yDeck+y,K.sgn*(K.zFace-s));
const onSide=(dx,y)=>{const[x,z]=side(dx,y),m=Math.abs(side(dx+0.1,y)[1]-z) / 0.1;return V(x,y,K.sgn*(z-0.03*(1+m)));};
const dA=wM / 2+0.34,zA=[-1,1].map(e=>side(e*dA,sill-0.12)[1]);
const deck=(dx,s0,r)=>{const s=Math.max(s0,(K.zFace-zA[dx>0?1:0])*Math.abs(dx) / dA+0.14);return at(dx,rise(s,dx)+r,s);};
const ring=(p,rr,n)=>{const a=V(1,0,0),b=V(0,1,0);for(let i=0;i<n;i++){const q=j=>p.clone().addScaledVector(a,rr*Math.cos(j*2*Math.PI / n)).addScaledVector(b,rr*Math.sin(j*2*Math.PI / n));iron.push([q(i),q(i+1)]);}};
for(const e of[-1,1]){
const A=onSide(e*(wM / 2+0.34),sill-0.12),C=at(e*(K.outFore+0.03+rb),K.y0+0.5*K.hF,K.sMid);
const N=at(e*(0.375*K.c+rb),K.yAxis-K.yDeck,K.sAH+1.02*K.c),N0=at(0,K.yAxis-K.yDeck,K.sAH+1.02*K.c+0.375*K.c*0+rb);
const W=at(e*(K.outHind+0.02+rb),K.y0+0.74*K.hF,K.sAH+0.4*K.c);
const in1=K.len / 3;
const taut=A.distanceTo(V(C.x,C.y,C.z-K.sgn*in1));
const pts=g=>new THREE.CatmullRomCurve3([A,deck(e*(wM / 2+0.36+0.3*g),0.30,rb),deck(e*(K.truckOut+0.12+g),(0.30+K.sMid) / 2,rb),
deck(e*(K.truckOut+0.12+0.3*g),K.sMid,rb),C],false,'centripetal').getPoints(16);
const run=P=>P.slice(1).reduce((q,p,i)=>q+p.distanceTo(P[i]),0);
let g0=0,g1=1.2;for(let i=0;i<20;i++){const m=(g0+g1) / 2;if(run(pts(m))<taut)g0=m;else g1=m;}
let P=pts((g0+g1) / 2);
for(const p of P){const s=K.zFace-K.sgn*p.z;p.y=Math.max(p.y,K.yDeck+rise(s,p.x-K.x)+rb);}
if(run(P)>taut*1.01){const P0=P;let h0=0,h1=1;for(let i=0;i<20;i++){const h=(h0+h1) / 2;P=P0.map((p,j)=>p.clone().lerp(A.clone().lerp(C,j / (P0.length-1)),h));if(run(P)>taut)h0=h;else h1=h;}}
for(let i=0;i+1<P.length;i++)breech.push([P[i],P[i+1]]);
breech.push([C,W],[W,N],[N,N0]);
ring(A,0.06,8);ring(C,0.05,8);iron.push([A,onSide(e*(wM / 2+0.34),sill-0.12).setZ(A.z+K.sgn*0.03)],[C,at(e*(K.outFore-0.02),K.y0+0.5*K.hF,K.sMid)]);
R[e>0?'breechP':'breechN']={drawn:+run(P).toFixed(3),taut:+taut.toFixed(3)};
const sE=K.sMid+0.62*(K.sR-K.sMid),yE=(K.riseH+2*K.RH+K.y0+0.625*K.hF) / 2;
const E=at(e*(K.outHind+0.03),yE,sE),T=onSide(e*(wM / 2+0.18),sill-0.04);
iron.push([E,at(e*(K.outHind-0.03),yE,sE)]);ring(T,0.05,8);iron.push([T,T.clone().setZ(T.z+K.sgn*0.03)]);
const d=T.clone().sub(E),D=d.length();d.divideScalar(D);
const n=V(0,1,0).addScaledVector(d,-d.y).normalize(),b1=E.clone().addScaledVector(d,0.20),b2=T.clone().addScaledVector(d,-0.18);
for(const b of[b1,b2]){const g=ball.clone();g.applyMatrix4(M.makeScale(0.035,0.11,0.06));g.applyMatrix4(M.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up,d)));g.translate(b.x,b.y,b.z);blocks.push(g);}
iron.push([E,b1],[T,b2]);
const parts=lb>=32?3:2;
for(let i=0;i<parts;i++){const o=(i-(parts-1) / 2)*0.05;fall.push([b1.clone().addScaledVector(n,o),b2.clone().addScaledVector(n,o)]);}
const dF=K.truckOut+0.12,sA=K.sMid+0.22,sB=sA+0.7;
let p=deck(e*dF,sA,rt);fall.push([b2,p]);
for(let i=0;i<4;i++){const q=deck(e*(dF+0.055*i),i%2?sA:sB,rt),w=deck(e*(dF+0.055*(i+1)),i%2?sA:sB,rt);fall.push([p,q],[q,w]);p=w;}
const cp=new THREE.CylinderGeometry(0.5*K.c+0.018,0.5*K.c+0.018,0.5*K.wC,8,1,false,0,Math.PI);
cp.applyMatrix4(M.makeRotationZ(Math.PI / 2));const cq=at(e*(K.outFore-K.wC*0.55),K.yAxis-K.yDeck,K.sT);cp.translate(cq.x,cq.y,cq.z);caps.push(cp);
}
read.push(R);
}
const g=new THREE.Group(),ironM=mats.iron||mats.woodDark,hemp=mats.ropeSolid||mats.spar;
const merge=(L,mat)=>{const pos=[],nor=[];for(const q0 of L){const q=q0.toNonIndexed();for(const v of q.attributes.position.array)pos.push(v);for(const v of q.attributes.normal.array)nor.push(v);}
const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));return new THREE.Mesh(q,mat);};
const add=(m,name)=>{m.name=name;g.add(m);};
list.forEach(({car},i)=>{car.userData.gear=read[i];});
const rb=list[0].car.userData.carriage.c / 6;
add(ropeMesh(breech,rb,hemp),'gun-breechings');add(ropeMesh(fall,0.011,hemp),'gun-tackles');
add(ropeMesh(iron,0.011,ironM),'gun-bolts');add(merge(blocks,mats.spar),'gun-blocks');add(merge(caps,ironM),'cap-squares');
group.add(tag(g,'gunGear'));
}
function islandPorts(S,H){
const out=[];
if(!(S.islands&&S.islands.list))return out;
const L=S.lwl,xAt=u=>(u-0.5)*L+H.rake(u);
for(const isl of S.islands.list){
const P=isl.ports;
if(!P||!(P.n>0)||!P.u)continue;
for(let i=0;i<P.n;i++){
let u=P.n>1?P.u[0]+(P.u[1]-P.u[0])*i / (P.n-1):P.u[0];
if(P.betweenDeadeyes)u=portBetweenDeadeyes(S,H,u,xAt);
const sill=H.islandDeck(u)+P.sillM,want=sill+P.hM;
const head=Math.min(want,H.islandTop(u)-(P.capM||0));
const dxdu=(xAt(Math.min(1,u+0.002))-xAt(Math.max(0,u-0.002))) / 0.004;
out.push({island:isl.name,u,sill,head,clipM:Math.max(0,want-head),halfU:P.wM / 2 / dxdu,
half:Math.abs(surfacePoint(S,H,u,1.0)[2])});
}
}
return out;
}
function portBetweenDeadeyes(S,H,u,xAt){
const x=xAt(u);
for(const mk of S.masts||[]){
if(!mk.shrouds||!channelRecordOf(S,mk))continue;
const xs=shroudFeet(S,H,mk,true).xs;
let best=null;
for(let k=0;k+1<xs.length;k++){const m=(xs[k]+xs[k+1]) / 2;if(best===null||Math.abs(m-x)<Math.abs(best-x))best=m;}
if(best===null||Math.abs(best-x)>(xs[1]-xs[0]) / 2+0.01)continue;
let a=0,b=1;for(let i=0;i<40;i++){const m=(a+b) / 2;if(xAt(m)<best)a=m;else b=m;}
return(a+b) / 2;
}
return u;
}
function buildIslands(S,group,hullMat,mats){
const gunMat=mats.iron||mats.woodDark;
if(!(S.islands&&S.islands.list&&S.islands.list.length&&hullMat))return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const steel=hex=>new ShipMaterial({
vertexShader:SHADERS['STEEL_VERT.vert'],fragmentShader:SHADERS['STEEL_FRAG.frag'],
side:THREE.DoubleSide,
uniforms:{ ...SHIP_LIGHT,
uCol:{value:new THREE.Color(hex)}}});
const timberWall=!(S.build==='steel'||S.build==='iron')&&!S.iron&&hullMat.fragmentShader===HULL_FRAG;
const wlV=hullMat.uniforms.uWaterline?hullMat.uniforms.uWaterline.value:0.62;
const wallV=(u,y)=>wlV+(1-wlV)*y / Math.max(0.5,H.sheer(Math.max(0,Math.min(1,u))));
const QP=timberWall?islandPorts(S,H).slice(0,8):[];
function qpUniforms(){
const a=[];
for(let i=0;i<8;i++){
const q=QP[i];
a.push(q?new THREE.Vector4(q.u,q.halfU,wallV(q.u,q.sill),wallV(q.u,q.head)):new THREE.Vector4());
}
return{uQPN:{value:QP.length},uQP:{value:a},
uQPSoft:{value:new THREE.Vector2(0.02 / L,0.02*(1-wlV) / Math.max(0.5,H.sheer(0.5)))}};
}
const wallCol=S.islands.finish
?waleFinish({wale:{finish:S.islands.finish},topside:S.topside}).color
:new THREE.Color(S.topside||'#3a3a3c');
const wallMat=timberWall
?new ShipMaterial({vertexShader:HULL_VERT,fragmentShader:HULL_FRAG,side:THREE.DoubleSide,
uniforms:{ ...hullMat.uniforms,uTopside:{value:wallCol.clone()},uChequer:{value:0},
uHGrpN:{value:0},uCopper:{value:0}, ...qpUniforms()}})
:(()=>{const m=steel('#000000');m.uniforms.uCol.value=wallCol;return m;})();
const wallUV=(u,y)=>[u,wlV+(1-wlV)*y / Math.max(0.5,H.sheer(Math.max(0,Math.min(1,u))))];
const cover=deckCovering(S);
const deckMat=new ShipMaterial({
vertexShader:SHADERS['DECK_VERT.vert'],fragmentShader:SHADERS['DECK_FRAG.frag'],
side:THREE.DoubleSide,
uniforms:{ ...SHIP_LIGHT,
uCol:{value:new THREE.Color(cover.col)},uMode:{value:cover.mode},
uPlankW:{value:cover.plankW||1},uButtL:{value:cover.buttL||1},
uPlankRun:{value:cover.run||0}}});
const halfAt=u=>Math.abs(surfacePoint(S,H,Math.max(0,Math.min(1,u)),1.0)[2]);
const xAt=u=>(u-0.5)*L+H.rake(u);
const shellAt=(u,y)=>{
const uc=Math.max(0,Math.min(1,u));
if(y>=H.sheer(uc))return[xAt(uc),sideOver(S,H,uc,y)];
let a=0,b=1;
for(let i=0;i<24;i++){const m=(a+b) / 2;if(surfacePoint(S,H,uc,m)[1]<y)a=m;else b=m;}
const p=surfacePoint(S,H,uc,(a+b) / 2);
return[p[0],Math.abs(p[2])];
};
const strip=(pts,mat,up,uvs)=>{
const idx=[];
for(let k=0;k+1<pts.length / 6;k++){
const a=k*2,b=a+2;
if(up)idx.push(a,a+1,b,a+1,b+1,b);else idx.push(a,b,a+1,a+1,b,b+1);
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
if(uvs)g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
g.setIndex(idx);g.computeVertexNormals();
return new THREE.Mesh(g,mat);
};
function buildRoundhouse(isl,uP){
const P=isl.poop,u1=isl.u[1],pg=new THREE.Group(),camb=P.roundUpM||0,NW=8,NL=Math.max(6,Math.round((u1-uP)*L / 1.6));
const wood=new THREE.MeshStandardMaterial({color:0x7a5c3a,roughness:0.78,side:THREE.DoubleSide});
const dark=new THREE.MeshStandardMaterial({color:0x3a2a1c,roughness:0.8});
const dp=[],di=[];
const yD=(u,f)=>H.poopDeck(u)+camb*(1-f*f);
for(let k=0;k<=NL;k++){
const t=k / NL,u=uP+1e-5+(u1-uP-1e-5)*(1-(1-t)*(1-t)),[x,h]=shellAt(u,H.poopDeck(u));
for(let j=0;j<=NW;j++){const f=-1+2*j / NW;dp.push(x,yD(u,f),f*h);}
}
for(let k=0;k<NL;k++)for(let j=0;j<NW;j++){const a=k*(NW+1)+j,b=a+NW+1;di.push(a,a+1,b,a+1,b+1,b);}
const dgeo=new THREE.BufferGeometry();
dgeo.setAttribute('position',new THREE.Float32BufferAttribute(dp,3));
dgeo.setIndex(di);dgeo.computeVertexNormals();
const dm=new THREE.Mesh(dgeo,deckMat);
dm.userData.poopDeck={name:P.name,u0:uP,u1,lengthM:P.lengthM};
pg.add(dm);
const xF=xAt(uP),hB=(P.plankM||0.064)+0.02,SET=0.5;
const uB=(()=>{let a=uP,b=u1;for(let i=0;i<40;i++){const m=(a+b) / 2;if(xAt(m)<xF+SET)a=m;else b=m;}return(a+b) / 2;})();
const y0=H.islandDeck(uB)-0.01,hw=sideOver(S,H,uB,yD(uB,0))-0.02,plankW=0.23,nP=Math.max(8,Math.round(2*hw / plankW));
const bp=[],bi=[],bc=[];
for(let i=0;i<nP;i++){
const za=-hw+2*hw*i / nP+0.006,zb=-hw+2*hw*(i+1) / nP-0.006,n=bp.length / 3;
const ya=yD(uB,za / halfAt(uB))-hB,yb=yD(uB,zb / halfAt(uB))-hB,w=0.88+0.24*(((i*7919)%13) / 13);
bp.push(xF+SET,y0,za,xF+SET,y0,zb,xF+SET,yb,zb,xF+SET,ya,za);
for(let c=0;c<4;c++)bc.push(w,w,w);
bi.push(n,n+1,n+2,n,n+2,n+3);
}
const bg=new THREE.BufferGeometry();
bg.setAttribute('position',new THREE.Float32BufferAttribute(bp,3));
bg.setAttribute('color',new THREE.Float32BufferAttribute(bc,3));
bg.setIndex(bi);bg.computeVertexNormals();
const bm=new THREE.Mesh(bg,Object.assign(wood.clone(),{vertexColors:true}));
bm.userData.poopFront={x:+(xF+SET).toFixed(3),y0:+y0.toFixed(3),hw:+hw.toFixed(3)};
pg.add(bm);
const back=new THREE.Mesh(new THREE.BoxGeometry(0.02,yD(uB,0.6)-hB-y0,2*hw),dark);
back.position.set(xF+SET+0.02,(y0+yD(uB,0.6)-hB) / 2,0);pg.add(back);
const sided=P.breastBeamM?P.breastBeamM[0]:0.3,deep=P.breastBeamM?P.breastBeamM[1]:0.25;
for(let j=0;j<NW;j++){
const f0=-1+2*j / NW,f1=f0+2 / NW,hh=sideOver(S,H,uP,H.poopDeck(uP+1e-5))-0.03,za=f0*hh,zb=f1*hh;
const ya=yD(uP+1e-5,f0)-hB+0.02-deep / 2,yb=yD(uP+1e-5,f1)-hB+0.02-deep / 2;
const bx=new THREE.Mesh(new THREE.BoxGeometry(sided,deep,Math.hypot(zb-za,yb-ya)+0.01),wood);
bx.position.set(xF+sided / 2+0.01,(ya+yb) / 2,(za+zb) / 2);bx.rotation.x=-Math.atan2(yb-ya,zb-za);
pg.add(bx);
}
for(const sg of[-1,1]){
const fr=new THREE.Mesh(new THREE.BoxGeometry(0.05,1.82,0.92),dark),dr=new THREE.Mesh(new THREE.BoxGeometry(0.07,1.70,0.75),wood);
fr.position.set(xF+SET-0.01,y0+0.92,sg*hw*0.42);dr.position.set(xF+SET-0.02,y0+0.87,sg*hw*0.42);
pg.add(fr,dr);
}
const rH=P.railM||0.914,nS=10,hr=sideOver(S,H,uP,H.poopDeck(uP+1e-5))-0.12;
const at=f=>[xF+0.12,yD(uP+1e-5,f),f*hr];
for(let i=0;i<=nS;i++){const f=-1+2*i / nS,[x,y,z]=at(f);
const st=new THREE.Mesh(new THREE.BoxGeometry(0.09,rH,0.09),wood);st.position.set(x,y+rH / 2-0.02,z);pg.add(st);}
for(const[hf,w,t]of[[rH,0.16,0.07],[rH*0.5,0.07,0.05]])for(let i=0;i<nS;i++){
const a=at(-1+2*i / nS),b=at(-1+2*(i+1) / nS);
const r=new THREE.Mesh(new THREE.BoxGeometry(w,t,Math.hypot(b[2]-a[2],b[1]-a[1])+0.01),wood);
r.position.set(a[0],(a[1]+b[1]) / 2+hf-0.02,(a[2]+b[2]) / 2);r.rotation.x=-Math.atan2(b[1]-a[1],b[2]-a[2]);
pg.add(r);
}
group.add(tag(pg,'roundhouse',P.name,P.what));
}
for(const isl of S.islands.list){
const u0=isl.u[0],u1=isl.u[1],closedFwd=u0<=0,closedAft=u1>=1;
const top=u=>Math.max(H.islandTop(u),H.sheer(u)+0.05);
const iDeck=H.islandDeck;
const g=new THREE.Group();
const BS=S.bodies?hullStations(S,420).filter(u=>u>u0&&u<u1):null;
if(BS){BS.unshift(u0);BS.push(u1);}
const N=BS?BS.length-1:Math.max(10,Math.round((u1-u0)*L / 1.6));
const stU=k=>{
if(BS)return BS[k];
const t=k / N;
return u0+(u1-u0)*(closedFwd&&!closedAft?t*t:closedAft&&!closedFwd?1-(1-t)*(1-t):t);
};
const path=[];
const uP=isl.poop?H.poopU0(isl):null,us=[];
for(let k=0;k<=N;k++)us.push(stU(k));
if(uP!==null){us.push(uP-1e-5,uP+1e-5);us.sort((a,b)=>a-b);}
for(const u of us)path.push({u,x:xAt(u),z:halfAt(u)});
path.push({u:u1,x:xAt(u1),z:-halfAt(u1)});
for(const u of us.slice().reverse())path.push({u,x:xAt(u),z:-halfAt(u)});
path.push({u:u0,x:xAt(u0),z:halfAt(u0)});
const wall=[];
const railed=S.deckWorks&&S.deckWorks.breasts&&S.deckWorks.breasts[isl.name];
const breast=isl.breastM?(u=>iDeck(u)+(railed?-0.005:isl.breastM)):null;
const pathW=[];
for(let k=0;k<path.length;k++){
const p=path[k],q=path[k+1];
pathW.push({ ...p,hi:top(p.u)});
if(isl.beakhead&&q&&Math.abs(q.u-p.u)<1e-9&&Math.sign(q.z)!==Math.sign(p.z)&&Math.abs(p.u-u0)<1e-9)pathW.push({ ...p,hi:H.sheer(u0)},{ ...q,hi:H.sheer(u0)});
const same=(x,y)=>Math.abs(x-y)<1e-9;
if(breast&&q&&same(q.u,p.u)&&Math.sign(q.z)!==Math.sign(p.z)
&&((same(p.u,u1)&&!closedAft)||(same(p.u,u0)&&!closedFwd&&!isl.beakhead))){
pathW.push({ ...p,hi:breast(p.u)},{ ...q,hi:breast(q.u)});
}
}
const wallUv=[];
for(const p of pathW){
wall.push(p.x,H.sheer(p.u)-0.02,p.z,p.x,p.hi,Math.sign(p.z)*sideOver(S,H,p.u,p.hi));
wallUv.push(...wallUV(p.u,H.sheer(p.u)-0.02), ...wallUV(p.u,p.hi));
}
g.add(strip(wall,wallMat,false,wallUv));
for(const ue of(timberWall?[]:[...(closedFwd?[]:[u0]), ...(closedAft?[]:[u1])])){
const x=xAt(ue),h=halfAt(ue),yd=H.deck(ue)-0.05,ys=H.sheer(ue)-0.02;
const du=h / L;
g.add(strip([x,yd,h,x,ys,h,x,yd,-h,x,ys,-h],wallMat,false,
[...wallUV(ue,yd).map((c,i)=>i?c:ue-du), ...wallUV(ue,ys).map((c,i)=>i?c:ue-du),
...wallUV(ue,yd).map((c,i)=>i?c:ue+du), ...wallUV(ue,ys).map((c,i)=>i?c:ue+du)]));
}
const dp=[];
for(let k=0;k<=N;k++){
const u=stU(k),y=iDeck(u),[dx,h]=shellAt(u,y);
dp.push(dx,y,-h,dx,y,h);
}
{const dm=strip(dp,deckMat,true);dm.userData.islandDeck={name:isl.name,u0,u1};g.add(dm);}
group.add(tag(g,'forecast',isl.name,isl.what));
if(isl.poop)buildRoundhouse(isl,uP);
const mine=QP.filter(q=>q.island===isl.name);
if(mine.length){
g.userData.islandPorts=mine.map(q=>({u:+q.u.toFixed(4),sill:+q.sill.toFixed(3),head:+q.head.toFixed(3),
clipM:+q.clipM.toFixed(3),halfU:+q.halfU.toFixed(5)}));
const gg=new THREE.Group(),{len,r,lb,from}=gunSize(S.guns&&S.guns.islands,B,0.75),gear=[];
const cg=new THREE.Group(),cMat=carriageMat(S);
const cI=r / (0.5+GUN_BARREL.t.vent / 14),DI=cI*20 / 21,rFace=gunBarrelRadiusAt(len,r,len*2 / 3);
for(const q of mine)for(const sgn of[-1,1]){
const yM=iDeck(q.u)+6.5*DI-0.00635,ya=Math.max(yM,q.sill+rFace);
const bar=new THREE.Mesh(gunBarrelGeometry(len,r),gunMat);
bar.rotation.x=sgn*Math.PI / 2;
bar.position.set(xAt(q.u),ya,sgn*(q.half-len / 6));
bar.userData.islandGun={u:q.u,lenM:len,lb,size:from,laid:{rule:'construction',axis:+ya.toFixed(4),sill:q.sill,head:q.head,
raisedM:+(ya-yM).toFixed(4),faceR:+rFace.toFixed(4)}};
gg.add(bar);
const car=gunCarriage(xAt(q.u),iDeck(q.u),ya,q.half,sgn,len,r,cMat);
cg.add(car);
gear.push({car,rise:(k,dx=0)=>iDeck(q.u+dx / L)-iDeck(q.u),lb,wM:isl.ports.wM,sill:q.sill,side:dx=>[xAt(q.u)+dx,halfAt(q.u+dx / L)]});
}
group.add(tag(gg,'islandGun'));
group.add(tag(cg,'gunCarriage'));
buildGunGear(group,gear,mats);
}
if(S.islands.openRail){
const rg=new THREE.Group(),up=new THREE.Vector3(0,1,0);
const railMat=new THREE.MeshStandardMaterial({color:0xe4e2dc,roughness:0.60});
const postH=0.89,edge=0.08,step=B*0.22,Q=[path[0]];
let acc=0;
for(let k=1;k<path.length;k++){
acc+=Math.hypot(path[k].x-path[k-1].x,path[k].z-path[k-1].z);
const sz=q=>Math.sign(q.z),corner=sz(path[k])!==sz(path[k-1])
||(k+1<path.length&&sz(path[k])!==sz(path[k+1]));
if(acc>=step||corner||k===path.length-1){Q.push(path[k]);acc=0;}
}
const xLo=closedFwd?xAt(u0)+0.15:-Infinity,xHi=closedAft?xAt(u1)-0.15:Infinity;
const at=q=>({x:Math.max(xLo,Math.min(xHi,q.x)),y:iDeck(q.u),z:Math.sign(q.z)*Math.max(0,Math.abs(q.z)-edge)});
for(const q of Q){
const p=at(q),st=new THREE.Mesh(new THREE.CylinderGeometry(B*0.004,B*0.004,postH,5),railMat);
st.position.set(p.x,p.y+postH / 2,p.z);
rg.add(st);
}
for(let k=0;k+1<Q.length;k++){
const a=at(Q[k]),b=at(Q[k+1]),len=Math.hypot(b.x-a.x,b.z-a.z);
if(len<0.01)continue;
const dir=new THREE.Vector3(b.x-a.x,0,b.z-a.z).normalize();
for(const hf of[1 / 3,2 / 3,1]){
const bar=new THREE.Mesh(new THREE.CylinderGeometry(B*0.0035,B*0.0035,len,5),railMat);
bar.position.set((a.x+b.x) / 2,(a.y+b.y) / 2+postH*hf,(a.z+b.z) / 2);
bar.quaternion.setFromUnitVectors(up,dir);
rg.add(bar);
}
}
group.add(tag(rg,'islandRail',isl.name+' rail'));
}
}
const capHW=S.capM?S.capM:B*0.016*1.6;
const sideMat=(hex,side)=>{const m=steel(hex);m.side=side;return m;};
for(const w of(S.islands.wells||[])){
const N=Math.max(4,Math.round((w.u[1]-w.u[0])*L / 1.6));
const g=new THREE.Group();
const ports=Array.isArray(w.ports)?w.ports:[];
const inCol=w.inboardCol||null;
const outMat=inCol?sideMat(S.topside||'#3a3a3c',THREE.FrontSide):wallMat;
const inMat=inCol?sideMat(inCol,THREE.FrontSide):null;
const us=[];
for(let k=0;k<=N;k++)us.push(w.u[0]+(w.u[1]-w.u[0])*k / N);
const eps=0.0005 / L;
for(const p of ports)for(const e of p.u)us.push(e-eps,e+eps);
us.sort((a,b)=>a-b);
const U=us.filter((u,i)=>i===0||u-us[i-1]>eps*0.5);
const portAt=u=>ports.find(p=>u>p.u[0]&&u<p.u[1])||null;
const holeOf=(p,u)=>({lo:Math.max(p.bottomM,H.sheer(u)-0.02),hi:Math.min(p.topM,H.wellTop(u)-capHW)});
const nrm=(u,sgn)=>{
const d=0.002,dx=xAt(u+d)-xAt(u-d),dz=halfAt(u+d)-halfAt(u-d),m=Math.hypot(dx,dz)||1;
return[-dz / m,sgn*dx / m];
};
for(const sgn of[1,-1]){
for(const inward of inCol?[false,true]:[false]){
const pos=[],nor=[];
const quad=(ua,ub,ya0,ya1,yb0,yb1)=>{
const A=[xAt(ua),sgn*halfAt(ua)],Bp=[xAt(ub),sgn*halfAt(ub)];
const na=nrm(ua,sgn),nb=nrm(ub,sgn),f=inward?-1:1;
const v=[[A[0],ya0,A[1],na],[Bp[0],yb0,Bp[1],nb],[A[0],ya1,A[1],na],[Bp[0],yb1,Bp[1],nb]];
const tri=(sgn>0)!==inward?[0,1,2,2,1,3]:[0,2,1,2,3,1];
for(const t of tri){pos.push(v[t][0],v[t][1],v[t][2]);nor.push(f*v[t][3][0],0,f*v[t][3][1]);}
};
for(let i=0;i+1<U.length;i++){
const ua=U[i],ub=U[i+1],p=portAt((ua+ub) / 2);
const sa=H.sheer(ua)-0.02,sb=H.sheer(ub)-0.02,ta=H.wellTop(ua),tb=H.wellTop(ub);
if(!p){quad(ua,ub,sa,ta,sb,tb);continue;}
const ha=holeOf(p,ua),hb=holeOf(p,ub);
if(ha.lo>sa+0.01||hb.lo>sb+0.01)quad(ua,ub,sa,ha.lo,sb,hb.lo);
quad(ua,ub,ha.hi,ta,hb.hi,tb);
}
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
const sheet=new THREE.Mesh(geo,inward?inMat:outMat);
if(inward)sheet.userData.facesInboard=true;
g.add(sheet);
}
}
group.add(tag(g,'wellBulwark',w.name+' bulwark'));
if(!ports.length)continue;
const pg=new THREE.Group(),up=new THREE.Vector3(0,1,0);
const barMat=sideMat(S.topside||'#3a3a3c',THREE.DoubleSide);
for(const p of ports){
for(const sgn of[1,-1]){
const NP=6,uc=(p.u[0]+p.u[1]) / 2;
if(p.doors==='closed'){
for(const inward of inCol?[false,true]:[false]){
const pos=[],nor=[],f=inward?-1:1;
for(let k=0;k<NP;k++){
const ua=p.u[0]+(p.u[1]-p.u[0])*k / NP,ub=p.u[0]+(p.u[1]-p.u[0])*(k+1) / NP;
const at=(u,y)=>{const n=nrm(u,sgn);return[xAt(u)+n[0]*0.035,y,sgn*halfAt(u)+n[1]*0.035,n];};
const ha=holeOf(p,ua),hb=holeOf(p,ub);
const v=[at(ua,ha.lo-0.03),at(ub,hb.lo-0.03),at(ua,ha.hi+0.03),at(ub,hb.hi+0.03)];
const tri=(sgn>0)!==inward?[0,1,2,2,1,3]:[0,2,1,2,3,1];
for(const t of tri){pos.push(v[t][0],v[t][1],v[t][2]);nor.push(f*v[t][3][0],0,f*v[t][3][1]);}
}
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
const door=new THREE.Mesh(geo,inward?inMat:(inCol?outMat:wallMat));
door.userData.washPort={well:w.name,u:p.u,doors:'closed',side:sgn};
if(inward)door.userData.facesInboard=true;
pg.add(door);
}
}
const rows=p.doors==='closed'?[{y:u=>holeOf(p,u).hi+0.03,off:0.06,r:0.03}]
:(p.bars||[]).map(fr=>({y:u=>{const h=holeOf(p,u);return h.lo+(h.hi-h.lo)*fr;},off:-0.03,r:0.022}));
for(const rw of rows){
const pa=(()=>{const n=nrm(p.u[0],sgn);return new THREE.Vector3(xAt(p.u[0])+n[0]*rw.off,rw.y(p.u[0]),sgn*halfAt(p.u[0])+n[1]*rw.off);})();
const pb=(()=>{const n=nrm(p.u[1],sgn);return new THREE.Vector3(xAt(p.u[1])+n[0]*rw.off,rw.y(p.u[1]),sgn*halfAt(p.u[1])+n[1]*rw.off);})();
const len=pa.distanceTo(pb);
const bar=new THREE.Mesh(new THREE.CylinderGeometry(rw.r,rw.r,len,8),barMat);
bar.position.copy(pa).add(pb).multiplyScalar(0.5);
bar.quaternion.setFromUnitVectors(up,pb.clone().sub(pa).normalize());
bar.userData.washPort={well:w.name,u:p.u,doors:p.doors||'none',side:sgn,what:p.doors==='closed'?'hinge':'bar'};
pg.add(bar);
}
}
}
group.add(tag(pg,'washPort',w.name+' wash ports'));
}
}
function funnelStations(S){
if(S.funnelAt&&S.funnelAt.length)return S.funnelAt.slice();
const mu=(S.masts||[]).map(m=>m.at).sort((a,b)=>a-b);
const slots=[];
if(!mu.length)return slots;
for(let i=0;i<mu.length-1;i++)slots.push((mu[i]+mu[i+1]) / 2);
slots.push(Math.min(0.92,mu[mu.length-1]+0.14));
return slots;
}
function drawnFunnelStations(S){
const n=S.funnels||0;
if(!n)return[];
const slots=funnelStations(S),out=[];
for(let i=0;i<n;i++)
out.push(slots.length?(slots[i%slots.length]||0.50)
:(n===1?0.50:0.42+i*(0.20 / (n-1))));
return out;
}
function buildFunnel(S,group){
const n=S.funnels||0;
if(!n)return;
const H=hullSurface(S);
const hRec=S.funnelH!==undefined?S.funnelH:S.beam*1.55;
const r=S.beam*0.115;
const black=new THREE.MeshStandardMaterial({color:0x24211e,roughness:0.62,metalness:0.30});
const band=new THREE.MeshStandardMaterial({color:0x8a3820,roughness:0.55,metalness:0.18});
const stations=drawnFunnelStations(S);
const T=(S.decks&&!S.turrets&&!S.flightDeck)?linerHouse(S):null;
const rakeDeg=S.funnelRake!==undefined?S.funnelRake:4.87;
const th=rakeDeg*Math.PI / 180;
for(let i=0;i<n;i++){
const u=stations[i];
let y=H.deck(u);
if(T&&T.recorded)
for(const t of T.tiers)if(u>=t.uA&&u<=t.uB)y=Math.max(y,t.y1);
const h=S.funnelTopM!==undefined?(S.funnelTopM-y) / (1+0.085*0.55):hRec;
const g=new THREE.Group();
const ri=r*((S.funnelScale||[])[i]||1);
const oval=S.funnelOval||1;
const caseH=h*0.085,caseR=ri*1.34;
const casing=new THREE.Mesh(
new THREE.CylinderGeometry(caseR*0.94,caseR,caseH,20),black);
if(oval!==1)casing.scale.x=oval;
casing.position.y=caseH / 2-caseH*0.35;
g.add(tag(casing,'funnel','Boiler casing',
'The deckhouse over the fiddley. The uptakes from the boilers come up inside it.'));
const rootY=-caseH*0.30,topY=caseH*0.55+h,L=topY-rootY;
const sg=new THREE.CylinderGeometry(ri*0.93,ri,L,24,24);
const spos=sg.attributes.position,scol=[];
const warship=!!S.turrets;
const buff=new THREE.Color(warship?0x596066:(S.buff||0xd8cfbb)),cap=new THREE.Color(0x1b1b1d);
const capFrom=topY-(warship?0.12:0.20)*h;
for(let j=0;j<spos.count;j++){
const ya=spos.getY(j)+(topY+rootY) / 2;
const c=ya>capFrom?cap:buff;
scol.push(c.r,c.g,c.b);
}
sg.setAttribute('color',new THREE.Float32BufferAttribute(scol,3));
if(oval!==1)sg.scale(oval,1,1);
const shear=Math.tan(th);
sg.applyMatrix4(new THREE.Matrix4().set(
1,shear,0,shear*L / 2,
0,1,0,0,
0,0,1,0,
0,0,0,1));
const stack=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({
vertexColors:true,roughness:0.66,metalness:0.10}));
stack.position.y=(topY+rootY) / 2;
g.add(tag(stack,'funnel','Funnel',
'Buff with a black top. Funnel colours were a shipping line\'s registered trademark: at sea a hull is a silhouette long before a name can be read, so the livery at the head of the funnel is how a ship was known hull-down on the horizon.'));
const Lp=L-h*0.08;
const pgeo=new THREE.CylinderGeometry(ri*0.13,ri*0.13,Lp,16);
pgeo.applyMatrix4(new THREE.Matrix4().set(
1,shear,0,shear*Lp / 2,
0,1,0,0,
0,0,1,0,
0,0,0,1));
const pipe=new THREE.Mesh(pgeo,black);
pipe.position.set(-ri*1.25,rootY+Lp / 2,0);
g.add(tag(pipe,'funnel','Steam pipe',
'The waste-steam pipe alongside the uptake — what actually roars when the safety '
+'valves lift.'));
g.position.set((u-0.5)*S.lwl,y,0);
group.add(tag(g,'funnel'));
}
}
function buildCluster(S,group){
const C=S.cluster;
if(!C)return;
const L=S.lwl,B=S.beam;
const T=S.decks?linerHouse(S):null;
const roof=T?T.top:hullSurface(S).sheer(0.5);
const X=u=>(u-0.5)*L;
const g=new THREE.Group();
const white=new THREE.MeshStandardMaterial({color:0xe4e2dc,roughness:0.60,
side:THREE.DoubleSide});
const glass=new THREE.MeshStandardMaterial({color:0x14181d,roughness:0.22,
metalness:0.55});
const domeMt=new THREE.MeshStandardMaterial({color:0xeae8e2,roughness:0.45});
const finMt=new THREE.MeshStandardMaterial({color:0x1b1d20,roughness:0.32,
metalness:0.45});
const wLower=B*0.62,wUpper=B*0.40;
const tierRoof=ti=>(T&&T.tiers[ti])?T.tiers[ti].y1:roof;
const fairFootY=(C.fairFootTier!==undefined?tierRoof(C.fairFootTier):roof)-0.25;
const supportAt=u=>{
if(!C.blockU)return roof;
if(u<=C.blockU[1])return C.blockTopM;
if(C.fairAftU!==undefined&&u<=C.fairAftU){
const s=(u-C.blockU[1]) / (C.fairAftU-C.blockU[1]);
return C.blockTopM+(fairFootY-C.blockTopM)*s;
}
return C.fairFootTier!==undefined?tierRoof(C.fairFootTier):roof;
};
const spineHalfAt=u=>{
if(!C.blockU||C.fairAftU===undefined)return 0;
if(u<=C.blockU[1])return wLower / 2;
if(u>=C.fairAftU)return 0;
const s=(u-C.blockU[1]) / (C.fairAftU-C.blockU[1]);
return 0.9+(wLower*0.42-0.9)*(1-s)*(1-s);
};
if(C.blockU&&C.blockTopM-roof>0.05){
const[uA,uB]=C.blockU;
const h=C.blockTopM-roof;
const blk=new THREE.Mesh(new THREE.BoxGeometry((uB-uA)*L,h+0.3,wLower),white);
blk.position.set((X(uA)+X(uB)) / 2,roof-0.3+(h+0.3) / 2,0);
g.add(tag(blk,'cluster','Equipment block',
'The raised tier the cluster stands on. Its extent and height are derived from the plate; its width from the beam, a profile photograph having no width in it.'));
}
if(C.upperU){
const[uA,uB]=C.upperU;
const h=C.upperTopM-C.blockTopM;
const blk=new THREE.Mesh(new THREE.BoxGeometry((uB-uA)*L,h+0.2,wUpper),white);
blk.position.set((X(uA)+X(uB)) / 2,C.blockTopM-0.2+(h+0.2) / 2,0);
g.add(tag(blk,'cluster','Mast block',
'The upper block the mast and forward radomes stand on. Derived from the plate.'));
}
if(C.glassFootU!==undefined&&C.upperU){
const x0=X(C.glassFootU),y0=C.blockTopM;
const x1=X(C.upperU[0]),y1=C.upperTopM;
const run=x1-x0,rise=y1-y0,len=Math.hypot(run,rise);
const sheet=new THREE.Mesh(new THREE.BoxGeometry(len+0.4,0.18,wUpper*0.98),glass);
sheet.rotation.z=Math.atan2(rise,run);
sheet.position.set((x0+x1) / 2,(y0+y1) / 2+0.05,0);
g.add(tag(sheet,'cluster','Glass sweep',
'The raked dark-glass sheet forward of the mast block. Angle and extent derived from the plate.'));
}
if(C.fairAftU!==undefined&&C.blockU){
const x0=X(C.blockU[1]),x1=X(C.fairAftU);
const hw=wLower*0.42;
const sTop=s=>C.blockTopM+(fairFootY-C.blockTopM)*s;
const sHalf=s=>0.9+(hw-0.9)*(1-s)*(1-s);
const N=12,v=[];
const quad=(a,b,c,d)=>{v.push(...a, ...b, ...c, ...a, ...c, ...d);};
for(let i=0;i<N;i++){
const s0=i / N,s1=(i+1) / N;
const xA=x0+(x1-x0)*s0,xB=x0+(x1-x0)*s1;
const wA=sHalf(s0),wB=sHalf(s1);
const tA=sTop(s0),tB=sTop(s1);
quad([xA,tA,-wA],[xB,tB,-wB],[xB,fairFootY,-wB],[xA,fairFootY,-wA]);
quad([xA,fairFootY,wA],[xB,fairFootY,wB],[xB,tB,wB],[xA,tA,wA]);
quad([xA,tA,wA],[xB,tB,wB],[xB,tB,-wB],[xA,tA,-wA]);
quad([xA,fairFootY,-wA],[xB,fairFootY,-wB],[xB,fairFootY,wB],[xA,fairFootY,wA]);
}
quad([x0,fairFootY,-hw],[x0,C.blockTopM,-hw],[x0,C.blockTopM,hw],[x0,fairFootY,hw]);
const wg=new THREE.BufferGeometry();
wg.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
wg.computeVertexNormals();
g.add(tag(new THREE.Mesh(wg,white),'cluster','Stack fairing',
'The swept tail running the block roof down to the aft terrace. Profile derived from the plate — it crosses 22 m at u 0.679 and lands at the recorded foot; the plan taper is derived, the radome pairs standing either side of the spine.'));
}
if(C.stack){
const K=C.stack;
const rakeF=-Math.tan((K.rakeFwdDeg||0)*Math.PI / 180);
if(K.finU!==undefined){
const finRoot=supportAt(K.finU)-1.8;
const finH=K.finTopM-finRoot;
const fg=new THREE.BoxGeometry(K.finChordM||4.2,finH,3.4);
fg.applyMatrix4(new THREE.Matrix4().set(
1,rakeF,0,rakeF*finH / 2,
0,1,0,0,
0,0,1,0,
0,0,0,1));
const fin=new THREE.Mesh(fg,finMt);
fin.position.set(X(K.finU),finRoot+finH / 2,0);
g.add(tag(fin,'cluster','Stack casing',
'The dark raked casing the uptakes rise through. Height and rake derived from the plate.'));
}
const n=K.pipes||4;
const[u0,u1]=K.uBase;
const steel=new THREE.Color(0xb9bcbf),
band=K.bandCol?new THREE.Color(K.bandCol):null,
rim=new THREE.Color(0x2a2c2e);
for(let i=0;i<n;i++){
const f=n===1?0:i / (n-1);
const u=u0+(u1-u0)*f;
const top=K.topFwdM+(K.topAftM-K.topFwdM)*f;
const rootY=supportAt(u)-1.2;
const Lp=top-rootY,r=(K.pipeDiaM||1.4) / 2;
const pg=new THREE.CylinderGeometry(r*0.96,r,Lp,20,24);
const pos=pg.attributes.position,col=[];
for(let j=0;j<pos.count;j++){
const ya=pos.getY(j)+Lp / 2;
const c=ya>Lp-0.25?rim
:(band&&ya>Lp-1.6&&ya<Lp-0.9)?band:steel;
col.push(c.r,c.g,c.b);
}
pg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
pg.applyMatrix4(new THREE.Matrix4().set(
1,rakeF,0,rakeF*Lp / 2,
0,1,0,0,
0,0,1,0,
0,0,0,1));
const pipe=new THREE.Mesh(pg,new THREE.MeshStandardMaterial({
vertexColors:true,roughness:0.30,metalness:0.85}));
pipe.position.set(X(u),rootY+Lp / 2,0);
g.add(tag(pipe,'cluster','Exhaust pipe',
'One of the polished uptakes, raked forward as the plate shows — the lean measured off the photograph at about fifteen degrees, drawn as a shear so the base sits flat in its casing and the head stands at the derived height. The heights are derived; no drawing of this plant is published.'));
}
}
for(const d of C.domes||[]){
const base=d.upper?C.upperTopM:(d.onTier!==undefined?tierRoof(d.onTier):roof);
const spine=(!d.upper&&supportAt(d.u)>base+0.1)?spineHalfAt(d.u):0;
const off=Math.max(d.dM / 2+0.25,spine+d.dM / 2+0.5);
const stations=d.pair?[[off,0.55],[-off,-0.55]]:[[0,0]];
for(const[dz,dx]of stations){
const ped=new THREE.Mesh(
new THREE.CylinderGeometry(d.dM*0.16,d.dM*0.19,0.9,12),white);
ped.position.set(X(d.u)+dx,base+0.2,dz);
g.add(tag(ped,'cluster','Radome pedestal',
'Stands the dome clear of the deck wash. Derived from the plate.'));
const dome=new THREE.Mesh(new THREE.SphereGeometry(d.dM / 2,24,16),domeMt);
dome.position.set(X(d.u)+dx,base+0.3+d.dM / 2,dz);
g.add(tag(dome,'cluster','Radome',
'A weatherproof shell over a stabilised satellite dish — the sphere is the cheapest shape that lets the antenna inside slew freely. Diameter, station and base height derived from the plate against the recorded length.'));
}
}
if(C.mast){
const M=C.mast;
const rakeA=Math.tan((M.rakeAftDeg||0)*Math.PI / 180);
const baseY=C.upperTopM-0.4,headY=M.topM;
const Lm=headY-baseY,r0=(M.baseDiaM||2.7) / 2;
const mg=new THREE.CylinderGeometry(r0*0.22,r0,Lm,20,16);
mg.applyMatrix4(new THREE.Matrix4().set(
1,rakeA,0,rakeA*Lm / 2,
0,1,0,0,
0,0,1,0,
0,0,0,1));
const mastMesh=new THREE.Mesh(mg,white);
mastMesh.position.set(X(M.u),baseY+Lm / 2,0);
g.add(tag(mastMesh,'mast','Signal mast',
'The communications tower: no sail ever hung here. Height over water and the aft rake are derived from the plate — no published drawing gives them. A derived figure, labelled as one.'));
const axisX=y=>X(M.u)+rakeA*(y-baseY);
(M.yardsM||[]).forEach((yh,i)=>{
const chord=1.1-i*0.15,span=7.5-i*1.5;
const plat=new THREE.Mesh(new THREE.BoxGeometry(chord,0.14,span),white);
plat.position.set(axisX(yh),yh,0);
g.add(tag(plat,'mast','Spreader platform',
'Carries the aerials that must see past the mast. Heights derived from the plate.'));
if(i===(M.yardsM||[]).length-1){
for(const dz of[-1.4,1.4]){
const sm=new THREE.Mesh(new THREE.SphereGeometry(0.55,16,12),domeMt);
sm.position.set(axisX(yh),yh+0.6,dz);
g.add(tag(sm,'mast','Aerial dome','Small radome on the upper spreader. Derived.'));
}
}
});
if(M.whipM){
const Lw=M.whipM-(headY-0.3);
const wg2=new THREE.CylinderGeometry(0.025,0.05,Lw,8);
wg2.applyMatrix4(new THREE.Matrix4().set(
1,rakeA,0,rakeA*Lw / 2,
0,1,0,0,
0,0,1,0,
0,0,0,1));
const whip=new THREE.Mesh(wg2,white);
whip.position.set(axisX(headY-0.3),(headY-0.3)+Lw / 2,0);
g.add(tag(whip,'mast','Masthead whip',
'The HF whip at the truck — the highest fitting aboard. Derived from the plate.'));
}
}
group.add(tag(g,'cluster'));
}
function buildBoats(S,group,mats){
if(S.boatsInboard)return;
const n=S.boats||0;
if(!n)return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const white=new THREE.MeshStandardMaterial({color:0xdedbd2,roughness:0.62});
const dark=new THREE.MeshStandardMaterial({color:0x2f3336,roughness:0.55,metalness:0.25});
const boatL=S.boatLM||Math.min(B*0.42,9.0),boatB=boatL*0.30;
const perSide=Math.max(1,Math.round(n / 2));
let gapPitch=boatL*1.38;
const T=S.decks?linerHouse(S):null;
const recT=T?T.tiers.find(t=>t.recess):null;
const topT=recT||(T?T.tiers[T.n-1]:null);
const u0A=topT?topT.uA+0.045:null,u0B=topT?topT.uB-0.025:null;
let ps=perSide;
if(topT){
const avail=(u0B-u0A)*L;
if((ps-1)*gapPitch>avail)
gapPitch=Math.max(boatL*1.30,avail / Math.max(1,ps-1));
if((ps-1)*gapPitch>avail)ps=Math.floor(avail / gapPitch)+1;
}
const span=topT?(ps-1)*gapPitch / L
:Math.min(0.58,(ps-1)*gapPitch / L);
const uMid=topT?(u0A+u0B) / 2:0.5;
for(let i=0;i<ps;i++){
const u=uMid-span / 2+(i / Math.max(1,ps-1))*span;
const deckY=recT?recT.y0+0.15:(topT?topT.y1:H.deck(u));
const half=topT?topT.half(u)
:Math.abs(surfacePoint(S,H,Math.max(0.01,Math.min(0.99,u)),1.0)[2]);
for(const sgn of[-1,1]){
const z=sgn*(recT?half-boatB*0.35:half-B*0.045);
const bg=new THREE.SphereGeometry(boatL / 2,12,8,0,Math.PI*2,0,Math.PI / 2);
bg.scale(1.0,0.42,boatB / boatL);
bg.rotateX(Math.PI);
const bt=new THREE.Mesh(bg,white);
bt.position.set((u-0.5)*L,deckY+boatL*0.21+0.10,z);
group.add(tag(bt,'boat','Ship\'s boat',
recT
?'Stowed in an open gallery cut into the superstructure — SOLAS pushed a modern liner\'s boats down from the roof to where the sea is nearer and the embarkation shorter. On Queen Mary 2 the drop is still about 24 m, among the longest afloat, and she carries a rating for it.'
:'Stowed under davits on the boat deck. Board of Trade rules scaled boats to TONNAGE rather than to the number of people aboard, and were not revised as ships grew — which is why Titanic sailed legally with 20 boats for 2,224 souls.'));
if(recT)continue;
for(const d of[-0.34,0.34]){
const pts=[];
for(let k=0;k<=8;k++){
const t=k / 8;
pts.push(new THREE.Vector3(0,t*B*0.16,Math.pow(t,2.2)*B*0.085));
}
const dg=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),8,B*0.007,5,false);
const dv=new THREE.Mesh(dg,dark);
dv.position.set((u-0.5)*L+d*boatL,deckY,z);
dv.scale.z=sgn;
group.add(tag(dv,'boat','Davit',
'Curved, because the boat has to clear a ship\'s side that flares or tumbles home on its way down. A straight arm would foul the hull or have to be absurdly long.'));
}
}
}
}
function buildScrews(S,group){
const n=S.screws||0;
if(!n)return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam,D=S.draught;
const p=surfacePoint(S,H,1.0,0);
const bronze=new THREE.MeshStandardMaterial({color:0xa8845c,roughness:0.38,
metalness:0.82});
const r=Math.min(D*0.55,B*0.20) / 2;
const y=-D*0.62;
const zs=n===1?[0]
:n===2?[-B*0.16,B*0.16]
:n===3?[0,-B*0.18,B*0.18]
:[-B*0.10,B*0.10,-B*0.23,B*0.23];
const bladeGeo=new THREE.SphereGeometry(1,8,6);
zs.forEach((z,i)=>{
const scr=new THREE.Group();
const x=p[0]-L*(Math.abs(z)>B*0.12?0.085:0.060);
const hub=new THREE.Mesh(new THREE.CylinderGeometry(r*0.14,r*0.20,r*0.55,8),
bronze);
hub.rotation.z=Math.PI / 2;
scr.add(hub);
for(let b=0;b<5;b++){
const arm=new THREE.Group();
const bl=new THREE.Mesh(bladeGeo,bronze);
bl.scale.set(r*0.16,r*0.52,r*0.34);
bl.position.y=r*0.55;
bl.rotation.y=0.55;
arm.add(bl);
arm.rotation.x=b*Math.PI*2 / 5;
scr.add(arm);
}
const shaft=new THREE.Mesh(new THREE.CylinderGeometry(r*0.10,r*0.10,L*0.035,6),
bronze);
shaft.rotation.z=Math.PI / 2;
shaft.position.x=-L*0.0175;
scr.add(shaft);
scr.position.set(x,y,z);
group.add(tag(scr,'screw','Screw',
'Manganese bronze, below the waterline. What she has instead of everything the sailing fleet carries aloft.'));
});
}
function islandSide(S){
return sideSign(S.islandSide||'starboard');
}
function landingStrip(S){
const L=S.lwl,deckW=S.flightDeck,side=-islandSide(S);
return{cx:L*0.14,cz:side*deckW*0.177,rot:side*0.157,
halfLen:L*0.31,halfW:deckW*0.105,side};
}
function buildFlightDeck(S,group,mats){
if(!S.flightDeck)return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const deckW=S.flightDeck;
const ISL=islandSide(S);
const HAZE=0x848a8e;
const grey=new THREE.MeshStandardMaterial({color:0x4e5357,roughness:0.99,metalness:0.0});
const dark=new THREE.MeshStandardMaterial({color:HAZE,roughness:0.70,metalness:0.15});
const line=new THREE.MeshStandardMaterial({color:0xd6d2c4,roughness:0.85,metalness:0.0});
const y=H.deck(0.5)+B*0.10;
const dkL=S.flightDeckLen||L*1.02;
const dkCx=S.flightDeckLen?(-L / 2+H.rake(0)+S.loa-dkL / 2):0;
const fd=new THREE.Mesh(new THREE.BoxGeometry(dkL,B*0.045,deckW),grey);
fd.position.set(dkCx,y,0);
group.add(tag(fd,'flightdeck','Flight deck',
'It overhangs the hull on both sides — which is why a carrier\'s waterline beam and its flight-deck beam are entirely different numbers.'));
const caseMat=new THREE.MeshStandardMaterial({color:HAZE,roughness:0.62,
metalness:0.25,side:THREE.DoubleSide});
const hg=new THREE.Group();
const NUH=36,u0=0.05,u1=0.95;
const yTopC=y-B*0.020;
const hzAt=u=>Math.abs(surfacePoint(S,H,u,1.0)[2])*0.995;
for(const sgn of[-1,1]){
const pos2=[],idx2=[];
for(let i=0;i<=NUH;i++){
const u=u0+(i / NUH)*(u1-u0);
const sp=surfacePoint(S,H,u,1.0);
pos2.push(sp[0],sp[1]-B*0.012,sgn*hzAt(u),
sp[0],yTopC,sgn*hzAt(u));
}
for(let i=0;i<NUH;i++){
const a=i*2;
idx2.push(a,a+2,a+1,a+1,a+2,a+3);
}
const wg=new THREE.BufferGeometry();
wg.setAttribute('position',new THREE.Float32BufferAttribute(pos2,3));
wg.setIndex(idx2);wg.computeVertexNormals();
hg.add(new THREE.Mesh(wg,caseMat));
}
for(const ue of[u0,u1]){
const spe=surfacePoint(S,H,ue,1.0);
const cap=new THREE.Mesh(
new THREE.BoxGeometry(L*0.004,yTopC-(spe[1]-B*0.012),2*hzAt(ue)),caseMat);
cap.position.set(spe[0],(yTopC+spe[1]-B*0.012) / 2,0);
hg.add(cap);
}
const openMat=new THREE.MeshStandardMaterial({color:0x14171b,roughness:0.92});
for(const[uo,sgn]of[[0.30,ISL],[0.62,ISL],[0.44,-ISL]]){
const spo=surfacePoint(S,H,uo,1.0);
const gapH=yTopC-(spo[1]-B*0.012);
const door=new THREE.Mesh(
new THREE.BoxGeometry(L*0.045,gapH*0.55,B*0.006),openMat);
door.position.set(spo[0],spo[1]+gapH*0.42,sgn*(hzAt(uo)+B*0.002));
hg.add(door);
}
group.add(tag(hg,'hangar','Hangar and gallery decks',
'The space between the hull and the flight deck is built, not air: the hangar bays and the gallery decks around them. The deck-edge lifts open into it, which is why its sides are doors.'));
const LS=landingStrip(S);
const aftX=Math.cos(LS.rot),aftZ=-Math.sin(LS.rot);
for(const edge of[-1,1]){
const ang=new THREE.Mesh(new THREE.BoxGeometry(L*0.62,B*0.004,deckW*0.010),line);
ang.position.set(LS.cx,y+B*0.025,LS.cz+edge*LS.halfW);
ang.rotation.y=LS.rot;
group.add(tag(ang,'flightdeck','Angled landing area',
'Angled about nine degrees to port so an aircraft that misses the arrestor wires flies off the bow and goes round again, instead of into the aircraft parked forward. It is what made jet operation possible.'));
}
const isl=new THREE.Group();
const glassI=new THREE.MeshStandardMaterial({color:0x1d2a2b,roughness:0.18,metalness:0.42});
const radarM=new THREE.MeshStandardMaterial({color:0x6f7780,roughness:0.85});
const islW=deckW*0.105;
const tiers=[[L*0.115,islW,B*0.155,0.0],
[L*0.090,islW*0.90,B*0.105,-L*0.006],
[L*0.052,islW*0.78,B*0.080,-L*0.014]];
const CANT=0.10,CHAM=1.1,NP=11,PIER=0.15,REV=0.28;
let yB=0;
const lv=tiers.map(t=>{
const o={y0:yB,h:t[2],a:t[0] / 2,b:t[1] / 2,cx:t[3]};
o.run=Math.min(t[0]*0.47,o.a-o.h*CANT-CHAM-PIER);
yB+=t[2];
return o;
});
const sta=[];
lv.forEach((v,ti)=>{
sta.push({v,y:v.y0,d:0});
if(ti>=1){
const lo=v.y0+v.h*0.49,hi=v.y0+v.h*0.79;
sta.push({v,y:lo,d:0},{v,y:lo+0.02,d:REV},
{v,y:hi-0.02,d:REV},{v,y:hi,d:0});
}
sta.push({v,y:v.y0+v.h,d:0});
});
const ring=(st)=>{
const v=st.v,sh=v.h*CANT*((st.y-v.y0) / v.h);
const a=v.a-sh,b=v.b-sh,c=v.cx,d=st.d;
const pts=[];
const P=(x,z,w)=>pts.push([x,z,!!w]);
const edges=[];
for(let j=0;j<=NP;j++){
const xj=v.run-(j / NP)*2*v.run;
edges.push([xj+PIER,j>0],[xj+PIER,false],
[xj-PIER,false],[xj-PIER,j<NP]);
}
P(c+a,-(b-CHAM));P(c+a,-(b-CHAM));
P(c+a,b-CHAM);P(c+a,b-CHAM);
P(c+a-CHAM,b);P(c+a-CHAM,b);
edges.forEach(([x,w])=>P(c+x,b-(w?d:0),w));
P(c-a+CHAM,b);P(c-a+CHAM,b);
P(c-a,b-CHAM);P(c-a,b-CHAM);
P(c-a,-(b-CHAM));P(c-a,-(b-CHAM));
P(c-a+CHAM,-b);P(c-a+CHAM,-b);
edges.slice().reverse().forEach(([x,w])=>P(c+x,-(b-(w?d:0)),w));
P(c+a-CHAM,-b);P(c+a-CHAM,-b);
return pts;
};
const K=16+8*(NP+1),pos=[],flag=[];
const rings=sta.map(st=>ring(st));
const addRing=(r,ya)=>{const base=pos.length / 3;
r.forEach(([x,z,w])=>{pos.push(x,ya,z);flag.push(w);});return base;};
const bases=sta.map((st,i)=>addRing(rings[i],st.y));
const iDark=[],iGlass=[];
const row=(A,Bq,glassRow)=>{
for(let k=0;k<K;k++){
const a2=A+k,b2=A+(k+1)%K;
const pane=glassRow&&flag[a2]&&flag[b2];
(pane?iGlass:iDark).push(a2,Bq+k,b2,b2,Bq+k,Bq+(k+1)%K);
}
};
const shared=s=>sta[s].v===sta[s+1].v&&sta[s].d===sta[s+1].d;
for(let s=0;s<sta.length-1;s++)
if(shared(s))
row(bases[s],bases[s+1],sta[s].d>0);
for(let s=0;s<sta.length-1;s++)
if(!shared(s))
row(addRing(rings[s],sta[s].y),addRing(rings[s+1],sta[s+1].y),false);
const R0=addRing(rings[0],0);
const c0=pos.length / 3;pos.push(lv[0].cx,0,0);flag.push(false);
for(let k=0;k<K;k++)iDark.push(c0,R0+k,R0+(k+1)%K);
const RT=addRing(rings[sta.length-1],yB);
const cT=pos.length / 3;pos.push(lv[2].cx,yB,0);flag.push(false);
for(let k=0;k<K;k++)iDark.push(cT,RT+(k+1)%K,RT+k);
const tg=new THREE.BufferGeometry();
tg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
tg.setIndex(iDark.concat(iGlass));
tg.addGroup(0,iDark.length,0);
tg.addGroup(iDark.length,iGlass.length,1);
tg.computeVertexNormals();
isl.add(new THREE.Mesh(tg,[dark,glassI]));
for(const zz of[-islW*0.22,islW*0.22]){
const up=new THREE.Mesh(
new THREE.BoxGeometry(L*0.020,B*0.115,islW*0.34),dark);
up.position.set(L*0.038,tiers[0][2]+B*0.0575,zz);
isl.add(up);
}
for(const f of[[-1,0],[1,0],[0,-1],[0,1]]){
const pan=new THREE.Mesh(
new THREE.BoxGeometry(f[0]?L*0.008:L*0.016,B*0.058,
f[0]?islW*0.55:islW*0.06),radarM);
const py=tiers[0][2]+B*0.052;
const vv=lv[1],sh2=vv.h*CANT*((py-vv.y0) / vv.h);
if(f[0]){
pan.position.set(vv.cx+f[0]*(vv.a-sh2-L*0.004+0.19),py,0);
pan.rotation.z=f[0]*CANT;
}else{
pan.position.set(vv.cx,py,f[1]*(vv.b-sh2+islW*0.006));
pan.rotation.x=-f[1]*CANT;
}
isl.add(pan);
}
const mastTop=tiers.reduce((a,t)=>a+t[2],0);
const mast=new THREE.Mesh(new THREE.CylinderGeometry(B*0.005,B*0.011,B*0.26,8),dark);
mast.position.set(-L*0.014,mastTop+B*0.13,0);
isl.add(mast);
for(const yq of[0.10,0.19]){
const yard=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.0035,B*0.0035,islW*(1.05-yq*2.0),6),dark);
yard.rotation.x=Math.PI / 2;
yard.position.set(-L*0.014,mastTop+B*yq,0);
isl.add(yard);
}
isl.position.set(L*0.06,y+B*0.022,ISL*deckW*0.40);
group.add(tag(isl,'island','The island',
'Everything that cannot be under the deck: bridge, flying control, uptakes and radar. It is to starboard because a going-around aircraft swings to port.'));
for(const u of[0.30,0.62]){
const lift=new THREE.Mesh(new THREE.BoxGeometry(L*0.055,B*0.008,deckW*0.13),grey);
lift.position.set((u-0.5)*L,y+B*0.0225,ISL*deckW*0.44);
group.add(tag(lift,'flightdeck','Deck-edge lift',
'Aircraft come up from the hangar on the deck edge rather than through the middle, so a lift out of action does not cut the flight deck in half. Flush with the deck when raised — it is a piece of the deck that moves.'));
}
const paintW=new THREE.MeshStandardMaterial({color:0xd8d6cc,roughness:0.95});
const paintY=new THREE.MeshStandardMaterial({color:0xc8a63a,roughness:0.95});
const yTop=y+B*0.024;
const cl=new THREE.Mesh(new THREE.BoxGeometry(L*0.55,B*0.003,deckW*0.012),paintW);
cl.position.set(LS.cx,yTop,LS.cz);
cl.rotation.y=LS.rot;
group.add(tag(cl,'flightdeck','Landing centreline',
'The line a pilot flies down on approach. It runs along the angled deck, not the ship.'));
const fl=new THREE.Mesh(new THREE.BoxGeometry(L*0.52,B*0.003,deckW*0.008),paintY);
fl.position.set(LS.cx-L*0.01,yTop,LS.cz+ISL*deckW*0.16);
fl.rotation.y=LS.rot;
group.add(tag(fl,'flightdeck','Foul line',
'Nothing and nobody may be inside this line while an aircraft is coming aboard.'));
for(let w=0;w<3;w++){
const along=L*(0.185+w*0.04);
const wire=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.0025,B*0.0025,deckW*0.24,5),
new THREE.MeshStandardMaterial({color:0x1a1d20,roughness:0.6,metalness:0.5}));
wire.rotation.x=Math.PI / 2;
wire.rotation.y=LS.rot;
wire.position.set(LS.cx+along*aftX,yTop+B*0.002,LS.cz+along*aftZ);
group.add(tag(wire,'flightdeck','Arrestor wire',
'A hook catches one of three and pays it out against the arresting engine below decks: about 240 km/h to a stop in roughly a hundred metres.'));
}
for(const c of[[-0.30,-ISL*deckW*0.22],[-0.30,ISL*deckW*0.10],[-0.06,-ISL*deckW*0.26]]){
const cat=new THREE.Mesh(new THREE.BoxGeometry(L*0.28,B*0.003,deckW*0.020),paintW);
cat.position.set(c[0]*L,yTop,c[1]);
if(c[0]>-0.2)cat.rotation.y=LS.rot;
group.add(tag(cat,'flightdeck','Catapult track',
'Electromagnetic on this class rather than steam. A linear motor can be tuned to the aircraft, so it will throw something light without tearing it apart.'));
}
if(S.deckPark)buildDeckPark(S,group,y);
}
function airframeGeometries(){
const stations=[
[-11.0,0.10,0.10,1.55],
[-9.2,0.52,0.50,1.55],
[-6.0,0.95,0.72,1.52],
[-3.0,0.95,0.75,1.55],
[0.5,0.95,0.72,1.52],
[4.0,0.85,0.62,1.47],
[7.5,0.48,0.38,1.42]];
const K=12,pos=[],idx=[];
const se=(v,m)=>m*Math.sign(v)*Math.pow(Math.abs(v),2 / 2.5);
stations.forEach(([x,w,h,yc])=>{
for(let k=0;k<K;k++){const th=(k / K)*2*Math.PI;
pos.push(x,yc+se(Math.sin(th),h),se(Math.cos(th),w));}
});
for(let s=0;s<stations.length-1;s++)
for(let k=0;k<K;k++){
const a=s*K+k,b=s*K+(k+1)%K;
idx.push(a,a+K,b,b,a+K,b+K);
}
const c0=pos.length / 3;pos.push(-11.0,1.55,0);
for(let k=0;k<K;k++)idx.push(c0,k,(k+1)%K);
const c1=pos.length / 3;pos.push(7.5,1.42,0);
const last=(stations.length-1)*K;
for(let k=0;k<K;k++)idx.push(c1,last+(k+1)%K,last+k);
const fus=new THREE.BufferGeometry();
fus.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
fus.setIndex(idx);fus.computeVertexNormals();
const plate=(pts,t)=>{
const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));
const g=new THREE.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false});
g.translate(0,0,-t / 2);
return g;
};
return{
fus,
canopy:new THREE.SphereGeometry(1,8,6),
wing:plate([[-4.2,1.0],[-2.4,1.6],[-0.6,4.3],[1.4,4.3],[1.6,1.0]],0.15),
tip:plate([[-0.6,0.0],[1.4,0.0],[1.05,1.9],[0.5,2.4],[-0.3,2.4]],0.13),
fin:plate([[3.6,0.0],[5.2,2.9],[6.5,2.9],[6.7,1.0],[6.3,0.0]],0.16),
stab:plate([[5.3,0.5],[6.5,2.3],[7.4,2.3],[7.8,1.2],[7.6,0.5]],0.12),
};
}
function buildAircraft(mats,G){
const ac=new THREE.Group();
ac.add(new THREE.Mesh(G.fus,mats.acSkin));
const can=new THREE.Mesh(G.canopy,mats.acGlass);
can.scale.set(1.5,0.55,0.62);can.position.set(-4.6,2.30,0);
ac.add(can);
for(const s of[-1,1]){
const wing=new THREE.Mesh(G.wing,mats.acSkin);
wing.rotation.x=s*Math.PI / 2;
wing.position.y=2.0;
ac.add(wing);
const tip=new THREE.Mesh(G.tip,mats.acSkin);
tip.rotation.x=s*0.25;
tip.position.set(0,2.0,s*4.3);
ac.add(tip);
const fin=new THREE.Mesh(G.fin,mats.acSkin);
fin.rotation.x=s*0.30;
fin.position.set(0,2.05,s*0.78);
ac.add(fin);
const stab=new THREE.Mesh(G.stab,mats.acSkin);
stab.rotation.x=s*Math.PI / 2;
stab.position.y=1.5;
ac.add(stab);
const mg=new THREE.Mesh(new THREE.CylinderGeometry(0.10,0.10,1.25,6),mats.acDark);
mg.position.set(1.1,0.62,s*0.92);ac.add(mg);
}
const ng=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,0.85,6),mats.acDark);
ng.position.set(-6.3,0.43,0);ac.add(ng);
return ac;
}
function buildDeckPark(S,group,yDeck){
const L=S.lwl,deckW=S.flightDeck;
const mats={
acSkin:new THREE.MeshStandardMaterial({color:0x646b71,roughness:0.88,metalness:0.10}),
acGlass:new THREE.MeshStandardMaterial({color:0x1d2a2b,roughness:0.18,metalness:0.42}),
acDark:new THREE.MeshStandardMaterial({color:0x2b3036,roughness:0.70,metalness:0.20}),
};
const spots=[
[-0.43,0.30,2.45],[-0.38,0.30,2.30],[-0.33,0.30,2.55],[-0.28,0.30,2.40],
[0.19,0.33,1.85],[0.245,0.33,2.05],[0.30,0.33,1.90],[0.355,0.33,2.10],
[0.40,0.23,2.95],[0.455,0.23,3.05],[0.40,0.32,2.90],[0.455,0.32,3.10],
];
const yTop=yDeck+S.beam*0.0225;
const ISL=islandSide(S);
const G=airframeGeometries();
for(let i=0;i<Math.min(S.deckPark,spots.length);i++){
const ac=buildAircraft(mats,G);
ac.position.set(spots[i][0]*L,yTop,ISL*spots[i][1]*deckW);
ac.rotation.y=ISL*spots[i][2];
group.add(tag(ac,'aircraft'));
}
}
function turretStations(S){
const n=S.turrets||0;
if(S.turretAt&&S.turretAt.length)return S.turretAt.slice(0,n);
return(n===3?[0.24,0.34,0.78]:[0.22,0.32,0.70,0.80]).slice(0,n);
}
function turretRadius(S){
return Math.min(S.beam*0.22,(S.calibre||0.40)*15.4);
}
function gunhouse(S,R,cal,barrels,riser,mats){
const B=S.beam;
const steel=mats.turretSteel||(mats.turretSteel=
new THREE.MeshStandardMaterial({color:0x5c6167,roughness:0.62,metalness:0.35}));
const dark=mats.turretDark||(mats.turretDark=
new THREE.MeshStandardMaterial({color:0x3a4046,roughness:0.58,metalness:0.40}));
const g=new THREE.Group();
const barbH=R*0.55+riser+0.5;
const barb=new THREE.Mesh(new THREE.CylinderGeometry(R*1.02,R*1.02,barbH,20),dark);
barb.position.y=R*0.55-barbH / 2;
g.add(tag(barb,'turret','Barbette',
'The armoured cylinder running down to the magazine. The turret revolves on top of it; this is the part that actually carries the load and the armour.'));
const tur=new THREE.Mesh(new THREE.CylinderGeometry(R*0.78,R*1.05,R*0.62,20),steel);
tur.position.y=R*0.83;
tur.scale.x=1.28;
g.add(tag(tur,'turret','Turret',
'Gunhouse for the main battery. Its face carries the heaviest armour on the ship, because that is what an enemy shell is aimed at.'));
const barrelL=cal*(S.calLen||45);
for(let b=0;b<barrels;b++){
const off=(b-(barrels-1) / 2)*cal*2.6;
const gun=new THREE.Mesh(
new THREE.CylinderGeometry(cal*0.52,cal*0.62,barrelL,12),dark);
gun.rotation.z=Math.PI / 2;
gun.position.set(-(R*0.85+barrelL / 2-R*0.45),R*0.90,off);
g.add(tag(gun,'turret','Main gun',
'The calibre is the ship. Everything else — the armour, the beam, the displacement — is arranged around carrying these and surviving their equals.'));
}
if(cal>=0.2){
const rf=new THREE.Mesh(
new THREE.CylinderGeometry(cal*0.55,cal*0.55,R*2+cal*2,10),dark);
rf.rotation.x=Math.PI / 2;
rf.position.set(R*0.72,R*1.05,0);
g.add(tag(rf,'turret','Turret rangefinder',
'The optical rangefinder across the rear of the gunhouse — its ears stick out both sides. Yamato\'s were 15 m across, the largest ever put in a turret.'));
}
return g;
}
function buildTurrets(S,group,mats){
const n=S.turrets||0;
if(!n)return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const cal=S.calibre||0.40;
const barrels=S.barrels||3;
const stations=turretStations(S);
const raise=S.turretRaise||stations.map((u,i)=>(n>=3&&i===1)?1:0);
const sides=S.turretSide||[];
stations.forEach((u,i)=>{
const base=H.deck(u);
const raised=raise[i]?B*0.085:0;
const R=turretRadius(S);
const side=sides[i]||0;
const g=gunhouse(S,R,cal,barrels,raised,mats);
const z=side?side*(Math.abs(surfacePoint(S,H,u,1.0)[2])-R*1.02):0;
g.position.set((u-0.5)*L,base+raised,z);
if(!side&&u>0.5)g.rotation.y=Math.PI;
group.add(tag(g,'turret'));
});
}
function buildCitadel(S,group,mats){
if(!S.turrets)return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const stations=turretStations(S);
const R=turretRadius(S);
const tSides=S.turretSide||[];
const centre=stations.filter((u,i)=>!tSides[i]);
const wings=stations.map((u,i)=>({u,s:tSides[i]||0})).filter(w=>w.s)
.map(w=>({u:w.u,z:Math.abs(surfacePoint(S,H,
Math.max(0.001,Math.min(0.999,w.u)),1.0)[2])-R*1.02}));
const fwd=centre.filter(u=>u<0.5),aft=centre.filter(u=>u>=0.5);
const m=(R*1.40) / L;
let uA=fwd.length?Math.max(...fwd)+m:0.36;
let uB=aft.length?Math.min(...aft)-m:0.68;
const towerU=S.towerAt!==undefined?S.towerAt
:(S.masts&&S.masts[0])?S.masts[0].at:(uA+0.03);
uA=Math.min(uA,towerU-(B*0.20) / L);
const wall=new THREE.MeshStandardMaterial({color:0x666c73,roughness:0.60,metalness:0.22,
side:THREE.DoubleSide});
const dark=new THREE.MeshStandardMaterial({color:0x4b5157,roughness:0.58,metalness:0.25});
const glaze=new THREE.MeshStandardMaterial({color:0x171b1f,roughness:0.35,metalness:0.30});
(S.secondaries||[]).forEach(sec=>{
if(sec.wing)return;
const rB=(B*(sec.scale||0.085)*1.15) / L;
uA=Math.min(uA,sec.at-rB);
uB=Math.max(uB,sec.at+rB);
});
const g=new THREE.Group();
const base=H.deck((uA+uB) / 2);
const dh=B*0.080;
const tierHalf=(u,t)=>{
const full=Math.max(B*0.06,
Math.abs(surfacePoint(S,H,Math.max(0.001,Math.min(0.999,u)),1.0)[2])-B*0.06
-t*B*0.045);
let half=full;
for(const w of wings){
const du=Math.abs(u-w.u)*L,hard=R*1.40,reach=R*1.75;
if(du>=reach)continue;
const capW=Math.max(B*0.055,w.z-R*1.12);
const e=Math.max(0,(du-hard) / (reach-hard));
half=Math.min(half,capW+(full-capW)*e*e);
}
return half;
};
const tiers=[[uA,uB],[uA+0.012,uB-0.045]];
const tierTop=[];
tiers.forEach(([a,b],t)=>{
const NU=40;
const y0=base+dh*t-(t===0?0.4:0);
const y1=base+dh*(t+1);
const tp=[],ti=[];
for(let k=0;k<=NU;k++){
const u=a+(b-a)*k / NU;
const half=tierHalf(u,t);
const x=(u-0.5)*L;
tp.push(x,y0,-half,x,y0,half,x,y1,-half,x,y1,half);
}
for(let k=0;k<NU;k++){
const A0=k*4,B0=A0+4;
ti.push(A0,B0,A0+2,A0+2,B0,B0+2);
ti.push(A0+1,A0+3,B0+1,A0+3,B0+3,B0+1);
ti.push(A0+2,B0+2,A0+3,A0+3,B0+2,B0+3);
}
for(const e of[0,NU*4])ti.push(e,e+2,e+1,e+1,e+2,e+3);
const tg=new THREE.BufferGeometry();
tg.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));
tg.setIndex(ti);tg.computeVertexNormals();
g.add(tag(new THREE.Mesh(tg,wall),'superstructure',
t===0?'Citadel deck':'Shelter deck'));
tierTop.push(y1);
});
const towerH=S.towerH!==undefined?S.towerH:B*0.55;
const K=Math.max(2,Math.min(6,Math.round(towerH / (B*0.11))));
const tx=(towerU-0.5)*L;
const levels=[];
let y=tierTop[0];
for(let k=0;k<K;k++){
const f=k / Math.max(1,K-1);
const w=B*(0.34-0.20*f),d=B*(0.40-0.22*f);
const lh=(base+towerH-tierTop[0]) / K;
levels.push({y0:y,lh,w,d});
y+=lh;
}
{
const PIER=0.15,REV=0.28,HEEL=0.30;
const sec=levels.map((lv,k)=>{
const a=lv.d / 2,b=lv.w / 2;
const cf=b*0.42,cb=b*0.22;
return{
y0:lv.y0,y1:lv.y0+lv.lh,a,b,cf,cb,
xr:Math.min(a*0.45,a-cf-PIER-0.10,a-cb-PIER-0.10),
zr:Math.max(0.30,b-cf-PIER-0.10),
win:k>=K-2
};
});
const NS=Math.max(2,Math.round(sec[K-1].xr / 0.55));
const NF=Math.max(2,Math.round(sec[K-1].zr / 0.55));
const sta=[];
sec.forEach((v,k)=>{
sta.push({v,y:k?v.y0:v.y0-HEEL,d:0});
if(v.win){
const lo=v.y0+(v.y1-v.y0)*0.47,hi=v.y0+(v.y1-v.y0)*0.77;
sta.push({v,y:lo,d:0},{v,y:lo+0.02,d:REV},
{v,y:hi-0.02,d:REV},{v,y:hi,d:0});
}
sta.push({v,y:v.y1,d:0});
});
const ring=(st)=>{
const v=st.v,a=v.a,b=v.b,cf=v.cf,cb=v.cb,d=st.d;
const pts=[];
const P=(x,z,w)=>pts.push([x,z,!!w]);
const runE=(r,n)=>{
const e=[];
for(let j=0;j<=n;j++){
const t=r-(j / n)*2*r;
e.push([t+PIER,j>0],[t+PIER,false],
[t-PIER,false],[t-PIER,j<n]);
}
return e;
};
const sE=runE(v.xr,NS),fE=runE(v.zr,NF);
P(a,-(b-cb));P(a,-(b-cb));
P(a,b-cb);P(a,b-cb);
P(a-cb,b);P(a-cb,b);
sE.forEach(([x,w])=>P(x,b-(w?d:0),w));
P(-a+cf,b);P(-a+cf,b);
P(-a,b-cf);P(-a,b-cf);
fE.forEach(([z,w])=>P(-a+(w?d:0),z,w));
P(-a,-(b-cf));P(-a,-(b-cf));
P(-a+cf,-b);P(-a+cf,-b);
sE.slice().reverse().forEach(([x,w])=>P(x,-(b-(w?d:0)),w));
P(a-cb,-b);P(a-cb,-b);
return pts;
};
const pos=[],flag=[];
const rings=sta.map(st=>ring(st));
const KP=rings[0].length;
const addRing=(r,ya)=>{
const b0=pos.length / 3;
r.forEach(([x,z,w])=>{pos.push(x,ya,z);flag.push(w);});
return b0;
};
const bases=sta.map((st,i)=>addRing(rings[i],st.y));
const iWall=[],iGlass=[];
const row=(A,Bq,glassRow)=>{
for(let k=0;k<KP;k++){
const a2=A+k,b2=A+(k+1)%KP;
const pane=glassRow&&flag[a2]&&flag[b2];
(pane?iGlass:iWall).push(a2,Bq+k,b2,b2,Bq+k,Bq+(k+1)%KP);
}
};
const shared=s=>sta[s].v===sta[s+1].v&&sta[s].d===sta[s+1].d;
for(let s=0;s<sta.length-1;s++)
if(shared(s))row(bases[s],bases[s+1],sta[s].d>0);
for(let s=0;s<sta.length-1;s++)
if(!shared(s))
row(addRing(rings[s],sta[s].y),addRing(rings[s+1],sta[s+1].y),false);
const R0=addRing(rings[0],sta[0].y);
const c0=pos.length / 3;pos.push(0,sta[0].y,0);flag.push(false);
for(let k=0;k<KP;k++)iWall.push(c0,R0+k,R0+(k+1)%KP);
const RT=addRing(rings[sta.length-1],sta[sta.length-1].y);
const cT=pos.length / 3;pos.push(0,sta[sta.length-1].y,0);flag.push(false);
for(let k=0;k<KP;k++)iWall.push(cT,RT+(k+1)%KP,RT+k);
const tg=new THREE.BufferGeometry();
tg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
tg.setIndex(iWall.concat(iGlass));
tg.addGroup(0,iWall.length,0);
tg.addGroup(iWall.length,iGlass.length,1);
tg.computeVertexNormals();
const tw=new THREE.Mesh(tg,[wall,glaze]);
tw.position.set(tx,0,0);
g.add(tag(tw,'superstructure','Bridge tower',
'The tower foremast, one welded structure: the compass platform at its head behind rows of glazing let into the face, and beneath it fire control, flag space and the searchlight platforms, stacked because the centreline is the only real estate there is.'));
}
const rf=new THREE.Mesh(new THREE.CylinderGeometry(B*0.016,B*0.016,B*0.40,10),dark);
rf.rotation.x=Math.PI / 2;
rf.position.set(tx,y+B*0.020,0);
g.add(tag(rf,'superstructure','Main rangefinder',
'The primary optical rangefinder for the main battery, at the highest point that will hold one: range accuracy is baseline times height.'));
if(S.searchlights){
const nPairs=Math.min(Math.ceil(S.searchlights / 2),Math.max(1,K-2));
const webShape=new THREE.Shape(
[[-1.45,-0.10],[0.90,-0.10],[0.90,-0.30],
[0.31,-0.34],[-0.28,-0.47],[-0.86,-0.68],[-1.45,-0.98]]
.map(p=>new THREE.Vector2(p[0],p[1])));
const web=new THREE.ExtrudeGeometry(webShape,{depth:0.08,bevelEnabled:false});
web.translate(0,0,-0.04);
web.rotateY(-Math.PI / 2);
const wp=(web.index?web.toNonIndexed():web).attributes.position;
const bkPos=[];
for(const wx of[-0.51,0,0.51])
for(let i=0;i<wp.count;i++)
bkPos.push(wp.getX(i)+wx,wp.getY(i),wp.getZ(i));
const bkGeo=new THREE.BufferGeometry();
bkGeo.setAttribute('position',new THREE.Float32BufferAttribute(bkPos,3));
bkGeo.computeVertexNormals();
for(let p=0;p<nPairs;p++){
const lv=levels[Math.min(1+p,K-1)];
for(const sgn of[1,-1]){
const zc=sgn*(lv.w / 2+1.25);
const sl=new THREE.Group();
const bk=new THREE.Mesh(bkGeo,dark);
if(sgn<0)bk.rotation.y=Math.PI;
sl.add(tag(bk,'searchlight','Platform bracket'));
const plat=new THREE.Mesh(new THREE.CylinderGeometry(1.55,1.35,0.28,12),dark);
sl.add(tag(plat,'searchlight','Searchlight platform'));
const ped=new THREE.Mesh(new THREE.CylinderGeometry(0.32,0.42,0.65,10),dark);
ped.position.y=0.45;
sl.add(ped);
const dr=new THREE.Mesh(new THREE.CylinderGeometry(0.78,0.78,0.95,14),wall);
dr.rotation.x=Math.PI / 2;
dr.position.y=1.35;
sl.add(tag(dr,'searchlight','Searchlight'));
const face=new THREE.Mesh(new THREE.CylinderGeometry(0.70,0.70,0.10,14),glaze);
face.rotation.x=Math.PI / 2;
face.position.set(0,1.35,sgn*0.50);
sl.add(tag(face,'searchlight','Searchlight mirror'));
sl.position.set(tx,lv.y0+0.55,zc);
g.add(tag(sl,'searchlight'));
}
}
}
(S.secondaries||[]).forEach(sec=>{
const R2=B*(sec.scale||0.085);
const lvl=sec.deck||0;
const posns=sec.wing
?[1,-1].map(sgn=>({z:sgn*(tierHalf(sec.at,1)-R2*1.15),
y:tierTop[1]-0.15,
rot:sec.at>towerU?Math.PI:0,riser:0}))
:[{z:0,y:tierTop[0]+dh*lvl-0.15,
rot:sec.at>towerU?Math.PI:0,riser:dh*lvl}];
posns.forEach(p=>{
const sg=gunhouse(S,R2,sec.cal||0.15,sec.barrels||3,p.riser,mats);
sg.position.set((sec.at-0.5)*L,p.y,p.z);
sg.rotation.y=p.rot;
g.add(tag(sg,'turret','Secondary battery'));
});
});
buildAA(S,g,{tierTop,tierHalf,dh},mats);
buildAALight(S,g,{tierTop,tierHalf,dh},mats);
group.add(tag(g,'superstructure'));
}
function aaHouseGeometry(){
const R0=[[-0.78,1.00],[0.78,1.00],[1.20,0.58],[1.20,-0.70],
[0.90,-1.00],[-0.90,-1.00],[-1.20,-0.70],[-1.20,0.58]];
const R2=[[-0.72,0.62],[0.72,0.62],[1.04,0.34],[1.04,-0.62],
[0.78,-0.86],[-0.78,-0.86],[-1.04,-0.62],[-1.04,0.34]];
const rings=[{y:0,p:R0},{y:0.95,p:R0},{y:1.70,p:R2}];
const v=[];
const tri=(a,b,c)=>v.push(...a, ...b, ...c);
const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
const n=R0.length;
for(let r=0;r+1<rings.length;r++)
for(let i=0;i<n;i++){
const j=(i+1)%n,lo=rings[r],hi=rings[r+1];
quad([lo.p[i][0],lo.y,lo.p[i][1]],[lo.p[j][0],lo.y,lo.p[j][1]],
[hi.p[j][0],hi.y,hi.p[j][1]],[hi.p[i][0],hi.y,hi.p[i][1]]);
}
const cen=ring=>{
let x=0,z=0;
for(const p of ring.p){x+=p[0];z+=p[1];}
return[x / n,ring.y,z / n];
};
const top=rings[2],bot=rings[0],cT=cen(top),cB=cen(bot);
for(let i=0;i<n;i++){
const j=(i+1)%n;
tri(cT,[top.p[i][0],top.y,top.p[i][1]],[top.p[j][0],top.y,top.p[j][1]]);
tri(cB,[bot.p[j][0],bot.y,bot.p[j][1]],[bot.p[i][0],bot.y,bot.p[i][1]]);
}
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
geo.computeVertexNormals();
return geo;
}
function aaLightShieldGeometry(){
const RX=0.92,RZ=0.78,T=0.05,H=1.25,TOP=0.65,N=7;
const th0=-Math.PI*7 / 12,th1=Math.PI*7 / 12;
const sta=[];
for(let k=0;k<=N;k++){
const th=th0+(th1-th0)*k / N;
sta.push([Math.sin(th),Math.cos(th)]);
}
const pt=(k,s,rx,rz,y)=>[sta[k][0]*rx*s,y,sta[k][1]*rz*s];
const oB=k=>pt(k,1,RX,RZ,0),oT=k=>pt(k,TOP,RX,RZ,H);
const iB=k=>pt(k,1,RX-T,RZ-T,0),iT=k=>pt(k,TOP,RX-T,RZ-T,H);
const v=[];
const tri=(a,b,c)=>v.push(...a, ...b, ...c);
const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
for(let k=0;k<N;k++){
quad(oB(k),oB(k+1),oT(k+1),oT(k));
quad(iB(k+1),iB(k),iT(k),iT(k+1));
quad(oT(k),oT(k+1),iT(k+1),iT(k));
quad(oB(k+1),oB(k),iB(k),iB(k+1));
}
quad(oB(0),oT(0),iT(0),iB(0));
quad(oT(N),oB(N),iB(N),iT(N));
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
geo.computeVertexNormals();
return geo;
}
function buildAA(S,g,T,mats){
if(!S.aa||!S.aa.length)return;
const B=S.beam,L=S.lwl;
const steel=mats.turretSteel||(mats.turretSteel=
new THREE.MeshStandardMaterial({color:0x5c6167,roughness:0.62,metalness:0.35}));
const dark=mats.turretDark||(mats.turretDark=
new THREE.MeshStandardMaterial({color:0x3a4046,roughness:0.58,metalness:0.40}));
const houseGeo=aaHouseGeometry();
S.aa.forEach(m=>{
const cal=m.cal||0.127;
const barrelL=cal*(m.calLen||40);
for(const sgn of[1,-1]){
const z=sgn*(T.tierHalf(m.at,1)-2.0);
const mount=new THREE.Group();
const plat=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,0.35,16),dark);
plat.position.y=0.175;
mount.add(tag(plat,'aa','Gun platform'));
const ped=new THREE.Mesh(new THREE.CylinderGeometry(0.7,0.85,1.1,12),dark);
ped.position.y=0.9;
mount.add(ped);
const shield=new THREE.Mesh(houseGeo,steel);
shield.position.y=1.25;
if(sgn<0)shield.rotation.y=Math.PI;
mount.add(tag(shield,'aa','High-angle mount'));
for(const off of[-0.55,0.55]){
const gun=new THREE.Mesh(
new THREE.CylinderGeometry(cal*0.55,cal*0.7,barrelL,8),dark);
gun.rotation.x=sgn*(Math.PI / 2-0.7);
gun.position.set(off,2.6+Math.cos(0.7)*barrelL*0.30,
sgn*Math.sin(0.7)*barrelL*0.35);
mount.add(tag(gun,'aa','High-angle gun'));
}
mount.position.set((m.at-0.5)*L,T.tierTop[1],z);
g.add(tag(mount,'aa'));
}
});
}
function buildAALight(S,g,T,mats){
if(!S.aaLight||!S.aaLight.length)return;
const B=S.beam,L=S.lwl;
const steel=mats.turretSteel||(mats.turretSteel=
new THREE.MeshStandardMaterial({color:0x5c6167,roughness:0.62,metalness:0.35}));
const dark=mats.turretDark||(mats.turretDark=
new THREE.MeshStandardMaterial({color:0x3a4046,roughness:0.58,metalness:0.40}));
const wrapGeo=aaLightShieldGeometry();
S.aaLight.forEach(m=>{
for(const sgn of[1,-1]){
const mount=new THREE.Group();
const drum=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.25,2.4,14),dark);
drum.position.y=1.0;
mount.add(tag(drum,'aaLight','Bandstand'));
const tub=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,0.5,14),dark);
tub.position.y=2.4;
mount.add(tag(tub,'aaLight','Gun tub'));
const ped=new THREE.Mesh(new THREE.CylinderGeometry(0.38,0.5,0.8,10),dark);
ped.position.y=3.0;
mount.add(ped);
const shield=new THREE.Mesh(wrapGeo,steel);
shield.position.y=3.275;
if(sgn<0)shield.rotation.y=Math.PI;
mount.add(tag(shield,'aaLight','Triple 25 mm mount'));
for(const off of[-0.34,0,0.34]){
const gun=new THREE.Mesh(
new THREE.CylinderGeometry(0.045,0.06,2.1,6),dark);
gun.rotation.x=sgn*(Math.PI / 2-0.8);
gun.position.set(off,4.35+Math.cos(0.8)*0.65,
sgn*Math.sin(0.8)*0.85);
mount.add(tag(gun,'aaLight','25 mm gun'));
}
mount.position.set((m.at-0.5)*L,T.tierTop[1],
sgn*(T.tierHalf(m.at,1)-1.7));
g.add(tag(mount,'aaLight'));
}
});
}
function floatplaneGeometries(){
const stations=[
[-3.80,0.55,0.55,2.35],
[-3.45,0.58,0.58,2.35],
[-2.85,0.56,0.56,2.35],
[-2.20,0.50,0.52,2.35],
[-0.60,0.46,0.52,2.35],
[1.00,0.40,0.48,2.37],
[2.40,0.30,0.38,2.40],
[3.70,0.19,0.26,2.42],
[4.50,0.10,0.16,2.42],
[5.20,0.03,0.075,2.42]];
const K=12,pos=[],idx=[];
const se=(v,m)=>m*Math.sign(v)*Math.pow(Math.abs(v),2 / 2.5);
stations.forEach(([x,w,h,yc])=>{
for(let k=0;k<K;k++){const th=(k / K)*2*Math.PI;
pos.push(x,yc+se(Math.sin(th),h),se(Math.cos(th),w));}
});
const row=s=>{for(let k=0;k<K;k++){
const a=s*K+k,b=s*K+(k+1)%K;
idx.push(a,a+K,b,b,a+K,b+K);}};
row(0);row(1);
const c0=pos.length / 3;pos.push(-3.80,2.35,0);
for(let k=0;k<K;k++)idx.push(c0,k,(k+1)%K);
const cowlEnd=idx.length;
for(let s=2;s<stations.length-1;s++)row(s);
const c1=pos.length / 3;pos.push(5.20,2.42,0);
const last=(stations.length-1)*K;
for(let k=0;k<K;k++)idx.push(c1,last+(k+1)%K,last+k);
const fus=new THREE.BufferGeometry();
fus.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
fus.setIndex(idx);
fus.addGroup(0,cowlEnd,0);
fus.addGroup(cowlEnd,idx.length-cowlEnd,1);
fus.computeVertexNormals();
const plate=(pts,t)=>{
const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));
const g=new THREE.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false});
g.translate(0,0,-t / 2);
return g;
};
const blade=plate([[-0.05,0.14],[-0.10,0.50],[-0.135,0.85],[-0.11,1.10],
[-0.02,1.235],[0.09,1.13],[0.125,0.88],[0.10,0.50],
[0.05,0.14]],0.055);
blade.rotateY(Math.PI / 2);
return{
fus,
canopy:new THREE.SphereGeometry(1,8,6),
wingHi:plate([[-2.075,0.0],[-2.05,2.0],[-1.98,3.8],[-1.86,4.9],
[-1.62,5.45],[-1.28,5.60],[-0.95,5.52],[-0.70,5.18],
[-0.55,4.60],[-0.44,3.40],[-0.35,1.4],[-0.325,0.0]],0.12),
wingLo:plate([[-1.525,0.0],[-1.505,2.0],[-1.45,3.6],[-1.34,4.6],
[-1.12,5.15],[-0.80,5.40],[-0.46,5.32],[-0.22,4.95],
[-0.06,4.40],[0.05,3.2],[0.115,1.2],[0.125,0.0]],0.12),
fin:plate([[3.95,2.42],[4.02,3.00],[4.18,3.55],[4.45,3.90],[4.80,4.02],
[5.12,3.92],[5.30,3.60],[5.34,3.15],[5.30,2.70],[5.28,2.42]],
0.10),
stab:plate([[3.80,0.0],[3.83,0.9],[3.93,1.35],[4.12,1.60],[4.42,1.70],
[4.72,1.60],[4.92,1.30],[5.00,0.8],[5.04,0.0]],0.10),
blade,
};
}
function buildFloatplane(fm,G){
const ac=new THREE.Group();
const flt=new THREE.Mesh(new THREE.CylinderGeometry(0.40,0.30,6.2,10),fm.skin);
flt.rotation.z=Math.PI / 2;
flt.position.set(-0.6,0.42,0);
ac.add(tag(flt,'floatplane','Main float'));
for(const sx of[-2.1,0.6])
for(const sz of[-0.28,0.28]){
const st=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.055,1.35,6),fm.dark);
st.position.set(sx,1.45,sz);
ac.add(st);
}
const fus=new THREE.Mesh(G.fus,[fm.dark,fm.skin]);
ac.add(tag(fus,'floatplane','Floatplane'));
for(let b=0;b<3;b++){
const bl=new THREE.Mesh(G.blade,fm.dark);
bl.rotation.x=b*2*Math.PI / 3+0.5;
bl.position.set(-3.90,2.35,0);
ac.add(bl);
}
const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.10,0.30,8),fm.dark);
hub.rotation.z=Math.PI / 2;
hub.position.set(-3.98,2.35,0);
ac.add(hub);
const can=new THREE.Mesh(G.canopy,fm.glass);
can.scale.set(1.15,0.40,0.36);
can.position.set(0.30,2.82,0);
ac.add(tag(can,'floatplane','Canopy'));
const fin=new THREE.Mesh(G.fin,fm.skin);
ac.add(tag(fin,'floatplane','Fin'));
for(const s of[-1,1]){
const wHi=new THREE.Mesh(G.wingHi,fm.skin);
wHi.rotation.x=s*Math.PI / 2;
wHi.position.y=3.65;
ac.add(tag(wHi,'floatplane','Upper wing'));
const wLo=new THREE.Mesh(G.wingLo,fm.skin);
wLo.rotation.x=s*Math.PI / 2;
wLo.position.y=1.95;
ac.add(tag(wLo,'floatplane','Lower wing'));
const stab=new THREE.Mesh(G.stab,fm.skin);
stab.rotation.x=s*Math.PI / 2;
stab.position.y=2.60;
ac.add(stab);
for(const sx of[-1.22,-0.68]){
const st=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,1.72,6),fm.dark);
st.position.set(sx,2.8,s*4.55);
ac.add(st);
}
const cb=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.85,6),fm.dark);
cb.position.set(-1.0,3.22,s*0.6);
ac.add(cb);
const tf=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.13,1.5,8),fm.skin);
tf.rotation.z=Math.PI / 2;
tf.position.set(-0.70,1.05,s*4.7);
ac.add(tag(tf,'floatplane','Wingtip float'));
const ts=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.75,6),fm.dark);
ts.position.set(-0.70,1.6,s*4.7);
ac.add(ts);
const wd=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.55,0.14,16),fm.red);
wd.position.set(-1.2,3.65,s*3.4);
ac.add(wd);
}
const fd=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.42,1.10,16),fm.red);
fd.rotation.x=Math.PI / 2;
fd.position.set(1.6,2.38,0);
ac.add(fd);
return ac;
}
function emitBar(out,A,B,w,h,endX){
const ax=[B[0]-A[0],B[1]-A[1],B[2]-A[2]];
const len=Math.hypot(ax[0],ax[1],ax[2]);
const u=[ax[0] / len,ax[1] / len,ax[2] / len];
let nW=[u[2],0,-u[0]];
let m=Math.hypot(nW[0],nW[1],nW[2]);
if(m<1e-6){nW=[1,0,0];m=1;}
nW=[nW[0] / m,nW[1] / m,nW[2] / m];
const nH=[u[1]*nW[2]-u[2]*nW[1],u[2]*nW[0]-u[0]*nW[2],
u[0]*nW[1]-u[1]*nW[0]];
const c=(P,sw,sh)=>{
const p=[P[0]+nW[0]*sw*w / 2+nH[0]*sh*h / 2,
P[1]+nW[1]*sw*w / 2+nH[1]*sh*h / 2,
P[2]+nW[2]*sw*w / 2+nH[2]*sh*h / 2];
if(endX&&Math.abs(u[0])>1e-6){
const t=(P[0]-p[0]) / u[0];
p[0]=P[0];p[1]+=u[1]*t;p[2]+=u[2]*t;
}
return p;
};
const v=[c(A,-1,-1),c(A,1,-1),c(A,1,1),c(A,-1,1),
c(B,-1,-1),c(B,1,-1),c(B,1,1),c(B,-1,1)];
const quad=(a,b,cc,d)=>out.push(v[a],v[b],v[cc],v[a],v[cc],v[d]);
quad(0,3,2,1);quad(4,5,6,7);
quad(0,1,5,4);quad(2,3,7,6);
quad(1,2,6,5);quad(3,0,4,7);
}
function trisGeometry(tris){
const pos=new Float32Array(tris.length*3);
for(let i=0;i<tris.length;i++){
pos[i*3]=tris[i][0];pos[i*3+1]=tris[i][1];pos[i*3+2]=tris[i][2];
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.BufferAttribute(pos,3));
g.computeVertexNormals();
return g;
}
const TR_D=0.90,TR_W=1.40,TR_C=0.14,TR_V=0.10,TR_G=0.09,TR_X=0.10;
function catapultTrussTris(len){
const out=[];
const yB=-TR_D / 2+TR_C / 2,yT=TR_D / 2-TR_C / 2;
const zS=TR_W / 2-TR_C / 2;
const x0=-len / 2,x1=len / 2;
for(const sz of[-1,1]){
emitBar(out,[x0,yB,sz*zS],[x1,yB,sz*zS],TR_C,TR_C);
emitBar(out,[x0,yT,sz*zS],[x1,yT,sz*zS],TR_C,TR_C);
}
const N=Math.max(6,Math.round(len / 1.62));
const px=i=>(x0+TR_C / 2)+(i / N)*(len-TR_C);
for(let i=0;i<=N;i++){
for(const sz of[-1,1])
emitBar(out,[px(i),yB,sz*zS],[px(i),yT,sz*zS],TR_V,TR_V);
emitBar(out,[px(i),yT,-zS],[px(i),yT,zS],TR_X,TR_X);
if(i%2===0&&i<N)
emitBar(out,[px(i),yB,-zS],[px(i),yB,zS],TR_G,TR_G);
}
for(let i=0;i<N;i++)
for(const sz of[-1,1]){
const a=i%2?[px(i),yT,sz*zS]:[px(i),yB,sz*zS];
const b=i%2?[px(i+1),yB,sz*zS]:[px(i+1),yT,sz*zS];
emitBar(out,a,b,TR_G,TR_G);
}
return out;
}
const RL_HH=0.09,RL_HW=0.25,RL_FT=0.045,RL_WEB=0.05,RL_HD=0.06,RL_SLOT=0.055;
function railGirderTris(len){
const out=[],L=len*0.96,x0=-L / 2,x1=L / 2;
const slab=(yLo,yHi,zLo,zHi)=>
emitBar(out,[x0,(yLo+yHi) / 2,(zLo+zHi) / 2],
[x1,(yLo+yHi) / 2,(zLo+zHi) / 2],zHi-zLo,yHi-yLo);
slab(-RL_HH,-RL_HH+RL_FT,-RL_HW,RL_HW);
slab(-RL_HH+RL_FT,RL_HH-RL_HD,-RL_WEB,RL_WEB);
slab(RL_HH-RL_HD,RL_HH,RL_SLOT,RL_HW);
slab(RL_HH-RL_HD,RL_HH,-RL_HW,-RL_SLOT);
return out;
}
const JB_H0=0.60,JB_H1=0.24,JB_C=0.085,JB_L=0.055;
function craneJibTris(jibL){
const out=[];
const x0=-jibL / 2,x1=jibL / 2;
const half=x=>(JB_H0+(JB_H1-JB_H0)*(x-x0) / jibL) / 2-JB_C / 2;
const chord=(sy,sz,x)=>[x,sy*half(x),sz*half(x)];
for(const sy of[-1,1])for(const sz of[-1,1])
emitBar(out,chord(sy,sz,x0),chord(sy,sz,x1),JB_C,JB_C,true);
const M=Math.max(5,Math.round(jibL / 1.4));
const px=i=>x0+(i / M)*jibL;
for(let i=0;i<M;i++){
const a=i%2?1:-1,b=-a;
for(const s of[-1,1])
emitBar(out,chord(a,s,px(i)),chord(b,s,px(i+1)),JB_L,JB_L,true);
}
for(let i=1;i<M;i++)
for(const sy of[-1,1])
emitBar(out,chord(sy,-1,px(i)),chord(sy,1,px(i)),JB_L,JB_L);
for(const x of[x0+JB_C / 2,x1-JB_C / 2]){
for(const sy of[-1,1])
emitBar(out,chord(sy,-1,x),chord(sy,1,x),JB_L,JB_L);
for(const sz of[-1,1])
emitBar(out,chord(-1,sz,x),chord(1,sz,x),JB_L,JB_L);
}
emitBar(out,[x1-0.30,0,0],[x1,0,0],0.34,0.18);
for(const p of out){
p[1]=Math.max(-JB_H0 / 2,Math.min(JB_H0 / 2,p[1]));
p[2]=Math.max(-JB_H0 / 2,Math.min(JB_H0 / 2,p[2]));
}
return out;
}
function buildSternAviation(S,group){
if(!S.catapults)return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const dark=new THREE.MeshStandardMaterial({color:0x4b5157,roughness:0.58,metalness:0.25});
const steel=new THREE.MeshStandardMaterial({color:0x5c6167,roughness:0.62,metalness:0.35});
const u=S.catapults.at||0.92;
const len=S.catapults.lenM||B*0.5;
const deckY=H.deck(u);
const half=Math.abs(surfacePoint(S,H,u,1.0)[2]);
const trussGeo=trisGeometry(catapultTrussTris(len));
const railGeo=trisGeometry(railGirderTris(len));
let portCat=null;
for(const sgn of[1,-1]){
const g=new THREE.Group();
const ped=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.7,1.0,14),dark);
ped.position.y=0.5;
g.add(tag(ped,'catapult','Catapult turntable'));
const beam=new THREE.Mesh(trussGeo,steel);
beam.position.y=1.45;
g.add(tag(beam,'catapult'));
const rail=new THREE.Mesh(railGeo,dark);
rail.position.y=1.99;
g.add(tag(rail,'catapult','Launch rail'));
g.position.set((u-0.5)*L,deckY,sgn*(half-2.6));
g.rotation.y=-sgn*0.6;
group.add(tag(g,'catapult'));
if(sgn===1)portCat=g;
}
if(S.sternCrane){
const g=new THREE.Group();
const uC=Math.min(0.985,u+len*0.75 / L);
const post=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.65,9.0,12),dark);
post.position.y=4.5;
g.add(tag(post,'catapult','Crane post'));
const jibL=len*0.65;
const jib=new THREE.Mesh(trisGeometry(craneJibTris(jibL)),steel);
jib.position.set(Math.cos(0.6)*jibL / 2,9.0+Math.sin(0.6)*jibL / 2,0);
jib.rotation.z=0.6;
g.add(tag(jib,'catapult','Aircraft crane'));
g.position.set((uC-0.5)*L,H.deck(uC),0);
group.add(tag(g,'catapult'));
}
if(S.floatplanes){
const fm={
skin:new THREE.MeshStandardMaterial({color:0x82877e,roughness:0.85,metalness:0.08}),
dark:new THREE.MeshStandardMaterial({color:0x2f3438,roughness:0.70,metalness:0.20}),
glass:new THREE.MeshStandardMaterial({color:0x1d2a2b,roughness:0.18,metalness:0.42}),
red:new THREE.MeshStandardMaterial({color:0x9c2f28,roughness:0.60,metalness:0.05}),
};
const G=floatplaneGeometries();
if(portCat){
const p0=buildFloatplane(fm,G);
p0.position.y=2.08;
p0.rotation.y=Math.PI;
portCat.add(tag(p0,'floatplane'));
}
for(let i=portCat?1:0;i<S.floatplanes;i++){
const p=buildFloatplane(fm,G);
const uP=u-0.045-0.042*(i-1);
const bC=Math.abs(surfacePoint(S,H,uP,1.0)[2]);
p.position.set((uP-0.5)*L,H.deck(uP)+bC*0.035,0);
p.rotation.y=(i%2?-1:1)*0.28;
group.add(tag(p,'floatplane'));
}
}
}
function buildDeckHatches(S,group){
if(!S.deckHatches||!S.deckHatches.length)return;
const H=hullSurface(S);
const L=S.lwl;
const dark=new THREE.MeshStandardMaterial({color:0x3f444a,roughness:0.66,metalness:0.25});
const cover=new THREE.MeshStandardMaterial({color:0x565c61,roughness:0.72,metalness:0.22});
const deckAt=(u,z)=>{
const b=Math.abs(surfacePoint(S,H,u,1.0)[2])||1e-6;
return H.deck(u)+Math.cos(Math.min(1,Math.abs(z) / b)*Math.PI / 2)*b*0.035;
};
S.deckHatches.forEach(hc=>{
const u0=hc.at,zP=(hc.z||0)*Math.abs(surfacePoint(S,H,u0,1.0)[2]);
const y0=deckAt(u0,zP);
const dY=(dx,dz)=>deckAt(u0+dx / L,zP+dz)-y0;
const hx=hc.lenM / 2,hz=hc.widM / 2;
const T=0.14,RIM=0.28,CH=0.04,HEEL=0.25,DROP=0.10;
const GW=0.08,GD=0.04;
const acc={pos:[],nrm:[],idx:[]};
const quad=(p1,p2,p3,p4)=>{
const b=acc.pos.length / 3;
acc.pos.push(p1[0],p1[1],p1[2],p2[0],p2[1],p2[2],
p3[0],p3[1],p3[2],p4[0],p4[1],p4[2]);
const ux=p2[0]-p1[0],uy=p2[1]-p1[1],uz=p2[2]-p1[2];
const vx=p4[0]-p1[0],vy=p4[1]-p1[1],vz=p4[2]-p1[2];
const n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];
const m=Math.hypot(n[0],n[1],n[2])||1;
for(let k=0;k<4;k++)acc.nrm.push(n[0] / m,n[1] / m,n[2] / m);
acc.idx.push(b,b+1,b+2,b,b+2,b+3);
};
const sect=[[0,-HEEL],[0,RIM-CH],[CH,RIM],[T,RIM],[T,RIM-DROP]];
const NX=Math.max(2,Math.round(hc.lenM / 2.5));
const NZ=Math.max(2,Math.round(hc.widM / 1.5));
const P=(x,h,z)=>[x,h+dY(x,z),z];
for(let s=0;s<sect.length-1;s++){
const[i1,h1]=sect[s],[i2,h2]=sect[s+1];
for(const sg of[1,-1]){
for(let k=0;k<NX;k++){
const xa1=(k / NX*2-1)*(hx-i1),xb1=((k+1) / NX*2-1)*(hx-i1);
const xa2=(k / NX*2-1)*(hx-i2),xb2=((k+1) / NX*2-1)*(hx-i2);
const A1=P(xa1,h1,sg*(hz-i1)),B1=P(xb1,h1,sg*(hz-i1));
const A2=P(xa2,h2,sg*(hz-i2)),B2=P(xb2,h2,sg*(hz-i2));
if(sg>0)quad(A1,B1,B2,A2);else quad(B1,A1,A2,B2);
}
for(let k=0;k<NZ;k++){
const za1=(k / NZ*2-1)*(hz-i1),zb1=((k+1) / NZ*2-1)*(hz-i1);
const za2=(k / NZ*2-1)*(hz-i2),zb2=((k+1) / NZ*2-1)*(hz-i2);
const A1=P(sg*(hx-i1),h1,za1),B1=P(sg*(hx-i1),h1,zb1);
const A2=P(sg*(hx-i2),h2,za2),B2=P(sg*(hx-i2),h2,zb2);
if(sg>0)quad(B1,A1,A2,B2);else quad(A1,B1,B2,A2);
}
}
}
const coamIdx=acc.idx.length;
const cx=hx-T,cz=hz-T,yc=RIM-DROP;
const seams=[-cx / 1.5,cx / 1.5];
const edges=[-cx];
for(const sc of seams)edges.push(sc-GW / 2,sc+GW / 2);
edges.push(cx);
const zrow=(x0,x1,yy)=>{
for(let k=0;k<NZ;k++){
const z0=(k / NZ*2-1)*cz,z1=((k+1) / NZ*2-1)*cz;
quad(P(x0,yy,z0),P(x0,yy,z1),P(x1,yy,z1),P(x1,yy,z0));
}
};
for(let i=0;i<edges.length;i+=2)zrow(edges[i],edges[i+1],yc);
for(const sc of seams){
const x0=sc-GW / 2,x1=sc+GW / 2;
zrow(x0,x1,yc-GD);
for(let k=0;k<NZ;k++){
const z0=(k / NZ*2-1)*cz,z1=((k+1) / NZ*2-1)*cz;
quad(P(x0,yc-GD,z0),P(x0,yc-GD,z1),P(x0,yc,z1),P(x0,yc,z0));
quad(P(x1,yc-GD,z1),P(x1,yc-GD,z0),P(x1,yc,z0),P(x1,yc,z1));
}
for(const sg of[1,-1]){
const q=[P(x0,yc-GD,sg*cz),P(x1,yc-GD,sg*cz),
P(x1,yc,sg*cz),P(x0,yc,sg*cz)];
if(sg>0)quad(q[1],q[0],q[3],q[2]);else quad(q[0],q[1],q[2],q[3]);
}
}
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.Float32BufferAttribute(acc.pos,3));
geo.setAttribute('normal',new THREE.Float32BufferAttribute(acc.nrm,3));
geo.setIndex(acc.idx);
geo.addGroup(0,coamIdx,0);
geo.addGroup(coamIdx,acc.idx.length-coamIdx,1);
const g=new THREE.Group();
g.add(tag(new THREE.Mesh(geo,[dark,cover]),'hatch','Stowage hatch'));
g.position.set((u0-0.5)*L,y0,zP);
group.add(tag(g,'hatch'));
});
}
function netDefenceGeom(S){
if(!S.netDefence)return null;
const nd=S.netDefence;
const u0=nd.from!==undefined?nd.from:0.28;
const u1=nd.to!==undefined?nd.to:0.92;
const boomM=12.2;
const slant=14*Math.PI / 180;
const du=boomM*Math.cos(slant) / S.lwl;
const drop=boomM*Math.sin(slant);
const shelfY=hullSurface(S).sheer(0.5)*0.58;
const lastHeel=u1-du;
const n=Math.max(3,Math.round((lastHeel-u0)*S.lwl / 8.3)+1);
const heels=[];
for(let i=0;i<n;i++)heels.push(u0+(lastHeel-u0)*i / (n-1));
return{u0,u1,boomM,du,drop,shelfY,heels};
}
function netShelfVerts(sta,yMid,sgn){
const yT=yMid+0.045,yB=yMid-0.045;
const v=[];
const tri=(a,b,c)=>{
if(sgn<0)v.push(a[0],a[1],-a[2],c[0],c[1],-c[2],b[0],b[1],-b[2]);
else v.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
};
const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
const zi=st=>st.s-0.055;
for(let i=0;i+1<sta.length;i++){
const a=sta[i],b=sta[i+1];
quad([a.x,yT,zi(a)],[a.x,yT,a.zo],[b.x,yT,b.zo],[b.x,yT,zi(b)]);
quad([a.x,yB,a.zo],[a.x,yB,zi(a)],[b.x,yB,zi(b)],[b.x,yB,b.zo]);
quad([a.x,yT,a.zo],[a.x,yB,a.zo],[b.x,yB,b.zo],[b.x,yT,b.zo]);
quad([a.x,yB,zi(a)],[a.x,yT,zi(a)],[b.x,yT,zi(b)],[b.x,yB,zi(b)]);
}
const f=sta[0],l=sta[sta.length-1];
quad([f.x,yT,f.zo],[f.x,yT,zi(f)],[f.x,yB,zi(f)],[f.x,yB,f.zo]);
quad([l.x,yT,zi(l)],[l.x,yT,l.zo],[l.x,yB,l.zo],[l.x,yB,zi(l)]);
return v;
}
function netBracketVerts(x,sT,sBot,zOutTop,yMid,sgn){
const P=[[sT-0.03,yMid],[zOutTop,yMid],
[zOutTop,yMid-0.145],[sBot-0.03,yMid-0.50]];
const v=[];
const tri=(a,b,c)=>{
if(sgn<0)v.push(a[0],a[1],-a[2],c[0],c[1],-c[2],b[0],b[1],-b[2]);
else v.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
};
const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
const F=P.map(p=>[x+0.025,p[1],p[0]]);
const A=P.map(p=>[x-0.025,p[1],p[0]]);
quad(F[0],F[1],F[2],F[3]);
quad(A[3],A[2],A[1],A[0]);
for(let i=0;i<4;i++){
const j=(i+1)%4;
quad(A[i],A[j],F[j],F[i]);
}
return v;
}
function netHingeVerts(){
const v=[];
const tri=(a,b,c)=>v.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
const box=(x0,x1,y0,y1,z0,z1)=>{
quad([x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0]);
quad([x0,y0,z1],[x0,y0,z0],[x1,y0,z0],[x1,y0,z1]);
quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);
quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);
quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);
quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);
};
box(-0.25,0.25,-0.20,0.20,-0.04,0.045);
const P=[[0.02,0.20],[0.21,0.15],[0.28,0.095],
[0.28,-0.095],[0.21,-0.15],[0.02,-0.20]];
for(const xc of[-0.19,0.19]){
const F=P.map(p=>[xc+0.025,p[1],p[0]]);
const A=P.map(p=>[xc-0.025,p[1],p[0]]);
for(let i=1;i+1<6;i++){tri(F[0],F[i],F[i+1]);tri(A[0],A[i+1],A[i]);}
for(let i=0;i<6;i++){
const j=(i+1)%6;
quad(A[i],A[j],F[j],F[i]);
}
}
const N=8,R=0.048,ZC=0.24,Y0=-0.21,Y1=0.21;
const ring=y=>{const r=[];
for(let k=0;k<N;k++){const th=2*Math.PI*k / N;
r.push([R*Math.sin(th),y,ZC+R*Math.cos(th)]);}return r;};
const rB=ring(Y0),rT=ring(Y1);
for(let k=0;k<N;k++){
const j=(k+1)%N;
quad(rB[k],rB[j],rT[j],rT[k]);
}
for(let i=1;i+1<N;i++){tri(rT[0],rT[i],rT[i+1]);tri(rB[0],rB[i+1],rB[i]);}
return v;
}
function buildNetDefence(S,group){
const G=netDefenceGeom(S);
if(!G)return;
const H=hullSurface(S);
const steel=new THREE.MeshStandardMaterial({color:0x363b41,roughness:0.50,metalness:0.60});
const shelfMat=new THREE.MeshStandardMaterial({color:0x4a5057,roughness:0.62,metalness:0.45});
const netMat=new THREE.MeshStandardMaterial({color:0x1f2124,roughness:0.90,metalness:0.15});
const sideAt=(u,h)=>{
const k=Math.max(0,Math.min(1,h / H.sheer(u)));
return surfacePoint(S,H,u,0.62+0.38*k);
};
const sA=G.u0-0.03,sB=Math.min(0.97,G.u1+0.01);
const NSEG=18;
let zMaxOld=-Infinity;
for(let i=0;i<NSEG;i++){
const ua=sA+(sB-sA)*i / NSEG,ub=sA+(sB-sA)*(i+1) / NSEG;
const a=sideAt(ua,G.shelfY),b=sideAt(ub,G.shelfY);
const dx=b[0]-a[0],dz=b[2]-a[2];
const rot=Math.atan2(-dz,dx);
const hx=Math.hypot(dx,dz)*1.06 / 2,hz=0.275;
zMaxOld=Math.max(zMaxOld,(a[2]+b[2]) / 2+0.22+
hx*Math.abs(Math.sin(rot))+hz*Math.abs(Math.cos(rot)));
}
const NST=40;
const sta=[];
for(let i=0;i<=NST;i++){
const u=sA+(sB-sA)*i / NST;
const p=sideAt(u,G.shelfY);
sta.push({u,x:p[0],s:p[2]});
}
let peak=0;
for(let i=1;i<=NST;i++)if(sta[i].s>sta[peak].s)peak=i;
const dOut=zMaxOld-(sta[peak].s+0.495);
for(const st of sta)st.zo=Math.min(st.s+0.495+dOut,zMaxOld);
sta[peak].zo=zMaxOld;
const brU=[];
{
const half=(G.heels[1]-G.heels[0]) / 2;
brU.push(Math.max(sA+0.005,G.heels[0]-half));
for(let i=0;i+1<G.heels.length;i++)brU.push((G.heels[i]+G.heels[i+1]) / 2);
brU.push(Math.min(sB-0.005,G.heels[G.heels.length-1]+half));
}
const shelfVerts=[];
for(const sgn of[1,-1]){
for(const f of netShelfVerts(sta,G.shelfY,sgn))shelfVerts.push(f);
for(const u of brU){
const pT=sideAt(u,G.shelfY),pB=sideAt(u,G.shelfY-0.5);
const zo=Math.min(pT[2]+0.495+dOut,zMaxOld);
for(const f of netBracketVerts(pT[0],pT[2],pB[2],zo-0.10,G.shelfY,sgn))
shelfVerts.push(f);
}
}
const shelfGeo=new THREE.BufferGeometry();
shelfGeo.setAttribute('position',new THREE.Float32BufferAttribute(shelfVerts,3));
shelfGeo.computeVertexNormals();
group.add(tag(new THREE.Mesh(shelfGeo,shelfMat),'net','Net shelf'));
const hingeGeo=new THREE.BufferGeometry();
hingeGeo.setAttribute('position',new THREE.Float32BufferAttribute(netHingeVerts(),3));
hingeGeo.computeVertexNormals();
for(const sgn of[1,-1]){
const pts=[];
for(let i=0;i<=40;i++){
const u=sA+(sB-sA)*i / 40;
const p=sideAt(u,G.shelfY);
pts.push(new THREE.Vector3(p[0],G.shelfY+0.23,sgn*(p[2]+0.30)));
}
const roll=new THREE.Mesh(
new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,0.18,8,false),netMat);
group.add(tag(roll,'net','Torpedo net, rolled'));
for(const uh of G.heels){
const hy=G.shelfY-0.25;
const a=sideAt(uh,hy),b=sideAt(uh+G.du,hy-G.drop);
const A=new THREE.Vector3(a[0],hy,sgn*(a[2]+0.22));
const B=new THREE.Vector3(b[0],hy-G.drop,sgn*(b[2]+0.22));
const dir=B.clone().sub(A);
const boom=new THREE.Mesh(
new THREE.CylinderGeometry(0.13,0.16,dir.length(),10),steel);
boom.position.copy(A).add(B).multiplyScalar(0.5);
boom.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
group.add(tag(boom,'net','Net boom'));
const e=0.01;
const t0=sideAt(uh-e,hy),t1=sideAt(uh+e,hy);
const th=Math.atan2(-(t1[2]-t0[2]),t1[0]-t0[0]);
const hinge=new THREE.Mesh(hingeGeo,steel);
hinge.position.set(a[0],hy,sgn*a[2]);
hinge.rotation.y=sgn>0?th:Math.PI-th;
group.add(tag(hinge,'net','Boom hinge'));
}
}
}
function buildWingSail(S,group,mats){
if(!S.wingSail)return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const u=S.wingAt||0.46;
const base=H.deck(u);
const x=(u-0.5)*L;
const span=L*S.wingSail;
const chord=span*0.27;
const white=new THREE.MeshStandardMaterial({color:0xe9edf0,roughness:0.42,metalness:0.05});
const dark=new THREE.MeshStandardMaterial({color:0x1b2530,roughness:0.30,metalness:0.15});
const wing=new THREE.Group();
const NC=18,NSp=10,wp=[],wi=[];
for(let j=0;j<=NSp;j++){
const v=j / NSp;
const taper=1.0-0.32*v*v;
const yy=v*span;
for(let side=0;side<2;side++){
for(let i=0;i<=NC;i++){
const t=i / NC;
const th=0.115*chord*taper*Math.sin(Math.PI*Math.pow(t,0.58));
wp.push((t-0.5)*chord*taper,yy,(side?-1:1)*th);
}
}
}
const rowW=(NC+1)*2;
for(let j=0;j<NSp;j++)
for(let side=0;side<2;side++)
for(let i=0;i<NC;i++){
const a=j*rowW+side*(NC+1)+i,b=a+rowW;
if(side===0)wi.push(a,a+1,b,a+1,b+1,b);
else wi.push(a,b,a+1,a+1,b,b+1);
}
const wg=new THREE.BufferGeometry();
wg.setAttribute('position',new THREE.Float32BufferAttribute(wp,3));
wg.setIndex(wi);
wg.computeVertexNormals();
const wm=new THREE.Mesh(wg,white);
wing.add(tag(wm,'wing','Wing sail',
'A rigid aerofoil in place of canvas. Nothing to sheet, nothing to reef, nothing to tear — which is what lets the vessel sail for months with nobody aboard.'));
const boom=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.010,B*0.010,chord*2.6,8),dark);
boom.rotation.x=Math.PI / 2;
boom.position.set(0,span*0.46,-chord*1.5);
wing.add(boom);
const vane=new THREE.Mesh(new THREE.BoxGeometry(chord*0.045,span*0.34,chord*0.95),white);
vane.position.set(0,span*0.46,-chord*2.7);
wing.add(tag(vane,'wing','Tail vane',
'A weathervane for the wing. The wing pivots freely on its post and the tail holds it at a set angle to the apparent wind, so it finds and keeps its own trim with no crew.'));
const post=new THREE.Mesh(new THREE.CylinderGeometry(chord*0.075,chord*0.095,B*0.12,14),dark);
post.position.set(x,base+B*0.06,0);
group.add(tag(post,'wing','Wing bearing',
'The wing turns freely on this post. Nothing drives it: the tail vane sets the angle and the wind does the rest.'));
wing.position.set(x,base+B*0.115,0);
wing.rotation.y=0.56;
group.add(tag(wing,'wing'));
const pv=new THREE.MeshStandardMaterial({color:0x141d2b,roughness:0.22,metalness:0.45});
for(const uu of[0.24,0.32,0.62,0.70,0.78]){
const p=new THREE.Mesh(new THREE.BoxGeometry(L*0.055,B*0.008,B*0.42),pv);
p.position.set((uu-0.5)*L,H.deck(uu)+B*0.010,0);
group.add(tag(p,'solar','Solar array',
'Power for the instruments, the computer and the satellite link. With wind for propulsion and sun for electricity, the endurance limit stops being fuel and becomes fouling.'));
}
const pod=new THREE.Mesh(new THREE.CylinderGeometry(B*0.05,B*0.06,B*0.20,12),dark);
pod.position.set((0.84-0.5)*L,H.deck(0.84)+B*0.10,0);
group.add(tag(pod,'sensor','Instrument mast',
'Anemometer, satellite antenna and cameras. Below the waterline the same vessel carries echo sounders and a CTD.'));
}
function buildContainers(S,group,coarse){
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const TEU_L=12.19,TEU_W=2.44,TEU_H=2.59;
const pal=[0xb0442e,0x2f5f86,0x8a8f93,0x3f7a55,0xa8792c,0x6a4a72];
const mats=pal.map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.74,metalness:0.14}));
const box=new THREE.BoxGeometry(TEU_L*0.97,TEU_H*0.95,TEU_W*0.94);
const stack=new THREE.Group();
const deckHalfAt=x=>{
const u=Math.max(0.001,Math.min(0.999,0.5+x / L));
return Math.abs(surfacePoint(S,H,u,1.0)[2]);
};
const deckY=H.deck(0.5);
const DK=2.9;
const N_DECKS=S.deckHouseDecks||8;
const accU=(S.bridgeU!==undefined)?S.bridgeU:0.845;
const accX=L*(accU-0.5),accL=L*0.050,accW=B*0.70;
const casL=L*0.042,casW=B*0.34;
const casX=(S.funnelU!==undefined)?L*(S.funnelU-0.5)
:accX+accL / 2+casL / 2;
const twin=casX-accX>accL;
const hatch=new THREE.MeshStandardMaterial({color:0x3a4048,roughness:0.85,metalness:0.2});
const lash=new THREE.MeshStandardMaterial({color:0x6d7176,roughness:0.7,metalness:0.45});
const pitch=TEU_L*1.06;
const lashM=B*0.02;
const bays=[];
for(let x=-L*0.44+pitch / 2;x+pitch / 2<L*0.48;x+=pitch){
const half=Math.min(B*(S.stowBeamF||0.43),
deckHalfAt(x-pitch / 2),deckHalfAt(x+pitch / 2))-lashM;
const nc=Math.floor((half*2) / (TEU_W*1.02));
if(nc<6)continue;
const aftGapX=twin?accX+accL / 2+3:casX+casL / 2+3;
if(x+pitch / 2>accX-accL / 2-3&&x-pitch / 2<aftGapX)continue;
if(twin&&x+pitch / 2>casX-casL / 2-3&&x-pitch / 2<casX+casL / 2+3)continue;
bays.push([x,nc]);
}
const foreBays=bays.filter(b=>b[0]<accX).length;
bays.forEach(([x,nc],i)=>{
const peak=S.stowTiers||8;
let centreHigh;
if(twin){
if(x<accX)centreHigh=Math.max(4,peak-1-Math.max(0,2-i));
else{
centreHigh=peak;
if(Math.abs(x-casX)<casL / 2+pitch)centreHigh=peak-1;
if(i===bays.length-1)centreHigh=peak-2;
}
}else{
const t=i / Math.max(1,foreBays-1);
centreHigh=x>accX?5
:Math.max(3,Math.round((peak-4)+4*Math.sin(Math.min(1,t*1.3)*Math.PI*0.68)));
}
const stowHalf=nc*TEU_W*1.02 / 2;
const bayY=Math.max(H.deck(Math.max(0.001,0.5+(x-pitch / 2) / L)),
H.deck(Math.min(0.999,0.5+(x+pitch / 2) / L)));
const hc=new THREE.Mesh(
new THREE.BoxGeometry(TEU_L*1.00,TEU_H*0.22,stowHalf*2+1.0),hatch);
hc.position.set(x,bayY+TEU_H*0.11,0);
stack.add(hc);
const highAt=c=>{
const wing=Math.abs(c-(nc-1) / 2) / ((nc-1) / 2||1);
return Math.max(2,Math.round(centreHigh-wing*wing*(twin?1.2:2.6)));
};
if(coarse){
for(let hI=0;hI<centreHigh;hI++){
let n=0;
for(let c=0;c<nc;c++)if(highAt(c)>hI)n++;
if(!n)continue;
const w=n*TEU_W*1.02;
const m=new THREE.Mesh(
new THREE.BoxGeometry(TEU_L*0.97,TEU_H*0.95,w),
mats[(i*7+hI*3)%mats.length]);
m.position.set(x,bayY+TEU_H*(0.22+hI+0.5),0);
stack.add(m);
}
}else{
for(let c=0;c<nc;c++){
const high=highAt(c);
for(let h=0;h<high;h++){
const m=new THREE.Mesh(box,mats[(i*7+c*3+h)%mats.length]);
m.position.set(x,bayY+TEU_H*(0.22+h+0.5),
(c-(nc-1) / 2)*TEU_W*1.02);
stack.add(m);
}
}
}
if(i%3===2&&x<accX){
const lb=new THREE.Mesh(
new THREE.BoxGeometry(TEU_L*0.10,TEU_H*2.1,stowHalf*2+1.2),lash);
lb.position.set(x+TEU_L*0.55,bayY+TEU_H*1.3,0);
stack.add(lb);
}
});
group.add(tag(stack,'container'));
const bulbMat=new THREE.MeshStandardMaterial({color:0x8d2f26,roughness:0.7,metalness:0.2});
const bulbR=S.beam*0.115;
const bulb=new THREE.Mesh(new THREE.SphereGeometry(bulbR,18,12),bulbMat);
bulb.scale.set(2.5,1.0,1.0);
bulb.position.set(-L*0.495,Math.max(-S.draught*0.62,bulbR-S.draught),0);
group.add(tag(bulb,'bulb'));
const steelPale=new THREE.MeshStandardMaterial({color:0xc8c4bb,roughness:0.62});
const fcX=-L*0.46;
const fcY=H.deck(Math.max(0.001,0.5+fcX / L));
const fcHalf=Math.min(deckHalfAt(fcX-L*0.022),deckHalfAt(fcX+L*0.022))-B*0.012;
const fc=new THREE.Mesh(new THREE.BoxGeometry(L*0.044,TEU_H*1.1,fcHalf*2),steelPale);
fc.position.set(fcX,fcY+TEU_H*0.55,0);
group.add(tag(fc,'forecast'));
const white=new THREE.MeshStandardMaterial({color:0xd8d8d4,roughness:0.55});
const dark=new THREE.MeshStandardMaterial({color:0x2a2d31,roughness:0.6,metalness:0.25});
const fm=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.45,12,8),white);
fm.position.set(fcX,fcY+TEU_H*1.1+6,0);
group.add(tag(fm,'mast','Foremast'));
const hs=deckY;
const glassM=new THREE.MeshStandardMaterial({color:0x1d2a2b,roughness:0.18,metalness:0.42});
const houseG=new THREE.Group();
const blockH=N_DECKS*DK;
const blk=new THREE.Mesh(new THREE.BoxGeometry(accL,blockH,accW),white);
blk.position.set(accX,hs+blockH / 2,0);
houseG.add(blk);
const bandG=new THREE.BoxGeometry(0.28,DK*0.30,accW*0.86);
const mullG=new THREE.BoxGeometry(0.34,DK*0.32,0.42);
const nMull=Math.round(accW*0.86 / 2.3);
for(let d=1;d<N_DECKS;d++){
const wy=hs+d*DK+DK*0.62;
for(const side of[-1,1]){
const fx=accX+side*accL / 2;
const band=new THREE.Mesh(bandG,glassM);
band.position.set(fx,wy,0);
houseG.add(band);
for(let m=0;m<=nMull;m++){
const mull=new THREE.Mesh(mullG,white);
mull.position.set(fx,wy,-accW*0.43+(m / nMull)*accW*0.86);
houseG.add(mull);
}
}
}
const stairG=new THREE.BoxGeometry(2.2,blockH*0.82,0.28);
for(const side of[-1,1]){
const st=new THREE.Mesh(stairG,glassM);
st.position.set(accX-accL*0.28,hs+blockH*0.47,side*accW / 2);
houseG.add(st);
}
const whH=DK*1.15,whY=hs+blockH;
const wh=new THREE.Mesh(new THREE.BoxGeometry(accL*0.80,whH,accW),white);
wh.position.set(accX,whY+whH / 2,0);
houseG.add(wh);
const whGlass=new THREE.Mesh(new THREE.BoxGeometry(0.28,whH*0.44,accW*0.92),glassM);
whGlass.position.set(accX-accL*0.40,whY+whH*0.60,0);
houseG.add(whGlass);
const nWm=Math.round(accW*0.92 / 1.7);
for(let m=0;m<=nWm;m++){
const mull=new THREE.Mesh(mullG,white);
mull.position.set(accX-accL*0.40,whY+whH*0.60,-accW*0.46+(m / nWm)*accW*0.92);
houseG.add(mull);
}
const wingSpan=B*1.05;
const wing=new THREE.Mesh(new THREE.BoxGeometry(accL*0.34,0.4,wingSpan),white);
wing.position.set(accX-accL*0.23,whY+0.2,0);
houseG.add(wing);
for(const side of[-1,1]){
const scr=new THREE.Mesh(new THREE.BoxGeometry(accL*0.30,1.15,0.25),glassM);
scr.position.set(accX-accL*0.23,whY+1.0,side*(wingSpan / 2-0.3));
houseG.add(scr);
const run=wingSpan / 2-accW / 2;
const strut=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,Math.hypot(run,DK)*1.02,6),white);
strut.position.set(accX-accL*0.23,whY-DK / 2,side*(accW / 2+run / 2));
strut.rotation.x=side*Math.atan2(run,DK);
houseG.add(strut);
}
group.add(tag(houseG,'bridge'));
const mastG=new THREE.Group();
const mastX=accX+accL*0.10,mastB=whY+whH;
const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.38,8,8),white);
pole.position.set(mastX,mastB+4,0);
mastG.add(pole);
const barG=new THREE.BoxGeometry(0.35,0.28,3.6);
const bar1=new THREE.Mesh(barG,dark);bar1.position.set(mastX,mastB+8.2,0);mastG.add(bar1);
const bar2=new THREE.Mesh(barG,dark);bar2.position.set(mastX,mastB+6.4,0);
bar2.rotation.y=0.6;mastG.add(bar2);
const yardM=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,7,6),white);
yardM.rotation.x=Math.PI / 2;
yardM.position.set(mastX,mastB+5.2,0);
mastG.add(yardM);
group.add(tag(mastG,'mast','Radar mast'));
const boatM=new THREE.MeshStandardMaterial({color:0xcc5a24,roughness:0.5});
for(const side of[-1,1]){
const bG=new THREE.Group();
const by=hs+DK*2.2,bz=side*(accW / 2+1.35);
const boat=new THREE.Mesh(new THREE.CapsuleGeometry(1.35,6.2,4,10),boatM);
boat.rotation.z=Math.PI / 2;
boat.position.set(accX+accL*0.06,by,bz);
bG.add(boat);
for(const dx of[-2.6,2.6]){
const dav=new THREE.Mesh(new THREE.BoxGeometry(0.3,3.4,0.3),white);
dav.position.set(accX+accL*0.06+dx,by+1.7,side*(accW / 2+0.65));
dav.rotation.x=side*0.38;
bG.add(dav);
}
group.add(tag(bG,'boat','Lifeboat'));
}
const casH=twin?TEU_H*((S.stowTiers||8)+0.9):DK*4;
const casMat=twin
?new THREE.MeshStandardMaterial({color:S.topside||'#2a4038',roughness:0.62,metalness:0.22})
:white;
const casing=new THREE.Mesh(new THREE.BoxGeometry(casL,casH,casW),casMat);
casing.position.set(casX,hs+casH / 2,0);
if(twin)group.add(tag(casing,'funnel','Engine casing',
'The funnel’s own island: the uptake from the semi-aft engine room, carried '
+'through the height of the stow it stands among. On a twin-island ship the bridge '
+'no longer marks where the engine is — this does.'));
else group.add(tag(casing,'bridge'));
const fnG=new THREE.Group();
const fnH=twin?6:13;
const fn=new THREE.Mesh(new THREE.CylinderGeometry(2.5,2.6,fnH,20),dark);
fn.scale.x=1.6;
fn.position.set(casX,hs+casH+fnH / 2-1,0);
fn.rotation.z=-0.05;
fnG.add(fn);
const cap=new THREE.Mesh(new THREE.CylinderGeometry(2.7,2.7,0.9,20),lash);
cap.scale.x=1.6;
cap.position.set(casX+0.6,hs+casH+fnH-1.2,0);
cap.rotation.z=-0.05;
fnG.add(cap);
for(const dz of[-1.0,1.0]){
const pipe=new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.45,2.2,8),dark);
pipe.position.set(casX+0.7,hs+casH+fnH-0.4,dz);
fnG.add(pipe);
}
group.add(tag(fnG,'funnel','Funnel',
'The uptake from the main engine, carried high enough to keep exhaust clear of the bridge and the deck. On a box boat it stands abaft the accommodation because everything forward of that is cargo.'));
}
function buildLivery(S,group){
const H=hullSurface(S);
const L=S.lwl,lv=S.livery;
if(!lv)return;
const paint='#eef0ec';
const makeTex=(lines)=>{
const cv=document.createElement('canvas');
cv.width=2048;
cv.height=lines.length>1?512:256;
const cx=cv.getContext('2d');
cx.fillStyle=paint;
cx.textBaseline='alphabetic';
const rowH=cv.height / lines.length;
lines.forEach((text,r)=>{
const fs=Math.round(rowH*(lines.length>1?0.62:0.86));
cx.font='700 '+fs+'px "Helvetica Neue", Helvetica, Arial, sans-serif';
const ws=Array.from(text,ch=>cx.measureText(ch).width);
const tot=ws.reduce((a,b)=>a+b,0);
const run=cv.width*(lines.length>1?0.42+0.4*(tot / cv.width):0.98);
const gap=(Math.min(run,cv.width*0.98)-tot) / Math.max(1,text.length-1);
let x=(cv.width-Math.min(run,cv.width*0.98)) / 2;
const y=rowH*r+rowH*0.82;
Array.from(text).forEach((ch,i)=>{cx.fillText(ch,x,y);x+=ws[i]+Math.max(0,gap);});
});
const tex=new THREE.CanvasTexture(cv);
tex.colorSpace=THREE.SRGBColorSpace;
tex.anisotropy=4;
return tex;
};
const mkMat=tex=>new THREE.MeshStandardMaterial({
map:tex,transparent:true,roughness:0.55,metalness:0.05,
polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
const edgeY=H.sheer(0.5);
if(lv.side){
const wM=L*(lv.sideRun||0.30);
const hM=lv.sideH||Math.max(4,S.freeboard*0.45);
const uC=(lv.sideU!==undefined)?lv.sideU:0.48;
const xC=L*(uC-0.5);
const half=Math.abs(surfacePoint(S,H,uC,1.0)[2]);
const yC=edgeY-hM*0.5-(lv.sideDrop!==undefined?lv.sideDrop:1.6);
for(const side of[1,-1]){
const m=new THREE.Mesh(new THREE.PlaneGeometry(wM,hM),
mkMat(makeTex([lv.side])));
m.position.set(xC,yC,side*(half+0.15));
if(side<0)m.rotation.y=Math.PI;
group.add(tag(m,'livery'));
}
}
if(lv.stern&&lv.stern.length){
const wM=S.beam*0.42,hM=wM*0.25;
const m=new THREE.Mesh(new THREE.PlaneGeometry(wM,hM),mkMat(makeTex(lv.stern)));
m.position.set(L*0.5+0.15,edgeY-S.freeboard*0.42,0);
m.rotation.y=Math.PI / 2;
group.add(tag(m,'livery','Stern name',
'Name and port of registry, white on the transom — the address every ship carries.'));
}
}
function headLayout(S,H){
const T=S.headTable,W=stemSweep(S);
if(!T||!W)return null;
const FT=0.3048,f=v=>v[0]+v[1] / 12,X=d=>W.X0-d*FT,Y=W.yOf,D=x=>(W.X0-x) / FT;
const kneeTh=f(T.kneeSidedFt[0])*FT,dFig=f(T.figureFt),dHair=dFig-f(T.hairAbaftFt),dKnee=f(T.kneeFt),hMain=f(T.mainRailAtStemFt),hScroll=f(T.scrollFt);
const hKnee=f(T.kneeForeFt),dTimb=f(T.foremostTimberFt),dBeak=-f(T.beakheadFt),CL=cheekLines(S,H);
const upTop=S.cheeks?W.hOf(CL.lowerSide('upper',CL.yT)+CL.dep('upper',S.cheeks.armSideM)):hMain-4;
const kneeTop=pchip([{u:0,r:upTop+T.cutDownFt},{u:5,r:upTop+T.cutDownFt+0.7},{u:dTimb,r:upTop+T.cutDownFt+1.6},{u:dHair,r:hKnee-0.8},{u:dKnee,r:hKnee}]);
const yRail=f(T.planksheerFt)+f(T.timberHeadFt);
const mainTop=pchip([{u:dBeak-0.5,r:yRail},{u:dBeak,r:yRail-1.2},{u:dBeak+0.7,r:hMain+2.2},{u:dBeak+1.8,r:hMain+0.5},{u:dBeak+3.5,r:hMain},{u:0,r:hMain},
{u:4,r:hMain+0.15},{u:dTimb,r:hMain+1.2},{u:10.2,r:hMain+2.6},{u:dHair,r:hScroll}]);
const lin=(P,k)=>P[0]+(P[1]-P[0])*k,span=d=>Math.max(0,Math.min(1,(d-dBeak) / (dHair-dBeak)));
const sideAtY=(x,y)=>{let a=0.0005,b=0.5;const px=u=>surfacePoint(S,H,u,vAtY(S,H,u,y));if(px(a)[0]>x)return 0;
for(let i=0;i<40;i++){const m=(a+b) / 2;if(px(m)[0]<x)a=m;else b=m;}return Math.abs(px((a+b) / 2)[2]);};
const sideZ=(x,y)=>Math.max(sideAtY(x,Math.min(y,H.sheer(0.02)-0.02)),0);
const zB=sideZ(X(dBeak),Y(hMain+3))+f(T.mainRail.sidedFt[0])*FT,zF=T.figureHalfM+f(T.mainRail.sidedFt[1])*FT;
const mainZ=d=>{const line=zB+(zF-zB)*span(d),y=Y(mainTop(d));return Math.max(line,sideZ(X(d),y)+lin([f(T.mainRail.sidedFt[0]),f(T.mainRail.sidedFt[1])],span(d))*FT-0.02);};
const mould=(R,d)=>lin([f(R.mouldedFt[0]),f(R.mouldedFt[1])],span(d))*FT,sided=(R,d)=>lin([f(R.sidedFt[0]),f(R.sidedFt[1])],span(d))*FT;
const timber=d=>{
const x=X(d),zi=kneeTh / 2-0.02,yi=d>=-0.01?Y(kneeTop(Math.max(0,d))-0.75):Y(upTop),yo=Y(mainTop(d))-mould(T.mainRail,d),zo=mainZ(d)-sided(T.mainRail,d);
const P=[[zi,yi],[zi+(zo-zi)*0.72,yi+(yo-yi)*0.12],[zo,yo]];
const at=t=>[0,1].map(k=>(1-t)*(1-t)*P[0][k]+2*t*(1-t)*P[1][k]+t*t*P[2][k]);
const zAt=y=>{let a=0,b=1;for(let i=0;i<30;i++){const m=(a+b) / 2;if(at(m)[1]<y)a=m;else b=m;}return at((a+b) / 2)[0];};
return{x,at,zAt,yi,yo};
};
const railAt=(which,d)=>{
const R=T[which],yo=Y(mainTop(Math.max(d,dBeak+2)))-mould(T.mainRail,d),yc=Y(d<=0?upTop:kneeTop(d)-T.cutDownFt*0.5);
const yc1=yc,y=which==='middleRail'?yo-(yo-yc1) / 3:yo-(yo-yc1)*2 / 3,tm=timber(Math.max(d,dBeak+1));
const s=sideZ(X(d),y),zT=tm.zAt(y);
return{x:X(d),y,zi:Math.max(zT,s)-0.015,w:sided(R,d),h:mould(R,d),onSide:s>zT};
};
return{T,W,X,Y,D,FT,f,kneeTh,dFig,dHair,dKnee,dTimb,dBeak,upTop,kneeTop,mainTop,mainZ,mould,sided,timber,railAt,sideZ,hKnee,hScroll,hMain,CL};
}
function sweptTimber(rows){
const pos=[],idx=[],n=rows.length;
for(const r of rows)for(const p of r)pos.push(p[0],p[1],p[2]);
for(let k=0;k+1<n;k++)for(let j=0;j<4;j++){const a=k*4+j,b=k*4+(j+1)%4,c=a+4,d=b+4;idx.push(a,b,c,b,d,c);}
idx.push(0,2,1,0,3,2);const e=(n-1)*4;idx.push(e,e+1,e+2,e,e+2,e+3);
let vol=0;const P=i=>[pos[i*3],pos[i*3+1],pos[i*3+2]];
for(let t=0;t<idx.length;t+=3){const a=P(idx[t]),b=P(idx[t+1]),c=P(idx[t+2]);
vol+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]);}
if(vol<0)for(let t=0;t<idx.length;t+=3){const q=idx[t+1];idx[t+1]=idx[t+2];idx[t+2]=q;}
let g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g=g.toNonIndexed();g.computeVertexNormals();
return g;
}
function spritOf(S,H){
const T=S.spritGear,W=stemSweep(S);if(!T||!W)return null;
const IN=0.0254,D=T.bowspritDiaIn*IN,total=T.bowspritFt*0.3048,bed=0.3*total+6*IN,len=total-bed,steeve=Math.asin(S.bowspritStiveIn / 36);
const taper=(P,k)=>{const j=Math.max(0,Math.min(P.length-1.000001,k*(P.length-1))),i=Math.floor(j);return P[i]+(P[i+1]-P[i])*(j-i);};
const R=s=>D / 2*(s<0?1+(6 / 7-1)*Math.min(1,-s / bed):taper([1,60 / 61,11 / 12,4 / 5,5 / 9],s / len));
const x0=W.X0,y0=W.yHead+D / 2 / Math.cos(steeve),e=[-Math.cos(steeve),Math.sin(steeve)],n=[Math.sin(steeve),Math.cos(steeve)];
const at=(s,up,z)=>new THREE.Vector3(x0+e[0]*s+n[0]*(up||0),y0+e[1]*s+n[1]*(up||0),z||0);
const d=T.jibBoomDiaIn*IN,capB=2*d+T.jackstaffIn*IN / 2,capT=capB*4 / 9,capL=5*d,hole=d+0.75*IN,tenon=R(len)*2*7 / 8;
const gapC=hole / 2+D*2 / 7+tenon / 2,off=gapC*Math.cos(steeve),capTop=capT+hole+D*2 / 7+tenon / 2;
const jl=T.jibBoomFt*0.3048,s0=len-jl / 3,s1=s0+jl;
const rj=s=>d / 2*(s<=len?1:taper([1,40 / 41,11 / 12,5 / 6,2 / 3],(s-len) / (s1-len)));
return{T,D,total,bed,len,steeve,x0,y0,e,n,R,at,d,capB,capT,capL,capTop,off,s0,s1,rj,overBoom:s=>(s>s0?off+rj(s):R(s))};
}
function sparGeometry(G,rows,sides){
const N=sides||18,pos=[],idx=[],pt=(r,a)=>G.at(r[0],r[1]+Math.cos(a)*r[2],Math.sin(a)*r[2]);
for(const r of rows)for(let j=0;j<N;j++){const p=pt(r,j / N*Math.PI*2);pos.push(p.x,p.y,p.z);}
for(let k=0;k+1<rows.length;k++)for(let j=0;j<N;j++){const a=k*N+j,b=k*N+(j+1)%N;idx.push(a,a+N,b,b,a+N,b+N);}
const b0=pos.length / 3;for(const k of[0,rows.length-1]){const p=G.at(rows[k][0],rows[k][1]);pos.push(p.x,p.y,p.z);}
const L=(rows.length-1)*N;for(let j=0;j<N;j++){idx.push(b0,j,(j+1)%N);idx.push(b0+1,L+(j+1)%N,L+j);}
const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
function buildSpritGear(S,H,group,mats,G){
const{T,at,R}=G,V=(x,y,z)=>new THREE.Vector3(x,y,z||0),IN=0.0254,rope=mats.ropeSolid||mats.spar,wood=mats.woodDark,LY=headLayout(S,H);
const rOf=c=>c*IN / (2*Math.PI);
const put=(geo,mat,key,name,what,data)=>{const m=new THREE.Mesh(geo,mat);if(data)m.userData.spritPart=data;group.add(tag(m,key,name,what));return m;};
const line=(segs,r,name,what,data)=>{const m=ropeMesh(segs,r,rope);if(data)m.userData.spritPart=data;group.add(tag(m,'stay',name,what));};
const fit=new THREE.Group(),heart=(p,r,kind)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,r*0.55,16),kind==='bolt'?mats.iron:wood);m.rotation.x=Math.PI / 2;m.position.copy(p);m.userData.spritFit=kind;fit.add(m);};
const ring=(s,rr)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(R(s)+rr,rr,8,24),rope);m.quaternion.setFromUnitVectors(V(0,0,1),V(G.e[0],G.e[1]));m.position.copy(at(s));m.userData.spritFit='collar';fit.add(m);};
const rows=(a,b,n,f)=>Array.from({length:n+1},(_,k)=>f(a+(b-a)*k / n));
put(sparGeometry(G,rows(G.s0,G.s1,24,s=>[s,G.off,G.rj(s)])),wood,'jibBoom',null,null,{kind:'jibBoom'});
{const hT=G.off-G.d / 2,r0=R(G.s0+0.2),b=new THREE.BoxGeometry(G.D / 2,Math.max(0.04,hT-r0+0.12),G.d*1.3),m=put(b,wood,'jibBoom','Saddle of the jib-boom','The seat on the bowsprit that the heel of the jib-boom lies on.',{kind:'saddle'});
m.rotation.z=-G.steeve;m.position.copy(at(G.s0+G.D / 4,(hT+r0-0.12) / 2));}
{const c=at(G.len-G.capT / 2 / Math.cos(G.steeve)),m=put(new THREE.BoxGeometry(G.capT,G.capL,G.capB),wood,'jibBoom','Bowsprit cap','The block of elm on the end of the bowsprit. The square hole fits the bowsprit\'s tenon, and the jib-boom runs out through the round one over it.',{kind:'cap'});
m.position.set(c.x,c.y+G.capTop-G.capL / 2,0);}
for(const sgn of[1,-1]){const bl=2.25*G.D,bw=R(G.len)*2*2 / 3,bt=R(G.len) / 2,sc=G.len-G.capT-bl / 2,g=new THREE.BoxGeometry(bl,bt,bw),m=put(g,wood,'jibBoom','Bee','A plank of elm on each side of the bowsprit\'s end, with holes for the fore topmast stays.',{kind:'bee',sgn});
m.rotation.order='ZXY';m.rotation.z=-G.steeve;m.rotation.x=-sgn*Math.atan(0.25);m.position.copy(at(sc,R(sc)*0.72,sgn*(R(sc)*0.72+bw / 2)));}
const yr=T.spritsailYardDiaIn*IN / 2,yh=T.spritsailYardFt*0.3048 / 2,ys=G.len-G.total / 5,yc=at(ys,-(R(ys)+yr+0.06));
{const P=[1,30 / 31,7 / 8,7 / 10,3 / 7],pts=[];for(let k=-16;k<=16;k++){const t=Math.abs(k) / 16*4,i=Math.min(3,Math.floor(t));pts.push(new THREE.Vector2(yr*(P[i]+(P[i+1]-P[i])*(t-i)),yh*k / 16));}
const m=put(new THREE.LatheGeometry([new THREE.Vector2(0.001,-yh), ...pts,new THREE.Vector2(0.001,yh)],14),wood,'spritYard',null,null,{kind:'spritsailYard'});m.rotation.x=Math.PI / 2;m.position.copy(yc);}
ring(ys,rOf(T.slingsIn));
for(const sgn of[1,-1]){const q=V(yc.x,yc.y+yr*3 / 7,sgn*yh*0.97);line([[at(G.len-G.capT-0.1,0,sgn*R(G.len)),q]],rOf(T.liftIn),'Spritsail yard lift','It holds the end of the spritsail yard up, from the bowsprit\'s cap.',{kind:'lift',sgn});
line([[at(G.len-1.6,0,sgn*R(G.len-1.6)),V(yc.x,yc.y+yr*0.9,sgn*yh*0.3)]],rOf(T.standingLiftIn),'Spritsail yard standing lift','It holds the spritsail yard up nearer the middle, from a strap round the bowsprit.',{kind:'standingLift',sgn});}
const rh=T.heartIn*IN / 2,setUp=(a,b,off)=>{const d=b.clone().sub(a).normalize(),h0=a.clone().addScaledVector(d,off+rh),h1=h0.clone().addScaledVector(d,2*rh+0.35);heart(h0,rh,'heart');heart(h1,rh,'heart');
const ly=ropeMesh([-0.4,0,0.4].map(k=>[h0.clone().add(V(0,0,k*rh)),h1.clone().add(V(0,0,k*rh))]),rOf(T.laniardIn),rope);ly.userData.spritFit='laniard';fit.add(ly);return h1.clone().addScaledVector(d,rh*0.7);};
T.bobstayF.forEach((f,k)=>{const s=f*G.len,[dh,hh]=T.bobstayHoleFt[k],hole=V(LY.X(dh),LY.Y(hh)),a=at(s,-(R(s)+0.02)),kw=kneeHalfAt(LY,dh)+rOf(T.bobstayIn);
ring(s,rOf(T.collarBobIn));const e=setUp(a,hole,0.04),r=rOf(T.bobstayIn);
line([-1,1].map(sg=>[V(e.x,e.y,sg*rh*0.75),V(hole.x,hole.y,sg*kw)]),r,'Bobstay','It runs from a hole in the knee of the head up to a heart under the bowsprit, and holds the spar down against the pull of the fore stays. It is double, like the link of a chain.',{kind:'bobstay',k,f});});
T.shroudF.forEach((f,k)=>{for(const sgn of[1,-1]){const s=f*G.len,B=T.shroudBoltM[k],p=surfacePoint(S,H,B[0],vAtY(S,H,B[0],B[1])),bolt=V(p[0],p[1],sgn*(Math.abs(p[2])+T.shroudBoltOutM)),a=at(s,0,sgn*(R(s)+0.02));
ring(s,rOf(T.collarShroudIn));heart(bolt,0.05,'bolt');const e=setUp(a,bolt,0.03);
line([[e,bolt]],rOf(T.shroudIn),'Bowsprit shroud','It runs from a collar round the bowsprit to an eye-bolt in the bow, and holds the spar sideways.',{kind:'shroud',k,sgn,f});}});
const tip=at(G.s1-1.5*G.d-0.1,G.off),mz=T.martingaleM,mx=at(G.len).x-0.06,my=at(G.len).y+G.capTop-G.capL+0.25;
for(const sgn of[1,-1]){const q=V(yc.x,yc.y+yr+0.05,sgn*yh*T.guyQuarter),B=T.guyBoltU,sp=surfacePoint(S,H,B[0],vAtY(S,H,B[0],B[1])),bolt=V(sp[0],sp[1],sgn*(Math.abs(sp[2])+0.05));
const d=bolt.clone().sub(q),L=d.length();d.normalize();const b1=q.clone().addScaledVector(d,L*0.45),b2=bolt.clone().addScaledVector(d,-0.3),br=T.guyBlockIn*IN / 2;
heart(b1,br,'block');heart(b2,br,'block');heart(bolt,0.05,'bolt');heart(q,0.07,'thimble');
line([[V(tip.x,tip.y,sgn*G.rj(G.s1-0.5)),q],[q,b1]],rOf(T.guyIn),'Jib-boom guy','It holds the jib-boom sideways. It leads through a thimble on the spritsail yard, which spreads it.',{kind:'guy',sgn});
line([-1,1].map(k=>[b1.clone().add(V(0,k*br*0.5)),b2.clone().add(V(0,k*br*0.5))]),rOf(T.guyFallIn),'Jib-boom guy fall','The tackle that sets the guy taut.',{kind:'guyFall',sgn});}
{const g=new THREE.CylinderGeometry(0.075,0.05,mz,10),m=put(g,wood,'jibBoom','Martingale','A bar of ash that stands down from the fore side of the bowsprit\'s cap. The martingale stay leads over its lower end, so that it pulls the jib-boom down.',{kind:'martingale'});
m.position.set(mx-G.capT*0.5,my-mz / 2,0);const low=V(mx-G.capT*0.5,my-mz+0.08),dE=T.martingaleEndFt,e=V(LY.X(dE),LY.Y(LY.mainTop(dE))+0.03,-(LY.mainZ(dE)-0.10)),dr=e.clone().sub(low).normalize(),b=e.clone().addScaledVector(dr,-1.3);
heart(b,0.13,'block');heart(e,0.05,'bolt');
line([[V(tip.x,tip.y-G.rj(G.s1-0.5) / Math.cos(G.steeve)),low],[low,b]],rOf(T.martingaleIn),'Martingale stay','It runs from the end of the jib-boom over the end of the martingale to the head, and holds the boom down.',{kind:'martingaleStay'});
const fl=ropeMesh([-1,1].map(k=>[b.clone().add(V(0,k*0.06)),e.clone().add(V(0,k*0.02))]),rOf(T.guyFallIn),rope);fl.userData.spritFit='fall';fit.add(fl);}
group.add(tag(fit,'stayFit','Setting up of the bowsprit\'s rigging'));
}
function kneeHalfAt(LY,d){const a=LY.f(LY.T.kneeSidedFt[0]),b=LY.f(LY.T.kneeSidedFt[1]),k=Math.max(0,Math.min(1,d / LY.dKnee));return(a+(b-a)*k)*LY.FT / 2;}
function boomkinOf(S,H,LY){
const fore=S.masts[0],xm=(fore.at-0.5)*S.lwl+H.rake(fore.at),a=36*Math.PI / 180,xo=xm-S.headTable.foreYardHalfM*Math.cos(a);
const z0=0.5,xh=LY.X(0.2),yh=LY.Y(LY.hMain)+0.22;
return{a,xo,z0,xh,yh,tip:sgn=>new THREE.Vector3(xo+0.12,yh+0.50,sgn*(z0+(xh-xo-0.12)*Math.tan(a)))};
}
function buildHeadTable(S,H,group,mats,LY){
const{T,W,X,Y,FT,f}=LY,g=new THREE.Group(),read={kind:'headTable',timbers:[],rails:{},ledges:0};
const put=(geo,mat,kind,extra)=>{const m=new THREE.Mesh(geo,mat);m.userData.headPart=Object.assign({kind},extra||{});m.userData.solid=true;g.add(m);return m;};
const box=(x,y,z,w,h)=>[[x,y-h / 2,z-w / 2],[x,y+h / 2,z-w / 2],[x,y+h / 2,z+w / 2],[x,y-h / 2,z+w / 2]];
const pale=mats.woodPale,dark=mats.woodDark;
const flip=(rows,sgn)=>sgn>0?rows:rows.map(r=>r.map(p=>[p[0],p[1],-p[2]]));
for(const sgn of[-1,1]){
const mr=[];for(let k=0;k<=90;k++){const d=LY.dBeak-0.5+(LY.dHair-LY.dBeak+0.5)*k / 90,w=LY.sided(T.mainRail,d),h=LY.mould(T.mainRail,d),z=LY.mainZ(d),y=LY.Y(LY.mainTop(d)),x=X(d);
const s=(LY.Y(LY.mainTop(d+0.05))-LY.Y(LY.mainTop(d-0.05))) / (0.1*FT),c=1 / Math.hypot(1,s),nx=h*s*c,ny=-h*c;
mr.push([[x,y,z-w],[x,y,z],[x+nx,y+ny,z],[x+nx,y+ny,z-w]]);}
put(sweptTimber(flip(mr,sgn)),pale,'mainRail',{sgn});
for(const which of['middleRail','lowerRail']){
const rows=[];let hit=null;
for(let k=0;k<=70;k++){const d=LY.dHair-0.6+(LY.dBeak+1.2-LY.dHair+0.6)*k / 70,q=LY.railAt(which,d);
rows.push([[q.x,q.y-q.h / 2,q.zi],[q.x,q.y+q.h / 2,q.zi],[q.x,q.y+q.h / 2,q.zi+q.w],[q.x,q.y-q.h / 2,q.zi+q.w]]);
if(q.onSide&&d<-1){hit=hit===null?d:hit;if(which==='lowerRail'&&d<hit-1.0)break;}}
put(sweptTimber(flip(rows,sgn)),pale,which,{sgn});read.rails[which]={aftD:hit};
}
[LY.dTimb,LY.dTimb / 2,0.35,-LY.dTimb / 2].forEach((d,k)=>{
const tm=LY.timber(d),w=f(T.timbersSidedFt[Math.min(2,k===3?0:2-k)])*FT,rows=[],x=tm.x;
for(let j=0;j<=14;j++){const p=tm.at(j / 14),q=tm.at(Math.min(1,j / 14+0.02)),o=tm.at(Math.max(0,j / 14-0.02)),tz=q[0]-o[0],ty=q[1]-o[1],l=Math.hypot(tz,ty),mz=-ty / l*0.16,my=tz / l*0.16;
const ins=d<0?Math.max(p[0],LY.sideZ(x,p[1])+0.01):p[0];
rows.push([[x-w / 2,p[1],ins],[x+w / 2,p[1],ins],[x+w / 2,p[1]+my,Math.max(0.02,ins+mz)],[x-w / 2,p[1]+my,Math.max(0.02,ins+mz)]]);}
if(!(d<0)){put(sweptTimber(flip(rows,sgn)),pale,'headTimber',{sgn,d});read.timbers.push(+d.toFixed(2));}
});
const hb=[],d0=S.cheeks.armKneeM / FT*0.8,h0=LY.W.hOf(LY.CL.lowerSide('upper',LY.CL.yT+S.cheeks.kneeRisePerM*d0*FT+S.cheeks.kneeCurve*d0*d0*FT*FT)+0.1);
const hc=pchip([{u:d0,r:h0},{u:d0+2.4,r:h0+0.9},{u:LY.dHair-1.6,r:LY.hKnee-0.4},{u:LY.dHair-0.1,r:LY.hScroll-1.2},{u:LY.dHair+0.25,r:LY.hScroll}]);
for(let k=0;k<=30;k++){const d=d0+(LY.dHair+0.25-d0)*k / 30;hb.push(box(X(d),Y(hc(d)),LY.kneeTh / 2*(1-0.3*k / 30)+0.05,0.12,0.16));}
put(sweptTimber(flip(hb,sgn)),pale,'hairBracket',{sgn});
const{a,xo,z0,xh,yh}=boomkinOf(S,H,LY),bk=[];
for(let k=0;k<=12;k++){const t=k / 12,x=xh+(xo-xh)*t,q=1-t / 4,w=f(T.boomkinFt[0])*FT*q*0.5,h=f(T.boomkinFt[1])*FT*q*0.5;
bk.push([[x,yh+0.25*t-h,z0+(xh-x)*Math.tan(a)-w],[x,yh+0.25*t+h,z0+(xh-x)*Math.tan(a)-w],[x,yh+0.25*t+h,z0+(xh-x)*Math.tan(a)+w],[x,yh+0.25*t-h,z0+(xh-x)*Math.tan(a)+w]]);}
put(sweptTimber(flip(bk,sgn)),dark,'boomkin',{sgn,tipX:+xo.toFixed(3)});
for(const d of[2.2,-2.6]){const z=Math.min(LY.mainZ(d)-0.55,2.6),s=new THREE.BoxGeometry(0.42,0.42,0.7);s.translate(X(d),Y(LY.hMain)+0.12,sgn*z);put(s,pale,'seat',{sgn});}
}
const lw=f(T.ledgeFt[0])*FT,lh=f(T.ledgeFt[1])*FT,xs=[];
for(let d=LY.dBeak+2.6;d<LY.dTimb-0.1;d+=2*lw / FT)xs.push(d);
const parts=[];
for(const d of xs){const zi=LY.mainZ(d)-LY.sided(T.mainRail,d)+0.03,y=Y(LY.mainTop(Math.max(d,LY.dBeak+2.6)))-0.10;const b=new THREE.BoxGeometry(lw,lh,2*zi);b.translate(X(d),y,0);parts.push(b);}
for(const s of[-1,1]){const b=new THREE.BoxGeometry((LY.dTimb-0.2)*FT,f(T.carlingFt[1])*FT,f(T.carlingFt[0])*FT);b.translate(X((LY.dTimb+0.2) / 2),Y(LY.hMain)-0.10-lh / 2-f(T.carlingFt[1])*FT / 2,s*0.5);parts.push(b);}
put(mergeHeadBoxes(parts),pale,'flat',{n:xs.length});read.ledges=xs.length;
{const b0=[X(LY.dHair+0.5),Y(LY.hKnee)-0.1],b1=[X(LY.dFig-0.95),Y(f(T.figureTopFt))-0.42],prof=[[0,0.16],[0.10,0.30],[0.24,0.24],[0.38,0.20],[0.52,0.27],[0.66,0.33],[0.78,0.31],[0.88,0.12],[1.0,0.10]],rows=[],N=14,pos=[],idx=[];
const P=t=>[b0[0]+(b1[0]-b0[0])*(t<0.5?t*1.3:0.65+(t-0.5)*0.7),b0[1]+(b1[1]-b0[1])*t];
prof.forEach(([t,r])=>{const p=P(t);for(let j=0;j<N;j++){const a=j / N*Math.PI*2;pos.push(p[0]+Math.cos(a)*r*1.05,p[1]+0.10*Math.cos(a)*-r,Math.sin(a)*r*(t>0.6&&t<0.85?1.15:0.95));}});
for(let k=0;k+1<prof.length;k++)for(let j=0;j<N;j++){const a=k*N+j,b=k*N+(j+1)%N;idx.push(a,a+N,b,b,a+N,b+N);}
const base=pos.length / 3;pos.push(P(0)[0],P(0)[1],0);for(let j=0;j<N;j++)idx.push(base,j,(j+1)%N);
const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));fg.setIndex(idx);fg.computeVertexNormals();
const gilt=new THREE.MeshStandardMaterial({color:0xa8864a,roughness:0.72});
put(fg,gilt,'figure');
const hd=new THREE.SphereGeometry(0.24,14,12);hd.scale(1,1.18,0.92);hd.translate(b1[0],Y(f(T.figureTopFt))-0.24*1.18,0);put(hd,gilt,'figureHead');
for(const s of[-1,1]){const A=P(0.74),arm=sweptTimber([[0,0.34,0.0,0.0],[0.3,0.40,-0.18,0.10],[0.62,0.30,-0.34,0.36]].map(q=>box(A[0]-q[3],A[1]+q[2]*1.4,s*q[1],0.13,0.15)));put(arm,gilt,'figureArm',{sgn:s});}
}
const BS=bowspritOf(S,H);
for(const d of[2.2,5.2]){const x=X(d),ya=BS.y0+Math.tan(BS.steeve)*(BS.x0-x),rg=BS.G?BS.G.R((BS.x0-x) / Math.cos(BS.steeve)):S.beam*0.020,top=ya+(BS.G?rg / Math.cos(BS.steeve):rg)+0.06,bot=Y(LY.kneeTop(d))-0.35,pts=[];
for(let i=0;i<=7*20;i++){const a=i / 20*Math.PI*2;pts.push(new THREE.Vector3(x-0.18+0.36*i / 140,(top+bot) / 2+(top-bot) / 2*Math.cos(a),Math.sin(a)*(Math.cos(a)>0?rg+0.05:LY.kneeTh / 2+0.05)));}
const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),280,0.035,5,false),mats.ropeSolid);m.userData.headPart={kind:'gammoning',d};g.add(m);}
S.__headTable=read;
group.add(tag(g,'head'));
}
function mergeHeadBoxes(parts){
const pos=[],nor=[];
for(const p of parts){const q=p.index?p.toNonIndexed():p;pos.push(...q.attributes.position.array);nor.push(...q.attributes.normal.array);}
const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));return g;
}
function clipBeak(geo,xB,yF){
const src=geo,names=Object.keys(src.attributes),sz=names.map(n=>src.attributes[n].itemSize),nv=src.attributes.position.count,ix=src.index?src.index.array:Uint32Array.from({length:nv},(_,i)=>i);
const add=names.map(()=>[]),keep=[];let cut=0,next=nv;
const V=i=>names.map((nm,k)=>{const a=src.attributes[nm],o=[];for(let c=0;c<sz[k];c++)o.push(a.array[i*sz[k]+c]);return o;});
const ip=names.indexOf('position'),P=src.attributes.position,gone=i=>P.getX(i)<xB&&P.getY(i)>yF,mix=(a,b,t)=>a.map((A,k)=>A.map((q,c)=>q+(b[k][c]-q)*t));
const half=(poly,f)=>{const r=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],fa=f(a[ip]),fb=f(b[ip]);if(fa>=0)r.push(a);if((fa>=0)!==(fb>=0))r.push(mix(a,b,fa / (fa-fb)));}return r;};
const emit=poly=>{if(poly.length<3)return;const base=next;for(const v of poly){v.forEach((o,j)=>add[j].push(...o));next++;}for(let k=1;k+1<poly.length;k++)keep.push(base,base+k,base+k+1);};
for(let t=0;t<ix.length;t+=3){
if(!gone(ix[t])&&!gone(ix[t+1])&&!gone(ix[t+2])){keep.push(ix[t],ix[t+1],ix[t+2]);continue;}
cut++;const tri=[V(ix[t]),V(ix[t+1]),V(ix[t+2])];emit(half(tri,q=>q[0]-xB));emit(half(half(tri,q=>xB-q[0]),q=>yF-q[1]));
}
if(!cut)return null;
const map=new Map(),idx=keep.map(i=>{let m=map.get(i);if(m===undefined){m=map.size;map.set(i,m);}return m;}),g=new THREE.BufferGeometry();
names.forEach((nm,k)=>{const a=src.attributes[nm].array,o=new Float32Array(map.size*sz[k]);for(const[i,m]of map)for(let c=0;c<sz[k];c++)o[m*sz[k]+c]=i<nv?a[i*sz[k]+c]:add[k][(i-nv)*sz[k]+c];g.setAttribute(nm,new THREE.BufferAttribute(o,sz[k]));});
g.setIndex(idx);return g;
}
function buildBeakhead(S,H,group,hullMat,mats,LY){
const isl=(S.islands&&S.islands.list||[]).find(i=>i.beakhead);if(!isl)return;
const{T,X,Y,FT,f}=LY,B=isl.beakhead,xB=(isl.u[0]-0.5)*S.lwl+H.rake(isl.u[0]),lh=f(T.ledgeFt[1])*FT,yF=Y(LY.hMain)-0.10-lh / 2;
const KEYS=new Set(['planking','rail','wale']),keyOf=o=>{for(let p=o;p;p=p.parent)if(p.userData&&p.userData.part)return p.userData.part.key;return null;};
group.traverse(o=>{if(!o.isMesh||!KEYS.has(keyOf(o))||!o.geometry.attributes.position)return;const g=clipBeak(o.geometry,xB,yF);if(g){o.geometry=g;o.userData.beakCut=true;}});
const edge=[];for(let k=0;k<=40;k++){const x=xB+(X(0)+0.46-xB)*Math.pow(k / 40,0.6);edge.push([x,Math.max(0.14,LY.sideZ(x,yF))]);}
const pos=[],nor=[],th=B.flatM;for(let k=0;k+1<edge.length;k++){const[x0,z0]=edge[k],[x1,z1]=edge[k+1];
for(const[y,n]of[[yF,1],[yF-th,-1]]){const q=[[x0,y,-z0],[x0,y,z0],[x1,y,z1],[x1,y,-z1]],o=n>0?[0,2,1,0,3,2]:[0,1,2,0,2,3];for(const i of o){pos.push(...q[i]);nor.push(0,n,0);}}}
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));pg.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
const g=new THREE.Group(),put=(geo,mat,kind,extra)=>{const m=new THREE.Mesh(geo,mat);m.userData.beak=Object.assign({kind},extra||{});m.userData.solid=kind!=='flat';g.add(m);return m;};
const flatMat=mats.woodPale.clone();flatMat.side=THREE.DoubleSide;put(pg,flatMat,'flat',{y:+yF.toFixed(3)});
const yTop=H.islandTop(isl.u[0]+1e-6),yDk=H.islandDeck(isl.u[0]+1e-6),yPS=yDk+B.planksheerM,half=y=>y>H.sheer(isl.u[0])?sideOver(S,H,isl.u[0],y):LY.sideZ(xB+0.01,y);
const wall=[],wn=[],NY=16,box=(x,y,z,w,h,d)=>{const b=new THREE.BoxGeometry(w,h,d);b.translate(x,y,z);return b;};
for(let k=0;k<NY;k++){const y0=yF+(yPS-yF)*k / NY,y1=yF+(yPS-yF)*(k+1) / NY,z0=half(y0)-0.02,z1=half(y1)-0.02;
for(const[dx,n]of[[-B.dealM,-1],[B.stanchionM+B.dealM,1]]){const q=[[xB+dx,y0,-z0],[xB+dx,y0,z0],[xB+dx,y1,z1],[xB+dx,y1,-z1]];for(const i of n<0?[0,1,2,0,2,3]:[0,2,1,0,3,2]){wall.push(...q[i]);wn.push(n,0,0);}}}
const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wall,3));wg.setAttribute('normal',new THREE.Float32BufferAttribute(wn,3));
const wm=new THREE.MeshStandardMaterial({color:0x6f5a3c,roughness:0.85,side:THREE.DoubleSide}),dark=new THREE.MeshStandardMaterial({color:0x241b12,roughness:0.9});
put(wg,wm,'bulkhead',{x:+xB.toFixed(3),yLo:+yF.toFixed(3),yHi:+yPS.toFixed(3)});
const zs=half(yF+1.0)-0.10,sq=B.stanchionM,st=[];let z=zs-sq / 2;const spaces=[B.roundHouseM,B.chasePortM];
st.push(z);for(let k=0;z-(spaces[k]||B.otherM)-sq>0.45;k++){z-=(spaces[k]||B.otherM)+sq;st.push(z);}
const parts=[],rails=[];for(const s of[-1,1])for(const q of st){const yHi=yPS+B.fifeOpenM+B.fifeThickM+B.headM;parts.push(box(xB-B.dealM-0.03,(yF+yHi) / 2,s*q,0.10,yHi-yF,sq));}
put(mergeHeadBoxes(parts),mats.woodPale,'stanchions',{z:st.map(q=>+q.toFixed(3))});
for(const[y,t]of[[yPS+B.planksheerThickM / 2,B.planksheerThickM],[yPS+B.fifeOpenM+B.planksheerThickM+B.fifeThickM / 2,B.fifeThickM]])rails.push(box(xB,y,0,0.30,t,2*(half(y)-0.02)));
put(mergeHeadBoxes(rails),mats.woodPale,'rails');
const doors=[],ports=[];for(const s of[-1,1]){const zd=(st[2]+st[3<st.length?3:2]) / 2,zp=(st[1]+st[2]) / 2;if(st.length>3)doors.push(box(xB-B.dealM-0.012,yF+0.80,s*zd,0.02,1.55,Math.abs(st[2]-st[3])-sq-0.04));ports.push(box(xB-B.dealM-0.012,yF+0.85,s*zp,0.02,0.62,B.chasePortM-0.06));}
if(doors.length)put(mergeHeadBoxes(doors),mats.woodDark,'doors');put(mergeHeadBoxes(ports),dark,'chasePorts');
for(const s of[-1,1]){const zc=(st[0]+st[1]) / 2,r=B.roundHouseM / 2,c=new THREE.CylinderGeometry(r,r,1.9,18,1,false,Math.PI,Math.PI);c.translate(xB-B.dealM,yF+0.95,s*zc);
put(c,mats.woodPale,'roundHouse',{sgn:s});}
S.__beakhead={xB:+xB.toFixed(3),yF:+yF.toFixed(3),yPS:+yPS.toFixed(3),st:st.map(q=>+q.toFixed(3)),yDk:+yDk.toFixed(3),yTop:+yTop.toFixed(3)};
group.add(tag(g,'head','Beakhead',B.what));
}
function buildHead(S,group,mats){
S.__catheads=null;
if(!S.bowsprit)return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
{
const CR=!S.iron&&S.cathead&&S.cathead.outM?S.cathead:null;
const blen=CR?CR.inM+CR.outM:B*0.26,sq=CR?CR.sidedM:B*0.042,ang=0.70;
const dep=CR?CR.deepM:sq,stv=CR?Math.atan(CR.stivePerFt):0.06;
const planAng=u=>{
if(!CR||CR.plan!=='square')return ang;
const a=surfacePoint(S,H,Math.max(0,u-0.004),1.0),b=surfacePoint(S,H,u+0.004,1.0);
return Math.atan2(Math.abs(b[2])-Math.abs(a[2]),b[0]-a[0]);
};
const kD=sq*0.7;
const fcsle=S.iron&&S.islands&&S.islands.list?S.islands.list.find(i=>i.u[0]<=0.001):null;
const catMat=S.iron?(mats.iron||mats.woodDark):mats.woodDark;
let uc=fcsle?fcsle.u[1]*0.5:0.105;
const kneeAft=u=>CR?surfacePoint(S,H,u,1.0)[0]-(kD / 2+0.02)*Math.sin(planAng(u))+kD*0.75
:surfacePoint(S,H,u,1.0)[0]-blen*0.30*Math.sin(ang)+sq*0.7;
{
const ST=tierPortStations(S),first=ST.filter(Boolean).map(t=>t.ports[0]).sort((a,b)=>a.x-b.x)[0];
S.__catheadMoved=null;
if(first){
const xFore=first.x0-0.10;
if(kneeAft(uc)>xFore){
let a=0.0,b=uc;for(let i=0;i<40;i++){const m=(a+b) / 2;if(kneeAft(m)>xFore)b=m;else a=m;}
S.__catheadMoved={fromU:uc,toU:+a.toFixed(4),byM:+(surfacePoint(S,H,uc,1.0)[0]-surfacePoint(S,H,a,1.0)[0]).toFixed(3),
rule:'the knee stands 0.10 m forward of the foremost recorded port'};
uc=a;
}
}
}
const pd=surfacePoint(S,H,uc,1.0);
if(fcsle)pd[1]=H.islandTop(uc);
S.__catheads=[];
for(const sgn of[-1,1]){
const cg=new THREE.Group();
const beam=new THREE.Mesh(new THREE.BoxGeometry(sq,dep,blen),catMat);
beam.position.z=blen / 2;
if(CR)beam.userData.catBeam={sided:sq,deep:dep,len:blen};
cg.add(beam);
let seat=null;
if(CR){
const a=planAng(uc);
cg.rotation.set(-stv,sgn>0?-a:Math.PI+a,0,'YXZ');
const d=new THREE.Vector3(0,0,1).applyEuler(cg.rotation);
const yD=H.islandDeck(uc)!==null?H.islandDeck(uc):pd[1];
const A=new THREE.Vector3(pd[0],yD+dep / 2 / Math.cos(stv),sgn*Math.abs(pd[2]));
cg.position.copy(A).addScaledVector(d,-CR.inM);
const hK=B*0.06,zk=CR.inM+(kD / 2+0.02) / Math.cos(stv);
const kn=new THREE.Mesh(new THREE.BoxGeometry(kD,hK+0.05,kD),catMat);
kn.rotation.x=stv;
kn.position.set(0,-dep / 2,zk).add(new THREE.Vector3(0,-hK / 2+0.025,0).applyAxisAngle(new THREE.Vector3(1,0,0),stv));
cg.add(kn);
seat={deck:+yD.toFixed(3),underside:+(A.y-dep / 2 / Math.cos(stv)).toFixed(3),u:+uc.toFixed(4),planDeg:+(a*180 / Math.PI).toFixed(1),
stiveDeg:+(stv*180 / Math.PI).toFixed(1),rule:'Steel 1822: the lower part on the plank of the forecastle deck at the side; Folio XLVI, the 74\'s column'};
}else{
const kn=new THREE.Mesh(new THREE.BoxGeometry(sq*0.7,B*0.06,sq*0.7),catMat);
kn.position.set(0,-B*0.038,blen*0.30);
cg.add(kn);
cg.position.set(pd[0],pd[1]+B*0.012,sgn*pd[2]*0.55);
cg.rotation.y=sgn>0?-ang:Math.PI+ang;
cg.rotation.x=-sgn*0.06;
}
cg.updateMatrix();
const fwd=new THREE.Vector3(1,0,0).applyEuler(cg.rotation).x<0?1:-1;
{
const shR=CR?CR.sheaveDiaM / 2:sq*0.52,shT=CR?CR.sheaveThickM:Math.max(0.03,sq*0.11);
for(const k of[-1,0,1]){
const sh=new THREE.Mesh(new THREE.CylinderGeometry(shR,shR,shT,14),mats.iron||catMat);
sh.rotation.z=Math.PI / 2;
sh.position.set(k*sq*0.3,CR?-sq*0.6+shR:-sq*0.08,blen-sq*0.55);
sh.userData.catSheave=true;
cg.add(sh);
}
const cl=new THREE.Mesh(new THREE.BoxGeometry(sq*0.32,sq*0.24,sq*0.7),catMat);
cl.position.set(fwd*sq*0.66,0,blen-sq*0.55);
cl.userData.thumbCleat=true;
cg.add(cl);
}
group.add(tag(cg,'cathead'));
const tip=new THREE.Vector3(0,0,blen).applyEuler(cg.rotation).add(cg.position);
const heel=cg.position,ax=tip.clone().sub(heel).normalize();
const zSide=Math.max(0,(Math.abs(pd[2])-Math.abs(heel.z)) / Math.max(1e-6,Math.abs(ax.z)));
const rec={x:tip.x,y:tip.y,z:tip.z,m:cg.matrix.toArray(),sq,blen,fwd,zSide,xSide:heel.x+ax.x*zSide};
if(CR){rec.stiveTan=Math.tan(stv);rec.seat=seat;cg.userData.catSeat=seat;}
S.__catheads.push(rec);
}
}
if(S.hawse&&S.hawse.diaM>0&&hawseCentres(S.hawse).length){
const HW=S.hawse,r=HW.diaM / 2,t=HW.pipeThickM||0.03;
const leadMat=mats.lead||new THREE.MeshStandardMaterial({color:0x6f7377,roughness:0.55,metalness:0.35});
const lipMat=leadMat.clone();lipMat.side=THREE.DoubleSide;
const holeMat=new THREE.MeshStandardMaterial({color:0x0b0907,roughness:0.95,metalness:0.0,
polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
S.__hawse=[];
for(const{c,u,v,p}of hawseHoles(S,H).holes){
const y=p[1];
const pu=surfacePoint(S,H,Math.min(1,u+0.002),v),pv=surfacePoint(S,H,u,Math.min(1,v+0.01));
for(const sgn of[-1,1]){
const P0=new THREE.Vector3(p[0],p[1],sgn*Math.abs(p[2]));
const du=new THREE.Vector3(pu[0]-p[0],pu[1]-p[1],sgn*(Math.abs(pu[2])-Math.abs(p[2])));
const dv=new THREE.Vector3(pv[0]-p[0],pv[1]-p[1],sgn*(Math.abs(pv[2])-Math.abs(p[2])));
const n=new THREE.Vector3().crossVectors(du,dv).normalize();
if(n.z*sgn<0)n.negate();
const hg=new THREE.Group();
hg.position.copy(P0);
hg.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);
const lip=new THREE.Mesh(new THREE.CylinderGeometry(r+t,r+t,0.06,24,1,true),lipMat);
lip.rotation.x=Math.PI / 2;lip.position.z=0.01;
hg.add(lip);
const rim=new THREE.Mesh(new THREE.RingGeometry(r,r+t,24),leadMat);
rim.position.z=0.04;
hg.add(rim);
const face=new THREE.Mesh(new THREE.CircleGeometry(r,24),holeMat);
face.position.z=0.04-t;
face.userData.hawseFace={r,t};
hg.add(face);
hg.userData.hawse={c,u:+u.toFixed(4),y:+y.toFixed(3),r,t};
group.add(tag(hg,'hawse'));
S.__hawse.push({x:P0.x,y:P0.y,z:P0.z,c,u});
}
}
}
if(S.iron)return;
const grade=S.head||0;
if(!grade)return;
const g=new THREE.Group();
const HL=S.headTable?headLayout(S,H):null,BSP=HL?bowspritOf(S,H):null;
const x0=BSP?BSP.x0:-L / 2+H.rake(0.02);
const y0=BSP?BSP.y0:H.sheer(0.02);
const steeve=BSP?BSP.steeve:(S.steeve||22)*Math.PI / 180;
const spritY=x=>y0+Math.tan(steeve)*(x0-x);
const stemEdge=v=>surfacePoint(S,H,0.004,v);
const base=stemEdge(0.66);
const top=stemEdge(1.0);
const kneeX=top[0]-L*(grade>=2?0.050:0.034);
const kneeTopY=spritY(kneeX)-(BSP&&BSP.G?BSP.G.D / 2:B*0.020);
const shape=new THREE.Shape();
if(HL){
const{X,Y,W:SW}=HL,at=(d,h)=>[SW.foreX(Y(h))-d*HL.FT,Y(h)],F=S.headTable.kneeForeLineFt;
const back=[];for(let k=0;k<=24;k++){const h=F[F.length-1][1]+(HL.upTop+S.headTable.cutDownFt-F[F.length-1][1])*k / 24;back.push([SW.foreX(Y(h))+0.06,Y(h)]);}
const fp=pchip(F.map(q=>({u:q[1],r:q[0]})).sort((p,q)=>p.u-q.u)),hi=F[0][1],lo=F[F.length-1][1];
shape.moveTo(back[0][0],back[0][1]);for(const p of back)shape.lineTo(p[0],p[1]);
for(let k=0;k<=24;k++){const d=HL.dKnee*k / 24;shape.lineTo(X(d),Y(HL.kneeTop(d)));}
for(let k=0;k<=40;k++){const h=hi+(lo-hi)*k / 40,p=at(fp(h),h);shape.lineTo(p[0],p[1]);}
}else{
shape.moveTo(base[0],base[1]);
for(const v of[0.75,0.85,0.93,1.0]){
const p=stemEdge(v);
shape.lineTo(p[0],p[1]);
}
shape.lineTo(top[0]-L*0.004,kneeTopY);
shape.lineTo(kneeX,kneeTopY);
shape.quadraticCurveTo(kneeX-L*0.014,kneeTopY-B*0.10,
base[0]-L*0.012,base[1]+B*0.04);
shape.quadraticCurveTo(base[0]-L*0.004,base[1]+B*0.01,base[0],base[1]);
}
const kneeTh=KNEE_TH(S);
const knee=new THREE.Mesh(
new THREE.ExtrudeGeometry(shape,{depth:kneeTh,bevelEnabled:false}),HL?mats.woodDark:mats.woodPale);
if(HL){
const a=knee.geometry.attributes.position,th1=(S.headTable.kneeSidedFt[1][0]+S.headTable.kneeSidedFt[1][1] / 12)*0.3048;
for(let i=0;i<a.count;i++){const k=Math.max(0,Math.min(1,HL.D(a.getX(i)) / HL.dKnee)),z=a.getZ(i)-kneeTh / 2;a.setZ(i,kneeTh / 2+z*(1-k+k*th1 / kneeTh));}
knee.userData.headPart={kind:'knee'};
}
knee.position.z=-kneeTh / 2;
g.add(knee);
const railR=B*0.013;
const rails=[];
const pairs=grade>=2?2:1;
for(const sgn of[-1,1]){
const side=[];
for(let r=0;r<pairs;r++){
const aftU=r===0?0.085:0.050;
const aftV=r===0?0.96:0.86;
const dropY=r===0?0.04:0.05;
const a=surfacePoint(S,H,aftU,aftV);
const land=new THREE.Vector3(kneeX+L*0.006,kneeTopY-B*(0.030+r*0.095),
sgn*(kneeTh / 2+railR*0.4));
const p0=new THREE.Vector3(a[0],a[1],sgn*(a[2]+railR*0.4));
const mid1=new THREE.Vector3(
p0.x+(land.x-p0.x)*0.38,p0.y+(land.y-p0.y)*0.30-B*dropY,
sgn*((a[2]+railR*0.4)*0.62+Math.abs(land.z)*0.38));
const mid2=new THREE.Vector3(
p0.x+(land.x-p0.x)*0.74,p0.y+(land.y-p0.y)*0.72-B*dropY*0.5,
sgn*((a[2]+railR*0.4)*0.24+Math.abs(land.z)*0.76));
const curve=new THREE.CatmullRomCurve3([p0,mid1,mid2,land]);
if(HL){const pts=[];for(let k=0;k<=40;k++){const d=HL.dBeak+2+(HL.dHair-HL.dBeak-2)*k / 40;pts.push(new THREE.Vector3(HL.X(d),HL.Y(HL.mainTop(d))-railR,sgn*HL.mainZ(d)));}side.push(new THREE.CatmullRomCurve3(pts));continue;}
g.add(new THREE.Mesh(new THREE.TubeGeometry(curve,20,railR,6,false),mats.woodPale));
side.push(curve);
}
rails.push(side);
}
if(S.cheeks&&S.__hawse&&S.__hawse.length){
const CL=cheekLines(S,H),CK=CL.CK,HB=hawseHoles(S,H);
const half=CL.half,uT=CL.uT,yT=CL.yT;
const xAtStem=y=>surfacePoint(S,H,uT,vAtY(S,H,uT,y))[0];
const xT=xAtStem(yT);
const outline=shape.getPoints(24);
const foreEdge=y=>{let xm=Infinity;
for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%outline.length];
if((a.y-y)*(b.y-y)<=0&&a.y!==b.y)xm=Math.min(xm,a.x+(b.x-a.x)*(y-a.y) / (b.y-a.y));}
return xm;};
const lift=d=>CK.kneeRisePerM*d+CK.kneeCurve*d*d;
const headRead={cheeks:[]};
const nSide=26,nKnee=10,embed=0.01;
for(const which of['lower','upper']){
const xS=xAtStem(CL.lowerSide(which,yT)+CL.dep(which,CK.armSideM) / 2);
let armK=CK.armKneeM;
for(let i=0;i<40;i++){
const yLo=CL.lowerSide(which,yT+lift(armK));
const xf=Math.max(foreEdge(yLo),foreEdge(yLo+CL.dep(which,CK.armSideM+armK)));
if(xS-armK>=xf+0.05)break;armK*=0.95;}
const st=[];
for(let k=0;k<=nSide;k++){const u=CL.uAtArc(CL.sideLen*(1-k / nSide));
st.push({kind:'side',u,s:CL.sOf(u),yRef:CL.yLine(u)});}
for(let k=1;k<=nKnee;k++){const d=armK*k / nKnee;
st.push({kind:'knee',x:xS-d,s:CK.armSideM+d,yRef:yT+lift(d)});}
const pos=[],idx=[];
const rows=st.map(p=>{
const dep=CL.dep(which,p.s),mo=CL.mould(which,p.s);
const yLo=CL.lowerSide(which,p.yRef),yHi=yLo+dep;
let inLo,inHi,n;
if(p.kind==='side'){
inLo=surfacePoint(S,H,p.u,vAtY(S,H,p.u,yLo));inHi=surfacePoint(S,H,p.u,vAtY(S,H,p.u,yHi));
const um=Math.min(0.3,p.u+0.002),ul=Math.max(0,p.u-0.002),ym=(yLo+yHi) / 2;
const a=surfacePoint(S,H,ul,vAtY(S,H,ul,ym)),b=surfacePoint(S,H,um,vAtY(S,H,um,ym));
const tx=b[0]-a[0],tz=Math.abs(b[2])-Math.abs(a[2]),tl=Math.hypot(tx,tz);
n=[-tz / tl,tx / tl];if(n[1]<0)n=[-n[0],-n[1]];
inLo=[inLo[0],yLo,Math.max(half,Math.abs(inLo[2]))-embed];inHi=[inHi[0],yHi,Math.max(half,Math.abs(inHi[2]))-embed];
}else{
inLo=[p.x,yLo,half-embed];inHi=[p.x,yHi,half-embed];n=[0,1];
}
const outLo=[inLo[0]+n[0]*mo,yLo,inLo[2]+n[1]*mo],outHi=[inHi[0]+n[0]*mo,yHi,inHi[2]+n[1]*mo];
const base=pos.length / 3;
for(const q of[inLo,outLo,outHi,inHi])pos.push(q[0],q[1],q[2]);
return{base,s:+p.s.toFixed(3),x:+inLo[0].toFixed(3),yLo:+yLo.toFixed(3),yHi:+yHi.toFixed(3),dep:+dep.toFixed(4),mo:+mo.toFixed(4),
kind:p.kind,u:p.u!==undefined?+p.u.toFixed(5):null};
});
for(let k=0;k+1<rows.length;k++){
const a=rows[k].base,b=rows[k+1].base;
for(let j=0;j<4;j++){const j1=(j+1)%4;idx.push(a+j,b+j1,b+j,a+j,a+j1,b+j1);}
}
{const a=rows[0].base,b=rows[rows.length-1].base;idx.push(a,a+1,a+2,a,a+2,a+3,b,b+2,b+1,b,b+3,b+2);}
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
const stemRow=rows[nSide];
headRead.cheeks.push({which,armSideM:CK.armSideM,armKneeM:+armK.toFixed(3),kneeClamped:armK<CK.armKneeM-1e-6,
stemYLo:stemRow.yLo,stemYHi:stemRow.yHi,stemX:+xS.toFixed(3),aft:rows[0],fore:rows[rows.length-1]});
for(const sgn of[-1,1]){
const m=new THREE.Mesh(geo,mats.woodPale);
if(sgn<0)m.scale.z=-1;
m.userData.headCheek={which,sgn};m.userData.solid=true;
group.add(tag(m,'headCheek'));
}
}
const lo=headRead.cheeks[0],up=headRead.cheeks[1];
headRead.stemGapM=+(up.stemYLo-lo.stemYHi).toFixed(3);
const rr=S.hawse.diaM / 2+(S.hawse.pipeThickM||0.03);
headRead.holes=HB.holes.map(h=>({c:h.c,u:+h.u.toFixed(4),y:+h.p[1].toFixed(3),
bolsterBelowM:+(h.p[1]-rr-CL.lowerTop(h.u)).toFixed(3),bolsterAboveM:+(CL.upperBot(h.u)-h.p[1]-rr).toFixed(3)}));
{const rc=rails[1][0];let best=null;
for(let i=0;i<=400;i++){const q=rc.getPoint(i / 400);if(!best||Math.abs(q.x-xT)<Math.abs(best.x-xT))best=q;}
const hf=CK.heightsFt||{},FT=0.3048,ft=v=>(Array.isArray(v)?v[0]+v[1] / 12:v);
headRead.mainRailTopAtStem=+(best.y+railR).toFixed(3);
headRead.lowerSideToMainRailM=+(best.y+railR-lo.stemYLo).toFixed(3);
if(hf.mainRailUpperSideAtStem&&hf.lowerCheekLowerSideAtStem)
headRead.steelLowerSideToMainRailM=+((ft(hf.mainRailUpperSideAtStem)-ft(hf.lowerCheekLowerSideAtStem))*FT).toFixed(3);}
S.__headRead=headRead;
}
if(HL){group.add(tag(g,'head'));buildHeadTable(S,H,group,mats,HL);return;}
if(grade>=2){
let fStem=0.5;
for(let i=0;i<=40;i++)
if(rails[0][0].getPoint(i / 40).x<top[0]){fStem=i / 40;break;}
for(let k=0;k<3;k++){
const f=fStem+(0.92-fStem)*(0.18+k*0.32);
for(const side of rails){
const a=side[0].getPoint(f),b=side[1].getPoint(f);
const d=b.clone().sub(a);
const t=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.009,B*0.009,d.length(),6),mats.woodPale);
t.position.copy(a).addScaledVector(d,0.5);
t.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
g.add(t);
}
}
for(let k=0;k<4;k++){
const f=fStem+(0.90-fStem)*(0.12+k*0.25);
const pp=rails[0][0].getPoint(f),ps=rails[1][0].getPoint(f);
const plank=new THREE.Mesh(
new THREE.BoxGeometry(L*0.014,B*0.010,Math.abs(pp.z-ps.z)*0.98+B*0.02),
mats.woodPale);
plank.position.set((pp.x+ps.x) / 2,(pp.y+ps.y) / 2-railR*0.8,(pp.z+ps.z) / 2);
g.add(plank);
}
}
const gx=top[0]-L*0.012;
const gy=spritY(gx)+B*0.032;
const gBot=kneeTopY-B*0.13;
const cy=(gy+gBot) / 2,semiY=(gy-gBot) / 2,semiZ=B*0.030;
const gpts=[];
const TURNS=3,SEG=22;
for(let i=0;i<=TURNS*SEG;i++){
const t=(i / SEG)*Math.PI*2;
gpts.push(new THREE.Vector3(
gx-B*0.022+(i / (TURNS*SEG))*B*0.055,
cy+semiY*Math.cos(t),semiZ*Math.sin(t)));
}
g.add(new THREE.Mesh(
new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gpts),TURNS*SEG,B*0.008,5,false),
mats.ropeSolid));
group.add(tag(g,'head'));
}
function quarterGallerySpec(S,H){
const R=S.quarterGallery;
if(!R||!R.heightsFt||!R.storeys||!R.storeys.length)return null;
const FT=0.3048,ft=v=>(Array.isArray(v)?v[0]+v[1] / 12:v);
const hf=R.heightsFt;
const islT=H.islandTop(1),anchorY=islT!==null?islT:H.sheer(1);
const WL=R.registerOn==='waterline'&&S.sheerTable&&S.sheerTable.waterlineOverRabbetFt;
const Y=h=>WL?(ft(h)-ft(WL))*FT:anchorY-(ft(hf.taffrailTop)-ft(h))*FT;
const balconyDeckY=Y(ft(hf.lowerBreastrail)-ft(hf.breastrailOverDeck));
const qdY=H.islandDeck(1);
const P=R.projectionM||0.76;
const storeys=R.storeys.map((st,i)=>{
const floorY=WL?(i===0?Y(hf.upperCounter):qdY)
:i===0?balconyDeckY:(qdY!==null?qdY:balconyDeckY+2.0);
const lightH=ft(st.lightsFt[0])*FT,lightW=ft(st.lightsFt[1])*FT;
return{name:st.name,floorY,rimM:ft(st.rimFt)*FT,lightH,lightW};
});
const SILL_M=0.45;
for(let i=0;i<storeys.length;i++){
const st=storeys[i];
st.topY=i+1<storeys.length?storeys[i+1].floorY:WL&&H.poopDeck(1)!==null?H.poopDeck(1):anchorY-0.25;
const want=WL&&i===storeys.length-1?ft(hf.breastrailOverDeck)*FT:SILL_M;
st.sillM=Math.max(0,Math.min(want,st.topY-0.12-st.lightH-st.floorY));
st.lightY=st.floorY+st.sillM+st.lightH / 2;
}
const read={
anchorY:+anchorY.toFixed(3),
taffrailY:+Y(hf.taffrailTop).toFixed(3),registerOn:WL?'waterline':'taffrailTop',
balconyDeckY:+balconyDeckY.toFixed(3),modelDeckY:+(WL?qdY+(R.quarterDeckRoundUpM||0):H.deck(1)).toFixed(3),
lowerCounterY:+Y(hf.lowerCounter).toFixed(3),upperCounterY:+Y(hf.upperCounter).toFixed(3),
projectionM:P,projectionFrom:R.projectionM?'class: quarterGallery.projectionFromProvenance':'class',
storeys:storeys.map(st=>({name:st.name,floorY:+st.floorY.toFixed(3),topY:+st.topY.toFixed(3),
rimM:+st.rimM.toFixed(3),lightH:+st.lightH.toFixed(3),lightW:+st.lightW.toFixed(3),lightY:+st.lightY.toFixed(3),
sillM:+st.sillM.toFixed(3)}))
};
return{P,storeys,anchorY,taffrailY:WL?Y(hf.taffrailTop):null,taffrailDepthM:hf.taffrailDepth?ft(hf.taffrailDepth)*FT:null,
lowerCounterY:Y(hf.lowerCounter),upperCounterY:Y(hf.upperCounter),
pierM:R.pierM||0.25,read};
}
function buildQuarterGalleryBay(S,H,QG,g,mats,glass){
const L=S.lwl;
const xAt=u=>(u-0.5)*L+H.rake(u);
const sideAt=(u,y)=>{
if(y>=H.sheer(u)){const p=surfacePoint(S,H,u,1.0);return[p[0],sideOver(S,H,u,y)];}
let a=0,b=1;
for(let i=0;i<24;i++){const m=(a+b) / 2;if(surfacePoint(S,H,u,m)[1]<y)a=m;else b=m;}
const p=surfacePoint(S,H,u,(a+b) / 2);return[p[0],Math.abs(p[2])];
};
const memo=new Map();
const lineAt=y=>{
const k=y.toFixed(3);if(memo.has(k))return memo.get(k);
const pts=[];let acc=0,prev=null;
for(let i=0;i<=160;i++){
const u=1-i*0.0009375;
const q=sideAt(u,y);
if(prev)acc+=Math.hypot(q[0]-prev[0],q[1]-prev[1]);
pts.push({s:acc,x:q[0],z:q[1]});prev=q;
}
memo.set(k,pts);return pts;
};
const at=(y,s)=>{
const pts=lineAt(y);
let i=1;while(i<pts.length-1&&pts[i].s<s)i++;
const a=pts[i-1],b=pts[i],t=Math.max(0,Math.min(1,(s-a.s) / Math.max(1e-9,b.s-a.s)));
const dl=Math.max(1e-9,b.s-a.s);
return[a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,(b.x-a.x) / dl,(b.z-a.z) / dl];
};
const{P,storeys}=QG;
const off=(s,Lr)=>{const f=Math.min(0.6,0.3*Lr),s0=Lr-f;
return s<=s0?1:0.5*(1+Math.cos(Math.PI*Math.min(1,(s-s0) / f)));};
const NS=16;
const loft=(rows,caps,mat)=>{
const pos=[],idx=[],nC=NS+2;
const vtx=(y,s,d,sgn,cheek)=>{
const[x,z,tx,tz]=at(y,s);
let nx=-tz,nz=tx;if(nz<0){nx=-nx;nz=-nz;}
return cheek?[x,y,sgn*(z+d)]:[x+nx*d,y,sgn*(z+nz*d)];
};
for(const sgn of[-1,1]){
const base=pos.length / 3;
for(const r of rows){
pos.push(...vtx(r.y,0,0,sgn,true));
for(let c=0;c<=NS;c++){
const s=(c / NS)*r.Lr,d=r.d*off(s,r.Lr);
pos.push(...vtx(r.y,s,d,sgn,c===0));
}
}
for(let j=0;j+1<rows.length;j++)
for(let c=0;c+1<nC;c++){
const a=base+j*nC+c,b=a+nC;
if(sgn>0)idx.push(a,b,a+1,a+1,b,b+1);else idx.push(a,a+1,b,a+1,b+1,b);
}
for(const j of caps){
const r=rows[j],cb=pos.length / 3;
for(let c=0;c<=NS;c++){const s=(c / NS)*r.Lr;pos.push(...vtx(r.y,s,0,sgn,true));}
for(let c=0;c<NS;c++){
const o0=base+j*nC+1+c,o1=o0+1,i0=cb+c,i1=i0+1;
idx.push(o0,i0,o1,o1,i0,i1);
}
}
}
const gg=new THREE.BufferGeometry();
gg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
gg.setIndex(idx);gg.computeVertexNormals();
const m=new THREE.Mesh(gg,mat);
m.userData.quarterGallery=QG.read;
return m;
};
const body=new THREE.MeshStandardMaterial({color:0x9c8259,roughness:0.68,side:THREE.DoubleSide});
const S0=storeys[0];
const yF=QG.taffrailY!==null?QG.lowerCounterY:Math.min(QG.upperCounterY,S0.floorY-0.4),fin=[];
for(let j=0;j<=6;j++){
const t=j / 6,y=yF+(S0.floorY-yF)*t;
fin.push({y,Lr:S0.rimM*(0.25+0.75*Math.sqrt(t)),d:P*Math.pow(t,0.7)});
}
const shells=[];
storeys.forEach((st,i)=>{
const rows=i===0?fin.slice(0,-1):[];
rows.push({y:st.floorY,Lr:st.rimM,d:P},{y:st.topY,Lr:st.rimM,d:P});
const caps=[rows.length-1];
if(i===storeys.length-1){
const yR=Math.max(st.topY+0.1,QG.anchorY);
rows.pop();caps.length=0;
rows.push({y:st.topY,Lr:st.rimM,d:P});
for(let j=1;j<=4;j++){const t=j / 4;
rows.push({y:st.topY+(yR-st.topY)*t,Lr:st.rimM*(1-0.35*t),d:P*Math.cos(t*Math.PI / 2)});}
}
shells.push({rows,caps,storey:st.name});
});
const txt=`Two storeys of lights built out ${P.toFixed(2)} m from the side (the class's figure; Steel's table does not give it). `
+`The lower storey's rim runs ${storeys[0].rimM.toFixed(2)} m forward from the corner of the stern`
+(storeys[1]?`, the upper's ${storeys[1].rimM.toFixed(2)} m`:'')+`, and its lights are `
+storeys.map(st=>`${st.lightH.toFixed(2)} by ${st.lightW.toFixed(2)} m`).join(' and ')
+` (Steel, 1805, Folio LI). A carved drop hangs under the lower storey to the upper counter.`;
for(const sh of shells){const m=loft(sh.rows,sh.caps,body);m.userData.galleryStorey=sh.storey;
g.add(tag(m,'gallery','Quarter gallery',txt));}
const rims=storeys.map(st=>({y:st.floorY,Lr:st.rimM}));
const top=storeys[storeys.length-1];rims.push({y:top.topY,Lr:top.rimM});
for(const r of rims){
const hR=0.07,rows=[{y:r.y-hR,Lr:r.Lr,d:P+0.06},{y:r.y+hR,Lr:r.Lr,d:P+0.06}];
g.add(tag(loft(rows,[0,1],mats.woodDark),'gallery'));
}
const[plC,plR]=S.sternLightPanes||[3,3];
const UP=new THREE.Vector3(0,1,0);
for(const st of storeys){
const f=Math.min(0.6,0.3*st.rimM),run=st.rimM-f-0.15;
const N=Math.max(1,Math.floor((run+QG.pierM) / (st.lightW+QG.pierM)));
const pitch=st.lightW+QG.pierM,s0=0.15+(run-N*pitch+QG.pierM) / 2+st.lightW / 2;
for(const sgn of[-1,1])for(let k=0;k<N;k++){
const s=s0+k*pitch,[x,z,tx,tz]=at(st.lightY,s);
let nx=-tz,nz=tx;if(nz<0){nx=-nx;nz=-nz;}
const lg=new THREE.Group();
lg.position.set(x+nx*P,st.lightY,sgn*(z+nz*P));
const pt=at(st.lightY+st.lightH / 2,s),pb=at(st.lightY-st.lightH / 2,s);
lg.rotation.order='YXZ';
lg.rotation.z=-Math.atan2((pt[0]-pb[0])*nx+(pt[1]-pb[1])*nz,st.lightH);
lg.rotation.y=-Math.atan2(sgn*nz,nx);
const sheet=new THREE.Mesh(new THREE.BoxGeometry(0.02,st.lightH,st.lightW),glass);
sheet.position.x=0.025;lg.add(tag(sheet,'gallery'));
const bw=0.05,bt=0.05;
for(let c=0;c<=plC;c++){
const bar=new THREE.Mesh(new THREE.BoxGeometry(bt,st.lightH+bw,bw),mats.woodPale);
bar.position.set(0.04,0,-st.lightW / 2+(c / plC)*st.lightW);lg.add(tag(bar,'gallery'));
}
for(let r=0;r<=plR;r++){
const bar=new THREE.Mesh(new THREE.BoxGeometry(bt,bw,st.lightW+bw),mats.woodPale);
bar.position.set(0.04,-st.lightH / 2+(r / plR)*st.lightH,0);lg.add(tag(bar,'gallery'));
}
lg.userData.galleryLight={storey:st.name,s:+s.toFixed(3),w:+st.lightW.toFixed(3),h:+st.lightH.toFixed(3)};
g.add(lg);
}
}
}
function buildStern(S,group,mats){
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const g=new THREE.Group();
const fb=H.sheer(1.0);
const xF=surfacePoint(S,H,1.0,1.0)[0];
const atH=zH=>{
let lo=0.62,hi=1.0;
if(surfacePoint(S,H,1.0,hi)[1]<=zH)return surfacePoint(S,H,1.0,hi);
for(let i=0;i<26;i++){const m=(lo+hi) / 2;if(surfacePoint(S,H,1.0,m)[1]<zH)lo=m;else hi=m;}
return surfacePoint(S,H,1.0,(lo+hi) / 2);
};
const halfAt=zH=>atH(zH)[2];
const faceX=zH=>atH(zH)[0];
const faceLean=zH=>{
const a=atH(zH-0.25),b=atH(zH+0.25);
return Math.atan2(b[0]-a[0],Math.max(1e-3,b[1]-a[1]));
};
const glass=new THREE.MeshStandardMaterial({
color:0x1d2a2b,roughness:0.18,metalness:0.42});
const QG=quarterGallerySpec(S,H);
const rows=S.sternLights||0;
const rowZ=[];
if(QG&&QG.storeys.length===rows)for(const st of QG.storeys)rowZ.push(st.lightY);
else for(let r=0;r<rows;r++)
rowZ.push(fb*(rows===1?0.55:0.42+0.30*r));
const wh=fb*0.16;
const[plC,plR]=S.sternLightPanes||[3,3];
const pierF=S.sternLightPierFrac!==undefined?S.sternLightPierFrac:0.26;
const pitchT=S.sternLightPitchM||1.25;
const barW=0.045,sashT=B*0.012;
for(const zc of rowZ){
const hw=halfAt(zc)*0.84;
const N=Math.max(3,Math.min(7,Math.round((2*hw) / pitchT)));
const pitch=(2*hw) / N,lw=pitch*(1-pierF),gh=wh*0.80;
const pw=(lw-(plC-1)*barW) / plC,ph=(gh-(plR-1)*barW) / plR;
const sash=new THREE.Shape();
sash.moveTo(-hw,-wh / 2);sash.lineTo(hw,-wh / 2);
sash.lineTo(hw,wh / 2);sash.lineTo(-hw,wh / 2);sash.closePath();
for(let i=0;i<N;i++){
const zi=-hw+pitch*(i+0.5);
for(let cx=0;cx<plC;cx++)for(let cy=0;cy<plR;cy++){
const h0=zi-lw / 2+cx*(pw+barW),v0=-gh / 2+cy*(ph+barW);
const hole=new THREE.Path();
hole.moveTo(h0,v0);hole.lineTo(h0+pw,v0);
hole.lineTo(h0+pw,v0+ph);hole.lineTo(h0,v0+ph);hole.closePath();
sash.holes.push(hole);
}
}
const fr=new THREE.Mesh(
new THREE.ExtrudeGeometry(sash,{depth:sashT,bevelEnabled:false}),
mats.woodPale);
fr.rotation.y=Math.PI / 2;
fr.position.set(B*0.002,0,0);
const tierG=new THREE.Group();
tierG.position.set(faceX(zc),zc,0);
tierG.rotation.z=-faceLean(zc);
g.add(tierG);
tierG.add(tag(fr,'sternlight'));
const gl=new THREE.Mesh(new THREE.BoxGeometry(0.012,gh,2*hw),glass);
gl.position.set(B*0.004,0,0);
tierG.add(tag(gl,'sternlight'));
for(const zm of(QG?[]:[zc-wh*0.80,zc+wh*0.80])){
const w2=halfAt(zm)*0.94;
const rail=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.008,B*0.008,w2*2,6),mats.woodDark);
rail.rotation.x=Math.PI / 2;
rail.position.set(faceX(zm)+B*0.004,zm,0);
g.add(tag(rail,'transom'));
}
}
if(QG)for(const zm of[QG.lowerCounterY,QG.upperCounterY, ...QG.storeys.map(st=>st.floorY).filter(y=>Math.abs(y-QG.upperCounterY)>0.05)]){
const w2=halfAt(zm)*0.94;
const rail=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.008,B*0.008,w2*2,6),mats.woodDark);
rail.rotation.x=Math.PI / 2;
rail.position.set(faceX(zm)+B*0.004,zm,0);
rail.userData.sternRecord=QG.read;
g.add(tag(rail,'transom'));
}
const islT=H.islandTop(1);
if(QG&&QG.taffrailY!==null&&islT!==null&&QG.taffrailY>islT+0.1){
const halfT=sideOver(S,H,1,islT)*0.97,yC=QG.taffrailY,yL=yC-(QG.taffrailDepthM||1.0),sh=new THREE.Shape(),N=24;
const crown=f=>islT+(yC-islT)*Math.pow(Math.cos(f*Math.PI / 2),0.8);
sh.moveTo(-halfT,yL);sh.lineTo(halfT,yL);
for(let k=N;k>=0;k--){const f=-1+2*k / N;sh.lineTo(f*halfT,Math.max(yL+0.2,crown(f)));}
sh.closePath();
const tm=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:0.10,bevelEnabled:false}),mats.woodDark);
tm.rotation.y=Math.PI / 2;tm.position.set(xF+0.005,0,0);
tm.userData.taffrailBoard={top:+yC.toFixed(3),foot:+yL.toFixed(3)};
g.add(tag(tm,'taffrail'));
const pts=[];for(let k=0;k<=N;k++){const f=-1+2*k / N;pts.push(new THREE.Vector3(xF+0.055,crown(f),f*halfT));}
g.add(tag(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,B*0.007,6,false),mats.woodPale),'taffrail'));
}else if((rows||S.gunDecks)&&islT!==null){
const halfT=halfAt(fb)*0.97,hR=B*0.055;
const arc=new THREE.CatmullRomCurve3([
new THREE.Vector3(xF,islT,-halfT),
new THREE.Vector3(xF,islT+hR*0.35,0),
new THREE.Vector3(xF,islT,halfT)]);
g.add(tag(new THREE.Mesh(
new THREE.TubeGeometry(arc,16,B*0.011,6,false),mats.woodDark),'taffrail'));
}else if((rows||S.gunDecks)&&!S.castles){
const halfT=halfAt(fb)*0.97;
const hR=B*0.055;
const arc=new THREE.CatmullRomCurve3([
new THREE.Vector3(xF,fb+hR,-halfT),
new THREE.Vector3(xF,fb+hR*1.35,0),
new THREE.Vector3(xF,fb+hR,halfT)]);
g.add(tag(new THREE.Mesh(
new THREE.TubeGeometry(arc,16,B*0.011,6,false),mats.woodDark),'taffrail'));
const NB=5;
for(let i=0;i<NB;i++){
const p=arc.getPoint(i / (NB-1));
const h=p.y-fb;
const bal=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.005,B*0.005,h,5),mats.woodPale);
bal.position.set(xF,fb+h / 2,p.z);
g.add(tag(bal,'taffrail'));
}
}
if(QG)buildQuarterGalleryBay(S,H,QG,g,mats,glass);
else if(S.gunDecks&&!S.castles){
const zG0=fb*0.30,zG1=fb*(rows>=2?0.88:0.62);
const NZ=8,NA=5,rMax=B*0.052;
const rAt=zH=>{
const t=(zH-zG0) / (zG1-zG0);
return rMax*Math.pow(Math.min(1,t / 0.30),0.8);
};
for(const sgn of[-1,1]){
const gp=[],gi=[];
for(let j=0;j<=NZ;j++){
const zH=zG0+(zG1-zG0)*(j / NZ);
const c=atH(zH);
const cz=sgn*c[2]*0.995,r=rAt(zH);
for(let i=0;i<=NA;i++){
const a=(i / NA)*Math.PI / 2;
gp.push(c[0]+r*Math.cos(a),zH,cz+sgn*r*Math.sin(a));
}
}
for(let j=0;j<NZ;j++)
for(let i=0;i<NA;i++){
const a=j*(NA+1)+i;
if(sgn>0)gi.push(a,a+1,a+NA+1,a+1,a+NA+2,a+NA+1);
else gi.push(a,a+NA+1,a+1,a+1,a+NA+1,a+NA+2);
}
const nRing=(NZ+1)*(NA+1);
for(let j=0;j<=NZ;j++){
const zH=zG0+(zG1-zG0)*(j / NZ),c=atH(zH);
gp.push(c[0],zH,sgn*c[2]*0.995);
}
for(let j=0;j<NZ;j++){
const k0=nRing+j,k1=k0+1;
for(const i of[0,NA]){
const a0=j*(NA+1)+i,a1=a0+NA+1;
if((sgn>0)===(i===0))gi.push(k0,a1,a0,k0,k1,a1);
else gi.push(k0,a0,a1,k0,a1,k1);
}
}
const gg=new THREE.BufferGeometry();
gg.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));
gg.setIndex(gi);gg.computeVertexNormals();
const bay=new THREE.Mesh(gg,new THREE.MeshStandardMaterial({
color:0x9c8259,roughness:0.68,side:THREE.DoubleSide}));
g.add(tag(bay,'gallery'));
const cT=atH(zG1),rL=rMax*1.12,pie=new THREE.Shape();
pie.moveTo(0,0);
for(let i=0;i<=8;i++){
const a=(i / 8)*Math.PI / 2;
pie.lineTo(rL*Math.cos(a),-sgn*rL*Math.sin(a));
}
pie.closePath();
const lidG=new THREE.ExtrudeGeometry(pie,{depth:B*0.012,bevelEnabled:false});
{const pa=lidG.attributes.position,sl=Math.tan(faceLean(zG1));
for(let i=0;i<pa.count;i++)pa.setX(i,pa.getX(i)+sl*pa.getZ(i));
lidG.computeVertexNormals();}
const lid=new THREE.Mesh(lidG,mats.woodDark);
lid.rotation.x=-Math.PI / 2;
lid.position.set(cT[0],zG1,sgn*cT[2]*0.995);
g.add(tag(lid,'gallery'));
for(const zc of(rowZ.length?rowZ:[(zG0+zG1) / 2])){
if(zc<zG0+wh*0.5||zc>zG1-wh*0.4)continue;
const c=atH(zc),r=rAt(zc);
const pane=new THREE.Mesh(
new THREE.BoxGeometry(B*0.010,wh*0.8,B*0.045),glass);
pane.position.set(c[0]+(r+B*0.004)*Math.SQRT1_2,
zc,sgn*(c[2]*0.995+(r+B*0.004)*Math.SQRT1_2));
pane.rotation.y=-sgn*Math.PI / 4;
g.add(tag(pane,'gallery'));
}
}
}
group.add(g);
}
function buildJunkEnds(S,group){
const H=hullSurface(S);
const L=S.lwl;
const plank=new THREE.MeshStandardMaterial({
color:0x4a3620,roughness:0.88,side:THREE.DoubleSide});
for(const bow of[true,false]){
const u0=bow?0.002:0.998;
const pos=[],idx=[];
const NV=16,NW=8;
for(let j=0;j<=NV;j++){
const v=j / NV;
const p=surfacePoint(S,H,u0,v);
const lip=(bow?-1:1)*L*0.004;
for(let i=0;i<=NW;i++){
const t=(i / NW)*2-1;
pos.push(p[0]+(1-Math.abs(t))*lip,p[1],t*p[2]*0.996);
}
}
for(let j=0;j<NV;j++)
for(let i=0;i<NW;i++){
const a=j*(NW+1)+i;
idx.push(a,a+NW+1,a+1,a+1,a+NW+1,a+NW+2);
}
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.setIndex(idx);g.computeVertexNormals();
group.add(tag(new THREE.Mesh(g,plank),bow?'bowtransom':'sterntransom'));
}
}
function buildJunkCastle(S,group){
if(!(S.poop&&S.poop.length===3))return;
const[pA,pB,tiers]=S.poop;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const dh=B*0.115;
const wall=new THREE.MeshStandardMaterial({
color:0x6a4d28,roughness:0.82,side:THREE.DoubleSide});
const roofM=new THREE.MeshStandardMaterial({
color:0x35281a,roughness:0.90,side:THREE.DoubleSide});
const lattice=new THREE.MeshStandardMaterial({color:0x271c10,roughness:0.94});
const g=new THREE.Group();
for(let t=0;t<tiers;t++){
const u0=pA+0.030*t,u1=pB-0.012*t;
const inset=B*(0.030+0.055*t);
const half=u=>Math.max(B*0.10,
Math.abs(surfacePoint(S,H,Math.max(0.001,Math.min(0.999,u)),1.0)[2])-inset);
const y0=u=>H.deck(u)+dh*t,y1=u=>H.deck(u)+dh*(t+1);
const N=Math.max(8,Math.round((u1-u0)*L / 1.8));
const path=[];
for(let k=0;k<=N;k++){const u=u0+(u1-u0)*k / N;path.push({u,x:(u-0.5)*L+H.rake(u),z:half(u)});}
for(let k=N;k>=0;k--){const u=u0+(u1-u0)*k / N;path.push({u,x:(u-0.5)*L+H.rake(u),z:-half(u)});}
path.push(path[0]);
const tp=[],ti=[];
for(const p of path)
tp.push(p.x,y0(p.u)-dh*0.10,p.z,p.x,y1(p.u),p.z);
for(let k=0;k+1<path.length;k++){
const a=k*2,b=a+2;
ti.push(a,b,a+1,a+1,b,b+1);
}
const wg=new THREE.BufferGeometry();
wg.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));
wg.setIndex(ti);wg.computeVertexNormals();
g.add(new THREE.Mesh(wg,wall));
const ov=B*0.045;
const rp=[],ri=[];
for(let k=0;k<=N;k++){
const u=u0+(u1-u0)*k / N;
const ext=(k===0?-1:k===N?1:0)*L*0.006;
rp.push((u-0.5)*L+H.rake(u)+ext,y1(u)+dh*0.02,-(half(u)+ov),
(u-0.5)*L+H.rake(u)+ext,y1(u)+dh*0.02,(half(u)+ov));
}
for(let k=0;k<N;k++){const a=k*2,b=a+2;ri.push(a,b,a+1,a+1,b,b+1);}
const rg=new THREE.BufferGeometry();
rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));
rg.setIndex(ri);rg.computeVertexNormals();
g.add(new THREE.Mesh(rg,roofM));
const K=Math.max(2,Math.round((u1-u0)*L / 3.2));
for(let k=1;k<K;k++){
const u=u0+(u1-u0)*(k / K);
for(const sgn of[-1,1]){
const w=new THREE.Mesh(
new THREE.BoxGeometry(L*0.012,dh*0.44,B*0.006),lattice);
w.position.set((u-0.5)*L+H.rake(u),
(y0(u)+y1(u)) / 2+dh*0.06,sgn*half(u));
g.add(w);
}
}
}
group.add(tag(g,'poop'));
}
function castleTiers(S,H){
const C=S.castles;if(!C||!(C.fore||C.aft))return[];
H=H||hullSurface(S);
const L=S.lwl,B=S.beam;
const dh=C.deckHM||B*0.16;
const cl=u=>Math.max(0.001,Math.min(0.999,u));
const halfAt=u=>Math.abs(surfacePoint(S,H,cl(u),1.0)[2]);
const out=[];
for(const end of['fore','aft']){
const spec=C[end];if(!spec)continue;
const[u0,u1,tiers]=spec,aft=end==='aft',span=u1-u0;
for(let t=0;t<tiers;t++){
const a=aft?u0+span*0.40*t:u0;
const b=aft?u1:u1-span*0.40*t;
const inset=B*(0.02+0.035*t);
out.push({end,t,u0:a,u1:b,inset,dh,
half:u=>Math.max(halfAt(u)*0.5,halfAt(u)-inset),
yB:u=>H.deck(cl(u))+dh*t,
yT:u=>H.deck(cl(u))+dh*(t+1)});
}
}
return out;
}
function deckCovers(S,H){
H=H||hullSurface(S);
const out=[...islandCovers(S,H)];
const C=S.castles;if(!C||!C.openToWaist||!C.openToWaist.length)return out.slice(0,4);
const L=S.lwl,cl=u=>Math.max(0.001,Math.min(0.999,u)),xAt=u=>(u-0.5)*L+H.rake(cl(u));
for(const T of castleTiers(S,H)){
if(T.t!==0||!C.openToWaist.includes(T.end))continue;
let y=Infinity;
for(let k=0;k<=16;k++)y=Math.min(y,T.yT(T.u0+(T.u1-T.u0)*k / 16));
const v=new THREE.Vector4(xAt(T.u0),xAt(T.u1),y,T.end==='aft'?-1:1);
v.hw=[];
for(let k=0;k<8;k++){
const x=v.x+(v.y-v.x)*k / 7;
let a=T.u0,b=T.u1;
for(let j=0;j<30;j++){const m=(a+b) / 2;if(xAt(m)<x)a=m;else b=m;}
v.hw.push(T.half((a+b) / 2));
(v.st=v.st||[]).push([T.half((a+b) / 2)-COVER_SIDE_M,T.half((a+b) / 2)-COVER_SIDE_M,H.deck(cl((a+b) / 2))]);
}
v.endIn=COVER_SIDE_M;
coverEndLine(S,H,v,T.end==='aft'?1:0,H.deck(T.end==='aft'?0.999:0.001));
v.from='castle';v.name=T.end;
out.push(v);
}
return out.slice(0,4);
}
const COVER_SIDE_M=0.25;
function coverEndLine(S,H,v,uEnd,yDeck){
const xe=y=>{
if(y>=H.sheer(uEnd))return surfacePoint(S,H,uEnd,1.0)[0];
let a=0,b=1;
for(let i=0;i<26;i++){const m=(a+b) / 2;if(surfacePoint(S,H,uEnd,m)[1]<y)a=m;else b=m;}
return surfacePoint(S,H,uEnd,(a+b) / 2)[0];
};
const xc=xe(v.z),xd=xe(yDeck);
v.endOff=xc-(v.w<0?v.y:v.x);
v.endLean=Math.abs(v.z-yDeck)>0.1?(xc-xd) / (v.z-yDeck):0;
}
function islandCovers(S,H){
const I=S.islands;
if(!(I&&I.list&&I.list.length)||S.build==='steel'||S.build==='iron'||S.iron)return[];
H=H||hullSurface(S);
const L=S.lwl,cl=u=>Math.max(0,Math.min(1,u));
const xAt=u=>(u-0.5)*L+H.rake(u);
const shellHalf=(u,y)=>{
const uc=cl(u);
if(y>=H.sheer(uc))return sideOver(S,H,uc,y);
let a=0,b=1;
for(let i=0;i<24;i++){const m=(a+b) / 2;if(surfacePoint(S,H,uc,m)[1]<y)a=m;else b=m;}
return Math.abs(surfacePoint(S,H,uc,(a+b) / 2)[2]);
};
const out=[];
for(const isl of I.list){
const u0=isl.u[0],u1=isl.u[1];
const top=u=>Math.max(H.islandTop(u),H.sheer(u)+0.05);
const iDeck=H.islandDeck;
const ends=[...(u0>0&&!isl.beakhead?[-1]:[]), ...(u1<1?[1]:[])];
for(const w of ends){
const a=ends.length===2&&w>0?(u0+u1) / 2:u0,b=ends.length===2&&w<0?(u0+u1) / 2:u1;
let y=Infinity;
for(let k=0;k<=16;k++)y=Math.min(y,iDeck(a+(b-a)*k / 16));
const v=new THREE.Vector4(xAt(a),xAt(b),y,w);
v.hw=[];
for(let k=0;k<8;k++){
const x=v.x+(v.y-v.x)*k / 7;
let p=a,q=b;
for(let j=0;j<30;j++){const m=(p+q) / 2;if(xAt(m)<x)p=m;else q=m;}
const u=(p+q) / 2;
v.hw.push(Math.max(shellHalf(u,H.deck(cl(u))),shellHalf(u,iDeck(u)))+0.05);
(v.st=v.st||[]).push([shellHalf(u,H.deck(cl(u)))-COVER_SIDE_M,shellHalf(u,iDeck(u))-COVER_SIDE_M,H.deck(cl(u))]);
}
v.endIn=ends.length===2?0:COVER_SIDE_M;
if(ends.length===2||isl.beakhead){v.endOff=0;v.endLean=0;}
else coverEndLine(S,H,v,w<0?1:0,H.deck(w<0?0.999:0.001));
v.from='island';v.name=isl.name;
out.push(v);
}
}
return out;
}
let COVER_GLSL=null;
function coverGlsl(){
if(COVER_GLSL!==null)return COVER_GLSL;
const s=(typeof SHADERS!=='undefined'&&SHADERS['DECK_FRAG.frag'])||'';
const a=s.indexOf('#define COVER_TERM_BEGIN'),b=s.indexOf('#define COVER_TERM_END');
COVER_GLSL=a>=0&&b>a?s.slice(s.indexOf('\n',a)+1,b):'';
return COVER_GLSL;
}
function lightUnderCovers(group,deckMat){
const U=deckMat&&deckMat.uniforms,covers=deckMat&&deckMat.userData.covers;
if(!U||!covers||!covers.length||!coverGlsl())return 0;
group.updateMatrixWorld(true);
const inv=new THREE.Matrix4().copy(group.matrixWorld).invert(),M=new THREE.Matrix4(),I=new THREE.Matrix4();
const hullInv={value:new THREE.Matrix4()},clones=new Map(),box=new THREE.Box3(),b=new THREE.Box3();
const hwMax=c=>Math.max(...c.hw, ...c.st.map(q=>Math.max(q[0],q[1])));
const y0=c=>Math.min(...c.st.map(q=>q[2]))-0.05;
const reaches=bb=>covers.some(c=>bb.max.x>c.x0&&bb.min.x<c.x1&&bb.min.y<c.y-0.02&&bb.max.y>y0(c)&&
bb.max.z>-hwMax(c)&&bb.min.z<hwMax(c));
let n=0;
group.traverse(o=>{
if(!o.isMesh||Array.isArray(o.material)||!o.material||!o.material.isMeshStandardMaterial)return;
if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
M.multiplyMatrices(inv,o.matrixWorld);
if(o.isInstancedMesh){
box.makeEmpty();
for(let i=0;i<o.count;i++){o.getMatrixAt(i,I);box.union(b.copy(o.geometry.boundingBox).applyMatrix4(I.premultiply(M)));}
}else box.copy(o.geometry.boundingBox).applyMatrix4(M);
if(!reaches(box))return;
let m=clones.get(o.material);
if(!m){
m=o.material.clone();
m.userData=Object.assign({},o.material.userData,{coverLit:true,coverUniforms:U.uCover});
m.onBeforeCompile=sh=>{
sh.uniforms.uCover=U.uCover;sh.uniforms.uCoverN=U.uCoverN;sh.uniforms.uCoverHW=U.uCoverHW;sh.uniforms.uCoverSt=U.uCoverSt;sh.uniforms.uCoverEnd=U.uCoverEnd;
sh.uniforms.uSun=U.uSun;sh.uniforms.uHullInv=hullInv;
sh.vertexShader='uniform mat4 uHullInv;\nuniform vec3 uSun;\nvarying vec3 vCovO;\nvarying vec3 vCovLo;\n'+
sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
{ vec4 cp = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
cp = instanceMatrix * cp;
#endif
vCovO = (uHullInv * modelMatrix * cp).xyz;
vCovLo = normalize(mat3(uHullInv) * uSun); }`);
sh.fragmentShader='#define COVER_PARTS\n'+coverGlsl()+'varying vec3 vCovO;\nvarying vec3 vCovLo;\n'+
sh.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
{ vec2 cvis = coverVisPart(vCovO, vCovLo);
reflectedLight.directDiffuse *= cvis.x; reflectedLight.directSpecular *= cvis.x;
float skv = max(cvis.y, 0.08);
reflectedLight.indirectDiffuse *= skv; reflectedLight.indirectSpecular *= skv; }`);
};
m.customProgramCacheKey=()=>'cover-lit-r394';
clones.set(o.material,m);
}
o.material=m;
const prev=o.onBeforeRender;
o.onBeforeRender=function(...a){hullInv.value.copy(group.matrixWorld).invert();return prev.apply(this,a);};
n++;
});
return n;
}
function castleTopAt(S,H,u){
let top=null;
for(const T of castleTiers(S,H)){
if(u<T.u0||u>T.u1)continue;
if(!top||T.t>top.tier)top={y:T.yT(u),half:T.half(u),end:T.end,tier:T.t,dh:T.dh,
railH:(S.castles&&S.castles.railHM)||0.9};
}
return top;
}
function raisedDeckAt(S,H,u){
H=H||hullSurface(S);
const uc=Math.max(0.001,Math.min(0.999,u));
let top=null;
const ct=castleTopAt(S,H,uc);
if(ct)top={y:ct.y,what:(ct.end==='aft'?'aftcastle':'forecastle')+' tier '+ct.tier};
const GD=S.gunDeck;
if(GD&&uc>=GD.from&&uc<=GD.to){
const y=surfacePoint(S,H,0.5,1.0)[1]+GD.height+S.beam*0.007;
if(!top||y>top.y)top={y,what:'gun deck'};
}
if(S.islands){
const y=H.topDeck(uc);
if(y!==null&&(!top||y>top.y))top={y,what:H.poopOf(uc)?'roundhouse deck':'island deck'};
}
return top;
}
function channelRun(S,H,u,halfU){
halfU=halfU||0.0275;
const top=castleTopAt(S,H,u);
const key=c=>c?c.end+c.tier:'';
const same=uu=>key(castleTopAt(S,H,uu))===key(top);
let lo=u-halfU,hi=u+halfU;
const step=0.001;
while(lo<u-step&&!same(lo))lo+=step;
while(hi>u+step&&!same(hi))hi-=step;
return{lo,hi,top};
}
function shroudFeet(S,H,mk,FINE){
if(!mk.shrouds)return null;
const L=S.lwl,B=S.beam,u=mk.at,n=mk.shrouds;
const SF=!!(mk.shroudFixing&&mk.shroudFixing.stationsU&&mk.shroudFixing.stationsU.length);
const kind=shroudSetupKindOf(S,mk);
const x=(u-0.5)*L+H.rake(u);
const CHR=kind==='deadeyes'&&FINE&&!SF?channelRecordOf(S,mk):null;
if(CHR)return recordedChannelFeet(S,H,mk,kind,x,CHR);
const CR=!SF&&FINE&&S.castles?channelRun(S,H,u,0.0275):null;
const CT=CR?CR.top:null;
const xs=[];
for(let s=0;s<n;s++){
const f=(s+1) / (n+1);
xs.push(CR?x+(CR.lo+(CR.hi-CR.lo)*f-u)*L:x+(f-0.5)*L*0.055);
}
const p=surfacePoint(S,H,u,0.985);
const cy=CT?CT.y-B*0.012:p[1]*0.97;
const cz=CT?CT.half:p[2];
const pitch=n>1?(xs[n-1]-xs[0]) / (n-1):Infinity;
const r=Math.min(B*0.018,0.25,pitch*0.42);
const chan=kind==='deadeyes'
?{x:(xs[0]+xs[n-1]) / 2,y:cy,z:cz+B*0.026,
len:CR?(CR.hi-CR.lo)*L:L*0.075,d:B*0.012,w:B*0.055}
:null;
const capH=S.capM?S.capM:B*0.016*1.6;
const capSeat=xf=>{
const uf=Math.max(0.02,Math.min(0.98,u+(xf-x) / L));
return{x:xf,y:H.sheer(uf)+capH,z:Math.abs(surfacePoint(S,H,uf,1)[2]),
timber:{what:'cap',x:xf,yTop:H.sheer(uf)+capH,yBot:H.sheer(uf),lenX:0.12}};
};
let seats=kind==='tackle'?xs.map(capSeat):null;
if(kind==='lashing'){
const CB=crossbeamsOf(S,H);
if(CB.length){
const sep=S.hullSep||S.loa*0.26;
const mine=lashingBeamsOf(S,H,CB,mk);
const takers=(S.masts||[]).map((m,i)=>({m,i,beams:shroudSetupKindOf(S,m)==='lashing'?lashingBeamsOf(S,H,CB,m):[]}));
seats=xs.map((xf,s)=>{
const bi=mine[Math.min(s,mine.length-1)],b=CB[bi];
const sharers=takers.filter(t=>t.beams.includes(bi)).sort((p,q)=>(p.m.at-q.m.at)||(p.i-q.i));
const rank=Math.max(0,sharers.findIndex(t=>t.m===mk));
return{x:b.x,y:b.yTop,z:sep / 2+Math.abs(surfacePoint(S,H,b.u,1)[2])+0.06,
timber:{what:'crossbeam',x:b.x,yTop:b.yTop,yBot:b.yBot,lenX:b.lenX,u:b.u,
rank,sharers:sharers.length,sharedWith:sharers.map(t=>t.i)}};
});
for(let s=0;s<n;s++)xs[s]=seats[s].x;
}else seats=xs.map(capSeat);
}
const drift=Math.max(0.5,Math.min(1.4,L*0.025));
const block=Math.max(0.12,Math.min(0.30,B*0.03));
const lashRec=mk.shroudFoot&&mk.shroudFoot.holeOverSeatM>0?mk.shroudFoot.holeOverSeatM:null;
const lash=lashRec||Math.max(0.25,Math.min(0.5,B*0.3));
return{kind,xs,y:cy+B*0.016,z:cz+B*0.046,r,chan,castle:CT,run:CR,seats,drift,block,lash,lashRead:!!lashRec};
}
function channelRecordOf(S,mk){
const C=S.channels;if(!C||!Array.isArray(C.masts))return null;
const i=(S.masts||[]).indexOf(mk),r=i>=0?C.masts[i]:null;
return r&&r.lenM>0?r:null;
}
function channelTopAt(S,H,xx){
const u=uAtXV(S,H,xx,1,Math.max(0.01,Math.min(0.99,xx / S.lwl+0.5)));
if(u===null)return null;
const p=surfacePoint(S,H,u,1);
return{u,x:p[0],y:p[1],z:Math.abs(p[2])};
}
function recordedChannelFeet(S,H,mk,kind,x,R){
const B=S.beam,n=mk.shrouds;
const x0=x-R.foreM,x1=x0+R.lenM;
const N=Math.max(8,Math.ceil(R.lenM / 0.4));
const rows=[];
for(let k=0;k<=N;k++){
const t=channelTopAt(S,H,x0+(x1-x0)*k / N);if(!t)continue;
rows.push({x:t.x,u:t.u,y:t.y+R.thickInM,zTop:t.z,zBot:t.z});
}
const pitch=R.lenM / n;
const r=Math.min(B*0.018,0.25,pitch*0.42);
const xs=[],ys=[],zs=[];
for(let s=0;s<n;s++){
const t=channelTopAt(S,H,x0+pitch*(s+0.5));
xs.push(t.x);ys.push(t.y+R.thickInM+r*0.6);zs.push(t.z+R.breadthM);
}
const mean=a=>a.reduce((p,q)=>p+q,0) / a.length;
const chan={rec:true,x:(x0+x1) / 2,x0,x1,len:R.lenM,w:R.breadthM,tIn:R.thickInM,tOut:R.thickOutM,rows,
y:mean(rows.map(q=>q.y))-R.thickInM / 2,z:mean(rows.map(q=>q.zTop))+R.breadthM / 2,d:R.thickInM};
return{kind,xs,ys,zs,y:mean(ys),z:mean(zs),r,chan,castle:null,run:null,seats:null,
drift:0,block:0,lash:0,lashRead:false,recorded:true,pitch};
}
function channelGeometry(C,sgn){
const R=C.rows,pos=[];
const ring=q=>[[q.x,q.y,q.zTop],[q.x,q.y,q.zTop+C.w],[q.x,q.y-C.tOut,q.zTop+C.w],[q.x,q.y-C.tIn,q.zBot]];
const tri=(a,b,c)=>{const t=sgn>0?[a,b,c]:[a,c,b];for(const p of t)pos.push(p[0],p[1],sgn*p[2]);};
for(let k=0;k+1<R.length;k++){
const A=ring(R[k]),Bq=ring(R[k+1]);
for(let j=0;j<4;j++){const j2=(j+1)%4;tri(A[j],A[j2],Bq[j]);tri(A[j2],Bq[j2],Bq[j]);}
}
const F=ring(R[0]),E=ring(R[R.length-1]);
tri(F[0],F[2],F[1]);tri(F[0],F[3],F[2]);
tri(E[0],E[1],E[2]);tri(E[0],E[2],E[3]);
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.computeVertexNormals();
return g;
}
function shroudSetupKindOf(S,mk){
if(!mk.shrouds)return null;
const SF=!!(mk.shroudFixing&&mk.shroudFixing.stationsU&&mk.shroudFixing.stationsU.length);
const anySquare=(S.masts||[]).some(m=>m.rig==='square');
const REC=['deadeyes','tackle','lashing'].includes(mk.shroudSetup)?mk.shroudSetup:null;
return SF?'fixing'
:REC?REC
:(mk.rig==='square'||mk.rig==='gaff'||anySquare)?'deadeyes'
:(mk.rig==='crabclaw'||mk.rig==='junk')?'lashing':'tackle';
}
function lashingBeamsOf(S,H,CB,mk){
const xm=(mk.at-0.5)*S.lwl+H.rake(mk.at);
return CB.map((b,i)=>({i,d:Math.abs(b.x-xm)})).sort((p,q)=>p.d-q.d)
.slice(0,mk.shrouds).map(p=>p.i).sort((p,q)=>p-q);
}
function crossbeamsOf(S,H){
if(!S.doubleHull)return[];
const sep=S.hullSep||S.loa*0.26,B=S.beam,L=S.lwl;
const rec=S.crossbeams>=2?Math.round(S.crossbeams):0;
const n=rec||3,u0=rec?0.15:0.30,u1=rec?0.85:0.70;
const out=[];
for(let k=0;k<n;k++){
const u=u0+(u1-u0)*k / (n-1);
out.push({u,x:(u-0.5)*L,lenX:S.loa*0.035,h:B*0.16,
yBot:H.sheer(u),yTop:H.sheer(u)+B*0.16,span:sep+B*1.6});
}
return out;
}
function platformOf(S,H){
if(!S.doubleHull)return null;
const sep=S.hullSep||S.loa*0.26,B=S.beam,L=S.lwl;
const h=B*0.05;
const REC=!!(S.platform&&S.platform.u0!==undefined&&S.platform.u1!==undefined);
const x0=REC?(S.platform.u0-0.5)*L:-S.loa*0.17;
const x1=REC?(S.platform.u1-0.5)*L:S.loa*0.17;
const CB=crossbeamsOf(S,H).filter(b=>b.x>=x0-0.01&&b.x<=x1+0.01);
const SEAT=0.01;
const botAt=x=>{
if(!CB.length)return H.sheer(0.5)+B*0.16-SEAT;
if(x<=CB[0].x)return CB[0].yTop-SEAT;
if(x>=CB[CB.length-1].x)return CB[CB.length-1].yTop-SEAT;
for(let k=0;k+1<CB.length;k++)
if(x>=CB[k].x&&x<=CB[k+1].x){
const t=(x-CB[k].x) / (CB[k+1].x-CB[k].x);
return CB[k].yTop+(CB[k+1].yTop-CB[k].yTop)*t-SEAT;
}
return CB[0].yTop-SEAT;
};
const topAt=x=>botAt(x)+h;
const xs=[x0, ...CB.map(b=>b.x).filter(x=>x>x0+0.01&&x<x1-0.01),x1];
const profile=xs.map(x=>({x,yBot:botAt(x),yTop:topAt(x)}));
const yTop=Math.max(...profile.map(p=>p.yTop)),yBot=Math.min(...profile.map(p=>p.yBot));
return{x0,x1,lenX:x1-x0,h,rec:REC,profile,topAt,botAt,yTop,yBot,yc:(yTop+yBot) / 2,
span:sep*0.86,halfZ:sep*0.43};
}
function buildTieredCastles(S,group,mats,hullMat){
const C=S.castles;if(!C||!(C.fore||C.aft))return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const dh=C.deckHM||B*0.16;
const rH=C.railHM||0.9;
const cl=u=>Math.max(0.001,Math.min(0.999,u));
const TIERS=castleTiers(S,H);
const xAt=u=>(u-0.5)*L+H.rake(cl(u));
const vOf=(u,y)=>0.62+0.38*(y / Math.max(0.5,H.sheer(cl(u))));
const cover=deckCovering(S);
const deckM=new ShipMaterial({
vertexShader:SHADERS['DECK_VERT.vert'],fragmentShader:SHADERS['DECK_FRAG.frag'],
side:THREE.DoubleSide,
uniforms:{ ...SHIP_LIGHT,
uCol:{value:new THREE.Color(cover.col)},uMode:{value:cover.mode},
uPlankW:{value:cover.plankW||1},uButtL:{value:cover.buttL||1},
uPlankRun:{value:cover.run||0}}});
const railM=mats.woodDark;
const openW=new Set((C.openToWaist||[]).filter(e=>e==='fore'||e==='aft'));
const up=new THREE.Vector3(0,1,0);
const one=(label,spec,aft,what)=>{
const g=new THREE.Group();
for(const T of TIERS.filter(T=>T.end===(aft?'aft':'fore'))){
const{t,u0:a,u1:b,half,yB,yT}=T;
const N=Math.max(6,Math.round((b-a)*L / 0.9));
const path=[];
for(let k=0;k<=N;k++){const u=a+(b-a)*k / N;path.push({u,x:xAt(u),z:half(u)});}
for(let k=N;k>=0;k--){const u=a+(b-a)*k / N;path.push({u,x:xAt(u),z:-half(u)});}
path.push(path[0]);
const tp=[],tuv=[],ti=[];
let run=0;
for(let k=0;k<path.length;k++){
const p=path[k];
if(k)run+=Math.hypot(p.x-path[k-1].x,p.z-path[k-1].z);
const y0=yB(p.u)-dh*0.10,y1=yT(p.u);
const uu=0.5+(p.x / L);
tp.push(p.x,y0,p.z,p.x,y1,p.z);
tuv.push(uu,vOf(p.u,y0),uu,vOf(p.u,y1));
}
const endName=aft?'aft':'fore',open=t===0&&openW.has(endName);
const skipK=open?(aft?path.length-2:N):-1;
for(let k=0;k+1<path.length;k++){if(k===skipK)continue;const q=k*2,r=q+2;ti.push(q,r,q+1,q+1,r,r+1);}
const wg=new THREE.BufferGeometry();
wg.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));
wg.setAttribute('uv',new THREE.Float32BufferAttribute(tuv,2));
wg.setIndex(ti);wg.computeVertexNormals();
const wall=new THREE.Mesh(wg,hullMat);
wall.userData.castle={kind:'wall',end:aft?'aft':'fore',tier:t,u0:a,u1:b,dh,railH:rH,
openEnd:open?(aft?'forward':'after'):null};
g.add(wall);
if(open){
const ue=aft?a:b,bw=B*0.024,bh=B*0.026,hh=half(ue)-0.01,top=yT(ue)+0.01;
const beam=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,2*hh),railM);
beam.position.set(xAt(ue)+(aft?bw / 2:-bw / 2),top-bh / 2,0);
beam.userData.breastBeam={end:endName,u:ue,deckY:yT(ue),top,half:hh,x0:xAt(ue)};
g.add(beam);
}
const dp=[],di=[];
for(let k=0;k<=N;k++){
const u=a+(b-a)*k / N,y=yT(u),h=half(u);
dp.push(xAt(u),y,-h,xAt(u),y,h);
}
for(let k=0;k<N;k++){const q=k*2,r=q+2;di.push(q,q+1,r,q+1,r+1,r);}
const dg=new THREE.BufferGeometry();
dg.setAttribute('position',new THREE.Float32BufferAttribute(dp,3));
dg.setIndex(di);dg.computeVertexNormals();
const deck=new THREE.Mesh(dg,deckM);
deck.userData.castle={kind:'deck',end:aft?'aft':'fore',tier:t,u0:a,u1:b,dh};
g.add(deck);
const step=B*0.20,Q=[];
let acc=0;Q.push(path[0]);
for(let k=1;k<path.length;k++){
acc+=Math.hypot(path[k].x-path[k-1].x,path[k].z-path[k-1].z);
const sz=q=>Math.sign(q.z),corner=sz(path[k])!==sz(path[k-1])
||(k+1<path.length&&sz(path[k])!==sz(path[k+1]));
if(acc>=step||corner||k===path.length-1){Q.push(path[k]);acc=0;}
}
for(const q of Q){
const st=new THREE.Mesh(new THREE.CylinderGeometry(B*0.005,B*0.005,rH,5),railM);
st.position.set(q.x,yT(q.u)+rH / 2,q.z);
g.add(st);
}
for(let k=0;k+1<Q.length;k++){
const p=Q[k],q=Q[k+1];
const len=Math.hypot(q.x-p.x,q.z-p.z);
if(len<0.01)continue;
const dir=new THREE.Vector3(q.x-p.x,0,q.z-p.z).normalize();
const bar=new THREE.Mesh(new THREE.CylinderGeometry(B*0.006,B*0.006,len,5),railM);
bar.position.set((p.x+q.x) / 2,(yT(p.u)+yT(q.u)) / 2+rH,(p.z+q.z) / 2);
bar.quaternion.setFromUnitVectors(up,dir);
g.add(bar);
}
}
group.add(tag(g,'castles',label,what));
};
if(C.fore)one('Forecastle',C.fore,false,
'The walled deck over the bow, one deck high, the hull\'s own side carried up: the fighting platform of the age before broadside guns, and why a nau\'s bow stood so tall. The foremast passes through it and the bowsprit runs out over its rail.');
if(C.aft)one('Aftcastle',C.aft,true,
'The high stern that names the type: the quarterdeck from abaft the mainmast to the stern, and the poop stepped up again over its after half, each walled and railed. '+(C.openToWaist&&C.openToWaist.includes('aft')?'The space under the quarterdeck stands open on the waist, its forward edge carried on a breast beam, as on the Mataró model of about 1450. ':'')+'On the India naus the stern rose three and four decks over the waist; here two, a class default.');
}
function anchorFormOf(S){
const L=S.lwl;
const ironStock=!!S.iron;
const s=Math.min(L,48)*0.115+Math.max(0,L-48)*0.004;
const f={s,a:s / 3,armDeg:60,rCrown:s*0.021,rEye:s*0.014,rBill:s*0.010,
palmB:s*0.13,palmT:s*0.009,stockL:s,stockMid:s / 12,stockEnd:s / 24,
hoopAt:[0.26,0.55,0.84],hoopT:s*0.004,hoopW:s*0.012,
ringR:s*0.075,ringT:s*0.011};
f.ironStock=ironStock;
if(ironStock){
f.stockMid=s / 24;
f.stockEndD=f.stockMid*2 / 3;
f.ballR=f.stockEndD*0.8;
f.legL=s*0.09;
f.stockEnd=f.ballR;
}
const k=f.armDeg*Math.PI / 180;
f.sin=Math.sin(k);f.cos=Math.cos(k);
f.ringY=s+f.ringR;
f.rBillDist=Math.hypot(f.a*f.sin,f.ringY-f.a*f.cos);
f.phi=Math.atan2(f.a*f.sin,f.ringY-f.a*f.cos);
return f;
}
function anchorMeshOf(f,iron,oak){
const A=new THREE.Group();
const put=(m,ap)=>{m.userData.ap=ap;A.add(m);return m;};
const sh=put(new THREE.Mesh(new THREE.CylinderGeometry(f.rEye,f.rCrown,f.s,12),iron),'shank');
sh.position.y=f.s / 2;
put(new THREE.Mesh(new THREE.SphereGeometry(f.rCrown*1.15,12,8),iron),'crown');
for(const k of[1,-1]){
const dx=k*f.sin,dy=f.cos;
const arm=put(new THREE.Mesh(new THREE.CylinderGeometry(f.rBill,f.rCrown,f.a,12),iron),'arm');
arm.rotation.z=-k*f.armDeg*Math.PI / 180;
arm.position.set(dx*f.a / 2,dy*f.a / 2,0);
const nx=-k*f.cos,ny=f.sin;
const off=f.rCrown*0.75;
const P=(t,n,z)=>[dx*t+nx*n,dy*t+ny*n,z];
const tri=[P(f.a,off*0.6,0),P(f.a*0.5,off,f.palmB / 2),P(f.a*0.5,off,-f.palmB / 2)];
const top=tri.map(p=>[p[0]+nx*f.palmT,p[1]+ny*f.palmT,p[2]]);
const pos=[];
const face=(a,b,c)=>pos.push(...a, ...b, ...c, ...a, ...c, ...b);
face(tri[0],tri[2],tri[1]);face(top[0],top[1],top[2]);
for(let i=0;i<3;i++){const j=(i+1)%3;face(tri[i],tri[j],top[j]);face(tri[i],top[j],top[i]);}
const pg=new THREE.BufferGeometry();
pg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
pg.computeVertexNormals();
put(new THREE.Mesh(pg,iron),'palm');
}
const ys=f.s-f.stockMid*0.9;
if(f.ironStock){
const rM=f.stockMid / 2,rE=f.stockEndD / 2;
for(const k of[1,-1]){
const half=put(new THREE.Mesh(new THREE.CylinderGeometry(rE,rM,f.stockL / 2,12),iron),'stock');
half.rotation.x=k*Math.PI / 2;
half.position.set(0,ys,k*f.stockL / 4);
}
const b1=put(new THREE.Mesh(new THREE.SphereGeometry(f.ballR,12,8),iron),'stock-ball');
b1.position.set(0,ys,-f.stockL / 2);
const elbow=put(new THREE.Mesh(new THREE.SphereGeometry(rE,10,6),iron),'stock-leg');
elbow.position.set(0,ys,f.stockL / 2);
const leg=put(new THREE.Mesh(new THREE.CylinderGeometry(rE,rE,f.legL,10),iron),'stock-leg');
leg.position.set(0,ys+f.legL / 2,f.stockL / 2);
const b2=put(new THREE.Mesh(new THREE.SphereGeometry(f.ballR,12,8),iron),'stock-ball');
b2.position.set(0,ys+f.legL,f.stockL / 2);
const collar=put(new THREE.Mesh(new THREE.CylinderGeometry(rM*1.05,rM*1.9,f.s*0.03,12),iron),'stock-collar');
collar.rotation.x=Math.PI / 2;
collar.position.set(0,ys,f.rEye+f.s*0.015);
const key=put(new THREE.Mesh(new THREE.BoxGeometry(rM*0.6,f.stockMid*2.4,f.s*0.012),iron),'stock-forelock');
key.position.set(0,ys-f.stockMid*0.5,-(f.rEye+f.s*0.012));
}
else for(const k of[1,-1]){
const half=put(new THREE.Mesh(new THREE.CylinderGeometry(f.stockEnd*Math.SQRT1_2,f.stockMid*Math.SQRT1_2,f.stockL / 2,4),oak),'stock');
half.rotation.x=k*Math.PI / 2;
half.rotation.y=Math.PI / 4;
half.position.set(0,ys,k*f.stockL / 4);
for(const h of f.hoopAt){
const side=f.stockMid+(f.stockEnd-f.stockMid)*h+2*f.hoopT;
const hoop=put(new THREE.Mesh(new THREE.BoxGeometry(side,side,f.hoopW),iron),'hoop');
hoop.position.set(0,ys,k*f.stockL / 2*h);
}
}
const ring=put(new THREE.Mesh(new THREE.TorusGeometry(f.ringR,f.ringT,6,16),iron),'ring');
ring.position.y=f.ringY;
return A;
}
function anchorStowOf(S,H,f,cat){
const L=S.lwl,B=S.beam;
const ropeR=0.018+B*0.0006;
const ring=new THREE.Vector3(cat.x,cat.y-(cat.sq?cat.sq*0.6+4*ropeR+f.ringR*(1+(cat.stiveTan!=null?cat.stiveTan:0.06)):B*0.035),cat.z);
const fm=(S.masts||[]).filter(m=>m.shrouds).sort((p,q)=>p.at-q.at)[0];
let FC=null;try{const F=fm?shroudFeet(S,H,fm,true):null;FC=F&&F.chan?F.chan:null;}catch(e){FC=null;}
const gap=f.rBill+0.04;
const sgn=Math.sign(cat.z||1);
const BB_T=0.064;
const sideZ=x=>{const u=uAtXV(S,H,x,1,Math.max(0.01,Math.min(0.99,x / L+0.5)));return u===null?null:Math.abs(surfacePoint(S,H,u,1)[2]);};
const topOf=u=>{const t=H.islandTop(u),sh=surfacePoint(S,H,u,1)[1];return t!==null&&t>sh?t:sh;};
const billAt=(x,lift)=>{
const u=uAtXV(S,H,x,1,Math.max(0.01,Math.min(0.99,x / L+0.5)));
if(u===null)return null;
const p=surfacePoint(S,H,u,1),q=surfacePoint(S,H,u,0.9);
const top=topOf(u);
if(top<cat.y)
return{u,v:new THREE.Vector3(x,top+f.rBill+0.02,sgn*(sideOver(S,H,u,top)-f.rBill-0.04)),under:'gunwale',board:false,gunwale:true,sheer:p[1],top};
let y=p[1]-gap;
let under='sheer',board=false;
if(FC&&FC.rec&&x>=FC.x0&&x<=FC.x1){y=p[1]+FC.tIn+gap+lift;under='bill-board';board=true;}
if(FC&&!FC.rec&&x>=FC.x-FC.len / 2&&x<=FC.x+FC.len / 2&&FC.y-FC.d / 2<p[1]){y=FC.y-FC.d / 2-gap;under='class channel';}
const z=Math.max(Math.abs(p[2]),Math.abs(q[2]))+f.palmB / 2+0.03+(board?BB_T:0);
return{u,v:new THREE.Vector3(x,y,z*sgn),under,board,sheer:p[1]};
};
const chanGap=q=>{
if(!FC||!FC.rec||q.x<FC.x0-0.05||q.x>FC.x1+0.05)return 9;
let r=FC.rows[0];for(const R of FC.rows)if(Math.abs(R.x-q.x)<Math.abs(r.x-q.x))r=R;
if(q.y>r.y+0.03||q.y<r.y-FC.tIn-0.03)return 9;
return Math.abs(q.z)-(r.zTop+FC.w+0.03);
};
const samples=[];
for(let i=0;i<=10;i++)samples.push([0,f.s*i / 10,0]);
for(const k of[1,-1]){
const dx=k*f.sin,dy=f.cos,nx=-k*f.cos,ny=f.sin,off=f.rCrown*0.75;
for(let i=1;i<=10;i++)samples.push([dx*f.a*i / 10,dy*f.a*i / 10,0]);
for(const z of[1,-1])samples.push([dx*f.a*0.5+nx*off,dy*f.a*0.5+ny*off,z*f.palmB / 2]);
}
const gsamples=[];
for(let i=1;i<=10;i++)gsamples.push([0,f.s*i / 10,0,f.rCrown*0.9]);
for(const k of[1,-1]){
const dx=k*f.sin,dy=f.cos,nx=-k*f.cos,ny=f.sin,off=f.rCrown*0.75;
for(let i=1;i<=(k>0?8:10);i++)gsamples.push([dx*f.a*i / 10,dy*f.a*i / 10,0,f.rCrown+(f.rBill-f.rCrown)*i / 10]);
for(const[at,wf]of[[0.5,1],[0.5,0],[0.65,0.7],[0.8,0.4]])for(const z of[1,-1])gsamples.push([dx*f.a*at+nx*off,dy*f.a*at+ny*off,z*wf*f.palmB / 2,0.03]);
}
const solveAt=lift=>{
const fx=x=>{const b=billAt(x,lift);return b?b.v.distanceTo(ring)-f.rBillDist:NaN;};
let lo=ring.x,hi=ring.x+f.rBillDist+1;
if(!(fx(lo)<0)||!(fx(hi)>0))return null;
for(let i=0;i<40;i++){const m=(lo+hi) / 2;if(fx(m)<0)lo=m;else hi=m;}
const b=billAt((lo+hi) / 2,lift);
const bill=b.v,e1=bill.clone().sub(ring).normalize();
const sp=(u,v)=>{const p=surfacePoint(S,H,u,v);return new THREE.Vector3(p[0],p[1],sgn*Math.abs(p[2]));};
const p0=sp(b.u,0.95),tU=sp(Math.min(1,b.u+0.01),0.95).sub(p0),tV=sp(b.u,0.99).sub(p0);
const nrm=tU.cross(tV).normalize();
if(nrm.z*sgn<0)nrm.negate();
const out=nrm.clone().addScaledVector(e1,-nrm.dot(e1)).normalize();
const down=new THREE.Vector3().crossVectors(out,e1).normalize();
if(down.y>0)down.negate();
const half=(x,y)=>{
const u=uAtXV(S,H,x,0.9,Math.max(0.01,Math.min(0.99,x / L+0.5)));
if(u===null)return 0;
const u1=uAtXV(S,H,x,1,u)??u;
if(surfacePoint(S,H,u1,1)[1]<y){const t=H.islandTop(u1);return t!==null&&y<=t?sideOver(S,H,u1,y):0;}
let a=0,c=1;for(let i=0;i<24;i++){const m=(a+c) / 2;if(surfacePoint(S,H,u,m)[1]<y)a=m;else c=m;}
return Math.abs(surfacePoint(S,H,u,(a+c) / 2)[2]);
};
const clear=q=>Math.abs(q.z)-half(q.x,q.y);
let pick=null;
if(b.gunwale){
for(let deg=-180;deg<180;deg+=2.5){
const t=deg*Math.PI / 180;
const w=out.clone().multiplyScalar(Math.cos(t)).addScaledVector(down,Math.sin(t)).normalize();
const sd=e1.clone().multiplyScalar(Math.cos(f.phi)).addScaledVector(w,Math.sin(f.phi)).normalize();
const crown=ring.clone().addScaledVector(sd,f.ringY);
if(crown.y>bill.y-f.rCrown)continue;
const yA=sd.clone().negate();
let zA=new THREE.Vector3().crossVectors(e1,w).normalize();
zA.addScaledVector(yA,-zA.dot(yA)).normalize();
let xA=new THREE.Vector3().crossVectors(yA,zA).normalize();
if(bill.clone().sub(crown).dot(xA)<0){xA.negate();zA.negate();}
const sc=crown.clone().addScaledVector(yA,f.s-f.stockMid*0.9);
const ends=[sc.clone().addScaledVector(zA,f.stockL / 2),sc.clone().addScaledVector(zA,-f.stockL / 2)];
if(f.ironStock)ends.push(sc.clone().addScaledVector(zA,f.stockL / 2).addScaledVector(yA,f.legL));
let worst=Math.min(...ends.map(clear))-f.stockEnd-0.03;
for(const[px,py,pz,r]of gsamples)worst=Math.min(worst,clear(crown.clone().addScaledVector(xA,px).addScaledVector(yA,py).addScaledVector(zA,pz))-r);
let cg=9;
if(FC&&FC.rec)for(const[px,py,pz]of samples)cg=Math.min(cg,chanGap(crown.clone().addScaledVector(xA,px).addScaledVector(yA,py).addScaledVector(zA,pz)));
worst=Math.min(worst,cg);
const off=clear(crown)-f.rCrown;
const cand={t:deg,crown,xA,yA,zA,worst:worst+f.stockEnd+0.03,cg,off,score:worst,ok:worst>=0};
if(cand.ok&&(!pick||!pick.ok||off<pick.off))pick=cand;
else if(!cand.ok&&(!pick||(!pick.ok&&cand.score>pick.score)))pick=cand;
}
return{b,bill,pick};
}
for(let deg=90;deg>=0;deg-=5){
const t=deg*Math.PI / 180;
const w=out.clone().multiplyScalar(Math.cos(t)).addScaledVector(down,Math.sin(t)).normalize();
const sd=e1.clone().multiplyScalar(Math.cos(f.phi)).addScaledVector(w,Math.sin(f.phi)).normalize();
const crown=ring.clone().addScaledVector(sd,f.ringY);
const yA=sd.clone().negate();
let zA=new THREE.Vector3().crossVectors(e1,w).normalize();
zA.addScaledVector(yA,-zA.dot(yA)).normalize();
let xA=new THREE.Vector3().crossVectors(yA,zA).normalize();
if(bill.clone().sub(crown).dot(xA)<0){xA.negate();zA.negate();}
const sc=crown.clone().addScaledVector(yA,f.s-f.stockMid*0.9);
const ends=[sc.clone().addScaledVector(zA,f.stockL / 2),sc.clone().addScaledVector(zA,-f.stockL / 2)];
if(f.ironStock)ends.push(sc.clone().addScaledVector(zA,f.stockL / 2).addScaledVector(yA,f.legL));
const worst=Math.min(...ends.map(clear),clear(crown)-f.rCrown,clear(crown.clone().addScaledVector(xA,-f.a*f.sin).addScaledVector(yA,f.a*f.cos)));
let cg=9;
if(b.board)for(const[px,py,pz]of samples)cg=Math.min(cg,chanGap(crown.clone().addScaledVector(xA,px).addScaledVector(yA,py).addScaledVector(zA,pz)));
const ok=worst>f.stockEnd+0.03&&cg>=0;
const cand={t:deg,crown,xA,yA,zA,worst,cg,score:Math.min(worst-f.stockEnd-0.03,cg),ok};
if(!pick||cand.score>pick.score)pick=cand;
if(ok){pick=cand;break;}
}
return{b,bill,pick};
};
let R=solveAt(0);
if(!R)return null;
let lift=0;
if(R.b.board&&!R.pick.ok){
const top=(H.islandTop(R.b.u)!==null?H.islandTop(R.b.u):R.b.sheer+1.0)-gap;
for(let l=0.1;R.b.sheer+FC.tIn+gap+l<=top;l+=0.1){
const T=solveAt(l);if(!T||!T.b.board)break;
if(T.pick.ok){R=T;lift=l;break;}
if(T.pick.score>R.pick.score){R=T;lift=l;}
}
}
const{b,bill,pick}=R;
const{crown,xA,yA,zA}=pick;
const inRun=FC?(FC.rec?bill.x>=FC.x0&&bill.x<=FC.x1:Math.abs(bill.x-FC.x)<=FC.len / 2):false;
const res={ring,crown,bill,xA,yA,zA,under:b.under,underChannel:inRun,tiltDeg:pick.t,stockClear:+pick.worst.toFixed(3),
gunwale:b.gunwale?{top:+b.top.toFixed(3),crownOff:+pick.off.toFixed(3),ok:pick.ok}:null,
channel:FC?(FC.rec?[FC.x0,FC.x1]:[FC.x-FC.len / 2,FC.x+FC.len / 2]):null};
if(b.board){
const top=H.islandTop(b.u)!==null?H.islandTop(b.u):b.sheer+1.0;
res.board={x:bill.x,u:b.u,yLo:b.sheer+FC.tIn,yHi:top,t:BB_T,lift:+lift.toFixed(2),chanGap:+pick.cg.toFixed(3),sheer:b.sheer};
}
if(b.gunwale&&FC&&FC.rec&&bill.x>=FC.x0&&bill.x<=FC.x1)
res.board={x:bill.x,u:b.u,yLo:b.sheer+FC.tIn,yHi:b.top,t:BB_T,lift:0,chanGap:+pick.cg.toFixed(3),sheer:b.sheer,head:true};
return res;
}
function anchorLiningOf(S,H,f,st){
if(!st||!st.board)return null;
const L=S.lwl,sgn=Math.sign(st.bill.z)||1;
const rows=tierPortRows(S),top=rows[rows.length-1];
const wale=sideBands(S).wales.filter(w=>w.v0+w.thick<=top.lo+1e-6).sort((a,b)=>b.v0-a.v0)[0];
if(!wale)return null;
const u0=st.board.u;
const yBot=surfacePoint(S,H,u0,wale.v0+wale.thick)[1],yTop=st.board.sheer;
const R=st.ring.distanceTo(st.bill);
const xm=y=>st.ring.x+Math.sqrt(Math.max(0,R*R-(y-st.ring.y)**2));
const W=f.palmB*1.25;
let xAft=xm(yTop)+W / 2,xForeMin=-1e9;
const ST=tierPortStations(S)[rows.length-1];
const portX=[];
if(ST)for(const p of ST.ports){
const x0=surfacePoint(S,H,p.uLo,p.v)[0],x1=surfacePoint(S,H,p.uHi,p.v)[0];
portX.push([Math.min(x0,x1),Math.max(x0,x1)]);
}
const mid=xm((yBot+yTop) / 2);
let straddle=null;
for(const[a,c]of portX)if(a<mid&&c>mid){straddle=[a,c];xAft=Math.min(xAft,a-0.05);}
for(const[a,c]of portX){
if(straddle&&a===straddle[0])continue;
if(a>=mid&&a-0.05<xAft)xAft=a-0.05;
if(c<=mid&&c+0.05>xForeMin)xForeMin=c+0.05;
}
const skinAt=(x,y)=>{
let u=uAtXV(S,H,x,0.95,Math.max(0.01,Math.min(0.99,x / L+0.5)));
if(u===null)return null;
const sh=surfacePoint(S,H,u,1);
if(y>=sh[1])return[x,y,Math.abs(sh[2])];
const v=vAtY(S,H,u,y);
u=uAtXV(S,H,x,v,u)??u;
const p=surfacePoint(S,H,u,vAtY(S,H,u,y));
return[x,y,Math.abs(p[2])];
};
const grid=(yA,yB,foreOf,aftOf,nj,ni)=>{
const G=[];
for(let j=0;j<=nj;j++){const y=yA+(yB-yA)*j / nj,x0=foreOf(y),x1=aftOf(y),row=[];
for(let i=0;i<=ni;i++){const p=skinAt(x0+(x1-x0)*i / ni,y);if(!p)return null;row.push(p);}
G.push(row);}
return G;
};
const foreOf=y=>straddle?Math.max(xForeMin,xAft-W):Math.max(xForeMin,Math.min(xAft-0.2,xm(y)-W / 2));
const lining=grid(yBot,yTop,foreOf,()=>xAft,8,4);
const BOL=0.2286;
const bolster=grid(yBot-BOL,yBot,()=>foreOf(yBot)-0.61,()=>xAft,1,6);
const board=grid(st.board.yLo,st.board.yHi,()=>st.bill.x-W / 2,()=>st.bill.x+W / 2,4,3);
if(!lining||!bolster||!board)return null;
return{sgn,lining,liningT:0.0508,bolster,bolsterT:BOL,board,boardT:st.board.t,
yBot:+yBot.toFixed(3),yTop:+yTop.toFixed(3),xAft:+xAft.toFixed(3),mid:+mid.toFixed(3),W:+W.toFixed(3),R:+R.toFixed(3),
ports:portX.map(p=>p.map(q=>+q.toFixed(3))),straddle:straddle&&straddle.map(q=>+q.toFixed(3))};
}
function sideSlabGeometry(G,T,sgn){
const pos=[];
const P=(p,o)=>[p[0],p[1],sgn*(p[2]+o)];
const quad=(a,b,c,d)=>{for(const t of[[a,b,c],[a,c,d],[a,c,b],[a,d,c]])for(const p of t)pos.push(...p);};
const nj=G.length-1,ni=G[0].length-1;
for(let j=0;j<nj;j++)for(let i=0;i<ni;i++)
quad(P(G[j][i],T),P(G[j][i+1],T),P(G[j+1][i+1],T),P(G[j+1][i],T));
const rim=[];
for(let i=0;i<=ni;i++)rim.push(G[0][i]);
for(let j=1;j<=nj;j++)rim.push(G[j][ni]);
for(let i=ni-1;i>=0;i--)rim.push(G[nj][i]);
for(let j=nj-1;j>=0;j--)rim.push(G[j][0]);
for(let k=0;k+1<rim.length;k++)quad(P(rim[k],0.004),P(rim[k+1],0.004),P(rim[k+1],T),P(rim[k],T));
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
g.computeVertexNormals();
return g;
}
function buildAnchor(S,group,mats){
if(!S.bowsprit)return;
const iron=mats.iron||mats.woodDark,oak=mats.woodDark||iron;
const H=hullSurface(S);
const B=S.beam;
const f=anchorFormOf(S);
for(const sgn of[-1,1]){
const A=anchorMeshOf(f,iron,oak);
const cat=S.__catheads&&S.__catheads[sgn>0?1:0];
const st=cat?anchorStowOf(S,H,f,cat):null;
if(st){
A.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(st.xA,st.yA,st.zA));
A.position.copy(st.crown);
A.userData.anchorStow={ring:st.ring.toArray().map(q=>+q.toFixed(3)),crown:st.crown.toArray().map(q=>+q.toFixed(3)),
bill:st.bill.toArray().map(q=>+q.toFixed(3)),tiltDeg:st.tiltDeg,stockClear:st.stockClear,under:st.under,underChannel:st.underChannel,channel:st.channel,
stock:f.ironStock?'iron: Cotsell 1856, pl. 31 fig. 3, the Admiralty iron stock':'oak: Falconer 1769, in two halves; Cotsell 1856 p. 114 and pl. 31 fig. 1, 1/12 of its length square in the middle, 1/24 at the ends, six hoops',
board:st.board||null,gunwale:st.gunwale||null,
rule:st.gunwale?'Steel 1794 and Lever 1808: the inner arm rests on the gunwale, the ring at the cathead; the crown turned as near the side as the stock and arms clear'
:st.board?'Steel: the bill swept from the cathead at the anchor\'s length to the bill, onto the bill-board over the fore channel; the crown against the lining under it'
:'Steel: the bill swept from the cathead at the anchor\'s length to the bill, onto the side under the fore channel'};
const ropeR=0.018+B*0.0006,M=new THREE.Matrix4().fromArray(cat.m);
const Lc=(x,y,z)=>new THREE.Vector3(x,y,z).applyMatrix4(M);
const sq=cat.sq,bl=cat.blen,fw=cat.fwd,h=sq / 2+ropeR;
const up=st.xA.clone().multiplyScalar(st.xA.y).addScaledVector(st.yA,st.yA.y);
if(up.lengthSq()<1e-6)up.copy(st.yA);up.normalize();
const bear=st.ring.clone().addScaledVector(up,f.ringR-f.ringT-ropeR);
const along=Lc(0,0,1).sub(Lc(0,0,0)).normalize();
const zc=bl-sq*1.25,zq=bl-sq*0.55;
const clinch=[];
for(const[a,c]of[[1,1],[1,-1],[-1,-1],[-1,1],[1,1]])clinch.push(Lc(a*h,c*h,zc));
const segs=[];
for(let i=0;i+1<clinch.length;i++)segs.push([clinch[i],clinch[i+1]]);
const b0=bear.clone().addScaledVector(along,-ropeR*1.5),b1=bear.clone().addScaledVector(along,ropeR*1.5);
segs.push([Lc(0,-h,zc),b0],[b0,b1]);
const cleatOut=sq*0.5+sq*0.32;
const q0=Lc(fw*(cleatOut+ropeR),-sq*0.12,zq),q1=Lc(fw*(cleatOut+ropeR),sq*0.12,zq);
const zs=cat.zSide;
const q2=Lc(fw*h,sq*0.2,zq-sq*0.4),q3=Lc(fw*h,sq*0.2,Math.max(0,zs));
segs.push([b1,q0],[q0,q1],[q1,q2],[q2,q3]);
const stp=ropeMesh(segs,ropeR,mats.ropeSolid||iron);
if(stp){
stp.userData.catStopper={ring:st.ring.toArray().map(q=>+q.toFixed(3)),bear:bear.toArray().map(q=>+q.toFixed(3)),
tip:[cat.x,cat.y,cat.z].map(q=>+q.toFixed(3)),clinchZ:+zc.toFixed(3),cleatZ:+zq.toFixed(3),sq:+sq.toFixed(3),r:+ropeR.toFixed(3),
rule:'Steel 1794 vol. 2: one end clinched round the cathead, through the ring, up over a thumb cleat bolted to the cathead, made fast, the end to the timber-head on the cathead\'s fore side'};
group.add(tag(stp,'catStopper'));
}
{
const tOut=Lc(0,0,bl);
const armDir=k=>st.xA.clone().multiplyScalar(k*f.sin).addScaledVector(st.yA,f.cos);
const bills=[1,-1].map(k=>({k,p:st.crown.clone().addScaledVector(armDir(k),f.a)}));
const inner=bills.sort((p,q)=>Math.abs(p.p.z)-Math.abs(q.p.z))[0];
const shankPt=st.crown.clone().addScaledVector(st.yA,f.a*0.15);
const armPt=st.crown.clone().addScaledVector(armDir(inner.k),f.a*0.25);
const xb=Math.max(shankPt.x,cat.xSide+sq*1.2);
const ub=uAtXV(S,H,xb,1,Math.max(0.01,Math.min(0.99,xb / S.lwl+0.5)));
if(ub!==null){
const shr=surfacePoint(S,H,ub,1),yb=shr[1]-0.25;
const vb=vAtY(S,H,ub,yb),ub2=uAtXV(S,H,xb,vb,ub)??ub;
const pb=surfacePoint(S,H,ub2,vAtY(S,H,ub2,yb));
const zb=Math.abs(pb[2])+0.03;
const sg=Math.sign(st.ring.z)||1;
const bolt0=new THREE.Vector3(xb,yb,sg*zb),bolt1=new THREE.Vector3(xb+0.3,yb,sg*zb);
const cr=f.rCrown+0.025,ar=f.rCrown*0.8+0.025;
const under=(ax,pt,r)=>{const d=new THREE.Vector3(0,-1,0);d.addScaledVector(ax,-d.dot(ax));if(d.lengthSq()<1e-6)d.set(0,-1,0);return pt.clone().addScaledVector(d.normalize(),r);};
const sU=under(st.yA,shankPt,cr),aU=under(armDir(inner.k).normalize(),armPt,ar);
const chainR=Math.max(0.012,B*0.0012);
const ch=ropeMesh([[bolt0,aU],[aU,sU],[sU,bolt1]],chainR,iron);
if(ch){
ch.userData.shankPainter={bolt:[bolt0,bolt1].map(p=>p.toArray().map(q=>+q.toFixed(3))),shank:shankPt.toArray().map(q=>+q.toFixed(3)),
arm:armPt.toArray().map(q=>+q.toFixed(3)),topY:+shr[1].toFixed(3),cathead:+cat.xSide.toFixed(3),r:+chainR.toFixed(3),
offSide:+(Math.abs(shankPt.z)-zb).toFixed(3),
rule:'Steel 1822 glossary: a chain bolted through the topside abaft the cathead; Steel 1794 and Lever: passed under the inner arm and round the shank'};
group.add(tag(ch,'shankPainter'));
for(const p of[bolt0,bolt1]){const e=new THREE.Mesh(new THREE.SphereGeometry(chainR*2.2,8,6),iron);e.position.copy(p);group.add(tag(e,'shankPainter','Shank-painter bolt'));}
}
}
}
group.add(tag(A,'anchor'));
const LN=anchorLiningOf(S,H,f,st);
if(LN){
const wood=mats.woodDark||iron;
const lm=new THREE.Mesh(sideSlabGeometry(LN.lining,LN.liningT,LN.sgn),wood);
lm.userData.lining={yBot:LN.yBot,yTop:LN.yTop,xAft:LN.xAft,mid:LN.mid,W:LN.W,R:LN.R,ports:LN.ports,straddle:LN.straddle,
contested:LN.straddle?'the bill\'s curve crosses the port band inside the foremost upper-deck port; the lining is laid on the pier forward of it':null,
ring:st.ring.toArray().map(q=>+q.toFixed(3)),bill:st.bill.toArray().map(q=>+q.toFixed(3)),
rule:'Steel 1822 Book II: the middle on the bill\'s curve from the cathead, the after side square down from the channel, from the bolster (the channel-wale\'s upper side) to the channel; breadth 1.25 palms (CLASS), stopped 5 cm short of a port'};
group.add(tag(lm,'anchorLining'));
group.add(tag(new THREE.Mesh(sideSlabGeometry(LN.bolster,LN.bolsterT,LN.sgn),wood),'anchorLining','Bolster'));
const bb=new THREE.Mesh(sideSlabGeometry(LN.board,LN.boardT,LN.sgn),wood);
bb.userData.billBoard={x:+st.board.x.toFixed(3),yLo:+st.board.yLo.toFixed(3),yHi:+st.board.yHi.toFixed(3),t:st.board.t};
group.add(tag(bb,'anchorLining','Bill-board'));
}
continue;
}
const g=new THREE.Group();
A.position.y=-f.ringY / 2;
g.add(A);
const p=surfacePoint(S,H,0.09,0.94);
g.position.set(p[0],p[1]-f.s*0.12,sgn*(p[2]+B*0.05));
g.rotation.x=sgn*0.30;
g.rotation.z=0.42;
group.add(tag(g,'anchor'));
}
}
function buildOars(S,group,mat){
const n=S.oarBanks||0;
if(!n)return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const g=new THREE.Group();
const perBankArr=S.oarsPerBank;
const perBankOf=b=>Array.isArray(perBankArr)?perBankArr[b]
:(perBankArr||27);
const INTERSCALMIUM=S.interscalmium||0.98;
const oarLen=S.oarLen||4.2;
const AP=S.apostis;
const pdMid=AP&&surfacePoint(S,H,0.5,1.0);
const apZ=AP&&Math.abs(pdMid[2])+AP.out;
const apY=AP&&pdMid[1]+B*0.115;
const RO=S.oarStyle==='ro';
const roInb=oarLen*0.38,roOutb=oarLen*0.62;
const bladeLoft=(prof,runLen)=>{
const bp={pos:[],idx:[]};
const quadB=(a2,b2,c2,d2)=>{const k=bp.pos.length / 3;
bp.pos.push(...a2, ...b2, ...c2, ...d2);
bp.idx.push(k,k+1,k+2,k,k+2,k+3);};
const rings=prof.map(([f,w,d2,y])=>{const z=f*runLen,
xw=w*B,yd=d2*B,yc=y*B;
return[[-xw,yc-yd,z],[xw,yc-yd,z],
[xw,yc+yd,z],[-xw,yc+yd,z]];});
for(let s=0;s<rings.length-1;s++)
for(let e=0;e<4;e++){
const e2=(e+1)%4;
quadB(rings[s][e],rings[s+1][e],rings[s+1][e2],rings[s][e2]);
}
quadB(...rings[0]);
quadB(...[...rings[rings.length-1]].reverse());
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.Float32BufferAttribute(bp.pos,3));
geo.setIndex(bp.idx);geo.computeVertexNormals();
return geo;
};
let bladeRo=null,matRo=null;
if(RO){
matRo=mat.clone();matRo.side=THREE.DoubleSide;
bladeRo=bladeLoft([
[0.00,0.0050,0.0165,0.0000],
[0.20,0.0049,0.0180,-0.0010],
[0.42,0.0046,0.0215,-0.0025],
[0.62,0.0043,0.0250,-0.0038],
[0.82,0.0039,0.0260,-0.0040],
[1.00,0.0033,0.0205,-0.0040]],roOutb);
}
let bladeSw=null,matSw=null,loomSwGeo=null;
const swInb=oarLen*0.26,swOutb=oarLen*0.74;
if(!RO&&n){
matSw=mat.clone();matSw.side=THREE.DoubleSide;
bladeSw=bladeLoft([
[0.70,0.0100,0.0100,0],
[0.78,0.0070,0.0200,0],
[0.86,0.0050,0.0300,0],
[0.93,0.0042,0.0365,0],
[0.97,0.0038,0.0375,0],
[1.00,0.0028,0.0260,0]],swOutb);
loomSwGeo=new THREE.CylinderGeometry(B*0.010,B*0.014,swInb+swOutb*0.72,6);
}
for(let bank=0;bank<n;bank++){
const v=RO?0.96:0.70+bank*0.11;
const out=1.0+bank*0.22;
const perBank=perBankOf(bank);
const spread=0.62+bank*0.05;
for(let i=0;i<perBank;i++){
const span=(perBank-1)*INTERSCALMIUM / L;
const uc=AP?(AP.from+AP.to) / 2:0.5;
const u=uc-span / 2+(i / (perBank-1))*span+bank*0.006;
const p=surfacePoint(S,H,u,Math.min(0.99,v));
for(const sgn of[-1,1]){
const o=new THREE.Group();
if(RO){
const inb=roInb,outb=roOutb;
const DOG=0.35;
o.add(new THREE.Mesh(bladeRo,matRo));
const loom=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.011,B*0.014,inb,6),mat);
loom.rotation.x=Math.PI / 2+DOG;
loom.position.set(0,inb*0.5*Math.sin(DOG),-inb*0.5*Math.cos(DOG));
o.add(loom);
o.position.set(p[0],p[1],sgn*p[2]);
let psi=0.62+0.55*Math.pow(2*Math.abs(u-0.5),2);
const spanIn=inb*Math.cos(DOG),lim=Math.abs(p[2])*0.85;
if(spanIn*Math.cos(psi)>lim)psi=Math.acos(lim / spanIn);
const hyp=Math.hypot(outb,p[1]+0.5),c=outb / hyp;
const dir=new THREE.Vector3(Math.sin(psi)*c,-(p[1]+0.5) / hyp,
sgn*Math.cos(psi)*c);
o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir);
o.userData.oar={sgn,bank,style:'ro',qRest:o.quaternion.clone(),
ph:(i*0.618+(sgn>0?0:0.31))%1,outb};
g.add(o);
continue;
}
const inb=swInb,outb=swOutb;
const shaft=new THREE.Mesh(loomSwGeo,mat);
shaft.rotation.x=Math.PI / 2;
shaft.position.z=(outb*0.72-inb) / 2;
o.add(shaft);
o.add(new THREE.Mesh(bladeSw,matSw));
if(AP)o.position.set(p[0],apY,sgn*apZ);
else o.position.set(p[0],p[1],sgn*p[2]*out);
o.rotation.y=sgn>0?0:Math.PI;
const restX=AP?-Math.atan2(apY+B*0.02,outb)
:-Math.atan2(Math.max(0.15,p[1])+B*0.02,outb);
o.rotation.x=restX;
o.userData.oar={sgn,restY:o.rotation.y,restX,bank};
g.add(o);
}
}
}
group.add(tag(g,'oar'));
}
function buildGalleyWorks(S,group,mats){
const AP=S.apostis;
if(!S.spur&&!AP&&!S.gunDeck&&!S.tower)return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const timber=mats.woodDark,pale=mats.woodPale;
const beamAB=(a,b,w,h,mat)=>{
const d=b.clone().sub(a),len=d.length();
const m=new THREE.Mesh(new THREE.BoxGeometry(w,len,h),mat);
m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
m.position.copy(a).addScaledVector(d,len / 2);
return m;
};
const sparAB=(a,b,rFoot,rTip,mat)=>{
const d=b.clone().sub(a),len=d.length();
const m=new THREE.Mesh(new THREE.CylinderGeometry(rTip,rFoot,len,4,1),mat);
m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
m.rotateY(Math.PI / 4);
m.position.copy(a).addScaledVector(d,len / 2);
return m;
};
const plankGeo=(w,h,len)=>{
const c=Math.min(w,h)*0.28,hw=w / 2,hh=h / 2;
const s=new THREE.Shape();
s.moveTo(-hw+c,-hh);s.lineTo(hw-c,-hh);s.lineTo(hw,-hh+c);
s.lineTo(hw,hh-c);s.lineTo(hw-c,hh);s.lineTo(-hw+c,hh);
s.lineTo(-hw,hh-c);s.lineTo(-hw,-hh+c);s.closePath();
const g=new THREE.ExtrudeGeometry(s,{depth:len,bevelEnabled:false});
g.translate(0,0,-len / 2);
return g;
};
const deckGeo=(width,t,len,pitch)=>{
const hw=width / 2,hh=t / 2,c=t*0.35;
const g=0.007,d=t*0.40;
const s=new THREE.Shape();
s.moveTo(-hw+c,-hh);s.lineTo(hw-c,-hh);s.lineTo(hw,-hh+c);
s.lineTo(hw,hh-c);s.lineTo(hw-c,hh);
const n=Math.max(1,Math.round(width / pitch));
for(let k=n-1;k>=1;k--){
const z=-hw+(k / n)*width;
s.lineTo(z+g,hh);s.lineTo(z,hh-d);s.lineTo(z-g,hh);
}
s.lineTo(-hw+c,hh);s.lineTo(-hw,hh-c);s.lineTo(-hw,-hh+c);
s.closePath();
const geo=new THREE.ExtrudeGeometry(s,{depth:len,bevelEnabled:false});
geo.translate(0,0,-len / 2);
return geo;
};
const pdMid=surfacePoint(S,H,0.5,1.0);
const deckY=pdMid[1];
const apZ=AP?Math.abs(pdMid[2])+AP.out:Math.abs(pdMid[2]);
const apY=deckY+B*0.115;
if(S.spur){
const p0=surfacePoint(S,H,0.002,1.0);
const heel=new THREE.Vector3(p0[0]+B*0.20,p0[1]*0.62,0);
const tip=new THREE.Vector3(p0[0]-S.spur,p0[1]*0.62+S.spur*0.10,0);
const dir=tip.clone().sub(heel).normalize();
const slen=heel.distanceTo(tip);
const sg=new THREE.CylinderGeometry(B*0.020,B*0.042,slen,4,1);
const spar=new THREE.Mesh(sg,timber);
spar.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
spar.rotation.z+=0;spar.rotateY(Math.PI / 4);
spar.position.copy(heel).addScaledVector(dir,slen / 2);
group.add(tag(spar,'spur'));
const shoe=new THREE.Mesh(new THREE.ConeGeometry(B*0.018,B*0.10,4),mats.iron);
shoe.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
shoe.position.copy(tip).addScaledVector(dir,B*0.04);
group.add(tag(shoe,'spur','Spur shoe'));
for(const sgn of[-1,1]){
const pk=surfacePoint(S,H,0.030,0.90);
const a=new THREE.Vector3(pk[0],pk[1],sgn*pk[2]);
const b=heel.clone().addScaledVector(dir,slen*0.30);
group.add(tag(beamAB(a,b,B*0.026,B*0.030,timber),'spur','Cheek knee'));
}
}
if(AP){
const xF=(AP.from-0.5)*L,xT=(AP.to-0.5)*L;
const inter=S.interscalmium||0.98;
const perBank=Array.isArray(S.oarsPerBank)?S.oarsPerBank[0]:(S.oarsPerBank||24);
const railH=B*0.040;
const benchT=B*0.014;
const benchY=deckY+B*0.073;
const bUnder=benchY-benchT / 2;
const footZ0=Math.abs(pdMid[2])-B*0.020;
const headY=apY-B*0.026,headZ=apZ+B*0.020;
const beamHalf=B*0.019;
const bandaD=B*0.016,bandaW=B*0.050;
const tB=(bUnder-bandaD-(deckY+beamHalf)) / (headY-deckY);
const bandaZ=footZ0+Math.max(0.15,Math.min(0.92,tB))*(headZ-footZ0);
const span=(perBank-1)*inter / L;
const uc=(AP.from+AP.to) / 2;
for(const sgn of[-1,1]){
const rail=new THREE.Mesh(
new THREE.BoxGeometry(xT-xF,railH,B*0.034),timber);
rail.position.set((xF+xT) / 2,apY,sgn*apZ);
group.add(tag(rail,'apostis'));
const banda=new THREE.Mesh(
new THREE.BoxGeometry(xT-xF,bandaD,bandaW),timber);
banda.position.set((xF+xT) / 2,bUnder-bandaD / 2,sgn*bandaZ);
group.add(tag(banda,'apostis','Banda',
'The stringer along the beams that the benches’ outboard ends rest on.'));
for(let i=0;i<perBank;i++){
const u=uc-span / 2+(i / (perBank-1))*span;
const pd=surfacePoint(S,H,u,1.0);
const a=new THREE.Vector3(pd[0],pd[1],sgn*(Math.abs(pd[2])-B*0.020));
const b=new THREE.Vector3(pd[0],headY,sgn*headZ);
group.add(tag(sparAB(a,b,B*0.017,B*0.011,timber),'apostis','Baccalaro',
'The cantilever from the gunwale that carries the rowing frame.'));
const pin=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.008,B*0.008,B*0.055,6),timber);
pin.position.set(pd[0]-0.06,apY+railH / 2+B*0.018,sgn*apZ);
group.add(tag(pin,'apostis','Thole'));
const bLen=apZ-B*0.010-B*0.088;
const bench=new THREE.Mesh(plankGeo(B*0.055,benchT,bLen),pale);
bench.position.set(pd[0],benchY,sgn*(B*0.088+bLen / 2));
bench.rotation.y=sgn*0.17;
group.add(tag(bench,'bench'));
const pLen=bLen*0.62;
const ped=new THREE.Mesh(plankGeo(B*0.032,B*0.010,pLen),pale);
ped.position.set(pd[0]+inter*0.5,deckY+B*0.008,
sgn*(B*0.080+pLen / 2));
ped.rotation.set(0,sgn*0.17,0.6);
group.add(tag(ped,'bench','Pedagna',
'The footboard. A scaloccio stroke is climb-and-fall: step up, drop back.'));
}
}
const corsia=new THREE.Mesh(
new THREE.BoxGeometry(xT-xF,B*0.086,B*0.17),timber);
corsia.position.set((xF+xT) / 2,deckY+B*0.043,0);
group.add(tag(corsia,'apostis','Corsia',
'The raised gangway down the centreline, the only way fore and aft on a deck that '
+'is otherwise benches. The boatswain walks it; so does everyone going forward to fight.'));
}
if(S.gunDeck&&!AP){
const GD=S.gunDeck;
const gdY=deckY+GD.height;
const over=GD.over!==undefined?GD.over:B*0.045;
const N=22;
const sx=[],railY=[],halfW=[];
for(let i=0;i<=N;i++){
const u=GD.from+(GD.to-GD.from)*i / N;
const pd=surfacePoint(S,H,u,1.0);
sx.push(pd[0]);railY.push(pd[1]);halfW.push(Math.abs(pd[2])+over);
}
const pos=[],idx=[];
for(let i=0;i<=N;i++){
pos.push(sx[i],gdY,-halfW[i],sx[i],gdY,halfW[i]);
if(i){const a=(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
}
const dg=new THREE.BufferGeometry();
dg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
dg.setIndex(idx);dg.computeVertexNormals();
const paleDS=pale.clone();paleDS.side=THREE.DoubleSide;
group.add(tag(new THREE.Mesh(dg,paleDS),'gundeck',GD.name,GD.what));
const surfY=gdY+B*0.007;
const shH=GD.screenH!==undefined?GD.screenH:B*0.042;
const nSama=Math.max(0,GD.loops|0);
const nG=Math.max(0,GD.gunsPerSide|0);
const timberC=timber.clone();timberC.side=THREE.DoubleSide;
for(const sgn of[-1,1]){
for(let i=0;i<=N;i+=2){
const a=new THREE.Vector3(sx[i],railY[i],sgn*(halfW[i]-over));
const b=new THREE.Vector3(sx[i],gdY,sgn*(halfW[i]-B*0.020));
group.add(tag(beamAB(a,b,B*0.020,B*0.020,timber),'gundeck','Stanchion'));
}
{
const cvh=B*0.015,cah=B*0.014,cyC=gdY-B*0.016;
const zCl=i=>halfW[i]-B*0.014;
const cp={pos:[],idx:[]};
const quadCl=(a2,b2,c2,d2)=>{const k=cp.pos.length / 3;
cp.pos.push(...a2, ...b2, ...c2, ...d2);
cp.idx.push(k,k+1,k+2,k,k+2,k+3);};
for(let i=0;i<N;i++){
const xA=sx[i],xB=sx[i+1],zA=zCl(i),zB=zCl(i+1);
quadCl([xA,cyC+cvh,sgn*(zA-cah)],[xB,cyC+cvh,sgn*(zB-cah)],
[xB,cyC+cvh,sgn*(zB+cah)],[xA,cyC+cvh,sgn*(zA+cah)]);
quadCl([xA,cyC-cvh,sgn*(zA-cah)],[xB,cyC-cvh,sgn*(zB-cah)],
[xB,cyC-cvh,sgn*(zB+cah)],[xA,cyC-cvh,sgn*(zA+cah)]);
quadCl([xA,cyC-cvh,sgn*(zA+cah)],[xB,cyC-cvh,sgn*(zB+cah)],
[xB,cyC+cvh,sgn*(zB+cah)],[xA,cyC+cvh,sgn*(zA+cah)]);
quadCl([xA,cyC-cvh,sgn*(zA-cah)],[xB,cyC-cvh,sgn*(zB-cah)],
[xB,cyC+cvh,sgn*(zB-cah)],[xA,cyC+cvh,sgn*(zA-cah)]);
}
for(const iE of[0,N])
quadCl([sx[iE],cyC-cvh,sgn*(zCl(iE)-cah)],
[sx[iE],cyC-cvh,sgn*(zCl(iE)+cah)],
[sx[iE],cyC+cvh,sgn*(zCl(iE)+cah)],
[sx[iE],cyC+cvh,sgn*(zCl(iE)-cah)]);
const cg2=new THREE.BufferGeometry();
cg2.setAttribute('position',new THREE.Float32BufferAttribute(cp.pos,3));
cg2.setIndex(cp.idx);cg2.computeVertexNormals();
group.add(tag(new THREE.Mesh(cg2,timberC),'gundeck','Deck clamp'));
}
if(!nSama&&!nG)for(let i=0;i<N;i++){
const ba=new THREE.Vector3(sx[i],surfY+shH / 2,sgn*(halfW[i]-B*0.006));
const bb=new THREE.Vector3(sx[i+1],surfY+shH / 2,sgn*(halfW[i+1]-B*0.006));
group.add(tag(beamAB(ba,bb,shH,B*0.012,timber),'gundeck','Bulwark',
'Heavy plank, chest-high, around the whole fighting deck — the rowers below it, '
+'the marines behind it, and the reason boarding a panokseon means climbing.'));
}
}
for(const uE of[GD.from,GD.to]){
const pd=surfacePoint(S,H,uE,1.0);
const hwE=Math.abs(pd[2])+over;
const panel=new THREE.Mesh(
new THREE.BoxGeometry(B*0.012,shH,hwE*2-B*0.012),timber);
panel.position.set(pd[0],surfY+shH / 2,0);
group.add(tag(panel,'gundeck','End bulwark'));
}
const portMat=new THREE.MeshStandardMaterial({color:0x17120c,roughness:0.95});
if(GD.walls){
const wIn=B*0.006;
const headY=gdY-B*0.016;
const timberDS=timber.clone();timberDS.side=THREE.DoubleSide;
const tS=B*0.012;
const nP=Math.max(0,GD.wallPorts|0);
const duP=0.26 / L;
const yPc=headY-0.42,ypS=yPc-0.25,ypH=yPc+0.25;
const portDSS=portMat.clone();portDSS.side=THREE.DoubleSide;
const usS=[],portsS=[];
for(let i=0;i<=N;i++)usS.push(GD.from+(GD.to-GD.from)*i / N);
for(let j=0;j<nP;j++){
const uj=GD.from+(GD.to-GD.from)*(j+0.5) / nP;
portsS.push([uj-duP,uj+duP]);usS.push(uj-duP,uj+duP);
}
usS.sort((a,b)=>a-b);
const inPort=u=>portsS.some(s=>u>s[0]+1e-9&&u<s[1]-1e-9);
const stS=u=>{
const p=surfacePoint(S,H,u,1.0);
const footY=p[1]-B*0.010;
const footZ=Math.abs(p[2])-wIn;
const headZ=Math.abs(p[2])+over-B*0.020-wIn;
return{x:p[0],footY,
z:y=>footZ+(headZ-footZ)*(y-footY) / (headY-footY)};
};
for(const sgn of[-1,1]){
const wallS={pos:[],idx:[]},revS={pos:[],idx:[]};
const quadS=(gq,a,b,c,d)=>{
const k=gq.pos.length / 3;
gq.pos.push(...a, ...b, ...c, ...d);
gq.idx.push(k,k+1,k+2,k,k+2,k+3);
};
for(let i=0;i<usS.length-1;i++){
if(usS[i+1]-usS[i]<1e-7)continue;
const a=stS(usS[i]),b=stS(usS[i+1]);
const oA=y=>sgn*a.z(y),oB=y=>sgn*b.z(y);
const iA=y=>sgn*(a.z(y)-tS),iB=y=>sgn*(b.z(y)-tS);
quadS(wallS,[a.x,a.footY,oA(a.footY)],[b.x,b.footY,oB(b.footY)],
[b.x,ypS,oB(ypS)],[a.x,ypS,oA(ypS)]);
quadS(wallS,[a.x,a.footY,iA(a.footY)],[b.x,b.footY,iB(b.footY)],
[b.x,ypS,iB(ypS)],[a.x,ypS,iA(ypS)]);
quadS(wallS,[a.x,ypH,oA(ypH)],[b.x,ypH,oB(ypH)],
[b.x,headY,oB(headY)],[a.x,headY,oA(headY)]);
quadS(wallS,[a.x,ypH,iA(ypH)],[b.x,ypH,iB(ypH)],
[b.x,headY,iB(headY)],[a.x,headY,iA(headY)]);
quadS(wallS,[a.x,headY,iA(headY)],[b.x,headY,iB(headY)],
[b.x,headY,oB(headY)],[a.x,headY,oA(headY)]);
quadS(wallS,[a.x,a.footY,oA(a.footY)],[b.x,b.footY,oB(b.footY)],
[b.x,b.footY,iB(b.footY)],[a.x,a.footY,iA(a.footY)]);
if(!inPort((usS[i]+usS[i+1]) / 2)){
quadS(wallS,[a.x,ypS,oA(ypS)],[b.x,ypS,oB(ypS)],
[b.x,ypH,oB(ypH)],[a.x,ypH,oA(ypH)]);
quadS(wallS,[a.x,ypS,iA(ypS)],[b.x,ypS,iB(ypS)],
[b.x,ypH,iB(ypH)],[a.x,ypH,iA(ypH)]);
}
}
for(const uE of[usS[0],usS[usS.length-1]]){
const e=stS(uE);
quadS(wallS,[e.x,e.footY,sgn*(e.z(e.footY)-tS)],
[e.x,e.footY,sgn*e.z(e.footY)],
[e.x,headY,sgn*e.z(headY)],
[e.x,headY,sgn*(e.z(headY)-tS)]);
}
for(const[uL2,uR2]of portsS){
const l=stS(uL2),r=stS(uR2);
const oL=y=>sgn*l.z(y),iL=y=>sgn*(l.z(y)-tS);
const oR=y=>sgn*r.z(y),iR=y=>sgn*(r.z(y)-tS);
quadS(revS,[l.x,ypS,oL(ypS)],[l.x,ypS,iL(ypS)],
[l.x,ypH,iL(ypH)],[l.x,ypH,oL(ypH)]);
quadS(revS,[r.x,ypS,oR(ypS)],[r.x,ypS,iR(ypS)],
[r.x,ypH,iR(ypH)],[r.x,ypH,oR(ypH)]);
quadS(revS,[l.x,ypS,oL(ypS)],[r.x,ypS,oR(ypS)],
[r.x,ypS,iR(ypS)],[l.x,ypS,iL(ypS)]);
quadS(revS,[l.x,ypH,oL(ypH)],[r.x,ypH,oR(ypH)],
[r.x,ypH,iR(ypH)],[l.x,ypH,iL(ypH)]);
}
const mkS=(gq,mat,name,what)=>{
const bg=new THREE.BufferGeometry();
bg.setAttribute('position',new THREE.Float32BufferAttribute(gq.pos,3));
bg.setIndex(gq.idx);bg.computeVertexNormals();
group.add(tag(new THREE.Mesh(bg,mat),'sangjang',name,what));
};
mkS(wallS,timberDS,'Sangjang belt',
'The closed plank belt between the gunwale and the fighting deck — the '
+'oar deck\'s own protection. The rowers work behind it, and the ro '
+'reach out under its foot seam.');
mkS(revS,timberDS,'Oar-deck port',
'The row of small square ports her plate draws under the deck line, cut '
+'through the belt — from outside each is a dark square in the plank, '
+'reading into the oar deck\'s own shadow.');
const brdS={pos:[],idx:[]};
const mrgS=0.06;
for(const[uL2,uR2]of portsS){
const l=stS(uL2),r=stS(uR2);
const zb=sgn*(Math.min(l.z(ypS-mrgS),r.z(ypS-mrgS))-tS-0.08);
const x0=Math.min(l.x,r.x)-mrgS,x1=Math.max(l.x,r.x)+mrgS;
const k=brdS.pos.length / 3;
brdS.pos.push(x0,ypS-mrgS,zb,x1,ypS-mrgS,zb,
x1,ypH+mrgS,zb,x0,ypH+mrgS,zb);
brdS.idx.push(k,k+1,k+2,k,k+2,k+3);
}
mkS(brdS,portDSS,'Oar-deck port');
}
for(const uE of[GD.from,GD.to]){
const pd=surfacePoint(S,H,uE,1.0);
const zf=Math.abs(pd[2])-wIn,zh=Math.abs(pd[2])+over-B*0.020-wIn;
const ep=[pd[0],pd[1]-B*0.010,-zf,pd[0],pd[1]-B*0.010,zf,
pd[0],headY,zh,pd[0],headY,-zh];
const eg=new THREE.BufferGeometry();
eg.setAttribute('position',new THREE.Float32BufferAttribute(ep,3));
eg.setIndex([0,1,2,0,2,3]);
eg.computeVertexNormals();
group.add(tag(new THREE.Mesh(eg,timberDS),'sangjang',
uE===GD.from?'Oar-deck end wall, forward':'Oar-deck end wall, aft'));
}
}
if(GD.maku){
const clothMat=new THREE.MeshStandardMaterial({color:0xe9e2d0,roughness:0.94,
side:THREE.DoubleSide});
const valMat=new THREE.MeshStandardMaterial({color:0x252a38,roughness:0.94,
side:THREE.DoubleSide});
const lipIn=B*0.010;
const tuck=0.10;
const clear=0.15;
const headYc=gdY-B*0.016;
const atCloth=(f,s,sgn)=>{
const t=Math.min(1,Math.max(0,f))*N;
const i=Math.min(N-1,Math.floor(t)),w=t-i;
const xx=sx[i]+(sx[i+1]-sx[i])*w;
const ry=railY[i]+(railY[i+1]-railY[i])*w;
const hw=halfW[i]+(halfW[i+1]-halfW[i])*w;
return[xx,headYc+(ry+clear-headYc)*s,sgn*(hw-lipIn-tuck*s)];
};
const depCloth=f=>{
const t=Math.min(1,Math.max(0,f))*N;
const i=Math.min(N-1,Math.floor(t)),w=t-i;
return headYc-(railY[i]+(railY[i+1]-railY[i])*w+clear);
};
const bayM=GD.makuBayM!==undefined?GD.makuBayM:0.7;
const bandLen=Math.abs(sx[N]-sx[0]);
const nSc=Math.max(4,Math.round(bandLen / bayM));
const pitchF=1 / nSc,rM=bandLen / nSc / 2;
const SEG=Math.max(12,Math.ceil(Math.PI*rM / 0.07));
const lay=0.008;
for(const sgn of[-1,1]){
const cpos=[],cidx=[];
for(let i=0;i<=N;i++){
cpos.push(sx[i],headYc,sgn*(halfW[i]-lipIn),
sx[i],railY[i]+clear,sgn*(halfW[i]-lipIn-tuck));
if(i){const a=(i-1)*2;cidx.push(a,a+1,a+2,a+1,a+3,a+2);}
}
const cg=new THREE.BufferGeometry();
cg.setAttribute('position',new THREE.Float32BufferAttribute(cpos,3));
cg.setIndex(cidx);cg.computeVertexNormals();
group.add(tag(new THREE.Mesh(cg,clothMat),'maku','Maku',
'The cloth band the Busan scroll hangs along the yagura band on hull after '
+'hull of the anchored fleet — white, under a dark scalloped hem. Dress and '
+'concealment both: an arquebusier behind it cannot be counted.'));
const vpos=[],vidx=[];
for(let j=0;j<nSc;j++){
const fc=(j+0.5)*pitchF;
const base=vpos.length / 3;
const ap=atCloth(fc,0,sgn);
vpos.push(ap[0],ap[1],ap[2]+sgn*lay);
for(let k=0;k<=SEG;k++){
const th=Math.PI+Math.PI*k / SEG;
const f=fc+Math.cos(th)*pitchF / 2;
const d=-Math.sin(th)*rM;
const p=atCloth(f,Math.min(1,d / Math.max(depCloth(f),1e-6)),sgn);
vpos.push(p[0],p[1],p[2]+sgn*lay);
if(k)vidx.push(base,base+k,base+k+1);
}
}
const vg=new THREE.BufferGeometry();
vg.setAttribute('position',new THREE.Float32BufferAttribute(vpos,3));
vg.setIndex(vidx);vg.computeVertexNormals();
group.add(tag(new THREE.Mesh(vg,valMat),'maku','Maku valance',
'The dark scalloped border at the cloth band\'s head — tangent semicircles '
+'cut from one strip, hanging from the line the cloth itself hangs from, as '
+'the scroll draws them on hull after hull. Until round 170 the scallops '
+'were drawn spaced apart and off the band\'s foot; the plate hangs them '
+'touching, at the head.'));
}
}
if(nSama||nG){
const t=B*0.012;
const nOp=nSama||nG;
const opHalf=nSama?0.05:B*0.0275;
const du=opHalf / L;
const yB2=surfY,yT2=surfY+shH;
const yAx=surfY+B*0.042;
const yS=nSama?surfY+shH*0.48:yAx-opHalf;
const yH2=nSama?surfY+shH*0.72:yAx+opHalf;
const timberDS2=timber.clone();timberDS2.side=THREE.DoubleSide;
const portDS=portMat.clone();portDS.side=THREE.DoubleSide;
const us=[],slots=[];
for(let i=0;i<=N;i++)us.push(GD.from+(GD.to-GD.from)*i / N);
for(let j=0;j<nOp;j++){
const uj=GD.from+(GD.to-GD.from)*(j+0.5) / nOp;
slots.push([uj-du,uj+du]);us.push(uj-du,uj+du);
}
us.sort((a,b)=>a-b);
const inSlot=u=>slots.some(s=>u>s[0]+1e-9&&u<s[1]-1e-9);
const st=u=>{const p=surfacePoint(S,H,u,1.0);
return{x:p[0],w:Math.abs(p[2])+over-B*0.006};};
for(const sgn of[-1,1]){
const wall={pos:[],idx:[]},rev={pos:[],idx:[]};
const quad=(g,a,b,c,d)=>{
const k=g.pos.length / 3;
g.pos.push(...a, ...b, ...c, ...d);
g.idx.push(k,k+1,k+2,k,k+2,k+3);
};
for(let i=0;i<us.length-1;i++){
if(us[i+1]-us[i]<1e-7)continue;
const a=st(us[i]),b=st(us[i+1]);
const zoA=sgn*(a.w+t / 2),zoB=sgn*(b.w+t / 2);
const ziA=sgn*(a.w-t / 2),ziB=sgn*(b.w-t / 2);
quad(wall,[a.x,yB2,zoA],[b.x,yB2,zoB],[b.x,yS,zoB],[a.x,yS,zoA]);
quad(wall,[a.x,yB2,ziA],[b.x,yB2,ziB],[b.x,yS,ziB],[a.x,yS,ziA]);
quad(wall,[a.x,yH2,zoA],[b.x,yH2,zoB],[b.x,yT2,zoB],[a.x,yT2,zoA]);
quad(wall,[a.x,yH2,ziA],[b.x,yH2,ziB],[b.x,yT2,ziB],[a.x,yT2,ziA]);
quad(wall,[a.x,yT2,ziA],[b.x,yT2,ziB],[b.x,yT2,zoB],[a.x,yT2,zoA]);
if(!inSlot((us[i]+us[i+1]) / 2)){
quad(wall,[a.x,yS,zoA],[b.x,yS,zoB],[b.x,yH2,zoB],[a.x,yH2,zoA]);
quad(wall,[a.x,yS,ziA],[b.x,yS,ziB],[b.x,yH2,ziB],[a.x,yH2,ziA]);
}
}
for(const uE of[us[0],us[us.length-1]]){
const e=st(uE);
quad(wall,[e.x,yB2,sgn*(e.w-t / 2)],[e.x,yB2,sgn*(e.w+t / 2)],
[e.x,yT2,sgn*(e.w+t / 2)],[e.x,yT2,sgn*(e.w-t / 2)]);
}
for(const[uL2,uR2]of slots){
const l=st(uL2),r=st(uR2);
quad(rev,[l.x,yS,sgn*(l.w+t / 2)],[l.x,yS,sgn*(l.w-t / 2)],
[l.x,yH2,sgn*(l.w-t / 2)],[l.x,yH2,sgn*(l.w+t / 2)]);
quad(rev,[r.x,yS,sgn*(r.w+t / 2)],[r.x,yS,sgn*(r.w-t / 2)],
[r.x,yH2,sgn*(r.w-t / 2)],[r.x,yH2,sgn*(r.w+t / 2)]);
quad(rev,[l.x,yS,sgn*(l.w+t / 2)],[r.x,yS,sgn*(r.w+t / 2)],
[r.x,yS,sgn*(r.w-t / 2)],[l.x,yS,sgn*(l.w-t / 2)]);
quad(rev,[l.x,yH2,sgn*(l.w+t / 2)],[r.x,yH2,sgn*(r.w+t / 2)],
[r.x,yH2,sgn*(r.w-t / 2)],[l.x,yH2,sgn*(l.w-t / 2)]);
}
const mk=(g,mat,name,what)=>{
const bg=new THREE.BufferGeometry();
bg.setAttribute('position',new THREE.Float32BufferAttribute(g.pos,3));
bg.setIndex(g.idx);bg.computeVertexNormals();
group.add(tag(new THREE.Mesh(bg,mat),
name==='Tate-ita'||name==='Bulwark'?'gundeck'
:nSama?'sama':'gun',
name,what));
};
if(nSama){
mk(wall,timberDS2,'Tate-ita',
'The shield planking around the fighting deck, pierced by the sama — thinner '
+'than an atakebune\'s, and the storey a boarding party has to climb.');
mk(rev,timberDS2,'Sama',
'Firing slots for bow and arquebus, cut through the tate-ita — the wall\'s '
+'whole purpose on a hull that mounts no broadside.');
}else{
mk(wall,timberDS2,'Bulwark',
'Heavy plank, chest-high, around the whole fighting deck — the rowers below it, '
+'the marines behind it, and the reason boarding a panokseon means climbing.');
mk(rev,timberDS2,'Gun port',
'A square port for each chongtong, cut low through the bulwark so the muzzle '
+'clears its own bed and stands out of the plank. The gunners reload behind '
+'the wall; from outside the broadside is a row of dark squares under an '
+'unbroken wall top.');
}
const brd={pos:[],idx:[]};
const quadB=(a,b,c,d)=>{
const k=brd.pos.length / 3;
brd.pos.push(...a, ...b, ...c, ...d);
brd.idx.push(k,k+1,k+2,k,k+2,k+3);
};
const mrg=0.06;
for(const[uL2,uR2]of slots){
const l=st(uL2),r=st(uR2);
const zb=sgn*((l.w+r.w) / 2-t / 2-0.08);
const x0=Math.min(l.x,r.x)-mrg,x1=Math.max(l.x,r.x)+mrg;
quadB([x0,yS-mrg,zb],[x1,yS-mrg,zb],
[x1,yH2+mrg,zb],[x0,yH2+mrg,zb]);
}
mk(brd,portDS,nSama?'Sama':'Gun port',undefined);
}
}
for(const sgn of[-1,1])for(let j=0;j<nG;j++){
const u=GD.from+(GD.to-GD.from)*(j+0.5) / nG;
const pd=surfacePoint(S,H,u,1.0);
const hw=Math.abs(pd[2])+over;
const len=B*0.22,r=B*0.014;
const g=new THREE.Group();
const bar=new THREE.Mesh(
new THREE.CylinderGeometry(r*0.72,r,len,12),mats.iron);
bar.rotation.x=sgn*Math.PI / 2;
g.add(bar);
const carr=new THREE.Mesh(
new THREE.BoxGeometry(r*3.2,r*2.4,len*0.48),timber);
carr.position.set(0,-r*2.0,-sgn*len*0.18);
g.add(carr);
g.position.set((u-0.5)*L,surfY+r*3.0,sgn*(hw-len*0.30));
group.add(tag(g,'gun','Deck piece',
'A bronze chongtong — cheonja, jija, hyeonja or hwangja, "heaven, earth, black, '
+'yellow", by size — on a timber bed, firing iron shot or the daejanggunjeon '
+'heavy arrow over the bulwark. The Joseon navy fought at range with these; '
+'the Japanese fleet it faced carried almost no shipboard cannon at all.'));
}
}
if(S.gunDeck&&AP){
const GD=S.gunDeck;
const xF=(GD.from-0.5)*L,xT=(GD.to-0.5)*L;
const gdY=deckY+GD.height;
const width=2*apZ+B*0.05;
const deckT=B*0.014;
const deck=new THREE.Mesh(deckGeo(width,deckT,xT-xF,0.30),pale);
deck.rotation.y=Math.PI / 2;
deck.position.set((xF+xT) / 2,gdY,0);
group.add(tag(deck,'gundeck'));
const surfY=gdY+B*0.007;
const bmD=B*0.026,bmW=B*0.030;
const clH=B*0.032,clW=B*0.030;
const bmTop=gdY-deckT / 2;
const clTop=bmTop-bmD;
const nPost=12;
for(let i=0;i<=nPost;i++){
const x=xF+(xT-xF)*i / nPost;
const beam=new THREE.Mesh(plankGeo(bmW,bmD,width-B*0.004),timber);
beam.position.set(x,bmTop-bmD / 2,0);
group.add(tag(beam,'gundeck','Deck beam',
'Athwartships from clamp to clamp, one at every stanchion — the rowers pull '
+'under these, and the guns recoil over them.'));
}
for(const sgn of[-1,1]){
const clZ=sgn*(width / 2-B*0.025);
const clamp=new THREE.Mesh(plankGeo(clW,clH,xT-xF),timber);
clamp.rotation.y=Math.PI / 2;
clamp.position.set((xF+xT) / 2,clTop-clH / 2,clZ);
group.add(tag(clamp,'gundeck','Deck clamp'));
for(let i=0;i<=nPost;i++){
const x=xF+(xT-xF)*i / nPost;
const a=new THREE.Vector3(x,apY,sgn*apZ);
const b=new THREE.Vector3(x,clTop-clH+B*0.004,clZ);
group.add(tag(sparAB(a,b,B*0.013,B*0.010,timber),'gundeck','Stanchion'));
}
const shH=B*0.042,capH=B*0.010;
const scr=new THREE.Mesh(plankGeo(B*0.012,shH-capH,xT-xF),timber);
scr.rotation.y=Math.PI / 2;
scr.position.set((xF+xT) / 2,surfY+(shH-capH) / 2,sgn*(width / 2-B*0.006));
group.add(tag(scr,'gundeck','Screen'));
const cap=new THREE.Mesh(plankGeo(B*0.020,capH,xT-xF),timber);
cap.rotation.y=Math.PI / 2;
cap.position.set((xF+xT) / 2,surfY+shH-capH / 2,sgn*(width / 2-B*0.006));
group.add(tag(cap,'gundeck','Screen cap'));
}
const nG=Math.max(0,GD.gunsPerSide|0);
for(const sgn of[-1,1])for(let j=0;j<nG;j++){
const u=GD.from+(GD.to-GD.from)*(j+0.5) / nG;
const x=(u-0.5)*L;
const len=B*0.42,r=B*0.017;
const g=new THREE.Group();
const bar=new THREE.Mesh(
new THREE.CylinderGeometry(r*0.72,r,len,12),mats.iron);
bar.rotation.x=sgn*Math.PI / 2;
g.add(bar);
const carr=new THREE.Mesh(
new THREE.BoxGeometry(r*3.2,r*2.4,len*0.48),timber);
carr.position.set(0,-r*2.0,-sgn*len*0.18);
g.add(carr);
g.position.set(x,surfY+r*3.0,sgn*(width / 2-len*0.30));
group.add(tag(g,'gun','Broadside piece',
'A sacre or demi-culverin on the gun deck, firing over the oars. Eight or nine '
+'a side is a weight of metal no galley can answer: her guns all face forward.'));
}
}
if(S.tower){
const T=S.tower;
const xC=(T.at-0.5)*L;
const baseY=S.gunDeck?deckY+S.gunDeck.height+B*0.007:deckY;
const platY=baseY+T.h;
const hw=T.w / 2;
const tg=new THREE.Group();
if(T.walls){
const hl=(T.len||T.w) / 2;
const eaveY=baseY+T.h;
const wt=0.06;
const sillH=0.07,plateH=0.08;
const bandLo=baseY+sillH,bandHi=eaveY-plateH;
for(const sgn of[-1,1]){
const sill=new THREE.Mesh(plankGeo(0.10,sillH,hl*2),timber);
sill.rotation.y=Math.PI / 2;
sill.position.set(xC,baseY+sillH / 2,sgn*(hw-wt / 2));
tg.add(sill);
const plate=new THREE.Mesh(plankGeo(0.10,plateH,hl*2+0.06),timber);
plate.rotation.y=Math.PI / 2;
plate.position.set(xC,eaveY-plateH / 2,sgn*(hw-wt / 2));
tg.add(plate);
}
for(const sgn of[-1,1]){
const sill=new THREE.Mesh(plankGeo(0.10,sillH,hw*2-wt*2),timber);
sill.position.set(xC+sgn*(hl-wt / 2),baseY+sillH / 2,0);
tg.add(sill);
const plate=new THREE.Mesh(plankGeo(0.10,plateH,hw*2-wt*2),timber);
plate.position.set(xC+sgn*(hl-wt / 2),eaveY-plateH / 2,0);
tg.add(plate);
}
for(const dx of[-1,1])for(const dz of[-1,1]){
const px=xC+dx*(hl-B*0.011),pz=dz*(hw-B*0.011);
tg.add(sparAB(new THREE.Vector3(px,baseY,pz),
new THREE.Vector3(px,eaveY,pz),B*0.0190,B*0.0165,timber));
}
const wallBand=(h,len,rotY)=>{
const g=deckGeo(h,wt,len,0.30);
g.rotateZ(Math.PI / 2);
if(rotY)g.rotateY(rotY);
return new THREE.Mesh(g,timber);
};
const wo=1.10,ho=0.55;
const headYo=eaveY-0.28,sillYo=headYo-ho;
const clothMatT=new THREE.MeshStandardMaterial({color:0xe9e2d0,roughness:0.94,
side:THREE.DoubleSide});
for(const sgn of[-1,1]){
const zW=sgn*(hw-wt / 2);
const rotY=sgn>0?Math.PI / 2:-Math.PI / 2;
const lo=wallBand(sillYo-bandLo,hl*2,rotY);
lo.position.set(xC,(bandLo+sillYo) / 2,zW);
tg.add(lo);
const hi=wallBand(bandHi-headYo,hl*2,rotY);
hi.position.set(xC,(headYo+bandHi) / 2,zW);
tg.add(hi);
const segL=(hl*2-wo) / 2;
for(const dx of[-1,1]){
const mid=wallBand(ho,segL,rotY);
mid.position.set(xC+dx*(wo / 2+segL / 2),(sillYo+headYo) / 2,zW);
tg.add(mid);
}
const zP=sgn*(hw-wt / 2+0.020);
for(const dx of[-1,1]){
const jamb=new THREE.Mesh(plankGeo(0.05,0.05,ho+0.16),timber);
jamb.rotation.x=Math.PI / 2;
jamb.position.set(xC+dx*(wo / 2+0.025),(sillYo+headYo) / 2,zP);
tg.add(jamb);
}
for(const[yF,dy]of[[headYo,0.025],[sillYo,-0.025]]){
const strip=new THREE.Mesh(plankGeo(0.05,0.05,wo+0.26),timber);
strip.rotation.y=Math.PI / 2;
strip.position.set(xC,yF+dy,zP);
tg.add(strip);
}
const nC=10,cpos=[],cidx=[];
for(let i=0;i<=nC;i++){
const t=i / nC,x=xC-wo / 2+wo*t;
const sag=0.05*Math.sin(Math.PI*t)+0.02*Math.sin(3*Math.PI*t+1.0);
const zTop=sgn*(hw-wt-0.015);
const zHem=sgn*(hw-wt-0.055-0.03*Math.sin(2*Math.PI*t));
cpos.push(x,headYo-0.01,zTop,x,sillYo-0.06+sag,zHem);
if(i){const a=(i-1)*2;cidx.push(a,a+1,a+2,a+1,a+3,a+2);}
}
const cg=new THREE.BufferGeometry();
cg.setAttribute('position',new THREE.Float32BufferAttribute(cpos,3));
cg.setIndex(cidx);cg.computeVertexNormals();
tg.add(new THREE.Mesh(cg,clothMatT));
}
const doorMat=mats.slotDark||(mats.slotDark=new THREE.MeshStandardMaterial(
{color:0x17120c,roughness:0.95}));
const doorW=0.72,doorH=Math.min(T.h*0.72,1.5);
const doorTop=bandLo+doorH;
const endLen=hw*2-wt*2,xF=xC-(hl-wt / 2);
for(const dz of[-1,1]){
const seg=wallBand(bandHi-bandLo,(endLen-doorW) / 2,0);
seg.position.set(xF,(bandLo+bandHi) / 2,dz*(doorW / 2+(endLen-doorW) / 4));
tg.add(seg);
}
const hdr=wallBand(bandHi-doorTop,doorW,0);
hdr.position.set(xF,(doorTop+bandHi) / 2,0);
tg.add(hdr);
const xP=xC-hl-0.012;
for(const dz of[-1,1]){
const jamb=new THREE.Mesh(plankGeo(0.05,0.05,doorH+0.10),timber);
jamb.rotation.x=Math.PI / 2;
jamb.position.set(xP,bandLo+doorH / 2,dz*(doorW / 2+0.025));
tg.add(jamb);
}
const lintel=new THREE.Mesh(plankGeo(0.05,0.05,doorW+0.26),timber);
lintel.position.set(xP,doorTop+0.025,0);
tg.add(lintel);
const doorG=plankGeo(doorW-0.04,0.035,doorH-0.04);
doorG.rotateX(Math.PI / 2);doorG.rotateY(Math.PI / 2);
const door=new THREE.Mesh(doorG,doorMat);
door.position.set(xC-hl+0.048,bandLo+doorH / 2,0);
tg.add(door);
const aft=wallBand(bandHi-bandLo,endLen,Math.PI);
aft.position.set(xC+(hl-wt / 2),(bandLo+bandHi) / 2,0);
tg.add(aft);
for(const sgn of[-1,1]){
const bat=new THREE.Mesh(plankGeo(B*0.012,B*0.010,hl*2),pale);
bat.rotation.y=Math.PI / 2;
bat.position.set(xC,baseY+T.h*0.55,sgn*hw);
tg.add(bat);
}
const ovh=Math.min(0.35,hw*0.25);
const pitch=0.42;
const ridgeY=eaveY+pitch*hw;
const tipY=eaveY-pitch*ovh;
const slope=Math.hypot(hw+ovh,ridgeY-tipY);
for(const sgn of[-1,1]){
const plane=new THREE.Mesh(
deckGeo(hl*2+ovh*2,0.045,slope,0.30),pale);
plane.rotation.x=sgn*Math.atan(pitch);
plane.position.set(xC,(ridgeY+tipY) / 2+0.03,sgn*(hw+ovh) / 2);
tg.add(plane);
}
for(const sgn of[-1,1]){
const c=0.04,apX=pitch*hw;
const shp=new THREE.Shape();
shp.moveTo(-hw+c,0);shp.lineTo(hw-c,0);
shp.lineTo(hw-c,pitch*c);
shp.lineTo(c*0.5,apX-pitch*c*0.5);
shp.lineTo(-c*0.5,apX-pitch*c*0.5);
shp.lineTo(-hw+c,pitch*c);shp.closePath();
const gable=new THREE.Mesh(
new THREE.ExtrudeGeometry(shp,{depth:wt,bevelEnabled:false}),timber);
gable.rotation.y=Math.PI / 2;
gable.position.set(xC+sgn*hl-(sgn>0?wt:0),eaveY,0);
tg.add(gable);
}
const capR=new THREE.Mesh(
plankGeo(0.16,0.07,hl*2+ovh*2+0.10),timber);
capR.rotation.y=Math.PI / 2;
capR.position.set(xC,ridgeY+0.06,0);
tg.add(capR);
}else{
const colR=B*0.014,eaveY=platY+1.9,railH=0.95;
for(const dx of[-1,1])for(const dz of[-1,1]){
const col=new THREE.Mesh(
new THREE.CylinderGeometry(colR*0.85,colR,eaveY-baseY,10),timber);
col.position.set(xC+dx*hw,(baseY+eaveY) / 2,dz*hw);
tg.add(col);
}
const pw=T.w+4*colR;
for(const sgn of[-1,1]){
const bx=new THREE.Mesh(new THREE.BoxGeometry(pw,B*0.020,B*0.024),timber);
bx.position.set(xC,platY-B*0.014,sgn*hw);
tg.add(bx);
const bz=new THREE.Mesh(new THREE.BoxGeometry(B*0.024,B*0.020,pw),timber);
bz.position.set(xC+sgn*hw,platY-B*0.014,0);
tg.add(bz);
}
const plat=new THREE.Mesh(new THREE.BoxGeometry(pw,B*0.006,pw),pale);
plat.position.set(xC,platY,0);
tg.add(plat);
const balR=B*0.0045,span=T.w-colR,gate=0.62;
const railSec=[B*0.014,B*0.011];
for(const side of['aft','port','starboard','fwd']){
const fwd=side==='fwd';
const mkRail=(len,cx,cz,alongX)=>{
const r=new THREE.Mesh(new THREE.BoxGeometry(
alongX?len:railSec[0],railSec[1],alongX?railSec[0]:len),timber);
r.position.set(cx,platY+railH,cz);
tg.add(r);
};
const alongX=side==='port'||side==='starboard';
const off=side==='aft'?[hw,0]:side==='fwd'?[-hw,0]
:[0,sideSign(side)*hw];
if(fwd){
const seg=(span-gate) / 2;
mkRail(seg,xC+off[0],-(gate+seg) / 2,false);
mkRail(seg,xC+off[0],(gate+seg) / 2,false);
for(const sgn of[-1,1]){
const gp=new THREE.Mesh(
new THREE.CylinderGeometry(balR*1.8,balR*1.8,railH,6),timber);
gp.position.set(xC+off[0],platY+railH / 2,sgn*gate / 2);
tg.add(gp);
}
}else{
mkRail(span,xC+off[0],off[1],alongX);
}
const n=Math.max(4,Math.round(span / 0.33));
for(let j=0;j<=n;j++){
const t=-span / 2+span*j / n;
if(fwd&&Math.abs(t)<gate / 2)continue;
const bal=new THREE.Mesh(
new THREE.CylinderGeometry(balR,balR,railH-0.06,6),timber);
const bx=alongX?xC+t:xC+off[0];
const bz=alongX?off[1]:t;
bal.position.set(bx,platY+railH / 2,bz);
tg.add(bal);
}
}
const run=1.15,footX=xC-hw-run;
for(const sgn of[-1,1]){
tg.add(beamAB(new THREE.Vector3(footX,baseY,sgn*0.26),
new THREE.Vector3(xC-hw+0.04,platY,sgn*0.26),
0.05,0.10,timber));
}
const rungs=7;
for(let j=1;j<rungs;j++){
const t=j / rungs;
const rung=new THREE.Mesh(
new THREE.CylinderGeometry(B*0.0028,B*0.0028,0.52,6),pale);
rung.rotation.x=Math.PI / 2;
rung.position.set(footX+(xC-hw+0.04-footX)*t,
baseY+(platY-baseY)*t,0);
tg.add(rung);
}
const ovh=0.55,eaveR=(hw+ovh)*Math.SQRT2,pitch=0.55;
const roofH=pitch*(hw+ovh);
const roof=new THREE.Mesh(new THREE.ConeGeometry(eaveR,roofH,4),timber);
roof.rotation.y=Math.PI / 4;
roof.position.set(xC,eaveY+roofH / 2,0);
tg.add(roof);
const apex=new THREE.Vector3(xC,eaveY+roofH,0);
for(const dx of[-1,1])for(const dz of[-1,1]){
const corner=new THREE.Vector3(xC+dx*(hw+ovh),eaveY+0.02,dz*(hw+ovh));
tg.add(beamAB(apex.clone().setY(apex.y+0.03),corner,0.07,0.07,timber));
}
for(const[fx,fz,alongX]of[[hw+ovh,0,false],[-(hw+ovh),0,false],
[0,hw+ovh,true],[0,-(hw+ovh),true]]){
const fas=new THREE.Mesh(new THREE.BoxGeometry(
alongX?2*(hw+ovh):0.05,0.13,alongX?0.05:2*(hw+ovh)),pale);
fas.position.set(xC+fx,eaveY,fz);
tg.add(fas);
}
const fin=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.06,0.5,8),timber);
fin.position.set(xC,eaveY+roofH+0.22,0);
tg.add(fin);
const knob=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,6),timber);
knob.position.set(xC,eaveY+roofH+0.50,0);
tg.add(knob);
}
group.add(tag(tg,'tower',T.name,T.what
||'The janggundae, the roofed pavilion amidships the commander fights the ship from. '
+'At Myeongnyang Yi Sun-sin stood on one of these, in the first ship in the line, '
+'for most of a day, in sight of thirteen crews who had watched the rest of their '
+'navy destroyed eight weeks before.'));
}
if(S.bowGuns&&!S.bowFortress){
const u0=0.030,u1=AP?AP.from:0.17;
const pA0=surfacePoint(S,H,u0,1.0),pA1=surfacePoint(S,H,u1,1.0);
const topY=(S.gunDeck?deckY+S.gunDeck.height
:Math.max(pA0[1],pA1[1]))+B*0.023;
const width=2*apZ-B*0.038;
const platT=B*0.019;
const plat=new THREE.Mesh(deckGeo(width,platT,pA1[0]-pA0[0],0.28),timber);
plat.rotation.y=Math.PI / 2;
plat.position.set((pA0[0]+pA1[0]) / 2,topY,0);
group.add(tag(plat,'arrumbada'));
const bmD=B*0.024;
const bmTop=topY-platT / 2;
for(const u of[u0+0.012,(u0+u1) / 2,u1-0.012]){
const pd=surfacePoint(S,H,u,1.0);
const beam=new THREE.Mesh(plankGeo(B*0.026,bmD,width-B*0.008),timber);
beam.position.set(pd[0],bmTop-bmD / 2,0);
group.add(tag(beam,'arrumbada','Platform beam'));
}
for(const u of[u0+0.012,u1-0.012])for(const sgn of[-1,1]){
const pd=surfacePoint(S,H,u,1.0);
const zP=sgn*Math.max(B*0.06,Math.abs(pd[2])-B*0.03);
const a=new THREE.Vector3(pd[0],pd[1],zP);
const b=new THREE.Vector3(pd[0],bmTop-bmD+B*0.004,zP);
group.add(tag(sparAB(a,b,B*0.014,B*0.011,timber),
'arrumbada','Platform post'));
}
const bwH=B*0.082,bcH=B*0.012;
const breast=new THREE.Mesh(plankGeo(B*0.016,bwH-bcH,width),timber);
breast.position.set(pA0[0]+B*0.008,topY+B*0.007+(bwH-bcH) / 2,0);
group.add(tag(breast,'arrumbada','Breastwork'));
const bcap=new THREE.Mesh(plankGeo(B*0.026,bcH,width),timber);
bcap.position.set(pA0[0]+B*0.008,topY+B*0.007+bwH-bcH / 2,0);
group.add(tag(bcap,'arrumbada','Breastwork cap'));
if(AP){
const xF=(AP.from-0.5)*L;
for(const sgn of[-1,1]){
const a=new THREE.Vector3(pA0[0]+B*0.06,topY-B*0.012,sgn*(width / 2-B*0.02));
const b=new THREE.Vector3(xF+B*0.02,apY,sgn*apZ);
group.add(tag(sparAB(a,b,B*0.011,B*0.013,timber),'arrumbada','Edge beam'));
}
}
const gmat=mats.iron;
const mkGun=(len,r,z,yaw)=>{
const g=new THREE.Group();
const bar=new THREE.Mesh(new THREE.CylinderGeometry(r*0.72,r,len,14),gmat);
bar.rotation.z=Math.PI / 2;
g.add(bar);
const carriage=new THREE.Mesh(
new THREE.BoxGeometry(len*0.48,r*2.4,r*3.2),timber);
carriage.position.set(len*0.18,-r*2.0,0);
g.add(carriage);
g.position.set(pA0[0]+len / 2-B*0.19,topY+r*3.0,z);
g.rotation.y=yaw;
return g;
};
group.add(tag(mkGun(B*0.65,B*0.028,0,0),'gun','Courser',
'The centreline heavy gun — a full cannon throwing a 50-pound ball. It is laid by '
+'steering the galley, and fired once, at fifty metres or less, as the spur came on.'));
const flankers=Math.max(0,(S.bowGuns|0)-1);
for(let j=0;j<flankers;j++){
const side=j%2?-1:1,rank=Math.floor(j / 2);
const z=side*(B*0.115+rank*B*0.105);
group.add(tag(mkGun(B*0.42,B*0.017,z,side*0.05),'gun','Flanking piece'));
}
}
if(S.bowGuns&&S.bowFortress){
const F=S.bowFortress;
const topY=(S.gunDeck?deckY+S.gunDeck.height
:surfacePoint(S,H,F.to,1.0)[1])+B*0.023;
const wF=apZ+B*0.025;
const K=22;
const arcU=k=>F.to-(F.to-F.from)*Math.cos(-Math.PI / 2+Math.PI*k / K);
const arc=[];
for(let k=0;k<=K;k++)
arc.push(new THREE.Vector3((arcU(k)-0.5)*L,topY,
wF*Math.sin(-Math.PI / 2+Math.PI*k / K)));
const cen=new THREE.Vector3((F.to-0.5)*L,topY,0);
const pos=[cen.x,cen.y,cen.z],idx=[];
for(const p of arc)pos.push(p.x,p.y,p.z);
for(let k=1;k<K+1;k++)idx.push(0,k,k+1);
const fg=new THREE.BufferGeometry();
fg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
fg.setIndex(idx);fg.computeVertexNormals();
const paleDS=pale.clone();paleDS.side=THREE.DoubleSide;
group.add(tag(new THREE.Mesh(fg,paleDS),'fortress'));
const pH=F.parapetH||B*0.14;
const fsY=topY+B*0.007;
for(let k=0;k<K;k++){
const a=new THREE.Vector3(arc[k].x,fsY+pH / 2,arc[k].z);
const b=new THREE.Vector3(arc[k+1].x,fsY+pH / 2,arc[k+1].z);
group.add(tag(beamAB(a,b,pH,B*0.014,timber),'fortress','Parapet'));
}
for(let k=0;k<=K;k+=2){
const pd=surfacePoint(S,H,Math.min(Math.max(arcU(k),0.004),1),1.0);
const zMax=Math.max(Math.abs(pd[2])-B*0.02,B*0.02);
const zF=Math.sign(arc[k].z||1)*Math.min(Math.abs(arc[k].z),zMax);
const a=new THREE.Vector3(pd[0],pd[1],zF);
const b=new THREE.Vector3(arc[k].x,topY-B*0.008,arc[k].z);
group.add(tag(beamAB(a,b,B*0.022,B*0.022,timber),'fortress','Fortress post'));
}
const portMat=new THREE.MeshStandardMaterial({color:0x17120c,roughness:0.95});
const nB=Math.max(1,S.bowGuns|0);
const nRank=Math.max(1,(nB-1) / 2);
const angs=[0];
for(let rk=1;rk<=(nB-1) / 2;rk++){const a0=rk*0.84 / nRank;angs.push(a0,-a0);}
const rimAt=a0=>new THREE.Vector3(
(F.to-(F.to-F.from)*Math.cos(a0)-0.5)*L,topY,wF*Math.sin(a0));
let big=true;
for(const a0 of angs){
const rim=rimAt(a0);
const dir=rim.clone().sub(cen).setY(0).normalize();
const len=big?B*0.65:B*0.42,r=big?B*0.028:B*0.017;
const g=new THREE.Group();
const bar=new THREE.Mesh(new THREE.CylinderGeometry(r*0.72,r,len,14),mats.iron);
bar.rotation.z=Math.PI / 2;
g.add(bar);
const carr=new THREE.Mesh(new THREE.BoxGeometry(len*0.48,r*2.4,r*3.2),timber);
carr.position.set(len*0.18,-r*2.0,0);
g.add(carr);
g.position.copy(cen).addScaledVector(dir,cen.distanceTo(rim)-len*0.45)
.setY(fsY+r*3.0);
g.rotation.y=Math.atan2(dir.z,-dir.x);
g.userData.gun={style:'fortress',tip:[-len*0.5,0,0]};
group.add(tag(g,'gun',big?'Courser':'Flanking piece',big
?'The centreline heavy gun of the bow battery, firing dead ahead through the '
+'fortress parapet. At Lepanto this fire, opened as the Ottoman centre rowed '
+'down on the anchored galleasses, was the first sustained heavy bombardment '
+'a galley fleet had ever taken from shipboard.'
:'A flanker on the round fortress, trained out on the bow. The curve is the '
+'point: a galley cannot row past on either side without crossing its fire.'));
const d1=0.07;
const pa=rimAt(a0-d1).setY(fsY+pH*0.42);
const pb=rimAt(a0+d1).setY(fsY+pH*0.42);
group.add(tag(beamAB(pa,pb,pH*0.52,B*0.024,portMat),'gun','Gun port',
'The opening in the parapet the piece fires through.'));
big=false;
}
}
if(S.sternGuns&&S.gunDeck){
const GD=S.gunDeck;
const chY=deckY+GD.height+B*0.007;
const len=B*0.42,r=B*0.017;
const n=Math.max(1,S.sternGuns|0);
for(let j=0;j<n;j++){
const side=j%2?-1:1,rank=Math.floor(j / 2);
const z=side*(B*0.12+rank*B*0.11);
const g=new THREE.Group();
const bar=new THREE.Mesh(new THREE.CylinderGeometry(r*0.72,r,len,12),mats.iron);
bar.rotation.z=-Math.PI / 2;
g.add(bar);
const carr=new THREE.Mesh(new THREE.BoxGeometry(len*0.48,r*2.4,r*3.2),timber);
carr.position.set(-len*0.18,-r*2.0,0);
g.add(carr);
g.position.set((GD.to-0.5)*L-len*0.20,chY+r*3.0,z);
g.userData.gun={style:'chaser',tip:[len*0.5,0,0]};
group.add(tag(g,'gun','Stern chaser',
'A chaser at the after end of the fighting deck, laid astern over the poop '
+'tent. The card says "chasers aft" and gives no number; two are drawn, the '
+'least the plural supports.'));
}
}
if(S.sternCanopy){
const C=S.sternCanopy,N=10;
const ridgeH=B*0.20;
const pos=[],idx=[];
const ridge=[];
for(let k=0;k<=N;k++){
const u=C.from+(C.to-C.from)*k / N;
const pd=surfacePoint(S,H,u,1.0);
const zE=Math.abs(pd[2])-B*0.006;
const yR=pd[1]+ridgeH;
ridge.push(new THREE.Vector3(pd[0],yR,0));
pos.push(pd[0],pd[1],zE,pd[0],yR,0,pd[0],pd[1],-zE);
}
for(let k=0;k<N;k++){
const a=k*3,b=a+3;
idx.push(a,b,a+1,a+1,b,b+1,a+1,b+1,a+2,a+2,b+1,b+2);
}
const cg=new THREE.BufferGeometry();
cg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
cg.setIndex(idx);cg.computeVertexNormals();
group.add(tag(new THREE.Mesh(cg,mats.canvas),'canopy'));
group.add(tag(beamAB(ridge[0],ridge[N],B*0.016,B*0.016,timber),
'canopy','Ridgepole'));
for(const k of[0,N]){
const u=C.from+(C.to-C.from)*k / N;
const pd=surfacePoint(S,H,u,1.0);
const foot=new THREE.Vector3(pd[0],pd[1],0);
group.add(tag(beamAB(foot,ridge[k],B*0.014,B*0.014,timber),
'canopy','Tent post'));
}
}
}
function buildFloorStowage(S,group,mats){
const H=hullSurface(S);
const tw=S.build==='dugout'?Math.max(0.03,S.beam*0.045)
:Math.max(0.02,S.beam*0.020);
const tb=S.build==='dugout'?tw*1.8:Math.max(0.04,S.draught*0.06);
const eligible=u=>u>0.05&&u<0.95
&&S.draught*H.keel(u)>tb*1.4
&&surfacePoint(S,H,u,1)[2]-tw>0.01;
let uLo=-1,uHi=-1;
for(let u=0.05;u<=0.951;u+=0.005)
if(eligible(u)){if(uLo<0)uLo=u;uHi=u;}
if(uLo<0||uHi-uLo<0.2)return;
const vF=u=>0.62*tb / (S.draught*H.keel(u));
const floorY=u=>surfacePoint(S,H,u,vF(u))[1];
const floorHalf=u=>Math.max(0,surfacePoint(S,H,u,vF(u))[2]-tw);
const over=(u0,u1,f,pick)=>{
let r=pick>0?-1e9:1e9;
for(let i=0;i<=8;i++){
const val=f(Math.min(uHi,Math.max(uLo,u0+(u1-u0)*i / 8)));
r=pick>0?Math.max(r,val):Math.min(r,val);
}
return r;
};
const xAt=u=>(u-0.5)*S.lwl;
const pale=mats.woodPale;
const scoopMat=new THREE.MeshStandardMaterial({color:0x9c8259,roughness:0.8,
side:THREE.DoubleSide});
const fibre=new THREE.MeshStandardMaterial({color:0x8f7442,roughness:0.95});
const paddle=(len,bladeL,bladeW,name,what)=>{
const g=new THREE.Group();
const shaftR=Math.max(0.016,len*0.012);
const shaftL=len-bladeL*0.7;
const shaft=new THREE.Mesh(
new THREE.CylinderGeometry(shaftR,shaftR*0.85,shaftL,8),pale);
shaft.rotation.z=Math.PI / 2;
shaft.position.x=-len / 2+shaftL / 2;
g.add(shaft);
const blade=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),pale);
blade.scale.set(bladeL / 2,shaftR*0.85,bladeW / 2);
blade.position.x=len / 2-bladeL / 2;
g.add(blade);
g.userData.restR=shaftR;
return tag(g,'stowage',name,what);
};
const bailer=(r,name,what)=>{
const g=new THREE.Group();
const bowl=new THREE.Mesh(
new THREE.SphereGeometry(r,14,8,0,Math.PI*2,Math.PI / 2,Math.PI / 2),
scoopMat);
bowl.scale.set(1.5,0.55,1);
g.add(bowl);
const grip=new THREE.Mesh(
new THREE.CylinderGeometry(r*0.16,r*0.16,r*1.1,8),pale);
grip.rotation.z=Math.PI / 2;
grip.position.set(r*1.85,-r*0.08,0);
g.add(grip);
g.userData.restR=r*0.55;
return tag(g,'stowage',name,what);
};
const coil=(R,rt,name,what)=>{
const g=new THREE.Group();
for(const[rr,tt,dy]of[[R,rt,0],[R*0.82,rt*0.9,rt*0.9]]){
const t=new THREE.Mesh(new THREE.TorusGeometry(rr,tt,8,24),fibre);
t.rotation.x=Math.PI / 2;
t.position.y=dy;
g.add(t);
}
g.userData.restR=rt;
return tag(g,'stowage',name,what);
};
const place=(item,uC,halfLenM,halfWidM,zWant,rotY)=>{
const u0=uC-halfLenM / S.lwl,u1=uC+halfLenM / S.lwl;
const y=over(u0,u1,floorY,+1)+item.userData.restR+0.004;
const zRoom=over(u0,u1,floorHalf,-1)-halfWidM-0.01;
const z=Math.sign(zWant||1)*Math.min(Math.abs(zWant),Math.max(0,zRoom));
item.position.set(xAt(uC),y,z);
if(rotY)item.rotation.y=rotY;
group.add(item);
};
if(S.build==='dugout'){
const paddleWhat='Paddling is the record’s own steering row — "the paddle '
+'itself — nothing is hung on the hull" — and her one measured figure is a '
+'paddled crossing (Kaifu’s Sugime, Taiwan→Yonaguni, 2019). The paddle in '
+'use is crew gear and no crew is drawn; this is the spare, stowed on the floor. No '
+'Pleistocene paddle survives: the one-piece shaft and narrow leaf blade are DERIVED '
+'from the oldest recovered paddles (Star Carr, ~9000 BC; Tybrind Vig, ~4400 BC).';
place(paddle(1.5,0.5,0.15,'Spare paddle — stowed',paddleWhat),
0.42,0.75,0.085,S.beam*0.14,Math.PI);
place(paddle(1.5,0.5,0.15,'Spare paddle — stowed',paddleWhat),
0.58,0.75,0.085,-S.beam*0.14,0);
place(bailer(0.09,'Bailer — carved scoop',
'An open hull in a seaway ships water, and a 70–90 km open-water leg has '
+'nowhere to empty her: bailing is as old as the open boat. No Pleistocene bailer '
+'survives; the one-piece scoop is DERIVED from the form recorded across the '
+'Pacific in Haddon & Hornell, Canoes of Oceania (1936–38).'),
0.34,0.14,0.10,-S.beam*0.06,0);
}else if(S.doubleHull){
place(paddle(3.4,1.0,0.28,'Steering paddle — stowed',
'Her own card row: steering is "a long paddle, not a rudder" (Finney 1977; '
+'Polynesian Voyaging Society logs). In use the sweep is handled over the quarter '
+'by the steersman — nothing is mounted on the hull, and no crew is drawn. The '
+'spare stows in the bottom of the hull.'),
0.50,1.7,0.15,S.beam*0.10,0);
place(bailer(0.11,'Bailer — carved scoop',
'Both hulls are open and are bailed by hand under way — Polynesian Voyaging '
+'Society crews still stand bailing watches. The one-piece scoop with its spade '
+'grip is the recorded Oceanic form (Haddon & Hornell, Canoes of Oceania, '
+'1936–38).'),
0.66,0.17,0.12,-S.beam*0.08,0);
const cR=Math.min(0.16,Math.max(0.06,floorHalf(0.74)*0.7));
place(coil(cR,Math.min(0.03,cR*0.35),'Lashing line — coiled spare',
'Her construction row: "lashed-lug planking, no metal at all". A lashed ship is '
+'held together by cordage and carries it as stores; the traditional line is '
+'sennit — braided coconut fibre (Haddon & Hornell, Canoes of Oceania). The '
+'coil is the spare.'),
0.74,cR+0.03,cR+0.03,S.beam*0.05,0);
}
}
function buildPaddles(S,group,mats){
const D=S.paddleDia||0;
if(!D)return;
const H=hullSurface(S);
const L=S.lwl,B=S.beam;
const u=S.paddleAt||0.52;
const p=surfacePoint(S,H,u,0.80);
const waterY=H.sheer(u)-S.freeboard;
const axleY=waterY+D*0.35;
const iron=mats.iron||mats.woodDark;
const NF=S.paddleFloats||24;
const fLen=S.paddleFloatLenM||B*0.30;
const fDeep=S.paddleFloatDeepM||D*0.115;
const fThick=0.10;
const R=D / 2;
const owHalf=S.paddleOverWheelsM?S.paddleOverWheelsM / 2:p[2]+B*0.16+fLen / 2;
const obHalf=S.paddleOverBoxesM?S.paddleOverBoxesM / 2:owHalf+B*0.02;
const zc=owHalf-fLen / 2;
for(const sgn of[-1,1]){
const g=new THREE.Group();
for(let i=0;i<NF / 2;i++){
const arm=new THREE.Mesh(
new THREE.BoxGeometry(D*0.018,R*2,Math.max(0.14,D*0.009)),iron);
arm.rotation.z=i / NF*Math.PI*2;
arm.name='Wheel arm';
g.add(arm);
}
for(let i=0;i<NF;i++){
const a=i / NF*Math.PI*2;
const float=new THREE.Mesh(
new THREE.BoxGeometry(fThick,fDeep,fLen),mats.woodDark||mats.woodPale);
const r0=R-fDeep / 2;
float.position.set(Math.cos(a+Math.PI / 2)*r0,
Math.sin(a+Math.PI / 2)*r0,0);
float.rotation.z=a;
float.name='Float';
g.add(float);
}
for(const r of[R,R*0.55]){
const rim=new THREE.Mesh(new THREE.TorusGeometry(r,B*0.012,6,30),iron);
g.add(rim);
}
g.position.set(p[0],axleY,sgn*zc);
g.userData.wheel={sgn,R};
group.add(tag(g,'paddle'));
const zo=owHalf+0.10,zi=p[2];
const bw=zo-zi;
const zbc=(zo+zi) / 2;
const boxRx=D*0.60,boxRy=D*0.60*0.86;
const h0=Math.min(Math.max(H.deck(u)-axleY,boxRy*0.12),boxRy*0.55);
const th0=Math.asin(h0 / boxRy);
const xc=boxRx*Math.cos(th0);
const spon=new THREE.Mesh(
new THREE.BoxGeometry(xc*2.16,B*0.055,bw*1.06),iron);
spon.position.set(p[0],axleY+h0-B*0.0275,sgn*zbc);
group.add(tag(spon,'paddle','Sponson',
'The platform bracketed out from the hull side at deck level that carries the wheel\'s shaft bearings and the box above. Everything over it is housing; everything under it is wheel.'));
const bg=new THREE.Group();
bg.position.set(p[0],axleY,sgn*zbc);
if(sgn<0)bg.rotation.y=Math.PI;
const NB=22,arc=[];
for(let i=0;i<=NB;i++){
const a=th0+(Math.PI-2*th0)*(i / NB);
arc.push([Math.cos(a)*boxRx,Math.sin(a)*boxRy]);
}
const bp=[],bi=[];
for(let i=0;i<=NB;i++)
bp.push(arc[i][0],arc[i][1],-bw / 2,arc[i][0],arc[i][1],bw / 2);
for(let i=0;i<NB;i++){
const a0=i*2;
bi.push(a0,a0+2,a0+1,a0+1,a0+2,a0+3);
}
for(const side of[1,-1]){
const w=side*bw / 2,c0=bp.length / 3;
bp.push(0,(h0+boxRy) / 2,w);
for(const[x,y]of arc)bp.push(x,y,w);
for(let i=0;i<NB;i++)
if(side>0)bi.push(c0,c0+1+i,c0+2+i);
else bi.push(c0,c0+2+i,c0+1+i);
if(side>0)bi.push(c0,c0+1+NB,c0+1);
else bi.push(c0,c0+1,c0+1+NB);
}
const bgeo=new THREE.BufferGeometry();
bgeo.setAttribute('position',new THREE.Float32BufferAttribute(bp,3));
bgeo.setIndex(bi);bgeo.computeVertexNormals();
bg.add(tag(new THREE.Mesh(bgeo,iron),'paddlebox','Paddle box',
'The housing over the top half of the wheel, sprung from the sponson at deck level. A 17 m wheel throws a sheet of water and coal dirt that would sweep the deck; the box contains it. Being the largest thing on the ship\'s side, it is also what owners decorated.'));
for(let i=0;i<=10;i++){
const b=Math.PI*(i / 10);
const A=Math.pow(Math.cos(b) / boxRx,2)+Math.pow(Math.sin(b) / boxRy,2);
const B2=2*h0*Math.sin(b) / (boxRy*boxRy);
const C=(h0*h0) / (boxRy*boxRy)-1;
const t=(-B2+Math.sqrt(B2*B2-4*A*C)) / (2*A);
const rT=Math.max(0.12,obHalf-zo);
const rib=new THREE.Mesh(
new THREE.BoxGeometry(D*0.020,t*0.92,rT),mats.woodPale||iron);
rib.position.set(Math.cos(b)*t*0.5,h0+Math.sin(b)*t*0.5,bw / 2+rT / 2);
rib.rotation.z=b-Math.PI / 2;
bg.add(tag(rib,'paddlebox','Paddle-box rib',
'The face fans from its base because it must: a large thin panel taking the water a wheel throws at it is stiffened most cheaply by ribs running out from the centre. That it also looks well is why owners lettered and gilded it.'));
}
for(let i=1;i<7;i++){
const a=th0+(Math.PI-2*th0)*(i / 7);
const sl=new THREE.Mesh(new THREE.BoxGeometry(D*0.035,B*0.012,bw*0.96),iron);
sl.position.set(Math.cos(a)*boxRx*1.004,Math.sin(a)*boxRy*1.004,0);
sl.rotation.z=a;
bg.add(tag(sl,'paddlebox','Paddle-box vent',
'Slatted so the wheel does not compress the air in its own housing at every revolution.'));
}
group.add(bg);
}
}
const CAP_CLEAR_SKIP=new Set(['capstan','deck','planking','frames','keel','waterway','wale','rail']);
const CAP_CLEAR_ROPE= /stay|shroud|sheet|brace|halyard|lift|tack|bowline|clew|bunt|fall|rope|coil|ratline|lanyard|jeer|tye|rigging|line|vang|pendant|tackle|guy/i;
function capPartOf(o){let e=o;while(e&&!(e.userData&&e.userData.part))e=e.parent;return e?e.userData.part:null;}
function capObstacles(roots,inv,keep){
const out=[];
const P=new THREE.Vector3(),M=new THREE.Matrix4();
for(const root of roots)root.traverse(o=>{
if(!o.isMesh)return;
const pt=capPartOf(o);
if(!pt||!keep(pt,o))return;
M.multiplyMatrices(inv,o.matrixWorld);
const A=o.geometry.attributes.position,I=o.geometry.index;
const W=new Float32Array(A.count*3);
let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,zA=1e9,zP=0;
for(let i=0;i<A.count;i++){
P.fromBufferAttribute(A,i).applyMatrix4(M);
W[3*i]=P.x;W[3*i+1]=P.y;W[3*i+2]=P.z;
x0=Math.min(x0,P.x);x1=Math.max(x1,P.x);y0=Math.min(y0,P.y);y1=Math.max(y1,P.y);
zA=Math.min(zA,Math.abs(P.z));zP|=P.z<0?1:2;
}
if(zP===3)zA=0;
out.push({key:pt.key+'/'+pt.name,W,I,n:A.count,x0,x1,y0,y1,zA,grat:pt.key==='grating'});
});
return out;
}
function capSweepHit(obs,cx,B){
const{rD,rB,yFoot,yTop,b0,b1}=B;
const yLo=Math.min(yFoot-0.1,b0-0.05),yHi=Math.max(yTop,b1+0.05);
const seg=(ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz;
const t=L2>0?Math.max(0,Math.min(1,((cx-ax)*dx-az*dz) / L2)):0;
return Math.hypot(ax+t*dx-cx,az+t*dz);};
for(const o of obs){
if(o.x1<cx-rB-0.3||o.x0>cx+rB+0.3||o.y1<yLo||o.y0>yHi||o.zA>rB)continue;
const W=o.W,rDo=o.grat?rD+0.3:rD;
const yD0=o.grat?yFoot-0.1:yFoot+0.05;
const cuts=[[(b0+b1) / 2,rB],[yFoot+0.15,rDo],[(yFoot+yTop) / 2,rDo],[yTop-0.05,rDo]];
if(o.grat)cuts.push([(o.y0+o.y1) / 2,rDo]);
for(let i=0;i<o.n;i++){
const x=W[3*i],y=W[3*i+1],z=W[3*i+2],r=Math.hypot(x-cx,z);
if((r<rDo&&y>yD0&&y<yTop)||(r<rB&&y>b0-0.05&&y<b1+0.05))return o.key;
}
const I=o.I,nT=I?I.count / 3:o.n / 3;
for(let t=0;t<nT;t++){
const ia=I?I.getX(3*t):3*t,ib=I?I.getX(3*t+1):3*t+1,ic=I?I.getX(3*t+2):3*t+2;
const V=[ia,ib,ic];
for(const[yc,rc]of cuts){
const pts=[];
for(let e=0;e<3;e++){const a=V[e],b=V[(e+1)%3];
const ay=W[3*a+1],by=W[3*b+1];
if((ay-yc)*(by-yc)<0){const f=(yc-ay) / (by-ay);
pts.push([W[3*a]+f*(W[3*b]-W[3*a]),W[3*a+2]+f*(W[3*b+2]-W[3*a+2])]);}}
if(pts.length===2&&seg(pts[0][0],pts[0][1],pts[1][0],pts[1][1])<rc)return o.key;
}
}
}
return null;
}
function seatBoat(S,H,group,mats,hatches){
const bm=group.children.find(o=>o.userData.boatSeat);if(!bm)return;
for(const o of group.children.filter(o=>o.userData.boatSkid||o.userData.skidChock))group.remove(o);
const wood=mats.woodDark,B=S.beam,{skids,boomed,keelLow,xB,bl,uDeck}=bm.userData.boatSeat,sw=B*0.030*(boomed?1.4:1);
const tops=[],Q=skids.map(q0=>({ ...q0}));
if(!boomed)for(const h of hatches){
const rx=h.l / 2+h.K.headT,ln=hatchLine(S,H,h.x,rx);
if(Math.abs(h.x-xB)>rx+bl / 2)continue;
tops.push(ln.y0+Math.abs(ln.m)*rx+h.K.coamH);
for(const q of Q)if(Math.abs(q.x-h.x)<rx+sw / 2+0.03){
q.over=ln.y0+ln.m*(q.x-h.x)+Math.abs(ln.m)*sw / 2+h.K.coamH+0.02;
q.half=Math.max(q.half,h.w / 2+h.K.coamT+0.25);
const uq=uDeck(q.x);q.foot=H.deck(uq)+deckCamberAt(S,H,uq,q.half);
}
}
const skidTop=Math.max(...Q.map(q=>q.over?q.over+0.14:q.crown+(boomed?Math.max(0.22,B*0.018):0.18)), ...tops.map(y=>y+0.05));
bm.position.y=skidTop+keelLow;bm.userData.skidBoat.overHatch=tops.length>0;
for(const q of Q){
const y0=q.over||q.foot;
const box=(h,yc,w,z,f)=>{
const m=new THREE.Mesh(new THREE.BoxGeometry(sw,h,w),wood);m.position.set(q.x,yc,z);m.userData[f]=true;
group.add(boomed?tag(m,'boat','Skid beam','A beam laid across the waist from one rail to the other. The ship\'s boat rides on two of them, over the deck where the jeer capstan is worked.')
:tag(m,'boat','Boat skids'));
};
box(skidTop-y0,(skidTop+y0) / 2,2*q.half,0,'boatSkid');
if(q.over)for(const e of[-1,1])box(y0+0.04-q.foot,(y0+0.04+q.foot) / 2,0.18,e*(q.half-0.09),'skidChock');
}
}
const STEEL_HATCHES=[
[20.5,[5.5,4.667],[4.167,4],[2.833,4]],[25,[5.5,4.667],[4.167,4],[2.833,4]],
[27.5,[7.333,5.333],[4.5,4.333],[4.5,4.333]],[32,[7.333,5.333],[4.5,4.333],[4.5,4.333]],
[36,[7,5.5],[4.5,4.333],[4.5,4.333]],[42,[7,5.5],[4.5,4.333],[4.5,4.333]]];
const FT=0.3048;
function hatchClass(S){
const T=STEEL_HATCHES,bf=S.beam / FT,k=Math.min(1,bf / T[0][0]);
let i=0;while(i<T.length-2&&bf>T[i+1][0])i++;
const f=Math.max(0,Math.min(1,(bf-T[i][0]) / (T[i+1][0]-T[i][0])));
const g=c=>[0,1].map(j=>(T[i][c][j]+(T[i+1][c][j]-T[i][c][j])*f)*FT*k);
const R=S.hatchways||{},bar=R.barM||[0.0635,0.0635],C=R.coamingM;
const K={bar:bar[0],open:bar[1],k,coamH:C?C.above:0.33*k,coamT:C?C.thick:0.11*k,headT:C?C.headLedge:0.09*k};
const l=S.lwl*0.055,late=S.year>1850||R.count;
return{K,main:late?[l,l*0.727]:g(1),fore:late?[l,l*0.727]:g(2),after:late?[l,l*0.727]:g(3)};
}
function hatchRows(S,H){
const R=S.hatchways;if(!R||!R.list)return[];
const K=hatchClass(S).K,mx=S.masts.map(m=>(m.at-0.5)*S.lwl+H.rake(m.at)).sort((a,b)=>a-b);
return R.list.map(r=>{
const x0=r.foreAbaftForeM!=null?mx[0]+r.foreAbaftForeM:r.foreAbaftMainM!=null?mx[1]+r.foreAbaftMainM:mx[1]-r.aftAforeMainM-r.lenM;
let x=x0+r.lenM / 2;
for(const c of capstanStations(S))if(!c.classStation){
const cx=(c.u-0.5)*S.lwl,d=r.lenM / 2+K.headT+c.D / 2+0.3;
if(Math.abs(x-cx)<d)x=cx+(x>=cx?1:-1)*(d+0.02);}
return{name:r.name,x,l:r.lenM,w:r.widM,K,movedM:x-x0-r.lenM / 2};
});
}
function buildGrating(S,H,mats,h){
const wood=mats.woodDark,pale=mats.woodPale||mats.woodDark,K=h.K,{x,l,w}=h,gg=new THREE.Group();
const hatchVoid=new THREE.MeshStandardMaterial({color:0x0b0906,roughness:1.0});
const hx=l / 2,hz=w / 2,line=h.line||hatchLine(S,H,x,hx+K.headT);
const ramp=p=>[p[0],p[1]+line.y0+line.m*(p[0]-x),p[2]];
const quadInto=(acc, ...q)=>{
const[p1,p2,p3,p4]=q.map(ramp),b=acc.pos.length / 3;
acc.pos.push(...p1, ...p2, ...p3, ...p4);
const ux=p2[0]-p1[0],uy=p2[1]-p1[1],uz=p2[2]-p1[2];
const vx=p4[0]-p1[0],vy=p4[1]-p1[1],vz=p4[2]-p1[2];
const n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];
const m=Math.hypot(n[0],n[1],n[2])||1;
for(let k=0;k<4;k++)acc.nrm.push(n[0] / m,n[1] / m,n[2] / m);
acc.idx.push(b,b+1,b+2,b,b+2,b+3);
};
const accMesh=(acc,mat,name)=>{
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute(acc.pos,3));
g.setAttribute('normal',new THREE.Float32BufferAttribute(acc.nrm,3));
g.setIndex(acc.idx);
const o=new THREE.Mesh(g,mat);o.name=name;gg.add(o);
};
const none=()=>({pos:[],nrm:[],idx:[]});
const BAR=K.bar,PITCH=K.bar+K.open,yT=K.coamH-0.01,yB=yT-Math.min(0.076,K.coamH*0.8);
const nx=Math.max(2,Math.round((l-BAR) / PITCH)),nz=Math.max(2,Math.round((w-BAR) / PITCH));
const px=(l-BAR) / nx,pz=(w-BAR) / nz;
const X0=x-hx,Z0=-hz,A=none();
const topQ=(x0,x1,z0,z1)=>quadInto(A,[x0,yT,z0],[x0,yT,z1],[x1,yT,z1],[x1,yT,z0]);
for(let j=0;j<=nz;j++)topQ(X0,X0+l,Z0+j*pz,Z0+j*pz+BAR);
for(let j=0;j<nz;j++){
const za=Z0+j*pz+BAR,zb=Z0+(j+1)*pz;
for(let k=0;k<=nx;k++)topQ(X0+k*px,X0+k*px+BAR,za,zb);
for(let k=0;k<nx;k++){
const xa=X0+k*px+BAR,xb=X0+(k+1)*px;
quadInto(A,[xa,yB,za],[xa,yT,za],[xa,yT,zb],[xa,yB,zb]);
quadInto(A,[xb,yB,zb],[xb,yT,zb],[xb,yT,za],[xb,yB,za]);
quadInto(A,[xb,yB,za],[xb,yT,za],[xa,yT,za],[xa,yB,za]);
quadInto(A,[xa,yB,zb],[xa,yT,zb],[xb,yT,zb],[xb,yB,zb]);
}
}
if(h.open)A.idx.length=0;
else accMesh(A,wood,'hatch-board');
const C=none(),foot=line.drop(hz+K.coamT)-0.06,e=Math.min(0.02,K.coamT*0.25);
const sect=[[1,foot],[1,K.coamH-e],[1-e / K.coamT,K.coamH],[0,K.coamH],[0,yB-0.01]];
for(let i=0;i<sect.length-1;i++)for(const sg of[1,-1]){
const[[d1,h1],[d2,h2]]=[sect[i],sect[i+1]],a=d=>hx+d*K.headT,c=d=>hz+d*K.coamT;
{const A1=[x+sg*a(d1),h1,-c(d1)],B1=[x+sg*a(d1),h1,c(d1)],A2=[x+sg*a(d2),h2,-c(d2)],B2=[x+sg*a(d2),h2,c(d2)];
if(sg>0)quadInto(C,B1,A1,A2,B2);else quadInto(C,A1,B1,B2,A2);}
{const A1=[x-a(d1),h1,sg*c(d1)],B1=[x+a(d1),h1,sg*c(d1)],A2=[x-a(d2),h2,sg*c(d2)],B2=[x+a(d2),h2,sg*c(d2)];
if(sg>0)quadInto(C,A1,B1,B2,A2);else quadInto(C,B1,A1,A2,B2);}
}
accMesh(C,pale,'hatch-coaming');
const V=none();
quadInto(V,[X0,yB+0.004,Z0],[X0,yB+0.004,Z0+w],[X0+l,yB+0.004,Z0+w],[X0+l,yB+0.004,Z0]);
accMesh(V,hatchVoid,'hatch-void');
if(h.line){gg.userData.deckWay={name:h.name,x:+x.toFixed(4),l,w};return gg;}
gg.userData.hatch={name:h.name,x:+x.toFixed(4),l,w,coamH:K.coamH,coamT:K.coamT,headT:K.headT,from:h.from};
return tag(gg,'grating',h.name,h.what);
}
function hatchLine(S,H,x,r){
const L=S.lwl,uD=X=>{let a=0,b=1;for(let i=0;i<30;i++){const m=(a+b) / 2;if((m-0.5)*L+H.rake(m)<X)a=m;else b=m;}return(a+b) / 2;};
const crown=X=>{const u=uD(X);return H.deck(u)+deckCamberAt(S,H,u,0);};
const ya=crown(x-r),yb=crown(x+r),m=(yb-ya) / (2*r),y0=(ya+yb) / 2;
let bad=0;for(let k=-3;k<=3;k++)bad=Math.max(bad,Math.abs(crown(x+r*k / 4)-y0-m*r*k / 4));
const half=Math.min(...[-r,0,r].map(d=>Math.abs(deckEdge(S,H,uD(x+d))[2])));
const u=uD(x),drop=z=>Math.min(...[-r,0,r].map(d=>{const q=uD(x+d);return deckCamberAt(S,H,q,z)-deckCamberAt(S,H,q,0);}))-bad;
return{y0,m,bad,half,u,drop};
}
const HATCH_SKIP=new Set(['capstan','deck','planking','frames','keel','waterway','wale','rail','grating','sail','yard','boom','gaff','sprit','crossbeam','oar']);
function seatHatches(S,group,mats){
const H=hullSurface(S),L=S.lwl,Z=hatchClass(S),R=S.hatchways||{},P=new THREE.Vector3(),M=new THREE.Matrix4();
group.updateMatrixWorld(true);
const inv=new THREE.Matrix4().copy(group.matrixWorld).invert(),cut=[];
const tris=[];
for(const o of capObstacles([group],inv,pt=>!HATCH_SKIP.has(pt.key)&&!CAP_CLEAR_ROPE.test(pt.key))){
const boat= /^boat\/(Ship's boat|Boat skids|Skid beam)/.test(o.key);
const I=o.I,n=I?I.count:o.n,v=[0,1,2].map(()=>new THREE.Vector3());
for(let i=0;i<n;i+=3){
for(let j=0;j<3;j++)v[j].fromArray(o.W,3*(I?I.getX(i+j):i+j));
if(Math.min(...v.map(q=>Math.abs(q.z)))>3.5&&v[0].z*v[1].z>0&&v[0].z*v[2].z>0)continue;
tris.push({boat,t:new THREE.Triangle(v[0].clone(),v[1].clone(),v[2].clone()),key:o.key,x0:Math.min(...v.map(q=>q.x)),x1:Math.max(...v.map(q=>q.x))});
}
}
const caps=group.children.filter(o=>o.userData.capstanStation&&(R.capstanFirst||!o.userData.capstanStation.classStation)).map(o=>({x:o.position.x,r:o.userData.capstanStation.drumDiaM / 2+0.3}));
const bx=new THREE.Box3();
const why=(h,under)=>{
const rx=h.l / 2+h.K.headT,rz=h.w / 2+h.K.coamT,ln=hatchLine(S,H,h.x,rx);
if(ln.bad>0.03||Math.abs(ln.m)>0.12)return'step/a step in the deck';
if(rz>ln.half*0.8)return'side/the ship\'s side';
for(const c of caps)if(Math.abs(h.x-c.x)<rx+c.r)return'capstan/the capstan';
for(const q of cut)if(Math.abs(h.x-q.x)<rx+q.l / 2+q.K.headT+0.4)return'grating/the next hatch';
const c=h.K.k*0.15,tilt=Math.abs(ln.m)*rx;
bx.min.set(h.x-rx-c,ln.y0+ln.drop(rz)-tilt+0.05,-rz-c);bx.max.set(h.x+rx+c,ln.y0+tilt+h.K.coamH+0.5,rz+c);
for(const q of tris)if(!(q.boat&&(under|| /^(Main|Cargo)/.test(h.name)))&&q.x1>bx.min.x&&q.x0<bx.max.x&&bx.intersectsTriangle(q.t))return q.key;
return null;
};
const size=(h)=>` It is ${h.l.toFixed(1)} m fore and aft and ${h.w.toFixed(1)} m across.`;
const add=(h,from,txt)=>{h.from=from;h.what=PARTS.grating.what+size(h)+txt;cut.push(h);group.add(buildGrating(S,H,mats,h));};
if(R.list){for(const h of hatchRows(S,H))add(h,'record',R.card||'');seatBoat(S,H,group,mats,cut);return;}
const lost=[],mx=(S.masts||[]).map(m=>(m.at-0.5)*L+H.rake(m.at)).sort((a,b)=>a-b);
const want=R.count?mx.slice(0,-1).map((a,i)=>({name:'Cargo hatch '+(i+1),x:(a+mx[i+1]) / 2,lo:a,hi:mx[i+1],s:Z.main}))
:[['Fore hatch',0.30,Z.fore],['Main hatch',0.50,Z.main],['After hatch',0.70,Z.after]].map(([name,u,s])=>({name,x:(u-0.5)*L,lo:-0.36*L,hi:0.38*L,s}));
for(const q of want){
let first=null,hit=null;
for(const under of[false,true])for(let k=0;k<=120&&!hit;k++)for(const sg of k?[1,-1]:[1]){
const h={name:q.name,x:q.x+sg*k*0.2,l:q.s[0],w:q.s[1],K:Z.K};
if(h.x<q.lo||h.x>q.hi||k*0.2>0.2*L)continue;
const y=why(h,under);if(!k&&!under)first=y;
if(!y){hit=h;break;}
}
if(hit)add(hit,'class',R.card||(S.year>1850?' Its size is a class figure and no plate of it has been read.'
:' The size is what Steel\'s table of 1805 gives a ship of her breadth'+(S.year>1700?'.':', carried to a ship of another time or place: no source on disk gives hers.')+' No plate has been read for where it stood.'));
else lost.push({name:q.name,u:+(0.5+q.x / L).toFixed(3),blockedBy:first});
}
seatBoat(S,H,group,mats,cut);
if(lost.length)group.userData.hatchUnseated=lost;
}
function deckWorksLayout(S,H){
const D=S.deckWorks,L=S.lwl,xAt=u=>(u-0.5)*L+H.rake(u),isl=n=>S.islands.list.find(i=>i.name===n);
const uAtX=x=>{let a=0,b=1;for(let i=0;i<40;i++){const m=(a+b) / 2;if(xAt(m)<x)a=m;else b=m;}return(a+b) / 2;};
const F=isl('Forecastle'),Q=isl('Quarterdeck'),xF=xAt(F.u[1]),xQ=xAt(Q.u[0]),ms=S.masts.map(m=>m.at).sort((a,b)=>a-b).map(xAt);
const deckY=x=>{const u=uAtX(x);return H.islandDeck(u);};
const lineAt=(x,r)=>{const a=deckY(x-r),b=deckY(x+r);return{y0:(a+b) / 2,m:(b-a) / (2*r),bad:0,half:9,u:uAtX(x),drop:()=>0};};
const cap=capstanStations(S).find(c=> /^Main/.test(c.name)),xC=(cap.u-0.5)*L;
const W=D.quarterLadder,G=D.quarterGratings,BB=D.braceBitts,out={xF,xQ,deckY,lineAt,uAtX,xAt};
out.ladder={l:W.lenM,w:W.widM,x:xC-D.capstanPartnersM / 2-D.coaming.headM-W.lenM / 2};
out.bitts={x:ms[1]+BB.abaftMastM,z:BB.halfSpreadM};
const pitch=G.deckLenM / (G.beams-1),open=pitch-G.beamSidedM,xLim=out.bitts.x+BB.headM / 2+BB.crossBroadM+0.05;
out.gratings=[];
for(let k=0;k<G.spaces;k++){const x=out.ladder.x-W.lenM / 2-G.beamSidedM-open / 2-k*pitch;
if(x-open / 2-D.coaming.headM>xLim)out.gratings.push({l:open,w:G.widM,x});}
const Y=D.galley,fp=Y.deckLenM / (Y.beams-1),fo=fp-Y.beamSidedM;
out.funnel={x:ms[0]+(xF-ms[0])*Y.atFrac};
out.steam=[-1,1].map(sg=>({l:fo,w:Y.gratingWidM,x:out.funnel.x+sg*(Y.funnelClearM / 2+Y.funnelThickM+Y.coamM[0]+0.04+fo / 2)}));
out.foreLadder={l:D.foreLadder.lenM,w:D.foreLadder.widM,x:ms[0]-D.foreLadder.aforeMastM};
out.belfry={x:xF-D.breasts.Forecastle.beamSidedM-D.belfry.broadM / 2};
return out;
}
function buildDeckWorks(S,group,mats){
const H=hullSurface(S),D=S.deckWorks,Y=deckWorksLayout(S,H),P=D.plankM,{deckY}=Y;
const oak=new THREE.MeshStandardMaterial({color:0x7a5c3a,roughness:0.78}),iron=new THREE.MeshStandardMaterial({color:0x23221f,roughness:0.72,metalness:0.25});
const brass=new THREE.MeshStandardMaterial({color:0xa98544,roughness:0.42,metalness:0.75});
const acc=()=>{const p=[],n=[],ix=[];
return{box(x0,x1,y0,y1,z0,z1){
const c=[[x0,x1],[y0,y1],[z0,z1]];
for(let a=0;a<3;a++)for(const s of[0,1]){const b=(a+1)%3,d=(a+2)%3,k=p.length / 3;
for(const[i,j]of[[0,0],[1,0],[1,1],[0,1]]){const v=[];v[a]=c[a][s];v[b]=c[b][i];v[d]=c[d][j];p.push(...v);const q=[0,0,0];q[a]=s?1:-1;n.push(...q);}
if(s)ix.push(k,k+1,k+2,k,k+2,k+3);else ix.push(k,k+2,k+1,k,k+3,k+2);}},
mesh(mat,name){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);
const m=new THREE.Mesh(g,mat);m.name=name;return m;}};};
const put=(o,key,name,txt,rec)=>{const g=new THREE.Group();for(const m of o)g.add(m);if(rec)g.userData.deckWork=rec;group.add(tag(g,key,name,PARTS[key].what+' '+txt));return g;};
const m2=v=>v.toFixed(2);
for(const[name,aft]of[['Forecastle',true],['Quarterdeck',false]]){
const R=D.breasts[name],xe=aft?Y.xF:Y.xQ,sg=aft?-1:1,ue=Y.uAtX(xe),hb=Math.abs(surfacePoint(S,H,ue,1)[2]),A=acc(),B=acc();
const yD=deckY(xe+sg*1e-4),X=(a,b)=>[Math.min(xe+sg*a,xe+sg*b),Math.max(xe+sg*a,xe+sg*b)];
B.box(...X(0.01,R.beamSidedM),yD-P-R.beamDeepM,yD-P,-hb+0.06,hb-0.06);
B.box(...X(-0.02,0.06),yD-P,yD-0.004,-hb+0.06,hb-0.06);
const mid=R.beamSidedM / 2,hz=hb-0.16,gap=aft?D.belfry.clearM / 2+D.belfry.thickM:0;
const zs=[];const n=R.stanchions;
for(let i=0;i<n;i++){const z=-hz+2*hz*i / (n-1);if(Math.abs(z)>gap+0.3||!gap)zs.push(z);}
if(gap)zs.push(-gap-0.09,gap+0.09);
const spans=gap?[[-hz-0.1,-gap-0.004],[gap+0.004,hz+0.1]]:[[-hz-0.1,hz+0.1]];
for(const z of zs){const q=R.headM / 2,h=R.heelM / 2;
const yTop=R.headOverBeamM?yD-P+R.headOverBeamM:yD-P+R.railTopOverBeamM-R.railThickM;
A.box(xe+sg*mid-q,xe+sg*mid+q,yD,yTop,z-q,z+q);
if(h>q)A.box(xe+sg*mid-h,xe+sg*mid+h,yD,yD+0.18,z-h,z+h);}
const rail=(under,t,w)=>{for(const[a,b]of spans)A.box(xe+sg*mid-w / 2,xe+sg*mid+w / 2,yD-P+under,yD-P+under+t,a,b);};
if(R.headOverBeamM)rail(R.railUnderOverBeamM,R.railThickM,R.railBroadM);
else{rail(R.railTopOverBeamM-R.railThickM,R.railThickM,R.railBroadM);rail(R.lowerTopOverBeamM-R.railThickM,R.railThickM,R.lowerBroadM);}
put([A.mesh(oak,'breast-rail'),B.mesh(oak,'breast-beam')],'breastwork',name+' breast rail',
R.headOverBeamM?`Its rail is ${m2(R.railUnderOverBeamM + R.railThickM - P)} m over the deck and the heads of its stanchions stand ${m2(R.headOverBeamM - P)} m over it. Ropes were made fast to the heads. The sizes are Steel's for a 74 (1805). How many stanchions there were is a class figure.`
:`Its upper rail is ${m2(R.railTopOverBeamM - P)} m over the deck and its lower rail ${m2(R.lowerTopOverBeamM - P)} m. The sizes are Steel's for a 74 (1805). How many stanchions there were, and the rails' breadth, are class figures.`,
{kind:'breast',name,x:xe,yD});
}
{const R=D.belfry,x=Y.belfry.x,yD=deckY(x),A=acc(),z0=R.clearM / 2,yT=yD-P+R.overBeamM,b=R.broadM / 2;
for(const s of[-1,1])A.box(x-b,x+b,yD-0.02,yT,Math.min(s*z0,s*(z0+R.thickM)),Math.max(s*z0,s*(z0+R.thickM)));
A.box(x-b-0.04,x+b+0.04,yT,yT+R.topM,-z0-R.thickM-0.06,z0+R.thickM+0.06);
const r=R.bellDiaM / 2,pr=[[0.02,0],[0.30,0],[0.48,-0.10],[0.55,-0.38],[0.62,-0.85],[0.78,-1.25],[1,-1.55],[0.92,-1.58]].map(([a,y])=>new THREE.Vector2(a*r,y*r));
const bell=new THREE.Mesh(new THREE.LatheGeometry(pr.reverse(),24),brass);bell.position.set(x,yT-0.07,0);bell.name='bell';
const C=acc();C.box(x-0.03,x+0.03,yT-0.08,yT-0.005,-z0-0.01,z0+0.01);C.box(x-0.015,x+0.015,yT-0.07-1.7*r,yT-0.07,-0.015,0.015);
put([A.mesh(oak,'belfry-frame'),bell,C.mesh(iron,'belfry-iron')],'belfry','Belfry',
`Its two stanchions are ${m2(R.broadM)} m broad and stand ${m2(R.overBeamM - P)} m over the deck, ${m2(R.clearM)} m apart (Steel, 1805). The bell's size is a class figure.`,{kind:'belfry',x,yD});}
const K=(c,up)=>({bar:D.gratingBarM[0],open:D.gratingBarM[1],k:1,coamH:up,coamT:c[0],headT:c[1]});
const up=D.coaming.deepM-D.coaming.scoredM-P,KQ=K([D.coaming.broadM,D.coaming.headM],up);
const way=(q,k,open,name)=>buildGrating(S,H,mats,{name,x:q.x,l:q.l,w:q.w,K:k,open,line:Y.lineAt(q.x,q.l / 2+k.headT)});
const railing=(q,k,N)=>{const A=acc(),ln=Y.lineAt(q.x,q.l / 2+k.headT),n=N.newelM / 2,t=N.railM,hx=q.l / 2+k.headT / 2,hz=q.w / 2+k.coamT / 2,yc=ln.y0+k.coamH;
for(const sx of[-1,1])for(const sz of[-1,1])A.box(q.x+sx*hx-n,q.x+sx*hx+n,yc-0.02,ln.y0+N.headM,sz*hz-n,sz*hz+n);
for(const top of[N.upperTopM,k.coamH+N.lowerOverCoamM]){
for(const sz of[-1,1])A.box(q.x-hx,q.x+hx,ln.y0+top-t,ln.y0+top,sz*hz-t / 2,sz*hz+t / 2);
A.box(q.x-hx-t / 2,q.x-hx+t / 2,ln.y0+top-t,ln.y0+top,-hz,hz);}
return A.mesh(oak,'way-rail');};
const gr=Y.gratings.map(q=>way(q,KQ,false,'Quarterdeck grating'));
put([way(Y.ladder,KQ,true,'Quarterdeck ladderway'),railing(Y.ladder,KQ,D.ladderRail)],'deckWay','Quarterdeck ladderway',
`It is ${m2(Y.ladder.l)} m fore and aft and ${m2(Y.ladder.w)} m across, just before the main capstan's room, with a rail round three sides of it (Steel, 1805). The ladder inside it is not drawn.`,{kind:'ladder'});
if(gr.length)put(gr,'deckGrating','Quarterdeck gratings',`Steel's text opens the four beam spaces before the ladderway with gratings. ${gr.length === 4 ? 'All four are' : ['', 'One', 'Two', 'Three'][gr.length] + ' of them ' + (gr.length > 1 ? 'are' : 'is')} drawn${gr.length === 4 ? '' : ', because the brace bitts stand where the rest would be'}.`,{kind:'gratings',n:gr.length});
const KF=K([D.galley.coamM[0],D.galley.coamM[0]],D.galley.coamM[1]-0.0254-P);
put(Y.steam.map(q=>way(q,KF,false,'Steam grating')),'deckGrating','Steam gratings','They stand over the galley, one before and one abaft its funnel, and let the steam of the coppers out (Steel, 1805).',{kind:'steam'});
put([way(Y.foreLadder,KF,true,'Forecastle ladderway')],'deckWay','Forecastle ladderway',`It is ${m2(Y.foreLadder.l)} m fore and aft and ${m2(Y.foreLadder.w)} m across, before the fore mast, and leads down to the beakhead (Steel, 1805). The ladder inside it is not drawn.`,{kind:'foreLadder'});
{const R=D.galley,x=Y.funnel.x,yD=deckY(x),A=acc(),c=R.funnelClearM / 2,o=c+R.funnelThickM,yT=H.deck(Y.uAtX(x))+R.funnelTopOverUpperM;
for(const s of[-1,1]){A.box(x-o,x+o,yD-0.02,yT,Math.min(s*c,s*o),Math.max(s*c,s*o));A.box(Math.min(x+s*c,x+s*o),Math.max(x+s*c,x+s*o),yD-0.02,yT,-c,c);}
const V=acc(),f=R.flueM / 2;V.box(x-c,x+c,yD+0.004,yD+0.01,-c,c);V.box(x-f,x+f,yD+0.01,yD+R.flueHighM,-f,f);V.box(x-f-0.06,x+f+0.06,yD+R.flueHighM,yD+R.flueHighM+0.05,-f-0.06,f+0.06);
put([A.mesh(oak,'funnel-coaming'),V.mesh(iron,'funnel-flue')],'galleyFunnel','Galley funnel',
`It comes up through a coaming ${m2(R.funnelClearM)} m square, whose top Steel (1805) puts ${m2(R.funnelTopOverUpperM)} m over the upper deck. The funnel's own size and height are class figures.`,{kind:'funnel',x,yD,yT});}
{const R=D.braceBitts,{x,z}=Y.bitts,yD=deckY(x),A=acc(),h=R.headM / 2,w=R.heelAthwartM / 2,cT=yD+R.crossTopM,cL=z+w+R.crossEndsM;
for(const s of[-1,1]){A.box(x-h,x+h,yD-0.02,cT,s*z-w,s*z+w);A.box(x-h,x+h,cT,yD+R.overDeckM,s*z-h,s*z+h);}
A.box(x+h-R.scoredM,x+h-R.scoredM+R.crossBroadM,cT-R.crossDeepM,cT+0.002,-cL,cL);
put([A.mesh(oak,'brace-bitts')],'braceBitts','Brace bitts',`The posts stand ${m2(R.overDeckM)} m over the deck, and the top of the cross-piece ${m2(R.crossTopM)} m (Steel, 1805). How far apart the posts stand is a class figure.`,{kind:'bitts',x,yD});}
}
function mastBittsLayout(S,H,mi,x){
const L=S.lwl,R=S.mastBitts.masts[mi],u0=S.masts[mi].at,under=R.deck==='upper',yWork=H.islandDeck(u0);
const pairs=[-1,1].map(sg=>{
const px=x+sg*(sg<0?R.foreM:R.aftM),up=u0+sg*(sg<0?R.foreM:R.aftM) / L;
const zPost=R.clearM / 2+R.squareM / 2,yDeck=under?H.deck(up):H.islandDeck(up),camber=under?deckCamberAt(S,H,up,zPost):0;
return{sg,x:px,zPost,half:R.clearM / 2+R.squareM+R.crossEndsM,yDeck,camber,yTop:yDeck+camber+R.crossTopM,
yHead:under?yWork-S.deckWorks.plankM-0.01:yDeck+R.headM,
xCross:px+sg*(R.squareM / 2-R.scoredM+R.crossBroadM / 2)};});
return{R,x,yWork,pairs,zScuttle:R.scuttle?R.scuttle.zM:0};
}
function buildMastBitts(S,group,fr,K){
const M=fr.bitts,R=M.R,pos=[],idx=[],pp=[],pi=[],box=(a,x0,x1,y0,y1,z0,z1)=>K.pushBoxTo(a[0],a[1],(x0+x1) / 2,(y0+y1) / 2,(z0+z1) / 2,x1-x0,y1-y0,z1-z0);
const T=[pos,idx],h=R.squareM / 2,m2=v=>v.toFixed(2),head=R.headM;
for(const P of M.pairs){
for(const s of[-1,1])box(T,P.x-h,P.x+h,P.yDeck-0.03,P.yHead,s*P.zPost-h,s*P.zPost+h);
box(T,P.xCross-R.crossBroadM / 2,P.xCross+R.crossBroadM / 2,P.yTop-R.crossDeepM,P.yTop,-P.half,P.half);
}
const iron=new THREE.MeshStandardMaterial({color:0x23221f,roughness:0.6,metalness:0.35});
for(const p of fr.pins)box([pp,pi],p[0]-K.pinS / 2,p[0]+K.pinS / 2,p[1]-K.pinH / 2,p[1]+K.pinH / 2,p[2]-K.pinS / 2,p[2]+K.pinS / 2);
const tm=new THREE.Mesh(K.mkG(pos,idx),K.wood),pm=new THREE.Mesh(K.mkG(pp,pi),iron);
tm.userData.mastBitts={mast:fr.mast};pm.userData.mastBitts={mast:fr.mast};pm.userData.pins=fr.pins.slice();tm.name='mast-bitts';
group.add(tag(tm,'mastBitts','Bitts of mast '+fr.mast,PARTS.mastBitts.what+` These are ${m2(R.squareM)} m square, and the top of each cross-piece is ${m2(R.crossTopM)} m over the deck. `
+(head?`Their heads stand ${m2(head)} m over the deck. `:'They stand on the upper deck, and their heads are let into the beams of the quarterdeck. ')
+'The sizes are Steel\'s for a 74 (1805)'+(R.classNote?'; '+R.classNote:'')+'.'));
group.add(tag(pm,'mastBitts','Bitt pins',`${fr.pins.length} iron pins through the cross-pieces. Steel (1805) says that iron pins were driven through the bitts for making ropes fast. How many there were is a class figure.`));
if(R.scuttle){const g=new THREE.Group(),Cs=R.scuttle,H=hullSurface(S),uq=fr.u;
const line={y0:M.yWork,m:(H.islandDeck(uq+0.5 / S.lwl)-H.islandDeck(uq-0.5 / S.lwl)),bad:0,half:9,u:uq,drop:()=>0};
for(const s of[-1,1]){const q=buildGrating(S,H,K.mats,{name:'Scuttle',x:M.x,l:Cs.lenM,w:Cs.widM,K:{bar:0.07,open:0.06,k:1,coamH:Cs.coamHM,coamT:0.08,headT:0.08},open:true,line});q.position.z=s*M.zScuttle;g.add(q);}
g.name='mast-scuttles';group.add(tag(g,'mastScuttle',null,PARTS.mastScuttle.what+' The ropes that belay to the main bitts, on the deck below, go down through them in this model; Steel does not say where those ropes passed the quarterdeck. Their size is a class figure.'));}
}
function seatClassCapstans(S,group,mats){
const caps=group.children.filter(o=>o.userData.capstanStation&&o.userData.capstanStation.classStation);
if(!caps.length)return;
const H=hullSurface(S),L=S.lwl;
group.updateMatrixWorld(true);
const inv=new THREE.Matrix4().copy(group.matrixWorld).invert();
const saved={};
for(const k of Object.keys(S))if(k.startsWith('__'))saved[k]=S[k];
const tmp=new THREE.Group();
try{buildRig(S,tmp,mats,false,false);}catch(e){ }
for(const k of Object.keys(S))if(k.startsWith('__')&&!(k in saved))delete S[k];
Object.assign(S,saved);
tmp.updateMatrixWorld(true);
const invT=new THREE.Matrix4().copy(tmp.matrixWorld).invert();
for(const cg of caps){
const st=cg.userData.capstanStation,u0=st.u;
const others=capObstacles([group],inv,(pt,o)=>{
let e=o;while(e&&e!==cg)e=e.parent;
return!e&&pt.key!=='sail'&&!CAP_CLEAR_SKIP.has(pt.key)&&!CAP_CLEAR_ROPE.test(pt.key);})
.concat(capObstacles([tmp],invT,pt=>pt.key==='sail'));
const P=new THREE.Vector3(),M=new THREE.Matrix4();
const y0=H.deck(u0),cx0=(u0-0.5)*L;
let rD=0,yTop=-1e9,yFoot=1e9,rB=0,b0=1e9,b1=-1e9;
cg.traverse(o=>{
if(!o.isMesh)return;
M.multiplyMatrices(inv,o.matrixWorld);
const A=o.geometry.attributes.position,bar=Math.abs(o.rotation.z)>0.1;
for(let i=0;i<A.count;i++){P.fromBufferAttribute(A,i).applyMatrix4(M);
const r=Math.hypot(P.x-cx0,P.z);
if(bar){rB=Math.max(rB,r);b0=Math.min(b0,P.y);b1=Math.max(b1,P.y);}
else{yTop=Math.max(yTop,P.y);yFoot=Math.min(yFoot,P.y);
if(o.name==='cap-head')rD=Math.max(rD,r);}}
});
if(!rB||!rD)continue;
const bandAt=u=>{const dy=H.deck(u)-y0;
return{rD,rB,yFoot:yFoot+dy,yTop:yTop+dy,b0:b0+dy,b1:b1+dy};};
const tried=[];
let uAt=null,firstHit=null;
for(let k=0;k<=130&&uAt===null;k++){
for(const sg of k?[1,-1]:[1]){
const u=+(u0+sg*k*0.005).toFixed(4);
if(u<0.20||u>0.85)continue;
const hit=capSweepHit(others,(u-0.5)*L,bandAt(u));
if(k===0)firstHit=hit;
if(!hit){uAt=u;break;}
tried.push(u);
}
}
st.seat={classU:u0,clearAtClass:!firstHit,blockedBy:firstHit,drawnU:uAt};
if(uAt===null){
st.seat.why=`no station along the centreline between u 0.20 and 0.85 has its drum and bars' sweep clear; at the class station u ${u0}, ${firstHit}`;
(group.userData.capstanUnseated=group.userData.capstanUnseated||[]).push(st.seat);
group.remove(cg);
continue;
}
if(uAt!==u0){
cg.position.x=(uAt-0.5)*L;
cg.position.y+=H.deck(uAt)-y0;
st.u=uAt;
st.seat.why=`the class station u ${u0} puts ${firstHit} in its drum or the sweep of its bars; `
+`u ${uAt} is the nearest station along the centreline where both are clear`;
}
const pt=cg.userData.part;
if(pt)pt.what=(pt.what||PARTS.capstan.what)
+(uAt===u0
?` Drawn at u ${u0}, the class station: no plate of this hull has been read for where her capstan stood, and the deck there is clear of its drum and bars.`
:` Drawn at u ${uAt}. No plate of this hull has been read for where her capstan stood. At the class station, u ${u0}, ${firstHit.split('/')[1] || firstHit} stood in its drum or in the sweep of its bars, so the capstan is drawn at the nearest station along the centreline where both are clear (r346).`);
}
}
function buildShip(S,opts){
const FLEET=!!(opts&&opts.fleet);
const FINE=FLEET||!!(opts&&opts.fine);
const FURLED=!!(opts&&opts.furled);
const group=new THREE.Group();
const yearBuilt=S.year||0;
const WELDED=!!S.iron&&yearBuilt>=1950;
const bottom=new THREE.Color();
if(S.bottom)bottom.set(S.bottom);
else if(yearBuilt>=1955)bottom.setRGB(0.42,0.13,0.10);
else if(yearBuilt>=1890)bottom.setRGB(0.36,0.12,0.09);
else bottom.setRGB(0.86,0.55,0.47);
const hullMat=new ShipMaterial({
vertexShader:HULL_VERT,fragmentShader:HULL_FRAG,side:THREE.DoubleSide,
uniforms:{
...SHIP_LIGHT,
uStrakes:{value:S.strakes||26},
uPortholes:{value:S.portholes?Math.round(S.lwl / 3.0):0},
...(()=>{
const HR=(S.hullRows&&S.hullRows.groups)?S.hullRows.groups.slice(0,16):[];
const fb=S.freeboard||6;
const gA=[],gB=[];
for(let gi=0;gi<16;gi++){
const gr=HR[gi];
if(gr){
gA.push(new THREE.Vector4(gr.u[0],gr.u[1],
0.62+0.38*(gr.hM[0] / fb),0.62+0.38*(gr.hM[1] / fb)));
gB.push(new THREE.Vector4(gr.pitchM||0,gr.lightWM||0,
gr.kind==='porthole'?0:(gr.kind==='band'?2:1),0));
}else{
gA.push(new THREE.Vector4(0,0,0,0));
gB.push(new THREE.Vector4(0,0,0,0));
}
}
return{
uHGrpN:{value:HR.length},
uHGrpA:{value:gA},
uHGrpB:{value:gB},
uHullDims:{value:new THREE.Vector2(S.loa||S.lwl,fb)},
};
})(),
uPlankLen:{value:Math.max(3,S.loa / (S.plankLen||7.0))},
uFrames:{value:Math.max(8,S.loa / (S.roomSpace||0.78))},
uCopper:{value:S.copper?1:0},
uCopperAge:{value:S.copperAge!==undefined?S.copperAge:0.55},
uWaterline:{value:0.62},
uChequer:{value:S.chequer?1:0},
uGunDecks:{value:S.gunDecks||0},
uHawseU:{value:S.hawse?hawseHoles(S).aftU:0},
...(()=>{
const t=sideBands(S).tiers,at=(k,i)=>(t[i]?t[i][k]:0);
const v4=k=>new THREE.Vector4(at(k,0),at(k,1),at(k,2),at(k,3));
const pr=tierPortRows(S),pv4=k=>new THREE.Vector4(...[0,1,2,3].map(i=>(pr[i]?pr[i][k]:0)));
return{uTierLo:{value:v4('lo')},uTierHi:{value:v4('hi')},
uTierPortLo:{value:pv4('lo')},uTierPortHi:{value:pv4('hi')},uTierSoft:{value:sideBands(S).soft},
...(()=>{
const st=tierPortStations(S),list=[];
const vs=[];
st.forEach((t,d)=>{if(t)t.ports.forEach(p=>{list.push(new THREE.Vector4(p.uLo,p.uHi,d,0));vs.push(new THREE.Vector2(p.lo,p.hi));});});
const n=Math.min(list.length,32);
while(list.length<32)list.push(new THREE.Vector4(0,0,-1,0));
while(vs.length<32)vs.push(new THREE.Vector2(0,0));
return{uRecPort:{value:list.slice(0,32)},uRecPortV:{value:vs.slice(0,32)},uRecPortN:{value:n},
uTierPortRec:{value:new THREE.Vector4(...[0,1,2,3].map(i=>(st[i]?1:0)))},
uRecPortSoft:{value:0.04 / (S.lwl||50)}};
})()};
})(),
uTopside:{value:new THREE.Color(S.topside||'#5b4a33')},
uIron:{value:S.iron?1:0},
uWeld:{value:WELDED?1:0},
uFaired:{value:S.faired?1:0},
uBottom:{value:bottom},
uCove:{value:S.cove?1:0},
uBoot:{value:new THREE.Color(S.boot||'#ffffff')},
uBootOn:{value:S.boot?1:0},
uTime:{value:0},
},
});
const STEEL=S.build==='steel'||S.build==='iron';
const timber=STEEL
?new THREE.MeshStandardMaterial({color:0x3d4147,roughness:0.52,metalness:0.55})
:new THREE.MeshStandardMaterial({color:0x6b5334,roughness:0.86});
const ONE_PIECE=S.build==='dugout';
if(!ONE_PIECE)group.add(tag(new THREE.Mesh(buildKeelGeometry(S),timber),'keel'));
const frameMat=(S.frames&&S.frames.roomAndSpaceM)
?new THREE.MeshStandardMaterial({color:0x6b5334,roughness:0.86,side:THREE.DoubleSide})
:timber;
if(FINE){
if(!ONE_PIECE&&!FLEET){
const fus=frameStations(S,30);
fus.forEach((u,f)=>
group.add(tag(new THREE.Mesh(buildFramesGeometry(S,1,u),frameMat),
'frames','Frame '+(f+1)+' of '+fus.length)));
}
if(S.build==='bulkhead'){
buildJunkEnds(S,group);
}else if(S.build!=='dugout'){
group.add(tag(new THREE.Mesh(buildStemGeometry(S,false),timber),'stempost','Stem'));
group.add(tag(new THREE.Mesh(buildStemGeometry(S,true),timber),'stempost','Sternpost'));
}
if(S.build!=='iron'&&S.build!=='steel'&&S.build!=='dugout'){
const WF=waleFinish(S),SB=sideBands(S);
const waleMat=WF.from==='record'
?new ShipMaterial({
vertexShader:SHADERS['STEEL_VERT.vert'],fragmentShader:SHADERS['STEEL_FRAG.frag'],
uniforms:{ ...SHIP_LIGHT,uCol:{value:WF.color}}})
:new THREE.MeshStandardMaterial({color:WF.color,roughness:0.9});
const lw=tag(new THREE.Mesh(buildWaleGeometry(S,SB.wales[0].v0,SB.wales[0].thick),waleMat),'wale');
lw.userData.waleProud=lw.geometry.userData.waleProud;lw.userData.waleProudM=lw.geometry.userData.waleProudM;
lw.userData.waleFinish=WF.finish+' ('+WF.from+')';lw.userData.waleBands=SB.from;
group.add(lw);
const rv=readWaleV(S,hullSurface(S));
const mw=tag(new THREE.Mesh(buildWaleGeometry(S,SB.wales[1].v0,SB.wales[1].thick,rv),waleMat),'wale');
mw.userData.waleFinish=lw.userData.waleFinish;mw.userData.waleBands=SB.from;
if(rv)mw.userData.waleRead=true;
mw.userData.waleProud=mw.geometry.userData.waleProud;mw.userData.waleProudM=mw.geometry.userData.waleProudM;
group.add(mw);
}
const steer=steeringOf(S);
if(steer==='quarter'){
for(const sgn of[-1,1])
group.add(tag(new THREE.Mesh(buildQuarterRudderGeometry(S,sgn),timber),
'quarterRudder',
'Quarter rudder, '+sideName(sgn)));
}else if(steer!=='paddle'){
const rudderMat=steer==='steel'
?new THREE.MeshStandardMaterial({color:bottom,roughness:0.78,metalness:0.12})
:timber;
if(steer==='stern')buildTimberRudder(S,group,timber,tag);
else group.add(tag(new THREE.Mesh(buildRudderGeometry(S),rudderMat),'rudder'));
}
const HS=hullSurface(S);
(S.masts||[]).forEach((mk,mi)=>{
const FT=shroudFeet(S,HS,mk,true);
if(!FT)return;
if(FT.kind==='fixing'){buildChannelWale(S,HS,mk.shroudFixing,group,timber);return;}
if(!FT.chan)return;
const C=FT.chan,CT=FT.castle;
for(const sgn of[-1,1]){
if(C.rec){
const ch=new THREE.Mesh(channelGeometry(C,sgn),timber);
ch.userData.mast=mi;
ch.userData.channel={rec:true,x0:C.x0,x1:C.x1,w:C.w,tIn:C.tIn,tOut:C.tOut,pitch:FT.pitch};
group.add(tag(ch,'channel'));
const dg=new THREE.Group();
FT.xs.forEach((xx,s)=>{
const d=new THREE.Mesh(new THREE.CylinderGeometry(FT.r,FT.r,FT.r*0.5,16),timber);
d.rotation.x=Math.PI / 2;
d.position.set(xx,FT.ys[s],sgn*FT.zs[s]);
dg.add(d);
});
dg.userData.mast=mi;
group.add(tag(dg,'deadeye'));
continue;
}
const ch=new THREE.Mesh(new THREE.BoxGeometry(C.len,C.d,C.w),timber);
ch.position.set(C.x,C.y,sgn*C.z);
ch.userData.castleFoot=CT?{end:CT.end,tier:CT.tier,y:CT.y}:null;
ch.userData.mast=mi;
group.add(tag(ch,'channel'));
const de=buildDeadeyes(FT.xs,FT.r,timber);
de.position.set(0,FT.y,sgn*FT.z);
de.userData.mast=mi;
group.add(de);
}
});
}else if(!ONE_PIECE){
group.add(tag(new THREE.Mesh(buildFramesGeometry(S),frameMat),'frames'));
}
const hull=new THREE.Mesh(
FINE&&!FLEET?buildHullGeometry(S,420,72):buildHullGeometry(S),hullMat);
group.add(tag(hull,'planking'));
const cover=deckCovering(S);
const deckShader=col=>new ShipMaterial({
vertexShader:SHADERS['DECK_VERT.vert'],fragmentShader:SHADERS['DECK_FRAG.frag'],
side:THREE.DoubleSide,
uniforms:{ ...SHIP_LIGHT,
uCol:{value:new THREE.Color(col)},
uMode:{value:cover.mode},
uPlankW:{value:cover.plankW||1},
uButtL:{value:cover.buttL||1},
uPlankRun:{value:cover.run||0}}});
const deckMat=deckShader(cover.col);
{
const cv=FINE?deckCovers(S):[];
const pad=[...cv];while(pad.length<4)pad.push(new THREE.Vector4(0,0,0,0));
deckMat.uniforms.uCover={value:pad};
deckMat.uniforms.uCoverN={value:cv.length};
const hw=new Array(32).fill(0);cv.forEach((c,i)=>c.hw.forEach((h,k)=>{hw[i*8+k]=h;}));
deckMat.uniforms.uCoverHW={value:hw};
const st=[];for(let i=0;i<32;i++)st.push(new THREE.Vector3());
cv.forEach((c,i)=>c.st.forEach((q,k)=>st[i*8+k].set(q[0],q[1],q[2])));
deckMat.uniforms.uCoverSt={value:st};
deckMat.uniforms.uCoverEnd={value:[0,1,2,3].map(i=>cv[i]?new THREE.Vector3(cv[i].endIn||0,cv[i].endOff||0,cv[i].endLean||0):new THREE.Vector3())};
deckMat.userData.covers=cv.map(c=>({x0:c.x,x1:c.y,y:c.z,open:c.w,hw:c.hw,st:c.st,endIn:c.endIn||0,endOff:c.endOff||0,endLean:c.endLean||0,from:c.from,name:c.name}));
}
if(cover.mode===0){
const tw=S.build==='dugout'?Math.max(0.03,S.beam*0.045)
:Math.max(0.02,S.beam*0.020);
const tb=S.build==='dugout'?tw*1.8:Math.max(0.04,S.draught*0.06);
const nm=S.build==='dugout'?'Open hull — the carved hollow'
:'Open hull — no deck laid';
const what='The record lays no deck (deckLaid: false), so there is no cap: this is '
+'the inner surface of the hull itself, open to the sky, running down past the '
+'waterline to the floor. '
+(S.build==='dugout'
?'Burned and adzed out of the one trunk, so the surface is charred and '
+'tool-marked. '
:'The inside of the planked shell, unpainted and unbleached. ')
+`Wall ${Math.round(tw * 100)} cm and bottom ${Math.round(tb * 100)} cm are `
+'DERIVED class defaults — no source attests the sidings, and the rim shows the '
+'wall figure as its visible thickness.';
group.add(tag(new THREE.Mesh(buildOpenHullGeometry(S,96,'cavity'),
deckShader(S.build==='dugout'?0x54422d:0x77664a)),'deck',nm,what));
group.add(tag(new THREE.Mesh(buildOpenHullGeometry(S,96,'rim'),
deckShader(S.build==='dugout'?0x97835d:0x9c8a63)),'deck',
S.build==='dugout'?'Gunwale rim — dressed timber':'Gunwale — top strake edge',
'The top face of the hull wall itself, '+Math.round(tw*100)+' cm across — '
+'the wall siding, seen end-on. Dressed, not charred: hollowing burns the bowl, '
+'the adze finishes the edge. There is no fitted capping rail; on an open hull '
+'the rim is the gunwale.'));
const plug=new THREE.Mesh(buildDeckGeometry(S),
new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide}));
plug.renderOrder=1;
group.add(tag(plug,'deck','Waterplane mask',
'Draws nothing. It writes only depth across the open top so the sea surface cannot '
+'render inside the open hull; the interior below the waterline shows because it '
+'is drawn first.'));
if(S.build==='dugout'){
const top=new THREE.Mesh(buildDeckGeometry(S),deckShader(0x8a7a5c));
top.visible=false;
group.add(tag(top,'logtop'));
}
}else{
group.add(tag(new THREE.Mesh(buildDeckGeometry(S),deckMat),'deck',cover.name,cover.what));
}
const mats={
spar:new THREE.MeshStandardMaterial({color:0x6a4d2c,roughness:0.72,metalness:0.02}),
woodDark:new THREE.MeshStandardMaterial({color:0x54402a,roughness:0.78}),
woodPale:new THREE.MeshStandardMaterial({color:0x9c8259,roughness:0.68}),
iron:new THREE.MeshStandardMaterial({color:0x1c1c1e,roughness:0.42,metalness:0.72}),
canvas:new THREE.MeshStandardMaterial({color:0xded3b8,roughness:0.94,
side:THREE.DoubleSide}),
ropeSolid:new THREE.MeshStandardMaterial({color:0x5a4326,roughness:0.88}),
};
const sails=buildRig(S,group,mats,FINE,FURLED);
if(FINE){
buildGuns(S,group,mats);
buildPortLids(S,group,mats);
if(S.__spars&&S.__spars.length)
buildRigging(S,group,mats,S.__spars,S.__mastTops||[]);
buildCoils(S,group,mats);
}
if(FINE)buildFittings(S,group,mats);
if(FINE)buildFunnel(S,group);
if(FINE&&!S.flightDeck&&!S.turrets)buildSuperstructure(S,group,hullMat);
if(FINE&&S.cluster)buildCluster(S,group);
if(FINE&&S.islands)buildIslands(S,group,hullMat,mats);
if(FINE&&S.deckWorks)buildDeckWorks(S,group,mats);
if(FINE&&S.sternSteps)buildSternTerraces(S,group,hullMat);
if(FINE)buildJunkCastle(S,group);
if(FINE)buildTieredCastles(S,group,mats,hullMat);
if(FINE&&S.turrets)buildCitadel(S,group,mats);
if(FINE)buildSternAviation(S,group);
if(FINE)buildDeckHatches(S,group);
if(FINE)buildHead(S,group,mats);
if(FINE&&S.headTable)buildBeakhead(S,hullSurface(S),group,hullMat,mats,headLayout(S,hullSurface(S)));
if(FINE)buildAnchor(S,group,mats);
if(FINE&&S.netDefence)buildNetDefence(S,group);
if(FINE)buildOars(S,group,mats.woodPale);
if(FINE)buildGalleyWorks(S,group,mats);
if(FINE)buildPaddles(S,group,mats);
if(FINE&&cover.mode===0)buildFloorStowage(S,group,mats);
if(FINE)buildScrews(S,group);
if(FINE&&S.transom&&S.build!=='steel'&&S.build!=='iron')
buildStern(S,group,mats);
if(S.containers)buildContainers(S,group,!FINE);
if(S.livery)buildLivery(S,group);
if(S.wingSail)buildWingSail(S,group,mats);
if(FINE&&S.boats)buildBoats(S,group,mats);
if(S.flightDeck)buildFlightDeck(S,group,mats);
if(S.turrets)buildTurrets(S,group,mats);
const hatched=FINE&&!FLEET&&!(S.build==='iron'||S.build==='steel')&&deckCovering(S).mode===1,capFirst=!!(S.hatchways&&S.hatchways.capstanFirst);
if(hatched&&!capFirst)seatHatches(S,group,mats);
if(FINE&&!FLEET&&S.capstan&&S.capstan.form!=='spill')seatClassCapstans(S,group,mats);
if(hatched&&capFirst)seatHatches(S,group,mats);
if(S.doubleHull){
const sep=S.hullSep||S.loa*0.26;
const hullKeys=['keel','frames','planking','deck','stempost','wale','rudder',
'stowage'];
const body=group.children.filter(o=>o.userData.part&&hullKeys.includes(o.userData.part.key));
body.forEach(o=>{
const twin=o.clone();
twin.userData.part=o.userData.part;
o.position.z-=sep / 2;
twin.position.z+=sep / 2;
group.add(twin);
});
const beamMat=new THREE.MeshStandardMaterial({color:0x6f5836,roughness:0.82});
const dk=hullSurface(S);
crossbeamsOf(S,dk).forEach(b=>{
const cb=new THREE.Mesh(new THREE.BoxGeometry(b.lenX,b.h,b.span),beamMat);
cb.position.set(b.x,(b.yTop+b.yBot) / 2,0);
cb.userData.crossbeam={u:b.u,x:b.x,yTop:b.yTop,yBot:b.yBot,lenX:b.lenX,halfSpan:b.span / 2};
group.add(tag(cb,'crossbeam'));
});
const PL=platformOf(S,dk);
{
const PR=PL.profile,hz=PL.halfZ,pp=[],pi=[];
PR.forEach(p=>pp.push(p.x,p.yTop,-hz,p.x,p.yTop,hz,p.x,p.yBot,hz,p.x,p.yBot,-hz));
for(let k=0;k+1<PR.length;k++){
const a=k*4,b=a+4;
for(let e=0;e<4;e++){
const e2=(e+1)%4,A=a+e,Bq=b+e,C=b+e2,D=a+e2;
pi.push(A,C,Bq,A,D,C);
}
}
const last=(PR.length-1)*4;
pi.push(0,2,1,0,3,2);
pi.push(last,last+1,last+2,last,last+2,last+3);
const pg0=new THREE.BufferGeometry();
pg0.setIndex(pi);pg0.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));
const pg=pg0.toNonIndexed();pg.computeVertexNormals();pg0.dispose();
const plat=new THREE.Mesh(pg,beamMat);
plat.userData.platform={x0:PL.x0,x1:PL.x1,yTop:PL.yTop,yBot:PL.yBot,halfZ:PL.halfZ,rec:PL.rec,
profile:PR.map(p=>({x:+p.x.toFixed(4),yTop:+p.yTop.toFixed(4),yBot:+p.yBot.toFixed(4)}))};
group.add(tag(plat,'platform'));
}
}
const bb=new THREE.Box3().setFromObject(group);
let rigDeckY,rigTruckY,rigTruckFrom,rigTruckHow;
{let top=-Infinity,topSeg=null;
group.traverse(o=>{
if(!o.isMesh||!o.userData.part||o.userData.part.key!=='mast')return;
const b2=new THREE.Box3().setFromObject(o);
if(b2.max.y>top){top=b2.max.y;rigDeckY=b2.min.y;topSeg=o.userData.seg||null;}
});
if(top>-Infinity){rigTruckY=top;rigTruckFrom='measured: the span of the mast mesh that reaches highest (no segment record)';
rigTruckHow={from:'measured'};}
if(topSeg&&topSeg.mi!==undefined){
let foot=Infinity,head=-Infinity,n=0;
group.traverse(o=>{const sg=o.isMesh&&o.userData.seg;if(!sg||sg.mi!==topSeg.mi)return;
if(sg.si===0)foot=Math.min(foot,sg.footY);head=Math.max(head,sg.headY);n++;});
if(foot<Infinity&&head>-Infinity){
rigDeckY=foot;rigTruckY=head;
const mk=(S.masts||[])[topSeg.mi]||{};
rigTruckFrom=(mk.truckWLM!==undefined&&n===1)?'record: truckWLM '+mk.truckWLM+' m over the load waterline, one pole from the deck at its foot'
:(mk.mastHeightsM&&mk.rig==='square'&&mk.mastHeightsRead)?'derived: another ship\'s plate, read and applied to this hull (mastHeightsRead, r322): top '+mk.mastHeightsM.top+', crosstrees '+mk.mastHeightsM.crosstrees+(mk.mastHeightsM.truck!==undefined?', truck '+mk.mastHeightsM.truck:'')+' m over the deck, the stack solved for them'
:(mk.mastHeightsM&&mk.rig==='square')?'record: mastHeightsM, top '+mk.mastHeightsM.top+', crosstrees '+mk.mastHeightsM.crosstrees+(mk.mastHeightsM.truck!==undefined?', truck '+mk.mastHeightsM.truck:'')+' m over the deck, the stack solved for them'
:(mk.truckM!==undefined&&mk.rig==='square')?'record: truckM '+mk.truckM+' m deck to flag-button, the stack solved for it'
:(mk.truckM!==undefined&&mk.rig==='gaff'&&mk.capFrac!==undefined)?'record: truckM '+mk.truckM+' m deck to truck, the cap at the plate-read '+mk.capFrac+' of it'
:(n===1&&mk.heightM!==undefined)?'record: heightM '+mk.heightM+' m, one pole'
:mk.heightM!==undefined?'derived: the recorded lower mast (heightM '+mk.heightM+' m) carried to the truck through the class fractions, '+n+' segments'
:n===1?'derived: a beam-share mast, one pole, no height recorded'
:'derived: a beam-share lower mast carried to the truck through the class fractions, '+n+' segments'
+(sparRowOf(S,mk)?'; every mast is the length in hull.sparTable (r391), the lower less the '+mastStepOf(S,mk).toFixed(2)+' m from the deck down to its step; the heads are Steel\'s shares (r348, r349)':mastStepOf(S,mk)>0?'; the lower stands its Steel length less the '+mastStepOf(S,mk)+' m from the deck down to its step (hull.mastStep), and its head, top to cap, is Steel\'s 5 in (4 on the mizzen) to every yard of the whole mast (r348), and the topmast head, crosstrees to cap, Steel\'s 4 in (3 1/2 on the mizzen) to every yard of the topmast (r349)':'');
rigTruckHow={from:rigTruckFrom.indexOf('record')===0?'record':'derived',mi:topSeg.mi,n,
lower:(mk.heightM!==undefined||mk.truckWLM!==undefined||mk.truckM!==undefined||mk.mastHeightsM)?'record':'beam',truckM:mk.truckM,heightM:mk.heightM,truckWLM:mk.truckWLM,
stepM:mastStepOf(S,mk),
table:sparRowOf(S,mk)?{wholeM:FTIN(sparRowOf(S,mk).lengthFt),topM:FTIN(sparRowOf(S,mk).topmastFt),tgM:FTIN(sparRowOf(S,mk).topgallantFt)}:null,
headReads:(()=>{const byMi={};
group.traverse(o=>{const ud=o.isMesh&&o.userData;
if(ud&&ud.seg&&ud.seg.si===1&&ud.head&&ud.head.read)
byMi[ud.seg.mi]=Object.assign({mi:ud.seg.mi,ruleInPerYd:ud.head.inPerYd},ud.head.read);});
return Object.keys(byMi).map(Number).sort((a,b)=>a-b).map(k=>byMi[k]);})()};
}
}}
const coverLitN=FINE?lightUnderCovers(group,deckMat):0;
const capstanUnseated=group.userData.capstanUnseated;
const hatchUnseated=group.userData.hatchUnseated;
group.userData={hullMat,sails,spec:S,furled:FURLED,capstanUnseated,hatchUnseated,coverLitN,
rigTop:bb.max.y,keelBottom:bb.min.y,rigDeckY,rigTruckY,rigTruckFrom,rigTruckHow,
extentX:bb.max.x-bb.min.x,
waterlineY:0};
if(FLEET)weldShip(group);
return group;
}
function weldShip(group){
group.updateMatrixWorld(true);
const inv=group.matrixWorld.clone().invert(),bins=new Map(),gone=[],count={},v=new THREE.Vector3();let oars=0;
const plain=m=>m.type==='MeshStandardMaterial'&&!m.map&&!m.transparent&&!m.vertexColors&&!m.emissive.getHex()&&m.colorWrite;
const like=m=>plain(m)?[Math.round(m.roughness*5),m.metalness>0.3,m.side,m.flatShading].join():m.uuid;
const seen=o=>{for(let p=o;p&&p!==group;p=p.parent)if(!p.visible)return false;return true;};
group.traverse(o=>{
if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material))return;
gone.push(o);
if(!seen(o))return;
const P=plain(o.material),names=Object.keys(o.geometry.attributes).filter(k=>!P||k==='position'||k==='normal').sort(),g=o.geometry,n=g.attributes.position.count;
const sig=names.map(k=>k+g.attributes[k].itemSize).join(),key=[like(o.material),sig,o.renderOrder].join('|');
if(!bins.has(key))bins.set(key,{material:o.material,order:o.renderOrder,names,size:names.map(k=>g.attributes[k].itemSize),data:names.map(()=>[]),idx:[],base:0,col:plain(o.material)?[]:null});
const B=bins.get(key),M=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),N=new THREE.Matrix3().getNormalMatrix(M),flip=M.determinant()<0;
names.forEach((k,a)=>{
const A=g.attributes[k],D=B.data[a];
for(let i=0;i<n;i++){
if(k==='position'){v.fromBufferAttribute(A,i).applyMatrix4(M);D.push(v.x,v.y,v.z);}
else if(k==='normal'){v.fromBufferAttribute(A,i).applyMatrix3(N).normalize();D.push(v.x,v.y,v.z);}
else for(let j=0;j<A.itemSize;j++)D.push(A.array[i*A.itemSize+j]);
}
});
if(B.col)for(let i=0;i<n;i++)B.col.push(o.material.color.r,o.material.color.g,o.material.color.b);
const m=g.index?g.index.count:n,at=i=>(g.index?g.index.array[i]:i)+B.base;
for(let i=0;i+2<m;i+=3)B.idx.push(at(i),at(flip?i+2:i+1),at(flip?i+1:i+2));
B.base+=n;
let p=o;while(p&&!(p.userData&&p.userData.part))p=p.parent;
const part=p?p.userData.part.key:'-';if(part==='oar'){const b=new THREE.Box3().setFromBufferAttribute(g.attributes.position).applyMatrix4(M);oars=Math.max(oars,b.max.z,-b.min.z);}count[part]=(count[part]||0)+m / 3;
});
gone.forEach(o=>o.parent.remove(o));
bins.forEach(B=>{
const g=new THREE.BufferGeometry();
B.names.forEach((k,a)=>g.setAttribute(k,new THREE.Float32BufferAttribute(B.data[a],B.size[a])));
g.setIndex(B.idx);
let mat=B.material;
if(B.col){g.setAttribute('color',new THREE.Float32BufferAttribute(B.col,3));mat=mat.clone();mat.color.setRGB(1,1,1);mat.vertexColors=true;}
const m=new THREE.Mesh(g,mat);m.renderOrder=B.order;
group.add(m);
});
for(let i=group.children.length-1;i>=0;i--){const c=group.children[i];let any=false;c.traverse(o=>{any=any||o.isMesh||o.isLine||o.isPoints;});if(!any)group.remove(c);}
group.userData.welded=count;group.userData.oarSpan=oars*2;
}
window.SHIPS_HULL={ShipMaterial,setLight,SHIP_LIGHT,castShadows,fitSun,spritOf,sheerTableFn,cheekLines,hawseCentres,sideBands,tierPortRows,tierPortStations,steelPerpendiculars,waleFinish,PARTS,readWaleV,buildKeelGeometry,buildFramesGeometry,buildShip,buildHullGeometry,hullSurface,exponentForCm,
superellipseFullness,surfacePoint,landingStrip,islandSide,sideOver,sideName,linerHouse,netDefenceGeom};