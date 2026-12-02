'use strict';
const BT={
on:false,renderer:null,scene:null,cam:null,sea:null,
ships:[],day:0,t:0,playing:true,lon:.6,lat:.10,dist:900,eye:26,
tgt:null,tgtXZ:[0,0],
spec:null,wind:225,force:5,smoke:null,sp:[],mats:[],
land:null,shoreReady:false,shoreFor:null,shoreGrid:null,
shoreW:0,shoreH:0,shoreB:null,dayLonR:0,dayLatR:0,
wideGrid:null,wideW:0,wideH:0,wideB:null,
curMs:0,curTo:0,anc:[],way:0,over:new THREE.Vector2(),
sunDir:new THREE.Vector3(.5,.72,.42).normalize(),keyDir:new THREE.Vector3(.5,.72,.42).normalize(),hemi:null,sunK:1,skyK:1,tint:new THREE.Vector3(1,1,1),
};
const BT_WAKES=48;
function btInit(){
if(BT.renderer)return;
const cv=document.getElementById('btCanvas');
BT.renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});
BT.renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
BT.renderer.shadowMap.enabled=true;BT.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
BT.scene=new THREE.Scene();
const HORIZON=0xe1ecf7;
BT.scene.fog=new THREE.FogExp2(HORIZON,.0000725);
BT.scene.background=new THREE.Color(HORIZON);
const SUN=BT.sunDir;
const sky=new THREE.Mesh(
new THREE.SphereGeometry(40000,32,20),
new THREE.ShaderMaterial({
vertexShader:SHADERS['SKY_VERT.vert'],fragmentShader:SHADERS['SKY_FRAG.frag'],
side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,
uniforms:{uSun:{value:SUN},uTime:{value:0}}}));
sky.frustumCulled=false;sky.renderOrder=-1000;
BT.sky=sky;
BT.scene.add(sky);
BT.cam=new THREE.PerspectiveCamera(38,1,.5,90000);
BT.hemi=new THREE.HemisphereLight(0x9dc2d8,0x1e2a30,1.15);BT.scene.add(BT.hemi);
const sun=new THREE.DirectionalLight(0xfff0d6,1.5);sun.position.copy(SUN).multiplyScalar(800);
BT.scene.add(sun);BT.sun=sun;
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);BT.scene.add(sun.target);
BT.mesh=window.SHIPS_PSG.discMesh(20,70000,300,288);
BT.sea=new THREE.Mesh(window.SHIPS_PSG.radialDisc(20,70000,300,288,6371000),new window.SHIPS_HULL.ShipMaterial({
vertexShader:SEA_VERT,fragmentShader:SEA_FRAG,defines:{WAKES:BT_WAKES,WAKE_HUB:1,BT_TIDE:1},
uniforms:{uSun:{value:BT.sunDir},uTide:{value:0},
uCam:{value:new THREE.Vector3()},uTime:{value:0},
uWind:{value:9},uScale:{value:240},uRip:{value:3000},
uWave:{value:SHIPS_SEA.seaWaveUniform()},uMesh:{value:BT.mesh},uBack:{value:0},uDrift:{value:BT.over},
uWakePose:{value:Array.from({length:BT_WAKES},()=>new THREE.Vector4())},uWakeBody:{value:Array.from({length:BT_WAKES},()=>new THREE.Vector4())},uWakeN:{value:0},uWakeHub:{value:new THREE.Vector3()},uWakeGrid:{value:new THREE.DataTexture(new Uint8Array(64*64*4),64,64)},uWakeTab:{value:new THREE.DataTexture(new Float32Array(BT_WAKES*2*4),BT_WAKES,2,THREE.RGBAFormat,THREE.FloatType)},
uDepth:{value:null},uAnchor:{value:new THREE.Vector2()},uSeaLevel:{value:0},uFire:{value:Array.from({length:BT_FIRE},()=>new THREE.Vector4(0,0,0,0))},
uHasDepth:{value:0},uShoreB:{value:new THREE.Vector4()},
uShoreW:{value:null},uBW:{value:new THREE.Vector4()}},
}));
BT.sea.rotation.x=-Math.PI/2;BT.sea.frustumCulled=false;BT.sea.receiveShadow=true;
BT.sea.renderOrder=2;
BT.scene.add(BT.sea);
BT.seaBack=new THREE.Mesh(BT.sea.geometry,new window.SHIPS_HULL.ShipMaterial({vertexShader:SEA_VERT,fragmentShader:SEA_FRAG,defines:{WAKES:BT_WAKES,WAKE_HUB:1,BT_TIDE:1},
depthWrite:false,uniforms:{ ...BT.sea.material.uniforms,uHasDepth:{value:0},uBack:{value:1}}}));
BT.seaBack.rotation.x=-Math.PI/2;BT.seaBack.frustumCulled=false;BT.seaBack.renderOrder=3;BT.seaBack.visible=false;BT.seaBack.receiveShadow=true;
BT.scene.add(BT.seaBack);
const NS=460;
const sg=new THREE.BufferGeometry();
sg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NS*3),3));
sg.setAttribute('size',new THREE.BufferAttribute(new Float32Array(NS),1));
sg.setAttribute('alpha',new THREE.BufferAttribute(new Float32Array(NS),1));
BT.smoke=new THREE.Points(sg,new THREE.ShaderMaterial({
transparent:true,depthWrite:false,
vertexShader:`attribute float size; attribute float alpha; varying float vA;
void main(){ vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.0);
gl_PointSize = size * 300.0 / -mv.z; gl_Position = projectionMatrix*mv; }`,
fragmentShader:`varying float vA;
void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d);
if(r>0.5) discard;
float a = vA * smoothstep(0.5,0.06,r);
gl_FragColor = vec4(vec3(0.86,0.84,0.80), a*0.88); }`,
}));
BT.scene.add(BT.smoke);
BT.sp=Array.from({length:NS},()=>({life:-1}));
let drag=null;
cv.addEventListener('pointerdown',e=>{
drag={x:e.clientX,y:e.clientY,lon:BT.lon,lat:BT.lat};
cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove',e=>{
if(!drag)return;
BT.lon=drag.lon-(e.clientX-drag.x)*.006;
BT.lat=Math.max(.012,Math.min(.85,drag.lat+(e.clientY-drag.y)*.004));
});
cv.addEventListener('pointerup',()=>{drag=null;});
cv.addEventListener('wheel',e=>{
e.preventDefault();
BT.dist=Math.max(90,Math.min(6000,BT.dist*(1+Math.sign(e.deltaY)*.11)));
},{passive:false});
document.getElementById('btPlay').onclick=()=>btSetPlaying(!BT.playing);
document.getElementById('btDay').addEventListener('input',e=>{
btSetPlaying(false);
BT.day=+e.target.value;btSetDay();
});
}
function lonLatUpwind(d){
const toWind=d.w*Math.PI/180;
const dx=(d.elon-d.lon)*Math.cos(d.lat*Math.PI/180),dz=d.elat-d.lat;
return(dx*Math.sin(toWind)+dz*Math.cos(toWind))>0?1:-1;
}
function formStation(form,t,i){
if(form.shape==='crescent')
return{x:t*form.front/2,
z:-Math.pow(Math.abs(t),1.7)*form.depth+form.lead};
return{x:t*form.front/2+((i%3)-1)*(form.jx||0),
z:-(form.back||0)-(i%form.rows)*form.gap};
}
function fleetShip(battle,id){
const V=APP.vessels.vessels,own=(battle.hulls||{})[id],ves=V.find(x=>x.id===(own?own.like:id));
return own?{ ...ves,hull:{ ...ves.hull, ...own.hull}}:ves;
}
const BT_FALLBACK_H=10;
const SUN_AT={rise:[-.833,0],set:[-.833,1],light:[-6,0],dark:[-6,1]};
function sunDecl(md,year){
const N=[0,31,59,90,120,151,181,212,243,273,304,334][md[0]-1]+md[1]-1,r=Math.PI/180;
const eps=(23.4393-.0130042*(year-2000)/100)*r;
return-Math.asin(Math.sin(eps)*Math.cos(.98565*r*(N+10)+1.914*r*Math.sin(.98565*r*(N-2))));
}
function sunEvent(phi,dec,h0,pm){
const c=(Math.sin(h0)-Math.sin(phi)*Math.sin(dec))/(Math.cos(phi)*Math.cos(dec));
if(Math.abs(c)>1)return BT_FALLBACK_H;
const H=Math.acos(c)*12/ Math.PI;return pm?12+H:12-H;
}
function btSunOf(b,d){
const s=d.sun||{},r=Math.PI/180,phi=(isFinite(d.lat)?d.lat:b.lat)*r,dec=sunDecl(s.md||[6,21],b.year);
let hr=isFinite(s.h)?s.h:BT_FALLBACK_H;
if(s.at&&SUN_AT[s.at])hr=sunEvent(phi,dec,SUN_AT[s.at][0]*r,SUN_AT[s.at][1])+(s.h||0);
const H=(hr-12)*Math.PI/12;
const east=-Math.cos(dec)*Math.sin(H),north=Math.cos(phi)*Math.sin(dec)-Math.sin(phi)*Math.cos(dec)*Math.cos(H);
const up=Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H);
return{hr,dec,dir:new THREE.Vector3(-east,up,north),kind:s.md?(s.kind||'fallback'):'fallback',w:s.w||'',src:s.srcProvenance||'',contested:s.contested||''};
}
function btSunRig(L){
const P=window.SHIPS_PSG,n=P.moonlit(L.y);
BT.sunDir.copy(L);
BT.keyDir.set(L.x,Math.max(L.y,.06+.04*n),L.z).normalize();
if(!BT.sun)return;
BT.sun.position.copy(BT.keyDir).multiplyScalar(800);
BT.sunK=P.keyK(L.y);BT.sun.intensity=1.5*BT.sunK;
BT.skyK=1+(.55/1.55-1)*n;BT.hemi.intensity=1.15*BT.skyK;
BT.tint.fromArray(P.sunTint(L.y).map((x)=>x+(1-x)*n));
BT.sun.color.set(0xfff0d6).multiply(new THREE.Color().setRGB(BT.tint.x,BT.tint.y,BT.tint.z));
}
function btYear(y){return y<0?(-y)+' BC':''+y;}
function btOpen(battle){
btInit();
if(!battle||!battle.campaign||!battle.fleets)return false;
BT.spec=battle;
BT.tgt=null;
BT.ships.forEach(s=>BT.scene.remove(s.obj));
BT.ships=[];
const V=(APP.vessels&&APP.vessels.vessels)||[];
battle.fleets.forEach((F,fi)=>{
const side=F.side!==undefined?F.side:fi;
const kinds=(F.ships||[[F.id,F.n]]).map(([id,n])=>{
const ves=fleetShip(battle,id);
const proto=window.SHIPS_HULL.buildShip(ves.hull,{furled:!!F.furled,fleet:true});
window.SHIPS_HULL.castShadows(proto);
return{id,n,ves,proto,P:compilePolar(ves.polar),k:0};
});
for(let i=0;i<F.n;i++){
const K=kinds.reduce((a,b)=>((b.k+.5)/ b.n<(a.k+.5)/ a.n?b:a));K.k++;
const{ves,proto,P}=K,o=K.k===1?proto:proto.clone();
const holder=new THREE.Group();
o.rotation.y=Math.PI/2;
o.position.y=-(proto.userData.waterlineY||0);
holder.add(o);
BT.scene.add(holder);
const t=(i-(F.n-1)/2)/((F.n-1)/2);
const st=formStation(F.form,t,i);
BT.ships.push({
obj:holder,K,set:o,furl:null,fleetFurled:!!F.furled,id:K.id,side,P,loa:ves.hull.loa,beam:ves.hull.beam,room:Math.max(ves.hull.beam,proto.userData.oarSpan),draught:ves.hull.draught,
t,x:0,z:0,hd:0,spd:0,phase:i*1.7,
face:(F.face||0)*Math.PI/180,
heelK:F.furled?.2:1,
sx:st.x,sz:st.z,
});
}
});
btShoreLoad(battle);
BT.day=0;BT.t=0;btSetPlaying(true);
const sl=document.getElementById('btDay');
sl.max=battle.campaign.length-1;sl.value=0;
document.getElementById('battle').classList.remove('hidden');
document.getElementById('btTitle').textContent=battle.name;
btSetDay();
btPlace(true);
BT.on=true;
btResize();
return true;
}
function btSetDay(){
const C=BT.spec.campaign,d=C[BT.day];
BT.wind=d.w;BT.force=d.f;
BT.tide=d.tide&&isFinite(d.tide.h)?d.tide.h:0;
BT.sea.material.uniforms.uTide.value=BT.tide;
if(BT.land)BT.land.material.uniforms.uTide.value=BT.tide;
BT.tws=.836*Math.pow(d.f,1.5);
BT.curMs=isFinite(d.ck)?d.ck*KN:0;
BT.curTo=(isFinite(d.cs)?d.cs:0)*Math.PI/180;
BT.anc=Array.isArray(d.anc)?d.anc:[];
btCanvas();
BT.curDay=d;btFire(d);
BT.over.set(0,0);
BT.sea.material.uniforms.uWind.value=BT.tws;
BT.waves=SHIPS_SEA.windSea(BT.tws,d.fetch*1000,d.depth,(d.w+180)*Math.PI/180);
SHIPS_SEA.updateWaveUniform(BT.sea.material.uniforms.uWave.value,BT.waves);
const CARD=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
document.getElementById('btDate').textContent=d.d+' '+btYear(BT.spec.year);
const ST=btStreamOf(d);
document.getElementById('btWind').innerHTML=
'<b>'+CARD[Math.round(d.w/22.5)%16]+'</b> force '+d.f
+(isFinite(d.ck)?(ST?' · '+ST[0]+' ':' · tide ')+d.ck+' kn '+CARD[Math.round(d.cs/22.5)%16]+(ST?', derived':''):'');
document.getElementById('btText').textContent=d.t;
const SN=btSunOf(BT.spec,d);btSunRig(SN.dir);
const el=Math.asin(SN.dir.y)*180/ Math.PI,az=(Math.atan2(-SN.dir.x,SN.dir.z)*180/ Math.PI+360)%360;
const mins=Math.round((((SN.hr%24)+24)%24)*12)*5%1440,clock=String(mins/60|0).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');
const at=el>.5?'sun '+Math.round(el)+'° up in the '+CARD[Math.round(az/22.5)%16]:el>-.5?'sun on the horizon':'sun '+Math.round(-el)+'° under the horizon';
const se=document.getElementById('btSun');
const chip=()=>{const SN=btSunOf(BT.spec,d);se.textContent=(SN.kind==='fallback'?'hour not recorded, drawn at '+clock:clock+' sun time, '+(SN.kind==='inferred'?'inferred: ':'')+SN.w+(SN.contested?' (contested)':''))+' · '+at
+(d.tide?' · water '+Math.abs(d.tide.h).toFixed(1)+' m '+(d.tide.h>=0?'above':'below')+' mean level, '+(d.tide.rise>0?'rising':'falling')+', derived':'');
se.title=(SN.contested?'Contested: '+SN.contested+'\n\n':'')+(SN.src?'This hour: '+SN.src+'.\n\n':'')+(BT.spec.sunProvenance||'')
+(d.tide?'\n\nThe tide at '+d.tide.port+': '+d.tide.ev.map(e=>e[0]+' '+e[1]+' sun time, '+(e[2]>=0?'+':'')+e[2]+' m').join('; ')
+'. '+(BT.spec.tideProvenance||''):'');
document.getElementById('btWind').title=ST?'The '+ST[0]+' began at '+ST[1]+' sun time and turns at '
+ST[2]+'.\n\n'+(BT.spec.streamProvenance||''):'';
};BT.curDay=d;chip();
if(typeof APP!=='undefined'&&APP.loadProvenance)APP.loadProvenance().then(()=>{if(BT.curDay===d)chip();});
const toWind=(d.w)*Math.PI/180;
const engSep=lonLatUpwind(d);
BT.sep={x:-Math.sin(toWind)*d.rng*engSep,z:Math.cos(toWind)*d.rng*engSep};
BT.dayLonR=d.lon*Math.PI/180;BT.dayLatR=d.lat*Math.PI/180;
if(BT.land)BT.land.material.uniforms.uDay.value.set(BT.dayLonR,BT.dayLatR);
BT.sea.material.uniforms.uAnchor.value.set(BT.dayLonR,BT.dayLatR);
const FL=BT.spec.fleets;
let gaugeFleet=engSep>0?FL[1]:FL[0];
BT.gauge=gaugeFleet.name+' holds the weather gauge';
if(BT.curMs>0&&BT.spec.streamGauge){
const withF0=(-Math.sin(BT.curTo))*BT.sep.x+Math.cos(BT.curTo)*BT.sep.z>0;
gaugeFleet=withF0?FL[0]:FL[1];
BT.gauge='the tide runs with the '+gaugeFleet.name;
}
BT.fleetHd=90;
if(isFinite(d.hd))BT.fleetHd=d.hd;
else if(C.length>1){
const j=Math.min(BT.day,C.length-2);
const p=C[j],n=C[j+1];
const mLat=111132,mLon=111320*Math.cos(p.lat*Math.PI/180);
BT.fleetHd=Math.atan2((n.lon-p.lon)*mLon,(n.lat-p.lat)*mLat)*180/ Math.PI;
}
const hd0=BT.fleetHd*Math.PI/180;
let rw0=(BT.fleetHd-d.w)%360;if(rw0>180)rw0-=360;if(rw0<-180)rw0+=360;
BT.way=Math.max(0,Math.min((d.way||0)*KN,Math.min(...BT.ships.map(s=>polarSpeed(s.P,BT.tws,rw0)*KN))+BT.curMs*Math.cos(BT.curTo-hd0)));
BT.faced=BT.spec.fleets.some(F=>F.face);
BT.wayX=-Math.sin(hd0)*BT.way;BT.wayZ=Math.cos(hd0)*BT.way;
document.getElementById('btGauge').textContent=BT.gauge;
document.getElementById('btGauge').className='gauge '+(gaugeFleet.chip||'');
document.getElementById('btRange').textContent=
d.rng>=1000?(d.rng/1000).toFixed(1)+' km apart':d.rng+' m apart';
btPlace(false);
}
function btFoul(a,ah,b,bh){
const dx=b.tx-a.tx,dz=b.tz-a.tz,gap=(a.beam+b.beam)/4;
if(Math.hypot(dx,dz)>(a.loa+b.loa)/2+gap+1)return 0;
let m=1e9;
for(const h of[ah,ah+Math.PI/2,bh,bh+Math.PI/2]){
const ux=-Math.sin(h),uz=Math.cos(h);
const r=(s,q)=>Math.abs(ux*-Math.sin(q)+uz*Math.cos(q))*s.loa/2+Math.abs(ux*Math.cos(q)+uz*Math.sin(q))*s.room/2;
m=Math.min(m,r(a,ah)+r(b,bh)+gap-Math.abs(dx*ux+dz*uz));
}
return Math.max(0,m);
}
function btPlace(snap){
const set=[];
BT.ships.forEach(s=>{
const h=BT.fleetHd*Math.PI/180;
const ox=s.side===0?0:BT.sep.x,oz=s.side===0?0:BT.sep.z;
s.tx=ox-(s.sx*Math.cos(h)+s.sz*Math.sin(h));
s.tz=oz-s.sx*Math.sin(h)+s.sz*Math.cos(h);
const sc=BT.curDay&&BT.curDay.scat,k=BT.ships.indexOf(s);
if(sc&&s.side===0){s.tx+=sc*(2*btHash(k*2.1)-1);s.tz+=sc*(2*btHash(k*7.3+1)-1);}
const lies=btAnchored(s)?btRides():btLies(s,h+s.face);
if(BT.shoreGrid&&!btAfloat(s,s.tx,s.tz,lies)){
const vx=ox-s.tx,vz=oz-s.tz;
const len=Math.hypot(vx,vz),n=Math.max(1,Math.ceil(len/25));
for(let k=1;k<=n;k++){
const px=s.tx+vx*k/ n,pz=s.tz+vz*k/ n;
if(btAfloat(s,px,pz,lies)){s.tx=px;s.tz=pz;break;}
}
}
const x0=s.tx,z0=s.tz;
const clear=()=>!set.some(q=>btFoul(s,lies,q.s,q.h)>0)&&(!BT.shoreGrid||btAfloat(s,s.tx,s.tz,lies));
for(let r=4;r<=900&&!clear();r+=4){
const n=Math.max(8,Math.round(r*.8));
for(let k=0;k<n;k++){const a=h+Math.PI*(1+(k%2?-1:1)*Math.ceil(k/2)*2/ n);
s.tx=x0-Math.sin(a)*r;s.tz=z0+Math.cos(a)*r;if(clear())break;}
if(!clear()){s.tx=x0;s.tz=z0;}
}
set.push({s,h:lies});
if(snap){s.x=s.tx;s.z=s.tz;s.hd=lies;s.spd=s.thru=Math.max(0,-Math.sin(s.hd)*(BT.wayX+Math.sin(BT.curTo)*BT.curMs)+Math.cos(s.hd)*(BT.wayZ-Math.cos(BT.curTo)*BT.curMs));}
});
}
function btCanvas(){
BT.ships.forEach(s=>{
const furl=!s.fleetFurled&&btAnchored(s);
if(furl&&!s.furl){
const K=s.K;
if(!K.furlProto){
K.furlProto=window.SHIPS_HULL.buildShip(K.ves.hull,{furled:true,fleet:true});
window.SHIPS_HULL.castShadows(K.furlProto);
K.fk=0;
}
const f=++K.fk===1?K.furlProto:K.furlProto.clone();
f.rotation.y=Math.PI/2;
f.position.y=-(K.furlProto.userData.waterlineY||0);
s.obj.add(f);s.furl=f;
}
if(s.furl){s.furl.visible=furl;s.set.visible=!furl;}
s.heelK=furl||s.fleetFurled?.2:1;
});
}
function btAnchored(s){return BT.anc.length>0&&BT.anc.indexOf(s.side)>=0;}
function btRides(){
const w=1025*BT.curMs*BT.curMs,a=1.2*3*BT.tws*BT.tws,wTo=(BT.wind+180)*Math.PI/180;
const fx=-Math.sin(BT.curTo)*w-Math.sin(wTo)*a,fz=Math.cos(BT.curTo)*w+Math.cos(wTo)*a;
return Math.atan2(fx,-fz);
}
function btLies(s,want){
let rw=(want*180/ Math.PI-BT.wind)%360;
if(rw>180)rw-=360;if(rw<-180)rw+=360;
return polarSpeed(s.P,BT.tws,rw)>0?want:(BT.wind+(rw<0?-1:1)*polarBeat(s.P,BT.tws))*Math.PI/180;
}
function btHullTop(s,x,z,d){
const a=-Math.sin(d),c=Math.cos(d);let t=-1e9;
for(const u of[-.5,-.25,0, .25, .5])for(const v of[-.5,0, .5])t=Math.max(t,btElevLocal(x+(a*u*s.loa+c*v*s.beam),z+(c*u*s.loa-a*v*s.beam)));
return t;
}
function btAfloat(s,x,z,d){return btElevLocal(x,z)<=-2&&btHullTop(s,x,z,d)<=-.5;}
function btElevLocal(x,z){
if(!BT.shoreGrid)return-30;
const R=6371000.0;
const lat=BT.dayLatR+z/ R;
const lon=BT.dayLonR-x/(R*Math.max(.05,Math.cos(lat)));
return btShoreElev(lon*180/ Math.PI,lat*180/ Math.PI);
}
function btGridAt(G,W,H,B,lonDeg,latDeg){
const u=(lonDeg-B.lon0)/(B.lon1-B.lon0);
const v=(latDeg-B.lat0)/(B.lat1-B.lat0);
if(u<=0||u>=1||v<=0||v>=1)return null;
const x=Math.min(W-1.001,Math.max(0,u*W-.5));
const y=Math.min(H-1.001,Math.max(0,(1-v)*H-.5));
const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi;
const a=G[yi*W+xi]*(1-fx)+G[yi*W+xi+1]*fx;
const b=G[(yi+1)*W+xi]*(1-fx)+G[(yi+1)*W+xi+1]*fx;
return a*(1-fy)+b*fy;
}
function btTarget(){
const T=BT.tgt;
if(!T)return[0,0];
if(T.fire){
const F=BT.fire&&BT.fire.on?BT.fire.ships.filter(f=>isFinite(f.x)):[];
if(!F.length)return[0,0];
return[F.reduce((q,f)=>q+f.x,0)/ F.length,F.reduce((q,f)=>q+f.z,0)/ F.length];
}
const R=6371000.0,lat=T.lat*Math.PI/180;
return[-(T.lon*Math.PI/180-BT.dayLonR)*R*Math.cos(lat),(lat-BT.dayLatR)*R];
}
function btStreamOf(d){
const s=d&&(d.stream||(d.tide&&d.tide.s));
return Array.isArray(s)&&s.length===3?s:null;
}
function btShoreElev(lonDeg,latDeg){
const B=BT.shoreB;
if(!B||!BT.shoreGrid)return-30;
const e=BT.wideGrid?btGridAt(BT.wideGrid,BT.wideW,BT.wideH,BT.wideB,lonDeg,latDeg):null;
let f=btGridAt(BT.shoreGrid,BT.shoreW,BT.shoreH,B,lonDeg,latDeg);
if(f!==null&&BT.tide&&BT.tideGrid)f-=BT.tide*btGridAt(BT.tideGrid,BT.shoreW,BT.shoreH,B,lonDeg,latDeg);
if(f===null)return e===null?-30:e;
if(!BT.wideGrid)return f;
const m=Math.min(Math.min(lonDeg-B.lon0,B.lon1-lonDeg)*111195*Math.cos(latDeg*Math.PI/180),
Math.min(latDeg-B.lat0,B.lat1-latDeg)*111195);
const t=Math.min(1,Math.max(0,m/1500)),s=t*t*(3-2*t);
return(e===null?-30:e)+(f-(e===null?-30:e))*s;
}
const SHORE_PALS={
phrygana:{vegLo:[.335,.330,.230],vegHi:[.420,.385,.270],
rock:[.520,.480,.415],shoreC:[.560,.520,.450],
rockS:[.10,.38],bare:[220,420,.4],shoreHi:4.0},
polder:{vegLo:[.238,.318,.186],vegHi:[.330,.402,.226],
rock:[.760,.755,.700],shoreC:[.695,.655,.545],
rockS:[.18,.45],bare:[1e5,2e5,.0],shoreHi:9.0},
mudflat:{vegLo:[.242,.286,.178],vegHi:[.372,.352,.226],
rock:[.560,.545,.500],shoreC:[.470,.430,.360],
rockS:[.14,.42],bare:[1e5,2e5,.0],shoreHi:5.0},
};
function closeBasins(G,W,H,battle,sh,px){
const seen=new Uint8Array(G.length),q=[];
const put=i=>{if(!seen[i]&&G[i]<=0){seen[i]=1;q.push(i);}};
for(let x=0;x<W;x++){put(x);put((H-1)*W+x);}
for(let y=0;y<H;y++){put(y*W);put(y*W+W-1);}
for(const d of battle.campaign||[])for(const[lo,la]of[[d.lon,d.lat],[d.elon,d.elat]]){
const x=Math.floor((lo-sh.lon0)/(sh.lon1-sh.lon0)*W),y=Math.floor((sh.lat1-la)/(sh.lat1-sh.lat0)*H);
if(x>=0&&x<W&&y>=0&&y<H)put(y*W+x);
}
while(q.length){const i=q.pop(),x=i%W;
if(x>0)put(i-1);if(x<W-1)put(i+1);if(i>=W)put(i-W);if(i<G.length-W)put(i+W);}
const v=Math.round((.3+11000)/20000*65535);let n=0;
for(let i=0;i<G.length;i++)if(G[i]<=0&&!seen[i]){G[i]=.3;px[i*4]=v>>8;px[i*4+1]=v&255;n++;}
return n;
}
function btShoreLoad(battle){
const sh=battle.shore;
BT.shoreReady=false;BT.shoreGrid=null;BT.shoreFor=battle.id;
if(BT.land)BT.land.visible=false;
if(BT.sea)BT.sea.material.uniforms.uHasDepth.value=0;
if(!sh){BT.shoreReady=true;return;}
BT.wideGrid=null;
const dec=b=>createImageBitmap(b,{colorSpaceConversion:'none'});
Promise.all([window.fetchRetry(sh.src,'blob').then(dec),sh.wide?window.fetchRetry(sh.wide.src,'blob').then(dec):null])
.then(([img,imgW])=>{
if(BT.shoreFor!==battle.id)return;
let cvW=null;
if(imgW){
cvW=document.createElement('canvas');cvW.width=imgW.width;cvW.height=imgW.height;
const cw=cvW.getContext('2d',{willReadFrequently:true});cw.drawImage(imgW,0,0);
const iw=cw.getImageData(0,0,cvW.width,cvW.height),pw=iw.data,GW=new Float32Array(cvW.width*cvW.height);
for(let i=0;i<GW.length;i++)GW[i]=(pw[i*4]*256+pw[i*4+1])/65535*20000-11000;
if(closeBasins(GW,cvW.width,cvW.height,battle,sh.wide,pw))cw.putImageData(iw,0,0);
BT.wideGrid=GW;BT.wideW=cvW.width;BT.wideH=cvW.height;
BT.wideB={lon0:sh.wide.lon0,lat0:sh.wide.lat0,lon1:sh.wide.lon1,lat1:sh.wide.lat1};
}
const cv=document.createElement('canvas');
cv.width=img.width;cv.height=img.height;
const cx=cv.getContext('2d',{willReadFrequently:true});
cx.drawImage(img,0,0);
const im=cx.getImageData(0,0,cv.width,cv.height),px=im.data;
const G=new Float32Array(cv.width*cv.height);
for(let i=0;i<G.length;i++)
G[i]=(px[i*4]*256+px[i*4+1])/65535*20000-11000;
const TG=new Float32Array(G.length);
for(let i=0;i<G.length;i++)TG[i]=px[i*4+2]/255;
if(closeBasins(G,cv.width,cv.height,battle,sh,px))cx.putImageData(im,0,0);
BT.shoreGrid=G;BT.tideGrid=TG;BT.shoreW=cv.width;BT.shoreH=cv.height;
BT.shoreB={lon0:sh.lon0,lat0:sh.lat0,lon1:sh.lon1,lat1:sh.lat1};
if(!BT.scene){BT.shoreReady=true;return;}
if(!BT.land){
BT.land=new THREE.Mesh(radialDisc(6,42000,240,288,6371000.0),
new THREE.ShaderMaterial({
vertexShader:SHADERS['BT_LAND_VERT.vert'],fragmentShader:SHADERS['BT_LAND_FRAG.frag'],defines:{BT_TIDE:1},
uniforms:{
uTide:{value:BT.tide||0},
uShore:{value:null},uB:{value:new THREE.Vector4()},
uDay:{value:new THREE.Vector2()},
uSun:{value:BT.sunDir},
uCam:{value:new THREE.Vector3()},
uVegLo:{value:new THREE.Vector3()},uVegHi:{value:new THREE.Vector3()},
uRock:{value:new THREE.Vector3()},uShoreC:{value:new THREE.Vector3()},
uRockS:{value:new THREE.Vector2()},uBare:{value:new THREE.Vector3()},
uShoreHi:{value:4.0},
uShoreW:{value:null},uBW:{value:new THREE.Vector4()},
},
}));
BT.land.rotation.x=-Math.PI/2;
BT.land.frustumCulled=false;
BT.scene.add(BT.land);
}
const tex=new THREE.CanvasTexture(cv);
tex.minFilter=THREE.LinearFilter;tex.magFilter=THREE.LinearFilter;
tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;tex.generateMipmaps=false;
tex.colorSpace=THREE.NoColorSpace;
tex.flipY=false;
const U=BT.land.material.uniforms;
U.uShore.value=tex;
U.uB.value.set(sh.lon0,sh.lat0,sh.lon1,sh.lat1);
U.uDay.value.set(BT.dayLonR,BT.dayLatR);
const US=BT.sea.material.uniforms;
US.uDepth.value=tex;US.uShoreB.value.copy(U.uB.value);US.uAnchor.value.copy(U.uDay.value);US.uHasDepth.value=2;
if(cvW){
const tw=new THREE.CanvasTexture(cvW);
tw.minFilter=tw.magFilter=THREE.LinearFilter;tw.wrapS=tw.wrapT=THREE.ClampToEdgeWrapping;
tw.generateMipmaps=false;tw.colorSpace=THREE.NoColorSpace;tw.flipY=false;
U.uShoreW.value=US.uShoreW.value=tw;
U.uBW.value.set(sh.wide.lon0,sh.wide.lat0,sh.wide.lon1,sh.wide.lat1);US.uBW.value.copy(U.uBW.value);
}else{U.uBW.value.set(0,0,0,0);US.uBW.value.set(0,0,0,0);}
if(!SHORE_PALS[sh.veg])
console.warn('shore veg "'+sh.veg+'" names no palette — wearing phrygana as a LABELLED fallback');
const pal=SHORE_PALS[sh.veg]||SHORE_PALS.phrygana;
U.uVegLo.value.fromArray(pal.vegLo);U.uVegHi.value.fromArray(pal.vegHi);
U.uRock.value.fromArray(pal.rock);U.uShoreC.value.fromArray(pal.shoreC);
U.uRockS.value.fromArray(pal.rockS);U.uBare.value.fromArray(pal.bare);
U.uShoreHi.value=pal.shoreHi;
BT.land.visible=true;
BT.shoreReady=true;
btPlace(typeof FROZEN!=='undefined'&&FROZEN);
})
.catch(e=>{console.warn('shore failed to load:',e);BT.shoreReady=true;});
}
function btGoDay(n){
const C=BT.spec&&BT.spec.campaign;
if(!C)return;
btSetPlaying(false);
BT.day=Math.max(0,Math.min(C.length-1,n|0));
const sl=document.getElementById('btDay');
if(sl)sl.value=BT.day;
btSetDay();
btPlace(true);
}
function btSetPlaying(on){
BT.playing=on;
BT.dayT=0;
const b=document.getElementById('btPlay');
if(b)b.textContent=on?'Pause':'Play';
}
function btClose(){
BT.on=false;
document.getElementById('battle').classList.add('hidden');
}
function btResize(){
if(!BT.renderer)return;
const el=document.getElementById('battle');
const w=el.clientWidth||innerWidth,h=el.clientHeight||innerHeight;
BT.renderer.setSize(w,h,false);
BT.cam.aspect=w/ h;BT.cam.updateProjectionMatrix();
}
const KN=.5144;
function btFrame(now,dt){
if(!BT.on)return;
BT.t+=dt;
const windTo=(BT.wind+180)*Math.PI/180;
const fromWind=windTo+Math.PI;
const action=!!BT.spec.campaign[BT.day].a&&!!BT.spec.powder;
const[cx,cz]=btTarget();
BT.cam.position.set(cx+BT.dist*Math.cos(BT.lat)*Math.sin(BT.lon),
BT.eye+BT.dist*Math.sin(BT.lat)+Math.sin(BT.t*.5)*1.2,
cz+BT.dist*Math.cos(BT.lat)*Math.cos(BT.lon));
BT.cam.lookAt(cx,12,cz);
BT.tgtXZ=[cx,cz];
BT.over.x+=BT.wayX*dt;BT.over.y+=BT.wayZ*dt;
const strX=-Math.sin(BT.curTo)*BT.curMs,strZ=Math.cos(BT.curTo)*BT.curMs,hd0=BT.fleetHd*Math.PI/180;
BT.ships.forEach(s=>{
const anchored=btAnchored(s);
const dx=s.tx-s.x,dz=s.tz-s.z,dist=Math.hypot(dx,dz);
let wantKn=0;
if(!anchored){
const close=dist>1?polarSpeed(s.P,BT.tws,90)*KN*Math.min(1,dist/40)/ dist:0;
let vx=dx*close,vz=dz*close;
const ahead=-Math.sin(hd0)*vx+Math.cos(hd0)*vz;
if(BT.way>0&&ahead<-.75*BT.way){const cut=-.75*BT.way-ahead;vx+=-Math.sin(hd0)*cut;vz+=Math.cos(hd0)*cut;}
vx+=BT.wayX-strX;vz+=BT.wayZ-strZ;
wantKn=Math.hypot(vx,vz)/ KN;
const backs=BT.faced&&dist<60&&polarSpeed(s.P,BT.tws,0)>0;
if(backs)wantKn=Math.max(-.6*polarSpeed(s.P,BT.tws,0),(-Math.sin(hd0+s.face)*vx+Math.cos(hd0+s.face)*vz)/ KN);
const want=btLies(s,!backs&&wantKn>.1?Math.atan2(-vx,vz):hd0+s.face);
let e=want-s.hd;
while(e>Math.PI)e-=2*Math.PI;
while(e<-Math.PI)e+=2*Math.PI;
s.hd+=Math.max(-.30*dt,Math.min(.30*dt,e));
}
let rel=(s.hd-fromWind)*180/ Math.PI;
while(rel>180)rel-=360;
while(rel<-180)rel+=360;
if(anchored){
s.spd+=(0-s.spd)*Math.min(1,dt*.6);
let e=btRides()-s.hd;while(e>Math.PI)e-=2*Math.PI;while(e<-Math.PI)e+=2*Math.PI;
s.hd+=Math.max(-.05*dt,Math.min(.05*dt,e));
s.thru=BT.curMs*Math.cos(s.hd-BT.curTo+Math.PI);
}else{
const kn=Math.min(wantKn,polarSpeed(s.P,BT.tws,rel));
s.spd+=(kn*KN-s.spd)*Math.min(1,dt*.4);
s.thru=s.spd;
const nx=s.x+(-Math.sin(s.hd)*s.spd+strX-BT.wayX)*dt;
const nz=s.z+(Math.cos(s.hd)*s.spd+strZ-BT.wayZ)*dt;
if(!BT.shoreGrid||(btElevLocal(nx,nz)<=-2&&btHullTop(s,nx,nz,s.hd)<=Math.max(-.5,btHullTop(s,s.x,s.z,s.hd)))){s.x=nx;s.z=nz;}
else s.spd*=.85;
}
const o=s.obj;
o.position.set(s.x,0,s.z);
o.rotation.set(0,-s.hd,0);
const off=Math.hypot(s.x-BT.cam.position.x,s.z-BT.cam.position.z);
const ride=SHIPS_SEA.rideWater(o,s.x,s.z,-s.hd,'z',s.loa,BT.t,BT.waves,s.beam,s.draught,BT.over,off,BT.mesh);
o.position.y=ride.y-off*off/(2*6371000);
const heel=Math.sin(rel*Math.PI/180)*(.035+BT.force*.013)*s.heelK;
o.rotateZ(heel);
s.off=off;
if(action&&Math.random()<dt*1.9)btPuff(s.x,s.z,s.hd,s.loa);
});
btStepFire(dt,strX,strZ,windTo);
const U=BT.sea.material.uniforms;
const W=BT.ships.filter(s=>s.thru>.08).sort((a,b)=>a.off-b.off).slice(0,BT_WAKES);
W.forEach((s,i)=>{U.uWakePose.value[i].set(s.x,s.z,-Math.sin(s.hd),Math.cos(s.hd));U.uWakeBody.value[i].set(s.loa,s.beam,s.thru/ KN,SHIPS_SEA.wakeReach2(s.loa,s.beam,s.thru/ KN));});
U.uWakeN.value=W.length;
if(W.length){
const R2=W.map((s,i)=>Math.sqrt(U.uWakeBody.value[i].w)),lo=[1e9,1e9],hi=[-1e9,-1e9];
W.forEach((s,i)=>{[s.x,s.z].forEach((c,k)=>{lo[k]=Math.min(lo[k],c-R2[i]);hi[k]=Math.max(hi[k],c+R2[i]);});});
const size=Math.max(hi[0]-lo[0],hi[1]-lo[1])+1,cell=size/64,G=U.uWakeGrid.value.image.data,T=U.uWakeTab.value.image.data;
G.fill(0);U.uWakeHub.value.set(lo[0],lo[1],1/ size);
W.forEach((s,i)=>{
const P=U.uWakePose.value[i],Q=U.uWakeBody.value[i],reach=Math.sqrt(Q.w),m=cell*.75;
T.set([P.x,P.y,P.z,P.w],i*4);T.set([Q.x,Q.y,Q.z,0],(BT_WAKES+i)*4);
const c0=Math.max(0,Math.floor((s.x-reach-lo[0])/ cell)),c1=Math.min(63,Math.floor((s.x+reach-lo[0])/ cell));
const r0=Math.max(0,Math.floor((s.z-reach-lo[1])/ cell)),r1=Math.min(63,Math.floor((s.z+reach-lo[1])/ cell));
const len=Math.max(Q.x*.5,Q.x*6*Math.min(1.5,Math.max(.25,Q.z/16)));
for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
const dx=lo[0]+(c+.5)*cell-s.x,dz=lo[1]+(r+.5)*cell-s.z,al=-(dx*P.z+dz*P.w),ac=Math.abs(-dx*P.w+dz*P.z);
if(al>len+m||al<-Q.x/2-Q.y-m||ac>Math.max(0,al+Q.x/2)*.3536+Q.y*1.7+m*1.4)continue;
for(let k=(r*64+c)*4,e=k+4;k<e;k++)if(!G[k]){G[k]=i+1;break;}
}
});
U.uWakeGrid.value.needsUpdate=U.uWakeTab.value.needsUpdate=true;
}else U.uWakeHub.value.set(0,0,0);
U.uRip.value=SHIPS_SEA.rippleRange(BT.cam,BT.renderer.domElement.height);
btStepSmoke(dt,windTo);
const nearM=Math.max(.5,Math.min(120,(BT.cam.position.y-60)*.25));
if(Math.abs(nearM-BT.cam.near)>.02*BT.cam.near){BT.cam.near=nearM;BT.cam.updateProjectionMatrix();}
BT.sky.position.set(BT.cam.position.x,0,BT.cam.position.z);
BT.sea.material.uniforms.uTime.value=BT.t;
BT.sea.material.uniforms.uCam.value.copy(BT.cam.position);
if(BT.land&&BT.land.visible)BT.land.material.uniforms.uCam.value.copy(BT.cam.position);
BT.sea.position.set(BT.cam.position.x,0,BT.cam.position.z);
BT.seaBack.position.copy(BT.sea.position);BT.seaBack.visible=BT.sea.material.uniforms.uHasDepth.value>1.5;
if(BT.playing){
BT.dayT=(BT.dayT||0)+dt;
if(BT.dayT>9.0){
BT.dayT=0;
BT.day=(BT.day+1)%BT.spec.campaign.length;
document.getElementById('btDay').value=BT.day;
btSetDay();
}
}
window.SHIPS_HULL.fitSun(BT.sun,BT.keyDir,new THREE.Vector3(BT.tgtXZ[0],12,BT.tgtXZ[1]),Math.max(60,Math.min(1500,BT.dist*.6)));
const key=[BT.spec.id,BT.day,BT.t,BT.dist,BT.tgtXZ[0],BT.tgtXZ[1],BT.ships.length,BT.shoreReady,BT.ships.reduce((q,s)=>q+s.x+s.z,0)].join();
BT.renderer.shadowMap.autoUpdate=false;
if(key!==BT.shadowKey){BT.shadowKey=key;BT.renderer.shadowMap.needsUpdate=true;}
window.SHIPS_HULL.setLight(BT.keyDir,null,BT.sunK,BT.skyK,BT.tint,BT.fire&&BT.fire.on&&BT.sea.material.uniforms.uFire.value);
BT.renderer.render(BT.scene,BT.cam);
}
const BT_FIRE=8,FIRE_F=34,FIRE_S=26;
function btHash(x){const v=Math.sin(x*12.9898+78.233)*43758.5453;return v-Math.floor(v);}
function btFirePts(n,add){
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
g.setAttribute('size',new THREE.BufferAttribute(new Float32Array(n),1));
g.setAttribute('col',new THREE.BufferAttribute(new Float32Array(n*4),4));
const P=new THREE.Points(g,new THREE.ShaderMaterial({
transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,
uniforms:{uPx:{value:1000}},
vertexShader:`attribute float size; attribute vec4 col; uniform float uPx; varying vec4 vC;
void main(){ vC=col; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*uPx/-mv.z; gl_Position=projectionMatrix*mv; }`,
fragmentShader:`varying vec4 vC;
void main(){ float r=length(gl_PointCoord-0.5); if(r>0.5) discard;
gl_FragColor=vec4(vC.rgb, vC.a*smoothstep(0.5,${add ? '0.0' : '0.15'},r)); }`}));
P.frustumCulled=false;P.renderOrder=add?12:11;BT.scene.add(P);
return P;
}
function btFire(d){
const F=BT.spec.fireShip&&d.fire;
if(F&&!BT.fire){
const ves=fleetShip(BT.spec,BT.spec.fireShip),proto=window.SHIPS_HULL.buildShip(ves.hull,{fleet:true,set:BT.spec.fireSet});
window.SHIPS_HULL.castShadows(proto);
BT.fire={ves,ships:[],flame:btFirePts(BT_FIRE*FIRE_F,true),smoke:btFirePts(BT_FIRE*FIRE_S,false)};
for(let i=0;i<BT_FIRE;i++){
const o=i?proto.clone():proto,holder=new THREE.Group();
o.rotation.y=Math.PI/2;o.position.y=-(proto.userData.waterlineY||0);
holder.add(o);BT.scene.add(holder);BT.fire.ships.push({obj:holder,deck:ves.hull.freeboard||3});
}
}
if(!BT.fire)return;
const on=!!F,U=BT.sea.material.uniforms.uFire.value;
BT.fire.on=on;BT.fire.flame.visible=BT.fire.smoke.visible=on;
BT.fire.ships.forEach((f,i)=>{
f.obj.visible=on;U[i].w=0;
if(!on)return;
const mLat=111132,mLon=111320*Math.cos(d.lat*Math.PI/180),cs=BT.curTo,w=75;
const a=(i-(BT_FIRE-1)/2)*w,b=(btHash(i*3.7)- .5)*120;
f.x=-(d.fire[0]-d.lon)*mLon+Math.cos(cs)*a-Math.sin(cs)*b;
f.z=(d.fire[1]-d.lat)*mLat+Math.sin(cs)*a+Math.cos(cs)*b;
f.hd=(d.w+180+20+(btHash(i*5.1)- .5)*50)*Math.PI/180;
f.reach=d.fire[2]|| .5;U[i].w=1;
});
}
function btStepFire(dt,strX,strZ,windTo){
const B=BT.fire;if(!B||!B.on)return;
const ves=B.ves,L=ves.hull.loa,Bm=ves.hull.beam,wx=-Math.sin(windTo),wz=Math.cos(windTo),U=BT.sea.material.uniforms.uFire.value;
const fp=B.flame.geometry.attributes,sp=B.smoke.geometry.attributes,uPx=BT.renderer.domElement.height/(2*Math.tan(BT.cam.fov*Math.PI/360));
B.flame.material.uniforms.uPx.value=B.smoke.material.uniforms.uPx.value=uPx;
B.ships.forEach((f,i)=>{
f.x+=(strX+wx*KN-BT.wayX)*dt;f.z+=(strZ+wz*KN-BT.wayZ)*dt;
const o=f.obj,off=Math.hypot(f.x-BT.cam.position.x,f.z-BT.cam.position.z);
o.position.set(f.x,0,f.z);o.rotation.set(0,-f.hd,0);
o.position.y=SHIPS_SEA.rideWater(o,f.x,f.z,-f.hd,'z',L,BT.t,BT.waves,Bm,ves.hull.draught,BT.over,off,BT.mesh).y;
const ax=-Math.sin(f.hd),az=Math.cos(f.hd),y0=o.position.y+f.deck+1;
const at=(u,v)=>[f.x+ax*u*L-az*v*Bm,f.z+az*u*L+ax*v*Bm];
U[i].set(f.x+ax*L*(.5-f.reach/2),y0+6,f.z+az*L*(.5-f.reach/2),1);
for(let j=0;j<FIRE_F;j++){
const k=i*FIRE_F+j,r1=btHash(k),r2=btHash(k+ .31),r3=btHash(k+ .57),r4=btHash(k+ .83);
const ph=(BT.t/(1.2+r1)+r2)%1,[x,z]=at(.5-r3*f.reach,(r4- .5)* .8),hgt=ph*(10+14*r1);
fp.position.setXYZ(k,x+wx*hgt* .4,y0+hgt,z+wz*hgt* .4);
fp.size.setX(k,(6+8*r2)*(1- .55*ph));
fp.col.setXYZW(k,1, .82- .5*ph, .45- .4*ph,Math.sin(Math.PI*Math.min(1,ph*1.3))* .8);
}
for(let j=0;j<FIRE_S;j++){
const k=i*FIRE_S+j,r1=btHash(k+9.1),r2=btHash(k+9.4),r3=btHash(k+9.7);
const life=16+10*r1,ph=(BT.t/ life+r2)%1,up=14+ph*110,run=ph*life*(1.2+BT.force* .9);
const[x,z]=at(.5-r3*f.reach,0),lit=Math.exp(-up/28)* .9;
sp.position.setXYZ(k,x+wx*run,y0+up,z+wz*run);
sp.size.setX(k,12+ph*75);
sp.col.setXYZW(k, .05+lit, .045+lit* .42, .04+lit* .12,Math.min(1,ph*8)*(1-ph)* .85);
}
});
[fp,sp].forEach(a=>{a.position.needsUpdate=a.size.needsUpdate=a.col.needsUpdate=true;});
}
function btPuff(x,z,hd,loa){
const s=BT.sp.find(p=>p.life<0);
if(!s)return;
const side=Math.random()<.5?1:-1;
const along=(Math.random()-.5)*loa*.8;
s.x=x-Math.sin(hd)*along-Math.cos(hd)*side*loa*.16;
s.z=z+Math.cos(hd)*along-Math.sin(hd)*side*loa*.16;
s.y=4+Math.random()*4;
s.life=0;s.max=7.0+Math.random()*5.0;
s.vx=-Math.cos(hd)*side*7;s.vz=-Math.sin(hd)*side*7;
}
function btStepSmoke(dt,windTo){
const g=BT.smoke.geometry;
const p=g.attributes.position,sz=g.attributes.size,al=g.attributes.alpha;
const w=1.2+BT.force*.9;
BT.sp.forEach((s,i)=>{
if(s.life<0){al.setX(i,0);return;}
s.life+=dt;
if(s.life>s.max){s.life=-1;al.setX(i,0);return;}
const f=s.life/ s.max;
s.vx*=.94;s.vz*=.94;
s.x+=(s.vx-Math.sin(windTo)*w)*dt;
s.z+=(s.vz+Math.cos(windTo)*w)*dt;
s.y+=1.5*dt;
p.setXYZ(i,s.x,s.y,s.z);
sz.setX(i,11+f*58);
al.setX(i,Math.sin(Math.min(1,f*3.2)*Math.PI*.5)*(1-f));
});
p.needsUpdate=true;sz.needsUpdate=true;al.needsUpdate=true;
}
addEventListener('resize',btResize);
window.SHIPS_BT={btTarget,btStreamOf,btRides,btCanvas,btFire,btStepFire,btSetDay,btSunOf,sunDecl,closeBasins,btOpen,btClose,btFrame,btGoDay,btYear,formStation,fleetShip,btShoreElev,btElevLocal,btShoreLoad,SHORE_PALS,BT};