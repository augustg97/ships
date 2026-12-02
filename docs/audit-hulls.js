(async function auditHulls(){
const list=(typeof APP!=='undefined'&&(APP.vessels.vessels||APP.vessels))||[];
const problems=[];
const rows=[];
const say=(id,rule,detail)=>problems.push({id,rule,detail});
const PROV=(typeof APP!=='undefined'&&APP.loadProvenance)
?await APP.loadProvenance():{split:false,merged:0,missed:[]};
if(PROV.split&&PROV.merged===0)
say('(record)','a split provenance file that merged nothing',
'data/provenance.json was served and no string of it found a record');
for(const m of PROV.missed)
say(m.split(':')[0],'a provenance string with no home',
`${m} — the path finds no object in the record to hold it`);
const SIDE_WORD=['starboard','centreline','port'];
const sideOf=z=>SIDE_WORD[Math.sign(+z)+1];
const sweptForeX=(H,y)=>{const wl=18+4/12,h=y>=0?wl+y/.3048:wl*(1+y/ H.draught),d=Math.max(0,23.75-h);
return H.stem.fpX+.3048*(24-Math.sqrt(Math.pow(25+2/12,2)-d*d));};
const loftDeckX=(H,u)=>{
if(H.stem&&H.stem.form==='swept'&&u<H.forefoot){const k=(H.forefoot-u)/ H.forefoot;return(u-.5)*H.lwl+(sweptForeX(H,5)+17*.0254+H.lwl/2)*k*k;}
const rs=Math.min(1,Math.max(0,H.loa-H.lwl)/(((H.stemRake||0)+(H.sternRake||0))*H.loa||1));
let r=0;
if(u<H.forefoot){const k=(H.forefoot-u)/ H.forefoot;r=-(H.stemRake||0)*rs*k*k*H.loa;}
else if(u>1-H.run){const k=(u-(1-H.run))/ H.run;r=(H.sternRake||0)*rs*k*k*H.loa;}
return(u-.5)*H.lwl+r;
};
const islandsBuilt=new WeakMap();
const islandDeckAtX=(H,xq,grp)=>{
if(!(H&&H.islands&&Array.isArray(H.islands.list)))return null;
if(!islandsBuilt.has(grp)){let f=false;grp.traverse(o=>{const p=o.userData&&o.userData.part;if(p&&p.key==='forecast')f=true;});islandsBuilt.set(grp,f);}
if(!islandsBuilt.get(grp))return null;
let a=0,b=1;
for(let i=0;i<40;i++){const m=(a+b)/2;if(loftDeckX(H,m)<xq)a=m;else b=m;}
{const Ht=SHIPS_HULL.hullSurface(H);return(Ht.topDeck||Ht.islandDeck)((a+b)/2);}
};
{
const spend=s=>String(s==null?'':s)
.replace(/\*\*([^*]+)\*\*/g,'$1').replace(/\*([^*\n]+)\*/g,'$1');
const sweep=(coll,items)=>(items||[]).forEach(it=>{
const id=`data:${coll}/${it.id || it.name || '?'}`;
(it.rows||[]).forEach((r,i)=>[0,1].forEach(j=>{
if(spend(r[j]).includes('*'))
say(id,'an asterisk the renderer cannot spend',
`rows[${i}][${j}] = ${JSON.stringify(String(r[j]).slice(0, 60))}`);
}));
for(const f of['cite','text'])
if(spend(it[f]).includes('*'))
say(id,'an asterisk the renderer cannot spend',
`${f} = ${JSON.stringify(String(it[f]).slice(0, 60))}`);
});
const V=(APP.voyages&&(APP.voyages.voyages||APP.voyages))||[];
const C=(APP.chapters&&APP.chapters.chapters)||[];
const B=(APP.battles&&APP.battles.battles)||[];
const P=(APP.ports&&APP.ports.ports)||[];
sweep('vessels',list);
sweep('voyages',V);
sweep('chapters',C);
sweep('battles',B);
sweep('ports',P);
const titles=(coll,items,fields)=>(items||[]).forEach(it=>{
const id=`data:${coll}/${it.id || it.name || it.title || '?'}`;
for(const f of fields)
if(String(it[f]==null?'':it[f]).includes('*'))
say(id,'an asterisk in a title slot',
`${f} = ${JSON.stringify(String(it[f]).slice(0, 60))}`);
(it.legs||[]).forEach((l,i)=>{
if(String(l.name==null?'':l.name).includes('*'))
say(id,'an asterisk in a title slot',
`legs[${i}].name = ${JSON.stringify(String(l.name).slice(0, 60))}`);
});
});
titles('vessels',list,['name','sub']);
titles('voyages',V,['name','dates']);
titles('chapters',C,['title','short','years','stat','lede']);
titles('battles',B,['name','date','campaign']);
titles('ports',P,['name','modern','eyebrow','kind']);
}
for(const v of list){
if(v.polar&&v.polar.floor){
const fb=v.polar.floor;
if(!/^(oar|paddle|steam|motor)$/.test(fb.by||''))
say(v.id,'speed floor with no means',`floor.by = ${JSON.stringify(fb.by)}`);
else if(/steam|\bihp\b|\bbhp\b/i.test(fb.source||'')&&!/^(steam|motor)$/.test(fb.by))
say(v.id,'floor attests steam but claims muscle',
`floor.by = ${fb.by}; the floor's own source says steam`);
}
if(!v.hull)continue;
const H=v.hull;
const isSegCrossjack=mk=>!!(H&&mk&&mk.rig==='square'&&!mk.yards&&(mk.only||3)>1
&&(H.masts||[]).length>=3&&mk.at===Math.max(...(H.masts||[]).map(m2=>m2.at)));
{
const hullRow=(v.rows||[]).find(r=>Array.isArray(r)&&/^hull$/i.test(String(r[0]).trim()));
const timber=!/^(steel|iron)$/.test(String(H.build||''));
const names=timber&&hullRow&&/castle|\bpoop\b/i.test(String(hullRow[1]));
const declares=!!(H.castle||H.castles||H.poop||(H.islands&&H.islands.list));
if(names&&!declares)
say(v.id,'a hull whose record names a castle it does not declare',`Hull row: '${hullRow[1]}'; no castle, castles, poop, islands or raised ends in the data`);
if(H.castles&&!H.castlesProvenance)
say(v.id,'castles with no provenance','hull.castles declared, hull.castlesProvenance absent');
if(H.castles)for(const end of['fore','aft']){
const c=H.castles[end];if(!c)continue;
if(!(Array.isArray(c)&&c.length===3&&c[0]>=0&&c[1]<=1&&c[1]>c[0]&&c[2]>=1))
say(v.id,'a castle declared out of shape',`castles.${end} = ${JSON.stringify(c)}; want [fromU, toU, tiers]`);
}
}
if(H.deck){
if(!/^(teak|hinoki|pine|wood|steel|bare)$/.test(H.deck.covering||''))
say(v.id,'deck covering unknown to the model',
`hull.deck.covering = ${JSON.stringify(H.deck.covering)}; the registry `
+'draws teak/hinoki/pine/wood/steel/bare, and an unknown word falls back to '
+'the heuristic silently');
else if(!(H.deck.provenance&&H.deck.provenance.length>20))
say(v.id,'deck covering with no provenance',
`hull.deck.covering = ${H.deck.covering} but no source is recorded`);
}
if((H.year||0)<1950){
const recordText=JSON.stringify([v.rows||[],(v.polar||{}).anchor||{},
(v.polar||{}).floor||{},v.sub||'']);
if(/steam|\bihp\b|\bbhp\b/i.test(recordText)&&!(H.funnels>=1))
say(v.id,'steam attested, no funnel drawn',
`year ${H.year}; record says steam; hull.funnels = ${H.funnels}`);
}
if(H.tierBands&&H.tierBands.groups){
const[hA2,hB2]=H.houseAt||[.10,.90];
for(const ti in H.tierBands.groups)
for(const gr of H.tierBands.groups[ti]){
if(!(gr[0]<gr[1]))
say(v.id,'window group inverted',`tier ${ti} group [${gr[0]}, ${gr[1]}]`);
if(gr[0]<hA2-.03||gr[1]>hB2+.03)
say(v.id,'window group outside its wall',
`tier ${ti} group [${gr[0]}, ${gr[1]}] vs house ${hA2}-${hB2}`);
}
}
if(H.hullRows&&H.hullRows.groups){
for(const gr of H.hullRows.groups){
if(!(gr.u[0]<gr.u[1])||gr.u[0]<0||gr.u[1]>1)
say(v.id,'hull row group off the hull',`u [${gr.u[0]}, ${gr.u[1]}]`);
if(gr.hM[1]>(H.freeboard||6)+.01||gr.hM[0]<0||!(gr.hM[0]<gr.hM[1]))
say(v.id,'hull row beyond the freeboard',
`hM [${gr.hM[0]}, ${gr.hM[1]}] vs freeboard ${H.freeboard}`);
}
}
if(H.tierBands&&H.tierBands.bandsM&&H.tierFloorsM){
const nT=H.decks||0;
const fl=i=>i<=0?(H.freeboard||0)
:i>=nT?(H.houseTopM!==undefined?H.houseTopM:Infinity)
:(H.tierFloorsM[i-1]!==undefined?H.tierFloorsM[i-1]:Infinity);
for(const ti in H.tierBands.bandsM){
const bm=H.tierBands.bandsM[ti],i=+ti;
if(!(bm[0]<bm[1])||bm[0]<fl(i)-.01||bm[1]>fl(i+1)+.01)
say(v.id,'tier band outside its tier',
`tier ${ti} band ${bm[0]}-${bm[1]} m vs floors ${fl(i)}-${fl(i + 1)}`);
}
}
if(H.cluster&&H.cluster.domes){
const[hA3,hB3]=H.houseAt||[.10,.90];
for(const dm of H.cluster.domes){
if(dm.onTier===undefined)continue;
const aft=(H.tierAftU&&H.tierAftU[dm.onTier]!==undefined)
?H.tierAftU[dm.onTier]:hB3;
if(dm.u<hA3-.01||dm.u>aft+.01)
say(v.id,'dome past its terrace',
`dome u ${dm.u} on tier ${dm.onTier}, terrace ends ${aft}`);
}
}
if(H.sternSteps){
const ss=H.sternSteps.steps||[];
for(let i=0;i<ss.length;i++){
const st=ss[i];
if(!(st.u[0]<st.u[1])||st.u[0]<0||st.u[1]>1)
say(v.id,'stern step span inverted',`step ${i} u [${st.u[0]}, ${st.u[1]}]`);
if(i&&Math.abs(ss[i-1].u[1]-st.u[0])>.001)
say(v.id,'stern steps not contiguous',
`step ${i - 1} ends ${ss[i - 1].u[1]}, step ${i} starts ${st.u[0]}`);
if(i&&st.topM[0]>ss[i-1].topM[1]+.05)
say(v.id,'stern cap line ascends aft',
`step ${i} fwd top ${st.topM[0]} m over step ${i - 1} aft top ${ss[i - 1].topM[1]} m`);
if(st.deckM!==undefined){
const para=Math.min(st.topM[0],st.topM[1])-st.deckM;
if(para<.4||para>2.0)
say(v.id,'stern parapet off human height',
`step ${i} deck ${st.deckM} m under cap ${st.topM} m — parapet ${para.toFixed(2)} m`);
if(st.deckM>(H.freeboard||6))
say(v.id,'stern step deck above the freeboard',
`step ${i} deck ${st.deckM} m on ${H.freeboard} m freeboard`);
}
}
}
let g=null;
try{g=SHIPS_HULL.buildShip(H,{fine:true});}
catch(e){say(v.id,'BUILD THREW',e.message);continue;}
const tagOf=o=>{for(let e=o;e;e=e.parent)
if(e.userData&&e.userData.part)return e.userData.part;
return null;};
const NONBEARING=new Set(['stay','shroud','halyard','brace','lift',
'sheet','tack','ratline','oar','mast','parrel']);
const HSlo=(H.masts||[]).some(mk=>mk.truckWLM!==undefined)?SHIPS_HULL.hullSurface(H):null;
const tabRow=mk=>{const i=(H.masts||[]).indexOf(mk);return H.sparTable&&i>=0&&H.sparTable.masts?H.sparTable.masts[i]:null;};
const HStab=H.sparTable&&H.sheerTable?SHIPS_HULL.hullSurface(H):null;
const tabStep=mk=>{const r=tabRow(mk),W=H.sheerTable.waterlineOverRabbetFt;return HStab.deck(mk.at)+(W[0]*12+W[1])*.0254-(r.step.cuttingDownIn+r.step.keelsonIn+r.step.stepIn)*.0254;};
const lowerOf=mk=>{
if(tabRow(mk))return(tabRow(mk).lengthFt[0]*12+tabRow(mk).lengthFt[1])*.0254-tabStep(mk);
if(mk.rig==='square'&&mk.mastHeightsM&&mk.mastHeightsM.top>0)return mk.mastHeightsM.top/.90;
if(mk.rig==='lateen'&&mk.lateenTopmast&&mk.lateenTopmast.topOfLower>0&&mk.mastHeightsM&&mk.mastHeightsM.top>0)
return mk.mastHeightsM.top/ mk.lateenTopmast.topOfLower;
if(mk.rig==='gaff'&&mk.topmast&&mk.truckM!==undefined&&mk.capFrac!==undefined)
return mk.truckM*mk.capFrac;
if(mk.truckWLM!==undefined&&(mk.rig==='pole'||mk.rig==='none'))
return mk.truckWLM-HSlo.deck(mk.at);
if(mk.truckM!==undefined&&mk.rig==='square'){
const K=mk.only===1?1.0:mk.only===2?.88+.60
:.88*(1+.60)+.30;
return mk.truckM/ K;
}
return mk.heightM!==undefined?mk.heightM
:(mk.height||0)*(H.lwl+H.beam)/2
-(H.mastStep&&H.mastStep.belowDeckM>0?H.mastStep.belowDeckM:0);
};
{
const bad={};
g.traverse(o=>{
if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;
const a=o.geometry.attributes.position.array;
for(let i=0;i<a.length;i++)
if(!Number.isFinite(a[i])){
const p=tagOf(o);
bad[(p&&p.name)||o.geometry.type]=true;
return;
}
});
const names=Object.keys(bad);
if(names.length)
say(v.id,'geometry with non-finite vertices',
`NaN positions in: ${names.join(', ')} — the black-canvas class`);
}
{
const bad=[];
g.traverse(o=>{
if(!o.isMesh||!o.geometry||!o.geometry.index)return;
const ia=o.geometry.index.array;
const seen=new Set();let dup=0;
for(let i=0;i<ia.length;i+=3){
const t=[ia[i],ia[i+1],ia[i+2]].sort((a,b)=>a-b).join(',');
if(seen.has(t))dup++;else seen.add(t);
}
if(dup){
const p=tagOf(o);
bad.push(`${(p && (p.name || p.key)) || o.geometry.type}: ${dup} of ${ia.length / 3}`);
}
});
if(bad.length)
say(v.id,'triangles drawn twice over the same vertices',
`${bad.join('; ')} — the both-ways class: computeVertexNormals cancels `
+'shared windings to zeros and unit garbage');
}
const part={};
g.traverse(o=>{
if(!o.isMesh)return;
const p=tagOf(o);
if(!p)return;
const bb=new THREE.Box3().setFromObject(o);
const e=part[p.key]||(part[p.key]={n:0,x:[1e9,-1e9],y:[1e9,-1e9],z:[1e9,-1e9],xs:[]});
e.n++;e.xs.push((bb.min.x+bb.max.x)/2);
e.x[0]=Math.min(e.x[0],bb.min.x);e.x[1]=Math.max(e.x[1],bb.max.x);
e.y[0]=Math.min(e.y[0],bb.min.y);e.y[1]=Math.max(e.y[1],bb.max.y);
e.z[0]=Math.min(e.z[0],bb.min.z);e.z[1]=Math.max(e.z[1],bb.max.z);
});
const deckY=part.deck?part.deck.y[1]:0;
const mastDeckY=(part.deck&&H.deck&&H.deck.foredeck&&part.mast)?part.mast.y[0]:deckY;
const bb=new THREE.Box3().setFromObject(g);
const airM=bb.max.y-deckY;
{
const undecked=H.deckLaid===false||(H.deck&&H.deck.covering==='bare');
const timber=!(H.build==='iron'||H.build==='steel');
const steelDeck=H.deck&&H.deck.covering==='steel';
for(const k of['grating']){
if(undecked&&part[k])
say(v.id,'hold furniture on an undecked hull',
`${part[k].n} ${k} mesh(es) drawn, but the record declares deckLaid: false — `
+'no laid deck, no hatch to cover');
else if(!undecked&&timber&&!steelDeck&&!part[k]&&!((g.userData.hatchUnseated||[]).length>=3))
say(v.id,`a decked timber ship lost her ${k}`,
'the hull is timber and the record does not refuse a laid deck, so hatch '
+'gratings belong aboard and none is drawn');
}
if(undecked&&part.capstan)
say(v.id,'hold furniture on an undecked hull',
`${part.capstan.n} capstan mesh(es) drawn on a hull with no laid deck — `
+'nothing for a capstan to stand on');
}
{
const undecked=H.deckLaid===false||(H.deck&&H.deck.covering==='bare');
const st=part.stowage;
if(undecked&&!st)
say(v.id,'an open hull with a bare floor',
'the record lays no deck, so the floor is in plain sight — and the gear the '
+'record itself attests (paddles, a bailer) is not drawn');
else if(!undecked&&st)
say(v.id,'stowage drawn on a decked hull',
`${st.n} stowage mesh(es) on a hull whose deck would hide them — the open-`
+'hull gate widened wrongly');
if(undecked&&st&&part.deck){
const eps=.03;
if(st.y[1]>part.deck.y[1]+eps)
say(v.id,'stowed gear above the rim',
`gear tops at ${st.y[1].toFixed(2)} m against a rim line of `
+`${part.deck.y[1].toFixed(2)} m — adrift, not stowed`);
if(st.y[0]<part.deck.y[0]-eps)
say(v.id,'stowed gear below the floor',
`gear bottoms at ${st.y[0].toFixed(2)} m against a floor of `
+`${part.deck.y[0].toFixed(2)} m — sunk through the hull`);
if(st.x[0]<part.deck.x[0]-eps||st.x[1]>part.deck.x[1]+eps
||st.z[0]<part.deck.z[0]-eps||st.z[1]>part.deck.z[1]+eps)
say(v.id,'stowed gear outside the hull',
`gear spans x ${st.x[0].toFixed(2)}..${st.x[1].toFixed(2)}, `
+`z ${st.z[0].toFixed(2)}..${st.z[1].toFixed(2)} against the open hull's `
+`x ${part.deck.x[0].toFixed(2)}..${part.deck.x[1].toFixed(2)}, `
+`z ${part.deck.z[0].toFixed(2)}..${part.deck.z[1].toFixed(2)}`);
}
}
{
const st=H.steering;
if(!/^(paddle|quarter|median|stern|steel)$/.test(st||''))
say(v.id,'record declares no steering',
`hull.steering = ${JSON.stringify(st)}; the model draws paddle | quarter | `
+'median | stern | steel, and an undeclared record leaves the builder '
+'guessing off the build string — the round-121 fault standing again');
else if(st==='paddle'){
for(const k of['rudder','quarterRudder'])
if(part[k])
say(v.id,'a paddled hull mounts steering',
`${part[k].n} ${k} mesh(es) drawn, but the record steers with a hand-held `
+'paddle — nothing is hung on the hull');
}else{
const want=st==='quarter'?'quarterRudder':'rudder';
const other=st==='quarter'?'rudder':'quarterRudder';
if(!part[want])
say(v.id,'declared steering not drawn',
`hull.steering = ${st} and no ${want} mesh exists`);
if(part[other])
say(v.id,'steering of the wrong kind drawn',
`hull.steering = ${st} but ${part[other].n} ${other} mesh(es) drawn`);
if(st==='quarter'&&part.quarterRudder){
const q=part.quarterRudder;
if(q.n!==2)
say(v.id,'a quarter-rudder pair is a pair',
`${q.n} quarter-rudder mesh(es); one steers over each quarter`);
else if(!(q.z[0]<-.1&&q.z[1]>.1))
say(v.id,'both quarter rudders on one side',
`z extent ${q.z[0].toFixed(2)}..${q.z[1].toFixed(2)} m does not straddle `
+'the centreline');
if(q.y[0]>-.15*(H.draught||1))
say(v.id,'quarter rudder not immersed',
`blade bottoms at ${q.y[0].toFixed(2)} m on a ${H.draught} m draught — `
+'a steering blade out of the water steers nothing');
if(q.y[1]<.3)
say(v.id,'quarter rudder with no loom above the rail',
`head tops out at ${q.y[1].toFixed(2)} m — nothing for a helmsman to hold`);
if(q.xs&&!q.xs.every(x=>x>.15*(H.lwl||1)))
say(v.id,'quarter rudder off the quarter',
`mesh centres at x ${q.xs.map(x => x.toFixed(1)).join(', ')} m — the `
+'quarter is the after end of the run, well abaft amidships');
}
if(st==='steel'&&part.rudder&&part.rudder.y[1]>.05)
say(v.id,'steel rudder above the waterline',
`rudder tops at ${part.rudder.y[1].toFixed(2)} m; a motor ship's plate lives `
+'wholly below the counter — the carrier fault of round 27');
}
}
if(H.steering==='stern'&&!/^(steel|iron)$/.test(H.build||'')){
const byName=nm=>{const r=[];g.traverse(o=>{if(o.isMesh&&o.name===nm)r.push(o);});return r;};
const post=(()=>{let r=null;g.traverse(o=>{
if(!r&&o.isMesh&&(o.name==='Sternpost'||(o.userData.part&&o.userData.part.name==='Sternpost')))r=o;});return r;})();
const stock=byName('rudder-stock'),planks=byName('rudder-plank'),bands=byName('rudder-band');
const pins=byName('rudder-pintle'),clamps=byName('rudder-gudgeon'),tillers=byName('rudder-tiller');
const world=o=>{
const a=o.geometry.attributes.position,out=[],vv=new THREE.Vector3();
o.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
for(let i=0;i<a.count;i++){vv.set(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push([vv.x,vv.y,vv.z]);}
return out;
};
if(!stock.length)
say(v.id,'a rudder with no stock','no rudder-stock mesh on a stern-hung timber build');
else{
const sv=world(stock[0]);
let sy0=1e9,sy1=-1e9;for(const q of sv){sy0=Math.min(sy0,q[1]);sy1=Math.max(sy1,q[1]);}
if(!post)say(v.id,'a rudder with no post to hang on','no Sternpost mesh');
else{
const pv=world(post),ridge=new Map();
for(const q of pv){const k=Math.round(q[1]*100);ridge.set(k,Math.max(ridge.get(k)??-1e9,q[0]));}
const rk=[...ridge.keys()].sort((a,b)=>a-b);
const ridgeAt=y=>{
const k=y*100;if(k<rk[0]||k>rk[rk.length-1])return null;
let i=0;while(i+1<rk.length&&rk[i+1]<k)i++;
const a=rk[i],b=rk[Math.min(i+1,rk.length-1)];
if(b===a)return ridge.get(a);
const t=(k-a)/(b-a);return ridge.get(a)+(ridge.get(b)-ridge.get(a))*t;
};
const edge=new Map();
for(const q of sv){const k=Math.round(q[1]*100);edge.set(k,Math.min(edge.get(k)??1e9,q[0]));}
let worst=0,worstY=0,seen=0;
for(const[k,x]of edge){
const px=ridgeAt(k/100);if(px==null)continue;
seen++;const gap=x-px;
if(Math.abs(gap)>Math.abs(worst)){worst=gap;worstY=k/100;}
}
if(!seen)say(v.id,'a rudder that shares no height with its post',`stock ${sy0.toFixed(2)}..${sy1.toFixed(2)} m`);
else if(worst>.30||worst<-.12)
say(v.id,'a rudder hung off its post',
`stock's leading edge ${worst.toFixed(2)} m from the post's after face at ${worstY.toFixed(2)} m — `
+'the irons clasp the post; the blade lies on it');
}
const want=H.rudder&&H.rudder.hangings;
if(!bands.length)say(v.id,'a rudder with no irons','0 straps drawn; the Bremen gudgeons say four were needed');
else{
if(want&&bands.length!==want)
say(v.id,"the irons off the record's count",`${bands.length} hangings drawn, record says ${want}`);
else if(!want&&bands.length<3)
say(v.id,'too few irons for a stern-hung blade',`${bands.length} hangings`);
if(pins.length!==bands.length||clamps.length!==2*bands.length)
say(v.id,'irons without their other half',
`${bands.length} straps, ${pins.length} pintles, ${clamps.length} clamp plates — one pintle and two plates per strap`);
const ys=bands.map(b=>{const w=world(b);return w.reduce((a,q)=>a+q[1],0)/ w.length;}).sort((a,b)=>a-b);
for(const y of ys)if(y<sy0-.05||y>sy1+.05)
say(v.id,'an iron off the blade',`strap at ${y.toFixed(2)} m, stock ${sy0.toFixed(2)}..${sy1.toFixed(2)}`);
for(let i=1;i<ys.length;i++)if(ys[i]-ys[i-1]<.5)
say(v.id,'irons closer than a hand span',`${(ys[i] - ys[i - 1]).toFixed(2)} m between hangings — record-blind`);
}
if(H.castle&&H.castle.fromU!=null){
if(!tillers.length)say(v.id,'a castle with no tiller under it','record gives the castle; Ellmers puts the man at the tiller under its deck');
else{
const tv=world(tillers[0]);
let tx0=1e9,tx1=-1e9,ty0=1e9,ty1=-1e9;
for(const q of tv){tx0=Math.min(tx0,q[0]);tx1=Math.max(tx1,q[0]);ty0=Math.min(ty0,q[1]);ty1=Math.max(ty1,q[1]);}
if(ty1-ty0>.3)say(v.id,'a tiller that is not level',`${(ty1 - ty0).toFixed(2)} m of rise`);
if(sy1<ty0-.1)say(v.id,'a tiller with no head to fit',`stock tops at ${sy1.toFixed(2)} m, tiller at ${ty0.toFixed(2)}`);
const uHand=.5+tx0/(H.lwl||1);
if(uHand<H.castle.fromU||uHand>H.castle.toU)
say(v.id,'a tiller whose hand end is not under the castle',
`hand end at u ${uHand.toFixed(2)}, castle ${H.castle.fromU}–${H.castle.toU} — the man stood under the castle deck`);
if(H.rudder&&H.rudder.tillerAtU!=null&&Math.abs(uHand-H.rudder.tillerAtU)>.12)
say(v.id,"the tiller off the record's station",`hand end u ${uHand.toFixed(2)}, record says ${H.rudder.tillerAtU}`);
let deckY=-1e9,seen=0;
g.traverse(o=>{if(!o.isMesh||o.name!=='castle-deck')return;
for(const q of world(o))if(Math.abs(q[0]-tx0)<.6){deckY=Math.max(deckY,q[1]);seen++;}});
if(seen){
let after=1e9,bestD=.6;
g.traverse(o=>{const p=tagOf(o);if(!(o.isMesh&&p&&p.key==='deck'&&!/Waterplane|Gunwale|log/i.test(p.name||'')))return;
for(const q of world(o)){const d=Math.abs(q[0]-tx0);if(d<bestD-1e-6){bestD=d;after=q[1];}else if(d<=bestD+1e-6)after=Math.min(after,q[1]);}});
if(after>1e8)after=deckY-(H.castle.deckHM||1.95);
const hand=(ty0+ty1)/2-after;
if(hand<.8||hand>1.7)say(v.id,'a tiller nobody could hold',`${hand.toFixed(2)} m over the afterdeck at the hand`);
if(deckY-ty1<.2)say(v.id,'a tiller through the castle deck',`${(deckY - ty1).toFixed(2)} m under the planks`);
}
}
}
if(H.rudder&&H.rudder.chordFootM){
const all=sv.concat(...planks.map(world));
let lo=1e9;for(const q of all)lo=Math.min(lo,q[1]);
let x0=1e9,x1=-1e9;
for(const q of all)if(q[1]<lo+.35){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);}
const c=x1-x0;
if(Math.abs(c-H.rudder.chordFootM)>.30*H.rudder.chordFootM)
say(v.id,"the blade off the record's chord",`${c.toFixed(2)} m at the foot, record says ${H.rudder.chordFootM}`);
}
}
}
if(H.sternpost&&H.sternpost.form==='straight'&&H.sternpost.angleToKeelDeg!=null){
const SP=H.sternpost;
const post=(()=>{let r=null;g.traverse(o=>{
if(!r&&o.isMesh&&(o.name==='Sternpost'||(o.userData.part&&o.userData.part.name==='Sternpost')))r=o;});return r;})();
const world=o=>{
const a=o.geometry.attributes.position,out=[],vv=new THREE.Vector3();
o.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
for(let i=0;i<a.count;i++){vv.set(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push([vv.x,vv.y,vv.z]);}
return out;
};
if(!post)say(v.id,'a straight sternpost with no post drawn','record gives sternpost.form straight; no Sternpost mesh');
else{
const pv=world(post),ridge=new Map();
for(const q of pv){const k=Math.round(q[1]*100);ridge.set(k,Math.max(ridge.get(k)??-1e9,q[0]));}
const ks=[...ridge.keys()].sort((a,b)=>a-b);
const yLo=ks[0]/100,yHi=ks[ks.length-1]/100;
const pts=ks.filter(k=>k/100>yLo+.2&&k/100<yHi-.2).map(k=>[k/100,ridge.get(k)]);
const n=pts.length;let sy=0,sx=0,syy=0,sxy=0;
for(const[y,x]of pts){sy+=y;sx+=x;syy+=y*y;sxy+=x*y;}
const slope=n>2?(n*sxy-sx*sy)/(n*syy-sy*sy):0,icpt=n?(sx-slope*sy)/ n:0;
const wantTan=Math.tan((SP.angleToKeelDeg-90)*Math.PI/180);
let worst=0;for(const[y,x]of pts)worst=Math.max(worst,Math.abs(x-(icpt+slope*y)));
if(n<3)say(v.id,'a sternpost too short to read',`${n} centimetres of after face`);
else{
if(Math.abs(slope-wantTan)>.05)
say(v.id,'the sternpost off its attested angle',`${(90 + Math.atan(slope) * 180 / Math.PI).toFixed(1)}° to the keel drawn, the record says ${SP.angleToKeelDeg}`);
if(worst>.08)
say(v.id,'a straight sternpost drawn bent',`after face ${worst.toFixed(2)} m off its own line`);
const wantWL=H.lwl/2+.05*H.draught;
if(Math.abs(icpt-wantWL)>.2)
say(v.id,"the sternpost off the waterline's after end",`after face ${icpt.toFixed(2)} m abaft midships at the water, lwl/2 and the moulding say ${wantWL.toFixed(2)}`);
if(SP.headAboveKeelM!=null&&Math.abs((yHi+H.draught)-SP.headAboveKeelM)>.2)
say(v.id,"the sternpost's head off its attested height",`${(yHi + H.draught).toFixed(2)} m over the keel, the record says ${SP.headAboveKeelM}`);
if(yLo>-H.draught+.2)
say(v.id,'a sternpost whose foot stands above the keel',`foot ${(yLo + H.draught).toFixed(2)} m over the keel's rabbet`);
}
const skins=[];g.traverse(o=>{const p=o.userData&&o.userData.part;if(o.isMesh&&p&&p.key==='planking')skins.push(o);});
if(!skins.length)say(v.id,'a straight sternpost with no planking to close on it','no planking mesh');
else{
const sv=[].concat(...skins.map(world));let skinTop=-1e9;for(const q of sv)skinTop=Math.max(skinTop,q[1]);
const ridgeAt=y=>{const k=Math.round(y*100);let best=null,bd=1e9;
for(const kk of ks){const d=Math.abs(kk-k);if(d<bd){bd=d;best=kk;}}return bd<=3?ridge.get(best):null;};
let worstAft=0,worstGap=0,yAft=0,yGap=0,bands=0;
for(let y=yLo+.35;y<Math.min(yHi-.2,skinTop-.2);y+=.25){
const pa=ridgeAt(y);if(pa==null)continue;
let sx=-1e9;for(const q of sv)if(Math.abs(q[1]-y)<.13)sx=Math.max(sx,q[0]);
if(sx<-1e8)continue;
bands++;const gap=pa-sx;
if(-gap>worstAft){worstAft=-gap;yAft=y;}
if(gap>worstGap){worstGap=gap;yGap=y;}
}
if(!bands)say(v.id,'a sternpost that shares no height with the planking',`post ${yLo.toFixed(2)}..${yHi.toFixed(2)} m`);
if(worstAft>.05)
say(v.id,'planking standing abaft its sternpost',`skin ${worstAft.toFixed(2)} m abaft the post's after face at ${yAft.toFixed(2)} m — the planks close on the post, not past it`);
if(worstGap>.45)
say(v.id,'daylight between the planking and the sternpost',`skin ${worstGap.toFixed(2)} m short of the post's after face at ${yGap.toFixed(2)} m`);
if(SP.hoodEndHalfBreadthM!=null){
let worstW=0,yW=0;
for(let y=yLo+.35;y<Math.min(yHi-.2,skinTop-.2);y+=.25){
let sx=-1e9;for(const q of sv)if(Math.abs(q[1]-y)<.13)sx=Math.max(sx,q[0]);
if(sx<-1e8)continue;
let w=0;for(const q of sv)if(Math.abs(q[1]-y)<.13&&q[0]>sx-.10)w=Math.max(w,Math.abs(q[2]));
if(w>worstW){worstW=w;yW=y;}
}
if(worstW>SP.hoodEndHalfBreadthM+.12)
say(v.id,"the planking's hood ends standing off the post",`${worstW.toFixed(2)} m half-breadth at the skin's after end at ${yW.toFixed(2)} m, the record's rabbet ${SP.hoodEndHalfBreadthM} — an end face, not a rabbet`);
}
}
}
}
if(H.stem&&H.stem.form==='straight'&&H.stem.angleToKeelDeg!=null){
const ST=H.stem;
const stem=(()=>{let r=null;g.traverse(o=>{
if(!r&&o.isMesh&&(o.name==='Stem'||(o.userData.part&&o.userData.part.name==='Stem')))r=o;});return r;})();
const world=o=>{
const a=o.geometry.attributes.position,out=[],vv=new THREE.Vector3();
o.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
for(let i=0;i<a.count;i++){vv.set(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push([vv.x,vv.y,vv.z]);}
return out;
};
if(!stem)say(v.id,'a straight stem with no stem drawn','record gives stem.form straight; no Stem mesh');
else{
const pv=world(stem),ridge=new Map();
for(const q of pv){const k=Math.round(q[1]*100);ridge.set(k,Math.min(ridge.get(k)??1e9,q[0]));}
const ks=[...ridge.keys()].sort((a,b)=>a-b);
const yLo=ks[0]/100,yHi=ks[ks.length-1]/100;
const pts=ks.filter(k=>k/100>yLo+.2&&k/100<yHi-.2).map(k=>[k/100,ridge.get(k)]);
const n=pts.length;let sy=0,sx=0,syy=0,sxy=0;
for(const[y,x]of pts){sy+=y;sx+=x;syy+=y*y;sxy+=x*y;}
const slope=n>2?(n*sxy-sx*sy)/(n*syy-sy*sy):0,icpt=n?(sx-slope*sy)/ n:0;
const wantTan=-Math.tan((ST.angleToKeelDeg-90)*Math.PI/180);
let worst=0;for(const[y,x]of pts)worst=Math.max(worst,Math.abs(x-(icpt+slope*y)));
if(n<3)say(v.id,'a stem too short to read',`${n} centimetres of forward face`);
else{
if(Math.abs(slope-wantTan)>.05)
say(v.id,'the stem off its attested angle',`${(90 - Math.atan(slope) * 180 / Math.PI).toFixed(1)}° to the keel drawn, the record says ${ST.angleToKeelDeg}`);
if(worst>.08)
say(v.id,'a straight stem drawn bent',`forward face ${worst.toFixed(2)} m off its own line`);
if(ST.headAboveKeelM!=null&&Math.abs((yHi+H.draught)-ST.headAboveKeelM)>.2)
say(v.id,"the stem's head off its attested height",`${(yHi + H.draught).toFixed(2)} m over the keel, the record says ${ST.headAboveKeelM}`);
if(yLo>-H.draught+.2)
say(v.id,'a stem whose foot stands above the keel',`foot ${(yLo + H.draught).toFixed(2)} m over the keel's rabbet`);
const SPd=H.sternpost&&H.sternpost.form==='straight'?H.sternpost:null;
if(SPd&&SPd.footAbaftStationDatumM!=null&&ST.footForwardOfStationDatumM!=null){
const posts=[];g.traverse(o=>{if(o.isMesh&&(o.name==='Sternpost'||(o.userData.part&&o.userData.part.name==='Sternpost')))posts.push(o);});
if(posts.length){
const qv=[].concat(...posts.map(world));let yMin=1e9;for(const q of qv)yMin=Math.min(yMin,q[1]);
let heelX=-1e9;for(const q of qv)if(q[1]<yMin+.15)heelX=Math.max(heelX,q[0]);
const datumX=heelX-SPd.footAbaftStationDatumM;
let footX=1e9;for(const q of pv)if(q[1]<yLo+.15)footX=Math.min(footX,q[0]);
const got=datumX-footX;
if(Math.abs(got-ST.footForwardOfStationDatumM)>.25)
say(v.id,"the stem's foot off the plate's station",`${got.toFixed(2)} m forward of the datum (datum x ${datumX.toFixed(2)}, foot x ${footX.toFixed(2)}), the record says ${ST.footForwardOfStationDatumM}`);
}
}
}
const skins=[];g.traverse(o=>{const p=o.userData&&o.userData.part;if(o.isMesh&&p&&p.key==='planking')skins.push(o);});
if(!skins.length)say(v.id,'a straight stem with no planking to close on it','no planking mesh');
else{
const sv=[].concat(...skins.map(world));let skinTop=-1e9;for(const q of sv)skinTop=Math.max(skinTop,q[1]);
const ridgeAt=y=>{const k=Math.round(y*100);let best=null,bd=1e9;
for(const kk of ks){const d=Math.abs(kk-k);if(d<bd){bd=d;best=kk;}}return bd<=3?ridge.get(best):null;};
let worstFwd=0,worstGap=0,yFwd=0,yGap=0,bands=0,worstW=0,yW=0;
for(let y=yLo+.35;y<Math.min(yHi-.2,skinTop-.2);y+=.25){
const pf=ridgeAt(y);if(pf==null)continue;
let sx=1e9;for(const q of sv)if(Math.abs(q[1]-y)<.13)sx=Math.min(sx,q[0]);
if(sx>1e8)continue;
bands++;const gap=sx-pf;
if(-gap>worstFwd){worstFwd=-gap;yFwd=y;}
if(gap>worstGap){worstGap=gap;yGap=y;}
if(ST.hoodEndHalfBreadthM!=null){
let w=0;for(const q of sv)if(Math.abs(q[1]-y)<.13&&q[0]<sx+.10)w=Math.max(w,Math.abs(q[2]));
if(w>worstW){worstW=w;yW=y;}
}
}
if(!bands)say(v.id,'a stem that shares no height with the planking',`stem ${yLo.toFixed(2)}..${yHi.toFixed(2)} m`);
if(worstFwd>.05)
say(v.id,'planking standing forward of its stem',`skin ${worstFwd.toFixed(2)} m forward of the stem's face at ${yFwd.toFixed(2)} m — the planks close on the stem, not past it`);
if(worstGap>.45)
say(v.id,'daylight between the planking and the stem',`skin ${worstGap.toFixed(2)} m short of the stem's face at ${yGap.toFixed(2)} m`);
if(ST.hoodEndHalfBreadthM!=null&&worstW>ST.hoodEndHalfBreadthM+.12)
say(v.id,"the planking's hood ends standing off the stem",`${worstW.toFixed(2)} m half-breadth at the skin's forward end at ${yW.toFixed(2)} m, the record's rabbet ${ST.hoodEndHalfBreadthM} — an end face, not a rabbet`);
}
}
}
if(H.castle&&H.castle.plan){
const P=H.castle.plan;
const byName=nm=>{const r=[];g.traverse(o=>{if(o.isMesh&&o.name===nm)r.push(o);});return r;};
const world=o=>{
const a=o.geometry.attributes.position,out=[],vv=new THREE.Vector3();
o.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
for(let i=0;i<a.count;i++){vv.set(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push([vv.x,vv.y,vv.z]);}
return out;
};
const bbox=o=>{const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];
for(const q of world(o)){b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.min(b[2],q[2]);b[3]=Math.max(b[3],q[0]);b[4]=Math.max(b[4],q[1]);b[5]=Math.max(b[5],q[2]);}
return b;};
const decks=byName('castle-deck');
if(!decks.length)say(v.id,'a castle plan with no deck','record gives castle.plan; no castle-deck mesh');
else{
const dv=[].concat(...decks.map(world));
let xF=1e9,xA=-1e9,yD=-1e9;
for(const q of dv){xF=Math.min(xF,q[0]);xA=Math.max(xA,q[0]);yD=Math.max(yD,q[1]);}
const post=(()=>{let r=null;g.traverse(o=>{
if(!r&&o.isMesh&&(o.name==='Sternpost'||(o.userData.part&&o.userData.part.name==='Sternpost')))r=o;});return r;})();
const ST=H.castle.stationsFromHeelM||null;
let heelX=-1e9;
if(post){const pv0=world(post);let yMin=1e9;for(const q of pv0)yMin=Math.min(yMin,q[1]);
for(const q of pv0)if(q[1]<yMin+.15)heelX=Math.max(heelX,q[0]);
heelX-=((v.hull.sternpost&&v.hull.sternpost.form==='straight'&&v.hull.sternpost.footAbaftStationDatumM)||0);}
const len=xA-xF;
const wantL=ST&&heelX>-1e8?xA-(heelX-ST.wingFwd):P.aftLenM+P.sideLenM;
if(Math.abs(len-wantL)>.15)
say(v.id,"a castle off the record's length",`${len.toFixed(2)} m of deck, the ${ST ? 'plate' : 'plan'} says ${wantL.toFixed(2)}`);
if(ST&&heelX>-1e8&&Math.abs((heelX-xF)-ST.wingFwd)>.3)
say(v.id,"the castle's forward end off the plate's station",
`wing ends ${(heelX - xF).toFixed(2)} m forward of the heel, the plate says ${ST.wingFwd}`);
if(!post)say(v.id,'a castle with no post to overhang','no Sternpost mesh');
else{
const pv=world(post);let top=-1e9;for(const q of pv)top=Math.max(top,q[1]);
let xp=-1e9;for(const q of pv)if(q[1]>top-.3)xp=Math.max(xp,q[0]);
const ovh=H.castle.overhangAftM!=null?H.castle.overhangAftM:.7;
if(ST&&ST.aftEdge!=null&&heelX>-1e8){
if(Math.abs((xA-heelX)+ST.aftEdge)>.3)
say(v.id,"the castle's after edge off the plate's station",`after edge ${(xA - heelX).toFixed(2)} m abaft the heel, the plate says ${-ST.aftEdge}`);
}else if(Math.abs((xA-xp)-ovh)>.25)
say(v.id,"a castle off the record's overhang",`after edge ${(xA - xp).toFixed(2)} m abaft the post's head, record says ${ovh}`);
if(xA-xp>1.5)
say(v.id,'a castle hanging past its stern',`after edge ${(xA - xp).toFixed(2)} m abaft the post's head — the stern beams cannot carry that`);
}
const halfAt=(x0,x1)=>{let w=0;for(const q of dv)if(q[0]>=x0&&q[0]<=x1)w=Math.max(w,Math.abs(q[2]));return w;};
const xT=ST&&heelX>-1e8?heelX-ST.aftPartFwd:xA-P.aftLenM;
const wFwd=halfAt(xT-.35,xT+.35),wAft=halfAt(xA-.35,xA+.01);
if(Math.abs(2*wFwd-P.aftBreadthFwdM)>.2)
say(v.id,"the castle off the plan's forward breadth",`${(2 * wFwd).toFixed(2)} m at the after part's forward edge, record says ${P.aftBreadthFwdM}`);
if(Math.abs(2*wAft-P.aftBreadthAftM)>.2)
say(v.id,"the castle off the plan's after breadth",`${(2 * wAft).toFixed(2)} m at the after edge, record says ${P.aftBreadthAftM}`);
let innermost=1e9;for(const q of dv)if(q[0]<xT-.35)innermost=Math.min(innermost,Math.abs(q[2]));
const wantIn=P.aftBreadthFwdM/2-P.sideBreadthM;
if(Math.abs(innermost-wantIn)>.15)
say(v.id,"the wings off the plan's breadth",`deck reaches to ${innermost.toFixed(2)} m of the centreline along the wings; ${P.sideBreadthM} m wings on a ${P.aftBreadthFwdM} m front leave ${wantIn.toFixed(2)}`);
const heck=byName('castle-heckbalken');
if(heck.length<2)say(v.id,'a castle with no stern beams',`${heck.length} castle-heckbalken; the after posts stand on two (Westphal)`);
for(const hb of heck){
const b=bbox(hb);
if(yD-b[4]<1.0)say(v.id,'a stern beam up in the castle',`top ${(yD - b[4]).toFixed(2)} m under the castle deck`);
const w=Math.max(-b[2],b[5]),wc=halfAt(b[0]-.4,b[3]+.4);
if(wc-w>.3)say(v.id,"a stern beam short of the castle's side",`reaches ${w.toFixed(2)} m, the deck ${wc.toFixed(2)}`);
}
const walls=byName('castle-wall'),wantB=H.castle.wallBoards||17;
const stbd=walls.filter(w=>bbox(w)[5]>0).length,portN=walls.length-stbd;
if(stbd!==wantB||portN!==wantB)
say(v.id,"the castle wall off the record's board count",`${stbd} / ${portN} boards a side, record says ${wantB}`);
for(const w of walls){const b=bbox(w);if(b[4]-b[1]<.6){say(v.id,'a castle board that is not a board',`${(b[4] - b[1]).toFixed(2)} m tall`);break;}}
if(byName('castle-wall-lower').length<8)
say(v.id,'a castle wall with no lower part','three stringers and a plank below the deck (Westphal); fewer than 8 castle-wall-lower');
if(walls.length){const b=bbox(walls[0]),h=b[4]-yD;
if(h<.8||h>1.4)say(v.id,'a castle wall nobody could stand behind',`${h.toFixed(2)} m over the deck`);}
const tl=byName('rudder-tiller');
if(tl.length){
const tb=bbox(tl[0]);let hit=null;
g.traverse(o=>{if(hit||!o.isMesh||!/^castle-(wall|wall-lower|wall-aft|wall-wing|heckbalken|beam|post|longitudinal|cabin.*|door)$/.test(o.name))return;
const b=bbox(o);
if(b[0]<tb[3]&&b[3]>tb[0]&&b[1]<tb[4]&&b[4]>tb[1]&&b[2]<tb[5]&&b[5]>tb[2])hit=o.name;});
if(hit)say(v.id,'the castle across the tiller',`${hit} crosses the tiller's box`);
}
}
}
{
const fr=[];g.traverse(o=>{const p=tagOf(o);if(o.isMesh&&p&&p.key==='frames'&&/^Frame \d+ of \d+$/.test(p.name||''))fr.push(o);});
if(fr.length>1){
const worldF=o=>{
const a=o.geometry.attributes.position,out=[],vv=new THREE.Vector3();
o.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
for(let i=0;i<a.count;i++){vv.set(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push([vv.x,vv.y,vv.z]);}
return out;
};
const REC=!!(H.frames&&H.frames.roomAndSpaceM);
const siding=REC?(H.frames.sidedM||.18):.016*(H.lwl||H.loa);
const allow=siding*(REC&&H.frames.laps&&H.frames.laps.length?2:1)+.06;
let worst=null;
for(const f of fr){
let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
for(const q of worldF(f)){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);}
const span=x1-x0;
if(span>allow&&(!worst||span>worst.span))worst={span,y0,y1,name:tagOf(f).name,n:0};
if(span>allow&&worst)worst.n++;
}
if(worst)
say(v.id,'a frame drawn on a slant',`${worst.name} spans ${worst.span.toFixed(2)} m of x over ${(worst.y1 - worst.y0).toFixed(2)} m of height, a timber ${allow.toFixed(2)} m fore and aft at most${worst.n > 1 ? ' (' + worst.n + ' frames over)' : ''}`);
}
}
if(H.deck&&H.deck.belowSheerM){
const byName=nm=>{const r=[];g.traverse(o=>{if(o.isMesh&&o.name===nm)r.push(o);});return r;};
const world=o=>{
const a=o.geometry.attributes.position,out=[],vv=new THREE.Vector3();
o.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
for(let i=0;i<a.count;i++){vv.set(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push([vv.x,vv.y,vv.z]);}
return out;
};
const bbox=o=>{const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];
for(const q of world(o)){b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.min(b[2],q[2]);b[3]=Math.max(b[3],q[0]);b[4]=Math.max(b[4],q[1]);b[5]=Math.max(b[5],q[2]);}
return b;};
let skin=null;g.traverse(o=>{const p=tagOf(o);if(!skin&&o.isMesh&&p&&p.key==='planking')skin=o;});
const deckMeshes=[];g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='deck'&&!/Waterplane|Gunwale|log/i.test(p.name||''))deckMeshes.push(o);});
if(!skin||!deckMeshes.length)
say(v.id,'a deck record with no deck to measure',`${skin ? '' : 'no planking mesh; '}${deckMeshes.length} deck mesh(es)`);
else{
const sv=world(skin),dv=[].concat(...deckMeshes.map(world));
const L=H.lwl||H.loa;
const skinTopNear=x=>{let t=-1e9;for(const q of sv)if(Math.abs(q[0]-x)<.5)t=Math.max(t,q[1]);return t;};
const skinHalfNear=(x,y)=>{let w=0;for(const q of sv)if(Math.abs(q[0]-x)<.3&&Math.abs(q[1]-y)<.3)w=Math.max(w,Math.abs(q[2]));return w;};
const deckEdgeNear=x=>{let e=1e9,best=.5;for(const q of dv){const d=Math.abs(q[0]-x);
if(d<best-1e-6){best=d;e=q[1];}else if(d<=best+1e-6)e=Math.min(e,q[1]);}return e;};
const gapBeam=(H.deck.beamHeightsFromKeelM&&H.deck.deckAboveBeamCentreM!=null)
?H.deck.deckAboveBeamCentreM-(H.deck.beamSidedM||.30)/2:.02;
const top0=skinTopNear(0),edge0=deckEdgeNear(0);
if(edge0>1e8)say(v.id,'a deck with no midship edge','no deck vertex within 0.5 m of midships');
else if(Math.abs((top0-edge0)-H.deck.belowSheerM)>.15)
say(v.id,"a deck off the record's depth",`${(top0 - edge0).toFixed(2)} m under the top strake at midships, record says ${H.deck.belowSheerM}`);
if(H.deck.level){
const eF=deckEdgeNear(-.3*L),eA=deckEdgeNear(.3*L);
if(eF<1e8&&eA<1e8&&Math.abs(eF-eA)>.1)
say(v.id,'a level deck that is not level',`edge ${eF.toFixed(2)} m at u 0.2, ${eA.toFixed(2)} at u 0.8`);
}
if(H.deck.throughBeams){
const beams=byName('deck-beam');
if(beams.length!==H.deck.throughBeams)
say(v.id,"through-beams off the record's count",`${beams.length} deck-beam, record says ${H.deck.throughBeams}`);
for(const bm of beams){
const b=bbox(bm),xc=(b[0]+b[3])/2,half=skinHalfNear(xc,(b[1]+b[4])/2),edge=deckEdgeNear(xc);
if(b[5]<half+.1||-b[2]<half+.1){
say(v.id,'a through-beam that does not come through',`reaches ${Math.min(b[5], -b[2]).toFixed(2)} m, the skin ${half.toFixed(2)} at x ${xc.toFixed(1)}`);}
if(edge<1e8&&(b[4]>edge-gapBeam+.04||b[4]<edge-gapBeam-.15))
say(v.id,'a through-beam off its deck',`top ${b[4].toFixed(2)} m, the deck's edge ${edge.toFixed(2)} at x ${xc.toFixed(1)}, wanted ${gapBeam.toFixed(2)} under it`);
}
if(H.deck.beamStations){
const rsB=H.frames&&H.frames.roomAndSpaceM,nFB=rsB?Math.floor(.89*L/ rsB)+1:0;
const oUB=H.frames&&H.frames.originU!==undefined?H.frames.originU:.055;
const uvB=skin.geometry.attributes.uv;
const bxs=beams.map(bm=>{const b=bbox(bm);return{x:(b[0]+b[3])/2,y:(b[1]+b[4])/2};});
if(H.deck.beamStations.length!==H.deck.throughBeams)
say(v.id,"beam stations off the record's count",`${H.deck.beamStations.length} stations, throughBeams ${H.deck.throughBeams}`);
H.deck.beamStations.forEach((st,i)=>{
const label=st.name||('beam '+(i+1));
if(H.stem&&H.stem.form==='straight'&&H.deck.beamHeadsFromHeelM&&H.deck.beamHeadsFromHeelM[i]!=null)return;
let u;
if(st.u!==undefined)u=st.u;
else if(rsB)u=oUB+.89*st.spant/(nFB-1);
else{say(v.id,'a beam station named by frame number on a record with no frame pitch',`${label}: Spant ${st.spant}, no frames.roomAndSpaceM`);return;}
const yRef=bxs.length?bxs[0].y:deckEdgeNear(0);
let want=(u-.5)*L;
if(uvB){
let best=1e9;for(let k=0;k<uvB.count;k++)best=Math.min(best,Math.abs(uvB.getX(k)-u));
let dy=1e9;for(let k=0;k<uvB.count;k++)if(Math.abs(uvB.getX(k)-u)<=best+1e-6&&Math.abs(sv[k][1]-yRef)<dy){dy=Math.abs(sv[k][1]-yRef);want=sv[k][0];}
}
let near=1e9;for(const q of bxs)near=Math.min(near,Math.abs(q.x-want));
if(near>.15)
say(v.id,"a through-beam off the record's station",`${label} wanted at x ${want.toFixed(2)} m (${st.spant !== undefined ? 'Spant ' + st.spant : 'u ' + u}${st.derived ? ', derived' : ''}), the nearest deck-beam ${near.toFixed(2)} m away`);
});
}
if(H.deck.beamHeadsFromHeelM){
const want=H.deck.beamHeadsFromHeelM;
if(want.length!==beams.length)
say(v.id,"beam heel distances off the beams' count",`${want.length} distances, ${beams.length} deck-beams`);
const posts=[];g.traverse(o=>{const p=tagOf(o);if(o.isMesh&&p&&p.key==='stempost'&&p.name==='Sternpost')posts.push(o);});
const pv=posts.length?[].concat(...posts.map(world)):sv;
let yMin=1e9;for(const p of pv)yMin=Math.min(yMin,p[1]);
let heelX=-1e9;for(const p of pv)if(p[1]<yMin+.15)heelX=Math.max(heelX,p[0]);
heelX-=((v.hull.sternpost&&v.hull.sternpost.form==='straight'&&v.hull.sternpost.footAbaftStationDatumM)||0);
const bx=beams.map(bm=>{const b=bbox(bm);return(b[0]+b[3])/2;}).sort((a,b)=>a-b);
want.forEach((d,i)=>{
if(i>=bx.length)return;
const got=heelX-bx[i];
if(Math.abs(got-d)>.30)
say(v.id,"a through-beam off the sheet's distance from the heel",`beam ${i + 1} of ${bx.length} stands ${got.toFixed(2)} m forward of the heel (heel x ${heelX.toFixed(2)}, ${posts.length ? 'the sternpost' : 'the skin'}), the sheet says ${d.toFixed(2)}`);
});
}
if(H.deck.beamHeightsFromKeelM){
const want=H.deck.beamHeightsFromKeelM;
if(want.length!==beams.length)
say(v.id,"beam heights off the beams' count",`${want.length} heights, ${beams.length} deck-beams`);
let datum=1e9;for(const q of sv)if(Math.abs(q[0])<.5)datum=Math.min(datum,q[1]);
const by=beams.map(bm=>{const b=bbox(bm);return{x:(b[0]+b[3])/2,y:(b[1]+b[4])/2};}).sort((a,b)=>a.x-b.x);
want.forEach((h,i)=>{
if(i>=by.length)return;
const got=by[i].y-datum;
if(Math.abs(got-h)>.15)
say(v.id,"a through-beam off the plate's height over the keel",`beam ${i + 1} of ${by.length} centre ${got.toFixed(2)} m over the skin's bottom at midships (y ${datum.toFixed(2)}), the plate says ${h.toFixed(2)}`);
});
}
{
const wet=beams.filter(bm=>{const b=bbox(bm);return(b[1]+b[4])/2<0;});
if(wet.length&&!H.draughtCondition)
say(v.id,'a through-beam under the waterline on a hull whose record does not name its load',`${wet.length} of ${beams.length} deck-beams have their centres under the water at hull.draught ${H.draught}; hull.draughtCondition is not on the record`);
}
const knees=byName('deck-knee');
if(knees.length!==2*H.deck.throughBeams)
say(v.id,'through-beams without their knees',`${knees.length} deck-knee, ${2 * H.deck.throughBeams} wanted for ${H.deck.throughBeams} beams`);
for(const kn of knees){
const b=bbox(kn),xc=(b[0]+b[3])/2,edge=deckEdgeNear(xc),top=skinTopNear(xc);
const reachIn=(yA,yB)=>{let w=0;const pos=kn.geometry.attributes.position,p=new THREE.Vector3();
for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i);kn.localToWorld(p);if(p.y>=yA&&p.y<=yB)w=Math.max(w,Math.abs(p.z));}return w;};
const skinAt=y=>{let w=0;for(const q of sv)if(Math.abs(q[0]-xc)<.3&&Math.abs(q[1]-y)<.12)w=Math.max(w,Math.abs(q[2]));return w;};
const ends=[['foot',reachIn(b[1]-.01,b[1]+.3),skinAt(b[1]+.3)],
['head',reachIn(b[4]-.3,b[4]+.01),skinAt(b[4]-.3)]];
if(edge<1e8&&(b[1]>edge-gapBeam+.07||b[1]<edge-gapBeam-.35))
say(v.id,'a knee off its beam',`foot ${b[1].toFixed(2)} m, the deck's edge ${edge.toFixed(2)} at x ${xc.toFixed(1)}, the beam ${gapBeam.toFixed(2)} under it`);
if(b[4]<top-.5)
say(v.id,'a knee that does not reach the top strake',`head ${b[4].toFixed(2)} m, the skin's top ${top.toFixed(2)} at x ${xc.toFixed(1)}`);
for(const[end,out,half]of ends){
if(half>0&&out>half+.02)
say(v.id,'a knee outside the planking',`${end} reaches ${out.toFixed(2)} m, the skin ${half.toFixed(2)} at x ${xc.toFixed(1)}`);
if(half>0&&out<half-.30)
say(v.id,'a knee standing off the planking',`${end} reaches ${out.toFixed(2)} m, the skin ${half.toFixed(2)} at x ${xc.toFixed(1)}; a hand's gap is the build`);
}
}
}
if(H.draughtCondition!==undefined){
const lc=H.loadConditions||[];
const c=lc.find(q=>q.name===H.draughtCondition);
if(!c)
say(v.id,'a named load condition the record does not carry',`hull.draughtCondition ${JSON.stringify(H.draughtCondition)}, hull.loadConditions ${lc.map(q => q.name).join(', ') || 'absent'}`);
else if(c.draughtM===undefined||Math.abs(c.draughtM-H.draught)>.05)
say(v.id,"a draught off the named load condition's",`hull.draught ${H.draught}, the ${H.draughtCondition} condition's draughtM ${c.draughtM}`);
}
if(H.section){
if(H.section.form!=='flared')
say(v.id,'a section form the loft does not build',`hull.section.form ${JSON.stringify(H.section.form)}`);
else{
const rs=H.frames&&H.frames.roomAndSpaceM;
const nFr=rs?Math.max(2,Math.floor(.89*L/ rs)+1):0;
const oU=H.frames&&H.frames.originU!==undefined?H.frames.originU:.055;
const frameU=k=>rs?oU+.89*k/(nFr-1):.5;
const F0=H.section.floorHalfFrac||0,n0=H.section.power||2.2;
const rows=(H.section.stations||[]).map(s=>({
u:s.u!==undefined?s.u:frameU(s.spant),
F:s.floorHalfFrac!==undefined?s.floorHalfFrac:F0,
n:s.power!==undefined?s.power:n0,spant:s.spant,r:s.railHalfFrac})).sort((a,b)=>a.u-b.u);
const formAt=u=>{
if(!rows.length)return{F:F0,n:n0};
if(u<=rows[0].u)return rows[0];
const last=rows[rows.length-1];if(u>=last.u)return last;
for(let i=1;i<rows.length;i++)if(u<=rows[i].u){
const a=rows[i-1],b=rows[i],f=(u-a.u)/ Math.max(1e-9,b.u-a.u);
return{F:a.F+(b.F-a.F)*f,n:a.n+(b.n-a.n)*f};
}
return last;
};
const uvA=skin.geometry.attributes.uv;
if(rows.length&&!uvA)
say(v.id,'a section record with stations and a skin that carries no u to read them at',`${rows.length} stations`);
const stations=[{u:.5,label:'midships'}].concat(rows.map(r=>({u:r.u,r:r.r,label:r.spant!==undefined?`Spant ${r.spant} (u ${r.u.toFixed(3)})`:`u ${r.u.toFixed(3)}`})));
for(const st of stations){
let sel;
if(uvA){
let best=1e9;for(let i=0;i<uvA.count;i++)best=Math.min(best,Math.abs(uvA.getX(i)-st.u));
sel=[];for(let i=0;i<uvA.count;i++)if(Math.abs(uvA.getX(i)-st.u)<=best+1e-6)sel.push(sv[i]);
}else sel=sv.filter(q=>Math.abs(q[0]-(st.u-.5)*L)<.35);
if(sel.length<8){say(v.id,'a section station with no skin to read',`${st.label}: ${sel.length} vertices`);continue;}
let yTop=-1e9,yKeel=1e9,wAll=0,wTop=0;
for(const q of sel){yTop=Math.max(yTop,q[1]);yKeel=Math.min(yKeel,q[1]);}
for(const q of sel){const w=Math.abs(q[2]);wAll=Math.max(wAll,w);if(q[1]>yTop-.25)wTop=Math.max(wTop,w);}
if(wAll>wTop+.05)
say(v.id,'a flared section not widest at its rail',`${wAll.toFixed(2)} m half-breadth below the rail, ${wTop.toFixed(2)} at it, at ${st.label}`);
if(st.label==='midships'&&Math.abs(wTop-H.beam/2)>.1)
say(v.id,"a flared section's rail off the record's beam",`${(2 * wTop).toFixed(2)} m across the rail, the record ${H.beam}`);
if(st.r!==undefined&&Math.abs(wTop-st.r*H.beam/2)>.1)
say(v.id,"a rail off the record's plan",`${wTop.toFixed(2)} m half-breadth at the rail, the record's ${(st.r * H.beam / 2).toFixed(2)} (${st.r} of the half-beam) at ${st.label}`);
const{F,n}=formAt(st.u),D=yTop-yKeel;
const want=h=>wTop*(F+(1-F)*Math.pow(Math.max(0,1-Math.pow(1-Math.max(0,Math.min(1,h/ D)),n)),1/ n));
let worst=0,worstH=0,worstW=0,worstWant=0;
for(const q of sel){
const h=q[1]-yKeel;if(h<.05||h>D-.05)continue;
const w=Math.abs(q[2]),e=Math.abs(w-want(h));
if(e>worst){worst=e;worstH=h;worstW=w;worstWant=want(h);}
}
if(worst>.2)
say(v.id,"a flared section off its record's curve",`${worstW.toFixed(2)} m half-breadth at ${worstH.toFixed(2)} m over the keel, the record's curve ${worstWant.toFixed(2)} (F ${F.toFixed(3)}, n ${n.toFixed(2)}, D ${D.toFixed(2)}) at ${st.label}; worst of ${sel.length} vertices`);
}
}
}
if(H.frames&&H.frames.roomAndSpaceM){
const fr=[];g.traverse(o=>{const p=tagOf(o);if(o.isMesh&&p&&p.key==='frames')fr.push(o);});
const rs=H.frames.roomAndSpaceM;let nWant=Math.floor(.89*L/ rs)+1;
if(H.stem&&H.stem.form==='straight'&&H.stem.angleToKeelDeg!=null&&H.sternpost&&H.sternpost.form==='straight'
&&H.sternpost.footAbaftStationDatumM!=null&&H.stem.footForwardOfStationDatumM!=null){
const kd=.055*H.draught+.02,t=.05*H.draught;
const yPF=-H.draught*Math.max(.06,1-(H.riseA||0))-kd,yF=-H.draught*Math.max(.06,1-(H.riseF||0))-kd;
const datumX=L/2+yPF*Math.tan((H.sternpost.angleToKeelDeg-90)*Math.PI/180)+t-H.sternpost.footAbaftStationDatumM;
const xFoot=datumX-H.stem.footForwardOfStationDatumM+t;
const xEnd=xFoot+yF*Math.tan((H.stem.angleToKeelDeg-90)*Math.PI/180);
const n0=nWant;nWant=0;
for(let f=0;f<n0;f++)if((.055+.89*f/(n0-1)-.5)*L>=xEnd)nWant++;
}
const nBeams=H.deck.throughBeams||0;
if(fr.length>nWant||fr.length<nWant-nBeams)
say(v.id,"frames off the record's count",`${fr.length} frames, ${nWant} at ${rs} m over the run (less up to ${nBeams} at the beams)`);
const xs=[],floorArms=[],cutFrames=new Set();
for(const f of fr){
const b=bbox(f),xc=(b[0]+b[3])/2,edge=deckEdgeNear(xc),top=skinTopNear(xc);
xs.push(xc);
const yB=edge<1e8?edge+.5:top-.5;
let oq=null;for(const q of world(f))if(Math.abs(q[1]-yB)<.3&&(!oq||Math.abs(q[2])>Math.abs(oq[2])))oq=q;
if(oq){
let dmin=1e9,halfAt=0;
for(const s of sv)if(Math.abs(s[0]-oq[0])<.15){
dmin=Math.min(dmin,Math.hypot(s[1]-oq[1],Math.abs(s[2])-Math.abs(oq[2])));
if(Math.abs(s[1]-oq[1])<.08)halfAt=Math.max(halfAt,Math.abs(s[2]));
}
if(halfAt>0&&Math.abs(oq[2])>halfAt+.02)
say(v.id,'a frame outside the planking',`reaches ${Math.abs(oq[2]).toFixed(2)} m, the skin ${halfAt.toFixed(2)} at x ${xc.toFixed(1)}`);
if(dmin>.15)
say(v.id,'a frame standing off the planking',`outer face ${dmin.toFixed(2)} m from the nearest planking at x ${xc.toFixed(1)}`);
}
if(b[4]<top-.5)
say(v.id,'a frame that does not reach the top strake',`head ${b[4].toFixed(2)} m, the skin's top ${top.toFixed(2)} at x ${xc.toFixed(1)}`);
if(H.frames.headSidedFrac||H.frames.laps){
const W=world(f);
const st=[];
for(let k=0;k+1<W.length;k+=4)
st.push({y:W[k][1],x:(W[k][0]+W[k+1][0])/2,z:W[k][2],s:Math.abs(W[k+1][0]-W[k][0])});
const all=[[]];
for(let k=0;k<st.length;k++){
if(k&&(st[k].y<st[k-1].y-.01||Math.sign(st[k].z)*Math.sign(st[k-1].z)<0))all.push([]);
all[all.length-1].push(st[k]);
}
for(const sg of[-1,1]){
const runs=all.filter(run=>Math.sign(run.reduce((a2,r)=>a2+r.z,0))===sg);
if(!runs.length)continue;
const headOf=run=>Math.max(...run.map(r=>r.y)),footOf=run=>Math.min(...run.map(r=>r.y));
runs.sort((p,q)=>headOf(q)-headOf(p));
const top=runs[0],topY=headOf(top),side=sideOf(sg);
const tp=H.frames.headTaperM||0;
let body=top.filter(q=>q.y<topY-tp-.02).map(q=>q.s);
if(!body.length)body=top.slice().sort((a,c)=>a.y-c.y).slice(0,4).map(q=>q.s);
body.sort((a,c)=>a-c);
const bs=body.length?body[body.length>>1]:0;
const near=top.filter(q=>q.y>topY-.35&&q.y<topY-.12).map(q=>q.s);
const topS=top.reduce((m2,q)=>(q.y>m2.y?q:m2),{y:-1e9,s:0}).s;
if(H.frames.headSidedFrac&&bs&&near.length){
const ratio=Math.max(...near)/ bs,want=H.frames.headSidedFrac;
if(ratio>want+.12)
say(v.id,'a futtock head that is not tapered',`siding ${Math.max(...near).toFixed(3)} m under the head, ${bs.toFixed(3)} at the deck (${ratio.toFixed(2)}), record ${want} at x ${xc.toFixed(1)} ${side}`);
if(ratio<want-.15)
say(v.id,'a futtock head tapered past the record',`${ratio.toFixed(2)} of the body's siding, record ${want} at x ${xc.toFixed(1)} ${side}`);
if(H.frames.headRound&&topS>.5*bs)
say(v.id,'a futtock head cut square',`top station ${topS.toFixed(3)} m across, body ${bs.toFixed(3)}, record says rounded, at x ${xc.toFixed(1)} ${side}`);
}
if(H.frames.laps){
const keelY=Math.min(...runs.map(footOf));
const skinBottom=Math.min(...sv.map(q=>q[1]));
const cutF=keelY>skinBottom+.15,keelBase=cutF?skinBottom:keelY;
const wantOf=lp=>lp.headAboveKeelM!=null?keelBase+lp.headAboveKeelM:topY-lp.headBelowM;
const laps=H.frames.laps.slice().sort((a,c)=>wantOf(c)-wantOf(a)).filter(lp=>!cutF||wantOf(lp)>keelY+.02);
if(cutF&&sg<0)cutFrames.add(xc.toFixed(2));
const sided=H.frames.sidedM||.18;
if(runs.length<laps.length+1)
say(v.id,'a frame built as fewer timbers than its laps',`${runs.length} timbers, record ${laps.length} lap(s) at x ${xc.toFixed(1)} ${side}`);
laps.forEach((lp,i)=>{
const up=runs[i],lo=runs[i+1];if(!up||!lo)return;
const want0=wantOf(lp),gotHead=headOf(lo);
const alt=lp.altM||0,isLong=alt>0&&Math.abs(gotHead-(want0+alt))<Math.abs(gotHead-want0);
const wantHead=want0+(isLong?alt:0);
if(Math.abs(gotHead-wantHead)>.15)
say(v.id,'a lap head off the record',`lower timber's head ${gotHead.toFixed(2)} m, record ${wantHead.toFixed(2)} (${lp.headAboveKeelM != null ? lp.headAboveKeelM + ' over the keel' : lp.headBelowM + ' under the top head'}${alt ? (isLong ? ' + ' + alt + ' on the long side' : ', the short side') : ''}) at x ${xc.toFixed(1)} ${side}`);
if(alt>0)floorArms.push({x:xc,side:sg,y:gotHead,long:isLong,alt});
const gotLap=gotHead-footOf(up);
if(lp.lapM&&Math.abs(gotLap-lp.lapM)>.15)
say(v.id,'a lap off its length',`upper timber's foot ${gotLap.toFixed(2)} m below the lower's head, record ${lp.lapM} at x ${xc.toFixed(1)} ${side}`);
const zLo=footOf(up),zHi=gotHead;
const xAt=(run,y)=>{
const q=run.slice().sort((a2,c2)=>a2.y-c2.y);
if(y<=q[0].y)return q[0].x;if(y>=q[q.length-1].y)return q[q.length-1].x;
let k=1;while(k<q.length-1&&q[k].y<y)k++;
const t2=(y-q[k-1].y)/ Math.max(1e-6,q[k].y-q[k-1].y);
return q[k-1].x+t2*(q[k].x-q[k-1].x);
};
const xu=up.filter(r=>r.y>=zLo+.02&&r.y<=zHi-.02);
const dx=xu.length?xu.reduce((s2,r)=>s2+Math.abs(r.x-xAt(lo,r.y)),0)/ xu.length:sided;
if(dx<sided-.06)
say(v.id,'lapped timbers in one another',`${dx.toFixed(2)} m between their centres in the lap, a siding is ${sided} at x ${xc.toFixed(1)} ${side}`);
if(dx>1.5*sided)
say(v.id,'lapped timbers standing apart',`${dx.toFixed(2)} m between their centres in the lap, a siding is ${sided} at x ${xc.toFixed(1)} ${side}`);
const loTop=lo.reduce((m2,q)=>(q.y>m2.y?q:m2),{y:-1e9,s:0}).s;
if(H.frames.headRound&&bs&&loTop>.5*bs)
say(v.id,'a lap head cut square',`lower timber's top station ${loTop.toFixed(3)} m across, body ${bs.toFixed(3)}, record says rounded, at x ${xc.toFixed(1)} ${side}`);
});
}
}
}
}
const beamX=byName('deck-beam').map(bm=>{const b=bbox(bm);return(b[0]+b[3])/2;});
if(floorArms.length){
const byX=new Map();
for(const fa of floorArms){const k=fa.x.toFixed(2);if(!byX.has(k))byX.set(k,{x:fa.x});byX.get(k)[sideOf(fa.side)==='port'?'p':'s']=fa;}
const fl=[...byX.values()].filter(f=>f.s&&f.p).sort((a,c)=>a.x-c.x);
if(fl.length<fr.length-1-cutFrames.size)
say(v.id,'floors whose arms the rule could not pair',`${fl.length} floors read on both sides of ${fr.length} frames${cutFrames.size ? ' (' + cutFrames.size + ' end on the stem or the post and have none)' : ''}`);
for(const f of fl){
const d=Math.abs(f.p.y-f.s.y);
if(Math.abs(d-f.p.alt)>.15)
say(v.id,"a floor whose arms do not stand the record's height apart",`port arm ${f.p.y.toFixed(2)} m, starboard ${f.s.y.toFixed(2)}, ${d.toFixed(2)} apart, record ${f.p.alt} at x ${f.x.toFixed(1)}`);
f.longSide=sideOf(f.p.y>f.s.y?1:-1);
}
for(let i=1;i<fl.length;i++){
const skipped=(fl[i].x-fl[i-1].x)>1.5*rs;
const same=fl[i].longSide===fl[i-1].longSide;
if(same!==skipped)
say(v.id,skipped?'floors across a skipped station long on different sides':'neighbouring floors long on the same side',`${fl[i - 1].longSide} at x ${fl[i - 1].x.toFixed(1)} and ${fl[i].longSide} at x ${fl[i].x.toFixed(1)}${skipped ? ' (a station skipped between)' : ''}`);
}
}
xs.sort((a,b)=>a-b);
for(let i=1;i<xs.length;i++){
const d=xs[i]-xs[i-1];
const beamIn=beamX.some(x=>x>xs[i-1]&&x<xs[i]);
if(d<rs-.1||(d>rs+.1&&!beamIn)||d>2.3*rs+.05)
say(v.id,'frames off their pitch',`${d.toFixed(2)} m between frames at x ${xs[i - 1].toFixed(1)} and ${xs[i].toFixed(1)}, record ${rs}${beamIn ? ' (a beam stands between)' : ''}`);
}
}
if(H.castle&&H.castle.plan){
const cd=byName('castle-deck');let yC=-1e9,x0=1e9,x1=-1e9;
for(const q of[].concat(...cd.map(world))){yC=Math.max(yC,q[1]);x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);}
let under=1e9;for(const q of dv)if(q[0]>=x0&&q[0]<=x1)under=Math.min(under,q[1]);
if(H.castle.deckAboveKeelM!=null){
let datumC=1e9;for(const q of sv)if(Math.abs(q[0])<.5)datumC=Math.min(datumC,q[1]);
if(cd.length&&Math.abs((yC-datumC)-H.castle.deckAboveKeelM)>.15)
say(v.id,"a castle deck off the record's height over the keel",`${(yC - datumC).toFixed(2)} m over the skin's bottom at midships, record says ${H.castle.deckAboveKeelM}`);
}else{
const want=H.castle.deckHM||1.95;
if(cd.length&&under<1e8&&Math.abs((yC-under)-want)>.15)
say(v.id,'a castle deck off its headroom',`${(yC - under).toFixed(2)} m over the main deck's edge, record says ${want}`);
}
}
if(part.rail&&part.rail.y[0]<top0-.3)
say(v.id,'a rail that followed the deck down',`rail from ${part.rail.y[0].toFixed(2)} m, the skin's top at midships ${top0.toFixed(2)}`);
if(edge0<1e8&&edge0<.2)
say(v.id,'a deck at the waterline',`edge ${edge0.toFixed(2)} m over the water at midships — she floods`);
}
}
{
let skin=null;g.traverse(o=>{const p=tagOf(o);if(!skin&&o.isMesh&&p&&p.key==='planking')skin=o;});
const geo=skin&&skin.geometry;
if(geo&&geo.index&&geo.attributes.normal){
const P=geo.attributes.position,Nn=geo.attributes.normal,I=geo.index;
let bad=0,tot=0,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
let flat=0,fx0=1e9,fx1=-1e9,fy0=1e9,fy1=-1e9;
for(let t=0;t<I.count;t+=3){
const a=I.getX(t),b=I.getX(t+1),c=I.getX(t+2);
const ax=P.getX(a),ay=P.getY(a),az=P.getZ(a);
const e1x=P.getX(b)-ax,e1y=P.getY(b)-ay,e1z=P.getZ(b)-az;
const e2x=P.getX(c)-ax,e2y=P.getY(c)-ay,e2z=P.getZ(c)-az;
const nx=e1y*e2z-e1z*e2y,ny=e1z*e2x-e1x*e2z,nz=e1x*e2y-e1y*e2x;
if(Math.hypot(nx,ny,nz)/2<1e-4)continue;
tot++;
const sx=Nn.getX(a)+Nn.getX(b)+Nn.getX(c),sy=Nn.getY(a)+Nn.getY(b)+Nn.getY(c),sz=Nn.getZ(a)+Nn.getZ(b)+Nn.getZ(c);
const ln=Math.hypot(nx,ny,nz),ls=Math.hypot(sx,sy,sz)||1;
const cos=(nx*sx+ny*sy+nz*sz)/(ln*ls);
if(cos<-.5){bad++;x0=Math.min(x0,ax);x1=Math.max(x1,ax);y0=Math.min(y0,ay);y1=Math.max(y1,ay);}
else if(Math.abs(cos)<.3){flat++;fx0=Math.min(fx0,ax);fx1=Math.max(fx1,ax);fy0=Math.min(fy0,ay);fy1=Math.max(fy1,ay);}
}
if(bad)say(v.id,'skin faces wound against their normals',`${bad} of ${tot} triangles, at x ${x0.toFixed(1)} to ${x1.toFixed(1)}, y ${y0.toFixed(1)} to ${y1.toFixed(1)}`);
if(flat)say(v.id,'skin faces with no normal of their own',`${flat} of ${tot} triangles carry a normal lying in their own plane, at x ${fx0.toFixed(1)} to ${fx1.toFixed(1)}, y ${fy0.toFixed(1)} to ${fy1.toFixed(1)}`);
}
}
{
const onePiece=H.build==='dugout';
const metal=H.build==='iron'||H.build==='steel';
for(const k of['stempost','wale','keel','frames']){
const belongs=k==='stempost'?!onePiece&&H.build!=='bulkhead'
:k==='wale'?!onePiece&&!metal
:!onePiece;
if(onePiece&&part[k])
say(v.id,'assembly timber on a one-piece hull',
`${part[k].n} ${k} mesh(es) drawn on a hull the record calls one piece`);
else if(belongs&&!part[k])
say(v.id,`an assembled ship lost her ${k}`,
`build ${H.build} is assembled from members, and no ${k} is drawn`);
}
}
{
const undecked=H.deckLaid===false||(H.deck&&H.deck.covering==='bare');
if(undecked&&part.deck){
g.updateMatrixWorld(true);
const rc=new THREE.Raycaster();
const lanes=H.doubleHull?[-(H.hullSep||0)/2,(H.hullSep||0)/2]:[0];
const bmU=[];g.traverse(o=>{if(o.userData&&o.userData.crossbeam)bmU.push(o.userData.crossbeam.u);});
bmU.sort((a,b)=>a-b);
const stations=bmU.length>=2
?bmU.slice(0,-1).map((u,i)=>(u+bmU[i+1])/2).filter(u=>u>=.3&&u<=.8)
:[.35,.45,.55,.65,.75];
for(const lane of lanes){
let deepest=1e9;
for(const u of stations){
const x=(u-.5)*H.lwl;
rc.set(new THREE.Vector3(x,50,lane),new THREE.Vector3(0,-1,0));
const hit=rc.intersectObject(g,true)
.find(h=>{for(let e=h.object;e;e=e.parent)
if(e.visible===false)return false;
const p=tagOf(h.object);
return!p||p.name!=='Waterplane mask';});
if(hit)deepest=Math.min(deepest,hit.point.y);
}
if(deepest>-.02)
say(v.id,'an undecked hull is capped',
`rays down the ${lane ? sideOf(lane) + ' hull ' : ''}`
+`centreline bottom out at ${deepest === 1e9 ? 'nothing' : deepest.toFixed(2) + ' m'}`
+' — the record lays no deck, so the view should reach the floor of the '
+'hollow, below the load waterline');
}
}else if(!undecked&&part.deck&&part.deck.y[0]<-.02)
say(v.id,'a decked hull opened up',
`deck geometry reaches down to ${part.deck.y[0].toFixed(2)} m — below the load `
+'waterline, where no laid deck belongs; the open-hull gate has widened');
if(undecked&&part.rail)
say(v.id,'a capping rail on a hull with no deck edge',
`${part.rail.n} rail mesh(es) drawn, but the record lays no deck — the rim `
+'of the hull wall is the gunwale');
else if(!undecked&&!part.rail)
say(v.id,'a decked hull lost her rail',
'every decked hull carries her capping (empty spans come out '
+'vertex-identical, but the mesh exists), and none is drawn');
}
if(H.__mastTops&&H.__mastTops.length){
const mastBoxes=[];
g.traverse(o=>{if(o.isMesh&&tagOf(o)&&tagOf(o).key==='mast')
mastBoxes.push(new THREE.Box3().setFromObject(o));});
H.__mastTops.forEach((mt,i)=>{
let my=-1e9;
mastBoxes.forEach(b2=>{
if(mt.x>b2.min.x-3&&mt.x<b2.max.x+3)my=Math.max(my,b2.max.y);
});
if(my>-1e9&&mt.y-my>.5)
say(v.id,'stay anchored above its own truck',
`mast ${i} stay collar at ${mt.y.toFixed(1)} m vs drawn truck ${my.toFixed(1)} m`);
});
}
if(typeof H.bowTopM==='number'&&typeof H.freeboard==='number'){
const expect=H.freeboard+(H.sheerBow||0);
if(Math.abs(expect-H.bowTopM)>.4)
say(v.id,'a bow the record measured but the sheer ignores',
`freeboard ${H.freeboard} + sheerBow ${H.sheerBow} draws the stem head at `
+`${expect.toFixed(1)} m against the plates' bowTopM ${H.bowTopM} m`);
else{
g.updateMatrixWorld(true);
const rc=new THREE.Raycaster();
let worst=0,at=null;
for(const u of[.01,.02,.03]){
const line=H.freeboard+(H.sheerBow||0)*Math.pow(1-2*u,2.8);
rc.set(new THREE.Vector3((u-.5)*H.lwl,50,0),new THREE.Vector3(0,-1,0));
const hit=rc.intersectObject(g,true)
.find(ht=>{for(let e=ht.object;e;e=e.parent)
if(e.visible===false)return false;
const p=tagOf(ht.object);
return!p||p.name!=='Waterplane mask';});
if(hit&&Math.abs(hit.point.y-line)>worst){
worst=Math.abs(hit.point.y-line);at={u,hit:hit.point.y,line};
}
}
if(worst>.65)
say(v.id,'a drawn bow off its own recorded sheer line',
`ray at u ${at.u} lands ${at.hit.toFixed(2)} m where the record's sheer `
+`line runs ${at.line.toFixed(2)} m (bowTopM ${H.bowTopM})`);
}
}
if(H.tierAftU&&H.decks&&H.lwl){
const nT=H.decks,baseT=H.freeboard||0,
dhT=H.deckM||Math.min((H.beam||0)*.105,3.0);
const fl=i=>(i<=0)?baseT
:(H.tierFloorsM&&H.tierFloorsM[i-1]!==undefined)?H.tierFloorsM[i-1]
:baseT+dhT*i;
const rcT=new THREE.Raycaster();
const zs=[0,(H.beam||10)*.2,-(H.beam||10)*.2];
const drop=(x,z)=>{
rcT.set(new THREE.Vector3(x,90,z),new THREE.Vector3(0,-1,0));
const hit=rcT.intersectObject(g,true)
.find(ht=>{for(let e=ht.object;e;e=e.parent)
if(e.visible===false)return false;
const p=tagOf(ht.object);
return!p||p.name!=='Waterplane mask';});
return hit?hit.point.y:-1;
};
for(const k in H.tierAftU){
const i=+k;
if(!(i>0&&i<nT-1))continue;
const wall=(H.tierAftU[k]-.5)*H.lwl,roof=fl(i+1);
const sagK=(H.tierRound&&H.tierRound[k])?H.tierRound[k].sagittaM:0;
const fwd=Math.max(...zs.map(z=>drop(wall-.6,z)));
const aft=Math.min(...zs.map(z=>drop(wall+sagK+.6,z)));
if(fwd<roof-.5)
say(v.id,'a terrace the record pins but the drawn tier ignores',
`tier ${i} pinned aft at u ${H.tierAftU[k]} yet the ray just forward of the `
+`pin lands ${fwd.toFixed(2)} m where the tier roof runs ${roof.toFixed(2)} m`);
else if(aft>roof-.5)
say(v.id,'a tier drawn past its recorded aft pin',
`tier ${i} pinned aft at u ${H.tierAftU[k]} yet the ray just aft of the pin `
+`still lands ${aft.toFixed(2)} m — the wall stands beyond its own record`);
}
if(H.loa){
const rakeAllow2=((H.stemRake||0)+(H.sternRake||0))*H.loa;
const rakeScale2=rakeAllow2>0
?Math.min(1,Math.max(0,H.loa-H.lwl)/ rakeAllow2):1;
const tipU=.5+(.5*H.lwl+(H.sternRake||0)*rakeScale2*H.loa)/ H.lwl;
const pins2=Object.entries(H.tierAftU).map(([k2,p2])=>[+k2,p2]);
if(H.houseAt&&H.houseAt.length===2)pins2.push([0,H.houseAt[1]]);
for(const[i2,p2]of pins2)
if(p2>tipU-.0005)
say(v.id,'a terrace pinned past the ship\'s own counter',
`tier ${i2} aft pin u ${p2} vs the drawn stern extremity u ${tipU.toFixed(4)}`);
const swept=pins2.filter(([i2,p2])=>
i2>0&&i2<nT-1&&p2>1.0&&p2<=tipU-.0005);
if(swept.length){
const HSs2=SHIPS_HULL.hullSurface(H);
const qAtX2=(x)=>{
let lo=0,hi=1;
for(let it=0;it<32;it++){
const q=(lo+hi)/2;
if((q-.5)*H.lwl+HSs2.rake(q)<x)lo=q;else hi=q;
}
return(lo+hi)/2;
};
for(const[i2,p2]of swept){
const xPin=(p2-.5)*H.lwl;
const above=H.tierAftU[String(i2+1)];
const xAbove=((above!==undefined?above:p2-.05)-.5)*H.lwl;
const roof2=fl(i2+1);
for(const f of[.45,.6,.75]){
const x=xAbove+(xPin-xAbove)*f;
const zE=Math.abs(SHIPS_HULL.surfacePoint(H,HSs2,qAtX2(x),1.0)[2])
-(H.beam||10)*.015-.35;
if(zE<.8)continue;
const land=Math.min(drop(x,zE),drop(x,-zE));
if(land<roof2-.5)
say(v.id,'a counter the record pins but the drawn sweep never reaches',
`tier ${i2} pinned at u ${p2} past the perpendicular, yet the ray one `
+`waterway inside the true deck edge at x ${x.toFixed(1)} lands `
+`${land.toFixed(2)} m where the tier roof runs ${roof2.toFixed(2)} m`);
}
}
}
}
{
const HSw=SHIPS_HULL.hullSurface(H);
const edgeZ=(u)=>Math.abs(SHIPS_HULL.surfacePoint(H,HSw,u,1.0)[2])
-(H.beam||10)*.015-.35;
const wrec=H.tierWings||{};
for(const k in wrec){
const i=+k;
if(!Number.isFinite(i))continue;
const w=wrec[k];
const face=H.tierAftU[k];
if(face===undefined){
say(v.id,'a wing on a tier whose face no record pins',
`tierWings[${k}] with no tierAftU[${k}]`);
continue;
}
if(!(w.aftU>face+.004))
say(v.id,'a wing that does not outrun its own face',
`tierWings[${k}].aftU ${w.aftU} against the tier face u ${face}`);
if(!(w.depthM>0&&w.depthM<(H.beam||10)/2))
say(v.id,'a wing deeper than the half-beam it stands in',
`tierWings[${k}].depthM ${w.depthM} on beam ${H.beam}`);
const bw=wrec[String(i-1)];
const below=bw?bw.aftU
:(i-1>=1?H.tierAftU[String(i-1)]
:(H.houseAt?H.houseAt[1]:undefined));
if(below!==undefined&&w.aftU>below+1e-6)
say(v.id,'a wing tip past the floor that carries it',
`tierWings[${k}].aftU ${w.aftU} against the tier-below extent u ${below}`);
const uMid=(face+Math.min(w.aftU,
below!==undefined?below:w.aftU))/2;
const zE=edgeZ(uMid);
if(zE>.8){
const x=(uMid-.5)*H.lwl,wroof=fl(i+1);
const stand=Math.max(drop(x,zE),drop(x,-zE));
if(stand<wroof-.5)
say(v.id,'a recorded wing with no drawn structure',
`tierWings[${k}] pins the tip at u ${w.aftU} yet the deck-edge ray `
+`at u ${uMid.toFixed(3)} lands ${stand.toFixed(2)} m where the `
+`wing roof runs ${wroof.toFixed(2)} m`);
const uOpen=Math.max(uMid,face
+((H.tierRound&&H.tierRound[k])?H.tierRound[k].sagittaM:0)
/ H.lwl+.002);
const xO=(uOpen-.5)*H.lwl;
const open=Math.min(...[0,(H.beam||10)*.1,-(H.beam||10)*.1]
.map(z=>drop(xO,z)));
if(open>wroof-.5)
say(v.id,'a wing drawn as a full-width shelf',
`tier ${k} centreline ray at u ${uOpen.toFixed(3)} lands `
+`${open.toFixed(2)} m — the tier still crosses the notch the `
+`record recesses`);
}
}
for(const k in H.tierAftU){
const i=+k;
if(!(i>0&&i<nT-1)||wrec[k])continue;
const pin=H.tierAftU[k];
const bw2=wrec[String(i-1)];
const ext=bw2?bw2.aftU
:(i-1>=1?H.tierAftU[String(i-1)]:undefined);
const uProbe=pin+.012;
if(ext===undefined||uProbe>ext-.005)continue;
const zP=edgeZ(uProbe);
if(zP<.8)continue;
const xP=(uProbe-.5)*H.lwl;
const landE=Math.max(drop(xP,zP),drop(xP,-zP));
if(landE>fl(i)+1.5)
say(v.id,'a wing nobody attested',
`tier ${k} ends at u ${pin} with no tierWings, yet the deck-edge ray `
+`just aft lands ${landE.toFixed(2)} m — a story above the terrace `
+`floor ${fl(i).toFixed(2)} m`);
}
}
{
const rrec=H.tierRound||{};
const pitchR=((H.tierBands&&H.tierBands.pitchM)||2.6)/ H.lwl;
for(const k in rrec){
const i=+k;
if(!Number.isFinite(i))continue;
const r=rrec[k];
const face=H.tierAftU[k];
if(face===undefined){
say(v.id,'a round on a tier whose face no record pins',
`tierRound[${k}] with no tierAftU[${k}]`);
continue;
}
if(!(r.sagittaM>.3&&r.sagittaM<=(H.beam||10)*.45))
say(v.id,'a round the plate cannot support',
`tierRound[${k}].sagittaM ${r.sagittaM} on beam ${H.beam}`);
const wR=(H.tierWings||{})[k];
const boundR=(wR?wR.aftU
:(i-1>=1?H.tierAftU[String(i-1)]
:(H.houseAt?H.houseAt[1]:1)))-pitchR;
const apexU=face+r.sagittaM/ H.lwl;
if(apexU>=boundR)
say(v.id,'a round whose apex outruns its own notch',
`tierRound[${k}] puts the apex at u ${apexU.toFixed(4)} against the `
+`${wR ? 'wing chamfer' : 'floor below'} at u ${boundR.toFixed(4)}`);
if(i>0&&i<nT-1){
const xR=(face-.5)*H.lwl+r.sagittaM*.55;
const landR=drop(xR,0),roofR=fl(i+1);
if(landR<roofR-.5)
say(v.id,'a recorded round with no drawn bulge',
`tierRound[${k}] attests ${r.sagittaM} m of sweep yet the centreline `
+`ray at x ${xR.toFixed(1)} lands ${landR.toFixed(2)} m where the `
+`tier roof runs ${roofR.toFixed(2)} m`);
}
}
for(const k in H.tierAftU){
const i=+k;
if(!(i>0&&i<nT-1)||rrec[k])continue;
const pin=H.tierAftU[k];
const below=(H.tierWings&&H.tierWings[k])?H.tierWings[k].aftU
:(i-1>=1?H.tierAftU[String(i-1)]:undefined);
const uC=pin+1.2/ H.lwl;
if(below!==undefined&&uC>below-pitchR)continue;
const landC=drop((uC-.5)*H.lwl,0);
if(landC>fl(i+1)-.5)
say(v.id,'a bulge nobody attested',
`tier ${k} ends square at u ${pin} with no tierRound, yet the `
+`centreline ray 1.2 m aft lands ${landC.toFixed(2)} m at the tier's `
+`own roof height ${fl(i + 1).toFixed(2)} m`);
}
}
}
if(H.decks&&H.lwl&&!H.turrets&&!H.flightDeck&&g){
const n7=H.decks,B7=H.beam||10,L7=H.lwl;
const HS7=SHIPS_HULL.hullSurface(H);
const base7=H.freeboard||0,
dh7=H.deckM||Math.min(B7*.105,3.0);
const fl7=i=>(i<=0)?base7
:(H.tierFloorsM&&H.tierFloorsM[i-1]!==undefined)?H.tierFloorsM[i-1]
:base7+dh7*i;
const qAtX7=(x)=>{
if(x<=-.5*L7+HS7.rake(0))return 0;
if(x>=.5*L7+HS7.rake(1))return 1;
let lo=0,hi=1;
for(let it=0;it<32;it++){
const q=(lo+hi)/2;
if((q-.5)*L7+HS7.rake(q)<x)lo=q;else hi=q;
}
return(lo+hi)/2;
};
const shellTrue7=x=>Math.abs(SHIPS_HULL.surfacePoint(H,HS7,qAtX7(x),1.0)[2]);
const shellOld7=u=>Math.abs(SHIPS_HULL.surfacePoint(H,HS7,
Math.max(.001,Math.min(.999,u)),1.0)[2]);
const ns7=H.shellTiers||0,
taper7=H.houseTaper!==undefined?H.houseTaper:.16;
const predHalf=(i,x)=>{
const sh=i<ns7;
const wid=sh?B7:B7*(1-taper7*(.5+i/ n7));
const ins=sh?B7*.015:(taper7<.06?B7*.015:B7*.055);
return Math.max(B7*.06,Math.min(wid/2,shellTrue7(x)-ins));
};
const T7=SHIPS_HULL.linerHouse(H);
let pick=null;
for(let i=0;i<T7.tiers.length;i++){
const t=T7.tiers[i];
for(const[u7,dir7]of[[t.uA,1],[t.uB,-1]]){
const x7=(u7-.5)*L7,q7=qAtX7(x7);
if(q7>0&&q7<1
&&Math.abs((q7-.5)*L7+HS7.rake(q7)-x7)>.02)
say(v.id,'a station inversion the loft cannot trust',
`tier ${i} edge u ${u7.toFixed(4)}: bisection returns q ${q7.toFixed(5)} `
+`whose x misses the target by more than 2 cm`);
const bias7=shellTrue7(x7)-shellOld7(u7);
if(!pick||Math.abs(bias7)>Math.abs(pick.bias))
pick={i,u:u7,dir:dir7,bias:bias7};
}
}
if(pick&&Math.abs(pick.bias)>.5){
const rc7=new THREE.Raycaster();
const drop7=(x,z)=>{
rc7.set(new THREE.Vector3(x,90,z),new THREE.Vector3(0,-1,0));
const hit=rc7.intersectObject(g,true)
.find(ht=>{for(let e=ht.object;e;e=e.parent)
if(e.visible===false)return false;
const p=tagOf(ht.object);
return!p||p.name!=='Waterplane mask';});
return hit?hit.point.y:-1;
};
const xP=(pick.u-.5)*L7+pick.dir*1.2;
const wall7=predHalf(pick.i,xP),roof7=fl7(pick.i+1);
const inn=Math.min(drop7(xP,wall7-.35),drop7(xP,-(wall7-.35)));
if(inn<roof7-.5)
say(v.id,'a wall sized off a station it does not stand at',
`tier ${pick.i} edge u ${pick.u.toFixed(3)} carries ${pick.bias.toFixed(2)} m `
+`of rake bias, yet the ray one margin inside the true wall at x `
+`${xP.toFixed(1)} lands ${inn.toFixed(2)} m where the tier roof runs `
+`${roof7.toFixed(2)} m`);
for(const sgn of[1,-1]){
const outs=Math.min(...[xP-2,xP,xP+2]
.map(xx=>drop7(xx,sgn*(predHalf(pick.i,xx)+.6))));
if(outs>roof7-.5)
say(v.id,'a wall standing outside the shell station that sizes it',
`tier ${pick.i} edge u ${pick.u.toFixed(3)}: rays just outside the `
+`predicted wall land ${outs.toFixed(2)} m, at the tier's own roof `
+`height ${roof7.toFixed(2)} m`);
}
}
}
{
const strips=[];
g.traverse(o=>{if(o.isMesh&&o.name==='sternLivery')strips.push(o);});
const sl=H.sternLivery;
if(sl){
const shellsA=H.shellTiers||0;
if(!(sl.strakes>=1)||sl.strakes>shellsA)
say(v.id,'a livery rise the ship cannot carry',
`sternLivery.strakes ${sl.strakes} against ${shellsA} shell strake(s)`);
if(H.houseAt&&H.houseAt.length===2
&&!(sl.fromU>H.houseAt[0]&&sl.fromU<H.houseAt[1]-.01))
say(v.id,'a livery knee outside the house it paints',
`sternLivery.fromU ${sl.fromU} against houseAt [${H.houseAt}]`);
if(!strips.length){
say(v.id,'a recorded livery rise with no drawn paint',
`sternLivery attests ${sl.strakes} strake(s) risen and no sternLivery `
+'mesh stands in the scene');
}else{
const baseL=H.freeboard||0,
dhL=H.deckM||Math.min((H.beam||0)*.105,3.0);
const flL=i=>(i<=0)?baseL
:(H.tierFloorsM&&H.tierFloorsM[i-1]!==undefined)?H.tierFloorsM[i-1]
:baseL+dhL*i;
const topL=flL(Math.min(sl.strakes,shellsA));
const bb=new THREE.Box3();
strips.forEach(s2=>bb.union(new THREE.Box3().setFromObject(s2)));
if(H.houseAt&&H.houseAt.length===2
&&bb.max.x<(H.houseAt[1]-.5)*H.lwl-1.0)
say(v.id,'a livery rise that stops short of the stern it paints',
`the strip ends at x ${bb.max.x.toFixed(1)} where the house aft `
+`extremity runs to x ${((H.houseAt[1] - 0.5) * H.lwl).toFixed(1)}`);
if(Math.abs(bb.max.y-topL)>.35||Math.abs(bb.min.y-baseL)>.35)
say(v.id,'a paint line off its own recorded strake boundary',
`the strip spans y ${bb.min.y.toFixed(2)}–${bb.max.y.toFixed(2)} m where `
+`the record puts the rise ${baseL.toFixed(2)}–${topL.toFixed(2)} m`);
const ca=strips[0].geometry.getAttribute('color');
const want=new THREE.Color(H.topside||'#3a3a3c');
if(ca&&(Math.abs(ca.getX(0)-want.r)>.03
||Math.abs(ca.getY(0)-want.g)>.03
||Math.abs(ca.getZ(0)-want.b)>.03))
say(v.id,'risen paint that is not the topside\'s own',
`strip colour (${ca.getX(0).toFixed(2)}, ${ca.getY(0).toFixed(2)}, `
+`${ca.getZ(0).toFixed(2)}) against topside ${H.topside}`);
}
}else if(strips.length){
say(v.id,'risen paint nobody attested',
`${strips.length} sternLivery mesh(es) stand on a hull whose record `
+'carries no sternLivery');
}
}
{
const scr=[];
g.traverse(o=>{if(o.isMesh&&o.name==='fantailScreen')scr.push(o);});
const fs=H.fantailScreen;
if(fs){
if(!(fs.hM>=.9&&fs.hM<=2.0))
say(v.id,'a screen no deck edge carries',
`fantailScreen.hM ${fs.hM} — outside 0.9–2.0 m`);
if(!(fs.leanDeg>=0&&fs.leanDeg<=25))
say(v.id,'a screen leaning past its own plates',
`fantailScreen.leanDeg ${fs.leanDeg} — outside 0–25 deg`);
if(!(Number.isInteger(fs.tier)&&fs.tier>=0&&fs.tier<(H.decks||0)))
say(v.id,'a screen on a tier the ship does not have',
`fantailScreen.tier ${fs.tier} on ${H.decks || 0} decks`);
if(!scr.length){
say(v.id,'a recorded windscreen with no drawn glass',
`fantailScreen attests ${fs.hM} m of screen and no fantailScreen mesh `
+'stands in the scene');
}else{
const baseF=H.freeboard||0,
dhF=H.deckM||Math.min((H.beam||0)*.105,3.0);
const flF=i=>(i<=0)?baseF
:(H.tierFloorsM&&H.tierFloorsM[i-1]!==undefined)?H.tierFloorsM[i-1]
:baseF+dhF*i;
const yDeck=flF(fs.tier+1);
const bbF=new THREE.Box3();
scr.forEach(s2=>bbF.union(new THREE.Box3().setFromObject(s2)));
if(Math.abs(bbF.min.y-yDeck)>.35
||Math.abs(bbF.max.y-(yDeck+fs.hM))>.35)
say(v.id,'a screen off its own recorded deck edge',
`the glass spans y ${bbF.min.y.toFixed(2)}–${bbF.max.y.toFixed(2)} m `
+`where the record puts it ${yDeck.toFixed(2)}–`
+`${(yDeck + fs.hM).toFixed(2)} m`);
if(H.houseAt&&H.houseAt.length===2
&&bbF.max.x<(H.houseAt[1]-.5)*H.lwl-1.5)
say(v.id,'a screen that stops short of the sweep it rings',
`the glass ends at x ${bbF.max.x.toFixed(1)} where the house aft `
+`extremity runs to x ${((H.houseAt[1] - 0.5) * H.lwl).toFixed(1)}`);
const pa=scr[0].geometry.getAttribute('position');
let cx=0,cz=0,nB=0;
for(let q2=0;q2<pa.count;q2+=2){cx+=pa.getX(q2);cz+=pa.getZ(q2);nB++;}
cx/=nB;cz/=nB;
let leanOK=0;
for(let q2=0;q2+1<pa.count;q2+=2){
const dB=Math.hypot(pa.getX(q2)-cx,pa.getZ(q2)-cz);
const dT=Math.hypot(pa.getX(q2+1)-cx,pa.getZ(q2+1)-cz);
if(dT>dB+.02)leanOK++;
}
if(fs.leanDeg>2&&leanOK<nB*.9)
say(v.id,'a screen that does not lean the way the plates read',
`${leanOK} of ${nB} panel pairs stand outboard of their own base`);
}
}else if(scr.length){
say(v.id,'a windscreen nobody attested',
`${scr.length} fantailScreen mesh(es) stand on a hull whose record `
+'carries no fantailScreen');
}
}
(H.masts||[]).forEach((mk,i)=>{
if(mk.truckM===undefined||mk.rig!=='square')return;
const mt=(H.__mastTops||[]).find(t=>Math.abs(t.u-mk.at)<.02);
if(!mt){
say(v.id,'recorded truck with no drawn masthead',
`mast ${i} attests truckM ${mk.truckM} m and no masthead stands near u ${mk.at}`);
return;
}
const win=(H.beam||10)*.25;
let lo=1e9,hi=-1e9;
g.traverse(o=>{
if(!o.isMesh||!tagOf(o)||tagOf(o).key!=='mast')return;
const b2=new THREE.Box3().setFromObject(o);
if(Math.abs((b2.min.x+b2.max.x)/2-mt.x)<win){
lo=Math.min(lo,b2.min.y);hi=Math.max(hi,b2.max.y);
}
});
if(hi>lo&&Math.abs((hi-lo)-mk.truckM)>.75)
say(v.id,'mast short of its recorded flag-button',
`mast ${i} spans ${(hi - lo).toFixed(2)} m deck-to-truck against the record's `
+`${mk.truckM} m`);
});
(H.masts||[]).forEach((mk,i)=>{
if(mk.rig!=='gaff')return;
if(mk.truckM!==undefined&&mk.capFrac===undefined)
{say(v.id,'a gaff truck with no cap share',`mast ${i}: truckM ${mk.truckM} and no capFrac`);return;}
if(mk.capFrac===undefined)return;
if(!mk.topmast||!(mk.capFrac>=.3&&mk.capFrac<=.9))
say(v.id,'a gaff cap share out of its domain',`mast ${i}: topmast ${mk.topmast}, capFrac ${mk.capFrac}`);
const CR=mk.capRead;
if(!CR||!(CR.provenance&&CR.provenance.length>20)||!(CR.capOverDeckPx>0&&CR.truckOverDeckPx>0))
say(v.id,'a gaff cap share with no plate read',`mast ${i}: capRead absent or incomplete`);
else if(Math.abs(CR.capOverDeckPx/ CR.truckOverDeckPx-mk.capFrac)>.02)
say(v.id,"a gaff cap share off its plate read",`mast ${i}: read ${(CR.capOverDeckPx / CR.truckOverDeckPx).toFixed(3)}, record ${mk.capFrac}`);
const segsB=[];
g.traverse(o=>{const sg=o.isMesh&&o.userData.seg;if(sg&&sg.mi===i)segsB[sg.si]=sg;});
if(segsB.length!==2||!segsB[0]||!segsB[1])
{say(v.id,'a recorded gaff topmast not built',`mast ${i}: ${segsB.filter(Boolean).length} segment(s) built, want lower + topmast`);return;}
const foot=segsB[0].footY,cap=segsB[0].headY,truck=segsB[1].headY;
if(Math.abs((cap-foot)-mk.truckM*mk.capFrac)>.1)
say(v.id,'a gaff lower mast off its cap share',`mast ${i}: cap ${(cap - foot).toFixed(2)} m over its foot, record ${(mk.truckM * mk.capFrac).toFixed(2)}`);
if(Math.abs((truck-foot)-mk.truckM)>.1)
say(v.id,'a gaff topmast off its recorded truck',`mast ${i}: truck ${(truck - foot).toFixed(2)} m over its foot, record ${mk.truckM}`);
if(!(segsB[1].footY<cap-.3&&segsB[1].footY>foot+(cap-foot)*.7))
say(v.id,'a gaff topmast heel outside the doubling',`mast ${i}: heel ${(segsB[1].footY - foot).toFixed(2)} m, cap ${(cap - foot).toFixed(2)} m`);
let throat=Infinity;
g.traverse(o=>{const t=o.isMesh&&tagOf(o);if(!t||t.key!=='yard'||t.name!=='Gaff')return;
const b2=new THREE.Box3().setFromObject(o);
if(Math.abs(b2.min.x-segsB[0].headX)<(H.beam||8)*.6&&b2.min.y>foot)throat=Math.min(throat,b2.min.y);});
if(throat<Infinity&&throat>cap)
say(v.id,'a gaff hoisted above its lower masthead',`mast ${i}: gaff's lowest point ${(throat - foot).toFixed(2)} m over the foot, cap ${(cap - foot).toFixed(2)} m`);
});
(H.masts||[]).forEach((mk,i)=>{
if(mk.rig!=='gaff'||!mk.topmast||!mk.shrouds)return;
const sgB=[];
g.traverse(o=>{const sg=o.isMesh&&o.userData.seg;if(sg&&sg.mi===i)sgB[sg.si]={sg,o};});
if(!sgB[0]||!sgB[1])return;
const S0=sgB[0].sg,S1=sgB[1].sg;
let ctG=null,tsM=null;
g.traverse(o=>{
if(o.userData.gaffCrosstrees&&o.userData.gaffCrosstrees.mi===i)ctG=o;
if(o.isMesh&&o.userData.gaffTopShrouds&&o.userData.gaffTopShrouds.mi===i)tsM=o;
});
if(!tsM){say(v.id,'a gaff topmast unstayed',`mast ${i}: topmast ${S1.footY.toFixed(2)}–${S1.headY.toFixed(2)} m built, no topmast shrouds`);return;}
if(!ctG||(tagOf(ctG)||{}).name!=='Crosstrees at the lower masthead'){say(v.id,'a gaff topmast shroud with no crosstrees',`mast ${i}`);return;}
const ctBox=new THREE.Box3().setFromObject(ctG);
const ctY=(ctBox.min.y+ctBox.max.y)/2,ctZ=Math.max(-ctBox.min.z,ctBox.max.z);
if(!(ctY>S1.footY&&ctY<S0.headY))
say(v.id,'gaff crosstrees off the doubling',`mast ${i}: crosstrees at ${ctY.toFixed(2)} m, heel ${S1.footY.toFixed(2)}, cap ${S0.headY.toFixed(2)}`);
const T=tsM.userData.gaffTopShrouds,B1=T.built||[];
const pm=sgB[1].o;pm.updateMatrixWorld(true);
const pa=pm.geometry.attributes.position,V=new THREE.Vector3();
let yLo=Infinity,yHi=-Infinity;
for(let k=0;k<pa.count;k++){V.set(pa.getX(k),pa.getY(k),pa.getZ(k)).applyMatrix4(pm.matrixWorld);yLo=Math.min(yLo,V.y);yHi=Math.max(yHi,V.y);}
let rLo=0,rHi=0;
for(let k=0;k<pa.count;k++){V.set(pa.getX(k),pa.getY(k),pa.getZ(k)).applyMatrix4(pm.matrixWorld);
if(V.y<yLo+.05)rLo=Math.max(rLo,Math.abs(V.z));if(V.y>yHi-.05)rHi=Math.max(rHi,Math.abs(V.z));}
const radAt=y=>rLo+(rHi-rLo)*Math.max(0,Math.min(1,(y-yLo)/ Math.max(1e-6,yHi-yLo)));
const sh=[];
g.traverse(o=>{const p2=o.isMesh&&tagOf(o);if(p2&&p2.key==='shroud'&&p2.name==='Shrouds'&&o.userData.segs)sh.push(o);});
const lowFeet=[];
for(const o of sh)for(const[a,b2]of o.userData.segs)if(Math.abs(b2[0]-S0.headX)<3&&b2[1]>S0.footY+(S0.headY-S0.footY)*.8&&b2[1]<=S0.headY+.05)lowFeet.push(a);
if(B1.length!==2){say(v.id,'a gaff topmast unstayed',`mast ${i}: ${B1.length} topmast shroud lead(s), want one a side`);return;}
for(const q of B1){
const[hx,hy,hz]=q.head,[,ty,tz]=q.tip,[fx,fy,fz]=q.foot;
const len=S1.headY-S1.footY,rH=radAt(hy);
if(!(hy>=S1.footY+.8*len&&hy<=S1.headY)||Math.abs(hz)<rH*.95||Math.abs(hz)>rH+.12)
say(v.id,'a gaff topmast shroud off its hounds',`mast ${i} side ${q.side}: head ${hy.toFixed(2)} m (topmast ${S1.footY.toFixed(2)}–${S1.headY.toFixed(2)}), ${Math.abs(hz).toFixed(3)} m off the axis, pole ${rH.toFixed(3)}`);
if(ty<ctBox.min.y-.02||ty>ctBox.max.y+.1||Math.abs(tz)>ctZ+.02||Math.abs(tz)<.7*ctZ)
say(v.id,'a gaff topmast shroud off its crosstree',`mast ${i} side ${q.side}: bend at ${ty.toFixed(2)} m, ${Math.abs(tz).toFixed(2)} m out; crosstrees ${ctY.toFixed(2)} m, ${ctZ.toFixed(2)} m out`);
const own=lowFeet.filter(a=>Math.sign(a[2])===Math.sign(q.side));
if(!own.length){say(v.id,'a gaff topmast shroud with no lower shrouds to set up beside',`mast ${i} side ${q.side}`);continue;}
const aft=own.reduce((m2,a)=>(a[0]>m2[0]?a:m2),own[0]);
if(Math.abs(fy-aft[1])>.05||Math.abs(Math.abs(fz)-Math.abs(aft[2]))>.5||!(fx>aft[0])||fx-aft[0]>(H.beam||8)*.25)
say(v.id,'a gaff topmast shroud set up off the rail',`mast ${i} side ${q.side}: foot ${fx.toFixed(2)}, ${fy.toFixed(2)}, ${Math.abs(fz).toFixed(2)}; after lower shroud's foot ${aft[0].toFixed(2)}, ${aft[1].toFixed(2)}, ${Math.abs(aft[2]).toFixed(2)}`);
}
const mb=new THREE.Box3().setFromObject(tsM);
const hMax=Math.max(...B1.map(q=>q.head[1]));
if(Math.abs(mb.max.y-hMax)>.1)
say(v.id,'a gaff topmast shroud record off its mesh',`mast ${i}: mesh top ${mb.max.y.toFixed(2)}, record head ${hMax.toFixed(2)}`);
});
g.traverse(o=>{
if(!o.isGroup||!o.userData.part||o.userData.part.key!=='anchor')return;
const cyl=[],tor=[];
o.traverse(m=>{if(!m.isMesh||!m.geometry)return;
if(m.geometry.type==='CylinderGeometry')cyl.push(m);if(m.geometry.type==='TorusGeometry')tor.push(m);});
if(!cyl.length||!tor.length)return;
o.updateMatrixWorld(true);
const shank=cyl.reduce((a,b)=>(b.geometry.parameters.height>a.geometry.parameters.height?b:a),cyl[0]);
const ringC=new THREE.Box3().setFromObject(tor[0]).getCenter(new THREE.Vector3());
const hh=shank.geometry.parameters.height/2;
const e1=new THREE.Vector3(0,hh,0).applyMatrix4(shank.matrixWorld),e2=new THREE.Vector3(0,-hh,0).applyMatrix4(shank.matrixWorld);
const crown=e1.distanceTo(ringC)>e2.distanceTo(ringC)?e1:e2;
const toRing=ringC.clone().sub(crown).normalize();
const angs=[];
for(const m of cyl){
if(m===shank||m.geometry.parameters.radialSegments<8||/^stock/.test(m.userData.ap||''))continue;
const a=m.geometry.attributes.position,w=new THREE.Vector3();let far=null,fd=-1;
for(let j=0;j<a.count;j++){w.fromBufferAttribute(a,j).applyMatrix4(m.matrixWorld);const d=w.distanceTo(crown);if(d>fd){fd=d;far=w.clone();}}
angs.push(Math.acos(Math.max(-1,Math.min(1,far.sub(crown).normalize().dot(toRing))))*180/ Math.PI);
}
const bad=angs.filter(a=>Math.abs(a-60)>5);
if(!angs.length)say(v.id,'an anchor with no arms','no round cylinder but the shank');
else if(bad.length)say(v.id,'anchor arms not at sixty degrees to the shank',`bill-crown-ring angles ${angs.map(a => a.toFixed(1)).join(', ')}°; Falconer gives 60°, the arms rising from the crown toward the ring`);
});
g.traverse(o=>{
if(!o.isGroup||!o.userData.part||o.userData.part.key!=='anchor')return;
const ms=[];o.traverse(m=>{if(m.isMesh&&m.geometry&&m.userData.ap)ms.push(m);});
const shank=ms.find(m=>m.userData.ap==='shank');
const halves=ms.filter(m=>m.userData.ap==='stock');
if(!shank||!halves.length)return;
const s=shank.geometry.parameters.height,P=halves[0].geometry.parameters;
const sq=P.radialSegments===4,k=sq?Math.SQRT2:2;
const mid=P.radiusBottom*k,end=P.radiusTop*k,len=halves.reduce((a,m)=>a+m.geometry.parameters.height,0);
const off=(a,b)=>Math.abs(a/ b-1)>.05;
if(off(len,s))say(v.id,'anchor stock not as long as the shank',`stock ${len.toFixed(2)} m, shank ${s.toFixed(2)} m; Cotsell: equal`);
if(sq&&(off(mid,s/12)||off(end,s/24)))
say(v.id,'wood anchor stock not Cotsell\'s size',`middle ${(mid / s).toFixed(3)}, ends ${(end / s).toFixed(3)} of the length; Cotsell: 1/12 (0.083) and 1/24 (0.042)`);
if(!sq&&off(mid,s/24))say(v.id,'iron anchor stock not Cotsell\'s size',`middle ${(mid / s).toFixed(3)} of the length; Cotsell: 1/24 (0.042)`);
if(sq){
const hoops=ms.filter(m=>m.userData.ap==='hoop');
if(hoops.length!==6)say(v.id,'wood anchor stock without six hoops',`${hoops.length} hoops; Cotsell pl. 31 fig. 1 shows six, three a side`);
for(const h of hoops){
const t=Math.min(1,Math.abs(h.position.z)/(len/2)),here=mid+(end-mid)*t,w=h.geometry.parameters.width;
if(w<here||w>here*1.25){say(v.id,'anchor stock hoop does not bind the stock',`hoop ${w.toFixed(3)} m across where the stock is ${here.toFixed(3)} m (${(w / here).toFixed(2)}x)`);break;}
}
}
});
if(part.cathead||part.anchor){
const HSa=SHIPS_HULL.hullSurface(H),invA=new THREE.Matrix4().copy(g.matrixWorld).invert();
const L=H.lwl,w=new THREE.Vector3();
const uAt=(x,vv)=>{let a=0,b=1;for(let i=0;i<26;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSa,m,vv)[0]<x)a=m;else b=m;}return(a+b)/2;};
const halfAt=(x,y)=>{const u=uAt(x,.9),u1=uAt(x,1);
if(SHIPS_HULL.surfacePoint(H,HSa,u1,1)[1]<y){const t=HSa.islandTop?HSa.islandTop(u1):null;
return t!==null&&y<=t?(H.bodies?SHIPS_HULL.sideOver(H,HSa,u1,y):Math.abs(SHIPS_HULL.surfacePoint(H,HSa,u1,1)[2])):null;}
let a=0,b=1;for(let i=0;i<24;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSa,u,m)[1]<y)a=m;else b=m;}
return Math.abs(SHIPS_HULL.surfacePoint(H,HSa,u,(a+b)/2)[2]);};
const segs=[];
g.traverse(m=>{if(!m.isMesh||!m.userData.part||m.userData.part.key!=='shroud'||m.userData.part.name!=='Shrouds')return;
const a=m.geometry.attributes.position,Q=[];
for(let j=0;j<a.count;j++){w.fromBufferAttribute(a,j).applyMatrix4(m.matrixWorld).applyMatrix4(invA);Q.push([w.x,w.y,w.z]);}
const c=A=>A.reduce((s2,p)=>[s2[0]+p[0]/ A.length,s2[1]+p[1]/ A.length,s2[2]+p[2]/ A.length],[0,0,0]);
for(let i=0;i+7<Q.length;i+=8){const p=c(Q.slice(i,i+4)),q=c(Q.slice(i+4,i+8));segs.push(p[1]<q[1]?[p,q]:[q,p]);}});
g.traverse(o=>{
if(!o.isGroup||!o.userData.part||o.userData.part.key!=='anchor')return;
const P=[],tips=[];
o.traverse(m=>{if(!m.isMesh||!m.geometry)return;const a=m.geometry.attributes.position;
for(let j=0;j<a.count;j++){w.fromBufferAttribute(a,j).applyMatrix4(m.matrixWorld).applyMatrix4(invA);P.push([w.x,w.y,w.z]);}});
if(!P.length)return;
const sg=Math.sign(P.reduce((s2,p)=>s2+p[2],0))||1;
let inside=0,worst=1e9,at=null,near=1e9,nearAt=null;
for(const p of P){const h=halfAt(p[0],p[1]);if(h===null)continue;const d=Math.abs(p[2])-h;
if(d<-.005){inside++;if(d<worst){worst=d;at=p;}}
if(d<near){near=d;nearAt=p;}}
if(inside)say(v.id,'an anchor inside the bow',`${inside} vertices inside the skin, worst ${(-worst).toFixed(3)} m at x ${at[0].toFixed(2)}, y ${at[1].toFixed(2)}`);
if(near>.5)say(v.id,'a catted anchor with no bill on the side',`nearest anchor vertex ${near.toFixed(2)} m off the skin`);
let hit=null;
for(const[a,b]of segs){if(Math.sign(a[2])!==sg)continue;
for(const p of P){const t=(p[1]-a[1])/(b[1]-a[1]);if(!(t>=0&&t<=1))continue;
const x=a[0]+(b[0]-a[0])*t,z=Math.abs(a[2]+(b[2]-a[2])*t);if(Math.abs(p[0]-x)>.06)continue;
const gap=z-Math.abs(p[2]);if(Math.abs(gap)<.05||gap<0){if(!hit||gap<hit.gap)hit={gap,x,y:p[1]};}}}
if(hit)say(v.id,'a shroud through the catted anchor',`a lower shroud ${hit.gap.toFixed(3)} m from an anchor vertex at x ${hit.x.toFixed(2)}, y ${hit.y.toFixed(2)}`);
});
}
if(part.anchor&&H.channels&&Array.isArray(H.channels.masts)){
const invB=new THREE.Matrix4().copy(g.matrixWorld).invert(),w=new THREE.Vector3();
const vertsOf=o=>{const P=[];o.updateMatrixWorld(true);o.traverse(m=>{if(!m.isMesh||!m.geometry)return;const a=m.geometry.attributes.position;
for(let j=0;j<a.count;j++){w.fromBufferAttribute(a,j).applyMatrix4(m.matrixWorld).applyMatrix4(invB);P.push([w.x,w.y,w.z]);}});return P;};
const chans=[],plank={'Anchor-lining':[],'Bolster':[],'Bill-board':[]},anchors=[];
g.traverse(o=>{
if(o.isMesh&&o.userData.channel&&o.userData.channel.rec)chans.push(vertsOf(o));
if(o.isMesh&&o.userData.part&&o.userData.part.key==='anchorLining'&&plank[o.userData.part.name])plank[o.userData.part.name].push(vertsOf(o));
if(o.isGroup&&o.userData.part&&o.userData.part.key==='anchor'&&o.userData.anchorStow)anchors.push([o.userData.anchorStow,vertsOf(o)]);
});
const box=P=>[0,1,2].map(i=>[Math.min(...P.map(p=>p[i])),Math.max(...P.map(p=>p[i]))]);
for(const[st,AV]of anchors){
const bill=st.bill,sg=Math.sign(bill[2])||1;
const mine=chans.filter(C=>Math.sign(C.reduce((s2,p)=>s2+p[2],0))===sg);
const at=mine.map(C=>C.filter(p=>Math.abs(p[0]-bill[0])<.25)).find(Q=>Q.length);
if(!at)continue;
const cTop=Math.max(...at.map(p=>p[1])),cBot=Math.min(...at.map(p=>p[1]));
const cIn=Math.min(...at.map(p=>Math.abs(p[2]))),cOut=Math.max(...at.map(p=>Math.abs(p[2])));
if(!(bill[1]>cTop))say(v.id,'a stowed bill under the fore channel',`bill at y ${bill[1].toFixed(2)}, the channel's upper side at ${cTop.toFixed(2)}; Steel stows it on the bill-board above the channel`);
const side=L=>L.filter(P=>Math.sign(P.reduce((s2,p)=>s2+p[2],0))===sg).map(box);
const BB=side(plank['Bill-board']).find(b=>b[0][0]<=bill[0]&&b[0][1]>=bill[0]);
if(!BB)say(v.id,'no bill-board under the stowed bill',`no Bill-board covers x ${bill[0].toFixed(2)}`);
else{
if(st.gunwale){
if(BB[1][0]>cTop+.02||BB[1][1]<st.gunwale.top-.02)say(v.id,'a bill-board short of the top of the side',`board y ${BB[1][0].toFixed(2)}–${BB[1][1].toFixed(2)}, channel top ${cTop.toFixed(2)}, top of the side ${st.gunwale.top.toFixed(2)}`);
if(!(bill[1]>BB[1][1]))say(v.id,'a bill on the gunwale below its bill-board\'s head',`bill y ${bill[1].toFixed(2)}, board head ${BB[1][1].toFixed(2)}`);
}else{
if(BB[1][0]>cTop+.02||BB[1][1]<bill[1])say(v.id,'a bill-board short of the bill',`board y ${BB[1][0].toFixed(2)}–${BB[1][1].toFixed(2)}, channel top ${cTop.toFixed(2)}, bill ${bill[1].toFixed(2)}`);
if(Math.abs(bill[2])<Math.max(Math.abs(BB[2][0]),Math.abs(BB[2][1])))say(v.id,'a bill inside its bill-board',`bill |z| ${Math.abs(bill[2]).toFixed(2)}`);
}
}
const LN=side(plank['Anchor-lining']),BO=side(plank['Bolster']);
const ln=LN.find(b=>b[0][0]<=bill[0]+1&&b[0][1]>=bill[0]-1);
if(!ln){say(v.id,'no anchor-lining under the fore channel',`no Anchor-lining within 1 m of the bill's station x ${bill[0].toFixed(2)}`);continue;}
if(Math.abs(ln[1][1]-cBot)>.05)say(v.id,'an anchor-lining off the channel',`lining top ${ln[1][1].toFixed(2)}, channel underside ${cBot.toFixed(2)}`);
const bo=BO.find(b=>b[0][0]<=ln[0][1]&&b[0][1]>=ln[0][0]);
if(!bo||Math.abs(bo[1][1]-ln[1][0])>.05)say(v.id,'an anchor-lining with no bolster',bo?`bolster top ${bo[1][1].toFixed(2)}, lining foot ${ln[1][0].toFixed(2)}`:'no Bolster under the lining');
const ring=st.ring,R=Math.hypot(bill[0]-ring[0],bill[1]-ring[1],bill[2]-ring[2]),yM=(ln[1][0]+ln[1][1])/2;
const xm=ring[0]+Math.sqrt(Math.max(0,R*R-(yM-ring[1])**2));
const LP=plank['Anchor-lining'].find(P=>Math.sign(P[0][2])===sg)||[];
const band=LP.filter(p=>Math.abs(p[1]-yM)<.12).map(p=>p[0]);
const rowsS=SHIPS_HULL.tierPortRows(H),STs=SHIPS_HULL.tierPortStations(H)[rowsS.length-1],HSs=SHIPS_HULL.hullSurface(H);
const inPort=STs?STs.ports.map(pp=>[SHIPS_HULL.surfacePoint(H,HSs,pp.uLo,pp.v)[0],SHIPS_HULL.surfacePoint(H,HSs,pp.uHi,pp.v)[0]])
.map(q=>[Math.min(...q),Math.max(...q)]).find(q=>q[0]<xm&&q[1]>xm):null;
if(inPort&&band.length){if(!(Math.max(...band)<=inPort[0]&&Math.max(...band)>inPort[0]-.10))say(v.id,'an anchor-lining off the pier before a port across the curve',`the curve at y ${yM.toFixed(2)} is x ${xm.toFixed(2)}, inside the port ${inPort[0].toFixed(2)}–${inPort[1].toFixed(2)}; the lining ${Math.min(...band).toFixed(2)}–${Math.max(...band).toFixed(2)}`);}
else if(band.length&&!(Math.min(...band)<=xm&&Math.max(...band)>=xm))say(v.id,'an anchor-lining off the bill\'s curve',`the curve at y ${yM.toFixed(2)} is x ${xm.toFixed(2)}, the lining ${Math.min(...band).toFixed(2)}–${Math.max(...band).toFixed(2)}`);
const rows=SHIPS_HULL.tierPortRows(H),ST=SHIPS_HULL.tierPortStations(H)[rows.length-1];
if(ST){const HSb=SHIPS_HULL.hullSurface(H);
for(const p of ST.ports){const x0=SHIPS_HULL.surfacePoint(H,HSb,p.uLo,p.v)[0],x1=SHIPS_HULL.surfacePoint(H,HSb,p.uHi,p.v)[0];
const y0=SHIPS_HULL.surfacePoint(H,HSb,p.u,p.lo)[1],y1=SHIPS_HULL.surfacePoint(H,HSb,p.u,p.hi)[1];
const n=LP.filter(q=>q[0]>Math.min(x0,x1)+.01&&q[0]<Math.max(x0,x1)-.01&&q[1]>y0&&q[1]<y1).length;
if(n)say(v.id,'an anchor-lining over a port',`${n} lining vertices over the port at x ${Math.min(x0, x1).toFixed(2)}–${Math.max(x0, x1).toFixed(2)}`);}}
let inC=0;
for(const C of mine){const xs=box(C)[0];
for(const p of AV){if(p[0]<xs[0]||p[0]>xs[1])continue;
const near=C.filter(q=>Math.abs(q[0]-p[0])<.3);if(!near.length)continue;
const t=Math.max(...near.map(q=>q[1])),b0=Math.min(...near.map(q=>q[1])),zi=Math.min(...near.map(q=>Math.abs(q[2]))),zo=Math.max(...near.map(q=>Math.abs(q[2])));
if(p[1]>b0+.005&&p[1]<t-.005&&Math.abs(p[2])>zi+.005&&Math.abs(p[2])<zo-.005)inC++;}}
if(inC)say(v.id,'an anchor through the fore channel',`${inC} anchor vertices inside the channel's solid`);
}
}
if(part.anchor){
const invB=new THREE.Matrix4().copy(g.matrixWorld).invert(),w=new THREE.Vector3();
const vertsOf=o=>{const P=[];o.updateMatrixWorld(true);o.traverse(m=>{if(!m.isMesh||!m.geometry)return;const a=m.geometry.attributes.position;
for(let j=0;j<a.count;j++){w.fromBufferAttribute(a,j).applyMatrix4(m.matrixWorld).applyMatrix4(invB);P.push([w.x,w.y,w.z]);}});return P;};
const cats=[],stops=[],paints=[],anchors=[];
g.traverse(o=>{
const k=o.userData.part&&o.userData.part.key;
if(o.isGroup&&k==='cathead'){let sh=0,cl=0;o.traverse(m=>{if(m.userData.catSheave)sh++;if(m.userData.thumbCleat)cl++;});cats.push({V:vertsOf(o),sh,cl});}
if(o.isMesh&&o.userData.catStopper)stops.push(vertsOf(o));
if(o.isMesh&&o.userData.shankPainter)paints.push(vertsOf(o));
if(o.isGroup&&k==='anchor'&&o.userData.anchorStow){let ring=null;o.traverse(m=>{if(m.isMesh&&m.geometry&&m.geometry.type==='TorusGeometry')ring=m;});
anchors.push({st:o.userData.anchorStow,R:ring?vertsOf(ring):[],rr:ring?ring.geometry.parameters.radius-ring.geometry.parameters.tube:0});}
});
const sgnOf=P=>Math.sign(P.reduce((s2,p)=>s2+p[2],0))||1;
const box=P=>[0,1,2].map(i=>[Math.min(...P.map(p=>p[i])),Math.max(...P.map(p=>p[i]))]);
for(const A of anchors){
const st=A.st,sg=Math.sign(st.ring[2])||1,ring=st.ring;
const C=cats.find(c=>sgnOf(c.V)===sg);
if(!C){say(v.id,'a catted anchor with no cathead',`ring at x ${ring[0].toFixed(2)}`);continue;}
const rTop=A.R.length?Math.max(...A.R.map(p=>p[1])):ring[1];
const over=C.V.filter(p=>Math.abs(p[0]-ring[0])<A.rr+.05&&Math.abs(p[2]-ring[2])<A.rr+.05);
if(over.length&&rTop>=Math.min(...over.map(p=>p[1])))say(v.id,'an anchor ring inside its cathead',`ring top ${rTop.toFixed(3)}, the cathead's underside over it ${Math.min(...over.map(p => p[1])).toFixed(3)}`);
if(C.sh!==3||C.cl<1)say(v.id,'a cathead without its sheaves',`${C.sh} sheaves and ${C.cl} thumb cleat(s); Steel's table gives three sheaves in the outer end`);
const cb=box(C.V);
const sp=stops.filter(P=>sgnOf(P)===sg);
const through=sp.some(P=>P.some(p=>Math.hypot(p[0]-ring[0],p[1]-ring[1],p[2]-ring[2])<A.rr));
const reach=sp.some(P=>P.some(p=>p[0]>=cb[0][0]&&p[0]<=cb[0][1]&&p[1]>=cb[1][0]-.05&&p[1]<=cb[1][1]+.05&&p[2]>=cb[2][0]&&p[2]<=cb[2][1]));
if(!sp.length||!through||!reach)say(v.id,'an anchor ring with no stopper',sp.length?`stopper ${through ? '' : 'does not pass through the ring '}${reach ? '' : 'does not reach the cathead'}`:'no Anchor stopper on this side');
const pp=paints.filter(P=>sgnOf(P)===sg);
const a=new THREE.Vector3(...ring),b=new THREE.Vector3(...st.crown),d=b.clone().sub(a),Ld=d.length();d.normalize();
const toShank=p=>{const q=new THREE.Vector3(...p).sub(a);const t=Math.max(0,Math.min(Ld,q.dot(d)));return q.addScaledVector(d,-t).length();};
const near=pp.length?Math.min(...pp.flat().map(toShank)):9;
const rS=Ld*.021/1.0+.1;
if(!pp.length||near>rS+.12)say(v.id,'an anchor shank with no shank-painter',pp.length?`nearest shank-painter vertex ${near.toFixed(2)} m from the shank`:'no Shank-painter on this side');
else if(Math.min(...pp.flat().map(p=>p[0]))<=cb[0][0])say(v.id,'a shank-painter forward of the cathead',`foremost painter vertex x ${Math.min(...pp.flat().map(p => p[0])).toFixed(2)}, the cathead's ${cb[0][0].toFixed(2)}`);
}
}
if(part.anchor&&part.cathead){
const HSg=SHIPS_HULL.hullSurface(H),invG=new THREE.Matrix4().copy(g.matrixWorld).invert(),w=new THREE.Vector3();
const uAt=x=>{let a=0,b=1;for(let i=0;i<26;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSg,m,1)[0]<x)a=m;else b=m;}return(a+b)/2;};
const topAt=x=>{const u=uAt(x),p=SHIPS_HULL.surfacePoint(H,HSg,u,1),t=HSg.islandTop?HSg.islandTop(u):null;
return{y:t!==null&&t>p[1]?t:p[1],half:H.bodies&&t!==null&&t>p[1]?SHIPS_HULL.sideOver(H,HSg,u,t):Math.abs(p[2])};};
const vertsOf=o=>{const P=[];o.updateMatrixWorld(true);o.traverse(m=>{if(!m.isMesh||!m.geometry)return;const a=m.geometry.attributes.position;
for(let j=0;j<a.count;j++){w.fromBufferAttribute(a,j).applyMatrix4(m.matrixWorld).applyMatrix4(invG);P.push([w.x,w.y,w.z]);}});return P;};
const cats=[],anchors=[];
g.traverse(o=>{const k=o.userData.part&&o.userData.part.key;
if(o.isGroup&&k==='cathead')cats.push(vertsOf(o));
if(o.isGroup&&k==='anchor'&&o.userData.anchorStow)anchors.push(vertsOf(o));});
const sgnOf=P=>Math.sign(P.reduce((s2,p)=>s2+p[2],0))||1;
for(const P of anchors){
const sg=sgnOf(P),C=cats.find(c=>sgnOf(c)===sg);
if(!C)continue;
const xAft=Math.max(...C.map(p=>p[0])),cTop=Math.max(...C.map(p=>p[1]));
if(topAt(xAft).y>=cTop)continue;
let best=null;
for(const p of P){if(p[0]<=xAft)continue;const T=topAt(p[0]),dy=p[1]-T.y,dz=T.half-Math.abs(p[2]);
if(dy>=-.02&&dy<=.15&&dz>=0&&dz<.5){best=p;break;}}
if(!best){let hi=null;for(const p of P)if(p[0]>xAft){const d=p[1]-topAt(p[0]).y;if(!hi||d>hi.d)hi={d,p};}
say(v.id,'a stowed bower with no arm on the gunwale',hi?`the anchor's highest point abaft the cathead stands ${hi.d.toFixed(2)} m from the top of the side at x ${hi.p[0].toFixed(2)}, ${Math.abs(hi.p[2]).toFixed(2)} m off the centreline`:'no anchor vertex abaft the cathead');}
}
}
if(part.cathead&&!H.iron){
const HSc=SHIPS_HULL.hullSurface(H),invC=new THREE.Matrix4().copy(g.matrixWorld).invert();
const uAtC=x=>{let a=0,b=1;for(let i=0;i<26;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSc,m,1)[0]<x)a=m;else b=m;}return(a+b)/2;};
const R=H.cathead&&H.cathead.outM?H.cathead:null;
g.traverse(o=>{
if(!(o.isGroup&&o.userData.part&&o.userData.part.key==='cathead'))return;
let bm=null;o.traverse(m=>{const P=m.isMesh&&m.geometry&&m.geometry.parameters;if(P&&P.depth&&(!bm||P.depth>bm.geometry.parameters.depth))bm=m;});
if(!bm)return;
bm.updateMatrixWorld(true);
const P=bm.geometry.parameters,T=new THREE.Matrix4().multiplyMatrices(invC,bm.matrixWorld);
const at=(y,z)=>new THREE.Vector3(0,y,z).applyMatrix4(T);
let cross=null,prev=null;
for(let i=0;i<=200;i++){
const z=-P.depth/2+P.depth*i/200,q=at(-P.height/2,z),u=uAtC(q.x),half=Math.abs(SHIPS_HULL.surfacePoint(H,HSc,u,1)[2]);
const d=Math.abs(q.z)-half;
if(prev&&prev.d<0&&d>=0){cross={q,u,z};break;}
prev={d};
}
if(!cross){say(v.id,'a cathead that never crosses the side',`its underside stays ${prev && prev.d < 0 ? 'inside' : 'outside'} the sheer's half-breadth`);return;}
const dk=HSc.islandDeck?HSc.islandDeck(cross.u):null;
if(dk!==null&&Math.abs(cross.q.y-dk)>.05)say(v.id,'a cathead off its forecastle deck',`underside ${cross.q.y.toFixed(2)} where it crosses the side at x ${cross.q.x.toFixed(2)}, the island's deck ${dk.toFixed(2)}; Steel: the lower part comes on the plank of the deck at the side`);
if(R){
if(Math.abs(P.width-R.sidedM)>.01||Math.abs(P.height-R.deepM)>.01)say(v.id,'a cathead off its recorded section',`${P.width.toFixed(3)} x ${P.height.toFixed(3)} m, recorded ${R.sidedM} x ${R.deepM}`);
const a0=at(0,-P.depth/2),a1=at(0,P.depth/2),dl=a1.clone().sub(a0),rise=dl.y/ Math.hypot(dl.x,dl.z);
if(Math.abs(rise-R.stivePerFt)>.1*R.stivePerFt)say(v.id,'a cathead off its recorded stive',`rises ${(rise * 12).toFixed(2)} in a foot, recorded ${(R.stivePerFt * 12).toFixed(2)}`);
const outb=P.depth/2-cross.z;
if(Math.abs(outb-R.outM)>.15)say(v.id,'a cathead off its recorded length without board',`${outb.toFixed(2)} m beyond the side, recorded ${R.outM}`);
}
});
}
if(H.hawse&&H.hawse.diaM>0){
const HSh=SHIPS_HULL.hullSurface(H),invH=new THREE.Matrix4().copy(g.matrixWorld).invert();
const vAtYh=(u,y)=>{let a=0,b=1;for(let i=0;i<30;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSh,u,m)[1]<y)a=m;else b=m;}return(a+b)/2;};
const holes=[];
g.traverse(o=>{
if(!(o.isGroup&&o.userData.part&&o.userData.part.key==='hawse'))return;
let face=null;o.traverse(m=>{if(m.isMesh&&m.userData.hawseFace)face=m;});
if(!face){say(v.id,'a hawse-hole with no face','the group carries no closed face');return;}
face.updateMatrixWorld(true);
const c=new THREE.Vector3().applyMatrix4(new THREE.Matrix4().multiplyMatrices(invH,face.matrixWorld));
holes.push({c,r:face.geometry.parameters.radius});
});
const SD=H.hawse.sidingsM;
const cents=SD?[SD.apron/2+SD.knightHead+SD.pieces[0],SD.apron/2+SD.knightHead+SD.pieces[0]+SD.pieces[1]+SD.pieces[2]]
:(H.hawse.centresM||[]);
if(SD&&H.hawse.clearM>0){
const clear=cents[1]-cents[0]-H.hawse.diaM;
if(Math.abs(clear-H.hawse.clearM)>.01&&!H.hawse.contested)
say(v.id,'a hawse record whose joint rule and table disagree, unstated',`the joints leave ${clear.toFixed(3)} m between the holes, the table ${H.hawse.clearM} m, and the record has no contested field`);
}
if(H.hawse.sourceYear>0&&H.year>0&&Math.abs(H.hawse.sourceYear-H.year)>50&&!H.hawse.era)
say(v.id,'a hawse record carried across an era, unstated',`source of ${H.hawse.sourceYear} on a hull of ${H.year}, and the record has no era field`);
if(!(H.hawse.sourceYear>0))say(v.id,'a hawse record with no source year','sourceYear is not recorded');
const want=2*cents.length;
if(holes.length!==want)say(v.id,'hawse-holes off their recorded number',`${holes.length} drawn, ${want} recorded (two a side)`);
let uniform=null;
g.traverse(o=>{if(o.isMesh&&o.material&&o.material.uniforms&&o.material.uniforms.uGunDecks&&uniform===null)uniform=o.material.uniforms.uHawseU?o.material.uniforms.uHawseU.value:0;});
const gd=H.gunDecks||0,recT0=Array.isArray(H.tierPorts)&&H.tierPorts[0]&&H.tierPorts[0].hM>0;
for(const h of holes){
if(Math.abs(h.r-H.hawse.diaM/2)>.01)say(v.id,'a hawse-hole off its recorded diameter',`${(2 * h.r).toFixed(3)} m across, recorded ${H.hawse.diaM}`);
const z=Math.abs(h.c.z);
if(!cents.some(cm=>Math.abs(cm-z)<.02))say(v.id,'a hawse-hole off its recorded half-breadth',`centre ${z.toFixed(3)} m off the middle line, derived from the record ${cents.map(c => c.toFixed(3)).join(' and ')}`);
let a=.0005,b=.4;
for(let i=0;i<40;i++){const m=(a+b)/2;if(Math.abs(SHIPS_HULL.surfacePoint(H,HSh,m,vAtYh(m,h.c.y))[2])<z)a=m;else b=m;}
const uS=(a+b)/2,sp=SHIPS_HULL.surfacePoint(H,HSh,uS,vAtYh(uS,h.c.y));
const off=Math.hypot(sp[0]-h.c.x,sp[1]-h.c.y,Math.abs(sp[2])-z);
if(off>.06)say(v.id,'a hawse-hole off the bow',`its face stands ${off.toFixed(3)} m from the skin at its own height and half-breadth`);
h.u=uS;h.dxdu=Math.abs(SHIPS_HULL.surfacePoint(H,HSh,uS+.002,vAtYh(uS+.002,h.c.y))[0]-sp[0])/.002;
}
if(gd>=1&&!recT0&&holes.length){
const uH=uniform||0;
let k=0;while((k+.2)/26<uH)k++;
const fore=(k+.2)/26;
for(const h of holes){
const aft=h.u+(h.r+(H.hawse.pipeThickM||.03)+.10)/ h.dxdu;
if(fore<aft)say(v.id,'a lower-tier port across a hawse-hole',`the first class port's fore edge is at u ${fore.toFixed(4)}, the hole's after edge plus 0.10 m at u ${aft.toFixed(4)} (uHawseU ${uH.toFixed(4)})`);
}
}
}
{g.traverse(o=>{
if(!(o.isMesh&&o.userData.solid))return;
const P=o.geometry.attributes.position,I=o.geometry.index;if(!I)return;
let vol=0;
for(let t=0;t+2<I.count;t+=3){
const a=I.getX(t),b=I.getX(t+1),c=I.getX(t+2);
const ax=P.getX(a),ay=P.getY(a),az=P.getZ(a),bx=P.getX(b),by=P.getY(b),bz=P.getZ(b),cx=P.getX(c),cy=P.getY(c),cz=P.getZ(c);
vol+=(ax*(by*cz-bz*cy)-ay*(bx*cz-bz*cx)+az*(bx*cy-by*cx))/6;
}
if(!(vol>0))say(v.id,'a closed timber wound inward',`${(o.userData.part && o.userData.part.key) || o.name}: signed volume ${vol.toFixed(4)} m³`);
});}
if(H.cheeks){
const CK=H.cheeks,HSc=SHIPS_HULL.hullSurface(H);
const vAtYc=(u,y)=>{let a=0,b=1;for(let i=0;i<30;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSc,u,m)[1]<y)a=m;else b=m;}return(a+b)/2;};
const ck={};let nCk=0;
g.traverse(o=>{
if(!(o.isMesh&&o.userData.part&&o.userData.part.key==='headCheek'))return;
nCk++;
const d=o.userData.headCheek||{};
if(d.sgn!==1)return;
const P=o.geometry.attributes.position,rows=[];
for(let i=0;i+3<P.count;i+=4){
const q=k=>[P.getX(i+k),P.getY(i+k),P.getZ(i+k)];
const inLo=q(0),outLo=q(1),outHi=q(2),inHi=q(3);
rows.push({x:inLo[0],yLo:inLo[1],yHi:inHi[1],zIn:(inLo[2]+inHi[2])/2,zLo:inLo[2],
dep:inHi[1]-inLo[1],mo:Math.hypot(outLo[0]-inLo[0],outLo[2]-inLo[2])});
}
ck[d.which]=rows;
});
if(nCk!==4||!ck.lower||!ck.upper)say(v.id,'cheeks off their recorded number',`${nCk} drawn, 4 recorded (two a side)`);
else{
for(const w of['lower','upper']){
const R=CK[w],rows=ck[w],a=rows[0],f=rows[rows.length-1];
const kneeArm=Math.abs(rows.find(r=>r.zIn<=rows[rows.length-1].zIn+.02).x-f.x);
const fullTot=CK.armSideM+CK.armKneeM,tot=CK.armSideM+kneeArm;
if(Math.abs(a.dep-R.sidedM[0])>.01||(Math.abs(tot-fullTot)<.05&&Math.abs(f.dep-R.sidedM[1])>.01))
say(v.id,'a cheek off its recorded siding',`${w}: ${a.dep.toFixed(3)} m deep aft and ${f.dep.toFixed(3)} m forward, recorded ${R.sidedM.join(' and ')}`);
if(Math.abs(a.mo-R.mouldedM[0])>.01||(Math.abs(tot-fullTot)<.05&&Math.abs(f.mo-R.mouldedM[1])>.01))
say(v.id,'a cheek off its recorded moulding',`${w}: stands ${a.mo.toFixed(3)} m off the side aft and ${f.mo.toFixed(3)} m forward, recorded ${R.mouldedM.join(' and ')}`);
if(kneeArm<CK.armKneeM-.05&&!CK.contested)
say(v.id,'a cheek\'s knee arm short of its record, unstated',`${w}: ${kneeArm.toFixed(2)} m on the knee, recorded at least ${CK.armKneeM} m, and the record has no contested field`);
for(const r of rows){
if(r.zIn<rows[rows.length-1].zIn+.05)continue;
const y=r.yLo;
let lo=.0005,hi=.4;
for(let i=0;i<40;i++){const m=(lo+hi)/2;if(SHIPS_HULL.surfacePoint(H,HSc,m,vAtYc(m,y))[0]<r.x)lo=m;else hi=m;}
const sp=SHIPS_HULL.surfacePoint(H,HSc,(lo+hi)/2,vAtYc((lo+hi)/2,y));
let off=Math.abs(Math.abs(sp[2])-r.zLo);
for(let k=0;k<=400;k++){const uk=.12*Math.pow((k+1)/401,3),q=SHIPS_HULL.surfacePoint(H,HSc,uk,vAtYc(uk,y));off=Math.min(off,Math.hypot(q[0]-r.x,Math.abs(q[2])-r.zLo));}
if(off>.06){say(v.id,'a cheek off the bow',`${w}: its inner face at x ${r.x.toFixed(2)}, y ${y.toFixed(2)} stands ${off.toFixed(3)} m off the skin's half-breadth there`);break;}
}
}
const at=(rows,x)=>{for(let i=0;i+1<rows.length;i++){const a=rows[i],b=rows[i+1];
if((a.x-x)*(b.x-x)<=0&&a.x!==b.x){const t=(x-a.x)/(b.x-a.x);return{yLo:a.yLo+(b.yLo-a.yLo)*t,yHi:a.yHi+(b.yHi-a.yHi)*t};}}
return null;};
const kneeZ=ck.lower[ck.lower.length-1].zIn;
const stemOf=rows=>{let r=null;for(const q of rows)if(q.zIn>kneeZ+.05)r=q;return r;};
const L0=stemOf(ck.lower),U0=stemOf(ck.upper);
if(!L0||!U0)say(v.id,'cheeks with no section on the side','a cheek has no arm on the ship\'s side');
else if(Math.abs((U0.yLo-L0.yHi)-CK.stemGapM)>.01)
say(v.id,'cheeks off their recorded distance at the stem',`${(U0.yLo - L0.yHi).toFixed(3)} m clear at the stem, recorded ${CK.stemGapM} m`);
if(H.hawse){
const rr=H.hawse.diaM/2+(H.hawse.pipeThickM||.03);
g.traverse(o=>{
if(!(o.isGroup&&o.userData.part&&o.userData.part.key==='hawse'&&o.position.z>0))return;
const x=o.position.x,y=o.position.y,Lh=at(ck.lower,x),Uh=at(ck.upper,x);
if(!Lh||!Uh){say(v.id,'a hawse-hole outside the cheeks\' length',`the hole at x ${x.toFixed(2)} has no cheek at its station`);return;}
const below=(y-rr)-Lh.yHi,above=Uh.yLo-(y+rr);
if(below<.05||above<.05)
say(v.id,'a hawse-hole not between the cheeks',`the hole at x ${x.toFixed(2)}: ${below.toFixed(3)} m of bolster over the lower cheek and ${above.toFixed(3)} m under the upper, each must be 0.05 m or more`);
});
}
const HR=H.__headRead;
if(HR&&HR.steelLowerSideToMainRailM&&Math.abs(HR.lowerSideToMainRailM-HR.steelLowerSideToMainRailM)>.15&&!CK.contested)
say(v.id,'a main rail off Steel\'s height over the lower cheek, unstated',`${HR.lowerSideToMainRailM} m, Steel ${HR.steelLowerSideToMainRailM} m, and the record has no contested field`);
}
}
if(H.bodies&&(H.head||0)>=2){
const sw=H.stem&&H.stem.form==='swept',fc=((H.islands&&H.islands.list)||[]).find(i=>i.beakhead);
if(!sw)say(v.id,'a hull from a table of bodies on a class stem','hull.bodies recorded, hull.stem not swept');
if(!H.headTable)say(v.id,'a hull from a table of bodies with a class head','hull.bodies recorded, hull.headTable absent');
if(!fc)say(v.id,'a hull from a table of bodies with no beakhead','hull.bodies recorded, no island has a beakhead');
if(sw&&H.headTable){
const FT=.3048,Y=h=>(h-(18+4/12))*FT,X0=H.stem.fpX-14*.0254,X=d=>X0-d*FT;
g.updateMatrixWorld(true);
const iv=new THREE.Matrix4().copy(g.matrixWorld).invert(),ptsOf=o=>{const a=o.geometry.attributes.position,out=[];for(let i=0;i<a.count;i++)out.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).applyMatrix4(iv));return out;};
const part={},skin=[];let stemO=null,sprits=[],cutters=[];
g.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position)return;
const d=o.userData.headPart||o.userData.beak;if(d)(part[(o.userData.beak?'beak:':'')+d.kind]=part[(o.userData.beak?'beak:':'')+d.kind]||[]).push({d,V:ptsOf(o)});
let p=o,K=null;while(p&&!K){K=p.userData&&p.userData.part;p=p.parent;}if(!K)return;
if(K.key==='stempost'&&K.name==='Stem')stemO=ptsOf(o);
if(K.key==='bowsprit')sprits.push(o);
if(K.key==='planking')for(const q of ptsOf(o))skin.push(q);
if(['planking','rail','wale','forecast'].includes(K.key))cutters.push([K.key,ptsOf(o)]);});
const mm=(A,k)=>{let a=Infinity,b=-Infinity;for(const q of A){if(q[k]<a)a=q[k];if(q[k]>b)b=q[k];}return[a,b];},bad=(n,w)=>say(v.id,n,w),far=(a,b,t)=>!(Math.abs(a-b)<=t);
if(!stemO)bad('a swept stem not built','no Stem mesh');
else{
let w=0,at=0;for(let i=0;i+3<stemO.length;i+=4){const y=stemO[i].y,e=Math.abs(stemO[i].x-sweptForeX(H,y));if(e>w){w=e;at=y;}}
if(w>.05)bad('a stem off its sweep',`the foreside at y ${at.toFixed(2)} stands ${w.toFixed(3)} m off Steel's arc`);
const hd=mm(stemO,'y')[1];if(far(hd,Y(35.75),.05))bad("a stem's head off its height",`${hd.toFixed(3)} m over the water, Steel's 35 ft 9 in is ${Y(35.75).toFixed(3)}`);
let sg=0;for(let i=0;i<skin.length;i++){const q=skin[i];if(q.y<-2||q.y>5||Math.abs(q.z)>.165||q.x>-20)continue;sg=Math.max(sg,Math.abs(q.x-(sweptForeX(H,q.y)+17*.0254)));}
if(sg>.12)bad("planking off the stem's after side",`a hood-end ${sg.toFixed(3)} m off it`);
const P=SHIPS_HULL.steelPerpendiculars(H);if(far(P.fp,H.stem.fpX,.05))bad('a swept stem off the foremost perpendicular',`the masts register it at x ${P.fp.toFixed(3)}, the stem is swept from ${H.stem.fpX}`);
}
{const main=sprits.map(o=>({o,V:ptsOf(o)})).sort((a,b)=>mm(a.V,'x')[0]-mm(b.V,'x')[0])[0];
if(!main)bad('a head with no bowsprit','');else{
const lo=main.V.filter(q=>q.x<mm(main.V,'x')[0]+.5),hi=main.V.filter(q=>q.x>mm(main.V,'x')[1]-.6),c=A=>A.reduce((s,q)=>s.add(q),new THREE.Vector3()).multiplyScalar(1/ A.length),a=c(lo),b=c(hi),st=Math.atan2(a.y-b.y,b.x-a.x)*180/ Math.PI;
if(far(st,Math.asin(16/36)*180/ Math.PI,.4))bad('a bowsprit off its stive',`${st.toFixed(2)} degrees, Steel's 1 ft 4 in in a yard is 26.39`);
const yS=b.y+(b.x-X0)*Math.tan(st*Math.PI/180),r=Math.max(...hi.map(q=>Math.abs(q.z))),gap=yS-r/ Math.cos(st*Math.PI/180)-Y(35.75);
if(far(gap,0,.06))bad("a bowsprit off the stem's head",`its under side stands ${gap.toFixed(3)} m over it`);
if(sprits.length<2)bad('a bowsprit that ends at the stem','no heel inboard');}}
const need={knee:1,mainRail:2,middleRail:2,lowerRail:2,headTimber:6,hairBracket:2,boomkin:2,figure:1,figureHead:1,flat:1,gammoning:2,seat:4};
for(const k of Object.keys(need))if((part[k]||[]).length!==need[k])bad('a head part missing',`${k}: ${(part[k] || []).length} drawn, ${need[k]} wanted`);
if(Object.keys(need).every(k=>(part[k]||[]).length)){
const kn=part.knee[0].V,kx=mm(kn,'x')[0],tip=kn.filter(q=>q.x<kx+.15);
if(far(kx,X(15),.04))bad('a knee of the head off its reach',`${((X0 - kx) / FT).toFixed(2)} ft before the stem, Steel 15 ft 0 in`);
if(far(mm(tip,'y')[1],Y(35),.06))bad('a knee of the head off its height',`${mm(tip, 'y')[1].toFixed(3)} m at the fore part, Steel ${Y(35).toFixed(3)}`);
if(far(mm(tip,'z')[1]*2,5*.0254,.03)||far(mm(kn,'z')[1]*2,16.5*.0254,.03))bad('a knee of the head off its siding',`${(mm(tip, 'z')[1] * 2).toFixed(3)} m at the fore part and ${(mm(kn, 'z')[1] * 2).toFixed(3)} at the stem`);
const fg=[...part.figure, ...part.figureHead, ...(part.figureArm||[])].flatMap(q=>q.V);
if(far(mm(fg,'x')[0],X(15.75),.12))bad('a figure off its reach',`${((X0 - mm(fg, 'x')[0]) / FT).toFixed(2)} ft before the stem, Steel 15 ft 9 in`);
if(far(mm(fg,'y')[1],Y(42),.05))bad('a figure off its height',`${mm(fg, 'y')[1].toFixed(3)} m, Steel's 42 ft 0 in is ${Y(42).toFixed(3)}`);
for(const R of part.mainRail){
const ns=R.V.filter(q=>Math.abs(q.x-X0)<.12),ts=mm(ns,'y')[1],fe=R.V.filter(q=>q.x<mm(R.V,'x')[0]+.02),hq=mm(ns,'y'),wq=mm(ns.map(q=>({z:Math.abs(q.z)})),'z');
if(far(ts,Y(34),.04))bad('a main rail off its height at the stem',`${sideOf(R.d.sgn)}: ${ts.toFixed(3)} m, Steel's 34 ft 0 in is ${Y(34).toFixed(3)}`);
if(far(mm(R.V,'x')[0],X(12),.15)||far(mm(fe,'y')[1],Y(38.25),.12))bad("a main rail off the hair-bracket's scroll",`${sideOf(R.d.sgn)}: ends ${((X0 - mm(R.V, 'x')[0]) / FT).toFixed(2)} ft before the stem at y ${mm(fe, 'y')[1].toFixed(2)}`);
if(far(hq[1]-hq[0],.228,.05))bad('a main rail off its moulding',`${(hq[1] - hq[0]).toFixed(3)} m deep at the stem, Steel's taper there is 0.228`);
}
const ds=part.headTimber.filter(t=>t.d.sgn>0).map(t=>(X0-(mm(t.V,'x')[0]+mm(t.V,'x')[1])/2)/ FT).sort((a,b)=>a-b);
if(far(ds[2],8,.1)||far(ds[1],4,.3)||!(ds[0]>=0&&ds[0]<.8))bad('head timbers off their stations',`${ds.map(q => q.toFixed(2)).join(', ')} ft before the stem; Steel's foremost is 8 ft 0 in, the others at the stem and evenly between`);
for(const t of part.headTimber){const x=(mm(t.V,'x')[0]+mm(t.V,'x')[1])/2,rl=part.mainRail.find(R=>R.d.sgn===t.d.sgn).V.filter(q=>Math.abs(q.x-x)<.12),up=mm(t.V,'y')[1],lo=mm(rl,'y')[0];
if(far(up,lo,.14))bad('a head timber short of the main rail',`${sideOf(t.d.sgn)}, ${((X0 - x) / FT).toFixed(1)} ft before the stem: its head is ${(lo - up).toFixed(3)} m under the rail`);
if(Math.min(...t.V.map(q=>Math.abs(q.z)))>.22)bad("a head timber off the knee's side",`${sideOf(t.d.sgn)}, ${((X0 - x) / FT).toFixed(1)} ft before the stem`);}
for(const b of part.boomkin){const V=b.V,xa=mm(V,'x'),c=A=>A.reduce((s,q)=>s+Math.abs(q.z),0)/ A.length,zo=c(V.filter(q=>q.x<xa[0]+.01)),zi=c(V.filter(q=>q.x>xa[1]-.01)),an=Math.atan2(zo-zi,xa[1]-xa[0])*180/ Math.PI;
if(far(an,36,1))bad('a boomkin off its angle',`${sideOf(b.d.sgn)}: ${an.toFixed(1)} degrees to the middle line, Steel 36`);}
{const V=part.flat[0].V;let w=0,wx=0;const HSh=SHIPS_HULL.hullSurface(H);
for(const q of V){const rl=part.mainRail[0].V.filter(p=>Math.abs(p.x-q.x)<.1);if(!rl.length)continue;const zo=Math.max(...rl.map(p=>Math.abs(p.z)));if(Math.abs(q.z)-zo>w){w=Math.abs(q.z)-zo;wx=q.x;}}
if(w>.02)bad('a ledge through the main rail',`a ledge at x ${wx.toFixed(2)} stands ${w.toFixed(3)} m outside it`);}
}
if(fc){
const xB=X(-7.5),fl=part['beak:flat'],bk=part['beak:bulkhead'],st=part['beak:stanchions'];
if(!fl||!bk||!st)bad('a beakhead not built',`platform ${!!fl}, bulkhead ${!!bk}, stanchions ${!!st}`);
else{
const yF=mm(fl[0].V,'y')[1];
if(!(yF<Y(34)&&yF>Y(34)-.25))bad("a beakhead's platform off the main rail's level",`${yF.toFixed(3)} m, the rail's upper side at the stem is ${Y(34).toFixed(3)}`);
for(const[k,V]of cutters){const n=V.filter(q=>q.x<xB-.06&&q.x>X0-.3&&q.y>yF+.03);if(n.length)bad("the ship's side standing before the beakhead's bulkhead",`${k}: ${n.length} vertices over the platform, to x ${mm(n, 'x')[0].toFixed(2)}`);}
const bx=mm(bk[0].V,'x');if(far(bx[0],xB,.06))bad("a beakhead's bulkhead off its station",`x ${bx[0].toFixed(3)}, Steel's 7 ft 6 in abaft the stem is ${xB.toFixed(3)}`);
const by=mm(bk[0].V,'y');if(far(by[0],yF,.03))bad("a beakhead's bulkhead off the platform",`its foot is at ${by[0].toFixed(3)}, the platform at ${yF.toFixed(3)}`);
const HSb=SHIPS_HULL.hullSurface(H),ue=fc.u[0]+1e-6,dk=HSb.islandDeck(ue);if(far(by[1]-dk,33*.0254,.03))bad("a beakhead's planksheer off its height",`${(by[1] - dk).toFixed(3)} m over the forecastle's deck, Folio LV 2 ft 9 in`);
const near=skin.filter(q=>Math.abs(q.x-xB)<.25&&q.y>yF+.1&&q.y<yF+1.0).map(q=>Math.abs(q.z)),hb=Math.max(...bk[0].V.filter(q=>q.y<yF+1.0).map(q=>Math.abs(q.z)));
if(!near.length||far(hb,Math.max(...near),.15))bad("a beakhead's bulkhead off the side",`half-breadth ${hb.toFixed(3)}, the planking's ${near.length ? Math.max(...near).toFixed(3) : 'absent'}`);
const zs=[...new Set(st[0].V.filter(q=>q.z>0).map(q=>Math.round(q.z*1000)/1000))].sort((a,b)=>b-a),clear=[];for(let i=1;i+1<zs.length;i+=2)clear.push(zs[i]-zs[i+1]);
if(far(clear[0],.9144,.02)||far(clear[1],.762,.02)||clear.slice(2).some(c=>far(c,.762,.05)))bad("a beakhead's stanchions off their spacing",`${clear.map(c => c.toFixed(3)).join(', ')} m in the clear from the side; Steel 0.914, 0.762, then about 0.762`);
let w=0,wx=0;const vAt=(u,y)=>{let a=0,b=1;for(let i=0;i<26;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSb,u,m)[1]<y)a=m;else b=m;}return(a+b)/2;};
for(const q of fl[0].V.filter(p=>p.z>.2)){let e=9;for(let k=0;k<=300;k++){const u=.04*Math.pow(k/300,2),s=SHIPS_HULL.surfacePoint(H,HSb,u,vAt(u,yF));e=Math.min(e,Math.hypot(s[0]-q.x,Math.abs(s[2])-q.z));}if(e>w){w=e;wx=q.x;}}
if(w>.12)bad("a beakhead's platform off the side",`its edge at x ${wx.toFixed(2)} stands ${w.toFixed(3)} m off the planking`);
}
}
}
}
{
let untagged=0,first=null;
g.traverse(o=>{
if(!o.isMesh||tagOf(o))return;
untagged++;
if(!first){
const b2=new THREE.Box3().setFromObject(o);
first=`${o.geometry ? o.geometry.type : '?'} at x ${b2.min.x.toFixed(1)}..${b2.max.x.toFixed(1)}`;
}
});
if(untagged)
say(v.id,'mesh with no part tag',`${untagged} untagged mesh(es); first: ${first}`);
}
if(H.sternSteps){
const ss=H.sternSteps.steps||[];
const spanDev=ss.map(()=>-1e9);
g.traverse(o=>{
if(!o.isMesh||!o.geometry)return;
const p=tagOf(o);
if(!p||p.key!=='terrace')return;
const a=o.geometry.attributes.position.array;
for(let i=0;i<a.length;i+=3){
const uu=a[i]/ H.lwl+.5;
for(let s2=0;s2<ss.length;s2++)
if(uu>ss[s2].u[0]+.002&&uu<ss[s2].u[1]-.002){
const t=(uu-ss[s2].u[0])/(ss[s2].u[1]-ss[s2].u[0]);
const want=ss[s2].topM[0]+(ss[s2].topM[1]-ss[s2].topM[0])*t;
spanDev[s2]=Math.max(spanDev[s2],a[i+1]-want);
}
}
});
for(let s2=0;s2<ss.length;s2++){
if(spanDev[s2]<-1e8)continue;
if(spanDev[s2]<-.2||spanDev[s2]>.3)
say(v.id,'stern cap off its record',
`step ${s2} built cap sits ${spanDev[s2].toFixed(2)} m off the recorded line`);
}
const HSs=SHIPS_HULL.hullSurface(H);
const wv=new THREE.Vector3();
g.updateMatrixWorld(true);
g.traverse(o=>{
if(!o.userData.part||o.userData.part.key!=='stair'||!o.children.length)return;
let minY=1e9,maxY=-1e9,maxZ=0,mx=0,nch=0;
for(const c of o.children){
if(!c.isMesh||!c.geometry.parameters)continue;
const p=c.geometry.parameters;
c.getWorldPosition(wv);
minY=Math.min(minY,wv.y-p.height/2);
maxY=Math.max(maxY,wv.y+p.height/2);
maxZ=Math.max(maxZ,Math.abs(wv.z)+p.depth/2);
mx+=wv.x;nch++;
}
if(!nch)return;
const u=(mx/ nch)/ H.lwl+.5;
let bu=null;
for(const st of ss)if(st.u[0]>.5&&Math.abs(st.u[0]-u)<.05&&
(bu===null||Math.abs(st.u[0]-u)<Math.abs(bu-u)))
bu=st.u[0];
if(bu===null){say(v.id,'stair off its decks',`flight at u ${u.toFixed(3)} near no break`);return;}
const dUp=HSs.sheer(bu-1e-5),dLo=HSs.sheer(bu+1e-5);
const half=Math.abs(SHIPS_HULL.surfacePoint(H,HSs,bu+1e-5,1)[2]);
if(maxY<dUp-.05||maxY>dUp+.45)
say(v.id,'stair off its decks',
`top tread ${maxY.toFixed(2)} m vs upper deck ${dUp.toFixed(2)} at break ${bu}`);
if(minY<dLo-.05||minY>dLo+.45)
say(v.id,'stair off its decks',
`foot ${minY.toFixed(2)} m vs lower deck ${dLo.toFixed(2)} at break ${bu}`);
if(maxZ>half+.05)
say(v.id,'stair off its decks',
`tread reaches ${maxZ.toFixed(2)} m off centre on a ${half.toFixed(2)} m half-breadth`);
});
}
const carriesSail=!!H.wingSail||
(H.masts||[]).some(m=>m.rig&&m.rig!=='none'&&m.rig!=='pole');
const airLimit=carriesSail?H.loa*1.15:H.loa*.35;
if(airM>airLimit)
say(v.id,'air draught',`${airM.toFixed(0)} m above deck on a ${H.loa} m hull`+
(carriesSail?' (square rig)':' (no sail)'));
for(const[flag,key,label]of[['funnels','funnel','funnels'],
['turrets','turret','turrets'],
['boats','boat','boats'],
['containers','container','containers'],
['flightDeck','flightdeck','a flight deck'],
['aaLight','aaLight','the light AA battery'],
['searchlights','searchlight','searchlights'],
['floatplanes','floatplane','floatplanes'],
['deckHatches','hatch','stowage hatches'],
['sternSteps','terrace','the stern terraces']])
if(H[flag]&&(!Array.isArray(H[flag])||H[flag].length)&&!part[key]
&&!(flag==='boats'&&H.boatsInboard))
say(v.id,'declared but not drawn',label);
if(H.gunDeck){
const gd=part.gundeck;
const planeY=H.freeboard+H.gunDeck.height;
if(!gd)say(v.id,'gun deck declared but not drawn','gunDeck record with no geometry');
else{
if(gd.y[0]<0)
say(v.id,'gun deck under water',
`lowest gun-deck vertex ${gd.y[0].toFixed(1)} m over water`);
if(planeY<gd.y[0]-.3||planeY>gd.y[1]+.3)
say(v.id,'gun deck off its declared height',
`deck plane derives to ${planeY.toFixed(1)} m over water, drawn band `+
`${gd.y[0].toFixed(1)}–${gd.y[1].toFixed(1)}`);
}
if(H.gunDeck.loops){
const sm=part.sama;
if(!sm)say(v.id,'loopholes declared but not drawn','GD.loops with no sama geometry');
else{
const bandTop=planeY+(H.gunDeck.screenH||0)+.3;
if(sm.y[0]<planeY-.1||sm.y[1]>bandTop)
say(v.id,'loopholes out of the bulwark band',
`sama band ${sm.y[0].toFixed(1)}–${sm.y[1].toFixed(1)} m, bulwark `+
`${planeY.toFixed(1)}–${bandTop.toFixed(1)}`);
const wallSet=[];
g.updateMatrixWorld(true);
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&(p.key==='sama'||p.name==='Tate-ita'))wallSet.push(o);});
const HSs=SHIPS_HULL.hullSurface(H);
const GDs=H.gunDeck;
const overS=GDs.over!==undefined?GDs.over:H.beam*.045;
const shHs=GDs.screenH!==undefined?GDs.screenH:H.beam*.042;
const nL=GDs.loops;
const rc=new THREE.Raycaster();rc.far=60;
let bad=0,shot=0,first='';
const yRay=planeY+H.beam*.007+shHs*.60;
for(const sgn of[-1,1])for(let j=0;j<2*nL-1;j++){
const u=GDs.from+(GDs.to-GDs.from)*(j/2+.5)/ nL;
const pd=SHIPS_HULL.surfacePoint(H,HSs,u,1.0);
const faceZ=Math.abs(pd[2])+overS;
rc.set(new THREE.Vector3(pd[0],yRay,sgn*(faceZ+4)),
new THREE.Vector3(0,0,-sgn));
shot++;
const hit=rc.intersectObjects(wallSet,true)[0];
const depth=hit?faceZ-hit.point.z*sgn:99;
const isSlot=j%2===0;
if(isSlot?depth<.02:(depth<-.1||depth>.15)){
bad++;
if(!first)first=`${isSlot ? 'slot' : 'wall'} at u ${u.toFixed(2)} `
+`${sideOf(sgn)}: first strike ${hit ? depth.toFixed(2) + ' m in'
: 'nothing'}`;
}
}
if(bad)say(v.id,'sama are not openings through the wall',
`${bad} of ${shot} passage rays wrong — ${first}`);
}
}
if(!H.apostis&&H.gunDeck.gunsPerSide){
const wallSet=[];
g.updateMatrixWorld(true);
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&(p.name==='Bulwark'||p.name==='Gun port'))
wallSet.push(o);});
if(!wallSet.length)
say(v.id,'a battery with no wall to fire through',
'gunsPerSide on a frameless hull with no Bulwark or Gun port mesh');
else{
const HSp=SHIPS_HULL.hullSurface(H);
const GDp=H.gunDeck;
const overP=GDp.over!==undefined?GDp.over:H.beam*.045;
const nP2=GDp.gunsPerSide;
const rc=new THREE.Raycaster();rc.far=60;
let bad=0,shot=0,first='';
const yRay=planeY+H.beam*.007+H.beam*.042;
for(const sgn of[-1,1])for(let j=0;j<2*nP2-1;j++){
const u=GDp.from+(GDp.to-GDp.from)*(j/2+.5)/ nP2;
const pd=SHIPS_HULL.surfacePoint(H,HSp,u,1.0);
const faceZ=Math.abs(pd[2])+overP;
rc.set(new THREE.Vector3(pd[0],yRay,sgn*(faceZ+4)),
new THREE.Vector3(0,0,-sgn));
shot++;
const hit=rc.intersectObjects(wallSet,true)[0];
const depth=hit?faceZ-hit.point.z*sgn:99;
const isPort=j%2===0;
if(isPort?depth<.02:(depth<-.1||depth>.15)){
bad++;
if(!first)first=`${isPort ? 'port' : 'wall'} at u ${u.toFixed(2)} `
+`${sideOf(sgn)} side: first strike `
+`${hit ? depth.toFixed(2) + ' m in' : 'nothing'}`;
}
}
if(bad)say(v.id,'gun ports are not openings through the wall',
`${bad} of ${shot} passage rays wrong — ${first}`);
}
}
if(H.gunDeck.walls&&H.gunDeck.wallPorts){
const beltSet=[];
g.updateMatrixWorld(true);
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='sangjang')beltSet.push(o);});
if(!beltSet.length)
say(v.id,'a port row with no belt to pierce',
'GD.wallPorts declared with no sangjang geometry');
else{
const HSw=SHIPS_HULL.hullSurface(H);
const GDw=H.gunDeck,B2=H.beam;
const overW=GDw.over!==undefined?GDw.over:B2*.045;
const nW=GDw.wallPorts;
const headYw=planeY-B2*.016;
const yRow=headYw-.42;
const pdM=SHIPS_HULL.surfacePoint(H,HSw,.5,1.0);
const yOff=H.freeboard-pdM[1];
const rc=new THREE.Raycaster();rc.far=60;
let bad=0,shot=0,first='';
for(const sgn of[-1,1])for(let j=0;j<2*nW-1;j++){
const u=GDw.from+(GDw.to-GDw.from)*(j/2+.5)/ nW;
const pd=SHIPS_HULL.surfacePoint(H,HSw,u,1.0);
const footY=pd[1]+yOff-B2*.010;
const footZ=Math.abs(pd[2])-B2*.006;
const headZ=Math.abs(pd[2])+overW-B2*.020-B2*.006;
const faceZ=footZ+(headZ-footZ)*(yRow-footY)/(headYw-footY);
rc.set(new THREE.Vector3(pd[0],yRow,sgn*(faceZ+4)),
new THREE.Vector3(0,0,-sgn));
shot++;
const hit=rc.intersectObjects(beltSet,true)[0];
const depth=hit?faceZ-hit.point.z*sgn:99;
const isPort=j%2===0;
if(isPort?depth<.02:(depth<-.1||depth>.15)){
bad++;
if(!first)first=`${isPort ? 'port' : 'belt'} at u ${u.toFixed(2)} `
+`${sideOf(sgn)} side: first strike `
+`${hit ? depth.toFixed(2) + ' m in' : 'nothing'}`;
}
}
if(bad)say(v.id,'oar-deck ports are not openings through the belt',
`${bad} of ${shot} passage rays wrong — ${first}`);
}
}
if(!H.apostis){
const clamps=[];
g.updateMatrixWorld(true);
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.name==='Deck clamp')clamps.push(o);});
if(!clamps.length)
say(v.id,'a fighting deck with no clamp under its edge',
'gunDeck on a frameless hull with no Deck clamp mesh');
else{
const HSc=SHIPS_HULL.hullSurface(H);
const GDc=H.gunDeck;
const xFc=SHIPS_HULL.surfacePoint(H,HSc,GDc.from,1.0)[0];
const xTc=SHIPS_HULL.surfacePoint(H,HSc,GDc.to,1.0)[0];
const run=Math.abs(xTc-xFc),stW=run/22;
let badC=0,firstC='';
for(const m of clamps){
const bb=new THREE.Box3().setFromObject(m);
const span=bb.max.x-bb.min.x;
if(span<run-stW){
badC++;
if(!firstC)firstC=`a clamp mesh spans ${span.toFixed(2)} m of a `
+`${run.toFixed(2)} m run`;
}
}
if(clamps.length!==2&&!firstC)
firstC=`${clamps.length} clamp meshes for two sides`;
if(badC||clamps.length!==2)
say(v.id,'the deck clamp is a chain, not a bent timber',
`${badC} of ${clamps.length} clamp meshes short of the run — ${firstC}`);
}
}
{
const WALL=['Bulwark','End bulwark','Screen','Tate-ita'];
const wallB=new THREE.Box3();wallB.makeEmpty();let nWall=0;
g.updateMatrixWorld(true);
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&WALL.includes(p.name)){wallB.expandByObject(o);nWall++;}});
if(!nWall)say(v.id,'gun deck without a wall',
'a gunDeck hull with no bulwark or screen mesh at all');
else{
const cx=(wallB.min.x+wallB.max.x)/2,cz=(wallB.min.z+wallB.max.z)/2;
const bandH=wallB.max.y-wallB.min.y;
const rc=new THREE.Raycaster();let through=0,shot=0,first='';
for(const f of[.25,.5,.8]){
const y=wallB.min.y+bandH*f;
for(let b=0;b<72;b++){
const th=b*Math.PI/36;
rc.set(new THREE.Vector3(cx+Math.cos(th)*400,y,cz+Math.sin(th)*400),
new THREE.Vector3(-Math.cos(th),0,-Math.sin(th)).normalize());
rc.far=900;shot++;
if(!rc.intersectObject(g,true).length){
through++;
if(!first)first=`first at bearing ${Math.round(th * 180 / Math.PI)}°, `+
`y ${y.toFixed(1)} m`;
}
}
}
if(through)say(v.id,'you can see through the gun-deck wall',
`${through} of ${shot} bearings at the wall band strike nothing — ${first}`);
}
}
if(H.gunDeck.walls){
const sj=[];
g.updateMatrixWorld(true);
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='sangjang')sj.push(o);});
if(!sj.length)
say(v.id,'sangjang walls declared but not drawn',
'gunDeck.walls with no sangjang geometry');
else{
const HSw=SHIPS_HULL.hullSurface(H);
const GDw=H.gunDeck;
const overW=GDw.over!==undefined?GDw.over:H.beam*.045;
const rc=new THREE.Raycaster();rc.far=60;
let open=0,shot=0,first='';
const miss=(where,y)=>{
open++;
if(!first)first=`first ${where}, y ${y.toFixed(1)} m`;
};
for(const sgn of[-1,1])for(let i=0;i<24;i++){
const u=GDw.from+(GDw.to-GDw.from)*((i+.5)/24);
const pd=SHIPS_HULL.surfacePoint(H,HSw,u,1.0);
const railZ=Math.abs(pd[2]);
for(const f of[.30,.55,.85]){
const y=pd[1]+(planeY-.15-pd[1])*f;
rc.set(new THREE.Vector3(pd[0],y,sgn*(railZ+overW+4)),
new THREE.Vector3(0,0,-sgn));
shot++;
const hit=rc.intersectObjects(sj,true)[0];
if(!hit||hit.point.z*sgn<railZ-.35
||hit.point.z*sgn>railZ+overW+.6)
miss(`at u ${u.toFixed(2)} ${sideOf(sgn)}`,y);
}
}
for(const uE of[GDw.from,GDw.to]){
const pd=SHIPS_HULL.surfacePoint(H,HSw,uE,1.0);
const railZ=Math.abs(pd[2]);
const dir=uE===GDw.from?1:-1;
const uO=uE-dir*(1.2/ H.loa);
const pO=SHIPS_HULL.surfacePoint(H,HSw,Math.max(.01,Math.min(.99,uO)),1.0);
const yLo=Math.max(pd[1],pO[1])+.2;
for(const zf of[-.5,0,.5])for(const f of[.30,.55,.85]){
const y=yLo+(planeY-.15-yLo)*f;
rc.set(new THREE.Vector3(pd[0]-dir*1.2,y,zf*railZ),
new THREE.Vector3(dir,0,0));
shot++;
const hit=rc.intersectObjects(sj,true)[0];
if(!hit||Math.abs(hit.point.x-pd[0])>.5)
miss(`at the ${uE === GDw.from ? 'forward' : 'aft'} end`,y);
}
}
if(open)say(v.id,'oar deck open where its wall should stand',
`${open} of ${shot} rays at the sangjang band miss it — ${first}`);
if(H.gunDeck.wallPorts){
const np=sj.filter(m=>tagOf(m).name==='Oar-deck port').length;
if(!np)
say(v.id,'oar-deck ports declared but not drawn',
`record declares ${H.gunDeck.wallPorts} a side, no Oar-deck port mesh`);
}
}
}
if(H.gunDeck.maku){
const mk=[];
g.updateMatrixWorld(true);
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='maku')mk.push(o);});
if(!mk.length)
say(v.id,'maku declared but not drawn','gunDeck.maku with no cloth geometry');
else{
const HSm=SHIPS_HULL.hullSurface(H);
const GDm=H.gunDeck;
const overM=GDm.over!==undefined?GDm.over:H.beam*.045;
const headYm=H.freeboard+GDm.height-H.beam*.016;
const rc=new THREE.Raycaster();rc.far=60;
let open=0,shot=0,first='';
for(const sgn of[-1,1])for(let i=0;i<24;i++){
const u=GDm.from+(GDm.to-GDm.from)*((i+.5)/24);
const pd=SHIPS_HULL.surfacePoint(H,HSm,u,1.0);
const railZ=Math.abs(pd[2]);
const hemY=pd[1]+.15;
if(headYm-hemY<.25)continue;
for(const f of[.35,.75]){
const y=hemY+(headYm-hemY)*f;
rc.set(new THREE.Vector3(pd[0],y,sgn*(railZ+overM+4)),
new THREE.Vector3(0,0,-sgn));
shot++;
const hit=rc.intersectObjects(mk,true)[0];
if(!hit||hit.point.z*sgn<railZ-.05
||hit.point.z*sgn>railZ+overM+.3){
open++;
if(!first)first=`first at u ${u.toFixed(2)} `+
`${sideOf(sgn)}, y ${y.toFixed(1)} m`;
}
}
}
if(open)say(v.id,'yagura band bare where its cloth should hang',
`${open} of ${shot} rays at the maku band miss the cloth — ${first}`);
}
}
if(H.gunDeck.maku){
const GDv=H.gunDeck;
const HSv=SHIPS_HULL.hullSurface(H);
const overV=GDv.over!==undefined?GDv.over:H.beam*.045;
const headYv=H.freeboard+GDv.height-H.beam*.016;
const lipV=H.beam*.010,tuckV=.10,clearV=.15;
const NV=22,sxV=[],ryV=[],hwV=[];
for(let i=0;i<=NV;i++){
const u=GDv.from+(GDv.to-GDv.from)*i/ NV;
const pd=SHIPS_HULL.surfacePoint(H,HSv,u,1.0);
sxV.push(pd[0]);ryV.push(pd[1]);hwV.push(Math.abs(pd[2])+overV);
}
const dirV=Math.sign(sxV[NV]-sxV[0])||1;
const fInv=x=>{
if((x-sxV[0])*dirV<=0)return 0;
for(let i=0;i<NV;i++)
if((x-sxV[i+1])*dirV<=0)
return(i+(x-sxV[i])/(sxV[i+1]-sxV[i]))/ NV;
return 1;
};
const lerpV=(arr,f)=>{const t=Math.min(1,Math.max(0,f))*NV;
const i=Math.min(NV-1,Math.floor(t)),w=t-i;
return arr[i]+(arr[i+1]-arr[i])*w;};
g.updateMatrixWorld(true);
const VW=new THREE.Vector3();
for(const sgn of[-1,1]){
const vtx=[];
g.traverse(o=>{const p=tagOf(o);
if(!(o.isMesh&&p&&p.key==='maku'&&p.name!=='Maku'))return;
const pa=o.geometry.getAttribute('position');
for(let k=0;k<pa.count;k++){
VW.fromBufferAttribute(pa,k).applyMatrix4(o.matrixWorld);
if(VW.z*sgn>0)vtx.push([VW.x,VW.y,VW.z]);
}});
if(!vtx.length){
say(v.id,'maku band drawn without its valance',
`no border geometry on the ${sideOf(sgn)} side`);
continue;
}
const xMidLo=lerpV(sxV,1/3),xMidHi=lerpV(sxV,2/3);
const mid=vtx.filter(p=>(p[0]-xMidLo)*dirV>=0
&&(p[0]-xMidHi)*dirV<=0);
const topMid=mid.length?Math.max(...mid.map(p=>p[1])):-1e9;
if(Math.abs(topMid-headYv)>.06)
say(v.id,'maku valance hung off the head',
`border top edge ${topMid.toFixed(2)} m amidships, `
+`the hanging line at ${headYv.toFixed(2)}`);
const x0c=lerpV(sxV,0)+dirV*.7,x1c=lerpV(sxV,1)-dirV*.7;
let cov=0;const MC=60;
for(let m=0;m<MC;m++){
const xs=x0c+(x1c-x0c)*(m+.5)/ MC;
if(vtx.some(p=>Math.abs(p[0]-xs)<=.075))cov++;
}
if(cov/ MC<.97)
say(v.id,'maku border is medallions, not a strip',
`${cov} of ${MC} head-line stations have border cloth within 0.075 m `
+'— the scallops are cut from one strip and touch');
let offC=0,firstC='';
for(const p of vtx){
const f=fInv(p[0]);
const depF=Math.max(.05,headYv-(lerpV(ryV,f)+clearV));
const s=Math.min(1,Math.max(0,(headYv-p[1])/ depF));
const dev=Math.abs(p[2])-(lerpV(hwV,f)-lipV-tuckV*s);
if(dev<-.02||dev>.06){
offC++;
if(!firstC)firstC=`first at x ${p[0].toFixed(1)}, y ${p[1].toFixed(2)}, `
+`${dev.toFixed(3)} m off the cloth`;
}
}
if(offC)say(v.id,'maku border off its own cloth',
`${offC} of ${vtx.length} border vertices off the surface — ${firstC}`);
const botV=Math.min(...vtx.map(p=>p[1]));
const hemMidV=lerpV(ryV,.5)+clearV;
if(headYv-botV>.75)
say(v.id,'a scallop nobody hung',
`border reaches ${(headYv - botV).toFixed(2)} m below the hanging line `
+'— no plate reads a valance past 0.75 m');
else if(botV<(headYv+hemMidV)/2)
say(v.id,'a scallop nobody hung',
`border bottom ${botV.toFixed(2)} m, below the band's own mid-height `
+`${((headYv + hemMidV) / 2).toFixed(2)}`);
}
}
if(H.tower){
const tw=part.tower;
if(!tw)say(v.id,'tower declared but not drawn','tower record with no geometry');
else{
if(Math.abs(tw.y[0]-planeY)>.6)
say(v.id,tw.y[0]<planeY?'tower buried in the deck':'tower floats above the deck',
`tower foot ${tw.y[0].toFixed(1)} m over water, fighting deck at ${planeY.toFixed(1)}`);
if(tw.y[1]<planeY+(H.tower.h||0))
say(v.id,'tower short of its record',
`tower top ${tw.y[1].toFixed(1)} m, record claims ${(planeY + H.tower.h).toFixed(1)}+`);
}
}
if(H.tower&&H.tower.walls){
const tm=[];g.updateMatrixWorld(true);
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='tower')tm.push(o);});
if(tm.length){
const tb=new THREE.Box3();
for(const m of tm)tb.expandByObject(m);
const wb=new THREE.Box3();let nw=0;
for(const m of tm){
const b=new THREE.Box3().setFromObject(m);
if(b.min.y<tb.min.y+.3){wb.union(b);nw++;}
}
const eb=nw?wb:tb;
const cx=(eb.min.x+eb.max.x)/2,cz=(eb.min.z+eb.max.z)/2;
const rc=new THREE.Raycaster();rc.far=900;
const entry=new THREE.Vector3();
let open=0,shot=0,first='';
for(const f of[.25,.5,.8]){
const y=tb.min.y+(H.tower.h||(tb.max.y-tb.min.y))*f;
for(let b=0;b<72;b++){
const th=b*Math.PI/36;
rc.set(new THREE.Vector3(cx+Math.cos(th)*400,y,cz+Math.sin(th)*400),
new THREE.Vector3(-Math.cos(th),0,-Math.sin(th)));
shot++;
const hit=rc.intersectObjects(tm,true)[0];
const ent=rc.ray.intersectBox(eb,entry);
if(!hit||!ent||hit.point.distanceTo(ent)>.6){
open++;
if(!first)first=`first at bearing ${Math.round(th * 180 / Math.PI)}°, `+
`y ${y.toFixed(1)} m`;
}
}
}
if(open)say(v.id,'walled cabin open to a bearing',
`${open} of ${shot} rays into the wall band miss plank — ${first}`);
}
}
}else if(H.tower)
say(v.id,'tower without a deck','tower record on a hull with no gunDeck to stand on');
if(H.oarStyle==='ro'){
let nRo=0,bad=0,first='',badF=0,firstF='';
const tip=new THREE.Vector3(),pin=new THREE.Vector3(),cnr=new THREE.Vector3();
g.updateMatrixWorld(true);
g.traverse(o=>{
const d=o.userData&&o.userData.oar;
if(!d)return;
nRo++;
if(d.style!=='ro'){bad++;if(!first)first='drawn as a sweep';return;}
tip.set(0,0,d.outb).applyMatrix4(o.matrixWorld);
o.getWorldPosition(pin);
if(tip.x<pin.x+.3){
bad++;if(!first)first=`tip not abaft its pin (dx ${(tip.x - pin.x).toFixed(1)} m)`;
}else if(tip.y>.15||tip.y<-(H.draught+.6)){
bad++;if(!first)first=`tip at ${tip.y.toFixed(2)} m over water (draught ${H.draught})`;
}
const kids=[];
o.traverse(m=>{if(m.isMesh)kids.push(m);});
const ext=kids.map(m=>{
m.updateMatrix();
const gm=m.geometry;if(!gm.boundingBox)gm.computeBoundingBox();
const bb=gm.boundingBox;let z0=Infinity,z1=-Infinity;
for(const cx of[bb.min.x,bb.max.x])
for(const cy of[bb.min.y,bb.max.y])
for(const cz of[bb.min.z,bb.max.z]){
cnr.set(cx,cy,cz).applyMatrix4(m.matrix);
z0=Math.min(z0,cnr.z);z1=Math.max(z1,cnr.z);
}
return[z0,z1];
});
let ovl=0;
for(let a2=0;a2<ext.length;a2++)
for(let b2=a2+1;b2<ext.length;b2++)
ovl=Math.max(ovl,
Math.min(ext[a2][1],ext[b2][1])-Math.max(ext[a2][0],ext[b2][0]));
const reach=Math.max(...ext.map(e=>e[1]));
if(ovl>.15*d.outb){
badF++;if(!firstF)firstF=`two timbers overlap ${ovl.toFixed(2)} m of a `
+`${d.outb.toFixed(2)} m blade run`;
}else if(kids.length!==2){
badF++;if(!firstF)firstF=`${kids.length} meshes on one pin for a blade and a loom`;
}else if(reach<.95*d.outb){
badF++;if(!firstF)firstF=`blade reaches ${reach.toFixed(2)} m of its `
+`${d.outb.toFixed(2)} m run`;
}
});
if(!nRo)say(v.id,'ro declared but no oars drawn','oarStyle ro with no oar groups');
else if(bad)say(v.id,'ro drawn as sweeps',`${bad} of ${nRo} oars fail the scull test — ${first}`);
if(nRo&&badF)
say(v.id,'the ro blade is a stepped overlay, not one scarfed timber',
`${badF} of ${nRo} — ${firstF}`);
}
if(H.oarBanks){
const isc=H.interscalmium||.98;
const banks=Array.isArray(H.oarsPerBank)?H.oarsPerBank
:[H.oarsPerBank||27];
for(let b=0;b<banks.length;b++){
const span=(banks[b]-1)*isc;
if(span>.9*H.lwl)
say(v.id,'more rowers than the hull has stations',
`bank ${b}: ${banks[b]} rowers at ${isc} m span ${span.toFixed(1)} m `
+`on a ${H.lwl} m waterline`);
}
}
if((H.year||0)>=1100&&(H.masts||[]).some(m=>m.rig==='square')){
let nTop=0,badF=0,firstF='',badW=0,firstW='';
const cnr=new THREE.Vector3();
const square=H.year>=1710;
g.updateMatrixWorld(true);
g.traverse(o=>{
const part=o.userData&&o.userData.part;
if(!part||part.key!=='top'||/^Crosstrees/.test(part.name))return;
const kids=[];
o.traverse(m=>{if(m.isMesh)kids.push(m);});
if(!kids.length)return;
nTop++;
const ext=kids.map(m=>{
m.updateMatrix();
const gm=m.geometry;if(!gm.boundingBox)gm.computeBoundingBox();
const bb=gm.boundingBox;
let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
for(const cx of[bb.min.x,bb.max.x])
for(const cy of[bb.min.y,bb.max.y])
for(const cz of[bb.min.z,bb.max.z]){
cnr.set(cx,cy,cz).applyMatrix4(m.matrix);
x0=Math.min(x0,cnr.x);x1=Math.max(x1,cnr.x);
y0=Math.min(y0,cnr.y);y1=Math.max(y1,cnr.y);
}
const idx=gm.index?gm.index.count:gm.attributes.position.count;
return{tris:idx/3,fwd:-x0,aft:x1,h:y1-y0};
});
const plat=ext.reduce((a,b)=>(b.tris>a.tris?b:a));
const r=plat.fwd,ratio=plat.aft/ plat.fwd;
const tallest=Math.max(...ext.map(e=>e.h));
if(square){
if(ratio<.55||ratio>.85){
badF++;if(!firstF)firstF=`aft ${plat.aft.toFixed(2)} m of forward ${r.toFixed(2)} m, `
+`${ratio.toFixed(2)} — a top depicted at ${H.year} is square-backed`;
}
if(tallest>.2*r){
badW++;if(!firstW)firstW=`a ${tallest.toFixed(2)} m wall on a ${r.toFixed(2)} m top `
+`depicted at ${H.year} — the bulwark is the fighting top's, before 1710`;
}
}else{
if(Math.abs(ratio-1)>.03){
badF++;if(!firstF)firstF=`aft ${plat.aft.toFixed(2)} m of forward ${r.toFixed(2)} m, `
+`${ratio.toFixed(2)} — a top depicted at ${H.year} is round`;
}
if(tallest<.3*r){
badW++;if(!firstW)firstW=`nothing over ${tallest.toFixed(2)} m on a ${r.toFixed(2)} m top `
+`depicted at ${H.year} — a fighting top without its bulwark is a bare disc`;
}
}
});
if(badF)say(v.id,"a top of the wrong century's form",`${badF} of ${nTop} — ${firstF}`);
if(badW)say(v.id,"a top walled for the wrong century",`${badW} of ${nTop} — ${firstW}`);
}
if(H.oarBanks&&H.oarStyle!=='ro'){
const outbR=.74*(H.oarLen||4.2);
let nSw=0,badR=0,firstR='',badF2=0,firstF2='',badC=0,firstC='';
const cnr=new THREE.Vector3();
g.updateMatrixWorld(true);
g.traverse(o=>{
const d=o.userData&&o.userData.oar;
if(!d||d.style==='ro')return;
nSw++;
const kids=[];
o.traverse(m=>{if(m.isMesh)kids.push(m);});
if(kids.length!==2){
badF2++;if(!firstF2)firstF2=`${kids.length} meshes on one thole for a loom and a blade`;
return;
}
const ext=kids.map(m=>{
m.updateMatrix();
const gm=m.geometry;if(!gm.boundingBox)gm.computeBoundingBox();
const bb=gm.boundingBox;let z0=Infinity,z1=-Infinity;
for(const cx of[bb.min.x,bb.max.x])
for(const cy of[bb.min.y,bb.max.y])
for(const cz of[bb.min.z,bb.max.z]){
cnr.set(cx,cy,cz).applyMatrix4(m.matrix);
z0=Math.min(z0,cnr.z);z1=Math.max(z1,cnr.z);
}
return[z0,z1];
});
const reach=Math.max(ext[0][1],ext[1][1]);
if(reach>1.01*outbR||reach<.97*outbR){
badR++;if(!firstR)firstR=`tip at ${reach.toFixed(2)} m of a recorded `
+`${outbR.toFixed(2)} m outboard run`;
}
const bi=ext[0][0]>ext[1][0]?0:1;
const bm=kids[bi],bz0=ext[bi][0],bz1=ext[bi][1],run=bz1-bz0;
const pa=bm.geometry.attributes.position.array;
const p3=new THREE.Vector3();
let neckLo=Infinity,neckHi=-Infinity,tipLo=Infinity,tipHi=-Infinity,
allLo=Infinity,allHi=-Infinity;
for(let i=0;i<pa.length;i+=3){
p3.set(pa[i],pa[i+1],pa[i+2]).applyMatrix4(bm.matrix);
allLo=Math.min(allLo,p3.y);allHi=Math.max(allHi,p3.y);
if(p3.z<bz0+.15*run){neckLo=Math.min(neckLo,p3.y);
neckHi=Math.max(neckHi,p3.y);}
if(p3.z>bz1-.02*run){tipLo=Math.min(tipLo,p3.y);
tipHi=Math.max(tipHi,p3.y);}
}
const neckD=(neckHi-neckLo)/2,tipD=(tipHi-tipLo)/2,
maxD=(allHi-allLo)/2;
if(!(maxD>1.15*neckD&&maxD>1.05*tipD)){
badF2++;if(!firstF2)firstF2=`neck ${neckD.toFixed(3)}, widest `
+`${maxD.toFixed(3)}, tip ${tipD.toFixed(3)} m half-depth — the same depth `
+'at the neck as at its widest is a crate, not a blade';
}
if(maxD>.045*H.beam){
badC++;if(!firstC)firstC=`blade ${(2 * maxD).toFixed(2)} m deep on a `
+`${H.beam} m beam — deeper than the class it replaced`;
}
});
if(H.oarBanks&&!nSw)say(v.id,'oar banks declared but no sweeps drawn',
'oarBanks with no oar groups');
if(badR)say(v.id,'an oar drawn past its own record',
`${badR} of ${nSw} sweeps — ${firstR}`);
if(badF2)say(v.id,'the sweep blade is a crate, not a loft',
`${badF2} of ${nSw} — ${firstF2}`);
if(badC)say(v.id,'a blade nobody attested',
`${badC} of ${nSw} — ${firstC}`);
}
if(H.paddleFloats){
const Rw=(H.paddleDia||0)/2;
const fD=H.paddleFloatDeepM||0,fL=H.paddleFloatLenM||0;
let wheels=0,badN=0,firstN='',badB=0,firstB='',
badC=0,firstC='';
g.traverse(o=>{
if(!(o.userData&&o.userData.wheel))return;
wheels++;
let nF=0;
o.children.forEach(m=>{
if(!m.isMesh||m.name!=='Float')return;
nF++;
const pp=m.geometry.parameters||{};
const deep=pp.height||0,len=pp.depth||0,thick=pp.width||0;
const reach=Math.hypot(m.position.x,m.position.y)+deep/2;
const dimBad=(fD&&Math.abs(deep-fD)>.15*fD)
||(fL&&Math.abs(len-fL)>.15*fL);
if(dimBad||reach>1.01*Rw||reach<.95*Rw){
badB++;if(!firstB)firstB=`a ${len.toFixed(2)} × ${deep.toFixed(2)} m float `
+`reaching ${reach.toFixed(2)} m against a recorded ${fL.toFixed(2)} × `
+`${fD.toFixed(2)} m board on a ${Rw.toFixed(2)} m wheel`;
}
if(deep>1.5||thick>.30){
badC++;if(!firstC)firstC=`a float ${deep.toFixed(2)} m deep and `
+`${thick.toFixed(2)} m thick`;
}
});
if(nF!==H.paddleFloats){
badN++;if(!firstN)firstN=
`${nF} floats drawn on a wheel recorded with ${H.paddleFloats}`;
}
});
if(!wheels)say(v.id,'paddle floats recorded but no wheel drawn',
'paddleFloats with no wheel group');
if(badN)say(v.id,'the wheel does not carry its recorded floats',firstN);
if(badB)say(v.id,'a float drawn past its own record',`${badB} — ${firstB}`);
if(badC)say(v.id,'a board nobody attested',`${badC} — ${firstC}`);
if(H.paddleOverBoxesM&&wheels){
const obHalf=H.paddleOverBoxesM/2;
let zMax=0;
const cnr=new THREE.Vector3();
g.updateMatrixWorld(true);
g.traverse(o=>{
if(!o.isMesh)return;
let part=null;
for(let e=o;e;e=e.parent)
if(e.userData&&e.userData.part){part=e.userData.part;break;}
if(!part||part.key!=='paddlebox')return;
const gm=o.geometry;if(!gm.boundingBox)gm.computeBoundingBox();
const bb=gm.boundingBox;
for(const cx of[bb.min.x,bb.max.x])
for(const cy of[bb.min.y,bb.max.y])
for(const cz of[bb.min.z,bb.max.z]){
cnr.set(cx,cy,cz).applyMatrix4(o.matrixWorld);
zMax=Math.max(zMax,Math.abs(cnr.z));
}
});
if(zMax>1.01*obHalf||zMax<.93*obHalf)
say(v.id,'the housing does not stop at its recorded breadth',
`widest box structure at ${(2 * zMax).toFixed(2)} m over a recorded `
+`${H.paddleOverBoxesM} m over the boxes`);
}
}
if(H.sternGuns){
let nCh=0,bad=0,first='';
const tip=new THREE.Vector3(),pin=new THREE.Vector3();
g.updateMatrixWorld(true);
g.traverse(o=>{
const d=o.userData&&o.userData.gun;
if(!d||d.style!=='chaser')return;
nCh++;
tip.set(d.tip[0],d.tip[1],d.tip[2]).applyMatrix4(o.matrixWorld);
o.getWorldPosition(pin);
if(pin.x<(.80-.5)*H.lwl){
bad++;if(!first)first=`chaser amidships (x ${pin.x.toFixed(1)} m)`;
}else if(tip.x<pin.x+.5){
bad++;if(!first)first=`chaser fires forward (dx ${(tip.x - pin.x).toFixed(1)} m)`;
}
});
if(nCh!==H.sternGuns)
say(v.id,'stern chasers off the record',`record says ${H.sternGuns}, drawn ${nCh}`);
else if(bad)say(v.id,'chasers mis-laid',`${bad} of ${nCh} — ${first}`);
}
if(H.bowFortress){
let fortDrawn=false,nBow=0,bad=0,first='';
const tip=new THREE.Vector3(),pin=new THREE.Vector3();
g.updateMatrixWorld(true);
g.traverse(o=>{
const p=tagOf(o);
if(o.isMesh&&p&&p.key==='fortress')fortDrawn=true;
const d=o.userData&&o.userData.gun;
if(!d||d.style!=='fortress')return;
nBow++;
tip.set(d.tip[0],d.tip[1],d.tip[2]).applyMatrix4(o.matrixWorld);
o.getWorldPosition(pin);
if(tip.x>pin.x-.3){
bad++;if(!first)first=`bow piece not firing ahead (dx ${(tip.x - pin.x).toFixed(1)} m)`;
}else if(Math.abs(tip.z)<Math.abs(pin.z)-.15){
bad++;if(!first)first='bow piece crossing inboard of its breech';
}
});
if(!fortDrawn)
say(v.id,'bow fortress declared but not drawn','bowFortress with no fortress meshes');
else if(H.bowGuns&&nBow!==H.bowGuns)
say(v.id,'bow battery off the record',`record says ${H.bowGuns}, drawn on the fortress ${nBow}`);
else if(bad)say(v.id,'bow battery mis-laid',`${bad} of ${nBow} — ${first}`);
}
if(H.iron&&!H.year)
say(v.id,'no dress era','iron hull without year — shader falls back to Victorian dress');
if(H.iron&&H.year>=1950&&H.cove)
say(v.id,'anachronistic dress',`cove line declared on a ${H.year} welded hull`);
if(H.boatDeckM&&H.decks){
const dh=H.deckM||H.beam*.105;
const base=H.sheerRead?SHIPS_HULL.hullSurface(H).sheer(.5):H.freeboard;
const top=base+(H.boatsRecessed?(H.shellTiers||0):H.decks)*dh;
if(Math.abs(top-H.boatDeckM)>.5)
say(v.id,'house off the record',
`boat deck derives to ${top.toFixed(1)} m over water, record says ${H.boatDeckM}`);
}
if(H.mastTopM&&part.mast){
if(Math.abs(part.mast.y[1]-H.mastTopM)>1.5)
say(v.id,'mast tops off the record',
`tallest mast ${part.mast.y[1].toFixed(1)} m over water, record says ${H.mastTopM}`);
}
if(H.cluster){
const cl=part.cluster;
if(!cl)say(v.id,'cluster declared but not drawn','cluster record with no geometry');
else{
const dh2=H.deckM||H.beam*.105;
const roofY=H.houseTopM!==undefined?H.houseTopM
:H.freeboard+(H.decks||0)*dh2;
const tierRoofY=ti=>(H.tierFloorsM&&H.tierFloorsM[ti]!==undefined)
?H.tierFloorsM[ti]
:(ti+1>=(H.decks||0)&&H.houseTopM!==undefined)?H.houseTopM
:H.freeboard+(ti+1)*dh2;
let floorY=roofY;
for(const d of H.cluster.domes||[])
if(!d.upper&&d.onTier!==undefined)floorY=Math.min(floorY,tierRoofY(d.onTier));
if(H.cluster.fairFootTier!==undefined)
floorY=Math.min(floorY,tierRoofY(H.cluster.fairFootTier));
if(cl.y[0]<floorY-1.5)
say(v.id,'cluster reaches into the house',
`lowest cluster vertex ${cl.y[0].toFixed(1)} m over water, lowest declared footing ${floorY.toFixed(1)}`);
if(cl.y[0]>floorY+.6)
say(v.id,'cluster floats above its roof',
`lowest cluster vertex ${cl.y[0].toFixed(1)} m over water, lowest declared footing ${floorY.toFixed(1)}`);
if(H.cluster.stack&&Math.abs(cl.y[1]-H.cluster.stack.topFwdM)>1.5)
say(v.id,'cluster off its derived height',
`tallest cluster vertex ${cl.y[1].toFixed(1)} m over water, derived record says ${H.cluster.stack.topFwdM}`);
}
if(H.decks&&SHIPS_HULL.linerHouse){
const T2=SHIPS_HULL.linerHouse(H);
const top=T2.n-1;
const feet=[];
if(H.cluster.blockU)
feet.push(['block fwd',H.cluster.blockU[0],top],['block aft',H.cluster.blockU[1],top]);
for(const d of H.cluster.domes||[])
if(!d.upper)feet.push(['dome',d.u,d.onTier!==undefined?d.onTier:top]);
if(H.cluster.fairAftU!==undefined)
feet.push(['fairing foot',H.cluster.fairAftU,
H.cluster.fairFootTier!==undefined?H.cluster.fairFootTier:top]);
for(const[what,u,ti]of feet){
const t=T2.tiers[ti];
if(!t){
say(v.id,'cluster foot on a tier the house does not have',
`${what} declares tier ${ti}, the house has tiers 0–${top}`);
continue;
}
if(u<t.uA-.005||u>t.uB+.005)
say(v.id,'cluster foot off its tier',
`${what} at u ${u.toFixed(3)}, tier ${ti}${ti === top ? ' (crest)' : ''} spans ${t.uA.toFixed(3)}–${t.uB.toFixed(3)}`);
}
}
}
if((H.tierBands||H.shellBands)&&H.decks&&SHIPS_HULL.linerHouse){
const T3=SHIPS_HULL.linerHouse(H);
const walls=[];
g.traverse(o=>{if(o.isMesh&&tagOf(o)&&tagOf(o).key==='superstructure'
&&o.geometry.attributes&&o.geometry.attributes.color)walls.push(o);});
const scan=(y0,y1)=>{
let dark=0,light=0,all=0;
for(const m of walls){
const P=m.geometry.attributes.position,C=m.geometry.attributes.color;
for(let i=0;i<P.count;i++){
const y=P.getY(i);
if(y<y0+.05||y>y1-.05)continue;
all++;
const l=.2126*C.getX(i)+.7152*C.getY(i)+.0722*C.getZ(i);
if(l<.10)dark++;else if(l>.4)light++;
}
}
return{dark,light,all};
};
for(let i=0;i<T3.n;i++){
const t=T3.tiers[i];
const TBr=H.tierBands,SBr=H.shellBands;
const b=(TBr&&!t.recess&&i>=TBr.from&&i<=TBr.to)?TBr
:((SBr&&t.shell&&!t.recess)?SBr:null);
if(!b)continue;
const r=scan(t.y0,t.y1);
if(!r.all||r.dark/ Math.max(1,r.all)<.08)
say(v.id,'band declared but not worn',
`tier ${i}: ${r.dark} of ${r.all} wall vertices carry band glass`);
if(t.shell&&H.shellTopside&&r.all&&r.light/ r.all<.3)
say(v.id,'strake off its recorded paint',
`tier ${i}: ${r.light} of ${r.all} wall vertices carry the shellTopside livery`);
}
}
if(H.boatDeckM&&H.boats&&part.boat)
if(Math.abs(part.boat.y[0]-H.boatDeckM)>1.5)
say(v.id,'boats off their recorded deck',
`lowest boat at ${part.boat.y[0].toFixed(1)} m over water, record says ${H.boatDeckM}`);
if(H.boatsInboard&&part.boat)
say(v.id,'boats drawn against an inboard record',
`${part.boat.n} boat meshes topside; the record stows the tenders inside the shell`);
if(H.davitBoats&&H.davitBoats.length){
const qb=[];
g.traverse(o=>{if(o.isMesh&&o.userData.part&&
o.userData.part.name==='Quarter boat')
qb.push(new THREE.Box3().setFromObject(o));});
if(qb.length!==H.davitBoats.length*2)
say(v.id,'davit boat declared but not drawn',
`${H.davitBoats.length * 2} quarter boats declared, ${qb.length} drawn`);
const HSq=SHIPS_HULL.hullSurface(H);
for(const b of qb){
const u=Math.max(.001,Math.min(.999,.5+((b.min.x+b.max.x)/2)/ H.lwl));
const half=Math.abs(SHIPS_HULL.surfacePoint(H,HSq,u,1)[2]);
const zin=Math.min(Math.abs(b.min.z),Math.abs(b.max.z));
if(Math.sign(b.min.z)!==Math.sign(b.max.z)||zin<half-.15)
say(v.id,'davit boat buried in the shell',
`inboard edge ${zin.toFixed(2)} m off centre, hull side there ${half.toFixed(2)} m`);
if(b.min.y<.5)
say(v.id,'davit boat in the water',
`keel at ${b.min.y.toFixed(2)} m over the load waterline`);
}
}
{
let pk=null;
g.traverse(o=>{if(!pk&&o.isMesh&&tagOf(o)&&tagOf(o).key==='planking')pk=o;});
if(pk&&pk.geometry&&pk.geometry.attributes.position){
const P=pk.geometry.attributes.position;
const wlBand=Math.min(.6,.25*H.draught+.1);
let topB=-1e9,topS=-1e9;
for(let i=0;i<P.count;i++){
const x=P.getX(i),y=P.getY(i);
if(x<0)topB=Math.max(topB,y);else topS=Math.max(topS,y);
}
let foreWL=1e9,foreDk=1e9,aftWL=-1e9,aftDk=-1e9;
for(let i=0;i<P.count;i++){
const x=P.getX(i),y=P.getY(i);
if(Math.abs(y)<wlBand){foreWL=Math.min(foreWL,x);aftWL=Math.max(aftWL,x);}
if(x<0&&y>topB-1.2)foreDk=Math.min(foreDk,x);
if(x>0&&y>topS-1.2)aftDk=Math.max(aftDk,x);
}
const rakeAllow=((H.stemRake||0)+(H.sternRake||0))*H.loa;
const rakeScale=rakeAllow>0
?Math.min(1,Math.max(0,H.loa-H.lwl)/ rakeAllow):1;
for(const[name,want,got]of[
['stem',H.stemRake*rakeScale*H.loa,foreWL-foreDk],
['sternpost',H.sternRake*rakeScale*H.loa,aftDk-aftWL]]){
if(name==='stem'&&H.stem&&H.stem.form==='swept')continue;
if(want>1.5&&Math.abs(got-want)>Math.max(1.2,want*.4))
say(v.id,'a recorded rake drawn vertical',
`${name}: record asks a ${want.toFixed(1)} m lean, drawn ${got.toFixed(1)} m`);
}
let px0=1e9,px1=-1e9;
for(let i=0;i<P.count;i++){
const x=P.getX(i);
if(x<px0)px0=x;if(x>px1)px1=x;
}
const drawnL=px1-px0;
if(drawnL>H.loa+Math.max(.25,H.loa*.002))
say(v.id,'drawn length beyond record loa',
`planking spans ${drawnL.toFixed(2)} m against loa ${H.loa} m`);
}
}
const house=part.superstructure||part.island;
if(H.decks&&!house)
say(v.id,'no superstructure',`decks: ${H.decks} and nothing built`);
if(H.decks&&house&&house.n<H.decks)
say(v.id,'thin superstructure',`${house.n} meshes for ${H.decks} decks`);
if(H.decks&&house&&house.y[1]<deckY)
say(v.id,'superstructure below deck',
`house top ${house.y[1].toFixed(1)} m, deck ${deckY.toFixed(1)} m`);
if(part.funnel&&H.funnels>1){
const c=part.funnel.xs.slice().sort((a,b)=>a-b);
const distinct=c.filter((x,i)=>i===0||Math.abs(x-c[i-1])>H.loa*.02);
if(distinct.length<H.funnels)
say(v.id,'funnels share a station',
`${H.funnels} declared, ${distinct.length} distinct positions`);
const fh=part.funnel.y[1]-deckY;
if(fh>H.beam*1.35)
say(v.id,'funnel height',`${fh.toFixed(0)} m above deck on a ${H.beam} m beam`);
}
if(H.funnels&&part.funnel){
const want=H.funnelRake!==undefined?H.funnelRake:4.87;
let worst=null;
g.updateMatrixWorld(true);
g.traverse(o=>{
if(!o.isMesh||!o.userData.part||o.userData.part.name!=='Funnel')return;
const pos=o.geometry.attributes.position;
o.geometry.computeBoundingBox();
const bbL=o.geometry.boundingBox,span=bbL.max.y-bbL.min.y;
if(!pos||span<1e-6)return;
const lo=bbL.min.y+span*.15,hi=bbL.max.y-span*.15;
const a=new THREE.Vector3(),b=new THREE.Vector3(),v=new THREE.Vector3();
let na=0,nb=0;
for(let j=0;j<pos.count;j++){
v.fromBufferAttribute(pos,j);
if(v.y<=lo){a.add(v);na++;}
else if(v.y>=hi){b.add(v);nb++;}
}
if(!na||!nb)return;
a.divideScalar(na).applyMatrix4(o.matrixWorld);
b.divideScalar(nb).applyMatrix4(o.matrixWorld);
const d=b.sub(a);
const got=Math.atan2(d.x,d.y)*180/ Math.PI;
if(worst===null||Math.abs(got-want)>Math.abs(worst-want))worst=got;
});
if(worst===null)
say(v.id,'funnel rake unmeasurable','no stack mesh tagged Funnel');
else if(Math.abs(worst-want)>1.5)
say(v.id,'funnel rake not worn',
`drawn ${worst.toFixed(1)}° aft, record says ${want}°`);
}
const tripods=(H.masts||[]).filter(mk=>mk.tripod).length;
if(tripods){
let legs=0,tops=0,uprightLegs=0;
g.updateMatrixWorld(true);
g.traverse(o=>{
if(!o.isMesh||!o.userData.part)return;
if(o.userData.part.name==='Tripod leg'){
legs++;
const d=new THREE.Vector3(0,1,0).transformDirection(o.matrixWorld);
if(Math.acos(Math.min(1,Math.abs(d.y)))*180/ Math.PI<6)uprightLegs++;
}
if(o.userData.part.name==='Spotting top')tops++;
});
if(legs!==tripods*2)
say(v.id,'tripod not worn',
`${tripods * 2} struts in the record, ${legs} drawn`);
if(tops!==tripods)
say(v.id,'tripod not worn',
`${tripods} spotting tops in the record, ${tops} drawn`);
if(uprightLegs)
say(v.id,'tripod not worn',
`${uprightLegs} strut(s) standing vertical — a tripod's legs LEAN`);
}
if(H.turrets&&H.turretAt&&H.turretSide){
const wantSides=H.turretAt.slice(0,H.turrets)
.map((u,i)=>H.turretSide[i]||0).sort();
const mains=[];
g.updateMatrixWorld(true);
g.traverse(o=>{if(o.isGroup&&o.userData.part&&
o.userData.part.key==='turret'&&
o.userData.part.name==='Main battery')
mains.push(o);});
const gotSides=mains.map(o=>{
const bbx=new THREE.Box3().setFromObject(o);
const zc=(bbx.min.z+bbx.max.z)/2;
return zc>H.beam*.12?1:zc<-H.beam*.12?-1:0;
}).sort();
if(wantSides.join()!==gotSides.join())
say(v.id,'wing turret not on the wing',
`record sides [${wantSides.join()}], drawn [${gotSides.join()}]`);
}
if(H.netDefence){
const G=SHIPS_HULL.netDefenceGeom(H);
const HSn=SHIPS_HULL.hullSurface(H);
const booms=[];
g.updateMatrixWorld(true);
g.traverse(o=>{if(o.isMesh&&o.userData.part&&
o.userData.part.name==='Net boom')booms.push(o);});
if(booms.length!==G.heels.length*2)
say(v.id,'net defence not worn',
`${G.heels.length * 2} booms derived from the record, ${booms.length} drawn`);
for(const o of booms){
const d=new THREE.Vector3(0,1,0).transformDirection(o.matrixWorld);
if(Math.abs(d.x)<.85||Math.abs(d.y)<.10||Math.abs(d.y)>.50)
say(v.id,'net boom not stowed',
`a boom points (${d.x.toFixed(2)}, ${d.y.toFixed(2)}, ${d.z.toFixed(2)}) — `+
'stowed spars lie fore-and-aft against the hull, drooping to the tip');
const bbx=new THREE.Box3().setFromObject(o);
const u=Math.max(.001,Math.min(.999,.5+((bbx.min.x+bbx.max.x)/2)/ H.lwl));
if(bbx.min.y<.3)
say(v.id,'net boom in the water',`bottom at ${bbx.min.y.toFixed(2)} m`);
if(bbx.max.y>HSn.sheer(u)+.3)
say(v.id,'net boom above the deck edge',
`top ${bbx.max.y.toFixed(1)} m, sheer there ${HSn.sheer(u).toFixed(1)} m`);
const zc=(Math.abs(bbx.min.z)+Math.abs(bbx.max.z))/2;
const k=Math.max(0,Math.min(1,(G.shelfY-G.drop/2)/ HSn.sheer(u)));
const half=Math.abs(SHIPS_HULL.surfacePoint(H,HSn,u,.62+.38*k)[2]);
if(zc<half-.7||zc>half+1.4)
say(v.id,'net boom off the plating',
`boom centre ${zc.toFixed(1)} m off the centreline, hull side there ${half.toFixed(1)} m`);
}
if(!part.net)say(v.id,'declared but not drawn','net defence');
else{
const span=part.net.x[1]-part.net.x[0];
const want=(G.u1-G.u0)*H.lwl;
if(span<want*.85)
say(v.id,'net shelf short',
`${span.toFixed(0)} m drawn against ${want.toFixed(0)} m in the record`);
}
}
const halfWide=(H.flightDeck?H.flightDeck:H.beam)*.52;
for(const k of['superstructure','island','container','turret'])
if(part[k]&&Math.max(-part[k].z[0],part[k].z[1])>halfWide)
say(v.id,'overhangs the side',
`${k} reaches ${Math.max(-part[k].z[0], part[k].z[1]).toFixed(1)} m off centre, limit ${halfWide.toFixed(1)}`);
if(H.decks&&house){
const g2=g;g2.updateMatrixWorld(true);
const isHouse=o=>{const p=tagOf(o);return!!(p&&(p.key==='superstructure'||p.key==='island'));};
const hb=new THREE.Box3();hb.makeEmpty();
g2.traverse(o=>{if(o.isMesh&&isHouse(o))hb.expandByObject(o);});
const cx=(hb.min.x+hb.max.x)/2,cz=(hb.min.z+hb.max.z)/2;
const deck1=Math.min(H.beam*.105,Math.max(.4,hb.max.y-hb.min.y));
const rc=new THREE.Raycaster();let through=0,shot=0;
for(const f of[.25,.5,.75]){
const y=hb.min.y+deck1*f;
for(let b=0;b<36;b++){
const th=b*Math.PI/18;
rc.set(new THREE.Vector3(cx+Math.cos(th)*500,y,cz+Math.sin(th)*500),
new THREE.Vector3(-Math.cos(th),0,-Math.sin(th)).normalize());
rc.far=1200;shot++;
if(!rc.intersectObject(g2,true).some(h=>isHouse(h.object)))through++;
}
}
if(through)say(v.id,'you can see through the deckhouse',
`${through} of ${shot} bearings pass through the lowest tier`);
}
if(H.paddleDia){
const pb=part.paddlebox;
if(!pb)say(v.id,'paddle box not built','a paddle steamer with an open wheel');
else{
const D=H.paddleDia;
if(pb.x[1]-pb.x[0]<D*.9)
say(v.id,'paddle box does not span its wheel',
`box ${(pb.x[1] - pb.x[0]).toFixed(1)} m fore-and-aft on a ${D} m wheel`);
if(!(pb.z[0]<0&&pb.z[1]>0))
say(v.id,'paddle box on one side only',
`z ${pb.z[0].toFixed(1)}..${pb.z[1].toFixed(1)} m`);
g.updateMatrixWorld(true);
const isPB=o=>{const p=tagOf(o);return!!(p&&p.key==='paddlebox');};
const rc=new THREE.Raycaster();
const cx=(pb.x[0]+pb.x[1])/2,W=pb.x[1]-pb.x[0],Hh=pb.y[1]-pb.y[0];
let miss=0,shot=0,sample='';
for(const sgn of[1,-1])
for(const fx of[-.30,-.15,0,.15,.30])
for(const fy of[.20,.40,.60]){
rc.set(new THREE.Vector3(cx+fx*W,pb.y[0]+fy*Hh,sgn*500),
new THREE.Vector3(0,0,-sgn));
rc.far=1000;shot++;
const h=rc.intersectObject(g,true);
if(!h.length||!isPB(h[0].object)){
miss++;
if(!sample)sample=h.length
?`first hit at (${fx}, ${fy}) is ${(tagOf(h[0].object) || { key: 'untagged' }).key}`
:`the ray at (${fx}, ${fy}) hits nothing at all`;
}
}
if(miss)say(v.id,'you can see through the paddle box',
`${miss} of ${shot} rays from abeam do not strike the box first — ${sample}`);
}
}
{
const parts=[];
g.traverse(o=>{if(o.isMesh&&tagOf(o))parts.push(new THREE.Box3().setFromObject(o));});
const pad=Math.max(.25,H.loa*.004);
const adrift=[];
for(let i=0;i<parts.length;i++){
const a=parts[i].clone().expandByScalar(pad);
let touches=false;
for(let j=0;j<parts.length&&!touches;j++)
if(j!==i&&a.intersectsBox(parts[j]))touches=true;
if(!touches)adrift.push(i);
}
if(adrift.length)say(v.id,'part attached to nothing',
`${adrift.length} of ${parts.length} meshes touch no other part`);
}
{
const HSr=SHIPS_HULL.hullSurface(H);
const spr=u=>SHIPS_HULL.surfacePoint(H,HSr,u,1);
const NSr=2000,rxs=[],rus=[];
for(let i=0;i<=NSr;i++){const u=i/ NSr;rus.push(u);rxs.push(spr(u)[0]);}
const uOfX=x=>{let bi=0,bd=Infinity;
for(let i=0;i<=NSr;i++){const d=Math.abs(rxs[i]-x);if(d<bd){bd=d;bi=i;}}
return rus[bi];};
const rr=H.capM?H.capM/1.6:H.beam*.016;
const tol=Math.max(.25,rr*1.2);
let off=0,worst=0,wu=null,walked=0;
g.traverse(o=>{const p=tagOf(o);
if(!o.isMesh||!p||p.key!=='rail')return;
const pos=o.geometry.attributes.position;
for(let k=0;k+3<pos.count;k+=4){
let maxZ=0;
for(let j=0;j<4;j++)maxZ=Math.max(maxZ,Math.abs(pos.getZ(k+j)));
const u=uOfX(pos.getX(k));
if(H.bodies){
let d=Infinity;const ox=pos.getX(k+3);
for(let q=0;q<=1200;q++){const uq=q<400?.05*Math.pow(q/400,3):.05+.95*(q-400)/800,tq=HSr.islandTop(uq);
d=Math.min(d,Math.hypot(spr(uq)[0]-ox,(tq!==null?SHIPS_HULL.sideOver(H,HSr,uq,tq):Math.abs(spr(uq)[2]))-maxZ));}
walked++;if(d-rr*.3>tol){off++;if(d>Math.abs(worst)){worst=d;wu=u;}}
continue;
}
const tI=HSr.islandTop(u);
const err=maxZ-((H.bodies&&tI!==null?SHIPS_HULL.sideOver(H,HSr,u,tI):Math.abs(spr(u)[2]))+rr*.3);
walked++;
if(Math.abs(err)>tol){off++;
if(Math.abs(err)>Math.abs(worst)){worst=err;wu=u;}}
}
});
if(off)say(v.id,'rail off its deck edge',
`${off} of ${walked} rail stations off the surface edge, worst `+
`${worst.toFixed(2)} m (${worst < 0 ? 'inboard' : 'outboard'}) at u ${wu}`);
}
if(H.turrets&&part.turret&&(part.superstructure||part.island)){
const houseBoxes=[],lofts=[];
g.updateMatrixWorld(true);
g.traverse(o=>{const p=tagOf(o);
if(!o.isMesh||!p||(p.key!=='superstructure'&&p.key!=='island'))return;
if(p.name==='Citadel deck'||p.name==='Shelter deck')lofts.push(o);
else houseBoxes.push(new THREE.Box3().setFromObject(o));});
const inLoft=(mesh,c)=>{
const pos=mesh.geometry.attributes.position;
const lc=mesh.worldToLocal(c.clone());
let best=-1,bd=Infinity;
for(let k=0;k*4<pos.count;k++){
const d=Math.abs(pos.getX(k*4)-lc.x);
if(d<bd){bd=d;best=k;}
}
if(best<0)return false;
const half=Math.abs(pos.getZ(best*4+1));
const y0=pos.getY(best*4),y1=pos.getY(best*4+2);
return bd<2.5&&Math.abs(lc.z)<half+.05&&
lc.y>Math.min(y0,y1)-.05&&lc.y<Math.max(y0,y1)+.05;
};
let buried=0;
g.traverse(o=>{const p=tagOf(o);
if(!o.isMesh||!p||p.key!=='turret'||p.name==='Barbette')return;
const c=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
if(houseBoxes.some(hbx=>hbx.containsPoint(c))||
lofts.some(m=>inLoft(m,c)))buried++;});
if(buried)say(v.id,'turret buried in the superstructure',
`${buried} gunhouse/gun meshes centred inside deckhouse geometry`);
}
if(H.turrets){
g.updateMatrixWorld(true);
const turretGroups=[];
g.traverse(o=>{if(o.userData.part&&o.userData.part.key==='turret'&&o.isGroup)
turretGroups.push(o);});
for(const tgp of turretGroups){
let guns=null,house=null;
tgp.traverse(o=>{if(!o.isMesh||!o.userData.part)return;
const bbx=new THREE.Box3().setFromObject(o);
if(o.userData.part.name==='Main gun')guns=guns?guns.union(bbx):bbx;
if(o.userData.part.name==='Turret')house=house?house.union(bbx):bbx;});
if(!guns||!house)continue;
const u=.5+((house.min.x+house.max.x)/2)/ H.lwl;
const fwd=u<.5;
if(fwd?guns.min.x>house.min.x-.5:guns.max.x<house.max.x+.5)
say(v.id,'guns point the wrong way',
`mount at u=${u.toFixed(2)} faces ${fwd ? 'the bow' : 'the stern'} but its barrels do not clear the gunhouse that way`);
}
}
if(H.turrets){
const expect=H.turrets+
(H.secondaries||[]).reduce((a,s)=>a+(s.wing?2:1),0);
const drawn=[];
g.traverse(o=>{if(o.isGroup&&o.userData.part&&o.userData.part.key==='turret')
drawn.push(o);});
if(drawn.length!==expect)
say(v.id,'battery miscounted',
`${expect} mounts in the record (${H.turrets} main), ${drawn.length} drawn`);
}
if(H.aa&&H.aa.length){
const mounts=[];
g.updateMatrixWorld(true);
g.traverse(o=>{if(o.isGroup&&o.userData.part&&o.userData.part.key==='aa')
mounts.push(new THREE.Box3().setFromObject(o));});
if(mounts.length!==H.aa.length*2)
say(v.id,'high-angle battery miscounted',
`${H.aa.length * 2} mounts in the record, ${mounts.length} drawn`);
for(const mb of mounts){
if(Math.max(Math.abs(mb.min.z),Math.abs(mb.max.z))>H.beam/2+.5)
say(v.id,'high-angle mount outside the beam',
`z reaches ${Math.max(Math.abs(mb.min.z), Math.abs(mb.max.z)).toFixed(1)} m on ${(H.beam / 2).toFixed(1)} m of half-beam`);
}
if(part.superstructure&&mounts.length&&
mounts.some(mb=>mb.min.y<part.superstructure.y[0]||
mb.min.y>part.superstructure.y[1]+1.4))
say(v.id,'high-angle mount stands on nothing',
'a mount bottom is below the citadel or floats above its roofline');
}
if(H.aaLight&&H.aaLight.length){
const mounts=[];
g.updateMatrixWorld(true);
g.traverse(o=>{if(o.isGroup&&o.userData.part&&o.userData.part.key==='aaLight')
mounts.push(new THREE.Box3().setFromObject(o));});
if(mounts.length!==H.aaLight.length*2)
say(v.id,'light battery miscounted',
`${H.aaLight.length * 2} mounts in the record, ${mounts.length} drawn`);
for(const mb of mounts){
if(Math.max(Math.abs(mb.min.z),Math.abs(mb.max.z))>H.beam/2+.5)
say(v.id,'light AA mount outside the beam',
`z reaches ${Math.max(Math.abs(mb.min.z), Math.abs(mb.max.z)).toFixed(1)} m`);
if(part.superstructure&&(mb.min.y<part.superstructure.y[0]||
mb.min.y>part.superstructure.y[1]+1.4))
say(v.id,'light AA mount stands on nothing',
'a bandstand bottom is below the citadel or floats above its roofline');
}
}
if(H.searchlights){
let drums=0;
g.traverse(o=>{if(o.isMesh&&o.userData.part&&
o.userData.part.name==='Searchlight')drums++;});
if(drums!==H.searchlights)
say(v.id,'searchlights miscounted',
`${H.searchlights} in the record, ${drums} drawn`);
}
if(H.floatplanes){
const HSf=SHIPS_HULL.hullSurface(H);
const planes=[];
g.updateMatrixWorld(true);
g.traverse(o=>{if(o.isGroup&&o.userData.part&&o.userData.part.key==='floatplane')
planes.push(new THREE.Box3().setFromObject(o));});
if(planes.length!==H.floatplanes)
say(v.id,'floatplanes miscounted',
`${H.floatplanes} in the record, ${planes.length} drawn`);
for(const pb of planes){
const uu=Math.max(.001,Math.min(.999,.5+((pb.min.x+pb.max.x)/2)/ H.lwl));
const d=pb.min.y-HSf.deck(uu);
if(d<-.6||d>3.6)
say(v.id,'floatplane stands on nothing',
`float bottom ${d.toFixed(1)} m off the deck at its station`);
if(Math.max(Math.abs(pb.min.z),Math.abs(pb.max.z))>H.beam/2+.5)
say(v.id,'floatplane off the ship',
`z reaches ${Math.max(Math.abs(pb.min.z), Math.abs(pb.max.z)).toFixed(1)} m`);
}
}
if(H.deckHatches&&H.deckHatches.length){
const HSh=SHIPS_HULL.hullSurface(H);
const hs=[];
g.updateMatrixWorld(true);
g.traverse(o=>{if(o.isGroup&&o.userData.part&&o.userData.part.key==='hatch')
hs.push({grp:o,box:new THREE.Box3().setFromObject(o)});});
if(hs.length!==H.deckHatches.length)
say(v.id,'stowage hatches miscounted',
`${H.deckHatches.length} in the record, ${hs.length} drawn`);
for(const{box:hb}of hs){
const uu=Math.max(.001,Math.min(.999,.5+((hb.min.x+hb.max.x)/2)/ H.lwl));
const zc=(hb.min.z+hb.max.z)/2;
const bB=Math.abs(SHIPS_HULL.surfacePoint(H,HSh,uu,1.0)[2]);
const camber=Math.cos((zc/ bB)*Math.PI/2)*bB*.035;
const d=hb.min.y-(HSh.deck(uu)+camber);
if(d<-.6||d>.6)
say(v.id,'hatch off the deck',
`coaming bottom ${d.toFixed(2)} m from the cambered deck at its station`);
}
for(const hc of H.deckHatches){
const rx=(hc.at-.5)*H.lwl;
const rz=(hc.z||0)*Math.abs(SHIPS_HULL.surfacePoint(H,HSh,hc.at,1.0)[2]);
let best=null,bd=Infinity;
for(const h of hs){
const c=h.box.getCenter(new THREE.Vector3());
const d2=(c.x-rx)**2+(c.z-rz)**2;
if(d2<bd){bd=d2;best=h;}
}
if(!best)continue;
const rc=new THREE.Raycaster();rc.far=60;
const down=new THREE.Vector3(0,-1,0);
const top=best.box.max.y+5;
const hitY=(dx,dz)=>{
rc.set(new THREE.Vector3(rx+dx,top,rz+dz),down);
const h2=rc.intersectObject(best.grp,true);
return h2.length?h2[0].point.y:-Infinity;
};
const hC=Math.max(hitY(0,0),hitY(-hc.lenM*.16,0),hitY(hc.lenM*.16,0));
const hR=Math.max(hitY(0,hc.widM/2-.07),hitY(0,-(hc.widM/2-.07)));
if(hR===-Infinity)
say(v.id,'hatch has no coaming','no surface under the rim line');
else if(hC>=hR-.02)
say(v.id,'hatch cover stands proud of its own coaming',
`cover line ${hC.toFixed(2)} m, rim line ${hR.toFixed(2)} m — `+
'a lid stacked on a box, not a cover dropped into a ring');
}
}
if(H.catapults){
const HS3=SHIPS_HULL.hullSurface(H);
const cats=[];
g.updateMatrixWorld(true);
g.traverse(o=>{if(o.isGroup&&o.userData.part&&o.userData.part.key==='catapult')
cats.push(new THREE.Box3().setFromObject(o));});
const wanted=2+(H.sternCrane?1:0);
if(cats.length!==wanted)
say(v.id,'aviation deck miscounted',
`${wanted} structures in the record (2 catapults${H.sternCrane ? ' + crane' : ''}), ${cats.length} drawn`);
for(const cb of cats){
const uu=Math.max(.001,Math.min(.999,.5+((cb.min.x+cb.max.x)/2)/ H.lwl));
if(Math.abs(cb.min.y-HS3.deck(uu))>1.5)
say(v.id,'catapult stands on nothing',
`bottom at ${cb.min.y.toFixed(1)} m, deck there ${HS3.deck(uu).toFixed(1)} m`);
}
}
if(H.turrets){
const HS2=SHIPS_HULL.hullSurface(H);
const houseBoxes2=[];
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&(p.key==='superstructure'||p.key==='island'))
houseBoxes2.push(new THREE.Box3().setFromObject(o));});
const turretGroups2=[];
g.traverse(o=>{if(o.userData.part&&o.userData.part.key==='turret'&&o.isGroup)
turretGroups2.push(o);});
for(const tgp of turretGroups2){
const tb=new THREE.Box3().setFromObject(tgp);
const u=Math.max(.001,Math.min(.999,.5+((tb.min.x+tb.max.x)/2)/ H.lwl));
const onDeck=Math.abs(tb.min.y-HS2.deck(u))<1.4;
const onHouse=houseBoxes2.some(hbx=>
Math.abs(tb.min.y-hbx.max.y)<1.4&&
tb.max.x>hbx.min.x&&tb.min.x<hbx.max.x&&
tb.max.z>hbx.min.z&&tb.min.z<hbx.max.z);
if(!onDeck&&!onHouse)
say(v.id,'turret stands on nothing',
`bottom at ${tb.min.y.toFixed(1)} m, deck there ${HS2.deck(u).toFixed(1)} m, no house beneath`);
}
}
if((H.build==='steel'||H.build==='iron')&&part.rudder){
if(part.rudder.y[1]>.5)
say(v.id,'rudder out of the water',
`top at ${part.rudder.y[1].toFixed(1)} m on a ${H.build} build`);
if(part.planking&&part.rudder.x[1]>part.planking.x[1]+H.loa*.01)
say(v.id,'rudder hung past the stern',
`${(part.rudder.x[1] - part.planking.x[1]).toFixed(1)} m beyond the hull`);
}
if(H.build==='steel'||H.build==='iron'){
if(part.transom)
say(v.id,'timber transom on a welded ship',
'a fitted transom plate is timber-era; a steel stern closes with the hull cap');
if(part.stempost&&part.planking){
const past=Math.max(part.planking.x[0]-part.stempost.x[0],
part.stempost.x[1]-part.planking.x[1]);
if(past>.01)
say(v.id,'post proud of a welded hull',
`stem or sternpost stands ${past.toFixed(2)} m outside the shell`);
}
}
if(H.sternLights){
if(!part.sternlight)say(v.id,'declared but not drawn','stern lights');
else if(part.planking&&part.sternlight.x[1]<SHIPS_HULL.surfacePoint(H,SHIPS_HULL.hullSurface(H),1,.62)[0])
say(v.id,'stern furniture buried in the hull',
`lights end ${(part.planking.x[1] - part.sternlight.x[1]).toFixed(2)} m inboard `+
'of the aft face');
}
if(H.gunDecks&&H.transom&&!H.castles&&H.build!=='steel'&&H.build!=='iron'){
if(!part.gallery)say(v.id,'declared but not drawn','quarter galleries');
else if(part.planking&&part.gallery.x[1]<part.planking.x[1])
say(v.id,'stern furniture buried in the hull',
`galleries end ${(part.planking.x[1] - part.gallery.x[1]).toFixed(2)} m inboard `+
'of the aft face');
}
if(H.sternLights){
const sl=[];
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='sternlight')sl.push(o);});
const sashes=sl.filter(o=>o.geometry&&o.geometry.type==='ExtrudeGeometry');
const sheets=sl.filter(o=>o.geometry&&o.geometry.type==='BoxGeometry'
&&o.material&&o.material.metalness>=.3);
if(sashes.length<H.sternLights)
say(v.id,'a glazed tier with no aperture',
`${H.sternLights} tier(s) declared, ${sashes.length} pierced sash frame(s) `
+'drawn — a light laid ON a solid wall is a slab, not a window');
const gridRec=H.sternLightPanes||[3,3];
const perLight=gridRec[0]*gridRec[1];
for(const fr of sashes){
const shp=fr.geometry.parameters.shapes;
const holes=(shp&&shp.holes)||[];
if(!holes.length){
say(v.id,'a glazed tier with no aperture',
'sash frame extruded without a single hole');
continue;
}
const nL=holes.length/ perLight;
if(holes.length%perLight!==0||nL<3||nL>7)
say(v.id,"stern lights off the record's grid",
`${holes.length} apertures cannot be an integer 3–7 lights of `
+`${gridRec[0]}×${gridRec[1]} panes`);
let big=0,dims='';
for(const hp of holes){
let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
for(const q of hp.getPoints(1)){
a0=Math.min(a0,q.x);a1=Math.max(a1,q.x);
b0=Math.min(b0,q.y);b1=Math.max(b1,q.y);
}
if(a1-a0>.45||b1-b0>.45){
big++;
if(!dims)dims=`${(a1 - a0).toFixed(2)} × ${(b1 - b0).toFixed(2)} m`;
}
}
if(big)
say(v.id,'a pane nobody could cast',
`${big} aperture(s) over 0.45 m — the first ${dims}`);
}
if(sashes.length&&sheets.length){
const sashOut=Math.min(...sashes.map(o=>
o.position.x+(o.geometry.parameters.options.depth||0)));
const glassOut=Math.max(...sheets.map(o=>
o.position.x+o.geometry.parameters.width/2));
if(glassOut>sashOut-.005)
say(v.id,'glazing proud of its own sash',
`glass face at x ${glassOut.toFixed(3)}, sash face at `
+`${sashOut.toFixed(3)} — panes sit in a rebate behind their bars`);
}else if(sashes.length&&!sheets.length)
say(v.id,'a sash with no glass behind it','no glazing sheet in any tier');
}
{
const capm=[];
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='capstan')capm.push(o);});
if(capm.length&&!H.capstan)
say(v.id,'a machine the record does not carry',
`${capm.length} capstan meshes drawn with no capstan field — this hull's `
+'tradition attests other gear, and silence draws nothing');
const capProv=H.capstanProvenance||'';
const capUnseated=(g.userData&&g.userData.capstanUnseated)||null;
if(H.capstan&&!capm.length&&!(capUnseated&&/No capstan is drawn/.test(capProv)))
say(v.id,'declared but not drawn',capUnseated
?'capstan: the builder found no clear station, and the record\'s provenance does not say "No capstan is drawn"'
:'capstan');
if(H.capstan&&capm.length&&/No capstan is drawn/.test(capProv))
say(v.id,'declared but not drawn',
'the record\'s provenance says "No capstan is drawn" and a capstan is drawn');
if(H.capstan&&capm.length&&H.capstan.form==='spill'){
const vr=o=>{
const a=o.geometry.attributes.position;let y0=1e9,y1=-1e9;
for(let i=0;i<a.count;i++){const yy=a.getY(i);y0=Math.min(y0,yy);y1=Math.max(y1,yy);}
return[y0,y1];
};
const cgrp=capm[0].parent;
const isBar=o=>Math.abs(o.rotation.z)>.1||Math.abs(o.rotation.x)>.1;
const verts=capm.filter(o=>!isBar(o)),bars=capm.filter(isBar);
const prof=o=>{
const a=o.geometry.attributes.position;
const[y0,y1]=vr(o);let rB=0,rT=0,rMax=0,rMin=1e9;
for(let i=0;i<a.count;i++){
const r=Math.hypot(a.getX(i),a.getZ(i)),yy=a.getY(i);
rMax=Math.max(rMax,r);rMin=Math.min(rMin,r);
if(yy<y0+.02)rB=Math.max(rB,r);
if(yy>y1-.02)rT=Math.max(rT,r);
}
return{y0:o.position.y+y0,y1:o.position.y+y1,rB,rT,rMax,rMin,
off:Math.hypot(o.position.x,o.position.z)};
};
const P=new Map(verts.map(o=>[o,prof(o)]));
let cone=null,foot=1e9,lowest=1e9;
for(const o of verts){
const q=P.get(o);lowest=Math.min(lowest,q.y0);
if(q.off<.05&&q.rMin<.05&&q.rB>=1.08*q.rT&&q.y0<foot){
foot=q.y0;cone=o;
}
}
if(!cone||foot>lowest+.02)
say(v.id,'a spill with no cone to take the rope',
cone?`the cone's foot ${(foot - lowest).toFixed(2)} m above the lowest part`
:'no body on the axis widens toward the deck — the museum: the rope ran round the lower cone');
else{
const cq=P.get(cone),coneTop=cq.y1;
let head=null,hq=null;
for(const o of verts){
if(o===cone)continue;
const q=P.get(o);
if(q.off<.05&&(!hq||q.y1>hq.y1)){head=o;hq=q;}
}
const headBot=hq?hq.y0:0,headTop=hq?hq.y1:0,headR=hq?hq.rMax:0;
if(!head||headBot>coneTop+.05||headR<=cq.rT)
say(v.id,'a spill with no head for the handspikes',
head?`head radius ${headR.toFixed(2)} m against a neck of ${cq.rT.toFixed(2)}, `
+`standing ${(headBot - coneTop).toFixed(2)} m over the cone`
:'nothing stands above the cone');
else{
if(!bars.length)
say(v.id,'a spill nobody shipped a handspike in','0 bars drawn');
for(const b of bars){
const off=Math.hypot(b.position.x,b.position.z);
if(off>.5*headR||b.position.y<headBot||b.position.y>headTop)
say(v.id,'a handspike that does not pass through the head',
`bar ${off.toFixed(2)} m off the spindle's axis at ${b.position.y.toFixed(2)} m, `
+`head ${headBot.toFixed(2)}–${headTop.toFixed(2)}`);
}
if(H.capstan.bars&&bars.length!==H.capstan.bars)
say(v.id,"the spill off the record's count",
`${bars.length} bars shipped, record says ${H.capstan.bars}`);
const footDia=2*cq.rB,Ht=headTop-foot;
if(H.capstan.diaM&&Math.abs(footDia-H.capstan.diaM)>.15*H.capstan.diaM)
say(v.id,"the spill off the record's diameter",
`foot ${footDia.toFixed(2)} m, record says ${H.capstan.diaM}`);
if(H.capstan.heightM&&Math.abs(Ht-H.capstan.heightM)>.12*H.capstan.heightM)
say(v.id,"the spill off the record's height",
`${Ht.toFixed(2)} m foot to head, record says ${H.capstan.heightM}`);
if(H.capstan.onCastle&&H.castle){
const sx=cgrp.position.x;let deckY=-1e9,seen=0;
g.traverse(o=>{
if(!o.isMesh||o.name!=='castle-deck')return;
const a=o.geometry.attributes.position;
for(let i=0;i<a.count;i++)
if(Math.abs(a.getX(i)-sx)<.5){deckY=Math.max(deckY,a.getY(i));seen++;}
});
const footY=cgrp.position.y+foot;
if(!seen)
say(v.id,'a spill on a castle that is not there',
`no castle-deck vertex within 0.5 m of x ${sx.toFixed(2)}`);
else if(footY<deckY-.15||footY>deckY+.05)
say(v.id,'a spill standing off its deck',
`foot ${footY.toFixed(2)} m, castle deck ${deckY.toFixed(2)} at its station`);
}
for(const b of bars){
const hb=b.position.y-foot;
if(hb<.9||hb>1.6)
say(v.id,'a spill nobody could work',
`handspike ${hb.toFixed(2)} m over the foot — a man pushes at chest height`);
}
if(Ht>2.2||Ht<1.2)
say(v.id,'a spill nobody built',
`${Ht.toFixed(2)} m tall — the recovered timber is 1.76`);
}
}
}
const capOwn=new Map();
for(const o of capm){let e=o;while(e&&!(e.userData&&e.userData.part))e=e.parent;
const k=e||o;if(!capOwn.has(k))capOwn.set(k,[]);capOwn.get(k).push(o);}
const capRec=!H.capstan||H.capstan.form==='spill'?[]
:(H.capstan.stations&&H.capstan.stations.length?H.capstan.stations
:[{atU:H.capstan.atU!=null?H.capstan.atU:.62}]);
g.updateMatrixWorld(true);
const invCap=new THREE.Matrix4().copy(g.matrixWorld).invert();
const capCentre=G=>new THREE.Vector3().setFromMatrixPosition(G.matrixWorld).applyMatrix4(invCap);
if(capRec.length&&capm.length){
if(capOwn.size!==capRec.length)
say(v.id,'capstans off the record\'s stations',
`${capOwn.size} capstan(s) built, the record names ${capRec.length}`);
else for(const G of capOwn.keys()){
const c=capCentre(G);
const seatSt=G.userData&&G.userData.capstanStation;
if(!(H.capstan.stations&&H.capstan.stations.length)&&H.capstan.atU==null){
if(!seatSt||!seatSt.seat)
say(v.id,'capstans off the record\'s stations','a class-station capstan with no seat record');
else{
if(Math.abs((seatSt.u-.5)*H.lwl-c.x)>.3)
say(v.id,'capstans off the record\'s stations',
`the capstan stands at x ${c.x.toFixed(2)}; its seat says u ${seatSt.u}, x ${((seatSt.u - 0.5) * H.lwl).toFixed(2)}`);
if(!(H.capstanProvenance||'').includes(`u ${seatSt.u}`))
say(v.id,'capstans off the record\'s stations',
`the capstan is drawn at u ${seatSt.u} and the record's provenance does not name that station`);
}
continue;
}
const st=capRec.slice().sort((a,b)=>Math.abs((a.atU-.5)*H.lwl-c.x)-Math.abs((b.atU-.5)*H.lwl-c.x))[0];
if(Math.abs((st.atU-.5)*H.lwl-c.x)>.3)
say(v.id,'capstans off the record\'s stations',
`a capstan stands at x ${c.x.toFixed(2)}; the nearest recorded station, u ${st.atU}, is x ${((st.atU - 0.5) * H.lwl).toFixed(2)}`);
}
}
if(capRec.length&&capm.length){
const SKIP=new Set(['capstan','deck','planking','frames','keel','waterway','wale','rail']);
const ROPE=/stay|shroud|sheet|brace|halyard|lift|tack|bowline|clew|bunt|fall|rope|coil|ratline|lanyard|jeer|tye|rigging|line|vang|pendant|tackle|guy/i;
const P=new THREE.Vector3();
for(const[G,ms]of capOwn){
const c=capCentre(G);
let rD=0,yTop=-1e9,yFoot=1e9,rB=0,b0=1e9,b1=-1e9;
for(const o of ms){
const M=new THREE.Matrix4().multiplyMatrices(invCap,o.matrixWorld),A=o.geometry.attributes.position;
const bar=Math.abs(o.rotation.z)>.1;
for(let i=0;i<A.count;i++){P.fromBufferAttribute(A,i).applyMatrix4(M);
const r=Math.hypot(P.x-c.x,P.z-c.z);
if(bar){rB=Math.max(rB,r);b0=Math.min(b0,P.y);b1=Math.max(b1,P.y);}
else{yTop=Math.max(yTop,P.y);yFoot=Math.min(yFoot,P.y);
if(o.name==='cap-head')rD=Math.max(rD,r);}}
}
if(!rB||!rD)continue;
const hits=new Map();
g.traverse(o=>{
if(!o.isMesh||ms.includes(o))return;
const pt=tagOf(o);if(!pt||SKIP.has(pt.key)||ROPE.test(pt.key))return;
const M=new THREE.Matrix4().multiplyMatrices(invCap,o.matrixWorld),A=o.geometry.attributes.position;
const k=`${pt.key}/${pt.name}`;
const grat=pt.key==='grating',rDo=grat?rD+.3:rD,yD0=grat?yFoot-.1:yFoot+.05;
let gy0=1e9,gy1=-1e9;
const W=new Float32Array(A.count*3);
for(let i=0;i<A.count;i++){P.fromBufferAttribute(A,i).applyMatrix4(M);
W[3*i]=P.x;W[3*i+1]=P.y;W[3*i+2]=P.z;gy0=Math.min(gy0,P.y);gy1=Math.max(gy1,P.y);
const r=Math.hypot(P.x-c.x,P.z-c.z);
const inDrum=r<rDo&&P.y>yD0&&P.y<yTop;
const inSweep=r<rB&&P.y>b0-.05&&P.y<b1+.05;
if(inDrum||inSweep){
if(!hits.has(k))hits.set(k,`${inDrum ? 'in the drum' : 'in the bars\' sweep'} at x ${P.x.toFixed(2)} y ${P.y.toFixed(2)} z ${P.z.toFixed(2)}`);return;}}
const I=o.geometry.index,nT=I?I.count/3:A.count/3;
const cuts=[[(b0+b1)/2,rB,"in the bars' sweep"],
[yFoot+.15,rDo,'in the drum'],[(yFoot+yTop)/2,rDo,'in the drum'],[yTop-.05,rDo,'in the drum']];
if(grat)cuts.push([(gy0+gy1)/2,rDo,'within 0.3 m of the drumhead\'s rim']);
const seg=(ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz;
const t=L2>0?Math.max(0,Math.min(1,((c.x-ax)*dx+(c.z-az)*dz)/ L2)):0;
return Math.hypot(ax+t*dx-c.x,az+t*dz-c.z);};
for(let t=0;t<nT;t++){
const ia=I?I.getX(3*t):3*t,ib=I?I.getX(3*t+1):3*t+1,ic=I?I.getX(3*t+2):3*t+2;
const V=[ia,ib,ic].map(j=>[W[3*j],W[3*j+1],W[3*j+2]]);
for(const[yc,rc,what]of cuts){
const pts=[];
for(let e=0;e<3;e++){const a=V[e],b=V[(e+1)%3];
if((a[1]-yc)*(b[1]-yc)<0){const f=(yc-a[1])/(b[1]-a[1]);
pts.push([a[0]+f*(b[0]-a[0]),a[2]+f*(b[2]-a[2])]);}}
if(pts.length===2&&seg(pts[0][0],pts[0][1],pts[1][0],pts[1][1])<rc){
if(!hits.has(k))hits.set(k,`${what}: a face crosses y ${yc.toFixed(2)} within ${rc.toFixed(2)} m of the axis, near x ${((pts[0][0] + pts[1][0]) / 2).toFixed(2)}`);
return;}
}
}
});
for(const[k,w]of hits)
say(v.id,"a part in a capstan's sweep",
`${k} ${w}; the capstan at x ${c.x.toFixed(2)}: drumhead radius ${rD.toFixed(2)} m, bars to ${rB.toFixed(2)} m at y ${b0.toFixed(2)}–${b1.toFixed(2)}`);
}
}
if(H.capstan&&capm.length&&H.capstan.form!=='spill')for(const[capG,capmG]of capOwn){
const capm=capmG;
const recSt=capRec.slice().sort((a,b)=>Math.abs((a.atU-.5)*H.lwl-capCentre(capG).x)-Math.abs((b.atU-.5)*H.lwl-capCentre(capG).x))[0]||{};
const recBars=recSt.bars||H.capstan.bars;
const vrange=o=>{
const a=o.geometry.attributes.position;
let y0=1e9,y1=-1e9;
for(let i=0;i<a.count;i++){
const yy=a.getY(i);y0=Math.min(y0,yy);y1=Math.max(y1,yy);
}
return[y0,y1];
};
const radAt=(o,yq,tol)=>{
const a=o.geometry.attributes.position;
const off=Math.hypot(o.position.x,o.position.z);
let r=0;
for(let i=0;i<a.count;i++)
if(Math.abs(a.getY(i)-yq)<tol)
r=Math.max(r,Math.hypot(a.getX(i),a.getZ(i)));
return off+r;
};
let head=null,headDia=0;
for(const o of capm){
if(o.geometry.type!=='CylinderGeometry')continue;
const p=o.geometry.parameters;
const dia=2*Math.max(p.radiusTop,p.radiusBottom);
if(p.height<dia/2&&dia>headDia&&
Math.abs(o.rotation.z)<.1){head=o;headDia=dia;}
}
if(!head)say(v.id,'a capstan with no drumhead','no disc atop the barrel');
else{
const headT=head.geometry.parameters.height;
const headUnder=head.position.y-headT/2;
const headTop=head.position.y+headT/2;
let deckRef=1e9;
for(const o of capm){
if(Math.abs(o.rotation.z)>.1)continue;
deckRef=Math.min(deckRef,o.position.y+vrange(o)[0]);
}
const whelps=[],pawls=[];
let bars=0;
for(const o of capm){
if(o===head)continue;
if(Math.abs(o.rotation.z)>.1){bars++;continue;}
const[y0,y1]=vrange(o);
if(o.geometry.type==='BoxGeometry'&&
o.geometry.parameters.height<=.1*headDia&&
o.position.y+y0<deckRef+.1*headDia){pawls.push(o);continue;}
if((o.geometry.type==='BoxGeometry'||
o.geometry.type==='ExtrudeGeometry')&&
(y1-y0)>=.25*headDia)whelps.push(o);
}
if(H.capstan.whelps&&whelps.length!==H.capstan.whelps)
say(v.id,"the capstan off the record's count",
`${whelps.length} whelps drawn, record says ${H.capstan.whelps}`);
if(recBars&&bars!==recBars)
say(v.id,"the capstan off the record's count",
`${bars} bars shipped, record says ${recBars}`);
if(whelps.length){
const tol=.05*headDia;
let baseGap=1e9,headGap=1e9,flare=0;
for(const o of whelps){
const[y0,y1]=vrange(o);
baseGap=Math.min(baseGap,(o.position.y+y0)-deckRef);
headGap=Math.min(headGap,headUnder-(o.position.y+y1));
const rT=radAt(o,y1,tol),rB=radAt(o,y0,tol);
if(rT>0)flare=Math.max(flare,rB/ rT);
}
if(baseGap>.02*headDia||headGap>.02*headDia)
say(v.id,'whelps that touch neither deck nor drumhead',
`gap to deck ${baseGap.toFixed(3)} m, to drumhead `
+`${headGap.toFixed(3)} m — Falconer: drum-head to the deck, both`);
if(flare<1.08)
say(v.id,'whelps with no sweep to enlarge',
`base/neck ${flare.toFixed(2)} — buttresses flare; fig 11 reads `
+'1.15–1.22');
}
if(pawls.length<2)
say(v.id,'a capstan that would recoil through its crew',
`${pawls.length} pawl(s) on deck — Falconer bolts two`);
const Habove=headTop-deckRef;
if(headDia>1.8||Habove/ headDia<.55)
say(v.id,'a capstan nobody built',
`drumhead ${headDia.toFixed(2)} m dia, ${Habove.toFixed(2)} m tall — `
+'over 1.8 m or squatter than 0.55 of its own drum');
}
}
}
{
const wm=[];
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='windlass')wm.push(o);});
if(wm.length&&!H.windlass)
say(v.id,'a machine the record does not carry',
`${wm.length} windlass meshes drawn with no windlass field — this hull's `
+'record is silent, and silence draws nothing');
if(H.windlass&&!wm.length)
say(v.id,'declared but not drawn','windlass');
if(H.windlass&&wm.length){
const R=H.windlass;
const ext=o=>{
const a=o.geometry.attributes.position;
const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
for(let i=0;i<a.count;i++){
const p=[a.getX(i),a.getY(i),a.getZ(i)];
for(let k=0;k<3;k++){
lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k]);
}
}
return[hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]];
};
let bar=null,barLen=0,barDia=0,barK=1;
for(const o of wm){
if(o.geometry.type==='BoxGeometry')continue;
const e=ext(o);
const k=e[0]>e[1]?(e[0]>e[2]?0:2):(e[1]>e[2]?1:2);
const dia=(e[(k+1)%3]+e[(k+2)%3])/2;
if(e[k]>=2.5*dia&&e[k]>barLen){
bar=o;barLen=e[k];barDia=dia;barK=k;
}
}
if(!bar)
say(v.id,'a windlass with no barrel',
'no round timber at least 2.5× its own cross dimension in the group');
else{
const ax=new THREE.Vector3(barK===0?1:0,barK===1?1:0,
barK===2?1:0).applyEuler(bar.rotation);
if(Math.abs(ax.y)>=.1||Math.abs(ax.z)<=.95)
say(v.id,'a windlass stood on end',
`barrel axis (${ax.x.toFixed(2)}, ${ax.y.toFixed(2)}, `
+`${ax.z.toFixed(2)}) — the machine lies athwartships or it is `
+'a capstan wearing the wrong name');
if(R.barrelLenM&&Math.abs(barLen-R.barrelLenM)>.12*R.barrelLenM)
say(v.id,"the windlass off the record's length",
`barrel ${barLen.toFixed(2)} m, record says ${R.barrelLenM}`);
if(R.barrelDiaM&&Math.abs(barDia-R.barrelDiaM)>.15*R.barrelDiaM)
say(v.id,"the windlass off the record's diameter",
`barrel ${barDia.toFixed(2)} m, record says ${R.barrelDiaM}`);
let wgrp=bar;while(wgrp.parent&&wgrp.parent!==g)wgrp=wgrp.parent;
const stationX=wgrp.position.x;
let plank=null;
g.traverse(o=>{const p=tagOf(o);
if(!plank&&o.isMesh&&p&&p.key==='planking')plank=o;});
if(plank){
const a=plank.geometry.attributes.position;
let zmax=0;
for(let i=0;i<a.count;i++)
if(Math.abs(a.getX(i)-stationX)<.6)
zmax=Math.max(zmax,Math.abs(a.getZ(i)));
if(zmax>0&&barLen/2>.95*zmax)
say(v.id,'a windlass through the planking',
`barrel ${barLen.toFixed(2)} m across a deck `
+`${(2 * zmax).toFixed(2)} m wide at its station`);
}
const stands=wm.filter(o=>o.geometry.type==='BoxGeometry'&&
o.geometry.parameters.height>o.geometry.parameters.width);
for(const sg of[1,-1]){
const zEnd=bar.position.z+sg*barLen/2;
if(!stands.some(s=>Math.abs(s.position.z-zEnd)<.35))
say(v.id,'a windlass end carried by nothing',
`barrel end at z ${zEnd.toFixed(2)} with no standard within 0.35 m — `
+'Falconer supports it at the two ends by two frames of wood');
}
if(stands.length){
let deckRef=1e9;
for(const s of stands)
deckRef=Math.min(deckRef,
s.position.y-s.geometry.parameters.height/2);
const over=bar.position.y-deckRef;
if(!(over>=.45&&over<=.90))
say(v.id,'a windlass nobody could heave',
`axis ${over.toFixed(2)} m over the deck — the handspike is levered `
+'by a standing man');
if(barDia>.9)
say(v.id,'a windlass nobody bored',
`barrel ${barDia.toFixed(2)} m thick — no handspike reaches through it`);
if(over-barDia/2<.12)
say(v.id,'a windlass the cable cannot pass under',
`${(over - barDia / 2).toFixed(2)} m under the barrel`);
}
if(R.throughBars){
for(const o of wm){
if(o===bar||o.geometry.type==='BoxGeometry')continue;
const e=ext(o);
const k2=e[0]>e[1]?(e[0]>e[2]?0:2)
:(e[1]>e[2]?1:2);
const d2=(e[(k2+1)%3]+e[(k2+2)%3])/2;
if(e[k2]<1.2||d2>.15||e[k2]<2.5*d2)continue;
const off=Math.hypot(o.position.x-bar.position.x,
o.position.y-bar.position.y);
if(off>.25)
say(v.id,'a bar the record says passes through the drum',
`bar centre ${off.toFixed(2)} m off the axis — the horong's bars `
+'pass clean through, a man at each of the four ends');
}
}
}
}
}
{
const gm=[];
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='grapnel')gm.push(o);});
if(gm.length&&!H.grapnel)
say(v.id,'an anchor the record does not carry',
`${gm.length} grapnel meshes drawn with no grapnel field — this hull's `
+'record is silent, and silence draws nothing');
if(H.grapnel&&!gm.length)
say(v.id,'declared but not drawn','grapnel');
if(H.grapnel&&gm.length){
const R=H.grapnel;
const tips=gm.filter(o=>o.geometry.type==='SphereGeometry');
if(tips.length!==4)
say(v.id,'a grapnel without its four arms',
`${tips.length} arm tips drawn — the record's anchor crosses two pairs`);
if(R.spanM&&tips.length>=2){
const cs=tips.map(o=>o.getWorldPosition(new THREE.Vector3()));
let span=0;
for(let i=0;i<cs.length;i++)
for(let j=i+1;j<cs.length;j++)
span=Math.max(span,cs[i].distanceTo(cs[j]));
if(Math.abs(span-R.spanM)>.10*R.spanM)
say(v.id,"the grapnel off the record's span",
`arms ${span.toFixed(2)} m tip to tip, record says ${R.spanM}`);
}
const bb=new THREE.Box3();
for(const o of gm)if(o.name!=='grap-coil'&&o.name!=='grap-cable')
bb.union(new THREE.Box3().setFromObject(o));
const ug=Math.max(0,Math.min(1,
((bb.min.x+bb.max.x)/2)/(H.lwl||H.loa)+.5));
const rayG=new THREE.Raycaster();
rayG.set(new THREE.Vector3((bb.min.x+bb.max.x)/2,bb.max.y+.5,
(bb.min.z+bb.max.z)/2),
new THREE.Vector3(0,-1,0));
const underG=rayG.intersectObject(g,true).filter(h=>{
const p=tagOf(h.object);
return!(p&&(p.key==='grapnel'||NONBEARING.has(p.key)));});
if(!underG.length)
say(v.id,'an anchor resting on nothing',
`no surface under the assembly at u ${ug.toFixed(2)}`);
else{
const gapG=bb.min.y-underG[0].point.y;
if(gapG>.25)
say(v.id,'an anchor floating over its own deck',
`lowest point ${gapG.toFixed(2)} m above the surface under it at u ${ug.toFixed(2)}`);
if(gapG<-.20)
say(v.id,'an anchor through the planking',
`lowest point ${(-gapG).toFixed(2)} m into the surface under it at u ${ug.toFixed(2)}`);
}
}
}
{
const am=[];
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='stoneAnchor')am.push(o);});
if(am.length&&!H.stoneAnchor)
say(v.id,'an anchor the record does not carry',
`${am.length} stone-anchor meshes drawn with no stoneAnchor field — this `
+"hull's record is silent, and silence draws nothing");
if(H.stoneAnchor&&!am.length)
say(v.id,'declared but not drawn','stoneAnchor');
if(H.stoneAnchor&&am.length){
const R=H.stoneAnchor;
const stones=am.filter(o=>o.name==='st-stone');
if(stones.length!==1)
say(v.id,'a stone anchor without its stone',
`${stones.length} stone bars drawn — the record hangs one`);
else if(R.stoneLenM){
const s=stones[0];
s.updateWorldMatrix(true,false);
const e=s.matrixWorld.elements,gp=s.geometry.parameters;
const lg=Math.max(
Math.hypot(e[0],e[1],e[2])*(gp.width||0),
Math.hypot(e[4],e[5],e[6])*(gp.height||0),
Math.hypot(e[8],e[9],e[10])*(gp.depth||0));
if(Math.abs(lg-R.stoneLenM)>.10*R.stoneLenM)
say(v.id,"the stone off the record's length",
`bar ${lg.toFixed(2)} m, record says ${R.stoneLenM}`);
}
const tips=am.filter(o=>o.geometry.type==='ConeGeometry');
if(tips.length!==2)
say(v.id,'a stone anchor without its two hooks',
`${tips.length} hook points drawn — the text clamps the stone with two`);
if(R.armLenM){
const cheeks=am.filter(o=>o.name==='st-cheek'||o.name==='st-tip');
if(cheeks.length){
const par=cheeks[0].parent;
par.updateWorldMatrix(true,false);
const ax=new THREE.Vector3(0,1,0).transformDirection(par.matrixWorld);
let lo=Infinity,hi=-Infinity;
const c=new THREE.Vector3();
for(const o of cheeks){
o.updateWorldMatrix(true,false);
if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
const b=o.geometry.boundingBox;
for(const cx of[b.min.x,b.max.x])
for(const cy of[b.min.y,b.max.y])
for(const cz of[b.min.z,b.max.z]){
const d=c.set(cx,cy,cz).applyMatrix4(o.matrixWorld).dot(ax);
if(d<lo)lo=d;
if(d>hi)hi=d;
}
}
const run=hi-lo;
if(Math.abs(run-R.armLenM)>.10*R.armLenM)
say(v.id,"the cheek timbers off the record's run",
`arm run ${run.toFixed(2)} m tip to butt — the articulated `
+`마도해역-212 arm measures ${R.armLenM}`);
}
}
const bb=new THREE.Box3();
for(const o of am)if(o.name!=='st-cable')
bb.union(new THREE.Box3().setFromObject(o));
const ua=Math.max(0,Math.min(1,
((bb.min.x+bb.max.x)/2)/(H.lwl||H.loa)+.5));
const rayS=new THREE.Raycaster();
rayS.set(new THREE.Vector3((bb.min.x+bb.max.x)/2,bb.max.y+.5,
(bb.min.z+bb.max.z)/2),
new THREE.Vector3(0,-1,0));
const underS=rayS.intersectObject(g,true).filter(h=>{
const p=tagOf(h.object);
return!(p&&(p.key==='stoneAnchor'||NONBEARING.has(p.key)));});
if(!underS.length)
say(v.id,'an anchor resting on nothing',
`no surface under the assembly at u ${ua.toFixed(2)}`);
else{
const gapS=bb.min.y-underS[0].point.y;
if(gapS>.25)
say(v.id,'an anchor floating over its own deck',
`lowest point ${gapS.toFixed(2)} m above the surface under it at u ${ua.toFixed(2)}`);
if(gapS<-.20)
say(v.id,'an anchor through the planking',
`lowest point ${(-gapS).toFixed(2)} m into the surface under it at u ${ua.toFixed(2)}`);
}
if(!am.some(o=>o.name==='st-cable'))
say(v.id,'a stone anchor with no cable',
"the text's sentence carries wheel, cable and stone together — "
+'nothing drawn holds this anchor to the ship');
}
}
{
const im=[];
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='ironAnchors')im.push(o);});
if(im.length&&!H.ironAnchors)
say(v.id,'an anchor the record does not carry',
`${im.length} iron-anchor meshes drawn with no ironAnchors field — this `
+"hull's record is silent, and silence draws nothing");
if(H.ironAnchors&&!im.length)
say(v.id,'declared but not drawn','ironAnchors');
if(H.ironAnchors&&im.length){
const R=H.ironAnchors;
const want=(R.sheetLenM!==0?1:0)+(R.bowerLenM!==0?2:0)
+(R.sternAtU!=null&&R.sternLenM!==0?2:0);
const rings=im.filter(o=>o.geometry.type==='TorusGeometry');
if(rings.length!==want)
say(v.id,"the anchors off the record's count",
`${rings.length} head rings drawn — the record's drawn set is ${want}`);
const tips=im.filter(o=>o.geometry.type==='ConeGeometry');
if(tips.length!==want*4)
say(v.id,'an iron anchor without its four claws',
`${tips.length} claw points drawn for ${want} anchors — the forging text `
+'makes four claws first');
const grps=[];
g.traverse(o=>{const p=tagOf(o);
if(o.isGroup&&o.name==='ia-grp'&&p&&p.key==='ironAnchors')
grps.push(o);});
const volOf=(o)=>{
o.updateMatrixWorld(true);
const e=o.matrixWorld.elements;
const det=Math.abs(
e[0]*(e[5]*e[10]-e[6]*e[9])
-e[4]*(e[1]*e[10]-e[2]*e[9])
+e[8]*(e[1]*e[6]-e[2]*e[5]));
const pg=o.geometry.parameters;
if(o.geometry.type==='ConeGeometry')
return det*Math.PI*pg.radius*pg.radius*pg.height/3;
if(o.geometry.type==='CylinderGeometry')
return det*Math.PI*pg.height/3
*(pg.radiusTop*pg.radiusTop+pg.radiusTop*pg.radiusBottom
+pg.radiusBottom*pg.radiusBottom);
if(o.geometry.type==='SphereGeometry')
return det*4/3*Math.PI*Math.pow(pg.radius,3);
if(o.geometry.type==='TorusGeometry')
return det*2*Math.PI*Math.PI*pg.radius*pg.tube*pg.tube;
return 0;
};
const per=grps.map(gr=>{
let shk=null,rng=null,crn=null;
const tps=[],mem=[];
gr.traverse(o=>{if(o.isMesh)mem.push(o);
if(o.name==='ia-shank')shk=o;
else if(o.name==='ia-ring')rng=o;
else if(o.name==='ia-crown')crn=o;
else if(o.name==='ia-tip')tps.push(o);});
if(!shk||!rng||!crn)return{len:0,sweep:null,kg:null};
let lo=Infinity,hi=-Infinity;
const ax=new THREE.Vector3(0,1,0).transformDirection(shk.matrixWorld);
for(const o of[shk,rng,crn]){
o.geometry.computeBoundingBox();
o.updateMatrixWorld(true);
const lb2=o.geometry.boundingBox;
for(const yy of[lb2.min.y,lb2.max.y]){
const t=new THREE.Vector3(0,yy,0).applyMatrix4(o.matrixWorld).dot(ax);
if(t<lo)lo=t;if(t>hi)hi=t;
}
}
let mx=null;
const p0=new THREE.Vector3().setFromMatrixPosition(shk.matrixWorld);
for(const t of tps){
t.updateMatrixWorld(true);
const apex=new THREE.Vector3(0,t.geometry.parameters.height/2,0)
.applyMatrix4(t.matrixWorld);
const d=apex.sub(p0);
const rad=d.sub(ax.clone().multiplyScalar(d.dot(ax))).length();
if(mx==null||rad>mx)mx=rad;
}
const kg=7850*mem.reduce((s2,o)=>s2+volOf(o),0);
return{len:hi-lo,sweep:mx,kg};
}).sort((a,b2)=>b2.len-a.len);
const wantLn=[];
if(R.sheetLenM!==0)
wantLn.push({ln:R.sheetLenM||1.86,kg:R.sheetKg||295});
if(R.bowerLenM!==0)
for(let k2=0;k2<2;k2++)
wantLn.push({ln:R.bowerLenM||1.57,kg:R.bowerKg||177});
if(R.sternAtU!=null&&R.sternLenM!==0)
for(let k2=0;k2<2;k2++)
wantLn.push({ln:R.sternLenM||1.57,kg:R.sternKg||177});
wantLn.sort((a,b2)=>b2.ln-a.ln);
for(let i=0;i<Math.min(per.length,wantLn.length);i++){
if(Math.abs(per[i].len-wantLn[i].ln)>.12*wantLn[i].ln)
say(v.id,"an anchor off the record's length",
`crown to ring head ${per[i].len.toFixed(2)} m along the shank's own `
+`axis — the record's full length is ${wantLn[i].ln}`);
if(per[i].sweep!=null
&&Math.abs(per[i].sweep-.339*wantLn[i].ln)
>.12*.339*wantLn[i].ln)
say(v.id,"a claw sweep off the find's proportion",
`claw reach ${per[i].sweep.toFixed(2)} m from the shank's own axis — `
+`the Penglai proportion gives ${(0.339 * wantLn[i].ln).toFixed(2)}`);
if(per[i].kg!=null
&&Math.abs(per[i].kg-wantLn[i].kg)>.12*wantLn[i].kg)
say(v.id,"an anchor off the record's weight",
`${per[i].kg.toFixed(0)} kg of drawn iron integrated from the scene — `
+`the record's weight is ${wantLn[i].kg}`);
}
const rayR=new THREE.Raycaster();
for(const gr of grps){
const bb=new THREE.Box3().setFromObject(gr);
const ui=Math.max(0,Math.min(1,
((bb.min.x+bb.max.x)/2)/(H.lwl||H.loa)+.5));
rayR.set(new THREE.Vector3((bb.min.x+bb.max.x)/2,bb.max.y+.5,
(bb.min.z+bb.max.z)/2),
new THREE.Vector3(0,-1,0));
const under=rayR.intersectObject(g,true).filter(h=>{
const p=tagOf(h.object);
return!(p&&(p.key==='ironAnchors'||NONBEARING.has(p.key)));});
if(!under.length){
say(v.id,'an anchor resting on nothing',
`no surface under the assembly at u ${ui.toFixed(2)}`);
continue;
}
const gap=bb.min.y-under[0].point.y;
if(gap>.25)
say(v.id,'an anchor floating over its own deck',
`lowest point ${gap.toFixed(2)} m above the surface under it at u ${ui.toFixed(2)}`);
if(gap<-.20)
say(v.id,'an anchor through the planking',
`lowest point ${(-gap).toFixed(2)} m into the surface under it at u ${ui.toFixed(2)}`);
}
const cables=im.filter(o=>o.name==='ia-cable');
if(cables.length!==want)
say(v.id,'an iron anchor with no cable',
`${cables.length} cables for ${want} anchors — the 舟車 sentence gives `
+'every anchor its cable');
}
}
{
const wm=[];
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='woodAnchor')wm.push(o);});
if(wm.length&&!H.woodAnchor)
say(v.id,'an anchor the record does not carry',
`${wm.length} wooden-anchor meshes drawn with no woodAnchor field — this `
+"hull's record is silent, and silence draws nothing");
if(H.woodAnchor&&!wm.length)
say(v.id,'declared but not drawn','woodAnchor');
if(H.woodAnchor&&wm.length){
const R=H.woodAnchor;
const tips=wm.filter(o=>o.geometry.type==='ConeGeometry');
const wantArms=R.arms||2;
if(tips.length!==wantArms)
say(v.id,'a wooden anchor off its arm count',
`${tips.length} hook points drawn — `+(R.arms
?`the record hangs ${R.arms}`
:"the form study's stock anchor carries 2 (그림 16/17)"));
const stones=wm.filter(o=>o.name==='wa-stone');
if(stones.length!==1)
say(v.id,'a wooden anchor without its stone',
`${stones.length} anchor-stones drawn — the record lashes one on, and `
+'an oak frame without it will not sink');
else if(R.stoneLenM){
const sg2=stones[0];
sg2.geometry.computeBoundingBox();
sg2.updateMatrixWorld(true);
const lb=sg2.geometry.boundingBox,me=sg2.matrixWorld.elements;
const scl=[Math.hypot(me[0],me[1],me[2]),
Math.hypot(me[4],me[5],me[6]),
Math.hypot(me[8],me[9],me[10])];
const ext=[(lb.max.x-lb.min.x)*scl[0],
(lb.max.y-lb.min.y)*scl[1],
(lb.max.z-lb.min.z)*scl[2]].sort((a,b2)=>b2-a);
if(Math.abs(ext[0]-R.stoneLenM)>.10*R.stoneLenM)
say(v.id,"the stone off the record's length",
`stone ${ext[0].toFixed(2)} m through the stow transform, `
+`record says ${R.stoneLenM}`);
}
const shk=wm.find(o=>o.name==='wa-shank');
if(shk){
shk.updateMatrixWorld(true);
shk.geometry.computeBoundingBox();
const gbS=shk.geometry.boundingBox,meS=shk.matrixWorld.elements;
const sclSY=Math.hypot(meS[4],meS[5],meS[6]);
const lenS=(gbS.max.y-gbS.min.y)*sclSY;
const wantS=R.shankM||(R.stoneLenM||2.0)/.51;
if(Math.abs(lenS-wantS)>.12*wantS)
say(v.id,"a shank off its stone's proportion",
`shank ${lenS.toFixed(2)} m drawn — the figure's stone/shank 0.51 `
+`puts ${wantS.toFixed(2)} m on this stone, the long shank the `
+"form study explains by oak's buoyancy");
}
if(shk){
const WSPLAY=.38,WSPLAY_TOL=.12;
const axSh=new THREE.Vector3(0,1,0).transformDirection(shk.matrixWorld);
let worstA=null;
for(const o of wm){
if(o.name!=='wa-arm')continue;
o.updateMatrixWorld(true);
const axA=new THREE.Vector3(0,1,0).transformDirection(o.matrixWorld);
const angA=Math.acos(Math.min(1,Math.abs(axA.dot(axSh))));
if(worstA===null
||Math.abs(angA-WSPLAY)>Math.abs(worstA-WSPLAY))worstA=angA;
}
if(worstA!==null&&Math.abs(worstA-WSPLAY)>WSPLAY_TOL)
say(v.id,"arms off the plates' splay",
`an arm timber at ${worstA.toFixed(2)} rad off the shank — the form `
+"study's plates splay 0.38±0.12 (six limb chords, 그림 16/17 "
+"and the institute's own figure)");
}
{
const ARM_LEN=1.90,ARM_SEC=.196;
const secW=1.1*(R.armSecM||ARM_SEC);
const lenW=R.armM?null:ARM_LEN-secW;
let worstL=null,worstD=null;
for(const o of wm){
if(o.name!=='wa-arm')continue;
o.updateMatrixWorld(true);
o.geometry.computeBoundingBox();
const gbA=o.geometry.boundingBox,meA=o.matrixWorld.elements;
const sA=[Math.hypot(meA[0],meA[1],meA[2]),
Math.hypot(meA[4],meA[5],meA[6]),
Math.hypot(meA[8],meA[9],meA[10])];
const lenA=(gbA.max.y-gbA.min.y)*sA[1];
const diaA=Math.max((gbA.max.x-gbA.min.x)*sA[0],
(gbA.max.z-gbA.min.z)*sA[2]);
if(lenW&&(worstL===null
||Math.abs(lenA-lenW)>Math.abs(worstL-lenW)))worstL=lenA;
if(worstD===null
||Math.abs(diaA-secW)>Math.abs(worstD-secW))worstD=diaA;
}
if(lenW&&worstL!==null&&Math.abs(worstL-lenW)>.12*lenW)
say(v.id,"an arm timber off its record's length",
`an arm timber runs ${worstL.toFixed(2)} m — 진도-641, the one `
+'arm published with dimensions, is 1.90 m root to point '
+`(Myeongnyang Ⅰ 2015, p. 467), ${lenW.toFixed(2)} m of it the `
+'timber once the point\'s cone takes its reach');
if(worstD!==null&&Math.abs(worstD-secW)>.12*secW)
say(v.id,"an arm timber off its record's section",
`an arm timber ${worstD.toFixed(2)} m through — 진도-641's `
+`section is 19.6 cm, ${secW.toFixed(2)} m at the builder's `
+'own taper');
}
if(shk&&stones.length===1&&tips.length){
shk.updateMatrixWorld(true);
shk.geometry.computeBoundingBox();
const gbS=shk.geometry.boundingBox,meS=shk.matrixWorld.elements;
const sclSY=Math.hypot(meS[4],meS[5],meS[6]);
const lenS=(gbS.max.y-gbS.min.y)*sclSY;
const axS2=new THREE.Vector3(0,1,0).transformDirection(shk.matrixWorld);
const cS2=new THREE.Box3().setFromObject(shk).getCenter(new THREE.Vector3());
const cT2=new THREE.Vector3();
for(const t of tips)
cT2.add(new THREE.Box3().setFromObject(t).getCenter(new THREE.Vector3()));
cT2.multiplyScalar(1/ tips.length);
const eA=cS2.clone().addScaledVector(axS2,lenS/2);
const eB=cS2.clone().addScaledVector(axS2,-lenS/2);
const foot=(eA.distanceTo(cT2)<eB.distanceTo(cT2))?eA:eB;
const head2=(foot===eA)?eB:eA;
const axUp=head2.clone().sub(foot).normalize();
const cSt2=new THREE.Box3().setFromObject(stones[0])
.getCenter(new THREE.Vector3());
const fracW=cSt2.clone().sub(foot).dot(axUp)/ lenS;
if(Math.abs(fracW-.55)>.12)
say(v.id,'the stone off its shank station',
`stone centre at ${fracW.toFixed(2)} of the shank above the foot — `
+"the record's reconstruction lashes it at the middle, 0.55±0.12");
const ROPE=new Set(['wa-seize','wa-band','wa-whip','wa-cable']);
const HEAD_SPAN=.75;
for(const o of wm){
if(o===shk||o===stones[0]||ROPE.has(o.name))continue;
const fo=new THREE.Box3().setFromObject(o)
.getCenter(new THREE.Vector3()).sub(foot).dot(axUp)/ lenS;
if(fo>HEAD_SPAN)
say(v.id,'a stock at the cable end',
`'${o.name}' crosses the shank at ${fo.toFixed(2)} above the `
+'foot — the stone is this anchor\'s 닻장, and the traditional '
+"wooden stock sat at the arms' height, never at the cable end "
+'(Hong 2013)');
}
}
const bbW=new THREE.Box3();
for(const o of wm)if(o.name!=='wa-cable')
bbW.union(new THREE.Box3().setFromObject(o));
const uw=Math.max(0,Math.min(1,
((bbW.min.x+bbW.max.x)/2)/(H.lwl||H.loa)+.5));
const rayW=new THREE.Raycaster();
rayW.set(new THREE.Vector3((bbW.min.x+bbW.max.x)/2,bbW.max.y+.5,
(bbW.min.z+bbW.max.z)/2),
new THREE.Vector3(0,-1,0));
const underW=rayW.intersectObject(g,true).filter(h=>{
const p=tagOf(h.object);
return!(p&&(p.key==='woodAnchor'||NONBEARING.has(p.key)));});
if(!underW.length)
say(v.id,'an anchor resting on nothing',
`no surface under the assembly at u ${uw.toFixed(2)}`);
else{
const gapW=bbW.min.y-underW[0].point.y;
if(gapW>.25)
say(v.id,'an anchor floating over its own deck',
`lowest point ${gapW.toFixed(2)} m above the surface under it at u ${uw.toFixed(2)}`);
if(gapW<-.20)
say(v.id,'an anchor through the planking',
`lowest point ${(-gapW).toFixed(2)} m into the surface under it at u ${uw.toFixed(2)}`);
}
if(!wm.some(o=>o.name==='wa-cable'))
say(v.id,'a wooden anchor with no cable',
'the horong turns this anchor\'s cable — nothing drawn holds it to the ship');
}
}
{
const ym=[];
g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='yotsumeAnchor')ym.push(o);});
if(ym.length&&!H.yotsumeAnchor)
say(v.id,'an anchor the record does not carry',
`${ym.length} yotsume-anchor meshes drawn with no yotsumeAnchor field — `
+"this hull's record is silent, and silence draws nothing");
if(H.yotsumeAnchor&&!ym.length)
say(v.id,'declared but not drawn','yotsumeAnchor');
if(H.yotsumeAnchor&&ym.length){
const R=H.yotsumeAnchor;
const tips=ym.filter(o=>o.geometry.type==='ConeGeometry');
if(tips.length!==4)
say(v.id,'a four-claw anchor off its claw count',
`${tips.length} fluke tips drawn — the name itself says four`);
const tori=ym.filter(o=>o.geometry.type==='TorusGeometry');
if(tori.length!==2)
say(v.id,'a yotsume off its rings',
`${tori.length} ring tori drawn — the head ring carries the free ring `
+'the cable bends to: exactly two');
const lenR=R.lenM||2.0;
let lo=Infinity,hi=-Infinity;
const shks=ym.filter(o=>o.name==='ya-shank');
const rng=ym.find(o=>o.name==='ya-ring');
if(shks.length&&rng){
const ax=new THREE.Vector3(0,1,0).transformDirection(shks[0].matrixWorld);
for(const o of[...shks,rng]){
o.geometry.computeBoundingBox();
o.updateMatrixWorld(true);
const lb2=o.geometry.boundingBox;
for(const yy of[lb2.min.y,lb2.max.y]){
const p2=new THREE.Vector3(0,yy,0).applyMatrix4(o.matrixWorld);
const t=p2.dot(ax);
if(t<lo)lo=t;if(t>hi)hi=t;
}
}
const drawnLen=hi-lo;
if(Math.abs(drawnLen-lenR)>.12*lenR)
say(v.id,"a yotsume off the record's length",
`crown to ring head ${drawnLen.toFixed(2)} m along the shank's own `
+`axis — the record says ${lenR}`);
const kgR=R.kg||Math.round(335*Math.pow(lenR/2.8,3));
let vSum=0;
for(const o of ym){
if(o.name==='ya-cable'||o.name==='ya-coil')continue;
o.updateMatrixWorld(true);
const e=o.matrixWorld.elements;
const det=Math.abs(
e[0]*(e[5]*e[10]-e[6]*e[9])
-e[4]*(e[1]*e[10]-e[2]*e[9])
+e[8]*(e[1]*e[6]-e[2]*e[5]));
const pg=o.geometry.parameters;
if(o.geometry.type==='CylinderGeometry'){
const f=(pg.radialSegments===4)?2:Math.PI;
vSum+=det*f*pg.height/3
*(pg.radiusTop*pg.radiusTop+pg.radiusTop*pg.radiusBottom
+pg.radiusBottom*pg.radiusBottom);
}else if(o.geometry.type==='ConeGeometry'){
const f=(pg.radialSegments===4)?2:Math.PI;
vSum+=det*f*pg.radius*pg.radius*pg.height/3;
}else if(o.geometry.type==='TorusGeometry'){
vSum+=det*2*Math.PI*Math.PI*pg.radius*pg.tube*pg.tube;
}
}
const kgD=7850*vSum;
if(Math.abs(kgD-kgR)>.12*kgR)
say(v.id,"a yotsume off the record's weight",
`${kgD.toFixed(0)} kg of drawn iron integrated from the scene — `
+`the record's weight is ${kgR}`);
const YS={rw:.0491,rt:.0764,mw:.0214,mt:.0303};
let loE=null,hiE=null;
for(const o of shks){
if(o.geometry.type!=='CylinderGeometry')continue;
const pg2=o.geometry.parameters;
const eW=o.matrixWorld.elements;
const sx=Math.hypot(eW[0],eW[1],eW[2]);
const sz=Math.hypot(eW[8],eW[9],eW[10]);
for(const[sgn,rad]of[[-1,pg2.radiusBottom],[1,pg2.radiusTop]]){
const p3=new THREE.Vector3(0,sgn*pg2.height/2,0)
.applyMatrix4(o.matrixWorld);
const end={t:p3.dot(ax),
sec:[rad*Math.SQRT2*sz,rad*Math.SQRT2*sx]};
if(!loE||end.t<loE.t)loE=end;
if(!hiE||end.t>hiE.t)hiE=end;
}
}
if(loE&&hiE){
const badS=[];
const chkS=(sec,fw,ft,where)=>{
const a=Math.min(sec[0],sec[1]),b=Math.max(sec[0],sec[1]);
const ra=fw*lenR,rb=ft*lenR;
if(Math.abs(a-ra)>.12*ra||Math.abs(b-rb)>.12*rb)
badS.push(`${where} ${(a * 100).toFixed(1)}×${(b * 100).toFixed(1)} cm `
+`drawn against the station's ${(ra * 100).toFixed(1)}×${(rb * 100).toFixed(1)}`);
};
chkS(loE.sec,YS.rw,YS.rt,'crown');
chkS(hiE.sec,YS.mw,YS.mt,'head');
if(badS.length)
say(v.id,'a shank off its calipered stations',badS.join('; '));
}
}
const bbY=new THREE.Box3();
for(const o of ym)if(o.name!=='ya-cable'&&o.name!=='ya-coil')
bbY.union(new THREE.Box3().setFromObject(o));
const uy=Math.max(0,Math.min(1,
((bbY.min.x+bbY.max.x)/2)/(H.lwl||H.loa)+.5));
const rayY=new THREE.Raycaster();
rayY.set(new THREE.Vector3((bbY.min.x+bbY.max.x)/2,bbY.max.y+.5,
(bbY.min.z+bbY.max.z)/2),
new THREE.Vector3(0,-1,0));
const underY=rayY.intersectObject(g,true).filter(h=>{
const p=tagOf(h.object);
return!(p&&(p.key==='yotsumeAnchor'||NONBEARING.has(p.key)));});
if(!underY.length)
say(v.id,'an anchor resting on nothing',
`no surface under the assembly at u ${uy.toFixed(2)}`);
else{
const gapY=bbY.min.y-underY[0].point.y;
if(gapY>.25)
say(v.id,'an anchor floating over its own deck',
`lowest point ${gapY.toFixed(2)} m above the surface under it at u ${uy.toFixed(2)}`);
if(gapY<-.20)
say(v.id,'an anchor through the planking',
`lowest point ${(-gapY).toFixed(2)} m into the surface under it at u ${uy.toFixed(2)}`);
}
if(!ym.some(o=>o.name==='ya-cable'))
say(v.id,'a yotsume with no cable',
'nothing drawn holds this anchor to the ship');
else if(!ym.some(o=>o.name==='ya-coil'))
say(v.id,'a cable with no coil',
'no machine and no belay is attested — the cable is flaked beside the '
+'head, and a cable ending in air is a part attached to nothing');
}
}
if(H.screws){
if(!part.screw)say(v.id,'declared but not drawn','screws');
else if(part.screw.y[1]>0)
say(v.id,'screws out of the water',`top at ${part.screw.y[1].toFixed(1)} m`);
}
if(H.build&&typeof TRADITION!=='undefined'&&!TRADITION[H.build])
say(v.id,'build tradition unknown',
`build: '${H.build}' names no entry in the tradition table`);
const gaffMasts=(H.masts||[]).filter(mk=>mk.rig==='gaff');
if(!H.funnels&&gaffMasts.length>=2&&
gaffMasts.length===(H.masts||[]).length){
const booms=[];
g.traverse(o=>{if(o.isMesh&&o.userData.part&&
o.userData.part.name==='Boom'){
const bbx=new THREE.Box3().setFromObject(o);
booms.push({cx:(bbx.min.x+bbx.max.x)/2,len:Math.hypot(bbx.max.x-bbx.min.x,bbx.max.y-bbx.min.y)});
}});
if(booms.length>=2){
booms.sort((a,b)=>a.cx-b.cx);
const aft=booms[booms.length-1];
const longestFwd=Math.max(...booms.slice(0,-1).map(b=>b.len));
if(aft.len<longestFwd*.9)
say(v.id,'spanker boom collapsed',
`aftermost boom ${aft.len.toFixed(1)} m against ${longestFwd.toFixed(1)} m `+
'forward of it — the one boom with nothing abaft it to hit');
}
}
(()=>{
const masts=H.masts||[];
const mk=masts[masts.length-1];
if(!mk||!(mk.rig==='gaff'||(mk.rig==='square'&&mk.spanker)))return;
const L=H.lwl,mastX=(mk.at-.5)*L;
let funnelAbaft=false;
g.traverse(o=>{if(o.isMesh&&o.userData.part&&
o.userData.part.key==='funnel'){
const bbx=new THREE.Box3().setFromObject(o);
if((bbx.min.x+bbx.max.x)/2>mastX)funnelAbaft=true;
}});
if(funnelAbaft)return;
const lower=lowerOf(mk);
const want=Math.max(lower*.16,
Math.min(lower*.62,(1.04-mk.at)*L*1.6));
const booms=[];
g.traverse(o=>{if(o.isMesh&&o.userData.part&&
o.userData.part.name==='Boom'){
const bbx=new THREE.Box3().setFromObject(o);
booms.push({cx:(bbx.min.x+bbx.max.x)/2,len:Math.hypot(bbx.max.x-bbx.min.x,bbx.max.y-bbx.min.y)});
}});
if(!booms.length)return;
booms.sort((a,b)=>a.cx-b.cx);
const aft=booms[booms.length-1];
if(aft.cx<mastX-L*.02)return;
if(aft.len<want*.93||aft.len>want*1.15)
say(v.id,'open boom off its sail plan',
`aftermost boom ${aft.len.toFixed(1)} m against an entitlement of `+
`${want.toFixed(1)} m with nothing drawn abaft the mast`);
})();
if(H.headsails&&(H.masts||[]).length){
const fmx=(H.masts[0].at-.5)*H.lwl;
let jibs=0;
g.traverse(o=>{if(o.isMesh&&o.userData.kind==='tri'&&
o.userData.part&&o.userData.part.key==='sail'){
const bbx=new THREE.Box3().setFromObject(o,true);
if(bbx.max.x<fmx+H.lwl*.03)jibs++;
}});
if(jibs!==H.headsails)
say(v.id,'headsail suit miscounted',
`${H.headsails} in the record, ${jibs} drawn forward of the foremast`);
}
for(const mk of(H.masts||[])){
if(mk.rig!=='gaff'||!mk.topsail)continue;
const mx=(mk.at-.5)*H.lwl;
const HSt=SHIPS_HULL.hullSurface(H);
const lower=lowerOf(mk);
const floorY=HSt.deck(mk.at)+lower*.75;
const rakeR=(mk.rake||0)*Math.PI/180,deckY=HSt.deck(mk.at);
let found=0;
g.traverse(o=>{if(o.isMesh&&o.userData.part&&o.userData.part.key==='sail'){
const bbx=new THREE.Box3().setFromObject(o);
const ax=mx+Math.sin(rakeR)*(bbx.min.y-deckY);
if(bbx.min.y>floorY&&bbx.min.x<ax+1.0&&bbx.max.x>ax-1.0)found++;
}});
if(!found)
say(v.id,'topsail not set',
`mast at u=${mk.at} declares a topsail and no canvas stands above `+
`${floorY.toFixed(0)} m at its station`);
}
for(const mk of(H.masts||[])){
if(!(mk.sail&&mk.sail.areaM2)||mk.rig!=='square'||mk.only!==1)continue;
const want=mk.sail.areaM2+(mk.sail.bonnetsM2||[]).reduce((a,b)=>a+b,0);
const mx=(mk.at-.5)*H.lwl;
let yardLen=0,sailH=0;
g.traverse(o=>{if(!o.isMesh||!o.userData.part)return;
const k=o.userData.part.key;
if(k!=='yard'&&k!=='sail')return;
const bbx=new THREE.Box3().setFromObject(o);
if(Math.abs((bbx.min.x+bbx.max.x)/2-mx)>H.lwl*.12)return;
if(k==='yard')yardLen=Math.max(yardLen,Math.hypot(bbx.max.x-bbx.min.x,bbx.max.z-bbx.min.z));
else sailH=Math.max(sailH,bbx.max.y-bbx.min.y);
});
if(!yardLen||!sailH)
say(v.id,'attested sail not set',`yard ${yardLen.toFixed(1)} m, sail depth ${sailH.toFixed(1)} m at u=${mk.at}`);
else{
const built=yardLen*.96*sailH;
if(Math.abs(built-want)>want*.10)
say(v.id,'a sail off its attested area',
`${(yardLen * 0.96).toFixed(1)} x ${sailH.toFixed(1)} m = ${built.toFixed(0)} m² built `+
`against ${want} m² on the record (${mk.sail.areaM2} + bonnets) at u=${mk.at}`);
}
}
(H.masts||[]).forEach((mk,i)=>{
if(mk.rig!=='square')return;
const spec=mk.top&&mk.top.form==='basket'?mk.top:null;
const mx=(mk.at-.5)*H.lwl,win=H.lwl*.12;
const near=b=>Math.abs((b.min.x+b.max.x)/2-mx)<win;
const baskets=[],crosses=[];
let truck=-1e9;
g.traverse(o=>{
const p=o.userData&&o.userData.part;
if(!p)return;
if(!o.isMesh&&p.key==='top'&&p.name==='Basket top'){
const b=new THREE.Box3().setFromObject(o);if(near(b))baskets.push(b);
}else if(!o.isMesh&&p.key==='cross'){
const b=new THREE.Box3().setFromObject(o);if(near(b))crosses.push(b);
}else if(o.isMesh&&p.key==='mast'){
const b=new THREE.Box3().setFromObject(o);if(near(b))truck=Math.max(truck,b.max.y);
}
});
if(spec){
if(!baskets.length)
say(v.id,'declared but not drawn',`the basket top on mast ${i} (top.form 'basket' at u=${mk.at})`);
else{
const b=baskets[0],w=b.max.z-b.min.z;
if(Math.abs(w-spec.rimDiaM)>spec.rimDiaM*.10)
say(v.id,'a basket top off its attested breadth',
`${w.toFixed(2)} m across against ${spec.rimDiaM} m on the record, mast ${i}`);
const pole=spec.poleAboveRimM!==undefined?spec.poleAboveRimM:.55;
const wantFloor=truck-pole-spec.heightM;
if(truck>-1e8&&Math.abs(b.min.y-wantFloor)>.3)
say(v.id,'a basket top adrift on the mast',
`floor at ${b.min.y.toFixed(2)} m against ${wantFloor.toFixed(2)} `+
`(truck ${truck.toFixed(2)} less ${pole} m of pole less ${spec.heightM} m of basket), mast ${i}`);
if(baskets.length>1)
say(v.id,'two baskets on one masthead',`${baskets.length} basket tops at u=${mk.at}`);
}
if(spec.cross&&!crosses.length)
say(v.id,'declared but not drawn',`the cross at the truck of mast ${i}`);
if(spec.cross&&crosses.length&&truck>-1e8&&Math.abs(crosses[0].min.y-truck)>.3)
say(v.id,'a cross adrift of the truck',
`cross foot at ${crosses[0].min.y.toFixed(2)} m, truck at ${truck.toFixed(2)} m, mast ${i}`);
}else if(baskets.length)
say(v.id,'a basket top nobody attested',
`${baskets.length} basket top(s) at u=${mk.at} on a record without top.form 'basket'`);
if(!(spec&&spec.cross)&&crosses.length)
say(v.id,'a cross nobody attested',
`${crosses.length} cross group(s) at u=${mk.at} on a record without top.cross`);
});
(H.masts||[]).forEach((mk,i)=>{
if(mk.rig!=='square')return;
const F=mk.shroudFixing&&mk.shroudFixing.stationsFromHeelM?mk.shroudFixing:null;
const wales=[];
g.traverse(o=>{const p=o.userData&&o.userData.part;
if(p&&!o.isMesh&&p.key==='channelWale')wales.push(o);});
if(!F){
if(wales.length)say(v.id,'a channel wale nobody attested',
`${wales.length} channel-wale group(s) on a record without mast.shroudFixing`);
return;
}
if(wales.length!==2){
say(v.id,'declared but not drawn',`the channel wale the shrouds of mast ${i} set up in (${wales.length} of 2 sides drawn)`);
return;
}
const wv=o=>{
const a=o.geometry.attributes.position,out=[],vv=new THREE.Vector3();
o.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
for(let k=0;k<a.count;k++){vv.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push([vv.x,vv.y,vv.z]);}
return out;
};
let post=null;
g.traverse(o=>{if(!post&&o.isMesh&&(o.name==='Sternpost'||(o.userData.part&&o.userData.part.name==='Sternpost')))post=o;});
if(!post){say(v.id,'a channel wale with no heel to measure from','no Sternpost mesh');return;}
const pv=wv(post);let yMin=1e9,heelX=-1e9;
for(const q of pv)yMin=Math.min(yMin,q[1]);
for(const q of pv)if(q[1]<yMin+.15)heelX=Math.max(heelX,q[0]);
heelX-=((v.hull.sternpost&&v.hull.sternpost.form==='straight'&&v.hull.sternpost.footAbaftStationDatumM)||0);
const want=F.stationsFromHeelM.slice().sort((a,b)=>a-b);
for(const w of wales){
const st=[];w.traverse(o=>{if(o.isMesh&&o.name==='channel-wale-stanchion')st.push(new THREE.Box3().setFromObject(o));});
if(st.length!==want.length)
say(v.id,'shroud stanchions miscounted',`${st.length} drawn on the ${w.userData.part.name.toLowerCase()}, the plate draws ${want.length}`);
const got=st.map(b=>heelX-(b.min.x+b.max.x)/2).sort((a,b)=>a-b);
for(let k=0;k<Math.min(got.length,want.length);k++)
if(Math.abs(got[k]-want[k])>.3)
say(v.id,"a shroud stanchion off the plate's station",
`${got[k].toFixed(2)} m forward of the heel against ${want[k]} on the ${w.userData.part.name.toLowerCase()}, mast ${i}`);
}
const xLo=heelX-Math.max(...want)-.4,xHi=heelX-Math.min(...want)+.4;
let feet=0,astray=0,firstX=0;
g.traverse(o=>{
const p=o.userData&&o.userData.part;
if(!(o.isMesh&&p&&p.key==='shroud'&&p.name==='Shrouds'))return;
const pts=wv(o);let lo=1e9;for(const q of pts)lo=Math.min(lo,q[1]);
for(const q of pts)if(q[1]<lo+.5){feet++;if(q[0]<xLo||q[0]>xHi){astray++;if(astray===1)firstX=q[0];}}
});
if(feet&&astray)
say(v.id,'shrouds set up off their attested station',
`${astray} of ${feet} lower-end vertices outside the channel wale's span x ${xLo.toFixed(2)}–${xHi.toFixed(2)} (first at x ${firstX.toFixed(2)}; the mast stands at x ${((mk.at - 0.5) * H.lwl).toFixed(2)}), mast ${i}`);
});
if(H.deckhouses&&H.deckhouses.length){
const HSd=SHIPS_HULL.hullSurface(H);
const houses=[];
g.updateMatrixWorld(true);
g.traverse(o=>{if(o.isGroup&&o.userData.part&&
o.userData.part.key==='deckhouse')
houses.push(new THREE.Box3().setFromObject(o));});
if(houses.length!==H.deckhouses.length)
say(v.id,'deckhouses miscounted',
`${H.deckhouses.length} in the record, ${houses.length} drawn`);
for(const hbx of houses){
const uu=Math.max(.001,Math.min(.999,.5+((hbx.min.x+hbx.max.x)/2)/ H.lwl));
const d=HSd.deck(uu);
if(hbx.min.y>d+.3||hbx.max.y<d+1.0)
say(v.id,'deckhouse off the deck',
`house spans ${hbx.min.y.toFixed(1)}–${hbx.max.y.toFixed(1)} m, deck there ${d.toFixed(1)} m`);
const half=Math.abs(SHIPS_HULL.surfacePoint(H,HSd,uu,1.0)[2]);
if(Math.max(-hbx.min.z,hbx.max.z)>half+.4)
say(v.id,'deckhouse over the side',
`reaches ${Math.max(-hbx.min.z, hbx.max.z).toFixed(1)} m off centre, hull side ${half.toFixed(1)} m`);
}
}
if(H.helmAt!==undefined){
if(!part.helm)say(v.id,'declared but not drawn','the wheel');
else{
const HSw=SHIPS_HULL.hullSurface(H);
if(Math.abs(part.helm.y[0]-HSw.deck(H.helmAt))>1.2)
say(v.id,'wheel stands on nothing',
`base at ${part.helm.y[0].toFixed(1)} m, deck there ${HSw.deck(H.helmAt).toFixed(1)} m`);
}
}
if(H.head){
if(!H.headProvenance)
say(v.id,'a head with no provenance',
`hull.head ${H.head} declared, hull.headProvenance absent — a knee, ${H.head >= 2 ? 'two rails' : 'a rail'} a side and gammoning drawn on no stated ground`);
if(!part.head)say(v.id,'declared but not drawn','the head');
}else if(part.head){
say(v.id,'a head the record denies',
`${part.head.n} head mesh(es) drawn, x ${part.head.x[0].toFixed(1)}..${part.head.x[1].toFixed(1)} m; hull.head ${H.head === undefined ? 'absent' : H.head}`);
}
{
const AP=H.aftPlatform;
const pm=[];g.traverse(o=>{const p=tagOf(o);if(o.isMesh&&p&&p.name==='Compass platform')pm.push(o);});
if(AP&&AP.u!=null){
if(!AP.provenance)
say(v.id,'a platform with no provenance',
`hull.aftPlatform at u ${AP.u} declared, aftPlatform.provenance absent — a lattice tower and a box drawn aft on no stated ground`);
if(!pm.length)say(v.id,'declared but not drawn','the aft platform');
else{
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
const wv=o=>{const a=o.geometry.attributes.position,out=[],vv=new THREE.Vector3();
o.updateMatrixWorld(true);
for(let i=0;i<a.count;i++){vv.set(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push([vv.x,vv.y,vv.z]);}
return out;};
const all=[].concat(...pm.map(wv));
let y0=1e9,y1=-1e9,xs=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
for(const q of all){y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);xs+=q[0];x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[2]);z1=Math.max(z1,q[2]);}
xs/=all.length;
const xRec=(AP.u-.5)*H.lwl;
if(Math.abs(xs-xRec)>1.5)
say(v.id,'a platform off its station',
`Compass platform centred at x ${xs.toFixed(1)} m; the record's u ${AP.u} is x ${xRec.toFixed(1)} (${Math.abs(xs - xRec).toFixed(1)} m off, 1.5 allowed)`);
const boxH=AP.boxHM||1.0,floorTop=y1-boxH;
const dm=[];g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='deck'&&!/Waterplane|Gunwale|log/i.test(p.name||''))dm.push(o);});
const dv=[].concat(...dm.map(wv));
let e=1e9,best=.5;for(const q of dv){const d=Math.abs(q[0]-xs);
if(d<best-1e-6){best=d;e=q[1];}else if(d<=best+1e-6)e=Math.min(e,q[1]);}
if(e<1e8&&Math.abs(floorTop-(e+(AP.floorM||3.0)))>.3)
say(v.id,'a platform floor off the record\'s height',
`floor top ${floorTop.toFixed(2)} m, ${(floorTop - e).toFixed(2)} over the deck's edge ${e.toFixed(2)} at x ${xs.toFixed(1)}; the record says ${AP.floorM} (0.3 allowed)`);
const pb=new THREE.Box3(new THREE.Vector3(x0,y0,z0),new THREE.Vector3(x1,y1,z1));
g.traverse(o=>{const p=tagOf(o);if(!(o.isMesh&&p&&p.name==='Boom'))return;
if(o.userData.gaffBoom)return;
const w=wv(o);if(!w.length)return;
const bb=new THREE.Box3();for(const q of w)bb.expandByPoint(new THREE.Vector3(q[0],q[1],q[2]));
if(bb.intersectsBox(pb))
say(v.id,'a boom through the platform',
`a Boom spans y ${bb.min.y.toFixed(2)}..${bb.max.y.toFixed(2)} over x ${bb.min.x.toFixed(1)}..${bb.max.x.toFixed(1)}; the Compass platform stands y ${y0.toFixed(2)}..${y1.toFixed(2)} at x ${x0.toFixed(1)}..${x1.toFixed(1)}`);});
}
}else if(pm.length){
say(v.id,'a platform the record does not declare',`${pm.length} Compass platform mesh(es) drawn; hull.aftPlatform absent`);
}
}
const boomRead=(G,STATE)=>{
const SB=STATE==='furled'?' (furled build)':'';
const inv=new THREE.Matrix4().copy(G.matrixWorld).invert();
const pts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const axisOf=P=>{
const c=new THREE.Vector3();for(const q of P)c.add(q);c.divideScalar(P.length);
let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;
for(const q of P){const dx=q.x-c.x,dy=q.y-c.y,dz=q.z-c.z;
xx+=dx*dx;xy+=dx*dy;xz+=dx*dz;yy+=dy*dy;yz+=dy*dz;zz+=dz*dz;}
const d=new THREE.Vector3(1,0,0);
for(let it=0;it<60;it++)
d.set(xx*d.x+xy*d.y+xz*d.z,xy*d.x+yy*d.y+yz*d.z,xz*d.x+yz*d.y+zz*d.z).normalize();
if(d.x<0)d.negate();
let tMin=1e9,tMax=-1e9,rMax=0;
for(const q of P){const t=(q.x-c.x)*d.x+(q.y-c.y)*d.y+(q.z-c.z)*d.z;tMin=Math.min(tMin,t);tMax=Math.max(tMax,t);
rMax=Math.max(rMax,Math.abs(q.z-c.z));}
return{foot:c.clone().addScaledVector(d,tMin),head:c.clone().addScaledVector(d,tMax),dir:d,r:rMax};
};
const booms=[],lifts=[],deckM=[],platM=[];
G.traverse(o=>{const p=tagOf(o);if(!o.isMesh||!p)return;
if(p.name==='Boom'&&o.userData.gaffBoom)booms.push({o,rec:o.userData.gaffBoom});
if(p.key==='toppingLift')lifts.push(o);
if(p.key==='deck'&&!/Waterplane|Gunwale|log/i.test(p.name||''))deckM.push(o);
if(p.name==='Compass platform')platM.push(o);});
const gaffMasts=(H.masts||[]).filter(mk=>mk.rig==='gaff'||(mk.rig==='square'&&mk.spanker));
const boomed=gaffMasts.filter(mk=>mk.gaffStow!=='brailed');
if(boomed.length&&booms.length<boomed.length)
say(v.id,'a gaff mast with no boom',`${boomed.length} gaff or spanker masts with a boomed sail in the record, ${booms.length} Boom mesh(es) carrying a gaffBoom read${SB}`);
if(!booms.length)return;
const liftPts=lifts.map(pts);
let platTop=null;
if(platM.length){platTop=-1e9;for(const m of platM)for(const q of pts(m))platTop=Math.max(platTop,q.y);}
let deckPts=null;
const deckAtX=xq=>{const iD=islandDeckAtX(H,xq,G);if(iD!==null)return iD;if(!deckPts)deckPts=[].concat(...deckM.map(pts));
let e=1e9,best=.5;for(const q of deckPts){const d=Math.abs(q.x-xq);
if(d<best-1e-6){best=d;e=q.y;}else if(d<=best+1e-6)e=Math.min(e,q.y);}return e;};
for(const{o,rec}of booms){
const P=pts(o),ax=axisOf(P);
let lo=ax.foot,hi=ax.head;if(lo.x>hi.x)[lo,hi]=[hi,lo];
const built=Math.atan2(hi.y-lo.y,hi.x-lo.x)*180/ Math.PI;
const at=`the boom on the mast at station ${rec.at} (jaws x ${lo.x.toFixed(2)}, y ${lo.y.toFixed(2)}; end x ${hi.x.toFixed(2)}, y ${hi.y.toFixed(2)})`;
if(built<1)
say(v.id,'a boom lying level',`${at} rises ${built.toFixed(2)}° aft${SB}; a gaff boom hangs from its topping lift and rises aft (the class minimum is ${rec.cockMinDeg}°)`);
if(Math.abs(built-rec.cockDeg)>.5)
say(v.id,'a boom off its own stated cock',`${at} is built at ${built.toFixed(2)}° where its builder says ${rec.cockDeg}° (${rec.cockFrom})${SB}`);
let mk=null,bd=1e9;
for(const m of gaffMasts){const dd=Math.abs(m.at-rec.at);if(dd<bd){bd=dd;mk=m;}}
if(mk&&mk.boomFootM!=null){
if(!mk.boomFootProvenance&&STATE==='set')
say(v.id,'a boom foot with no provenance',`masts[${(H.masts || []).indexOf(mk)}].boomFootM ${mk.boomFootM} declared, boomFootProvenance absent`);
const e=deckAtX(lo.x);
if(e<1e8&&Math.abs((lo.y-e)-mk.boomFootM)>.5)
say(v.id,"a boom foot off the record's height",`${at}: jaws ${(lo.y - e).toFixed(2)} m over the deck's edge at x ${lo.x.toFixed(1)} (${e.toFixed(2)}); the record says ${mk.boomFootM} (0.5 allowed)${SB}`);
}
let near=-1,dmin=1e9;
liftPts.forEach((Q,i)=>{for(const q of Q){const d=Math.hypot(q.x-hi.x,q.y-hi.y,q.z-hi.z);if(d<dmin){dmin=d;near=i;}}});
if(near<0||dmin>.25)
say(v.id,'a boom held up by nothing',`${at}: no Topping lift ends within 0.25 m of the boom's outer end (nearest ${near < 0 ? 'none drawn' : dmin.toFixed(2) + ' m'})${SB}`);
else{
let top=liftPts[near][0];for(const q of liftPts[near])if(q.y>top.y)top=q;
const dh=Math.hypot(top.x-rec.liftHead[0],top.y-rec.liftHead[1]);
if(dh>.3)say(v.id,'a topping lift led to the wrong place',`${at}: the lift's head at (${top.x.toFixed(2)}, ${top.y.toFixed(2)}) is ${dh.toFixed(2)} m from the lower masthead the builder names (${rec.liftHead[0]}, ${rec.liftHead[1]})${SB}`);
}
if(H.aftPlatform&&H.aftPlatform.u!=null&&platTop!=null){
const AP=H.aftPlatform,xN=(AP.u-.5)*H.lwl-(AP.boxWM||.8)/2;
const xF=(AP.u-.5)*H.lwl+(AP.wM||1.5)/2;
const x0=Math.max(xN,lo.x);
const yAt=lo.y+(hi.y-lo.y)*(x0-lo.x)/ Math.max(1e-6,hi.x-lo.x);
const under=yAt-ax.r;
if(hi.x>=xN&&lo.x<=xF&&under<platTop+.10)
say(v.id,'a boom too low over the platform',`${at}: its underside stands ${(under - platTop).toFixed(2)} m over the platform's top (${platTop.toFixed(2)}) at the box's near face x ${xN.toFixed(2)}; a hand's breadth (0.10) is the least${SB}`);
}
}
};
boomRead(g,'set');
const gaffSailRead=(G,STATE)=>{
const SB=STATE==='furled'?' (furled build)':'';
const inv=new THREE.Matrix4().copy(G.matrixWorld).invert();
const pts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const segs=[],gaffs=[],booms=[],cloth=[],spars=[],stacks=[];
G.traverse(o=>{
if(!o.isMesh)return;
if(o.userData.seg&&o.userData.seg.si===0)segs.push(o.userData.seg);
const p=tagOf(o);
if(o.userData.kind)cloth.push(o);
if(!p)return;
if(p.key==='yard')spars.push(o);
if(p.key==='yard'&&p.name==='Gaff'&&o.userData.gaff)gaffs.push(o);
if(p.name==='Boom'&&o.userData.gaffBoom)booms.push(o);
if(p.name==='Funnel')stacks.push(pts(o));
});
(H.masts||[]).forEach((mk,mi)=>{
if(!(mk.rig==='gaff'||(mk.rig==='square'&&mk.spanker)))return;
const seg=segs.find(q=>q.mi===mi);
const xm=(mk.at-.5)*H.lwl;
let gf=null,bd=1e9;
for(const o of gaffs){const d=Math.abs(o.userData.gaff.origin[0]-xm);if(d<bd){bd=d;gf=o;}}
if(bd>3)gf=null;
const at=`mast ${mi} (station ${mk.at})`;
const hasF=mk.gaffFrac!=null,hasT=mk.throatFrac!=null;
if(hasF||hasT){
const R=mk.gaffRead;
if(STATE==='set'){
if(!(hasF&&hasT))say(v.id,'a gaff read with half its shares',`${at}: gaffFrac ${mk.gaffFrac}, throatFrac ${mk.throatFrac}`);
if(!R||!R.provenance)say(v.id,'a gaff read with no provenance',`${at}: gaffFrac/throatFrac declared, gaffRead.provenance absent`);
else{
if(hasF&&Math.abs(R.lengthPx/ R.capOverDeckPx-mk.gaffFrac)>.01)
say(v.id,'a gaff share off its plate read',`${at}: ${R.lengthPx}/${R.capOverDeckPx} px = ${(R.lengthPx / R.capOverDeckPx).toFixed(3)} against gaffFrac ${mk.gaffFrac}`);
if(hasT&&Math.abs(R.throatOverDeckPx/ R.capOverDeckPx-mk.throatFrac)>.01)
say(v.id,'a throat share off its plate read',`${at}: ${R.throatOverDeckPx}/${R.capOverDeckPx} px = ${(R.throatOverDeckPx / R.capOverDeckPx).toFixed(3)} against throatFrac ${mk.throatFrac}`);
}
}
if(!gf||!seg)say(v.id,'a recorded gaff not built',`${at}: ${gf ? '' : 'no Gaff mesh within 3 m of the station'}${seg ? '' : ' no lower mast segment'}${SB}`);
else{
const lower=seg.headY-seg.footY,P=pts(gf);
let lo=P[0],hi=P[0];
for(const q of P){if(q.x<lo.x)lo=q;if(q.x>hi.x)hi=q;}
const gL=gf.userData.gaff.lengthM,ox=gf.userData.gaff.origin;
const a=gf.userData.gaff.deg*Math.PI/180,cx=Math.cos(a),cy=Math.sin(a);
let t0=1e9,t1=-1e9;for(const q of P){const t=(q.x-ox[0])*cx+(q.y-ox[1])*cy;t0=Math.min(t0,t);t1=Math.max(t1,t);}
const built=t1-t0,jawsY=ox[1]+t0*cy;
if(hasF&&Math.abs(built-lower*mk.gaffFrac)>.05)
say(v.id,'a gaff off its recorded length',`${at}: built ${built.toFixed(2)} m, gaffFrac ${mk.gaffFrac} of the ${lower.toFixed(2)} m lower mast is ${(lower * mk.gaffFrac).toFixed(2)}${SB}`);
if(hasT&&gf.userData.gaff.state!=='furled'&&Math.abs(jawsY-(seg.footY+lower*mk.throatFrac))>.10)
say(v.id,'a gaff throat off its recorded height',`${at}: jaws at y ${jawsY.toFixed(2)}, throatFrac ${mk.throatFrac} puts them at ${(seg.footY + lower * mk.throatFrac).toFixed(2)}${SB}`);
}
}
if(STATE==='set'&&mk.furlStow==null&&mk.gaffStow!=='brailed'&&!/^UNREAD/.test(mk.furlStowProvenance||''))
say(v.id,'a furled stowage with no read and no named silence',`${at}: no furlStow, and furlStowProvenance ${mk.furlStowProvenance ? 'does not open UNREAD' : 'absent'}; the builder lowers the gaff by default`);
if(mk.furlStow==='lowered'&&STATE==='set'){
if(!mk.furlStowProvenance||/^UNREAD/.test(mk.furlStowProvenance))say(v.id,'a lowered stowage with no read',`${at}: furlStow 'lowered', furlStowProvenance ${mk.furlStowProvenance ? 'opens UNREAD' : 'absent'}`);
}else if(mk.furlStow==='lowered'){
const bm=booms.filter(o=>Math.abs(o.userData.gaffBoom.at-mk.at)<1e-6);
if(bm.length!==1)say(v.id,'a lowered spanker without its boom',`${at}: ${bm.length} Boom mesh(es); a lowered gaff rests on the roll along the boom${SB}`);
if(!gf)say(v.id,'a lowered gaff not built',`${at}: no Gaff mesh within 3 m of the station${SB}`);
else if(gf.userData.gaff.state!=='furled')say(v.id,'a lowered gaff standing aloft',`${at}: the Gaff is in state '${gf.userData.gaff.state}', the record reads it lowered${SB}`);
else if(bm.length===1&&Math.abs(gf.userData.gaff.origin[1]-bm[0].userData.gaffBoom.foot[1])>1.5)
say(v.id,'a lowered gaff off its boom',`${at}: jaws at y ${gf.userData.gaff.origin[1]}, the boom's foot at y ${bm[0].userData.gaffBoom.foot[1]}${SB}`);
for(const b of bm){
const f=b.userData.gaffBoom.foot,c=b.userData.gaffBoom.clew;
const dx=c[0]-f[0],dy=c[1]-f[1],L2=Math.hypot(dx,dy);
const rolls=cloth.filter(o=>{
if(o.userData.kind!=='furl'||o.userData.brailed)return false;
const P=pts(o);let cx=0,cy=0;for(const q of P){cx+=q.x;cy+=q.y;}cx/=P.length;cy/=P.length;
const t=((cx-f[0])*dx+(cy-f[1])*dy)/(L2*L2);
const d=Math.abs((cx-f[0])*dy-(cy-f[1])*dx)/ L2;
return t>0&&t<1&&d<1.2;
});
if(rolls.length!==1)say(v.id,'a lowered sail not rolled on its boom',`${at}: ${rolls.length} furl roll(s) along the boom of a sail the record stows lowered${SB}`);
}
const brL=cloth.filter(o=>o.userData.brailed&&o.userData.brailed.mast===mi);
if(brL.length)say(v.id,'a lowered sail drawn brailed',`${at}: ${brL.length} Brailed sail bundle(s) on a mast whose sail the record stows lowered${SB}`);
}
if(mk.furlStow!=null){
if(STATE==='set'){
if(mk.furlStow!=='brailed'&&mk.furlStow!=='lowered')say(v.id,'a furl stowage the builder does not know',`${at}: furlStow '${mk.furlStow}'`);
if(!mk.furlStowProvenance)say(v.id,'a furl stowage with no provenance',`${at}: furlStow '${mk.furlStow}', furlStowProvenance absent`);
else if(mk.furlStow==='brailed'&&/^UNREAD/.test(mk.furlStowProvenance))say(v.id,'a brailed stowage with no read',`${at}: furlStow 'brailed', furlStowProvenance opens UNREAD`);
const set=cloth.filter(o=>o.userData.kind!=='furl'&&o.userData.mastX!=null&&Math.abs(o.userData.mastX-xm)<1.5);
if(!set.length)say(v.id,'a sail stowed by brails not drawn set',`${at}: no set cloth names this mast in the set build`);
const brS=cloth.filter(o=>o.userData.brailed&&o.userData.brailed.mast===mi);
if(brS.length)say(v.id,'a brailed bundle in the set build',`${at}: ${brS.length} Brailed sail bundle(s) on a mast whose sail is set`);
}else if(mk.furlStow==='brailed'){
const bm=booms.filter(o=>Math.abs(o.userData.gaffBoom.at-mk.at)<1e-6);
if(bm.length!==1)say(v.id,'a brailed spanker without its boom',`${at}: ${bm.length} Boom mesh(es); the sail is brailed to the mast and the boom stays${SB}`);
for(const b of bm){
const f=b.userData.gaffBoom.foot,c=b.userData.gaffBoom.clew;
const dx=c[0]-f[0],dy=c[1]-f[1],L2=Math.hypot(dx,dy);
const rolls=cloth.filter(o=>{
if(o.userData.kind!=='furl'||o.userData.brailed)return false;
const P=pts(o);let cx=0,cy=0;for(const q of P){cx+=q.x;cy+=q.y;}cx/=P.length;cy/=P.length;
const t=((cx-f[0])*dx+(cy-f[1])*dy)/(L2*L2);
const d=Math.abs((cx-f[0])*dy-(cy-f[1])*dx)/ L2;
return t>0&&t<1&&d<1.2;
});
if(rolls.length)say(v.id,'a brailed sail rolled on its boom',`${at}: ${rolls.length} furl roll(s) along the boom of a sail the record stows by its brails${SB}`);
}
}
}
if(mk.gaffStow==='brailed'||(STATE==='furled'&&mk.furlStow==='brailed')){
if(STATE==='set'&&mk.gaffStow==='brailed'&&!mk.gaffStowProvenance)say(v.id,'a brailed sail with no provenance',`${at}: gaffStow 'brailed', gaffStowProvenance absent`);
const bm=booms.filter(o=>Math.abs(o.userData.gaffBoom.at-mk.at)<1e-6);
if(bm.length&&mk.gaffStow==='brailed')say(v.id,'a boom under a brailed sail',`${at}: ${bm.length} Boom mesh(es) on a mast whose sail is loose-footed and brailed${SB}`);
const set=cloth.filter(o=>o.userData.kind!=='furl'&&o.userData.mastX!=null&&Math.abs(o.userData.mastX-xm)<1.5);
if(set.length)say(v.id,'a brailed sail drawn set',`${at}: ${set.length} set cloth mesh(es) name this mast${SB}`);
const br=cloth.filter(o=>o.userData.brailed&&o.userData.brailed.mast===mi);
if(br.length!==1)say(v.id,'a brailed sail not drawn',`${at}: ${br.length} Brailed sail bundle(s)${SB}`);
else if(seg&&gf){
const P=pts(br[0]),jy=gf.userData.gaff.origin[1];
let off=0,lo=1e9,hi=-1e9,fwd=0;
for(const q of P){
const t=(q.y-seg.footY)/ Math.max(1e-6,seg.headY-seg.footY);
const ax=seg.footX+(seg.headX-seg.footX)*t;
off=Math.max(off,Math.hypot(q.x-ax,q.z));lo=Math.min(lo,q.y);hi=Math.max(hi,q.y);
fwd=Math.max(fwd,ax-q.x);
}
if(off>1.0)say(v.id,'a brailed bundle off its mast',`${at}: a vertex ${off.toFixed(2)} m from the mast's axis (1.0 allowed)${SB}`);
if(lo<seg.footY-.05||hi>jy+.05)say(v.id,'a brailed bundle past the luff',`${at}: the bundle spans y ${lo.toFixed(2)}–${hi.toFixed(2)}; the deck is ${seg.footY.toFixed(2)} and the jaws ${jy.toFixed(2)}${SB}`);
if(fwd>.05)say(v.id,'a brailed bundle forward of its mast',`${at}: a vertex ${fwd.toFixed(2)} m forward of the axis; the sail stows on the after side${SB}`);
}
if(gf&&gf.userData.gaff.deg<20)say(v.id,'a brailed gaff lowered',`${at}: the gaff lies at ${gf.userData.gaff.deg}°; a brailed sail's gaff stays aloft${SB}`);
}
});
if(!stacks.length)return;
const bands=stacks.map(S=>{
let y0=1e9,y1=-1e9,xa=1e9,xb=-1e9;
for(const q of S){y0=Math.min(y0,q.y);y1=Math.max(y1,q.y);xa=Math.min(xa,q.x);xb=Math.max(xb,q.x);}
const sl=new Map();
for(let k=Math.floor(y0/.2);k<=Math.floor(y1/.2);k++){
const yc=(k+.5)*.2;
let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,n=0;
for(const r of S)if(Math.abs(r.y-yc)<=.4){n++;x0=Math.min(x0,r.x);x1=Math.max(x1,r.x);z0=Math.min(z0,r.z);z1=Math.max(z1,r.z);}
if(n>=6)sl.set(k,{cx:(x0+x1)/2,cz:(z0+z1)/2,hx:(x1-x0)/2,hz:(z1-z0)/2});
}
return{y0,y1,xa,xb,sl};
});
const inside=q=>{
for(const b of bands){
if(q.y<b.y0||q.y>b.y1||q.x<b.xa||q.x>b.xb)continue;
const e=b.sl.get(Math.floor(q.y/.2));
if(e&&e.hx>0&&e.hz>0&&((q.x-e.cx)/ e.hx)**2+((q.z-e.cz)/ e.hz)**2<1)return true;
}
return false;
};
const xs0=Math.min(...bands.map(b=>b.xa))-.5,xs1=Math.max(...bands.map(b=>b.xb))+.5;
const yTop=Math.max(...bands.map(b=>b.y1));
for(const o of[...cloth, ...spars]){
const P=pts(o);let hit=0,ex=null;
for(const q of P){if(q.x<xs0||q.x>xs1||q.y>yTop)continue;if(inside(q)){hit++;ex=ex||q;}}
if(hit){const p=tagOf(o);
say(v.id,'canvas or a spar through a funnel',`${p ? p.name : o.userData.kind} (${o.userData.kind || 'spar'}): ${hit} vertices inside a funnel stack, e.g. (${ex.x.toFixed(2)}, ${ex.y.toFixed(2)}, ${ex.z.toFixed(2)})${SB}`);}
}
};
gaffSailRead(g,'set');
const halRead=(G,STATE)=>{
const SB=STATE==='furled'?' (furled build)':'';
const inv=new THREE.Matrix4().copy(G.matrixWorld).invert();
const pts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const axisOf=P=>{
const c=new THREE.Vector3();for(const q of P)c.add(q);c.divideScalar(P.length);
let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;
for(const q of P){const dx=q.x-c.x,dy=q.y-c.y,dz=q.z-c.z;
xx+=dx*dx;xy+=dx*dy;xz+=dx*dz;yy+=dy*dy;yz+=dy*dz;zz+=dz*dz;}
const d=new THREE.Vector3(1,0,0);
for(let it=0;it<60;it++)
d.set(xx*d.x+xy*d.y+xz*d.z,xy*d.x+yy*d.y+yz*d.z,xz*d.x+yz*d.y+zz*d.z).normalize();
if(d.x<0)d.negate();
let tMin=1e9,tMax=-1e9;
for(const q of P){const t=(q.x-c.x)*d.x+(q.y-c.y)*d.y+(q.z-c.z)*d.z;tMin=Math.min(tMin,t);tMax=Math.max(tMax,t);}
return{foot:c.clone().addScaledVector(d,tMin),head:c.clone().addScaledVector(d,tMax)};
};
const gaffMasts=(H.masts||[]).filter(mk=>mk.rig==='gaff'||(mk.rig==='square'&&mk.spanker));
const gaffs=[],thr=[],pk=[],blocks=[],mastM=[],deckM=[],pinsM=[];
G.traverse(o=>{const p=tagOf(o);if(!o.isMesh||!p)return;
if(p.key==='yard'&&p.name==='Gaff')gaffs.push(o);
else if(p.key==='throatHalyard')thr.push(o);
else if(p.key==='peakHalyard')pk.push(o);
else if(p.key==='block')blocks.push(o);
else if(p.key==='mast')mastM.push(o);
else if(p.key==='pinRail'&&p.name==='Belaying pins')pinsM.push(o);
else if(p.key==='deck'&&!/Waterplane|Gunwale|log/i.test(p.name||''))deckM.push(o);});
if(!gaffMasts.length){
if(thr.length||pk.length||blocks.length)
say(v.id,'a gaff halyard on a hull with no gaff',`${thr.length} Throat halyard, ${pk.length} Peak halyard and ${blocks.length} Blocks mesh(es) and no gaff or spanker mast in the record${SB}`);
return;
}
const BV=[].concat(...blocks.map(pts));
const axes=mastM.map(o=>axisOf(pts(o))).filter(a=>a.head.distanceTo(a.foot)>=.5);
const mastDist=q=>{let d=1e9;
for(const a of axes){const dx=a.head.x-a.foot.x,dy=a.head.y-a.foot.y,L2=dx*dx+dy*dy;
const t=L2>0?Math.max(0,Math.min(1,((q.x-a.foot.x)*dx+(q.y-a.foot.y)*dy)/ L2)):0;
d=Math.min(d,Math.hypot(q.x-(a.foot.x+dx*t),q.y-(a.foot.y+dy*t)));}
return d;};
const topAtMast=Q=>{let top=null;for(const q of Q)if(mastDist(q)<.8&&(!top||q.y>top.y))top=q;return top;};
let deckPts=null;
const deckAtX=xq=>{const iD=islandDeckAtX(H,xq,G);if(iD!==null)return iD;if(!deckPts)deckPts=[].concat(...deckM.map(pts));
let e=1e9,best=.5;for(const q of deckPts){const d=Math.abs(q.x-xq);
if(d<best-1e-6){best=d;e=q.y;}else if(d<=best+1e-6)e=Math.min(e,q.y);}return e;};
const gaffAxes=gaffs.map(o=>{const ax=axisOf(pts(o));let lo=ax.foot,hi=ax.head;if(lo.x>hi.x)[lo,hi]=[hi,lo];return{lo,hi,o};});
for(const mk of gaffMasts){
const mi=(H.masts||[]).indexOf(mk),xm=(mk.at-.5)*H.lwl;
const at=`mast ${mi} (station ${mk.at})`;
let gf=null,bd=1e9;for(const ga of gaffAxes){const d=Math.abs(ga.lo.x-xm);if(d<bd){bd=d;gf=ga;}}
if(!gf||bd>3.0){say(v.id,'a gaff mast with no gaff',`${at}: no Gaff mesh has its forward end within 3 m of the mast's station (nearest ${gf ? bd.toFixed(2) + ' m' : 'none'})${SB}`);continue;}
const T=thr.filter(o=>o.userData.gaffHal&&o.userData.gaffHal.mast===mi);
const P=pk.filter(o=>o.userData.gaffHal&&o.userData.gaffHal.mast===mi);
if(T.length!==1||P.length!==1){
say(v.id,'a gaff hoisted by nothing',`${at}: ${T.length} Throat halyard and ${P.length} Peak halyard mesh(es) name this mast${SB} — the gaff stands at its angle with nothing drawn holding it`);
continue;
}
const gL=Math.hypot(gf.hi.x-gf.lo.x,gf.hi.y-gf.lo.y);
const along=q=>((q.x-gf.lo.x)*(gf.hi.x-gf.lo.x)+(q.y-gf.lo.y)*(gf.hi.y-gf.lo.y))/(gL*gL);
const offLine=q=>{const t=Math.max(0,Math.min(1,along(q)));
return Math.hypot(q.x-(gf.lo.x+(gf.hi.x-gf.lo.x)*t),q.y-(gf.lo.y+(gf.hi.y-gf.lo.y)*t));};
const jaws=`(${gf.lo.x.toFixed(2)}, ${gf.lo.y.toFixed(2)})`;
{const Q=pts(T[0]);
let best=null,bo=1e9;for(const q of Q){const o2=offLine(q);if(o2<bo){bo=o2;best=q;}}
const al=best?along(best):1e9;
if(bo>.15||al>.15)say(v.id,'a throat halyard off the jaws',`${at}: the rope's nearest vertex to the gaff's line is ${bo.toFixed(2)} m off it, ${(al * gL).toFixed(2)} m along the ${gL.toFixed(1)} m spar from the jaws ${jaws} (0.15 off and the first 0.15 of the spar allowed)${SB}`);
const top=topAtMast(Q);
if(!top)say(v.id,"a throat halyard's block off the mast",`${at}: no vertex of the rope lies within 0.8 m of a mast's axis${SB}`);
else if(top.y<gf.lo.y+.3)say(v.id,'a throat halyard with no hoist in it',`${at}: its highest vertex at the mast, y ${top.y.toFixed(2)}, stands ${(top.y - gf.lo.y).toFixed(2)} m over the jaws ${jaws}${SB}`);}
{const Q=pts(P[0]);
const ts=[];for(const q of Q)if(offLine(q)<.12)ts.push(along(q));
ts.sort((a,b)=>a-b);
const groups=[];for(const t of ts){if(!groups.length||t-groups[groups.length-1].max>.08)groups.push({min:t,max:t});else groups[groups.length-1].max=t;}
const spans=groups.filter(gp=>gp.min>.2);
if(spans.length<2)say(v.id,'a peak halyard off its gaff',`${at}: the rope meets the gaff's line (0.12) at ${spans.length} station(s) above the throat; a peak halyard spans the spar at two${SB}`);
const top=topAtMast(Q);
if(!top)say(v.id,"a peak halyard's block off the mast",`${at}: no vertex of the rope lies within 0.8 m of a mast's axis${SB}`);
else if(top.y<gf.lo.y+.3)say(v.id,'a peak halyard with no hoist in it',`${at}: its highest vertex at the mast, y ${top.y.toFixed(2)}, stands ${(top.y - gf.lo.y).toFixed(2)} m over the jaws ${jaws}${SB}`);}
for(const o of[T[0],P[0]]){const Q=pts(o),nm=tagOf(o).name;
let lo=Q[0];for(const q of Q)if(q.y<lo.y)lo=q;
const e=deckAtX(lo.x);
if(e<1e8&&(lo.y>e+1.6||lo.y<e-.1))
say(v.id,'a gaff halyard fall ending in the air',`${at}: the ${nm}'s lowest vertex y ${lo.y.toFixed(2)} at x ${lo.x.toFixed(2)} stands ${(lo.y - e).toFixed(2)} m over the deck's edge (${e.toFixed(2)})${SB}`);
if(pinsM.length&&!(o.userData.belays||[]).length)
say(v.id,'a gaff halyard belayed nowhere',`${at}: the ${nm} on a hull with pins records no belay${SB}`);}
const rT=T[0].userData.gaffHal,rP=P[0].userData.gaffHal;
const turns=[['throat block',rT.throatBlock,T[0]],['jaws block',rT.jawsBlock,T[0]],
['lower peak block',(rP.peakBlocks||[])[0],P[0]],['upper peak block',(rP.peakBlocks||[])[1],P[0]],
['inner span',(rP.spans||[])[0],P[0]],['outer span',(rP.spans||[])[1],P[0]]];
for(const[name,b,o]of turns){
if(!b){say(v.id,'a halyard turn with no record',`${at}: the builder records no ${name}${SB}`);continue;}
let db=1e9;for(const q of BV)db=Math.min(db,Math.hypot(q.x-b[0],q.y-b[1],q.z-b[2]));
if(db>.25)say(v.id,'a halyard turning on no block',`${at}: no Blocks vertex within 0.25 m of the ${name} recorded at [${b}] (nearest ${db < 1e8 ? db.toFixed(2) + ' m' : 'none drawn'})${SB}`);
let dr=1e9;for(const q of pts(o))dr=Math.min(dr,Math.hypot(q.x-b[0],q.y-b[1]));
if(dr>.10)say(v.id,'a halyard that does not reach its block',`${at}: the ${tagOf(o).name}'s nearest vertex is ${dr.toFixed(2)} m (in the spar's plane) from the ${name} recorded at [${b}]${SB}`);
}
}
};
halRead(g,'set');
{
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
const pts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const deep=!!(H.deck&&H.deck.belowSheerM>.3),timbers=!!(H.frames&&H.frames.roomAndSpaceM);
const stM=[],railM=[],pinsM=[],capM=[],deckM=[];
g.traverse(o=>{const p=tagOf(o);if(!o.isMesh||!p)return;
if(p.key==='bulwarkStanchion')stM.push(o);
else if(p.key==='pinRail'&&p.name==='Pin rail')railM.push(o);
else if(p.key==='pinRail'&&p.name==='Belaying pins')pinsM.push(o);
else if(p.key==='rail')capM.push(o);
else if(p.key==='deck'&&!/Waterplane|Gunwale|log/i.test(p.name||''))deckM.push(o);});
const steel=H.build==='steel'||H.build==='iron';
const want=deep&&!timbers&&!steel;
if(!want){
if(stM.length)say(v.id,'stanchions in a bulwark that is not there',`${stM.length} Bulwark stanchion mesh(es) on a hull ${!deep ? 'with no deck below the sheer' : steel ? 'built of steel or iron, whose bulwark is plating on stays' : 'whose frames are drawn to the head (frames.roomAndSpaceM)'}`);
if(railM.length)say(v.id,'a pin rail in a bulwark that is not there',`${railM.length} Pin rail mesh(es) on a hull ${deep ? 'whose frames are drawn to the head' : 'with no deck below the sheer'}`);
}else{
let deckPts=null,capPts=null;
const deckAtX=xq=>{const iD=islandDeckAtX(H,xq,g);if(iD!==null)return iD;if(!deckPts)deckPts=[].concat(...deckM.map(pts));
let e=1e9,best=.5;for(const q of deckPts){const d=Math.abs(q.x-xq);
if(d<best-1e-6){best=d;e=q.y;}else if(d<=best+1e-6)e=Math.min(e,q.y);}return e;};
const capAtX=(xq,sgn)=>{if(!capPts)capPts=[].concat(...capM.map(pts));
const st=new Map();let outer=0,n=0;
for(const q of capPts){if(Math.sign(q.z)!==sgn||Math.abs(q.x-xq)>.8)continue;
const k=Math.round(q.x*50);st.set(k,Math.min(st.has(k)?st.get(k):1e9,q.y));
if(Math.abs(q.x-xq)<=.35){outer=Math.max(outer,Math.abs(q.z));n++;}}
if(!n){const ks=[...st.keys()].map(k=>k/50);
if(ks.some(x=>x<=xq)&&ks.some(x=>x>xq)){n=1;
for(const q of capPts)if(Math.sign(q.z)===sgn&&Math.abs(q.x-xq)<=.8)outer=Math.max(outer,Math.abs(q.z));}}
if(!n)return null;
const S2=[...st.entries()].map(([k,y])=>[k/50,y]).sort((a,b)=>a[0]-b[0]);
let lo=null,hi=null;for(const e of S2){if(e[0]<=xq)lo=e;else if(!hi)hi=e;}
const under=lo&&hi?lo[1]+(hi[1]-lo[1])*(xq-lo[0])/ Math.max(1e-6,hi[0]-lo[0]):(lo||hi)[1];
return{under,outer};};
let skinPts=null;
const skinHalfAt=(xq,yq)=>{if(!skinPts){skinPts=[];g.traverse(o=>{const p=tagOf(o);if(o.isMesh&&p&&p.key==='planking')skinPts.push(...pts(o));});}
let w=0;for(const q of skinPts)if(Math.abs(q.x-xq)<.3&&Math.abs(q.y-yq)<.15)w=Math.max(w,Math.abs(q.z));return w;};
const year=H.year||0,pinsDue=year>=1600;
if(!stM.length)say(v.id,'a bulwark with no stanchions',`deck.belowSheerM ${H.deck.belowSheerM}, frames not drawn as timbers, and no Bulwark stanchion mesh: the wall is the planking's bare inner face`);
const rec=stM.length?stM[0].userData.bulwarkFurniture:null;
const bySide={1:[],'-1':[]};
for(const o of stM){
const P=pts(o);let yF=1e9,yH=-1e9,x=0,zOut=0,sgn=0,proud=-1e9,proudAt=null;
for(const q of P){yF=Math.min(yF,q.y);yH=Math.max(yH,q.y);x+=q.x;zOut=Math.max(zOut,Math.abs(q.z));sgn+=q.z;
const sk=skinHalfAt(q.x,q.y);if(sk>0&&Math.abs(q.z)-sk>proud){proud=Math.abs(q.z)-sk;proudAt=[q.y,Math.abs(q.z),sk];}}
x/=P.length;sgn=sgn>0?1:-1;
const at=`the ${sideOf(sgn)} stanchion at x ${x.toFixed(2)}`;
const e=deckAtX(x);
if(e<1e8&&Math.abs(yF-e)>.12)say(v.id,'a stanchion off the deck',`${at}: its foot at y ${yF.toFixed(2)} stands ${(yF - e).toFixed(2)} m from the deck's edge (${e.toFixed(2)}) at that x (0.12 allowed)`);
const c=capAtX(x,sgn);
if(!c)say(v.id,'a stanchion under no cap',`${at}: no capping rail mesh within 0.35 m of its x on its side`);
else{
if(yH>c.under+.02)say(v.id,'a stanchion through the cap',`${at}: its head at y ${yH.toFixed(2)} stands ${(yH - c.under).toFixed(2)} m above the cap's underside (${c.under.toFixed(2)})`);
if(yH<c.under-.25)say(v.id,'a stanchion short of the cap',`${at}: its head at y ${yH.toFixed(2)} stops ${(c.under - yH).toFixed(2)} m under the cap's underside (${c.under.toFixed(2)}); a hand is the most`);
if(proudAt&&proud>.01)say(v.id,'a stanchion outside the planking',`${at}: at y ${proudAt[0].toFixed(2)} its outer face at |z| ${proudAt[1].toFixed(3)} stands ${proud.toFixed(3)} m outside the planking at that height (${proudAt[2].toFixed(3)})`);
}
bySide[sgn].push({x,yF,yH,P});
}
if(rec)for(const sgn of[1,-1]){
const xs=bySide[sgn].map(q=>q.x).sort((a,b)=>a-b);
if(xs.length<3)continue;
const gaps=xs.slice(1).map((x,i)=>x-xs[i]).sort((a,b)=>a-b),med=gaps[Math.floor(gaps.length/2)];
if(Math.abs(med-rec.pitchM)>.1*rec.pitchM)say(v.id,'stanchions off their pitch',`the ${sideOf(sgn)} stanchions stand a median ${med.toFixed(2)} m apart where the builder says ${rec.pitchM} (${rec.pitchFrom})`);
}
if(pinsDue&&!railM.length)say(v.id,'a bulwark with no pin rail',`year ${year}, a bulwark ${H.deck.belowSheerM} m deep, and no Pin rail mesh: the running rigging has nothing to belay to`);
if(!pinsDue&&railM.length)say(v.id,'a pin rail before belaying pins',`year ${year}: a Pin rail mesh on a hull depicted before 1600`);
if(railM.length&&!pinsM.length)say(v.id,'a pin rail with no pins',`${railM.length} Pin rail mesh(es), no Belaying pins mesh`);
for(const o of railM){
const P=pts(o);const rr=o.userData.bulwarkFurniture||rec;
for(const sgn of[1,-1]){
const Q=P.filter(q=>Math.sign(q.z)===sgn);if(!Q.length)continue;
const hs=[];for(let k=0;k<Q.length;k+=8){const e=deckAtX(Q[k].x);if(e<1e8)hs.push(Q[k].y-e);}
hs.sort((a,b)=>a-b);const hMed=hs.length?hs[Math.floor(hs.length/2)]:null;
if(rr&&rr.pinRailM!=null&&hMed!=null&&Math.abs(hMed-rr.pinRailM)>.12)
say(v.id,'a pin rail off its height',`the ${sideOf(sgn)} pin rail stands a median ${hMed.toFixed(2)} m over the deck's edge at its own stations (${hs.length} reads, ${hs[0].toFixed(2)}–${hs[hs.length - 1].toFixed(2)}) where the builder says ${rr.pinRailM} (${rr.pinRailFrom})`);
let worst=-1e9,wq=null;
for(let k=0;k<Q.length;k+=4){const q=Q[k];
const innerOf=c=>{let m2=1e9;for(const r of c.P)if(Math.abs(r.y-q.y)<.35)m2=Math.min(m2,Math.abs(r.z));return m2;};
let sa=null,sb=null;
for(const c of bySide[sgn]){if(c.x<=q.x&&(!sa||c.x>sa.x))sa=c;if(c.x>q.x&&(!sb||c.x<sb.x))sb=c;}
const ia=sa&&q.x-sa.x<=1.5?innerOf(sa):1e9,ib=sb&&sb.x-q.x<=1.5?innerOf(sb):1e9;
const inner=ia<1e8&&ib<1e8?ia+(ib-ia)*(q.x-sa.x)/ Math.max(1e-6,sb.x-sa.x):Math.min(ia,ib);
if(inner>1e8)continue;
const over=Math.abs(q.z)-inner;if(over>worst){worst=over;wq=q;}}
if(wq&&worst>.03)say(v.id,'a pin rail in the wall',`the ${sideOf(sgn)} pin rail at x ${wq.x.toFixed(2)} stands ${worst.toFixed(3)} m outside the nearest stanchion's inner face`);
}
}
}
}
{
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
const pts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const pinsM=[],fifeM=[],fifePinsM=[],jeersM=[],deckM=[],bittPinsM=[];
g.traverse(o=>{const p=tagOf(o);if(!o.isMesh||!p)return;
if(p.key==='pinRail'&&p.name==='Belaying pins')pinsM.push(o);
else if(p.key==='fifeRail'&&p.name==='Fife rail')fifeM.push(o);
else if(p.key==='fifeRail'&&p.name==='Fife rail pins')fifePinsM.push(o);
else if(p.key==='mastBitts'&&p.name==='Bitt pins')bittPinsM.push(o);
else if(p.key==='jeers')jeersM.push(o);
else if(p.key==='deck'&&!/Waterplane|Gunwale|log/i.test(p.name||''))deckM.push(o);});
const L=H.lwl||H.loa;
const sq=(H.masts||[]).map((m,i)=>({m,i})).filter(x=>x.m.rig==='square');
if(!pinsM.length){
if(fifeM.length||fifePinsM.length)say(v.id,'a fife rail on a hull with no pin rail',`${fifeM.length} Fife rail and ${fifePinsM.length} Fife rail pins mesh(es) and no Belaying pins mesh`);
}else if(sq.length){
if(!H.fifeRail)say(v.id,'a fife rail with no answer',`a hull with pins and ${sq.length} square mast(s) whose record says nothing of the fife rail (hull.fifeRail: figures, or a provenance naming the plates read)`);
let deckPts=null;
const deckAtX=xq=>{const iD=islandDeckAtX(H,xq,g);if(iD!==null)return iD;if(!deckPts)deckPts=[].concat(...deckM.map(pts));
let e=1e9,best=.5;for(const q of deckPts){const d=Math.abs(q.x-xq);
if(d<best-1e-6){best=d;e=q.y;}else if(d<=best+1e-6)e=Math.min(e,q.y);}return e;};
const fifePins=[].concat(...bittPinsM.map(o=>o.userData.pins||[]));
const bitted=i=>!!(H.mastBitts&&H.mastBitts.masts&&H.mastBitts.masts[i]);
const mastMs=[];g.traverse(o=>{const p=tagOf(o);if(o.isMesh&&p&&p.key==='mast'&&!/nest|leg/i.test(p.name||''))mastMs.push(o);});
let mastPts=null;
const mastXAt=(xn,e)=>{if(!mastPts)mastPts=[].concat(...mastMs.map(pts));
let a=1e9,b=-1e9;for(const q of mastPts)if(Math.abs(q.x-xn)<3&&Math.abs(q.y-e)<.6&&Math.abs(q.z)<1.5){a=Math.min(a,q.x);b=Math.max(b,q.x);}
return a<1e8?(a+b)/2:xn;};
for(const{m,i}of sq){
if(bitted(i)){if(fifeM.some(o=>o.userData.fifeRail&&o.userData.fifeRail.mast===i))say(v.id,'a fife rail and bitts on one mast',`mast ${i}`);continue;}
const footY=xq=>{if(!mastPts)mastPts=[].concat(...mastMs.map(pts));let y=1e9;
for(const q of mastPts)if(Math.abs(q.x-xq)<3&&Math.abs(q.z)<1.5)y=Math.min(y,q.y);return y;};
const xn=(m.at-.5)*L,xm=mastXAt(xn,footY(xn)),at=`mast ${i} (station ${m.at})`;
const rails=fifeM.filter(o=>o.userData.fifeRail&&o.userData.fifeRail.mast===i);
if(!rails.length){say(v.id,'a square mast with no fife rail',`${at}: ${pinsM.length ? 'a pin rail' : 'pins'} and no Fife rail mesh records this mast — nothing that comes down the mast can be made fast at its foot`);continue;}
if(rails.length>1)say(v.id,'two fife rails on one mast',`${at}: ${rails.length} Fife rail meshes record it`);
const fr=rails[0].userData.fifeRail,P=pts(rails[0]);
let xMin=1e9,xMax=-1e9,zMax=0,yMax=-1e9;for(const q of P){xMin=Math.min(xMin,q.x);xMax=Math.max(xMax,q.x);zMax=Math.max(zMax,Math.abs(q.z));yMax=Math.max(yMax,q.y);}
const rM=fr.mastR||0;
if(!(xMin<xm-rM-.2&&xMax>xm+rM+.2&&zMax>rM+.3))
say(v.id,'a fife rail that does not stand round its mast',`${at}: the timber spans x ${xMin.toFixed(2)}..${xMax.toFixed(2)}, |z| to ${zMax.toFixed(2)} against the mast at x ${xm.toFixed(2)}, radius ${rM.toFixed(2)}`);
const isD=H.islands?(h=>(h.topDeck||h.islandDeck)(m.at))(SHIPS_HULL.hullSurface(H)):null;
const e=isD!==null?isD:deckAtX(xm),over=yMax-e;
if(e<1e8&&(over<.9||over>1.3))say(v.id,'a fife rail off its height',`${at}: the rail's top stands ${over.toFixed(2)} m over the deck at the mast (0.9–1.3 wanted)`);
const pm=fifePinsM.filter(o=>o.userData.fifeRail&&o.userData.fifeRail.mast===i);
if(!pm.length){say(v.id,'a fife rail with no pins',`${at}: a Fife rail mesh and no Fife rail pins mesh for it`);continue;}
const rec=pm[0].userData.pins||[];
if(rec.length<6)say(v.id,'a fife rail short of pins',`${at}: ${rec.length} pin centre(s) recorded (six or more wanted along three rails)`);
const PV=pts(pm[0]);
for(const c of rec){let d=1e9;for(const q of PV)if(Math.abs(q.y-c[1])<.30)d=Math.min(d,Math.hypot(q.x-c[0],q.z-c[2]));
if(d>.05){say(v.id,'a fife rail pin drawn elsewhere',`${at}: the recorded pin at [${c}] has no Fife rail pins vertex within 0.05 in plan (nearest ${d < 1e8 ? d.toFixed(3) : 'none within the pin\'s length'})`);break;}}
fifePins.push(...rec);
}
for(const o of jeersM){
const bl=o.userData.belays||[];
if(!bl.length){say(v.id,'jeers belayed nowhere',`a Jeers mesh on a hull with pins records no belay — the falls end on the deck beside the mast`);continue;}
for(const b of bl){
let d=1e9;for(const c of fifePins)d=Math.min(d,Math.hypot(c[0]-b.pin[0],c[1]-b.pin[1],c[2]-b.pin[2]));
if(b.rail!=='fife'||d>.05)say(v.id,'jeers made fast off the fife rail',`the ${b.side} jeers of mast ${b.mast}: belayed on rail '${b.rail}', its pin [${b.pin}] ${d < 1e8 ? d.toFixed(3) + ' m' : 'far'} from the nearest fife rail pin`);
}
const P=pts(o);let lo=P[0];for(const q of P)if(q.y<lo.y)lo=q;
const under=bl.map(b=>b.yDeck).filter(y=>y!==undefined),e=under.length?Math.min(...under):deckAtX(lo.x);
if(e<1e8&&lo.y<e+.5)say(v.id,'jeers ending on the deck',`the Jeers mesh's lowest vertex y ${lo.y.toFixed(2)} at x ${lo.x.toFixed(2)} lies ${(lo.y - e).toFixed(2)} m over the deck — a fall made fast to the planking`);
}
}
}
{
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
const pts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const fifePinsM=[],clewM=[],buntM=[],sheetM=[],blockM=[],yardM=[];
g.traverse(o=>{const p=tagOf(o);if(!o.isMesh||!p)return;
if(p.key==='fifeRail'&&p.name==='Fife rail pins')fifePinsM.push(o);
else if(p.key==='clewline')clewM.push(o);
else if(p.key==='buntline')buntM.push(o);
else if(p.key==='sheet')sheetM.push(o);
else if(p.key==='block')blockM.push(o);
else if(p.key==='yard'&&p.name==='Yard')yardM.push(o);});
const L=H.lwl||H.loa;
const D3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const near=(P,c)=>{let d=1e9;for(const q of P)d=Math.min(d,Math.hypot(q.x-c[0],q.y-c[1],q.z-c[2]));return d;};
if(!fifePinsM.length){
if(clewM.length||buntM.length)say(v.id,'course gear on a hull with no fife rail',`${clewM.length} Clewlines and ${buntM.length} Buntlines mesh(es) and no Fife rail pins mesh — falls with nowhere to end`);
}else{
const blocks=[].concat(...blockM.map(o=>o.userData.blocks||[]));
const axisOf=P=>{const c=new THREE.Vector3();for(const q of P)c.add(q);c.divideScalar(P.length);
let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;for(const q of P){const a=q.x-c.x,b=q.y-c.y,e=q.z-c.z;xx+=a*a;xy+=a*b;xz+=a*e;yy+=b*b;yz+=b*e;zz+=e*e;}
let d=new THREE.Vector3(1,0,0);for(let it=0;it<30;it++){d.set(xx*d.x+xy*d.y+xz*d.z,xy*d.x+yy*d.y+yz*d.z,xz*d.x+yz*d.y+zz*d.z).normalize();}
let tMin=1e9,tMax=-1e9;for(const q of P){const t=q.clone().sub(c).dot(d);tMin=Math.min(tMin,t);tMax=Math.max(tMax,t);}
let rMax=0;for(const q of P){const w=q.clone().sub(c);const t=w.dot(d);if(Math.abs(t)<(tMax-tMin)*.1)rMax=Math.max(rMax,w.sub(d.clone().multiplyScalar(t)).length());}
return{c,d,half:(tMax-tMin)/2,r:rMax};};
const yards=yardM.map(o=>axisOf(pts(o))).filter(y=>Math.abs(y.c.z)<.3&&Math.abs(y.d.z)>=.85);
for(let i=0;i<(H.masts||[]).length;i++){
const m=H.masts[i];if(m.rig!=='square'||!(m.yards||[]).includes('course'))continue;
const xm=(m.at-.5)*L,at=`mast ${i} (station ${m.at})`;
const cm=clewM.filter(o=>o.userData.courseGear&&o.userData.courseGear.mast===i);
const bm=buntM.filter(o=>o.userData.courseGear&&o.userData.courseGear.mast===i);
if(!cm.length)say(v.id,'a course with no clewlines',`${at}: a fife rail and a course, and no Clewlines mesh records this mast — the clews cannot be hauled up to the yard`);
if(!bm.length)say(v.id,'a course with no buntlines',`${at}: a fife rail and a course, and no Buntlines mesh records this mast — the foot cannot be lifted to the yard`);
if(!cm.length&&!bm.length)continue;
if(!m.courseGear)say(v.id,'course gear with no answer',`${at}: clewlines and buntlines drawn and masts[${i}] says nothing of them (courseGear: figures, or a provenance naming the plate read)`);
const cand=yards.filter(y=>Math.abs(y.c.x-xm)<1.5).sort((a,b)=>a.c.y-b.c.y);
const yd=cand[0]||null;
if(!yd)say(v.id,'course gear with no yard',`${at}: no Yard mesh within 1.5 m of the station to read the garnet blocks against`);
const sheetFrom=[].concat(...sheetM.map(o=>(o.userData.belays||[]).filter(b=>b.mast===i).map(b=>({side:b.side,from:b.from}))));
for(const o of cm){
const rec=o.userData.courseGear,P=pts(o),bl=o.userData.belays||[];
if(!rec.clews||rec.clews.length<2){say(v.id,'a clewline a side wanted',`${at}: ${rec.clews ? rec.clews.length : 0} clew garnet(s) recorded`);}
for(const c of rec.clews||[]){
const sf=sheetFrom.filter(q=>q.side===c.side);
const dS=sf.length?Math.min(...sf.map(q=>D3(q.from,c.clew))):1e9;
if(dS>.10)say(v.id,'a clewline that does not start at the clew',`${at}, ${c.side}: the garnet's recorded clew [${c.clew}] is ${dS < 1e8 ? dS.toFixed(3) + ' m' : 'far'} from the sheet's clew${sf.length ? '' : ' (no sheet belay recorded on this side)'}`);
for(const[nm,q]of[['clew',c.clew],['block',c.block],['mast lead',c.mastBlock]]){const d=near(P,q);if(d>.10)say(v.id,'course gear drawn elsewhere',`${at}, the ${c.side} clew garnet's ${nm} [${q}]: nearest Clewlines vertex ${d.toFixed(3)} m away`);}
if(yd){const w=new THREE.Vector3(c.block[0]-yd.c.x,c.block[1]-yd.c.y,c.block[2]-yd.c.z);const t=w.dot(yd.d);const off=w.clone().sub(yd.d.clone().multiplyScalar(t)).length();const frac=Math.abs(t)/ yd.half;
if(off>yd.r+.20||frac<.30||frac>.70)say(v.id,'a clew garnet block off the yard\'s quarter',`${at}, ${c.side}: the block [${c.block}] stands ${off.toFixed(2)} m off the course yard's axis (radius ${yd.r.toFixed(2)}) at ${frac.toFixed(2)} of the half-yard (0.30–0.70 wanted)`);}
if(Math.hypot(c.mastBlock[0]-xm,c.mastBlock[2])>.6)say(v.id,'a clew garnet lead off the mast',`${at}, ${c.side}: the lead block [${c.mastBlock}] is ${Math.hypot(c.mastBlock[0] - xm, c.mastBlock[2]).toFixed(2)} m from the mast's station in plan`);
for(const q of[c.block,c.mastBlock])if(!blocks.some(b=>D3(b.at,q)<.05))say(v.id,'a turn with no block',`${at}, the ${c.side} clew garnet turns at [${q}] and no Blocks mesh records a block there`);
}
for(const b of bl)if(!(b.tier>0)&&b.rail!=='fife')say(v.id,'course gear made fast off the fife rail',`${at}: the ${b.side} clewline belays on rail '${b.rail}'`);
if(!bl.length)say(v.id,'clewlines belayed nowhere',`${at}: a Clewlines mesh on a hull with a fife rail records no belay`);
}
for(const o of bm){
const rec=o.userData.courseGear,P=pts(o),bl=o.userData.belays||[];
const bunts=rec.bunts||[];
for(const side of['port','starboard']){const nS=bunts.filter(b=>b.side===side).length;if(nS<2)say(v.id,'too few buntlines',`${at}: ${nS} buntline(s) on the ${side} side (two or more wanted)`);}
const clewY=(rec.clews&&rec.clews.length?rec.clews:(cm[0]&&cm[0].userData.courseGear.clews)||[]).map(c=>c.clew[1]);
for(const b of bunts){
for(const[nm,q]of[['foot',b.foot],['top block',b.top]]){const d=near(P,q);if(d>.10)say(v.id,'course gear drawn elsewhere',`${at}, the ${b.side} buntline at ${b.at}: its ${nm} [${q}] has its nearest Buntlines vertex ${d.toFixed(3)} m away`);}
if(yd&&clewY.length){const drop=yd.c.y-Math.min(...clewY),under=(yd.c.y-b.foot[1])/ drop;
if(under<.55||under>1.05)say(v.id,'a buntline that does not start at the foot',`${at}, the ${b.side} buntline at ${b.at}: its foot [${b.foot}] hangs ${under.toFixed(2)} of the clew's drop under the yard (0.55–1.05 wanted)`);}
if(yd&&b.top[1]<yd.c.y+.5)say(v.id,'a buntline block under the yard',`${at}, the ${b.side} buntline at ${b.at}: its top block [${b.top}] stands ${(b.top[1] - yd.c.y).toFixed(2)} m over the yard (0.5 or more wanted, under the top)`);
if(Math.hypot(b.top[0]-xm,b.top[2])>.8)say(v.id,'a buntline block off the mast',`${at}, the ${b.side} buntline at ${b.at}: its top block is ${Math.hypot(b.top[0] - xm, b.top[2]).toFixed(2)} m from the mast's station in plan`);
if(!blocks.some(q=>D3(q.at,b.top)<.05))say(v.id,'a turn with no block',`${at}, the ${b.side} buntline at ${b.at} turns at [${b.top}] and no Blocks mesh records a block there`);
}
for(const b of bl)if(!(b.tier>0)&&b.rail!=='fife')say(v.id,'course gear made fast off the fife rail',`${at}: the ${b.side} buntline belays on rail '${b.rail}'`);
if(bl.filter(b=>!(b.tier>0)).length<bunts.length)say(v.id,'buntlines belayed nowhere',`${at}: ${bunts.length} course buntlines recorded and ${bl.filter(b => !(b.tier > 0)).length} belay(s) on the course tier`);
}
}
}
}
{
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
const pts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const fifePinsM=[],clewM=[],buntM=[],sheetM=[],blockM=[],yardM=[],topG=[];
g.traverse(o=>{const p=tagOf(o);if(!p)return;
if(!o.isMesh){if(p.key==='top'&&p.name==='Top')topG.push(new THREE.Box3().setFromObject(o));return;}
if(p.key==='fifeRail'&&p.name==='Fife rail pins')fifePinsM.push(o);
else if(p.key==='clewline')clewM.push(o);
else if(p.key==='buntline')buntM.push(o);
else if(p.key==='sheet')sheetM.push(o);
else if(p.key==='block')blockM.push(o);
else if(p.key==='yard'&&p.name==='Yard')yardM.push(o);});
if(fifePinsM.length){
const L=H.lwl||H.loa;
const D3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const near=(P,c)=>{let d=1e9;for(const q of P)d=Math.min(d,Math.hypot(q.x-c[0],q.y-c[1],q.z-c[2]));return d;};
const blocks=[].concat(...blockM.map(o=>o.userData.blocks||[]));
const sheetP=[].concat(...sheetM.map(pts));
const axisOf=P=>{const c=new THREE.Vector3();for(const q of P)c.add(q);c.divideScalar(P.length);
let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;for(const q of P){const a=q.x-c.x,b=q.y-c.y,e=q.z-c.z;xx+=a*a;xy+=a*b;xz+=a*e;yy+=b*b;yz+=b*e;zz+=e*e;}
let d=new THREE.Vector3(1,0,0);for(let it=0;it<30;it++){d.set(xx*d.x+xy*d.y+xz*d.z,xy*d.x+yy*d.y+yz*d.z,xz*d.x+yz*d.y+zz*d.z).normalize();}
let tMin=1e9,tMax=-1e9;for(const q of P){const t=q.clone().sub(c).dot(d);tMin=Math.min(tMin,t);tMax=Math.max(tMax,t);}
let rMax=0;for(const q of P){const w=q.clone().sub(c);const t=w.dot(d);if(Math.abs(t)<(tMax-tMin)*.1)rMax=Math.max(rMax,w.sub(d.clone().multiplyScalar(t)).length());}
return{c,d,half:(tMax-tMin)/2,r:rMax};};
const yards=yardM.map(o=>axisOf(pts(o))).filter(y=>Math.abs(y.c.z)<.3&&Math.abs(y.d.z)>=.85);
const onYard=(q,yd)=>{const w=new THREE.Vector3(q[0]-yd.c.x,q[1]-yd.c.y,q[2]-yd.c.z);const t=w.dot(yd.d);return{off:w.clone().sub(yd.d.clone().multiplyScalar(t)).length(),frac:Math.abs(t)/ yd.half};};
for(let i=0;i<(H.masts||[]).length;i++){
const m=H.masts[i];if(m.rig!=='square'||!(m.yards||[]).length||m.yards.length<2)continue;
const xm=(m.at-.5)*L,at=`mast ${i} (station ${m.at})`;
const cm=clewM.filter(o=>o.userData.courseGear&&o.userData.courseGear.mast===i);
const bm=buntM.filter(o=>o.userData.courseGear&&o.userData.courseGear.mast===i);
const tiers=(cm[0]&&cm[0].userData.courseGear.tiers)||(bm[0]&&bm[0].userData.courseGear.tiers)||[];
const cand=yards.filter(y=>Math.abs(y.c.x-xm)<1.5).sort((a,b)=>a.c.y-b.c.y);
const top=topG.filter(b=>Math.abs((b.min.x+b.max.x)/2-xm)<2.0).sort((a,b)=>a.min.y-b.min.y)[0]||null;
let anyUpper=false;
for(let k=1;k<m.yards.length;k++){
const name=m.yards[k],tk=`${at}, tier ${k} (${name})`;
const t=tiers.find(q=>q.k===k);
if(!t||!t.clews||!t.clews.length){say(v.id,'an upper sail with no clewlines',`${tk}: a fife rail and ${m.yards.length} yards, and no clewline is recorded for this tier — its clews cannot be hauled up to the yard`);}
if(!t||!t.bunts||!t.bunts.length){say(v.id,'an upper sail with no buntlines',`${tk}: a fife rail and ${m.yards.length} yards, and no buntline is recorded for this tier — its foot cannot be lifted to the yard`);}
if(!t)continue;
anyUpper=true;
const yd=cand[k]||null;
if(!yd){say(v.id,'upper gear with no yard',`${tk}: no ${k + 1}th Yard mesh within 1.5 m of the station to read the blocks against`);continue;}
const cP=[].concat(...cm.map(pts)),bP=[].concat(...bm.map(pts));
for(const c of t.clews||[]){
const dS=near(sheetP,c.clew);
if(dS>.10)say(v.id,'an upper clewline that does not start at the clew',`${tk}, ${c.side}: the recorded clew [${c.clew}] is ${dS.toFixed(3)} m from the nearest Sheets vertex`);
for(const[nm,q]of[['clew',c.clew],['block',c.block],['mast lead',c.mastBlock]]){const d=near(cP,q);if(d>.10)say(v.id,'upper gear drawn elsewhere',`${tk}, the ${c.side} clewline's ${nm} [${q}]: nearest Clewlines vertex ${d.toFixed(3)} m away`);}
const oy=onYard(c.block,yd);
if(oy.off>yd.r+.20||oy.frac<.03||oy.frac>.35)say(v.id,'an upper clewline block off the yard\'s quarter',`${tk}, ${c.side}: the block [${c.block}] stands ${oy.off.toFixed(2)} m off the yard's axis (radius ${yd.r.toFixed(2)}) at ${oy.frac.toFixed(2)} of the half-yard (0.03–0.35 wanted)`);
if(Math.hypot(c.mastBlock[0]-yd.c.x,c.mastBlock[2])>.6)say(v.id,'an upper clewline lead off the mast',`${tk}, ${c.side}: the lead block [${c.mastBlock}] is ${Math.hypot(c.mastBlock[0] - yd.c.x, c.mastBlock[2]).toFixed(2)} m from the yard's slings in plan (the raked axis at this height, not the foot's station)`);
for(const q of[c.block,c.mastBlock])if(!blocks.some(b=>D3(b.at,q)<.05))say(v.id,'a turn with no block',`${tk}, the ${c.side} clewline turns at [${q}] and no Blocks mesh records a block there`);
}
const clewY=(t.clews||[]).map(c=>c.clew[1]);
for(const side of['port','starboard']){const nS=(t.bunts||[]).filter(b=>b.side===side).length;if(nS<1)say(v.id,'too few upper buntlines',`${tk}: no buntline on the ${side} side (one or more wanted)`);}
for(const b of t.bunts||[]){
for(const[nm,q]of[['foot',b.foot],['yard block',b.top],['mast lead',b.mastBlock]]){if(!q){say(v.id,'upper gear drawn elsewhere',`${tk}, the ${b.side} buntline at ${b.at}: no ${nm} recorded`);continue;}const d=near(bP,q);if(d>.10)say(v.id,'upper gear drawn elsewhere',`${tk}, the ${b.side} buntline at ${b.at}: its ${nm} [${q}] has its nearest Buntlines vertex ${d.toFixed(3)} m away`);}
if(clewY.length){const drop=yd.c.y-Math.min(...clewY),under=(yd.c.y-b.foot[1])/ drop;
if(under<.55||under>1.05)say(v.id,'an upper buntline that does not start at the foot',`${tk}, the ${b.side} buntline at ${b.at}: its foot [${b.foot}] hangs ${under.toFixed(2)} of the clew's drop under the yard (0.55–1.05 wanted)`);}
const oy=onYard(b.top,yd);
if(oy.off>yd.r+.20||oy.frac>.30)say(v.id,'an upper buntline block off its yard',`${tk}, the ${b.side} buntline at ${b.at}: its block [${b.top}] stands ${oy.off.toFixed(2)} m off the yard's axis at ${oy.frac.toFixed(2)} of the half-yard (on the yard within 0.30 of the slings wanted)`);
if(b.mastBlock&&Math.hypot(b.mastBlock[0]-yd.c.x,b.mastBlock[2])>.6)say(v.id,'an upper buntline lead off the mast',`${tk}, the ${b.side} buntline at ${b.at}: its lead is ${Math.hypot(b.mastBlock[0] - yd.c.x, b.mastBlock[2]).toFixed(2)} m from the yard's slings in plan`);
for(const q of[b.top,b.mastBlock])if(q&&!blocks.some(r=>D3(r.at,q)<.05))say(v.id,'a turn with no block',`${tk}, the ${b.side} buntline at ${b.at} turns at [${q}] and no Blocks mesh records a block there`);
}
const wantLeads=(t.clews||[]).length+(t.bunts||[]).length;
if(top&&yd.c.y>top.max.y){
if(!t.overTop||(t.leads||[]).length<wantLeads)say(v.id,'an upper fall through the top',`${tk}: the yard stands ${(yd.c.y - top.max.y).toFixed(2)} m over the top and ${(t.leads || []).length} of ${wantLeads} falls record a lead over its rim`);
for(const ld of t.leads||[]){
const P=ld.part==='clewline'?cP:bP;
for(const[nm,q]of[['rim lead',ld.rim],['under lead',ld.under]]){const d=near(P,q);if(d>.10)say(v.id,'upper gear drawn elsewhere',`${tk}, the ${ld.side} ${ld.part}'s ${nm} [${q}]: nearest vertex of its mesh ${d.toFixed(3)} m away`);
if(!blocks.some(r=>D3(r.at,q)<.05))say(v.id,'a turn with no block',`${tk}, the ${ld.side} ${ld.part} turns at its ${nm} [${q}] and no Blocks mesh records a block there`);}
if(ld.rim[1]<top.max.y||ld.rim[0]<top.max.x)say(v.id,'a rim lead not over the top\'s after edge',`${tk}, the ${ld.side} ${ld.part}: its rim lead [${ld.rim}] is not over the top (top y ${top.min.y.toFixed(2)}–${top.max.y.toFixed(2)}, after edge x ${top.max.x.toFixed(2)})`);
if(ld.under[1]>top.min.y)say(v.id,'an under lead not under the top',`${tk}, the ${ld.side} ${ld.part}: its under lead [${ld.under}] stands over the top's underside ${top.min.y.toFixed(2)}`);
}
}
const belaysK=[].concat(...cm.map(o=>(o.userData.belays||[]).filter(b=>b.tier===k)), ...bm.map(o=>(o.userData.belays||[]).filter(b=>b.tier===k)));
if(belaysK.length<wantLeads)say(v.id,'upper gear belayed nowhere',`${tk}: ${wantLeads} falls and ${belaysK.length} belay(s) recorded for the tier`);
for(const b of belaysK)if(b.rail!=='fife'&&b.rail!=='pin')say(v.id,'upper gear made fast off any rail',`${tk}: the ${b.side} ${b.part} belays on rail '${b.rail}'`);
}
if(anyUpper&&!m.upperGear)say(v.id,'upper gear with no answer',`${at}: clewlines and buntlines drawn on the tiers above the course and masts[${i}] says nothing of them (upperGear: figures per tier, or a provenance naming the plate read)`);
}
}
}
{
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
const pts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const pinsM=[],ropeM=[],coilM=[],deckM=[];
g.traverse(o=>{const p=tagOf(o);if(!o.isMesh||!p)return;
if((p.key==='pinRail'&&p.name==='Belaying pins')||(p.key==='fifeRail'&&p.name==='Fife rail pins')||(p.key==='mastBitts'&&p.name==='Bitt pins'))pinsM.push(o);
else if(p.key==='sheet'||p.key==='tack'||p.key==='halyard'||p.key==='brace'
||p.key==='throatHalyard'||p.key==='peakHalyard'||p.key==='jeers'
||p.key==='clewline'||p.key==='buntline')ropeM.push(o);
else if(p.key==='coil')coilM.push(o);
else if(p.key==='deck'&&!/Waterplane|Gunwale|log/i.test(p.name||''))deckM.push(o);});
let pins=[].concat(...pinsM.map(o=>o.userData.pins||[]));
if(pinsM.length&&!pins.length){
say(v.id,'belaying pins with no record of their centres',`${pinsM.length} Belaying pins mesh(es) and no userData.pins on any: the falls cannot be read against them except by their vertices`);
for(const o of pinsM){const P=pts(o);for(let k=0;k<P.length;k+=4)pins.push([P[k].x,P[k].y,P[k].z]);}
}
const belays=[].concat(...ropeM.map(o=>(o.userData.belays||[]).map(b=>Object.assign({mesh:o},b))));
const squareMast=(H.masts||[]).some(m=>m.rig==='square');
if(!pins.length){
if(belays.length)say(v.id,'a fall belayed on a hull with no pins',`${belays.length} belay record(s) on sheet/tack/halyard meshes and no Belaying pins mesh`);
if(coilM.length)say(v.id,'a coil where there is no pin rail',`${coilM.length} Coils mesh(es) and no Belaying pins mesh`);
}else{
const near=q=>{let bp=null,bd=1e9;for(const p of pins){const d=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(d<bd){bd=d;bp=p;}}return{p:bp,d:bd};};
if(squareMast&&!belays.length)say(v.id,'a pin rail with nothing belayed',`${pins.length} pins, a square-rigged mast, and no sheet, tack, halyard or brace made fast to any of them`);
const braceM=ropeM.filter(o=>tagOf(o).key==='brace');
if(braceM.length&&!braceM.some(o=>(o.userData.belays||[]).length))
say(v.id,'braces belayed nowhere',`${pins.length} pins and a Braces mesh with no belay record — the braces end in the air over the deck`);
const used=new Map();
for(const b of belays){
const at=`the ${b.side} ${b.part} of mast ${b.mast}`;
const{d}=near(b.pin);
if(d>.05)say(v.id,'a fall belayed to no pin',`${at}: its recorded pin [${b.pin}] is ${d.toFixed(3)} m from the nearest built pin`);
const key=b.pin.join(',');if(used.has(key))say(v.id,'two falls on one pin',`${at} and ${used.get(key)} share the pin at [${b.pin}]`);used.set(key,at);
const over=b.head[1]-b.pin[1];
if(over<.10||over>.30)say(v.id,'a fall made fast off the pin',`${at}: its head stands ${over.toFixed(3)} m over the pin's centre (0.10–0.30 is the pin's upper half)`);
const P=pts(b.mesh);let bd2=1e9;for(const q of P)bd2=Math.min(bd2,Math.hypot(q.x-b.head[0],q.y-b.head[1],q.z-b.head[2]));
if(bd2>.08)say(v.id,'a fall that does not reach its pin',`${at}: the nearest vertex of its mesh is ${bd2.toFixed(3)} m from the recorded head [${b.head}]`);
}
for(const o of ropeM){
const P=pts(o);if(!P.length)continue;
const PB=H.spritGear&&tagOf(o).key==='tack'?P.filter(q=>q.x>H.stem.fpX):P;
let lo=PB[0];for(const q of PB)if(q.y<lo.y)lo=q;
const{p}=near([lo.x,lo.y,lo.z]);
if(p&&lo.y<p[1]-.15)say(v.id,'a fall ending under the pin rail',`${(tagOf(o).name || tagOf(o).key)}: its lowest vertex y ${lo.y.toFixed(2)} at x ${lo.x.toFixed(2)}, |z| ${Math.abs(lo.z).toFixed(2)} lies ${(p[1] - lo.y).toFixed(2)} m under the nearest pin's centre — a fall through the rail to the deck`);
}
if(belays.length&&!coilM.length)say(v.id,'belayed pins with no coils',`${belays.length} falls made fast and no Coils mesh`);
if(coilM.length){
const C=[].concat(...coilM.map(pts));
let deckPts=null;
const deckAtX=xq=>{const iD=islandDeckAtX(H,xq,g);if(iD!==null)return iD;if(!deckPts)deckPts=[].concat(...deckM.map(pts));
let e=1e9,best=.5;for(const q of deckPts){const d=Math.abs(q.x-xq);
if(d<best-1e-6){best=d;e=q.y;}else if(d<=best+1e-6)e=Math.min(e,q.y);}return e;};
const nC=coilM.reduce((a,o)=>a+(o.userData.coils||[]).length,0);
if(nC!==belays.length)say(v.id,'coils and belays disagree',`${nC} coil(s) recorded on the Coils mesh, ${belays.length} fall(s) belayed`);
for(const b of belays){
const at=`the coil of the ${b.side} ${b.part} of mast ${b.mast}`;
const Q=C.filter(q=>Math.sign(q.z)===Math.sign(b.pin[2])&&Math.abs(q.x-b.pin[0]-(b.coil?b.coil.dx:0))<.16&&Math.abs(q.z-b.pin[2])<.12);
if(!Q.length){say(v.id,'a belayed pin with no coil',`${at}: no Coils vertex within 0.16 m of the pin at [${b.pin}]`);continue;}
let top=-1e9,bot=1e9;for(const q of Q){top=Math.max(top,q.y);bot=Math.min(bot,q.y);}
const under=b.pin[1]-top;
if(under<.05||under>.20)say(v.id,'a coil off its pin',`${at}: its top at y ${top.toFixed(3)} hangs ${under.toFixed(3)} m under the pin's centre (0.05–0.20 wanted: on the pin, under the rail)`);
const e=b.yDeck!==undefined?b.yDeck:deckAtX(b.pin[0]);
if(e<1e8&&bot<e+.10)say(v.id,'a coil on the deck',`${at}: its bottom at y ${bot.toFixed(3)} against the deck's edge at ${e.toFixed(3)}`);
}
}
}
}
if(H.deck&&H.deck.belowSheerM){
if(!H.deck.provenance)
say(v.id,'a deck depth with no provenance',
`deck.belowSheerM ${H.deck.belowSheerM} declared, deck.provenance absent — the deck lowered under the skin on no stated ground`);
const world=o=>{
const a=o.geometry.attributes.position,out=[],vv=new THREE.Vector3();
o.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
for(let i=0;i<a.count;i++){vv.set(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push([vv.x,vv.y,vv.z]);}
return out;
};
const deckMeshes=[];g.traverse(o=>{const p=tagOf(o);
if(o.isMesh&&p&&p.key==='deck'&&!/Waterplane|Gunwale|log/i.test(p.name||''))deckMeshes.push(o);});
const dv=[].concat(...deckMeshes.map(world));
const deckEdgeNear=x=>{let e=1e9,best=.5;for(const q of dv){const d=Math.abs(q[0]-x);
if(d<best-1e-6){best=d;e=q[1];}else if(d<=best+1e-6)e=Math.min(e,q[1]);}return e;};
const FEET=/^(Deckhouse|Funnel|The wheel|Boat skids|Windlass|Compass platform)$/;
const feet=new Map();
g.traverse(o=>{const p=tagOf(o);if(!(o.isMesh&&p&&FEET.test(p.name||'')))return;
const w=world(o);if(!w.length)return;
let y0=1e9,xs=0;for(const q of w){y0=Math.min(y0,q[1]);xs+=q[0];}
const f=feet.get(p.name)||{y0:1e9,x:0,n:0};
if(y0<f.y0){f.y0=y0;f.x=xs/ w.length;}f.n++;feet.set(p.name,f);});
const allow=Math.max(.45,.5*H.deck.belowSheerM);
for(const[name,f]of feet){
const e=dv.length?deckEdgeNear(f.x):1e9;if(e>1e8)continue;
if(f.y0-e>allow)
say(v.id,'a fitting standing on the sheer of a bulwarked hull',
`${name} (${f.n} mesh${f.n > 1 ? 'es' : ''}) foot ${f.y0.toFixed(2)} m, the deck's edge ${e.toFixed(2)} at x ${f.x.toFixed(1)}: ${(f.y0 - e).toFixed(2)} m over it, ${allow.toFixed(2)} allowed where the cap stands ${H.deck.belowSheerM} over the deck`);
}
}
{
const SR=H.stationRead;
const plateRead=(H.masts||[]).some(m=>/^PLATE READ/.test(m.yardFracsProvenance||''));
if((plateRead||SR)&&!H.stationProvenance)
say(v.id,'a rig read off a plate whose mast stations carry no provenance',
`${plateRead ? "a mast's yardFracsProvenance is a PLATE READ" : 'hull.stationRead is present'} and hull.stationProvenance is absent`);
if(SR){
(H.masts||[]).forEach((mk,i)=>{
const rk=(SR.rakeDeg||[])[i];
if(rk!==undefined&&Math.abs((mk.rake||0)-rk)>.15)
say(v.id,'a mast rake off its own read',`masts[${i}] rake ${mk.rake || 0} deg against the read's ${rk}`);
});
const xHead=loftDeckX(H,0);
const feet={};
g.traverse(o=>{const s=o.isMesh&&o.userData.seg;if(s&&s.si===0&&s.footX!==undefined&&feet[s.mi]===undefined)feet[s.mi]=s.footX;});
(H.masts||[]).forEach((mk,i)=>{
const col=(SR.cols||[])[i];
if(col===undefined){say(v.id,'a mast with no station read',`masts[${i}]: hull.stationRead.cols has no column for it`);return;}
if(feet[i]===undefined){say(v.id,'a mast with no segment foot to read its station off',`masts[${i}]`);return;}
const xPlate=xHead+(col-SR.stemHeadCol)/ SR.pxPerMAlongHull;
if(Math.abs(feet[i]-xPlate)>.3)
say(v.id,'a mast built off its read',
`masts[${i}] at ${mk.at}: its first segment's foot stands at x ${feet[i].toFixed(2)} in hull space, ${(feet[i] - xHead).toFixed(1)} m abaft the loft's stem head; the plate's column ${col} puts it ${((col - SR.stemHeadCol) / SR.pxPerMAlongHull).toFixed(1)} m abaft (${(feet[i] - xPlate).toFixed(2)} m off)`);
});
}
}
{
g.updateMatrixWorld(true);
const invB=new THREE.Matrix4().copy(g.matrixWorld).invert(),P=new THREE.Vector3();
const boats=[],segs0=[];
g.traverse(o=>{if(!o.isMesh)return;
if(o.userData.part&&o.userData.part.key==='boat'&&o.userData.part.name==="Ship's boat")boats.push(o);
const s=o.userData.seg;if(s&&s.si===0)segs0.push({s,r:(o.geometry.parameters||{}).radiusBottom||0});});
boats.forEach(bo=>{
const M=new THREE.Matrix4().multiplyMatrices(invB,bo.matrixWorld),A=bo.geometry.attributes.position;
let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity,y0=Infinity,y1=-Infinity;
for(let k=0;k<A.count;k++){P.fromBufferAttribute(A,k).applyMatrix4(M);
x0=Math.min(x0,P.x);x1=Math.max(x1,P.x);z0=Math.min(z0,P.z);z1=Math.max(z1,P.z);y0=Math.min(y0,P.y);y1=Math.max(y1,P.y);}
segs0.forEach(({s,r})=>{
if(s.footX+r>x0&&s.footX-r<x1&&z0<r&&z1>-r&&s.footY<y1&&s.headY>y0)
say(v.id,"a mast through the ship's boat",`masts[${s.mi}] foot at x ${s.footX.toFixed(2)} (radius ${r.toFixed(2)}) stands inside the ship's boat at x ${x0.toFixed(2)} to ${x1.toFixed(2)}`);
});
});
}
{
const FR=H.funnelRead;
if(!FR&&H.funnels&&H.islands&&H.islands.plate)
say(v.id,'funnels on a side-plan hull with no read of their own','hull.islands.plate is present and hull.funnelRead is absent');
if(FR){
const stacks=[];
g.updateMatrixWorld(true);
const invF=new THREE.Matrix4().copy(g.matrixWorld).invert();
g.traverse(o=>{if(o.isMesh&&o.userData.part&&o.userData.part.name==='Funnel')stacks.push(o);});
if(stacks.length!==(FR.cols||[]).length)
say(v.id,'a funnel read that does not match the funnels built',`${(FR.cols || []).length} columns read, ${stacks.length} stacks built`);
else{
const xHeadF=loftDeckX(H,0),P=new THREE.Vector3();
stacks.forEach((m,i)=>{
const M=new THREE.Matrix4().multiplyMatrices(invF,m.matrixWorld),A=m.geometry.attributes.position;
let y0=Infinity,y1=-Infinity;
for(let k=0;k<A.count;k++){P.fromBufferAttribute(A,k).applyMatrix4(M);y0=Math.min(y0,P.y);y1=Math.max(y1,P.y);}
let a0=Infinity,b0=-Infinity,a1=Infinity,b1=-Infinity;
for(let k=0;k<A.count;k++){P.fromBufferAttribute(A,k).applyMatrix4(M);
if(P.y<y0+.02){a0=Math.min(a0,P.x);b0=Math.max(b0,P.x);}
if(P.y>y1-.02){a1=Math.min(a1,P.x);b1=Math.max(b1,P.x);}}
const c0=(a0+b0)/2,c1=(a1+b1)/2,built=c0+(c1-c0)*(FR.yM-y0)/(y1-y0);
const plate=xHeadF+(FR.cols[i]-FR.stemHeadCol)/ FR.pxPerMAlongHull;
if(Math.abs(built-plate)>.25)
say(v.id,'a funnel built off its read',`funnel ${i + 1}: its axis at y ${FR.yM} stands at x ${built.toFixed(2)}; the plan's column ${FR.cols[i]} puts it at ${plate.toFixed(2)} (${(built - plate).toFixed(2)} m off)`);
});
}
}
}
{
if(H.funnelRead&&H.funnelTopM===undefined)
say(v.id,'funnel stations read with no head height','hull.funnelRead is present and hull.funnelTopM is absent');
if(H.funnelTopM!==undefined){
g.updateMatrixWorld(true);
const invT=new THREE.Matrix4().copy(g.matrixWorld).invert(),P=new THREE.Vector3();
let n=0;
g.traverse(o=>{
if(!o.isMesh||!o.userData.part||o.userData.part.name!=='Funnel')return;
n++;
const M=new THREE.Matrix4().multiplyMatrices(invT,o.matrixWorld),A=o.geometry.attributes.position;
let top=-Infinity;
for(let k=0;k<A.count;k++)top=Math.max(top,P.fromBufferAttribute(A,k).applyMatrix4(M).y);
if(Math.abs(top-H.funnelTopM)>.15)
say(v.id,'a funnel head off its recorded height',`funnel ${n}: head at ${top.toFixed(2)} m over the water, the record says ${H.funnelTopM} m (${(top - H.funnelTopM).toFixed(2)} m off)`);
});
if(!n)say(v.id,'a funnel head height with no funnel built','hull.funnelTopM is present and no Funnel mesh was found');
}
}
(H.masts||[]).forEach((mk,mi)=>{
if(!mk.crowsNest)return;
const CN=mk.crowsNest;
if(CN===true||!CN.read){if(H.stationRead)say(v.id,"a crow's nest with no read on a plate-read mast",`masts[${mi}].crowsNest carries no plate read`);return;}
g.updateMatrixWorld(true);
const invN=new THREE.Matrix4().copy(g.matrixWorld).invert(),bN=new THREE.Box3(),P=new THREE.Vector3();
let seg0=null;
g.traverse(o=>{if(!o.isMesh)return;
if(o.userData.part&&o.userData.part.name==="Crow's nest"){const A=o.geometry.attributes.position,M=new THREE.Matrix4().multiplyMatrices(invN,o.matrixWorld);for(let k=0;k<A.count;k++)bN.expandByPoint(P.fromBufferAttribute(A,k).applyMatrix4(M));}
const s=o.userData.seg;if(s&&s.mi===mi&&s.si===0)seg0=o;});
if(bN.isEmpty()){say(v.id,"a crow's nest recorded and not built",`masts[${mi}]`);return;}
const R=CN.read,plateY=(R.wlRow-(R.topRow+R.footRow)/2)/ R.pxPerM,yC=(bN.min.y+bN.max.y)/2;
if(Math.abs(yC-plateY)>.2)say(v.id,"a crow's nest built off its read",`its centre stands ${yC.toFixed(2)} m over the water; the plan's rows put it at ${plateY.toFixed(2)}`);
if(seg0){
const A=seg0.geometry.attributes.position,M=new THREE.Matrix4().multiplyMatrices(invN,seg0.matrixWorld);
let yLo=Infinity,yHi=-Infinity;
for(let k=0;k<A.count;k++){P.fromBufferAttribute(A,k).applyMatrix4(M);yLo=Math.min(yLo,P.y);yHi=Math.max(yHi,P.y);}
const yMid=(yLo+yHi)/2;let f0=null,f1=null;
for(let k=0;k<A.count;k++){P.fromBufferAttribute(A,k).applyMatrix4(M);
if(P.y<yMid){if(!f0||P.x<f0.x)f0={x:P.x,y:P.y};}
else if(!f1||P.x<f1.x)f1={x:P.x,y:P.y};}
const face=f0.x+(f1.x-f0.x)*(yC-f0.y)/(f1.y-f0.y);
if(bN.max.x<face-.02||bN.max.x>face+.15)say(v.id,"a crow's nest off its mast",`its aft edge is at x ${bN.max.x.toFixed(2)}; the mast's fore face at that height is at ${face.toFixed(2)}`);
}
});
if(!(H.deck&&H.deck.belowSheerM>0)){
const texts=[H.mastProvenance||''].concat((H.masts||[]).map(m=>(m.yardFracsProvenance||'')+' '+(m.truckProvenance||'')));
const re=/bulwark depth of ([0-9.]+) m|rail \+ ([0-9.]+) m/;
for(let i=0;i<texts.length;i++){
const mm=re.exec(texts[i]);if(!mm)continue;
const d=mm[1]||mm[2];
say(v.id,'a rig read over a deck the model draws at the cap',
`${i === 0 ? 'mastProvenance' : 'mast ' + (i - 1) + "'s provenance"} places the read's datum ${d} m under the cap rail and the record has no deck.belowSheerM: the masts stand on the skin's top, ${d} m over the deck the plate read them from`);
break;
}
}
{
const stations=(H.masts||[])
.map(mk=>({mk,x:(mk.at-.5)*H.lwl}))
.filter(s=>s.mk.rig==='square');
if(stations.some(s=>s.mk.yards)){
const count=new Map(stations.map(s=>[s.mk,0]));
g.traverse(o=>{
if(!o.isMesh||o.userData.kind!=='square')return;
let best=null,bd=Infinity;
for(const s of stations){
const d=Math.abs(o.position.x-s.x);
if(d<bd){bd=d;best=s;}
}
if(best)count.set(best.mk,count.get(best.mk)+1);
});
for(const s of stations){
if(!s.mk.yards)continue;
const tiers=count.get(s.mk);
if(tiers!==s.mk.yards.length)
say(v.id,'square tiers miscounted',
`${s.mk.yards.length} yards in the record at u=${s.mk.at}, ${tiers} sails crossed`);
}
}
}
(H.masts||[]).forEach((mk,mi)=>{
if(mk.rig!=='square'||!Array.isArray(mk.yards))return;
const at=`masts[${mi}] (station ${mk.at})`;
if(!mk.yardsProvenance)
say(v.id,'a yard list with no provenance',
`${at}: yards [${mk.yards.join(', ')}] declared, yardsProvenance absent — a class list reads as the record`);
if(mk.yardsRead!==undefined&&mk.yardsRead!==mk.yards.length)
say(v.id,'a yard list its own plate read denies',
`${at}: ${mk.yards.length} yards listed [${mk.yards.join(', ')}] against yardsRead ${mk.yardsRead}, the count read off the plates yardsProvenance names`);
const KNOWN=['course','ltop','utop','top','ltg','utg','tg','royal'];
mk.yards.filter(nm=>!KNOWN.includes(nm)).forEach(nm=>
say(v.id,'a yard the plan does not cross',`${at}: '${nm}' is not a yard the builder's plan knows; it drops out of the rig silently`));
});
{
const yardM=[];g.traverse(o=>{if(o.isMesh&&o.userData.yardFrac)yardM.push(o);});
(H.masts||[]).forEach((mk,mi)=>{
if(mk.rig!=='square'||!Array.isArray(mk.yards))return;
const at=`masts[${mi}] (station ${mk.at})`;
if(!mk.yardFracsProvenance)
say(v.id,'yard fractions with no answer',
`${at}: ${mk.yards.length} yards crossed at the plan's class fractions of the truck and the record says nothing of where they hang (yardFracs per yard with a provenance naming the plate read, or a provenance saying the class fractions stand unread)`);
const rec=mk.yardFracs||{};
Object.keys(rec).forEach(nm=>{if(!mk.yards.includes(nm))
say(v.id,'a yard fraction for a yard not crossed',`${at}: yardFracs.${nm} = ${rec[nm]} and '${nm}' is not in the yard list [${mk.yards.join(', ')}]`);});
const mine=yardM.filter(o=>o.userData.yardFrac.mast===mi);
if(mine.length!==mk.yards.length)
say(v.id,'yards miscounted against the list',`${at}: ${mine.length} yard meshes on this mast record where they hang, ${mk.yards.length} listed`);
for(const o of mine){
const f=o.userData.yardFrac,tk=`${at}, yard '${f.name}'`;
const want=typeof rec[f.name]==='number'?rec[f.name]:null;
if(want!==null&&(f.from!=='record'||Math.abs(f.frac-want)>1e-6))
say(v.id,'a recorded yard fraction not drawn',`${tk}: the record hangs it at ${want} of the truck and the yard is drawn at ${f.frac} (${f.from})`);
if(want===null&&f.from==='record')
say(v.id,'a yard fraction drawn with no record',`${tk}: drawn as the record's ${f.frac} and the record gives no fraction for this yard`);
if(Math.abs(o.position.y-f.y)>.02)
say(v.id,'a yard drawn off its record',`${tk}: the mesh sits at y ${o.position.y.toFixed(3)} and its own record says ${f.y.toFixed(3)}`);
if(f.hoist==='fixed'&&f.from!=='section'&&Math.abs(o.position.y-(f.base+f.T*f.frac))>.05)
say(v.id,'a fixed yard off its fraction',`${tk}: at y ${o.position.y.toFixed(3)}; base ${f.base.toFixed(2)} + T ${f.T.toFixed(2)} x ${f.frac} = ${(f.base + f.T * f.frac).toFixed(3)}`);
}
});
}
{
const segBy={};g.traverse(o=>{const sg=o.isMesh&&o.userData.seg;if(sg)(segBy[sg.mi]=segBy[sg.mi]||[])[sg.si]=sg;});
const yd=[];g.traverse(o=>{if(o.isMesh&&(o.userData.yardFrac||o.userData.lowered)&&o.userData.slung)yd.push(o);});
const HO={utop:1,top:1,tg:2,utg:2,royal:2},FX={ltop:0,ltg:1};
(H.masts||[]).forEach((mk,mi)=>{
if(mk.rig!=='square')return;
const sg=(segBy[mi]||[]).filter(Boolean),last=sg.length-1,at=`masts[${mi}] (station ${mk.at})`;
const mine=yd.filter(o=>(o.userData.yardFrac?o.userData.yardFrac.mast:o.userData.lowered.mast)===mi);
for(const o of mine){
const L=o.userData.lowered,f=o.userData.yardFrac;
if(!L||L.lowered!==false||(f&&f.from==='record'))continue;
const sc=Math.min(L.tie,last);if(sc<1||!sg[sc-1])continue;
const R=o.userData.slung.yardR,clear=o.position.y-R-sg[sc-1].headY;
if(clear<.05)
say(v.id,'a set hoisting yard inside the doubling',`${at}, yard '${f ? f.name : 'tier ' + L.tie}': its spar's foot ${clear.toFixed(2)} m over the cap of section ${sc - 1} (${sg[sc - 1].headY.toFixed(2)}), under which a yard riding section ${sc} cannot travel`);
}
if(!Array.isArray(mk.yards)||last<1)return;
const rec=mk.yardFracs||{};
if(Object.keys(rec).some(nm=>nm!=='course'&&mk.yards.includes(nm)))return;
const groups={};
for(const o of mine){
const f=o.userData.yardFrac;if(!f||f.name==='course')continue;
const tk=`${at}, yard '${f.name}'`,R=o.userData.slung.yardR,y=o.position.y;
if(f.from!=='section'){say(v.id,"a doubled-rig yard hung at the plan's fraction",`${tk}: drawn from '${f.from}' at ${f.frac} of the truck, y ${y.toFixed(2)}`);continue;}
if(FX[f.name]!==undefined){const k=FX[f.name];if(k>=last)continue;
const want=sg[k].headY+R+.02;
if(Math.abs(y-want)>.03)say(v.id,'a fixed yard off its cap',`${tk}: y ${y.toFixed(3)}, the cap of section ${k} at ${sg[k].headY.toFixed(3)} puts it at ${want.toFixed(3)}`);
}else if(HO[f.name]){const sc=Math.min(HO[f.name],last);(groups[sc]=groups[sc]||[]).push(o);}
}
Object.keys(groups).forEach(k=>{const sc=+k,top=groups[k].reduce((a,b)=>b.position.y>a.position.y?b:a);
const want=sg[sc].headY-.12*(sg[sc].headY-sg[sc].footY);
if(Math.abs(top.position.y-want)>.03)
say(v.id,'a set hoisting yard not atrip',`${at}, yard '${top.userData.yardFrac.name}': y ${top.position.y.toFixed(3)}, 0.88 of section ${sc} is ${want.toFixed(3)}`);});
});
}
{
const segBy={};g.traverse(o=>{const sg=o.isMesh&&o.userData.seg;if(sg)(segBy[sg.mi]=segBy[sg.mi]||[])[sg.si]=sg;});
const yd=[];g.traverse(o=>{if(o.isMesh&&o.userData.yardFrac&&o.userData.slung)yd.push(o);});
(H.masts||[]).forEach((mk,mi)=>{
if(mk.rig!=='square')return;
const at=`masts[${mi}] (station ${mk.at})`,sg=(segBy[mi]||[]).filter(Boolean),MH=mk.mastHeightsM;
if(MH){
if(!/^(READ|RECORD|CONTESTED)/.test(mk.mastHeightsProvenance||''))
say(v.id,'mast heights with no source',`${at}: mastHeightsM ${JSON.stringify(MH)} and no mastHeightsProvenance`);
const twoPiece=mk.only===2&&MH.truck===undefined,need=twoPiece?2:3;
if(sg.length<need)say(v.id,'mast heights recorded and not built',`${at}: ${sg.length} segments drawn for ${twoPiece ? 'a top and crosstrees' : 'a top, crosstrees and truck'}`);
else if(twoPiece&&sg.length>2)say(v.id,'mast heights recorded and not built',`${at}: ${sg.length} segments drawn for a two-piece mast`);
else{
const foot=sg[0].footY,got={top:.90*(sg[0].headY-foot),crosstrees:sg[1].headY-foot,truck:sg[sg.length-1].headY-foot};
for(const k of(twoPiece?['top','crosstrees']:['top','crosstrees','truck']))
if(Math.abs(got[k]-MH[k])>.05)
say(v.id,'a mast drawn off its recorded heights',`${at}: ${k} ${got[k].toFixed(2)} m over the foot, record ${MH[k]} m`);
}
}
const mine=yd.filter(o=>o.userData.yardFrac.mast===mi).sort((a,b)=>a.position.y-b.position.y);
if(mine.length<3)return;
const depth=new Map();mine.forEach((o,k)=>{if(k>0)depth.set(o,o.position.y-mine[k-1].position.y);});
const tops=mine.filter(o=>/top/.test(o.userData.yardFrac.name)&&o.userData.yardFrac.hoist==='tie'&&depth.has(o));
if(!tops.length)return;
const deep=Math.max(...tops.map(o=>depth.get(o)));
const bySec={};mine.forEach(o=>{const f=o.userData.yardFrac;if(f.from==='section'&&f.atrip!==undefined)(bySec[f.sec]=bySec[f.sec]||[]).push(o);});
Object.keys(bySec).forEach(sc=>{if(bySec[sc].length<2)return;
for(const o of bySec[sc]){const d=depth.get(o);
if(d!==undefined&&d<.5*deep)
say(v.id,'two yards on a pole too short for them',`${at}, yard '${o.userData.yardFrac.name}' on section ${sc}: its sail ${d.toFixed(2)} m deep against the deepest hoisting topsail's ${deep.toFixed(2)} m`);}});
});
}
const yardLowerRead=(G,STATE)=>{
const SB=STATE==='furled'?' (furled build)':'';
const inv=new THREE.Matrix4().copy(G.matrixWorld).invert();
const heads={},ys=[];
G.traverse(o=>{
if(!o.isMesh)return;
if(o.userData.seg)(heads[o.userData.seg.mi]||(heads[o.userData.seg.mi]={}))[o.userData.seg.si]=o.userData.seg.headY;
const p=tagOf(o);
if(!p||p.key!=='yard'||!o.userData.slung)return;
o.updateMatrixWorld(true);
const a=o.geometry.attributes.position,V=new THREE.Vector3();
let lo=1e9,hi=-1e9;
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);lo=Math.min(lo,V.y);hi=Math.max(hi,V.y);}
ys.push({o,lo,hi,c:o.userData.slung.axisY+(o.userData.slung.off*Math.sin((o.userData.slung.rakeDeg||0)*Math.PI/180)),
r:o.userData.slung.yardR,roll:o.userData.slung.rollR||0,rec:o.userData.lowered||null,
mast:o.userData.lowered?o.userData.lowered.mast:(o.userData.yardFrac?o.userData.yardFrac.mast:(o.userData.courseAt?o.userData.courseAt.mast:null))});
});
for(const Y of ys){
const L=Y.rec;if(!L)continue;
const at=`the yard on mast ${L.mast} riding a tie over section ${L.tie}, its centre at y ${(0.5 * (Y.lo + Y.hi)).toFixed(2)}`;
if(STATE==='set'){if(L.setY!==undefined)say(v.id,'a set ship with a lowered yard',`${at}: recorded lowered from ${L.setY}${SB}`);continue;}
if(L.setY===undefined&&/^record/.test(L.why||''))continue;
const capY=(heads[L.mast]||{})[L.tie-1];
if(capY===undefined){say(v.id,'a lowered yard with no cap below it',`${at}: no segment ${L.tie - 1} on mast ${L.mast}${SB}`);continue;}
const mid=.5*(Y.lo+Y.hi),r=.5*(Y.hi-Y.lo);
if(L.setY!==undefined&&Y.lo<capY-.01)say(v.id,'a lowered yard through the cap below',`${at}: its lowest point y ${Y.lo.toFixed(3)} under the head of section ${L.tie - 1} at ${capY.toFixed(3)}${SB}`);
let rest=capY;
for(const W of ys)if(W!==Y&&W.mast===L.mast&&W.hi<mid)rest=Math.max(rest,W.hi+2*W.roll);
const sl=Y.o.userData.slung,want=rest+r+.02+sl.off*Math.sin((sl.rakeDeg||0)*Math.PI/180);
if(L.setY===undefined){if(mid>want+.05)say(v.id,'a furled hoisting yard left hoisted',`${at}: not lowered, ${(mid - want).toFixed(2)} m over its rest at ${rest.toFixed(3)}${SB}`);continue;}
if(Math.abs(mid-want)>.05)say(v.id,'a lowered yard standing off its rest',`${at}: centre ${mid.toFixed(3)}, its rest at ${rest.toFixed(3)} puts it at ${want.toFixed(3)}${SB}`);
}
return ys.filter(Y=>Y.rec&&Y.rec.setY!==undefined).length;
};
yardLowerRead(g,'set');
const crossjackRead=(G,STATE)=>{
const SB=STATE==='furled'?' (furled build)':'';
const inv=new THREE.Matrix4().copy(G.matrixWorld).invert();
const ms=H.masts||[];
const bares=[],cloth=[],furls=[],gearTiers=[];
G.traverse(o=>{
if(!o.isMesh||!o.geometry)return;
o.updateMatrixWorld(true);
const p=tagOf(o);
if(p&&p.key==='yard'&&o.userData.bare){
const a=o.geometry.attributes.position,V=new THREE.Vector3(),c=new THREE.Vector3();
for(let k=0;k<a.count;k++)c.add(V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv));
bares.push({o,c:c.divideScalar(a.count),rec:o.userData.bare});
}
if(o.userData.kind==='square'&&o.userData.yardY!==undefined)cloth.push(o);
if(o.userData.kind==='furl'&&!o.userData.brailed){
const a=o.geometry.attributes.position,V=new THREE.Vector3(),c=new THREE.Vector3();
for(let k=0;k<a.count;k++)c.add(V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv));
const f=c.divideScalar(a.count);f.onYard=o.userData.onYard||null;furls.push(f);
}
if(o.userData.courseGear&&Array.isArray(o.userData.courseGear.tiers))for(const t of o.userData.courseGear.tiers)if(t.yard)gearTiers.push(t);
});
ms.forEach((mk,mi)=>{
if(!isSegCrossjack(mk))return;
const at=`the mizzen (mast ${mi})`;
if(STATE==='set'){
if(typeof mk.crossjackSail!=='boolean'||!/^(PLATE READ|CLASS)/.test(mk.crossjackProvenance||''))
say(v.id,'a crossjack with no answer',`${at}: crossjackSail ${JSON.stringify(mk.crossjackSail)}, crossjackProvenance ${mk.crossjackProvenance ? JSON.stringify(mk.crossjackProvenance.slice(0, 40)) : 'absent'}`);
}
if(mk.crossjackSail===true)return;
const mine=bares.filter(b=>b.rec.mast===mi);
if(mine.length!==1){say(v.id,'a crossjack not crossed bare',`${at}: ${mine.length} yard(s) recorded bare${SB}`);return;}
const B=mine[0],yY=B.rec.y,mx=B.o.userData.slung?B.o.userData.slung.mastX:null;
for(const o of cloth)if(Math.abs(o.userData.yardY-yY)<.3&&(mx===null||Math.abs(o.userData.mastX-mx)<1.5))
say(v.id,'a sail set from a bare crossjack',`${at}: a square sail hangs from y ${o.userData.yardY.toFixed(2)}, the bare crossjack at ${yY.toFixed(2)}${SB}`);
if(STATE==='furled')for(const f of furls)if(f.onYard&&f.onYard.mast===mi&&Math.abs(f.onYard.y-yY)<.05)
say(v.id,'a roll on a bare crossjack',`${at}: a furled roll centred ${f.distanceTo(B.c).toFixed(2)} m from the crossjack's centre${SB}`);
for(const t of gearTiers)if(Math.abs(t.yard.yy-B.c.y)<.3&&(mx===null||Math.abs(t.yard.cx-B.c.x)<1.5))
say(v.id,'gear for a sail the crossjack does not carry',`${at}: a clewline/buntline tier recorded on the yard at y ${t.yard.yy}${SB}`);
});
for(const b of bares){const mk=ms[b.rec.mast];
if(!mk||!isSegCrossjack(mk)||mk.crossjackSail===true)
say(v.id,'a bare yard the record does not name',`mast ${b.rec.mast}: a yard at y ${b.c.y.toFixed(2)} recorded bare${SB}`);}
};
crossjackRead(g,'set');
{
const ms=H.masts||[],mi=ms.length-1,mk=ms[mi];
const lys=[],cloths=[],sqY=[];
g.traverse(o=>{if(!o.isMesh)return;
if(o.userData.lateen&&o.userData.lateen.onSquareMast)lys.push(o.userData.lateen);
if(o.userData.besideMast&&typeof o.userData.mastX==='number')cloths.push(o.userData.mastX);
if(o.userData.bare&&o.userData.bare.mast===mi)sqY.push(o.userData.bare.y);
if(o.userData.yardFrac&&o.userData.yardFrac.mast===mi)sqY.push(+o.userData.yardFrac.y);});
if(ms.length>=3&&mk.rig==='square'){
const at=`the mizzen (mast ${mi})`,yr=H.year;
if(!mk.spanker&&!mk.lateenMizzen)say(v.id,'a square mizzen with no fore-and-aft sail',`${at}: neither spanker nor lateenMizzen in the record`);
if(mk.spanker&&mk.lateenMizzen)say(v.id,'a square mizzen with two fore-and-aft sails',`${at}: both spanker and lateenMizzen`);
if(mk.lateenMizzen&&!/^(PLATE READ|CLASS)/.test(mk.mizzenSailProvenance||''))
say(v.id,'a lateen mizzen with no source',`${at}: mizzenSailProvenance ${mk.mizzenSailProvenance ? JSON.stringify(mk.mizzenSailProvenance.slice(0, 30)) : 'absent'}`);
if(typeof yr==='number'&&mk.spanker&&yr<1700)say(v.id,'a gaff spanker before its period',`${at}: spanker on a hull dated ${yr}`);
if(typeof yr==='number'&&mk.lateenMizzen&&yr>1790)say(v.id,'a lateen mizzen after its period',`${at}: lateenMizzen on a hull dated ${yr}`);
if(mk.lateenMizzen){
const mine=lys.filter(l=>l.mast===mi);
if(mine.length!==1)say(v.id,'a lateen mizzen recorded and not built',`${at}: ${mine.length} lateen yard(s) on a square mast recorded on it`);
else{
const L=mine[0];
if(!cloths.some(x=>Math.abs(x-L.mastX)<.01))say(v.id,'a lateen mizzen recorded and not built',`${at}: no cloth beside the mast at x ${L.mastX}`);
const low=sqY.length?Math.min(...sqY):null;
if(low!==null&&L.slingY>=low)say(v.id,'a lateen mizzen slung over the crossjack',`${at}: sling y ${L.slingY}, the lowest square yard at y ${low.toFixed(2)}`);
}
}
}
for(const L of lys){const m2=ms[L.mast];
if(!m2||!m2.lateenMizzen)say(v.id,'a lateen yard the record does not name',`mast ${L.mast}: a lateen yard on a square mast whose record has no lateenMizzen`);}
}
{
g.updateMatrixWorld(true);
const hs=SHIPS_HULL.hullSurface(H),xAft=.5*H.lwl+hs.rake(1);
const lys=[],cl=[],shs=[],outs=[];
g.traverse(o=>{if(!o.isMesh)return;
if(o.userData.lateen)lys.push(o.userData.lateen);
if(o.userData.besideMast&&typeof o.userData.mastX==='number')cl.push(o);
if(o.userData.lateenSheet)shs.push(o);
if(o.userData.part&&o.userData.part.key==='outlicker')outs.push(o);});
const vp=new THREE.Vector3();
const minD=(o,P)=>{let d=Infinity;const pa=o.geometry.attributes.position;
for(let i=0;i<pa.count;i++){vp.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);d=Math.min(d,vp.distanceTo(P));}return d;};
for(const L of lys){
const at=`mast ${L.mast} (lateen, x ${L.mastX})`;
const mySh=shs.filter(o=>o.userData.lateenSheet.mast===L.mast);
if(mySh.length!==1||!L.clew){say(v.id,'a lateen clew sheeted to nothing',`${at}: ${mySh.length} lateen sheet meshes${L.clew ? '' : ', and the yard records no clew'}`);continue;}
const C=new THREE.Vector3(...L.clew);
const myCl=cl.filter(o=>Math.abs(o.userData.mastX-L.mastX)<.01);
if(myCl.length&&Math.min(...myCl.map(o=>minD(o,C)))>.2)say(v.id,'a lateen clew off its cloth',`${at}: no cloth vertex within 0.2 m of the recorded clew ${L.clew}`);
const dC=minD(mySh[0],C);
if(dC>.08)say(v.id,'a lateen sheet short of its clew',`${at}: the sheet's nearest vertex ${dC.toFixed(3)} m from the clew`);
const myO=outs.filter(o=>o.userData.outlicker&&o.userData.outlicker.mast===L.mast);
const need=L.clew[0]>xAft-.3;
if(need&&!myO.length)say(v.id,'a clew abaft the stern with no outlicker',`${at}: clew x ${L.clew[0]} against the deck's aft end ${xAft.toFixed(3)}`);
if(!need&&myO.length)say(v.id,'an outlicker where the sheet has room within-board',`${at}: clew x ${L.clew[0]}, ${(xAft - L.clew[0]).toFixed(2)} m forward of the deck's aft end`);
for(const o of myO){
const bb=new THREE.Box3().setFromObject(o),len=bb.max.x-bb.min.x;
if(len<1.81||len>2.76)say(v.id,"an outlicker outside Mainwaring's two to three yards",`${at}: ${len.toFixed(3)} m`);
if(bb.min.x>=xAft)say(v.id,'an outlicker not made fast to the poop',`${at}: inboard end x ${bb.min.x.toFixed(3)}, the deck's aft end ${xAft.toFixed(3)}`);
if(bb.max.x<L.clew[0])say(v.id,'an outlicker short of the clew',`${at}: outer end x ${bb.max.x.toFixed(3)}, clew x ${L.clew[0]}`);
if(bb.max.y>L.clew[1]-.2)say(v.id,'an outlicker the sheet hauls up to',`${at}: outlicker top y ${bb.max.y.toFixed(3)}, clew y ${L.clew[1]}`);
const end=new THREE.Vector3(bb.max.x,(bb.min.y+bb.max.y)/2,(bb.min.z+bb.max.z)/2);
const dE=minD(mySh[0],end);
if(dE>.2)say(v.id,'a sheet that does not reach its outlicker',`${at}: the sheet's nearest vertex ${dE.toFixed(3)} m from the outer end`);
}
}
}
{
g.updateMatrixWorld(true);
const mixedH=(H.masts||[]).some(m2=>m2.rig==='square');
const ly={};
g.traverse(o=>{if(o.isMesh&&o.userData.lateen&&!o.userData.lateen.furled)ly[o.userData.lateen.mast]=o;});
const hs=SHIPS_HULL.hullSurface(H),Lh=H.lwl;
const stX=u=>(u-.5)*Lh+hs.rake(u);
(H.masts||[]).forEach((mk,mi)=>{
if(!mixedH||!(mk.rig==='lateen'||mk.lateenMizzen===true))return;
const at=`masts[${mi}] (station ${mk.at}, lateen mizzen)`;
const pv=mk.lateenYardProvenance,rd=mk.lateenRead;
if(!pv){say(v.id,'a lateen mizzen yard with no answer',`${at}: lateenYardProvenance is absent; the record does not say where the yard's length, angle and heel come from`);return;}
const isRead=/^PLATE READ/.test(pv);
if(isRead!==!!rd){say(v.id,'a lateen read without its figures',`${at}: provenance opens '${pv.slice(0, 12)}' and lateenRead is ${rd ? 'present' : 'absent'}`);return;}
if(!rd)return;
const R=rd.rows,sp=Math.abs(R.mainFoot[0]-R.mizzenFoot[0]),spS=R.mainFoot[0]-R.mizzenFoot[0];
const yl=Math.hypot(R.heel[0]-R.peak[0],R.heel[1]-R.peak[1]);
const ang=Math.atan2(Math.abs(R.heel[1]-R.peak[1]),Math.abs(R.heel[0]-R.peak[0]))*180/ Math.PI;
const dRows=[Math.abs(yl/ sp-rd.yardOfMastSpacing),Math.abs((R.heel[0]-R.mizzenFoot[0])/ spS-rd.heelAheadOfMastSpacing)];
if(Math.max(...dRows)>.005||Math.abs(ang-rd.angleDeg)>.1)
say(v.id,'a lateen read that disagrees with its own rows',`${at}: rows give yard ${(yl / sp).toFixed(3)}, heel ${((R.heel[0] - R.mizzenFoot[0]) / spS).toFixed(3)} of the spacing, ${ang.toFixed(2)}°; the read says ${rd.yardOfMastSpacing}, ${rd.heelAheadOfMastSpacing}, ${rd.angleDeg}°`);
const o=ly[mi];
if(!o){say(v.id,'a lateen read with no yard',`${at}: no set lateen yard records this mast`);return;}
const fwd=(H.masts||[]).filter(m2=>m2.at<mk.at).sort((a2,b2)=>b2.at-a2.at)[0];
const spB=stX(mk.at)-stX(fwd.at);
const hh=o.geometry.parameters.height;
const e1=new THREE.Vector3(0,-hh/2,0).applyMatrix4(o.matrixWorld),e2=new THREE.Vector3(0,hh/2,0).applyMatrix4(o.matrixWorld);
const lo=e1.y<e2.y?e1:e2,hi=e1.y<e2.y?e2:e1;
const bAng=Math.atan2(hi.y-lo.y,Math.abs(hi.x-lo.x))*180/ Math.PI;
const bYard=hh/ spB,bHeel=(stX(mk.at)-lo.x)/ spB,b=rd.boundPm||.03;
if(Math.abs(bYard-rd.yardOfMastSpacing)>b||Math.abs(bHeel-rd.heelAheadOfMastSpacing)>b||Math.abs(bAng-rd.angleDeg)>(rd.boundAngleDeg||1))
say(v.id,'a lateen yard off its read',`${at}: built yard ${bYard.toFixed(3)} and heel ${bHeel.toFixed(3)} of the ${spB.toFixed(2)} m spacing at ${bAng.toFixed(2)}°; the read is ${rd.yardOfMastSpacing}, ${rd.heelAheadOfMastSpacing}, ${rd.angleDeg}° ± ${b}`);
});
}
{
const lrH=(H.masts||[]).some(m2=>m2.lateenRead&&typeof m2.lateenRead.yardOfMastSpacing==='number');
if(lrH){
const hs=SHIPS_HULL.hullSurface(H),Lh=H.lwl;
const stX=u=>(u-.5)*Lh+hs.rake(u);
const ats=(H.masts||[]).map(m2=>m2.at);
const spB=stX(Math.max(...ats))-stX(Math.min(...ats));
(H.masts||[]).forEach((mk,mi)=>{
const at=`masts[${mi}] (station ${mk.at})`,pv=mk.mastHeightsProvenance,rd=mk.mastHeightsRead;
if(!/^(READ|RECORD|CONTESTED|CLASS)/.test(pv||'')){say(v.id,'a mast beside a Vasa read with no height answer',`${at}: mastHeightsProvenance is ${pv ? "'" + pv.slice(0, 12) + "'" : 'absent'}`);return;}
if(/^READ/.test(pv)!==!!rd){say(v.id,'a mast read without its figures',`${at}: provenance opens '${pv.slice(0, 12)}' and mastHeightsRead is ${rd ? 'present' : 'absent'}`);return;}
if(!rd)return;
const sh=rd.ofForeMizzenSpacing||{},span=Math.abs(rd.feetPx[0]-rd.feetPx[1]),MH=mk.mastHeightsM||{};
for(const k of Object.keys(sh)){
const fromRows=(rd.foot[1]-rd.rows[k])/ span;
if(Math.abs(fromRows-sh[k])>.0005)
say(v.id,'a mast read that disagrees with its own rows',`${at}: ${k} rows give ${fromRows.toFixed(4)} of the spacing, the read says ${sh[k]}`);
if(MH[k]===undefined||Math.abs(MH[k]-sh[k]*spB)>(rd.boundM||.05))
say(v.id,'mast heights off their read',`${at}: ${k} ${MH[k]} m recorded; ${sh[k]} of the built ${spB.toFixed(3)} m fore-to-mizzen spacing is ${(sh[k] * spB).toFixed(2)} m`);
}
for(const k of Object.keys(MH))if(sh[k]===undefined)
say(v.id,'mast heights off their read',`${at}: ${k} ${MH[k]} m recorded with no share read for it`);
{
const shP=(rd.foot[0]-rd.feetPx[0])/(rd.feetPx[1]-rd.feetPx[0]);
const shB=(stX(mk.at)-stX(Math.min(...ats)))/ spB,bS=rd.boundStation||.01;
if(Math.abs(shB-shP)>bS&&!/^CONTESTED/.test(mk.atProvenance||''))
say(v.id,'a mast station off its own plate',`${at}: built ${shB.toFixed(4)} of the fore-to-mizzen span; the plate its heights were read off puts the foot at column ${rd.foot[0]}, ${shP.toFixed(4)} of the span (${((shB - shP) * spB).toFixed(2)} m off, ${bS} allowed)`);
}
});
}
}
{
const segN={},slung=[],lat={};
g.traverse(o=>{if(!o.isMesh)return;const u=o.userData;
if(u.seg)segN[u.seg.mi]=Math.max(segN[u.seg.mi]||0,u.seg.si+1);
if(u.slung&&!u.lateen)slung.push(u.slung.mastX);
if(u.lateen&&u.lateen.onSquareMast)lat[u.lateen.mast]=u.lateen.mastX;});
(H.masts||[]).forEach((mk,mi)=>{
if(mk.rig!=='square'||mk.lateenMizzen!==true)return;
const at=`masts[${mi}] (station ${mk.at}, lateen mizzen)`;
if(!mk.tiersProvenance)say(v.id,'a lateen mizzen whose tiers have no answer',`${at}: tiersProvenance is absent; the record does not say how many square sails the mizzen crosses, or from what`);
if(lat[mi]===undefined){say(v.id,'a lateen mizzen with no lateen yard',`${at}: no lateen yard records this mast`);return;}
const ny=slung.filter(x=>Math.abs(x-lat[mi])<.6).length;
if((segN[mi]||0)>2||ny>2)
say(v.id,'a topgallant over a lateen mizzen',`${at}: ${segN[mi] || 0} mast pieces and ${ny} square yards drawn; a lateen mizzen crosses the crossjack and the topsail on two pieces`);
});
}
{
const courseM=[],topM=[];
g.traverse(o=>{if(o.isMesh&&o.userData.courseAt)courseM.push(o);
if(o.userData.part&&o.userData.part.key==='top'&&o.userData.part.name==='Top')topM.push(o);});
(H.masts||[]).forEach((mk,mi)=>{
if(mk.rig!=='square'||Array.isArray(mk.yards)||(mk.only||3)<2)return;
const at=`masts[${mi}] (station ${mk.at})`,P=mk.courseAtProvenance||'',R=mk.courseRead;
if(!P)say(v.id,'a course height with no answer',`${at}: the course hangs at a class share of the lower mast and the record says nothing of where it hangs (courseAtProvenance opening PLATE READ with a courseRead, or UNREAD)`);
else if(/^PLATE READ/.test(P)&&!(R&&typeof R.ofDeckToTop==='number'))
say(v.id,'a course read with no figure',`${at}: courseAtProvenance opens PLATE READ and courseRead.ofDeckToTop is absent`);
else if(/^UNREAD/.test(P)&&R)
say(v.id,'a course figure over an UNREAD provenance',`${at}: courseRead ${JSON.stringify(R.ofDeckToTop)} and the provenance opens UNREAD`);
else if(!/^(PLATE READ|UNREAD)/.test(P))
say(v.id,'a course provenance that does not say',`${at}: courseAtProvenance opens '${P.slice(0, 30)}', neither PLATE READ nor UNREAD`);
if(R&&R.rows){
const w=R.rows,a=(w.deckRail-w.yard)/(w.deckRail-w.top),b=(w.deckHidden-w.yard)/(w.deckHidden-w.top);
if(Math.abs((a+b)/2-R.ofDeckToTop)>.005)
say(v.id,'a course read off its own rows',`${at}: rows give ${a.toFixed(3)} and ${b.toFixed(3)} (mean ${((a + b) / 2).toFixed(3)}) against ofDeckToTop ${R.ofDeckToTop}`);
}
if(R&&typeof R.ofDeckToTop==='number'&&R.ofDeckToTop>=.97)
say(v.id,'a course read at its own top',`${at}: courseRead.ofDeckToTop ${R.ofDeckToTop}; a course yard hangs in slings under its top, so one of the two rows read is the other feature`);
{
const MR=mk.mastHeightsRead,file=s=>String(s||'').split(' (')[0];
if(R&&R.rows&&MR&&MR.rows&&typeof MR.rows.top==='number'&&file(R.plate)===file(MR.plate)&&Math.abs(R.rows.top-MR.rows.top)>1)
say(v.id,'a course and a mast read that disagree on the top',`${at}: courseRead puts the top on row ${R.rows.top} and mastHeightsRead on row ${MR.rows.top}, off the same plate (${file(R.plate)})`);
}
const mine=courseM.filter(o=>o.userData.courseAt.mast===mi);
if(mine.length!==1){say(v.id,'a course that does not say where it hangs',`${at}: ${mine.length} course meshes record where they hang, 1 expected`);return;}
const o=mine[0],c=o.userData.courseAt;
if((c.from==='record')!==!!R)
say(v.id,R?'a course read not drawn':'a course drawn as read with no read',`${at}: drawn from '${c.from}', courseRead ${R ? R.ofDeckToTop : 'absent'}`);
if(R&&typeof R.ofDeckToTop==='number'){
const ax=o.userData.slung?o.userData.slung.axisX:o.position.x;
const tops=topM.filter(t=>t.parent===o.parent).sort((p,q)=>Math.abs(p.position.x-ax)-Math.abs(q.position.x-ax));
if(!tops.length||Math.abs(tops[0].position.x-ax)>3){say(v.id,'a read course with no top to read it against',`${at}: no top within 3 m of the mast's axis at the yard`);return;}
const share=(o.position.y-c.base)/(tops[0].position.y-c.base),bound=R.boundPm||.02;
if(Math.abs(share-R.ofDeckToTop)>bound)
say(v.id,'a course off its plate read',`${at}: the yard stands ${share.toFixed(3)} of the way from the mast's foot (y ${c.base.toFixed(2)}) to its top (y ${tops[0].position.y.toFixed(2)}); the plate reads ${R.ofDeckToTop} +/- ${bound}`);
}
});
}
{
const hoistM=[];
g.traverse(o=>{if(o.isMesh&&o.userData.hoistAt)hoistM.push(o);});
(H.masts||[]).forEach((mk,mi)=>{
if(mk.rig!=='square'||Array.isArray(mk.yards)||(mk.only||3)<2)return;
const at=`masts[${mi}] (station ${mk.at})`,P=mk.hoistProvenance||'',R=mk.hoistRead;
const keys=(mk.only||3)>=3?['topmast','topgallantMast']:['topmast'];
if(!P)say(v.id,'a hoisting yard with no answer',`${at}: the yards above the course are set at the class 0.88 of their sections and the record says nothing of where they are set (hoistProvenance opening PLATE READ with a hoistRead, or UNREAD)`);
else if(/^PLATE READ/.test(P)&&!R)
say(v.id,'a hoist read with no figure',`${at}: hoistProvenance opens PLATE READ and hoistRead is absent`);
else if(/^UNREAD/.test(P)&&R)
say(v.id,'a hoist figure over an UNREAD provenance',`${at}: hoistRead present and the provenance opens UNREAD`);
else if(!/^(PLATE READ|UNREAD)/.test(P))
say(v.id,'a hoist provenance that does not say',`${at}: hoistProvenance opens '${P.slice(0, 30)}', neither PLATE READ nor UNREAD`);
if(R)keys.forEach(k=>{
const e=R[k];
if(e&&typeof e.unread==='string'){
if(typeof e.ofFootToHead==='number'||e.rows)
say(v.id,'a hoist section both read and unread',`${at} ${k}: hoistRead.${k} carries a figure and an unread answer`);
else if(!/^UNREAD/.test(e.unread)||e.unread.length<60)
say(v.id,'an unread hoist section that does not say why',`${at} ${k}: hoistRead.${k}.unread is '${e.unread.slice(0, 40)}'`);
return;
}
if(!e||typeof e.ofFootToHead!=='number'){say(v.id,'a hoist read missing a section',`${at}: hoistRead.${k}.ofFootToHead is absent`);return;}
{
const MR=mk.mastHeightsRead,file=s=>String(s||'').split(' (')[0],hk=k==='topmast'?'crosstrees':'truck';
if(e.rows&&MR&&MR.rows&&Array.isArray(MR.foot)&&file(R.plate)===file(MR.plate)){
if(Math.abs(e.rows.foot-MR.foot[1])>1)
say(v.id,'a hoist and a mast read that disagree on the foot',`${at} ${k}: hoistRead puts the foot on row ${e.rows.foot} and mastHeightsRead on row ${MR.foot[1]}, off the same plate (${file(R.plate)})`);
if(typeof MR.rows[hk]==='number'&&Math.abs(e.rows.head-MR.rows[hk])>1)
say(v.id,'a hoist and a mast read that disagree on the head',`${at} ${k}: hoistRead puts the section's head on row ${e.rows.head} and mastHeightsRead's ${hk} on row ${MR.rows[hk]}, off the same plate (${file(R.plate)})`);
}
}
if(e.rows){
const w=e.rows,a=(w.foot-w.yard)/(w.foot-w.head);
if(Math.abs(a-e.ofFootToHead)>.005)
say(v.id,'a hoist read off its own rows',`${at} ${k}: rows give ${a.toFixed(4)} against ofFootToHead ${e.ofFootToHead}`);
}
});
const mine=hoistM.filter(o=>o.userData.hoistAt.mast===mi);
const want=keys.filter(k=>!(Array.isArray(mk.uncrossedAtSea)&&mk.uncrossedAtSea.includes(k))).length;
if(mine.length!==want){say(v.id,'a hoisting yard that does not say where it is set',`${at}: ${mine.length} hoisting yards record where they are set, ${want} expected`);return;}
mine.forEach(o=>{
const h=o.userData.hoistAt,e=R&&R[h.section],read=!!(e&&typeof e.ofFootToHead==='number');
if((h.from==='record')!==read)
say(v.id,read?'a hoist read not drawn':'a hoisting yard drawn as read with no read',`${at} ${h.section}: drawn from '${h.from}', hoistRead ${read ? e.ofFootToHead : 'absent'}`);
const share=(h.setY-h.base)/(h.head-h.base);
if(read&&Math.abs(share-e.ofFootToHead)>(R.boundPm||.01))
say(v.id,'a hoisting yard off its plate read',`${at} ${h.section}: set ${share.toFixed(4)} of the way from the mast's foot (y ${h.base.toFixed(2)}) to the section's head (y ${h.head.toFixed(2)}); the plate reads ${e.ofFootToHead} +/- ${R.boundPm || 0.01}`);
const lw=o.userData.lowered;
if(lw&&lw.lowered===false&&o.userData.slung&&Math.abs(o.userData.slung.axisY-h.setY)>.005)
say(v.id,'a set hoisting yard not at its set height',`${at} ${h.section}: the yard's axis stands at y ${o.userData.slung.axisY} and its set height is ${h.setY}`);
});
});
}
const uncrossedRead=(G,STATE)=>{
const SB=STATE==='furled'?' (furled build)':'';
const segM=[],yardM=[];
G.traverse(o=>{if(!o.isMesh)return;if(o.userData.seg)segM.push(o);if(o.userData.hoistAt)yardM.push(o);});
(H.masts||[]).forEach((mk,mi)=>{
const at=`masts[${mi}] (station ${mk.at})`,L=mk.uncrossedAtSea;
const marks=segM.filter(o=>o.userData.seg.mi===mi&&o.userData.uncrossed);
const listed=Array.isArray(L)?L:[];
marks.forEach(o=>{if(!listed.includes(o.userData.uncrossed.section))
say(v.id,'a section left uncrossed with no record',`${at}${SB}: segment ${o.userData.seg.si} records ${o.userData.uncrossed.section} uncrossed and the record does not list it`);});
if(L===undefined)return;
if(STATE==='set'){
const tiers=mk.only||3;
const keys=mk.rig==='square'&&!Array.isArray(mk.yards)?(tiers>=3?['topmast','topgallantMast']:tiers>=2?['topmast']:[]):[];
if(!Array.isArray(L)||!L.length)say(v.id,'an uncrossed list that names nothing',`${at}: uncrossedAtSea is ${JSON.stringify(L)}`);
listed.forEach(k=>{if(!keys.includes(k))say(v.id,'an uncrossed section the mast does not have',`${at}: uncrossedAtSea names '${k}'; the mast's hoisting sections are ${JSON.stringify(keys)}`);});
const P=mk.uncrossedAtSeaProvenance||'';
if(!/^PLATE READ/.test(P)||P.length<120)
say(v.id,'an uncrossed section with no plate read',`${at}: uncrossedAtSeaProvenance opens '${P.slice(0, 30)}'; a section is left without a yard at sea only on a plate that draws it so`);
listed.forEach(k=>{const e=mk.hoistRead&&mk.hoistRead[k];
if(e&&typeof e.ofFootToHead==='number')
say(v.id,'a section read set and listed uncrossed',`${at} ${k}: hoistRead.${k} reads a set yard at ${e.ofFootToHead} and uncrossedAtSea says no yard is crossed at sea`);});
}
listed.forEach(k=>{
const yard=yardM.find(o=>o.userData.hoistAt.mast===mi&&o.userData.hoistAt.section===k);
const mark=marks.find(o=>o.userData.uncrossed.section===k);
if(STATE==='set'){
if(yard)say(v.id,'a section uncrossed at sea drawn crossed',`${at} ${k}: the record crosses no yard on it at sea and the set build crosses one at y ${yard.position.y.toFixed(2)}`);
else if(!mark)say(v.id,'an uncrossed section that does not say so',`${at} ${k}: no yard is crossed and no segment records the omission`);
}else if(!yard)say(v.id,'a section crossed at anchor drawn uncrossed',`${at} ${k}${SB}: the furled build crosses no yard on it; the record leaves it uncrossed at sea only`);
});
});
};
uncrossedRead(g,'set');
{
const ttG=[],ctG=[],tmS=[],tgS=[];
g.updateMatrixWorld(true);
const invG=new THREE.Matrix4().copy(g.matrixWorld).invert();
g.traverse(o=>{const p=o.userData&&o.userData.part;if(!p)return;
if(o.userData.topmastTop)ttG.push(o);
else if(p.key==='top'&&p.name==='Crosstrees'&&o.userData.mast!==undefined)ctG.push(o);
if(o.isMesh&&o.userData.topmastShrouds)tmS.push(o);
if(o.isMesh&&p.key==='shroud'&&p.name==='Topgallant shrouds')tgS.push(o);});
const vtx=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(invG);out.push(V.clone());}return out;};
(H.masts||[]).forEach((mk,mi)=>{
if((H.year||0)>=1710||mk.rig!=='square'||Array.isArray(mk.yards)||(mk.only||3)<3)return;
const at=`masts[${mi}] (station ${mk.at})`,P=mk.topmastTopProvenance||'',R=mk.topmastTop;
if(!P)say(v.id,'a topmast head with no answer',`${at}: a topmast on a hull dated ${H.year} carries crosstrees and the record says nothing of whether it carried a top (topmastTopProvenance opening PLATE READ with a topmastTop, or UNREAD)`);
else if(/^PLATE READ/.test(P)&&!R)say(v.id,'a topmast top read with no figure',`${at}: topmastTopProvenance opens PLATE READ and topmastTop is absent`);
else if(/^UNREAD/.test(P)&&R)say(v.id,'a topmast top figure over an UNREAD provenance',`${at}: topmastTop present and the provenance opens UNREAD`);
else if(!/^(PLATE READ|UNREAD)/.test(P))say(v.id,'a topmast top provenance that does not say',`${at}: topmastTopProvenance opens '${P.slice(0, 30)}', neither PLATE READ nor UNREAD`);
const read=!!(R&&typeof R.ofFootToHead==='number'&&R.ofLowerTop>0);
if(R&&R.rows&&R.widthPx){
const a=(R.rows.foot-R.rows.top)/(R.rows.foot-R.rows.head),b=R.widthPx.top/ R.widthPx.lowerTop;
if(Math.abs(a-R.ofFootToHead)>.005||Math.abs(b-R.ofLowerTop)>.01)
say(v.id,'a topmast top read off its own rows',`${at}: rows give ${a.toFixed(4)} against ofFootToHead ${R.ofFootToHead}, widths ${b.toFixed(3)} against ofLowerTop ${R.ofLowerTop}`);
}
const mine=ttG.filter(o=>o.userData.topmastTop.mast===mi),cts=ctG.filter(o=>o.userData.mast===mi);
if(!read){
if(mine.length)say(v.id,'a topmast top drawn with no read',`${at}: ${mine.length} topmast top(s) and no topmastTop`);
if(cts.length!==1)say(v.id,'a topmast head with nothing to spread its shrouds',`${at}: ${cts.length} crosstrees and no topmast top`);
return;
}
if(mine.length!==1||cts.length){say(v.id,'a topmast top read not drawn',`${at}: ${mine.length} topmast tops and ${cts.length} crosstrees; the read wants one top and no crosstrees`);return;}
const T=mine[0],u=T.userData.topmastTop;
const share=(T.position.y-u.base)/(u.head-u.base);
if(Math.abs(share-R.ofFootToHead)>(R.boundPm||.01))
say(v.id,'a topmast top off its plate read',`${at}: the top stands ${share.toFixed(4)} of the way from the mast's foot (y ${u.base}) to the topmast's head (y ${u.head}); the plate reads ${R.ofFootToHead}`);
const P3=[];T.traverse(m=>{if(m.isMesh)P3.push(...vtx(m));});
let x0=Infinity,x1=-Infinity,y0=Infinity;
for(const q of P3){x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);}
const half=(x1-x0)/2,want=u.lowerR*R.ofLowerTop;
if(Math.abs(half-want)>.05*want)
say(v.id,'a topmast top not the read size',`${at}: half-width ${half.toFixed(3)} m measured off its meshes; ${R.ofLowerTop} of the lower top's ${u.lowerR} m is ${want.toFixed(3)} m`);
const sh=tmS.filter(o=>o.userData.topmastShrouds.mast===mi);
if(sh.length!==1)say(v.id,'a topmast top with no topmast shrouds under it',`${at}: ${sh.length} topmast shroud meshes`);
else{const yMax=Math.max(...vtx(sh[0]).map(q=>q.y));
if(yMax>y0)say(v.id,'a topmast shroud through its top',`${at}: the topmast shrouds reach y ${yMax.toFixed(3)} and the top's lowest point is y ${y0.toFixed(3)}`);}
const near=[].concat(...tgS.map(vtx)).filter(q=>Math.abs(q.y-u.y)<.6&&Math.abs(q.x-T.position.x)<u.r*2);
if(!near.length)say(v.id,'a topmast top with no topgallant shrouds at its rim',`${at}: no topgallant shroud vertex within 0.6 m of the top's height`);
else{const dz=Math.max(...near.map(q=>Math.abs(q.z)));
if(Math.abs(dz-.85*u.r)>.15*u.r+.05)say(v.id,'a topgallant shroud off its top\'s rim',`${at}: the shroud feet stand ${dz.toFixed(3)} m off the centreline; the rim is at ${(0.85 * u.r).toFixed(3)} m`);}
});
}
{
g.updateMatrixWorld(true);
const sqS=[],tps=[];
g.traverse(o=>{const p=o.userData&&o.userData.part;if(!p)return;
if(o.isMesh&&p.key==='sail'&&o.userData.kind==='square'&&o.userData.surface&&o.userData.grid)sqS.push(o);
if(!o.isMesh&&p.key==='top'){
const mi=o.userData.topmastTop?o.userData.topmastTop.mast:o.userData.mast;
if(mi!==undefined)tps.push({o,mi});
}});
const V=new THREE.Vector3();
for(const sl of sqS){
const ud=sl.userData,surf=ud.surface,{NW,NH}=ud.grid;
const at=`the sail on masts[${ud.mast}] from the yard at y ${(+ud.yardY).toFixed(2)}`;
if(!Array.isArray(ud.drape)){say(v.id,'a sail that does not say what it bears on',`${at}: userData.drape is absent`);continue;}
if(ud.mast===undefined)continue;
const W=2*surf(1,0)[0],pa=sl.geometry.attributes.position,row=NH+1;
const inv=new THREE.Matrix4().copy(sl.matrixWorld).invert();
const headSkip=2*(ud.yardR||.1);
const uOf=x=>{let a=0,b=1;for(let k=0;k<40;k++){const m=(a+b)/2;if(surf(m,0)[0]<x)a=m;else b=m;}return(a+b)/2;};
const zAt=(u,vv)=>{
const fi=Math.min(NW-1e-9,u*NW),fj=Math.min(NH-1e-9,vv*NH),i=Math.floor(fi),j=Math.floor(fj),ss=fi-i,tt=fj-j;
const Z=(ii,jj)=>pa.getZ(ii*row+jj);
return ss+tt<=1?Z(i,j)+ss*(Z(i+1,j)-Z(i,j))+tt*(Z(i,j+1)-Z(i,j))
:Z(i+1,j+1)+(1-ss)*(Z(i,j+1)-Z(i+1,j+1))+(1-tt)*(Z(i+1,j)-Z(i+1,j+1));
};
for(const{o,mi}of tps){
if(mi!==ud.mast)continue;
let worst=-Infinity,n=0;
o.traverse(m=>{if(!m.isMesh)return;const ga=m.geometry.attributes.position;
for(let k=0;k<ga.count;k++){
V.fromBufferAttribute(ga,k).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
if(Math.abs(V.x)>W/2*.98||V.y>-headSkip)continue;
const u=uOf(V.x),foot=surf(u,1)[1];
if(V.y<foot)continue;
n++;
worst=Math.max(worst,zAt(u,V.y/ foot)-V.z);
}});
if(!n)continue;
const nm=o.userData.part.name||'Top';
if(worst>.005)say(v.id,'a top through the sail set over it',`${at}: the ${nm} stands ${worst.toFixed(3)} m before the cloth (${n} of its vertices inside the sail's rows)`);
else if(ud.drape.some(d=>d.name===nm)&&worst<-.30)say(v.id,'a sail cut over a top and standing off it',`${at}: cut over the ${nm}, the cloth stands ${(-worst).toFixed(3)} m before its nearest point; it bears within 0.30 m`);
}
}
}
{
const U=g.userData||{};
const stacks={};
g.traverse(o=>{const s=o.isMesh&&o.userData.seg;if(!s||s.mi===undefined)return;
const m=stacks[s.mi]=stacks[s.mi]||{foot:Infinity,head:-Infinity,n:0};
if(s.si===0)m.foot=Math.min(m.foot,s.footY);m.head=Math.max(m.head,s.headY);m.n++;});
const anyMast=(H.masts||[]).length>0;
let tallest=null,tmi=null;
Object.keys(stacks).forEach(k=>{const m=stacks[k];if(m.foot<Infinity&&(!tallest||m.head>tallest.head)){tallest=m;tmi=+k;}});
let topMesh=-Infinity;
g.traverse(o=>{if(o.isMesh&&tagOf(o)&&tagOf(o).key==='mast'){const b2=new THREE.Box3().setFromObject(o);topMesh=Math.max(topMesh,b2.max.y);}});
if(anyMast&&topMesh>-Infinity){
const d2t=(U.rigTruckY!==undefined&&U.rigDeckY!==undefined)?(U.rigTruckY-U.rigDeckY):null;
if(d2t===null)
say(v.id,"the card's rig height is unset",`masts drawn and the loft records no rigDeckY/rigTruckY`);
else if(tallest&&topMesh-tallest.head<.5){
if(Math.abs(U.rigDeckY-tallest.foot)>.02||Math.abs(U.rigTruckY-tallest.head)>.02)
say(v.id,"the card's rig height is one segment",
`the loft's deck-to-truck ${d2t.toFixed(2)} m (rigDeckY ${U.rigDeckY.toFixed(2)}, rigTruckY ${U.rigTruckY.toFixed(2)}) against masts[${tmi}]'s segments: foot ${tallest.foot.toFixed(2)}, truck ${tallest.head.toFixed(2)}, ${(tallest.head - tallest.foot).toFixed(2)} m deck to truck over ${tallest.n} segment(s)`);
const mk=H.masts[tmi]||{};
const wantRecord=(mk.rig==='square'&&!!mk.mastHeightsM&&!mk.mastHeightsRead)||(mk.truckM!==undefined&&(mk.rig==='square'||(mk.rig==='gaff'&&mk.capFrac!==undefined)))||(tallest.n===1&&(mk.heightM!==undefined||mk.truckWLM!==undefined));
if(!U.rigTruckFrom)
say(v.id,'rig height with no provenance',`the loft prints ${d2t.toFixed(1)} m deck to truck and does not say whether it is the record's (rigTruckFrom)`);
else if((U.rigTruckFrom.indexOf('record')===0)!==wantRecord)
say(v.id,'rig height provenance wrong',`rigTruckFrom '${U.rigTruckFrom}' for masts[${tmi}] (${mk.rig}; truckM ${mk.truckM}, heightM ${mk.heightM}, ${tallest.n} segment(s)) — ${wantRecord ? 'the record attests this figure' : 'the figure is derived through class fractions'}`);
}else if(!U.rigTruckFrom)
say(v.id,'rig height with no provenance',`the loft prints ${d2t.toFixed(1)} m deck to truck off a mast with no segment record and does not say so (rigTruckFrom)`);
}
g.traverse(o=>{if(!o.isMesh||!o.userData.yardFrac)return;const f=o.userData.yardFrac;const m=stacks[f.mast];
const tk=`masts[${f.mast}], yard '${f.name}'`;
if(!m||m.foot===Infinity){say(v.id,'a yard on a mast with no segment record',tk);return;}
const truck=m.head-m.foot;
if(Math.abs(f.T-truck)>.02)
say(v.id,"a yard's T is not the truck",`${tk}: hangs at ${f.frac} of T ${f.T.toFixed(3)} and the mast's segments put the truck ${truck.toFixed(3)} over its foot (T ${(truck - f.T).toFixed(3)} m short)`);
if(Math.abs(f.base-m.foot)>.02)
say(v.id,"a yard's base is not the mast's foot",`${tk}: base ${f.base.toFixed(3)} against the first segment's foot ${m.foot.toFixed(3)}`);});
g.traverse(o=>{if(!o.isMesh||!o.userData.staysail)return;const f=o.userData.staysail;
const a=stacks[f.mi],w=stacks[f.mi-1],tk=`masts[${f.mi}], staysail ${f.k}`;
if(!a||a.foot===Infinity||!w||w.foot===Infinity){say(v.id,'a staysail between masts with no segment record',tk);return;}
if(Math.abs(f.aftT-(a.head-a.foot))>.02||Math.abs(f.fwdT-(w.head-w.foot))>.02||Math.abs(f.aftBase-a.foot)>.02||Math.abs(f.fwdBase-w.foot)>.02)
say(v.id,"a staysail's T is not the truck",`${tk}: hoists on aft T ${f.aftT.toFixed(3)} over base ${f.aftBase.toFixed(3)} and fwd T ${f.fwdT.toFixed(3)} over ${f.fwdBase.toFixed(3)}, against the segments' ${(a.head - a.foot).toFixed(3)} over ${a.foot.toFixed(3)} and ${(w.head - w.foot).toFixed(3)} over ${w.foot.toFixed(3)}`);});
(H.masts||[]).forEach((mk,mi)=>{if(mk.truckM===undefined||mk.rig!=='square')return;const m=stacks[mi];if(!m||m.foot===Infinity)return;
if(Math.abs((m.head-m.foot)-mk.truckM)>.05)
say(v.id,'a recorded truck the segments do not land',`masts[${mi}]: the segments span ${(m.head - m.foot).toFixed(3)} m deck to truck against truckM ${mk.truckM}`);});
}
{
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
const pts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const near=(Q,c)=>{let d=1e9;for(const q of Q)d=Math.min(d,Math.hypot(q.x-c[0],q.y-c[1],q.z-c[2]));return d;};
const toCloth=(S,ix,c)=>{const P=new THREE.Vector3(c[0],c[1],c[2]),T=new THREE.Triangle(),Q=new THREE.Vector3();let d=1e9;
for(let t=0;t<ix.length;t+=3){T.set(S[ix[t]],S[ix[t+1]],S[ix[t+2]]);T.closestPointToPoint(P,Q);d=Math.min(d,Q.distanceTo(P));}return d;};
const sailM=[],reefM=[];
g.traverse(o=>{if(!o.isMesh)return;const p=tagOf(o);
if(o.userData.kind==='square')sailM.push(o);
else if(p&&p.key==='reefPoint')reefM.push(o);});
const stations=(H.masts||[]).map((mk,mi)=>({mk,mi,x:(mk.at-.5)*H.lwl})).filter(s=>s.mk.rig==='square');
const byMast=new Map(stations.map(s=>[s.mi,[]]));
for(const o of sailM){let best=null,bd=Infinity;for(const s of stations){const d=Math.abs(o.position.x-s.x);if(d<bd){bd=d;best=s;}}if(best)byMast.get(best.mi).push(o);}
for(const o of reefM){const r=o.userData.reef;if(!r||!stations.some(s=>s.mi===r.mast))say(v.id,'reef points on no square mast',`a Reef points mesh records mast ${r && r.mast}, which is no square mast of the record`);}
for(const s of stations){
const m=s.mk;if(!Array.isArray(m.yards))continue;
const at=`masts[${s.mi}] (station ${m.at})`;
if(!m.reefs||!m.reefs.provenance)
say(v.id,'reef bands with no answer',`${at}: ${m.yards.length} square tiers and the record says nothing of their reef bands (reefs: bands per tier with a provenance naming the plate read, or a provenance saying no plate has been read)`);
const cloths=byMast.get(s.mi).slice().sort((a,b)=>(a.userData.yardY||0)-(b.userData.yardY||0));
for(let k=0;k<m.yards.length;k++){
const name=m.yards[k],tk=`${at}, tier ${k} (${name})`;
const rec=(m.reefs&&m.reefs[name])||null,want=rec&&Array.isArray(rec.bands)?rec.bands.filter(b=>b>.02&&b<.98):[];
const cloth=cloths[k];if(!cloth)continue;
const drawn=cloth.userData.reef||null;
const rp=reefM.find(o=>o.userData.reef&&o.userData.reef.mast===s.mi&&o.userData.reef.tier===name)||null;
if(want.length&&!drawn)say(v.id,'a recorded reef band not drawn',`${tk}: the record gives band(s) at [${want.join(', ')}] of the drop and the cloth carries none`);
if(!want.length&&drawn)say(v.id,'a reef band drawn with no record',`${tk}: the cloth carries band(s) at [${(drawn.bands || []).join(', ')}] and the record gives none for this tier`);
if(!want.length&&rp)say(v.id,'reef points with no band',`${tk}: a Reef points mesh hangs on a tier the record gives no band for`);
if(!(want.length&&drawn))continue;
const db=drawn.bands||[];
if(db.length!==want.length||db.some((b,i)=>Math.abs(b-want[i])>.005))say(v.id,'a reef band at the wrong row',`${tk}: drawn at [${db.join(', ')}], the record says [${want.join(', ')}]`);
const pitch=rec.pitchM||.75,nWant=Math.max(2,Math.round(drawn.widthM/ pitch));
if(drawn.n!==nWant)say(v.id,'reef points miscounted',`${tk}: ${drawn.n} points across a ${drawn.widthM} m cloth at ${pitch} m (${nWant} wanted)`);
if(!rp){say(v.id,'reef points not drawn',`${tk}: a band is drawn on the cloth and no Reef points mesh hangs from it`);continue;}
const rr=rp.userData.reef,P=pts(rp),S=pts(cloth),IX=cloth.geometry.index.array,grid=cloth.userData.grid||{NW:28,NH:20};
const colY=(i,j)=>S[i*(grid.NH+1)+j].y;
if((rr.eyelets||[]).length!==want.length*drawn.n)say(v.id,'reef points miscounted',`${tk}: ${(rr.eyelets || []).length} eyelets recorded on the Reef points mesh, ${want.length * drawn.n} wanted`);
const yHead=cloth.userData.yardY,dropM=drawn.dropM;
(rr.eyelets||[]).forEach((e,i)=>{
const dS=toCloth(S,IX,e);if(dS>.06)say(v.id,'a reef point off the cloth',`${tk}, point ${i}: the eyelet [${e}] is ${dS.toFixed(3)} m off the cloth's surface`);
const u=((i%drawn.n)+.5)/ drawn.n,fi=u*grid.NW,i0=Math.min(grid.NW-1,Math.floor(fi)),f=fi-i0;
const yH=colY(i0,0)*(1-f)+colY(i0+1,0)*f,yF=colY(i0,grid.NH)*(1-f)+colY(i0+1,grid.NH)*f;
const row=(yH-e[1])/(yH-yF),bandAt=want[Math.min(want.length-1,Math.floor(i/ drawn.n))];
if(Math.abs(row-bandAt)>.02)say(v.id,'a reef point off the band\'s row',`${tk}, point ${i}: the eyelet hangs ${row.toFixed(3)} of the cloth's drop at its column (head ${yH.toFixed(2)}, foot ${yF.toFixed(2)}), the band is at ${bandAt}`);
const F=(rr.foreEnds||[])[i],A=(rr.aftEnds||[])[i],C=(rr.clothAtTail||[])[i];
if(!F||!A||!C){say(v.id,'a reef point with no tails',`${tk}, point ${i}: the mesh records no tail ends for the eyelet`);return;}
for(const[nm,q]of[['fore tail',F],['aft tail',A]]){
const d=near(P,q);if(d>.05)say(v.id,'a reef tail drawn elsewhere',`${tk}, point ${i}: the ${nm}'s end [${q}] has its nearest Reef points vertex ${d.toFixed(3)} m away`);
if(e[1]-q[1]<.30)say(v.id,'a reef tail that does not hang',`${tk}, point ${i}: the ${nm} ends ${(e[1] - q[1]).toFixed(2)} m under its eyelet (0.30 wanted)`);
}
const dC=toCloth(S,IX,C);if(dC>.06)say(v.id,'a reef point off the cloth',`${tk}, point ${i}: the cloth's recorded point at the tails' row [${C}] is ${dC.toFixed(3)} m off the sail's surface`);
if(!(F[0]<C[0]-.03&&A[0]>C[0]+.03))say(v.id,'reef tails on one face',`${tk}, point ${i}: the fore tail ends at x ${F[0]} and the aft at ${A[0]} against the cloth's ${C[0]} at that row — not one on each face`);
});
}
}
}
(H.masts||[]).forEach((mk,mi)=>{
if(!mk.staysails||!mi)return;
const xF=(H.masts[mi-1].at-.5)*H.lwl,xA=(mk.at-.5)*H.lwl;
const tol=H.lwl*.03;
let n=0;
g.traverse(o=>{if(o.isMesh&&o.userData.staysailCut){if(!o.userData.staysailOn.head&&o.userData.staysailOn.mi===mi)n++;return;}
if(o.isMesh&&o.userData.kind==='tri'&&
o.userData.part&&o.userData.part.key==='sail'){
const bbx=new THREE.Box3().setFromObject(o);
const lean=m=>Math.tan((m.rake||0)*Math.PI/180)*Math.max(0,bbx.max.y-deckY);
if(bbx.min.x>xF+Math.min(0,lean(H.masts[mi-1]))-tol&&bbx.max.x<xA+Math.max(0,lean(mk))+tol&&bbx.min.y>deckY+4)n++;
}});
if(n!==mk.staysails)
say(v.id,'staysails miscounted',
`${mk.staysails} in the record between u=${H.masts[mi - 1].at} and u=${mk.at}, ${n} drawn`);
});
for(const mk of(H.masts||[])){
if(mk.rig!=='square'||!mk.spanker)continue;
const mx=(mk.at-.5)*H.lwl;
let found=0;
g.traverse(o=>{if(o.isMesh&&o.userData.kind==='quad'){
const bbx=new THREE.Box3().setFromObject(o);
if(bbx.min.x>mx-1.5&&bbx.max.x>mx+4)found++;
}});
if(!found)
say(v.id,'spanker not set',
`mast at u=${mk.at} declares a spanker and no quad cloth runs aft of its station`);
}
g.traverse(o=>{
if(!o.isMesh||!o.geometry||(o.userData.kind!=='tri'&&o.userData.kind!=='quad'))return;
const pos=o.geometry.attributes.position,n=pos.count,row=Math.round(Math.sqrt(n));
if(row*row!==n){say(v.id,'a sail that is not a grid',`${o.userData.kind} cloth with ${n} vertices`);return;}
let held=o.userData.held;
if(!held){say(v.id,'a sail that does not name the edges its spars hold',`${o.userData.kind} cloth, userData.held absent`);held=['head'];}
const at=o.userData.kind==='tri'
?{head:q=>q,foot:q=>(row-1)*row+q}
:{luff:q=>q,head:q=>q*row+row-1,foot:q=>q*row};
for(const e of held){
if(!at[e]){say(v.id,'a sail holding an edge it does not have',`${o.userData.kind} cloth names '${e}'`);continue;}
let m=0;for(let q=0;q<row;q++)m=Math.max(m,Math.abs(pos.getZ(at[e](q))));
const P0=at[e](0),P1=at[e](row-1);
const len=Math.hypot(pos.getX(P1)-pos.getX(P0),pos.getY(P1)-pos.getY(P0));
if(m>.01)
say(v.id,'a sail standing off the spar it is bent to',`${o.userData.kind} cloth's ${e} stands ${m.toFixed(2)} m off its ${len.toFixed(1)} m spar (${(m / len).toFixed(4)} of it)`);
}
});
if(H.castles){
const worldC=o=>{
const a=o.geometry.attributes.position,out=[],vv=new THREE.Vector3();
o.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
for(let i=0;i<a.count;i++){vv.set(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push([vv.x,vv.y,vv.z]);}
return out;
};
let skinC=null;g.traverse(o=>{const p=tagOf(o);if(!skinC&&o.isMesh&&p&&p.key==='planking')skinC=o;});
const walls=[],decks=[];
g.traverse(o=>{if(o.isMesh&&o.userData.castle)(o.userData.castle.kind==='wall'?walls:decks).push(o);});
for(const end of['fore','aft']){
const c=H.castles[end];if(!c)continue;
const w=walls.filter(o=>o.userData.castle.end===end).length,d=decks.filter(o=>o.userData.castle.end===end).length;
if(w!==c[2]||d!==c[2])
say(v.id,'castle tiers missing',`${end}: ${c[2]} tier(s) declared, ${w} wall(s) and ${d} deck(s) drawn`);
}
if(!skinC)say(v.id,'castles with no planking to stand in','no planking mesh');
else{
const sv=worldC(skinC);
const skinTopNear=x=>{let t=-1e9;for(const q of sv)if(Math.abs(q[0]-x)<.5)t=Math.max(t,q[1]);return t;};
const skinHalfNear=(x,y)=>{let w=0;for(const q of sv)if(Math.abs(q[0]-x)<.3&&Math.abs(q[1]-y)<.3)w=Math.max(w,Math.abs(q[2]));return w;};
const deckYNear=(end,tier,x)=>{let y=null;
for(const o of decks){const c=o.userData.castle;if(c.end!==end||c.tier!==tier)continue;
for(const q of worldC(o))if(Math.abs(q[0]-x)<.5&&(y===null||q[1]<y))y=q[1];}
return y;};
for(const o of walls){
const c=o.userData.castle,pts=worldC(o);
let worst=0,at=null;
for(const q of pts){
const top=skinTopNear(q[0]);if(q[1]>top-.05)continue;
const half=skinHalfNear(q[0],q[1]);if(!half)continue;
const over=Math.abs(q[2])-half;
if(over>worst){worst=over;at=q;}
}
if(worst>.02)
say(v.id,'a castle wall outside the planking',`${c.end} tier ${c.tier}: a base vertex ${worst.toFixed(2)} m outside the skin at x ${at[0].toFixed(1)}, y ${at[1].toFixed(2)}`);
const xs=[...new Set(pts.map(q=>Math.round(q[0]*2)/2))];
let lift=0,where=null;
for(const x of xs){
let base=1e9;for(const q of pts)if(Math.abs(q[0]-x)<.26)base=Math.min(base,q[1]);
const under=c.tier===0?skinTopNear(x):deckYNear(c.end,c.tier-1,x);
if(under===null||under<-1e8)continue;
const d=base-under;if(d>lift){lift=d;where=x;}
}
if(lift>.30)
say(v.id,'a castle standing off the ship',`${c.end} tier ${c.tier}: base ${lift.toFixed(2)} m over ${c.tier === 0 ? 'the skin' : 'the tier beneath'} at x ${where.toFixed(1)}`);
}
const wallsX=walls.map(o=>{const pts=worldC(o);return{c:o.userData.castle,pts,
xMin:Math.min(...pts.map(q=>q[0])),xMax:Math.max(...pts.map(q=>q[0]))};});
const wallNear=(w,x)=>{
if(x<w.xMin-.02||x>w.xMax+.02)return null;
let h=0,lo=1e9,hi=-1e9,n=0;
for(const q of w.pts)if(Math.abs(q[0]-x)<.6){n++;h=Math.max(h,Math.abs(q[2]));lo=Math.min(lo,q[1]);hi=Math.max(hi,q[1]);}
return n?{half:h,lo,hi,railH:w.c.railH||.9}:null;
};
let through=0,feet=0,first=null;
g.traverse(o=>{
const p=tagOf(o);
if(!(o.isMesh&&p&&p.key==='shroud'&&p.name==='Shrouds'))return;
const pts=worldC(o);
for(let i=0;i+7<pts.length;i+=8){
const cen=k=>{const s=[0,0,0];for(let j=k;j<k+4;j++)for(let d=0;d<3;d++)s[d]+=pts[i+j][d]/4;return s;};
const a=cen(0),b=cen(4),foot=a[1]<b[1]?a:b,head=a[1]<b[1]?b:a;
feet++;
let hit=null;
for(let k=0;k<=200&&!hit;k++){
const f=k/200,x=foot[0]+(head[0]-foot[0])*f,y=foot[1]+(head[1]-foot[1])*f,z=foot[2]+(head[2]-foot[2])*f;
for(const w of wallsX){const n=wallNear(w,x);if(!n)continue;
if(Math.abs(z)<n.half-.02&&y>n.lo-.02&&y<n.hi+n.railH){hit={w,y,band:y<n.hi?'wall':'rail',over:y-n.hi,foot};break;}}
}
if(hit){through++;if(!first)first=hit;}
}
});
if(through)
say(v.id,'a shroud through a castle',`${through} of ${feet} lower shrouds pass through a castle's wall or rail (first: the ${first.w.c.end} tier ${first.w.c.tier} ${first.band} at y ${first.y.toFixed(2)}, ${first.over >= 0 ? first.over.toFixed(2) + ' m over' : (-first.over).toFixed(2) + ' m under'} the wall's head, from a foot at x ${first.foot[0].toFixed(2)}, y ${first.foot[1].toFixed(2)}, z ${first.foot[2].toFixed(2)})`);
g.traverse(o=>{
const p=tagOf(o);
if(!(o.isMesh&&p&&p.key==='channel'))return;
const pts=worldC(o);
const cx=pts.reduce((s,q)=>s+q[0],0)/ pts.length,cy=pts.reduce((s,q)=>s+q[1],0)/ pts.length;
let top=null;
for(const w of wallsX){const n=wallNear(w,cx);if(n&&(!top||n.hi>top.hi))top={ ...n,c:w.c};}
if(top&&cy<top.hi-.5)
say(v.id,'a channel under a castle wall',`a channel at x ${cx.toFixed(2)}, y ${cy.toFixed(2)} stands ${(top.hi - cy).toFixed(2)} m under the ${top.c.end} tier ${top.c.tier} wall's head (${top.hi.toFixed(2)}); the shrouds it sets up run through the castle`);
});
}
}
{
const worldS=o=>{
const a=o.geometry.attributes.position,out=[],vv=new THREE.Vector3();
o.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
for(let i=0;i<a.count;i++){vv.set(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push([vv.x,vv.y,vv.z]);}
return out;
};
const cenOf=pts=>{const c=[0,0,0];for(const q of pts)for(let d=0;d<3;d++)c[d]+=q[d]/ pts.length;return c;};
const anySquare=(H.masts||[]).some(m=>m.rig==='square');
const kindOf=mk=>!mk.shrouds?null
:(mk.shroudFixing&&mk.shroudFixing.stationsU&&mk.shroudFixing.stationsU.length)?'fixing'
:['deadeyes','tackle','lashing'].includes(mk.shroudSetup)?mk.shroudSetup
:(mk.rig==='square'||mk.rig==='gaff'||anySquare)?'deadeyes'
:(mk.rig==='crabclaw'||mk.rig==='junk')?'lashing':'tackle';
const dead=[],chans=[],shr=[],tack=[],lash=[],beams=[],falls=[];
const extent=pts=>{const e={xMin:Infinity,xMax:-Infinity,yMin:Infinity,yMax:-Infinity,zMax:0};
for(const q of pts){e.xMin=Math.min(e.xMin,q[0]);e.xMax=Math.max(e.xMax,q[0]);e.yMin=Math.min(e.yMin,q[1]);e.yMax=Math.max(e.yMax,q[1]);e.zMax=Math.max(e.zMax,Math.abs(q[2]));}
return e;};
g.traverse(o=>{
const p=tagOf(o);if(!o.isMesh||!p)return;
if(p.key==='deadeye')dead.push({c:cenOf(worldS(o)),r:o.geometry.parameters?o.geometry.parameters.radiusTop:.1});
else if(p.key==='channel'){const pts=worldS(o),xs=pts.map(q=>q[0]);chans.push({c:cenOf(pts),xMin:Math.min(...xs),xMax:Math.max(...xs),rec:!!(o.userData.channel&&o.userData.channel.rec),pts});}
else if(p.key==='shroud'&&p.name==='Shrouds')shr.push(o);
else if(p.key==='tackle'&&o.userData.block)tack.push({c:cenOf(worldS(o)), ...o.userData.block});
else if(p.key==='shroudLashing'&&o.userData.lash){
const P=worldS(o);let top=null,bot=null;
for(const q of P){if(!top||q[1]>top[1])top=q;if(!bot||q[1]<bot[1])bot=q;}
const heart=o.userData.lash.bullseye?{top,bot,len:Math.hypot(top[0]-bot[0],top[1]-bot[1],top[2]-bot[2])}:null;
lash.push({c:cenOf(P), ...o.userData.lash,top:heart?heart.top:null,heart,pts:heart?P:null});
}
else if(p.key==='shroudLashing'&&o.userData.falls)falls.push({pts:worldS(o), ...o.userData.falls});
else if(p.key==='crossbeam'&&o.userData.crossbeam)beams.push({ ...extent(worldS(o)), ...o.userData.crossbeam});
});
let off=0,feet=0,first=null;
for(const o of shr){
const mk=(H.masts||[])[o.userData.mast];if(!mk||kindOf(mk)!=='deadeyes')continue;
const pts=worldS(o);
for(let i=0;i+7<pts.length;i+=8){
const a=cenOf(pts.slice(i,i+4)),b=cenOf(pts.slice(i+4,i+8)),foot=a[1]<b[1]?a:b;
feet++;
let best=null;
for(const d of dead){const dist=Math.hypot(foot[0]-d.c[0],foot[1]-d.c[1],foot[2]-d.c[2]);if(!best||dist<best.dist)best={dist,r:d.r};}
if(!best||best.dist>1.5*best.r+.05){off++;if(!first)first={foot,mast:o.userData.mast,dist:best?best.dist:null};}
}
}
if(off)
say(v.id,'a shroud on no deadeye',`${off} of ${feet} lower shrouds on deadeye-class masts end more than 1.5 r from any deadeye (first: mast ${first.mast}, a foot at x ${first.foot[0].toFixed(2)}, y ${first.foot[1].toFixed(2)}, z ${first.foot[2].toFixed(2)}, ${first.dist === null ? 'no deadeye drawn' : 'the nearest deadeye ' + first.dist.toFixed(2) + ' m away'})`);
let offC=0,firstC=null;
for(const d of dead){
const localTop=c=>{let t=-Infinity;for(const q of c.pts)if(Math.abs(q[0]-d.c[0])<.3&&Math.sign(q[2])===Math.sign(d.c[2]))t=Math.max(t,q[1]);return t;};
const on=chans.some(c=>Math.sign(c.c[2])===Math.sign(d.c[2])&&d.c[0]>=c.xMin-.02&&d.c[0]<=c.xMax+.02
&&(c.rec?(d.c[1]-localTop(c)>0&&d.c[1]-localTop(c)<.5):(d.c[1]-c.c[1]>-.1&&d.c[1]-c.c[1]<.5)));
if(!on){offC++;if(!firstC)firstC=d;}
}
if(offC)
say(v.id,'a deadeye off its channel',`${offC} of ${dead.length} deadeyes stand over no channel (first at x ${firstC.c[0].toFixed(2)}, y ${firstC.c[1].toFixed(2)}, z ${firstC.c[2].toFixed(2)})`);
(H.masts||[]).forEach((mk,mi)=>{
if(kindOf(mk)!=='deadeyes')return;
const mx=(mk.at-.5)*H.lwl;
for(const sgn of[-1,1])
if(!chans.some(c=>Math.sign(c.c[2])===sgn&&(c.rec?mx>=c.xMin-.06*H.lwl&&mx<=c.xMax+.06*H.lwl:Math.abs(c.c[0]-mx)<.06*H.lwl)))
say(v.id,'shrouds and no channel',`mast ${mi} (${mk.rig}, ${mk.shrouds} shrouds a side) sets up on deadeyes and draws no ${sideOf(sgn)} channel within ${(0.06 * H.lwl).toFixed(1)} m of its station`);
});
let offT=0,feetT=0,firstT=null;
for(const o of shr){
const mk=(H.masts||[])[o.userData.mast];if(!mk||kindOf(mk)!=='tackle')continue;
const pts=worldS(o);
for(let i=0;i+7<pts.length;i+=8){
const a=cenOf(pts.slice(i,i+4)),b=cenOf(pts.slice(i+4,i+8)),foot=a[1]<b[1]?a:b;
feetT++;
let best=null;
for(const t of tack){if(!t.upper)continue;const dist=Math.hypot(foot[0]-t.c[0],foot[1]-t.c[1],foot[2]-t.c[2]);if(!best||dist<best.dist)best={dist,len:t.len};}
if(!best||best.dist>best.len*.75+.05){offT++;if(!firstT)firstT={foot,mast:o.userData.mast,dist:best?best.dist:null};}
}
}
if(offT)
say(v.id,'a shroud on no tackle',`${offT} of ${feetT} lower shrouds on tackle-class masts end away from any tackle's upper block (first: mast ${firstT.mast}, a foot at x ${firstT.foot[0].toFixed(2)}, y ${firstT.foot[1].toFixed(2)}, z ${firstT.foot[2].toFixed(2)}, ${firstT.dist === null ? 'no tackle drawn' : 'the nearest upper block ' + firstT.dist.toFixed(2) + ' m away'})`);
if(tack.length){
const HSt=SHIPS_HULL.hullSurface(H),capH=H.capM?H.capM:H.beam*.016*1.6;
let offR=0,firstR=null;
for(const t of tack){
if(t.upper)continue;
let uf=.5+t.c[0]/ H.lwl;
for(let k=0;k<2;k++)uf=Math.max(.02,Math.min(.98,.5+(t.c[0]-HSt.rake(uf))/ H.lwl));
const top=HSt.sheer(uf)+capH,hb=Math.abs(SHIPS_HULL.surfacePoint(H,HSt,uf,1)[2]);
const dy=t.c[1]-top,dz=Math.abs(t.c[2])-hb;
if(dy<-.05||dy>t.len*1.5+.1||Math.abs(dz)>.35){offR++;if(!firstR)firstR={t,dy,dz};}
}
if(offR)
say(v.id,'a tackle off the rail',`${offR} lower tackle blocks stand off the rail's cap (first: mast ${firstR.t.mast} shroud ${firstR.t.shroud} ${sideOf(firstR.t.side)}, ${firstR.dy.toFixed(2)} m over the cap, ${firstR.dz.toFixed(2)} m outboard of the sheer's half-breadth)`);
}
(H.masts||[]).forEach((mk,mi)=>{
if(kindOf(mk)!=='tackle')return;
for(const sgn of[-1,1]){
const n=tack.filter(t=>t.mast===mi&&t.side===sgn&&t.upper).length;
if(n!==mk.shrouds)
say(v.id,'shrouds and no tackle',`mast ${mi} (${mk.rig}, ${mk.shrouds} shrouds a side) sets up on tackles and draws ${n} ${sideOf(sgn)} tackle${n === 1 ? '' : 's'}`);
}
});
let offL=0,feetL=0,firstL=null;
for(const o of shr){
const mk=(H.masts||[])[o.userData.mast];if(!mk||kindOf(mk)!=='lashing')continue;
const pts=worldS(o);
for(let i=0;i+7<pts.length;i+=8){
const a=cenOf(pts.slice(i,i+4)),b=cenOf(pts.slice(i+4,i+8)),foot=a[1]<b[1]?a:b;
feetL++;
let best=null;
for(const e of lash){
const at=e.top?e.top:e.eye;
const dist=Math.hypot(foot[0]-at[0],foot[1]-at[1],foot[2]-at[2]);if(best===null||dist<best)best=dist;}
if(best===null||best>.10){offL++;if(!firstL)firstL={foot,mast:o.userData.mast,dist:best};}
}
}
if(offL)
say(v.id,'a shroud on no lashing',`${offL} of ${feetL} lower shrouds on lashing-class masts end away from any lashing's eye (first: mast ${firstL.mast}, a foot at x ${firstL.foot[0].toFixed(2)}, y ${firstL.foot[1].toFixed(2)}, z ${firstL.foot[2].toFixed(2)}, ${firstL.dist === null ? 'no lashing drawn' : 'the nearest eye ' + firstL.dist.toFixed(2) + ' m away'})`);
if(lash.length){
const HSl=SHIPS_HULL.hullSurface(H),capHl=H.capM?H.capM:H.beam*.016*1.6;
let offB=0,firstB=null;
for(const e of lash){
const st=e.seat;let on;
if(e.timber&&e.timber.what==='crossbeam')
on=beams.some(bm=>st[0]>=bm.xMin-.02&&st[0]<=bm.xMax+.02&&Math.abs(st[1]-bm.yMax)<=.05&&Math.abs(st[2])<=bm.zMax+.02);
else{
let uf=.5+st[0]/ H.lwl;
for(let k=0;k<2;k++)uf=Math.max(.02,Math.min(.98,.5+(st[0]-HSl.rake(uf))/ H.lwl));
const top=HSl.sheer(uf)+capHl,hb=Math.abs(SHIPS_HULL.surfacePoint(H,HSl,uf,1)[2]);
on=Math.abs(st[1]-top)<=.05&&Math.abs(Math.abs(st[2])-hb)<=.35;
}
if(!on){offB++;if(!firstB)firstB=e;}
}
if(offB)
say(v.id,'a lashing off its beam',`${offB} of ${lash.length} shroud lashings seat on no built ${firstB.timber && firstB.timber.what === 'crossbeam' ? 'crossbeam' : 'cap'} (first: mast ${firstB.mast} shroud ${firstB.shroud} ${sideOf(firstB.side)}, seat at x ${firstB.seat[0].toFixed(2)}, y ${firstB.seat[1].toFixed(2)}, z ${firstB.seat[2].toFixed(2)}; ${beams.length} crossbeams built)`);
}
(H.masts||[]).forEach((mk,mi)=>{
if(kindOf(mk)!=='lashing')return;
for(const sgn of[-1,1]){
const n=lash.filter(e=>e.mast===mi&&e.side===sgn).length;
if(n!==mk.shrouds)
say(v.id,'shrouds and no lashing',`mast ${mi} (${mk.rig}, ${mk.shrouds} shrouds a side) sets up on lashings and draws ${n} ${sideOf(sgn)} lashing${n === 1 ? '' : 's'}`);
}
});
(H.masts||[]).forEach((mk,mi)=>{
if(kindOf(mk)!=='lashing')return;
const plateRead=mk.sail&&mk.sail.yard>0;
const BF=mk.shroudFoot;
if(!BF||!BF.block){
if(plateRead)say(v.id,"a lashed shroud whose foot fitting is a class figure while its spars are the plate's",`mast ${mi} at u ${mk.at}: sail.yard ${mk.sail.yard} m is a plate read and the record carries no shroudFoot — the 2010 plates show a hardwood bullseye at every foot`);
return;
}
if(BF.block!=='bullseye')return;
const mine=lash.filter(e=>e.mast===mi),hearts=mine.filter(e=>e.heart);
const want=(mk.shrouds|0)*2;
if(hearts.length!==want)say(v.id,'a lashed shroud with no bullseye',`mast ${mi}: ${hearts.length} hearts built at the feet, ${want} (${mk.shrouds} a side) recorded as bullseyes`);
let offLen=0,offAt=0,first=null;
for(const e of hearts){
const L=e.heart.len,rec=BF.lengthM||.36;
if(Math.abs(L-rec)>rec*.25){offLen++;if(!first)first={e,L};}
const d=Math.hypot(e.c[0]-e.eye[0],e.c[1]-e.eye[1],e.c[2]-e.eye[2]);
if(d>.10){offAt++;if(!first)first={e,L,d};}
}
if(offLen)say(v.id,'a bullseye not the length the plate reads',`mast ${mi}: ${offLen} of ${hearts.length} hearts off the record's ${BF.lengthM} m by more than 25% (first: ${first.L.toFixed(3)} m, shroud ${first.e.shroud} ${sideOf(first.e.side)})`);
if(offAt)say(v.id,'a bullseye off its shroud',`mast ${mi}: ${offAt} of ${hearts.length} hearts more than 0.10 m from the eye point on the shroud's line (first: ${first.d.toFixed(3)} m, shroud ${first.e.shroud} ${sideOf(first.e.side)})`);
if(!(BF.holeOverSeatM>0)){
if(plateRead)say(v.id,"a bullseye whose height over the beam is a class figure while its spars are the plate's",`mast ${mi}: the record reads the heart (${BF.lengthM} m) but not how far its hole stands over the timber the lanyard wraps — the 2010 deck plate shows it at the nearest foot`);
}else{
const tol=BF.holeOverSeatToleranceM>0?BF.holeOverSeatToleranceM:.10;
let offH=0,firstH=null;
for(const e of hearts){
const d=Math.hypot(e.c[0]-e.seat[0],e.c[1]-e.seat[1],e.c[2]-e.seat[2]);
if(Math.abs(d-BF.holeOverSeatM)>tol){offH++;if(!firstH)firstH={e,d};}
}
if(offH)say(v.id,'a bullseye not at the height the plate reads',`mast ${mi}: ${offH} of ${hearts.length} hearts' centres more than ${tol} m off the record's ${BF.holeOverSeatM} m from the seat (first: ${firstH.d.toFixed(3)} m, shroud ${firstH.e.shroud} ${sideOf(firstH.e.side)})`);
}
});
(H.masts||[]).forEach((mk,mi)=>{
if(kindOf(mk)!=='lashing')return;
const BF=mk.shroudFoot;if(!BF||BF.block!=='bullseye')return;
const hearts=lash.filter(e=>e.mast===mi&&e.heart&&e.pts),fm=falls.filter(f=>f.mast===mi);
if(!hearts.length)return;
if(!fm.length){say(v.id,'a bullseye with no lanyard',`mast ${mi}: ${hearts.length} hearts and no lanyard mesh`);return;}
const segs=[];
for(const f of fm){const P=f.pts;for(let i=0;i+7<P.length;i+=8)segs.push([cenOf(P.slice(i,i+4)),cenOf(P.slice(i+4,i+8))]);}
const want=Math.max(2,Math.min(4,Math.round(BF.turns||3)));
const len=BF.lengthM||.36,wid=BF.breadthM||.22,thk=BF.thicknessM||.05;
const hole=Math.max(.03,Math.min(wid*.3,.08))/2;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/ l,a[1]/ l,a[2]/ l];};
const crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
let badN=0,badAxis=0,inWood=0,firstN=null,firstW=null;
for(const e of hearts){
const c=e.c,U=nrm(sub(e.heart.top,e.heart.bot));
let W=null,wBest=0;
for(const q of e.pts){const dq=sub(q,c),t=dot(dq,U),perp=[dq[0]-U[0]*t,dq[1]-U[1]*t,dq[2]-U[2]*t],m=Math.hypot(perp[0],perp[1],perp[2]);if(m>wBest){wBest=m;W=nrm(perp);}}
const A=nrm(crs(U,W));
let through=0,along=0;
for(const[a,b]of segs){
const da=Math.hypot(a[0]-c[0],a[1]-c[1],a[2]-c[2]),db=Math.hypot(b[0]-c[0],b[1]-c[1],b[2]-c[2]);
if(da<.06&&db<.06){through++;if(Math.abs(dot(nrm(sub(b,a)),A))>.9)along++;}
if(Math.min(da,db)>len)continue;
const L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),nS=Math.max(2,Math.ceil(L/.02)+1);
for(let i=0;i<nS;i++){
const t=i/(nS-1),q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],dq=sub(q,c);
const u=dot(dq,U),w=dot(dq,W),ax=dot(dq,A),rho=Math.hypot(u*wid/ len,w);
if(Math.abs(ax)<thk/2*.9&&rho>hole+.003&&rho<wid/2-.003){inWood++;if(!firstW)firstW={e,q,rho,ax};break;}
}
}
if(through!==want||along!==through){badN++;if(!firstN)firstN={e,through,along};}
}
if(badN)say(v.id,'a lanyard not rove through its bullseye',`mast ${mi}: ${badN} of ${hearts.length} hearts have not ${want} falls through the hole along its axis (first: shroud ${firstN.e.shroud} ${sideOf(firstN.e.side)}, ${firstN.through} segments through the hole, ${firstN.along} along the axis)`);
if(inWood)say(v.id,"a lanyard through the heart's wood",`mast ${mi}: ${inWood} lanyard segments pass through a heart's wood (first: shroud ${firstW.e.shroud} ${sideOf(firstW.e.side)}, a point ${firstW.rho.toFixed(3)} m from the hole's centre in the heart's plane, ${firstW.ax.toFixed(3)} m along its axis)`);
});
{
const lm=(H.masts||[]).filter(mk=>kindOf(mk)==='lashing');
if(lm.length>=1&&falls.length){
const groups=new Map();
for(const e of lash){
const T=e.timber;if(!T||T.what!=='crossbeam'||!e.seat||e.mast===undefined)continue;
const fm=falls.filter(f=>f.mast===e.mast);if(!fm.length)continue;
const rr=fm[0].ropeR||.007,sgn=e.side<0?-1:1,key=`${T.x.toFixed(2)}|${sgn}`;
const at=q=>Math.abs(q[0]-T.x)<=T.lenX/2+rr*2+.01&&q[1]>=T.yBot-rr*2-.01&&q[1]<=T.yTop+rr*2+.01&&q[2]*sgn>0&&Math.abs(q[2]-e.seat[2])<.5;
const zs=[];
for(const f of fm){const P=f.pts;for(let i=0;i+7<P.length;i+=8){
const a=cenOf(P.slice(i,i+4)),b=cenOf(P.slice(i+4,i+8));
if(at(a)&&at(b))zs.push(Math.abs(a[2]),Math.abs(b[2]));}}
if(!zs.length)continue;
if(!groups.has(key))groups.set(key,{T,sgn,masts:new Map()});
const gm=groups.get(key).masts;
if(!gm.has(e.mast))gm.set(e.mast,{rr,zs:[],mast:e.mast,seat:Math.abs(e.seat[2])});
gm.get(e.mast).zs.push(...zs);
}
const meanOf=zs=>zs.reduce((t,z)=>t+z,0)/ zs.length;
for(const gp of groups.values()){
const ms=[...gp.masts.keys()].sort((a,b)=>((H.masts[a]||{}).at||0)-((H.masts[b]||{}).at||0));
const inner=ms.map(m=>gp.masts.get(m)).sort((a,b)=>meanOf(a.zs)-meanOf(b.zs))[0];
const off=meanOf(inner.zs)-inner.seat;
if(Math.abs(off)>inner.rr*2+1e-6)
say(v.id,'a lanyard off its seat',`crossbeam at u ${gp.T.u !== undefined ? (+gp.T.u).toFixed(2) : gp.T.x.toFixed(2)} on the ${sideOf(gp.sgn)} side: mast ${inner.mast}'s turns wrap the beam centred ${Math.abs(off).toFixed(3)} m ${off > 0 ? 'outboard' : 'inboard'} of the seat its heart stands over, a rope's diameter (${(inner.rr * 2).toFixed(3)} m) allowed; ${ms.length === 1 ? 'no other mast takes the beam' : `${ms.length} masts take the beam`} (${inner.zs.length / 2} turn segments read off the lanyard meshes)`);
for(let i=0;i+1<ms.length;i++){
const F=gp.masts.get(ms[i]),A=gp.masts.get(ms[i+1]);
const gap=Math.min(...A.zs)-Math.max(...F.zs),rr=Math.max(F.rr,A.rr);
if(gap<rr*2-1e-6)
say(v.id,"a shared beam's lanyards the wrong way round",`crossbeam at u ${gp.T.u !== undefined ? (+gp.T.u).toFixed(2) : gp.T.x.toFixed(2)} ${sideOf(gp.sgn)}: mast ${ms[i + 1]}'s turns ${gap < 0 ? 'lie inboard of' : 'touch'} mast ${ms[i]}'s — the nearest after turn stands ${gap.toFixed(3)} m outboard of the farthest forward turn, a rope's diameter (${(rr * 2).toFixed(3)} m) wanted (${A.zs.length / 2} after and ${F.zs.length / 2} forward turn segments read off the lanyard meshes)`);
}
}
}
}
}
{
const rigRow=(v.rows||[]).find(r=>Array.isArray(r)&&String(r[0]).toLowerCase()==='rig');
const W={one:1,single:1,two:2,three:3,four:4,five:5,six:6,seven:7};
if(rigRow){
const txt=String(rigRow[1]).toLowerCase().replace(/\*/g,'');
const n=(H.masts||[]).length;
const rng=/(?<!than )\b(one|single|two|three|four|five|six|seven) (?:to|or) (one|two|three|four|five|six|seven)[- ]mast/.exec(txt);
const one=/(?<!than )\b(one|single|two|three|four|five|six|seven)[- ]mast/.exec(txt);
if(rng){
const lo=W[rng[1]],hi=W[rng[2]];
if(n<lo||n>hi)
say(v.id,'a rig row the masts contradict',`the Rig row says "${rng[0]}" and hull.masts steps ${n}`);
}else if(one){
if(W[one[1]]!==n)
say(v.id,'a rig row the masts contradict',`the Rig row says "${one[0]}" and hull.masts steps ${n}`);
}
}
}
{
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
const hullPt=(o,k,out)=>{const a=o.geometry.attributes.position;return out.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);};
const cc=[],heels=[],mhf=[],shrM=[],collars=[];
g.traverse(o=>{
if(!o.isMesh||!o.geometry)return;
const pointsOf=()=>{o.updateMatrixWorld(true);const V=new THREE.Vector3(),P=[];for(let k=0;k<o.geometry.attributes.position.count;k++){hullPt(o,k,V);P.push(V.clone());}return P;};
if(o.userData.mastheadFitting){
const P=pointsOf();const c=new THREE.Vector3();let yMin=1e9,yMax=-1e9,xMin=1e9,xMax=-1e9;
for(const q of P){c.add(q);yMin=Math.min(yMin,q.y);yMax=Math.max(yMax,q.y);xMin=Math.min(xMin,q.x);xMax=Math.max(xMax,q.x);}
c.divideScalar(Math.max(1,P.length));
mhf.push({rec:o.userData.mastheadFitting,c,yMin,yMax,xMin,xMax});}
if(o.userData.shroudEye){
const P=pointsOf();const c=new THREE.Vector3();for(const q of P)c.add(q);c.divideScalar(Math.max(1,P.length));
collars.push({rec:o.userData.shroudEye,c});}
if(o.userData.segs&&o.userData.mast!==undefined&&o.userData.feetKind!==undefined){
shrM.push({mast:o.userData.mast,P:pointsOf()});}
if(o.userData.crabclaw){
const P=pointsOf();let yMin=1e9,yMax=-1e9;for(const q of P){yMin=Math.min(yMin,q.y);yMax=Math.max(yMax,q.y);}
const band=P.filter(q=>q.y<yMin+(yMax-yMin)*.03);const c=new THREE.Vector3();for(const q of band)c.add(q);c.divideScalar(Math.max(1,band.length));
let r=0;for(const q of band)r=Math.max(r,Math.hypot(q.x-c.x,q.z-c.z));
cc.push(Object.assign({heelR:r},o.userData.crabclaw));}
const p=tagOf(o);
if(p&&p.key==='mast'){
const P=pointsOf();let yMin=1e9,yMax=-1e9;for(const q of P){yMin=Math.min(yMin,q.y);yMax=Math.max(yMax,q.y);}
const span=yMax-yMin;if(span<.5)return;
const lo=new THREE.Vector3(),hi=new THREE.Vector3();let nl=0,nh=0,rF=0;
for(const q of P){if(q.y<yMin+span*.02){lo.add(q);nl++;}if(q.y>yMax-span*.02){hi.add(q);nh++;}}
lo.divideScalar(Math.max(1,nl));hi.divideScalar(Math.max(1,nh));
for(const q of P)if(q.y<yMin+span*.02)rF=Math.max(rF,Math.hypot(q.x-lo.x,q.z-lo.z));
heels.push({x:lo.x,y:lo.y,lo,hi,rFoot:rF,yMin,yMax});}
});
(H.masts||[]).forEach((mk,i)=>{
const sg=mk.sail;if(!sg||!(sg.yard>0)||!(sg.boom>0))return;
const b=cc.find(c=>Math.abs(c.at-mk.at)<1e-6);
if(!b){say(v.id,'a recorded sail the builder did not draw',`mast ${i} at u ${mk.at}: sail.yard ${sg.yard} m recorded, no crab claw built from it`);return;}
if(!b.fromRecord||Math.abs(b.yard-sg.yard)>.02||Math.abs(b.boom-sg.boom)>.02)
say(v.id,"crab-claw spars that are not the record's",`mast ${i}: yard ${b.yard.toFixed(2)} m and boom ${b.boom.toFixed(2)} m built, ${sg.yard} and ${sg.boom} recorded`);
if(Math.abs(b.boomAngle-sg.boomAngle)>.5)
say(v.id,'a crab-claw boom at the wrong angle',`mast ${i}: ${b.boomAngle.toFixed(1)}° built, ${sg.boomAngle}° recorded`);
let heel=null;for(const h of heels)if(!heel||Math.abs(h.x-b.mastX)<Math.abs(heel.x-b.mastX))heel=h;
if(heel){
const d=heel.hi.clone().sub(heel.lo);const tt=Math.abs(d.y)>1e-6?(b.tack[1]-heel.lo.y)/ d.y:0;const ax=heel.lo.clone().addScaledVector(d,tt);
const nA=new THREE.Vector3(d.y,-d.x,0).normalize();if(nA.x<0)nA.negate();
const want=heel.rFoot+(b.heelR||0);const aft=(b.tack[0]-ax.x)*nA.x+(b.tack[1]-ax.y)*nA.y;const off=aft-want;
if(Math.abs(off)>.06)say(v.id,'a crab-claw tack away from its mast',`mast ${i}: the tack at x ${b.tack[0].toFixed(2)} stands ${aft.toFixed(3)} m abaft the axis at its height against the two radii ${want.toFixed(3)} (mast ${heel.rFoot.toFixed(3)} + yard heel ${(b.heelR || 0).toFixed(3)})`);}
if(mk.heightM===undefined)say(v.id,"a crab-claw mast whose height is a class share while its spars are the plate's",`mast ${i} at u ${mk.at}: sail.yard ${sg.yard} m is a plate read and the pole under it carries no heightM (${mk.height !== undefined ? mk.height + " of Steel's main" : 'no height at all'})`);
else if(heel){
const built=heel.yMax-heel.yMin;
if(Math.abs(built-mk.heightM)>.05)say(v.id,"a crab-claw mast built against its record's height",`mast ${i}: ${built.toFixed(3)} m deck to head built, ${mk.heightM} recorded`);
if(sg.tipOverHeadM===undefined)say(v.id,'a crab-claw sail record that does not say where its yard ends over the masthead',`mast ${i}: sail.tipOverHeadM missing`);
else{const over=b.yardTip[1]-heel.yMax;
if(Math.abs(over-sg.tipOverHeadM)>.5)say(v.id,over>sg.tipOverHeadM?'a crab-claw yard standing too far above its masthead':'a crab-claw yard stopping short above its masthead',`mast ${i}: the yard's tip ${over.toFixed(2)} m over the masthead against the plate's ${sg.tipOverHeadM}`);}
}
if(heel){
const MH=mk.masthead;
if(!MH)say(v.id,"a crab-claw masthead whose fittings are unread while its spars are the plate's",`mast ${i} at u ${mk.at}: sail.yard ${sg.yard} m is a plate read and the pole under it carries no masthead record — the head is bare on its forward face`);
else{
const d=heel.hi.clone().sub(heel.lo),axX=y=>heel.lo.x+(Math.abs(d.y)>1e-6?(y-heel.lo.y)/ d.y:0)*d.x;
const mine=mhf.filter(f=>Math.abs(f.c.x-axX(f.c.y))<=1.0&&f.c.y>=heel.yMax-3);
const blocks=mine.filter(f=>f.rec.kind==='block'),horns=mine.filter(f=>f.rec.kind==='horn');
const want=MH.blocks|0;
if(blocks.length!==want)say(v.id,'a crab-claw masthead with the wrong count of blocks',`mast ${i}: ${blocks.length} block meshes within 1 m of the axis under the head, ${want} recorded`);
for(const f of blocks){
const fwd=axX(f.c.y)-f.c.x,under=heel.yMax-f.c.y;
if(fwd<heel.rFoot)say(v.id,'a masthead block that is not on the forward face',`mast ${i}: block ${f.rec.i} centred ${fwd.toFixed(3)} m forward of the axis (the pole's foot radius is ${heel.rFoot.toFixed(3)})`);
const lo=(MH.firstUnderHeadM!==undefined?MH.firstUnderHeadM:.34)-.15,hi=(MH.lastUnderHeadM!==undefined?MH.lastUnderHeadM:1.3)+.3;
if(under<lo||under>hi)say(v.id,"a masthead block outside the band the plate reads",`mast ${i}: block ${f.rec.i} centred ${under.toFixed(2)} m under the head against the record's ${lo.toFixed(2)}–${hi.toFixed(2)}`);
}
if(MH.horn){
if(horns.length!==1)say(v.id,'a crab-claw masthead without its horn',`mast ${i}: ${horns.length} horn meshes at the head, one recorded`);
else{const f=horns[0],gap=heel.yMax-f.yMax,fwd=axX(f.c.y)-f.c.x;
if(gap>.10||gap<-.05)say(v.id,"a masthead horn that does not reach the head",`mast ${i}: the horn's top ${gap.toFixed(3)} m under the pole's top`);
if(fwd<=0)say(v.id,'a masthead horn abaft its pole',`mast ${i}: the horn's centre ${(-fwd).toFixed(3)} m abaft the axis`);}
}else if(horns.length)say(v.id,'a masthead horn the record does not read',`mast ${i}: ${horns.length} horn meshes, none recorded`);
}
}
if(heel){
const SH=mk.shroudHead;
if(!SH||SH.firstUnderHeadM===undefined||SH.lastUnderHeadM===undefined)
say(v.id,"a crab-claw mast whose shrouds leave the pole at a class height while its spars are the plate's",`mast ${i} at u ${mk.at}: sail.yard ${sg.yard} m is a plate read and the record carries no shroudHead band — the 2009 broadside at 8x shows where the shrouds converge on the pole`);
else if(mk.shrouds&&mk.shroudsProvenance===undefined)
say(v.id,"a crab-claw shroud count that is a class figure while its spars are the plate's",`mast ${i}: ${mk.shrouds} shrouds a side recorded with no provenance — the plate shows the count`);
else{
const d=heel.hi.clone().sub(heel.lo),axX=y=>heel.lo.x+(Math.abs(d.y)>1e-6?(y-heel.lo.y)/ d.y:0)*d.x;
const cen=A=>{const c=new THREE.Vector3();for(const q of A)c.add(q);return c.divideScalar(Math.max(1,A.length));};
const heads=[];
for(const m of shrM){if(m.mast!==i)continue;
for(let k=0;k+7<m.P.length;k+=8){const a=cen(m.P.slice(k,k+4)),b2=cen(m.P.slice(k+4,k+8));heads.push(a.y>b2.y?a:b2);}}
const want=(mk.shrouds|0)*2;
if(heads.length!==want)say(v.id,'a crab-claw mast with the wrong count of shrouds',`mast ${i}: ${heads.length} lower shroud segments built, ${want} (${mk.shrouds} a side) recorded`);
const lo=SH.firstUnderHeadM-.15,hi=SH.lastUnderHeadM+.15;
const mine=collars.filter(c=>Math.abs(c.c.x-axX(c.c.y))<=.5&&c.c.y>=heel.yMax-3);
if(mine.length!==(mk.shrouds|0))say(v.id,'a crab-claw mast with the wrong count of shroud collars',`mast ${i}: ${mine.length} collars round the pole under the head, ${mk.shrouds} (one a pair) recorded`);
let outBand=0,offPole=0,noCollar=0,first=null;
for(const h of heads){
const under=heel.yMax-h.y,off=Math.hypot(h.x-axX(h.y),h.z);
if(under<lo||under>hi){outBand++;if(!first)first={h,under,off};}
if(off>heel.rFoot+.08){offPole++;if(!first)first={h,under,off};}
if(!mine.some(c=>Math.abs(c.c.y-h.y)<=.06&&Math.abs(c.c.x-axX(c.c.y))<=.10)){noCollar++;if(!first)first={h,under,off};}
}
if(outBand)say(v.id,"a shroud leaving the pole outside the band the plate reads",`mast ${i}: ${outBand} of ${heads.length} upper ends outside ${lo.toFixed(2)}–${hi.toFixed(2)} m under the head (first: ${first.under.toFixed(3)} m under, x ${first.h.x.toFixed(2)}, z ${first.h.z.toFixed(2)})`);
if(offPole)say(v.id,'a shroud head standing off its pole',`mast ${i}: ${offPole} of ${heads.length} upper ends more than the foot radius + 0.08 m from the axis (first: ${first.off.toFixed(3)} m against ${heel.rFoot.toFixed(3)})`);
if(noCollar)say(v.id,'a shroud head with no collar round the pole',`mast ${i}: ${noCollar} of ${heads.length} upper ends have no shroud collar within 0.06 m of their height (first: ${first.under.toFixed(3)} m under the head)`);
}
}
});
const saRow=(v.rows||[]).find(r=>Array.isArray(r)&&/^sail area$/i.test(String(r[0]).trim()));
if(saRow){
const mnum=/([0-9][0-9,]*(?:\.[0-9]+)?)\s*m²/.exec(String(saRow[1]).replace(/\*/g,''));
const rowA=mnum?parseFloat(mnum[1].replace(/,/g,'')):NaN;
const con=v.sailAreaContested;
let expect=rowA,src='the Sail area row';
if(con){
const used=con.used==='plate'?con.plate:con.used==='record'?con.record:NaN;
if(!(used>0))say(v.id,'a sail-area contest that names no figure',`sailAreaContested.used = ${con.used}`);
else{expect=used;src=`sailAreaContested, ${con.used} ${used} m² against the row's ${rowA}`;}
}
let built=0;const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3();
g.traverse(o=>{
if(!o.isMesh||!o.geometry||!o.userData.kind||o.userData.kind==='furl')return;
o.updateMatrixWorld(true);const ix=o.geometry.index,n=ix?ix.count:o.geometry.attributes.position.count;
const at=(k,out)=>hullPt(o,ix?ix.getX(k):k,out);
for(let k=0;k+2<n;k+=3){at(k,A);at(k+1,B);at(k+2,C);built+=B.sub(A).cross(C.sub(A)).length()/2;}
});
if(expect>0&&Math.abs(built-expect)/ expect>.25)
say(v.id,'a sail area the cloth contradicts',`${built.toFixed(1)} m² of cloth built against ${expect} m² (${src})`);
}
}
{
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
const hullPts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const masts=[],cloths=[];
g.traverse(o=>{
if(!o.isMesh||!o.geometry)return;const p=tagOf(o);
if(p&&p.key==='mast'){
const pts=hullPts(o);let yMin=1e9,yMax=-1e9;for(const q of pts){yMin=Math.min(yMin,q.y);yMax=Math.max(yMax,q.y);}
const span=yMax-yMin;if(span<.5)return;
const c=new THREE.Vector3();for(const q of pts)c.add(q);c.divideScalar(pts.length);
let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;
for(const q of pts){const dx=q.x-c.x,dy=q.y-c.y,dz=q.z-c.z;xx+=dx*dx;xy+=dx*dy;xz+=dx*dz;yy+=dy*dy;yz+=dy*dz;zz+=dz*dz;}
const d=new THREE.Vector3(0,1,0);
for(let it=0;it<60;it++)d.set(xx*d.x+xy*d.y+xz*d.z,xy*d.x+yy*d.y+yz*d.z,xz*d.x+yz*d.y+zz*d.z).normalize();
if(d.y<0)d.negate();
let tMin=1e9,tMax=-1e9;for(const q of pts){const t=(q.x-c.x)*d.x+(q.y-c.y)*d.y+(q.z-c.z)*d.z;tMin=Math.min(tMin,t);tMax=Math.max(tMax,t);}
masts.push({name:p.name,foot:c.clone().addScaledVector(d,tMin),head:c.clone().addScaledVector(d,tMax)});
}
if(o.userData.kind==='tri'||o.userData.kind==='quad'||o.userData.kind==='square')cloths.push(o);
});
const T=new THREE.Vector3();
for(const o of cloths){
const pts=hullPts(o),ix=o.geometry.index,n=ix?ix.count:pts.length,row=Math.round(Math.sqrt(pts.length));
let xMin=1e9,xMax=-1e9,yTop=-1e9;for(const q of pts){xMin=Math.min(xMin,q.x);xMax=Math.max(xMax,q.x);yTop=Math.max(yTop,q.y);}
const own=o.userData.mastX,named=typeof own==='number',isSquare=o.userData.kind==='square';
for(const m of masts){
const dir=m.head.clone().sub(m.foot),len=dir.length();dir.normalize();
const ray=new THREE.Ray(m.foot,dir);let best=null;
for(let k=0;k+2<n;k+=3){
const a=ix?ix.getX(k):k,b=ix?ix.getX(k+1):k+1,c=ix?ix.getX(k+2):k+2;
if(ray.intersectTriangle(pts[a],pts[b],pts[c],false,T)){const d=T.distanceTo(m.foot);
if(d<=len&&(!best||d<best.d))best={d,at:T.clone(),i:Math.floor(a/ row),j:a%row};}
}
if(!best)continue;
const onYard=isSquare?(yTop-best.at.y)<.35
:o.userData.kind==='tri'?best.i<=1:best.j>=row-2;
const inRun=m.foot.x>xMin-.5&&m.foot.x<xMax+.5;
const isOwn=named?Math.abs(m.foot.x-own)<1.0
:inRun&&((best.at.x-xMin)<.15*(xMax-xMin)||onYard);
const held=o.userData.held||[],isQuad=o.userData.kind==='quad';
const onMast=!!o.userData.luffOnMast||!!o.userData.besideMast
||(isQuad&&held.includes('luff'))
||(isQuad&&held.includes('head')&&held.includes('foot')&&!held.includes('luff'));
if(isOwn&&!onMast&&(!named||onYard))continue;
say(v.id,'a sail through a mast',`${o.userData.kind} cloth${named ? ' set on the mast at x ' + own.toFixed(2) : ''} (x ${xMin.toFixed(1)}–${xMax.toFixed(1)}) crossed by the axis of ${m.name} at x ${m.foot.x.toFixed(2)}: hit at x ${best.at.x.toFixed(2)}, y ${best.at.y.toFixed(2)}, z ${best.at.z.toFixed(2)}, grid ${best.i},${best.j}`);
}
}
}
const lateenRead=(G,STATE)=>{
const SB=STATE==='furled'?' (furled build)':'';
const inv=new THREE.Matrix4().copy(G.matrixWorld).invert();
const hullPts=o=>{const a=o.geometry.attributes.position,out=[],seen=new Set(),V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){const key=Math.round(a.getX(k)*1e5)+','+Math.round(a.getY(k)*1e5)+','+Math.round(a.getZ(k)*1e5);
if(seen.has(key))continue;seen.add(key);
V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const masts=[],yards=[],parrels=[],shrouds=[];
G.traverse(o=>{
if(!o.isMesh||!o.geometry)return;const p=tagOf(o);if(!p)return;
if(p.key==='mast'){
const pts=hullPts(o);let yMin=1e9,yMax=-1e9;for(const q of pts){yMin=Math.min(yMin,q.y);yMax=Math.max(yMax,q.y);}
const span=yMax-yMin;if(span<.5)return;
const lo=new THREE.Vector3(),hi=new THREE.Vector3();let nl=0,nh=0,rLo=0,rHi=0;
for(const q of pts){if(q.y<yMin+span*.02){lo.add(q);nl++;}if(q.y>yMax-span*.02){hi.add(q);nh++;}}
lo.divideScalar(nl);hi.divideScalar(nh);
for(const q of pts){if(q.y<yMin+span*.02)rLo=Math.max(rLo,Math.hypot(q.x-lo.x,q.z-lo.z));if(q.y>yMax-span*.02)rHi=Math.max(rHi,Math.hypot(q.x-hi.x,q.z-hi.z));}
masts.push({name:p.name,foot:lo,head:hi,rFoot:rLo,rHead:rHi,span});
}
if(p.key==='yard'&&p.name==='Lateen yard')yards.push({o,rec:o.userData.lateen||null});
if(p.key==='parrel')parrels.push(o);
if(p.key==='shroud')shrouds.push(o);
});
const axisAt=(m,y)=>{const d=m.head.clone().sub(m.foot);const t=Math.abs(d.y)>1e-6?(y-m.foot.y)/ d.y:0;return m.foot.clone().add(d.multiplyScalar(t));};
const axisDist=(m,q)=>{const d=m.head.clone().sub(m.foot).normalize();const w=q.clone().sub(m.foot);return w.sub(d.multiplyScalar(w.dot(d))).length();};
const mastR=(m,y)=>m.rFoot+(m.rHead-m.rFoot)*Math.max(0,Math.min(1,(y-m.foot.y)/ Math.max(1e-6,m.head.y-m.foot.y)));
for(const y of yards){
const pts=hullPts(y.o);let a=pts[0],b=pts[0];for(const q of pts){if(q.x<a.x)a=q;if(q.x>b.x)b=q;}
const len=a.distanceTo(b);if(len<1)continue;
const A=new THREE.Vector3(),B=new THREE.Vector3();let na=0,nb=0,rA=0,rB=0;
for(const q of pts){if(q.distanceTo(a)<len*.03){A.add(q);na++;}if(q.distanceTo(b)<len*.03){B.add(q);nb++;}}
A.divideScalar(na);B.divideScalar(nb);
for(const q of pts){if(q.distanceTo(a)<len*.03)rA=Math.max(rA,Math.hypot(q.y-A.y,q.z-A.z,q.x-A.x));if(q.distanceTo(b)<len*.03)rB=Math.max(rB,q.distanceTo(B));}
let m=null,bd=1e9;
const want=y.rec&&typeof y.rec.mastX==='number'?y.rec.mastX:A.x+(B.x-A.x)/3;
for(const mm of masts){const dd=Math.abs(mm.foot.x-want);if(dd<bd){bd=dd;m=mm;}}
if(!m){say(v.id,'a lateen yard slung off its mast'+SB,'no mast mesh on the hull');continue;}
const kx=(m.head.x-m.foot.x)/((m.head.y-m.foot.y)||1e-9);
const den=(B.x-A.x)-kx*(B.y-A.y);
const t=Math.abs(den)>1e-9?(m.foot.x-A.x+kx*(A.y-m.foot.y))/ den:(m.foot.x-A.x)/((B.x-A.x)||1e-9);
const cross=A.clone().lerp(B,Math.max(0,Math.min(1,t)));
const ax=axisAt(m,cross.y),off=Math.hypot(cross.x-ax.x,cross.z-ax.z);
const rM=mastR(m,cross.y),rY=rA+(rB-rA)*Math.max(0,Math.min(1,t));
const where=`yard ${len.toFixed(1)} m on the mast at x ${m.foot.x.toFixed(2)}, crossing its station at y ${cross.y.toFixed(2)}`;
if(t<0||t>1||cross.y>m.head.y-.02||cross.y<m.foot.y)
say(v.id,'a lateen yard slung off its mast'+SB,`${where}: the mast runs y ${m.foot.y.toFixed(2)}–${m.head.y.toFixed(2)}, the sling ${(cross.y - m.head.y).toFixed(2)} m from its head`);
if(off<.9*(rM+rY))
say(v.id,'a lateen yard through its mast'+SB,`${where}: offset ${off.toFixed(3)} m from the axis, the mast ${rM.toFixed(3)} m and the yard ${rY.toFixed(3)} m in radius there`);
else if(off>rM+rY+.05)
say(v.id,'a lateen yard adrift of its mast'+SB,`${where}: offset ${off.toFixed(3)} m from the axis, the mast ${rM.toFixed(3)} m and the yard ${rY.toFixed(3)} m in radius there`);
let held=false;
for(const o of parrels){const pp=hullPts(o).filter(q=>Math.abs(q.y-cross.y)<.15);if(pp.length<8)continue;
const c=new THREE.Vector3();for(const q of pp)c.add(q);c.divideScalar(pp.length);const cax=axisAt(m,c.y);
if(Math.hypot(c.x-cax.x,c.z-cax.z)<.1){held=true;break;}}
if(!held)say(v.id,'a lateen yard held to its mast by nothing'+SB,`${where}: no parrel ring within 0.15 m of the sling's height centred on the mast`);
}
let loose=0,first=null;
for(const o of shrouds){
const pts=hullPts(o);let hi=pts[0];for(const q of pts)if(q.y>hi.y)hi=q;
let ok=false,near=null;
for(const m of masts){const d=axisDist(m,hi);if(near===null||d<near.d)near={m,d};
if(hi.y>=m.foot.y-.05&&hi.y<=m.head.y+.05&&d<3.5){ok=true;break;}}
if(!ok){loose++;if(!first)first={hi,near};}
}
if(loose&&STATE==='set')
say(v.id,'a shroud made fast above its mast',`${loose} of ${shrouds.length} shroud meshes end where no mast is (first: top at x ${first.hi.x.toFixed(2)}, y ${first.hi.y.toFixed(2)}, z ${first.hi.z.toFixed(2)}; the nearest axis ${first.near ? first.near.m.name + ' at x ' + first.near.m.foot.x.toFixed(2) + ', head y ' + first.near.m.head.y.toFixed(2) + ', ' + first.near.d.toFixed(2) + ' m off' : 'none'})`);
};
lateenRead(g,'set');
const crabRead=(G,STATE)=>{
const SB=STATE==='furled'?' (furled build)':'';
const inv=new THREE.Matrix4().copy(G.matrixWorld).invert();
const hullPts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const axisOf=pts=>{
const c=new THREE.Vector3();for(const q of pts)c.add(q);c.divideScalar(pts.length);
let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;
for(const q of pts){const dx=q.x-c.x,dy=q.y-c.y,dz=q.z-c.z;xx+=dx*dx;xy+=dx*dy;xz+=dx*dz;yy+=dy*dy;yz+=dy*dz;zz+=dz*dz;}
const d=new THREE.Vector3(.31,.89,.33).normalize();
for(let it=0;it<60;it++)d.set(xx*d.x+xy*d.y+xz*d.z,xy*d.x+yy*d.y+yz*d.z,xz*d.x+yz*d.y+zz*d.z).normalize();
if(d.y<0)d.negate();
let tMin=1e9,tMax=-1e9;const ts=[];
for(const q of pts){const t=(q.x-c.x)*d.x+(q.y-c.y)*d.y+(q.z-c.z)*d.z;ts.push(t);tMin=Math.min(tMin,t);tMax=Math.max(tMax,t);}
const span=tMax-tMin;
const radAt=(t0,tol)=>{let r=0;pts.forEach((q,i)=>{if(Math.abs(ts[i]-t0)<=tol)r=Math.max(r,q.clone().sub(c).addScaledVector(d,-ts[i]).length());});return r;};
return{foot:c.clone().addScaledVector(d,tMin),head:c.clone().addScaledVector(d,tMax),dir:d,centre:c,span,rFoot:radAt(tMin,span*.02),rHead:radAt(tMax,span*.02)};
};
const masts=[],yards=[],lash=[],furls=[];
G.traverse(o=>{if(!o.isMesh||!o.geometry)return;
if(o.userData.kind==='furl'){if(STATE==='furled'){const pts=hullPts(o);const c=new THREE.Vector3();for(const q of pts)c.add(q);c.divideScalar(pts.length);furls.push({c,pts});}return;}
const p=tagOf(o);if(!p)return;
if(p.key==='yardLashing'){lash.push({rec:o.userData.yardLashing||{},pts:hullPts(o)});return;}
if(p.key==='mast'){const ax=axisOf(hullPts(o));if(ax.span>=.5)masts.push(ax);}
if(p.key==='yard'&&o.userData.crabclaw)yards.push({ax:axisOf(hullPts(o)),rec:o.userData.crabclaw});});
for(const yd of yards){
const Y=yd.ax,at=`the crab-claw yard on the mast at x ${yd.rec.mastX}`;
let m=null,bd=1e9;for(const mm of masts){const dd=Math.abs(mm.foot.x-yd.rec.mastX);if(dd<bd){bd=dd;m=mm;}}
if(!m){say(v.id,'a crab-claw yard with no mast'+SB,at);continue;}
const nA=new THREE.Vector3(m.dir.y,-m.dir.x,0).normalize();if(nA.x<0)nA.negate();
const mastR=h=>{const t=Math.max(0,Math.min(1,(h-m.foot.y)/ Math.max(1e-6,m.head.y-m.foot.y)));return m.rFoot+(m.rHead-m.rFoot)*t;};
const axisAt=h=>m.foot.clone().addScaledVector(m.dir,(h-m.foot.y)/(m.dir.y||1e-9));
const yardAt=h=>Y.foot.clone().addScaledVector(Y.dir,(h-Y.foot.y)/(Y.dir.y||1e-9));
const yardR=h=>{const t=Math.max(0,Math.min(1,(h-Y.foot.y)/ Math.max(1e-6,Y.head.y-Y.foot.y)));return Y.rFoot+(Y.rHead-Y.rFoot)*t;};
const h0=Y.foot.y+.3,h1=m.head.y-.1;let worstOff=-1e9,worstIn=1e9,zMax=0,fwd=false;
for(let i=0;i<5;i++){const h=h0+(h1-h0)*i/4;const d=yardAt(h).sub(axisAt(h));const aft=d.dot(nA);const ex=aft-(mastR(h)+yardR(h));
worstOff=Math.max(worstOff,ex);worstIn=Math.min(worstIn,ex);zMax=Math.max(zMax,Math.abs(d.z));if(aft<0)fwd=true;}
if(fwd)say(v.id,'a crab-claw yard forward of its mast'+SB,`${at}: its centre stands forward of the axis`);
else if(worstIn<-.03)say(v.id,'a crab-claw yard through its mast'+SB,`${at}: ${(-worstIn).toFixed(3)} m inside the two radii`);
if(worstOff>.05)say(v.id,'a crab-claw yard standing off its mast'+SB,`${at}: ${worstOff.toFixed(3)} m over the two radii (the mast's radius plus its own) at the worst of five stations`);
if(zMax>.03)say(v.id,"a crab-claw yard off its mast's centreline"+SB,`${at}: ${zMax.toFixed(3)} m athwartships of the axis`);
const L=lash.filter(l=>typeof l.rec.mastX==='number'&&Math.abs(l.rec.mastX-yd.rec.mastX)<.05);
if(L.length<2)say(v.id,'a crab-claw yard with no lashing to its mast'+SB,`${at}: ${L.length} lashing ring(s) drawn`);
else{
let nearHead=false,nearHeel=false;
for(const l of L){let lo=1e9,hi=-1e9,hm=0;for(const q of l.pts){hm+=q.y;const a=q.clone().sub(axisAt(q.y)).dot(nA);lo=Math.min(lo,a);hi=Math.max(hi,a);}hm/=l.pts.length;
if(hm>m.head.y-.6)nearHead=true;if(hm<Y.foot.y+.6)nearHeel=true;
const yFar=yardAt(hm).sub(axisAt(hm)).dot(nA)+yardR(hm);
if(lo>-mastR(hm)+.03||hi<yFar-.03)say(v.id,'a crab-claw lashing that does not go round both spars'+SB,`${at}: the ring at ${hm.toFixed(2)} m reaches ${lo.toFixed(3)}..${hi.toFixed(3)} m abaft the axis against the mast's far side ${(-mastR(hm)).toFixed(3)} and the yard's ${yFar.toFixed(3)}`);}
if(!nearHead)say(v.id,'a crab-claw yard unlashed at the masthead'+SB,`${at}: no lashing within 0.6 m of the head`);
if(!nearHeel)say(v.id,'a crab-claw yard unlashed at its heel'+SB,`${at}: no lashing within 0.6 m of the heel`);
}
if(STATE==='furled'){
const rolls=furls.filter(f=>{const vv=f.c.clone().sub(Y.foot);const s=vv.dot(Y.dir);return vv.clone().addScaledVector(Y.dir,-s).length()<=1.5&&s>=-.5&&s<=Y.span+.5;});
if(!rolls.length){say(v.id,'a furled crab-claw yard with no roll on it',`${at} has no furled roll within 1.5 m of its line`);continue;}
for(const f of rolls){
let into=0,gap=1e9;
for(const q of f.pts){const w=q.clone().sub(m.foot);const t=w.dot(m.dir);
if(t>=-.02&&t<=m.span+.02){const r=m.rFoot+(m.rHead-m.rFoot)*Math.max(0,Math.min(1,t/ Math.max(m.span,1e-6)));const dist=w.clone().addScaledVector(m.dir,-t).length();if(dist<r)into=Math.max(into,r-dist);}
const wy=q.clone().sub(Y.centre);const ty=wy.dot(Y.dir);const sy=Math.max(0,Math.min(1,(ty+Y.span/2)/ Math.max(Y.span,1e-6)));const rq=Y.rFoot+(Y.rHead-Y.rFoot)*sy;
gap=Math.min(gap,wy.clone().addScaledVector(Y.dir,-ty).length()-rq);}
const vv=f.c.clone().sub(Y.centre);const sv=vv.dot(Y.dir);const aftOf=vv.clone().addScaledVector(Y.dir,-sv).dot(nA);
if(into>.03)say(v.id,'a furled crab claw stowed through its mast',`the roll on ${at} reaches ${into.toFixed(3)} m inside the pole`);
if(gap>.05)say(v.id,'a furled roll floating off its yard',`the roll on ${at} comes no nearer than ${gap.toFixed(3)} m to the yard's surface`);
if(aftOf<0)say(v.id,'a furled crab claw hung forward of its yard',`the roll on ${at} has its centre ${(-aftOf).toFixed(3)} m forward of the yard's axis, toward the mast`);
}
}
}
};
crabRead(g,'set');
{
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
const principalAxis=pts=>{
const c=new THREE.Vector3();for(const q of pts)c.add(q);c.divideScalar(pts.length);
let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;
for(const q of pts){const dx=q.x-c.x,dy=q.y-c.y,dz=q.z-c.z;
xx+=dx*dx;xy+=dx*dy;xz+=dx*dz;yy+=dy*dy;yz+=dy*dz;zz+=dz*dz;}
const d=new THREE.Vector3(0,1,0);
for(let it=0;it<60;it++)
d.set(xx*d.x+xy*d.y+xz*d.z,xy*d.x+yy*d.y+yz*d.z,xz*d.x+yz*d.y+zz*d.z).normalize();
if(d.y<0)d.negate();
let tMin=1e9,tMax=-1e9;
for(const q of pts){const t=(q.x-c.x)*d.x+(q.y-c.y)*d.y+(q.z-c.z)*d.z;tMin=Math.min(tMin,t);tMax=Math.max(tMax,t);}
return{foot:c.clone().addScaledVector(d,tMin),head:c.clone().addScaledVector(d,tMax),dir:d,centre:c};
};
const hullPts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const Lr=H.lwl;
g.traverse(o=>{
if(!o.isMesh||!o.geometry)return;const p=tagOf(o);if(!p||p.key!=='mast'||p.name!=='Mast')return;
const pts=hullPts(o);let yMin=1e9,yMax=-1e9;for(const q of pts){yMin=Math.min(yMin,q.y);yMax=Math.max(yMax,q.y);}
const span=yMax-yMin;if(span<2)return;
const ax=principalAxis(pts),lo=ax.foot,hi=ax.head;
const built=Math.atan2(hi.x-lo.x,hi.y-lo.y)*180/ Math.PI;
let rec=null,bd=1e9;
for(const mk of(H.masts||[])){const dd=Math.abs((mk.at-.5)*Lr-lo.x);if(dd<bd){bd=dd;rec=mk;}}
if(!rec||bd>.1*Lr)return;
const want=rec.rake||0;
if(Math.abs(built-want)>.5)
say(v.id,"a mast built against its record's rake",`the ${rec.rig} mast at station ${rec.at} (foot x ${lo.x.toFixed(2)}, y ${lo.y.toFixed(2)}, ${span.toFixed(1)} m tall) stands at ${built.toFixed(2)}° where its record says ${want}°`);
});
}
const yardRead=(G,STATE)=>{
const st=STATE==='furled'?' (furled build)':'';
const inv=new THREE.Matrix4().copy(G.matrixWorld).invert();
const hullPts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const axisOf=pts=>{
const c=new THREE.Vector3();for(const q of pts)c.add(q);c.divideScalar(pts.length);
let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;
for(const q of pts){const dx=q.x-c.x,dy=q.y-c.y,dz=q.z-c.z;xx+=dx*dx;xy+=dx*dy;xz+=dx*dz;yy+=dy*dy;yz+=dy*dz;zz+=dz*dz;}
const d=new THREE.Vector3(.31,.89,.33).normalize();
for(let it=0;it<60;it++)d.set(xx*d.x+xy*d.y+xz*d.z,xy*d.x+yy*d.y+yz*d.z,xz*d.x+yz*d.y+zz*d.z).normalize();
if(d.y<0)d.negate();
let tMin=1e9,tMax=-1e9;const ts=[];
for(const q of pts){const t=(q.x-c.x)*d.x+(q.y-c.y)*d.y+(q.z-c.z)*d.z;ts.push(t);tMin=Math.min(tMin,t);tMax=Math.max(tMax,t);}
const span=tMax-tMin;
const radAt=(t0,tol)=>{let r=0,n=0;pts.forEach((q,i)=>{if(Math.abs(ts[i]-t0)<=tol){r+=q.clone().sub(c).addScaledVector(d,-ts[i]).length();n++;}});return n?r/ n:NaN;};
const ring=[];[...ts].sort((p,q)=>p-q).forEach(t=>{if(!ring.length||t-ring[ring.length-1]>.05)ring.push(t);});
const ringR=ring.length>2&&ring.length<40?ring.map(t=>radAt(t+.005,.03)):null;
const radT=ringR?k=>{const t=tMin+k*span;for(let i=1;i<ring.length;i++)if(t<=ring[i])return ringR[i-1]+(ringR[i]-ringR[i-1])*Math.max(0,(t-ring[i-1])/(ring[i]-ring[i-1]));return ringR[ringR.length-1];}:null;
return{radT,foot:c.clone().addScaledVector(d,tMin),head:c.clone().addScaledVector(d,tMax),dir:d,centre:c,span,
rFoot:radAt(tMin,span*.02),rHead:radAt(tMax,span*.02),rMid:radAt(0,span*.03)};
};
const masts=[],yards=[],segs=[],fits=[];
G.traverse(o=>{
if(!o.isMesh||!o.geometry)return;const p=tagOf(o);if(!p)return;
if(p.key==='parrel'||p.key==='truss'){const pts=hullPts(o);const fc=new THREE.Vector3();for(const q of pts)fc.add(q);fc.divideScalar(pts.length);
let zMin=1e9,zMax=-1e9;for(const q of pts){zMin=Math.min(zMin,q.z);zMax=Math.max(zMax,q.z);}
fits.push({key:p.key,name:p.name,c:fc,zMin,zMax,pts});}
if(p.key==='mast'&&/mast$/i.test(p.name)){const pts=hullPts(o);const ax=axisOf(pts);
if(ax.head.y-ax.foot.y>=.5){masts.push(ax);if(o.userData.seg)segs.push({ax,rec:o.userData.seg});else segs.push({ax,rec:null});}}
if(p.key==='yard'&&p.name==='Yard'){const ax=axisOf(hullPts(o));if(Math.abs(ax.centre.z)<.3)yards.push({c:ax.centre,ax,slung:o.userData.slung||null,athwart:Math.abs(ax.dir.z)>=.85,bare:o.userData.bare||null});}
});
const distToAxis=(m,q)=>{const w=q.clone().sub(m.foot);const t=w.dot(m.dir);return w.sub(m.dir.clone().multiplyScalar(t)).length();};
for(const yd of yards){
const c=yd.c;let n=null;const near=[];
let seg=null;
for(const m of masts){const d=distToAxis(m,c);if(!n||d<n.d)n={m,d};if(d<=1.5)near.push(m);
const tt=c.clone().sub(m.foot).dot(m.dir);if(d<=1.5&&tt>=-.02&&tt<=m.span+.02&&(!seg||m.foot.y<seg.m.foot.y))seg={m,d};}
if(!near.length){say(v.id,'a yard hung on no mast',`the yard centred at (${c.x.toFixed(2)}, ${c.y.toFixed(2)}, ${c.z.toFixed(2)}) is ${n ? n.d.toFixed(2) + ' m from the axis of the nearest mast (foot x ' + n.m.foot.x.toFixed(2) + ')' : 'on a hull with no mast mesh'}`);continue;}
const top=near.reduce((mx,m)=>Math.max(mx,m.head.y),-1e9),tm=near.reduce((b,m)=>(!b||m.head.y>b.head.y)?m:b,null);
if(c.y>top+.02)say(v.id,"a yard slung above its mast's head",`the yard centred at (${c.x.toFixed(2)}, ${c.y.toFixed(2)}) is ${(c.y - top).toFixed(2)} m above the head (y ${top.toFixed(2)}) of the mast at foot x ${tm.foot.x.toFixed(2)}`);
if(yd.athwart||yd.slung){
const pick=seg||n;const m=pick.m;n=pick;
const w=c.clone().sub(m.foot),t=Math.max(0,Math.min(1,w.dot(m.dir)/ Math.max(m.span,1e-6)));
const rAt=m.radT?m.radT(t):m.rFoot+(m.rHead-m.rFoot)*t,expect=rAt+yd.ax.rMid;
const axisXAtY=m.foot.x+(c.y-m.foot.y)*(m.dir.x/ Math.max(m.dir.y,1e-6));
const where=`the yard centred at (${c.x.toFixed(2)}, ${c.y.toFixed(2)}) is ${n.d.toFixed(3)} m from the axis of the mast at foot x ${m.foot.x.toFixed(2)}, whose radius there is ${rAt.toFixed(3)} m; the yard's slings radius is ${yd.ax.rMid.toFixed(3)} m, so touching it the yard stands ${expect.toFixed(3)} m off${st}`;
if(n.d<expect-.03)say(v.id,'a square yard slung through its mast',where);
else if(n.d>expect+.03)say(v.id,'a square yard standing off its mast',where);
else if(c.x>axisXAtY)say(v.id,'a square yard slung abaft its mast',`${where}; its centre is ${(c.x - axisXAtY).toFixed(2)} m ABAFT the axis at its height (x ${axisXAtY.toFixed(2)})`);
const nearF=fits.filter(f=>f.c.distanceTo(c)<=1.5&&Math.abs(f.c.y-c.y)<=.6);
const faMin=f=>{let mn=1e9;for(const q of f.pts){const w=q.clone().sub(m.foot),t=w.dot(m.dir);mn=Math.min(mn,(w.x-m.dir.x*t)*(-m.dir.y)+(w.y-m.dir.y*t)*m.dir.x);}return mn;};
const round=nearF.filter(f=>f.zMin<=-.5*rAt&&f.zMax>=.5*rAt&&faMin(f)<=-.5*rAt);
if(!nearF.length)say(v.id,'a square yard with nothing holding it to its mast',`the yard centred at (${c.x.toFixed(2)}, ${c.y.toFixed(2)}) on the mast at foot x ${m.foot.x.toFixed(2)} has no parrel or truss mesh within 1.5 m of its slings${yd.slung && yd.slung.held ? ' (its record says ' + yd.slung.held + ')' : ''}${st}`);
else if(!round.length)say(v.id,"a yard's parrel that does not go round its mast",`the ${nearF[0].name.toLowerCase()} nearest the yard centred at (${c.x.toFixed(2)}, ${c.y.toFixed(2)}) spans z ${nearF[0].zMin.toFixed(2)}..${nearF[0].zMax.toFixed(2)} and reaches ${(-faMin(nearF[0])).toFixed(3)} m abaft the axis, against a mast of radius ${rAt.toFixed(3)}: it does not go round the pole${st}`);
}
}
if(STATE==='set'&&segs.some(q=>q.rec)){
for(const q of segs){
if(!q.rec)continue;
const r=q.rec,dF=Math.hypot(q.ax.foot.x-r.footX,q.ax.foot.y-r.footY),dH=Math.hypot(q.ax.head.x-r.headX,q.ax.head.y-r.headY);
if(dF>.03||dH>.03)
say(v.id,'a mast segment built short of its record',`segment ${r.si} at foot x ${r.footX.toFixed(2)}: built foot (${q.ax.foot.x.toFixed(3)}, ${q.ax.foot.y.toFixed(3)}) against the record's (${r.footX.toFixed(3)}, ${r.footY.toFixed(3)}), ${dF.toFixed(3)} m off; head ${dH.toFixed(3)} m off`);
}
}
return{masts,yards,hullPts,axisOf};
};
yardRead(g,'set');
{
const steelLen=mk=>!(mk.rig==='square'&&mk.mastHeightsM&&mk.mastHeightsM.top>0)
&&!(mk.rig==='lateen'&&mk.lateenTopmast&&mk.lateenTopmast.topOfLower>0&&mk.mastHeightsM&&mk.mastHeightsM.top>0)
&&!(mk.rig==='gaff'&&mk.topmast&&mk.truckM!==undefined&&mk.capFrac!==undefined)
&&!(mk.truckWLM!==undefined&&(mk.rig==='pole'||mk.rig==='none'))
&&!(mk.truckM!==undefined&&mk.rig==='square')
&&mk.heightM===undefined;
const recH=H.mastStep&&H.mastStep.belowDeckM>0?H.mastStep.belowDeckM:0;
const seg0={};
g.traverse(o=>{if(o.isMesh&&o.userData.seg&&o.userData.seg.si===0)seg0[o.userData.seg.mi]=o.userData;});
(H.masts||[]).forEach((mk,mi)=>{
const u=seg0[mi];
if(!u||!steelLen(mk))return;
const row=tabRow(mk),rec=row?tabStep(mk):recH;
const whole=row?(row.lengthFt[0]*12+row.lengthFt[1])*.0254:(mk.height||0)*(H.lwl+H.beam)/2,span=u.seg.headY-u.seg.footY;
if(!u.step){say(v.id,'a Steel-length mast with no heel record',`mast ${mi}: its length comes from Steel's rule and its lower carries no userData.step`);return;}
if(rec>0){
if(Math.abs(u.step.belowDeckM-rec)>.005)
say(v.id,'a mast heel off the record',`mast ${mi}: step ${u.step.belowDeckM} m against the record's ${rec} m`);
if(Math.abs(span-(whole-rec))>.02)
say(v.id,'a Steel-length mast standing its whole length on the deck',`mast ${mi}: the lower stands ${span.toFixed(2)} m over the deck; Steel's ${whole.toFixed(2)} m less the ${rec} m step is ${(whole - rec).toFixed(2)} m`);
}else{
if(!/unknown \(class fallback\)/.test(u.step.from||''))
say(v.id,'a mast heel with no record not labelled as the fallback',`mast ${mi}: step.from is '${u.step.from}'`);
if(Math.abs(span-whole)>.02)
say(v.id,'a Steel-length mast cut short with no step record',`mast ${mi}: the lower stands ${span.toFixed(2)} m against Steel's ${whole.toFixed(2)} m`);
}
});
}
{
const steelLen=mk=>!(mk.rig==='square'&&mk.mastHeightsM&&mk.mastHeightsM.top>0)
&&!(mk.truckM!==undefined&&mk.rig==='square')&&mk.heightM===undefined;
const recH=H.mastStep&&H.mastStep.belowDeckM>0?H.mastStep.belowDeckM:0;
const segs={},tops={};
g.traverse(o=>{
if(o.isMesh&&o.userData.seg)(segs[o.userData.seg.mi]=segs[o.userData.seg.mi]||{})[o.userData.seg.si]=o.userData;
if(o.userData&&o.userData.lowerTop)tops[o.userData.mast]=o;
});
const ats=(H.masts||[]).map(m2=>m2.at);
(H.masts||[]).forEach((mk,mi)=>{
const S0=segs[mi]&&segs[mi][0];
if(!S0||mk.rig!=='square')return;
const hd=S0.head;
if(!hd){say(v.id,'a square lower with no masthead record',`mast ${mi}: no userData.head`);return;}
const rec=tabRow(mk)?tabStep(mk):recH,stepped=rec>0&&steelLen(mk);
if(!stepped){
if(!/^class/.test(hd.from||''))say(v.id,'a masthead not labelled as the class figure',`mast ${mi}: head.from '${hd.from}'`);
return;
}
const want=ats.length>=3&&mk.at===Math.max(...ats)?4:5;
const span=S0.seg.headY-S0.seg.footY,headM=(span+rec)*want/36;
if(hd.inPerYd!==want)say(v.id,'a masthead at the wrong Steel rate',`mast ${mi}: ${hd.inPerYd} in per yard against Steel's ${want}`);
if(Math.abs(hd.headM-headM)>.02)
say(v.id,'a lower masthead off Steel\'s share of the whole mast',`mast ${mi}: head ${hd.headM} m against ${want} in/yd of ${(span + rec).toFixed(2)} m = ${headM.toFixed(3)} m`);
const tp=tops[mi];
if(tp){
tp.updateMatrixWorld(true);
const q=new THREE.Vector3().setFromMatrixPosition(tp.matrixWorld).applyMatrix4(new THREE.Matrix4().copy(g.matrixWorld).invert());
if(Math.abs(q.y-(S0.seg.headY-headM))>.03)
say(v.id,'a lower top off its masthead',`mast ${mi}: the top at y ${q.y.toFixed(3)}, the cap at ${S0.seg.headY.toFixed(3)}, Steel's head ${headM.toFixed(3)} m puts it at ${(S0.seg.headY - headM).toFixed(3)}`);
}else say(v.id,'a stepped square lower with no top',`mast ${mi}`);
const S1=segs[mi][1];
if(S1&&Math.abs(S1.seg.footY-(S0.seg.headY-1.2*headM))>.03)
say(v.id,'a topmast heel off the doubling',`mast ${mi}: heel at y ${S1.seg.footY.toFixed(3)}, 1.2 heads under the cap is ${(S0.seg.headY - 1.2 * headM).toFixed(3)}`);
});
}
{
const steelLen=mk=>!(mk.rig==='square'&&mk.mastHeightsM&&mk.mastHeightsM.top>0)
&&!(mk.truckM!==undefined&&mk.rig==='square')&&mk.heightM===undefined;
const recH=H.mastStep&&H.mastStep.belowDeckM>0?H.mastStep.belowDeckM:0;
const segs={},cts={},tgs={},hoists={};
g.updateMatrixWorld(true);
const invG=new THREE.Matrix4().copy(g.matrixWorld).invert(),V3=new THREE.Vector3();
g.traverse(o=>{
if(o.isMesh&&o.userData.seg)(segs[o.userData.seg.mi]=segs[o.userData.seg.mi]||{})[o.userData.seg.si]=o.userData;
const pt=o.userData&&o.userData.part;
if(pt&&pt.key==='top'&&pt.name==='Crosstrees'&&o.userData.mast!==undefined)(cts[o.userData.mast]=cts[o.userData.mast]||[]).push(o);
if(o.isMesh&&o.userData.topgallantShrouds)tgs[o.userData.topgallantShrouds.mast]=o;
if(o.isMesh&&o.userData.hoistAt&&o.userData.hoistAt.section==='topmast')hoists[o.userData.hoistAt.mast]=o;
});
const ats=(H.masts||[]).map(m2=>m2.at);
(H.masts||[]).forEach((mk,mi)=>{
const S1=segs[mi]&&segs[mi][1],S2=segs[mi]&&segs[mi][2];
if(!S1||mk.rig!=='square'||Array.isArray(mk.yards))return;
const at=`mast ${mi} (station ${mk.at})`,h1=S1.head;
if(!h1){say(v.id,'a topmast with no head record',at);return;}
const rec=tabRow(mk)?tabStep(mk):recH,steel=rec>0&&steelLen(mk);
const len1=S1.seg.headY-S1.seg.footY;
if(steel){
const want=ats.length>=3&&mk.at===Math.max(...ats)?3.5:4,headM=len1*want/36;
if(h1.inPerYd!==want)say(v.id,'a topmast head at the wrong Steel rate',`${at}: ${h1.inPerYd} in per yard against Steel's ${want}`);
if(Math.abs(h1.headM-headM)>.02)say(v.id,"a topmast head off Steel's share of the topmast",`${at}: head ${h1.headM} m against ${want} in/yd of ${len1.toFixed(2)} m = ${headM.toFixed(3)} m`);
if(Math.abs(h1.crossY-(S1.seg.headY-headM))>.03)say(v.id,'topmast crosstrees off the head',`${at}: crossY ${h1.crossY}, one head under the cap is ${(S1.seg.headY - headM).toFixed(3)}`);
if(Math.abs(h1.heelY-(S1.seg.headY-1.2*headM))>.03)say(v.id,'a topgallant heel record off the doubling',`${at}: heelY ${h1.heelY}, 1.2 heads under the cap is ${(S1.seg.headY - 1.2 * headM).toFixed(3)}`);
}else if(!/^class/.test(h1.from||''))say(v.id,'a topmast head not labelled as the class figure',`${at}: head.from '${h1.from}'`);
(cts[mi]||[]).forEach(ct=>{
let yMin=Infinity,yMax=-Infinity;
ct.traverse(m=>{if(!m.isMesh)return;m.updateMatrixWorld(true);const a=m.geometry.attributes.position;
for(let k=0;k<a.count;k++){V3.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(m.matrixWorld).applyMatrix4(invG);yMin=Math.min(yMin,V3.y);yMax=Math.max(yMax,V3.y);}});
const cy=(yMin+yMax)/2;
if(Math.abs(cy-h1.crossY)>.03)say(v.id,'topmast crosstrees not at their record',`${at}: drawn at y ${cy.toFixed(3)}, the head record puts them at ${h1.crossY}`);
});
if(S2&&Math.abs(S2.seg.footY-h1.heelY)>.03)say(v.id,'a topgallant heel off its record',`${at}: heel at y ${S2.seg.footY.toFixed(3)}, the topmast's head record puts it at ${h1.heelY}`);
const ho=hoists[mi];
if(S2&&ho&&ho.userData.hoistAt.from==='class'&&Math.abs(ho.userData.hoistAt.setY-S2.seg.footY)>.03)
say(v.id,'a topsail yard not atrip under the topgallant heel',`${at}: set at y ${ho.userData.hoistAt.setY.toFixed(3)}, the topgallant's heel at ${S2.seg.footY.toFixed(3)}`);
if(!S2)return;
const h2=S2.head;
if(!h2){say(v.id,'a topgallant mast with no head record',at);return;}
if(steel){
const len2=S2.seg.headY-S2.seg.footY,headM=len2*3.5/36;
if(h2.inPerYd!==3.5||Math.abs(h2.headM-headM)>.02||Math.abs(h2.houndsY-(S2.seg.headY-headM))>.03)
say(v.id,"a topgallant head off Steel's 3 1/2 inches",`${at}: head ${h2.headM} m at ${h2.inPerYd} in/yd, hounds ${h2.houndsY}; Steel gives ${headM.toFixed(3)} m, hounds at ${(S2.seg.headY - headM).toFixed(3)}`);
}else if(!/^class/.test(h2.from||''))say(v.id,'a topgallant head not labelled as the class figure',`${at}: head.from '${h2.from}'`);
const sh=tgs[mi];
if(sh){
sh.updateMatrixWorld(true);const a=sh.geometry.attributes.position;let yMax=-Infinity;
for(let k=0;k<a.count;k++){V3.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(sh.matrixWorld).applyMatrix4(invG);yMax=Math.max(yMax,V3.y);}
if(Math.abs(yMax-h2.houndsY)>.08)say(v.id,'topgallant shrouds off the hounds',`${at}: the shrouds reach y ${yMax.toFixed(3)}, the hounds stand at ${h2.houndsY}`);
}
});
}
{
const segs={};
g.traverse(o=>{if(o.isMesh&&o.userData.seg)(segs[o.userData.seg.mi]=segs[o.userData.seg.mi]||{})[o.userData.seg.si]=o.userData;});
(H.masts||[]).forEach((mk,mi)=>{
const R=mk.topmastHeadRead;if(!R)return;
const at=`mast ${mi} (station ${mk.at}, ${R.mast})`;
const S0=segs[mi]&&segs[mi][0],S1=segs[mi]&&segs[mi][1];
const h0=S0&&S0.head,h1=S1&&S1.head;
if(!h0||!h1){say(v.id,'a topmast head read on a mast with no head records',at);return;}
const r=h1.read;
if(!r||r.share!==R.share||r.bound!==R.bound||r.verdict!==R.verdict)
{say(v.id,'a plate read of a topmast head not carried to the build',`${at}: head.read ${JSON.stringify(r || null)}`);return;}
const rw=R.rows||{},rs=(rw.crosstrees-rw.cap)/(rw.lowerCap-rw.crosstrees);
if(!(Math.abs(rs-R.share)<=.002))say(v.id,"a topmast head read whose share is not its rows'",`${at}: rows give ${rs.toFixed(4)}, the record ${R.share}`);
const drawn=h1.headM/(h1.crossY-(h0.topY+h0.headM));
const want=Math.abs(drawn-R.share)<=R.bound?'agrees':'contested';
if(R.verdict!==want)say(v.id,'a topmast head read with the wrong verdict',`${at}: drawn ${drawn.toFixed(3)} against the plate's ${R.share} +/- ${R.bound}, so '${want}'; the record says '${R.verdict}'`);
if(R.verdict==='contested'&&!/CONTESTED/.test(R.provenance||''))say(v.id,'a contested topmast head whose provenance does not say so',at);
});
}
{
const IN=.0254,steel74=H.gunDecks===2&&H.sheerTable&&(H.masts||[]).filter(m=>m.rig==='square').length===3;
if(steel74&&!H.sparTable)say(v.id,"a ship with Steel's sheer and no table of spars",'hull.sparTable is absent; p. 49 of the Mastmaking gives every mast and yard');
if(steel74){
const W=[{m:[[1182,32.75],[704,19.75],[352,9.75]],y:[[1020,20],[744,13],[486,8.25]],st:50.2+17+14,rate:[5,4,3.5]},
{m:[[1332,37],[792,19.75],[396,11.25]],y:[[1164,23],[840,15],[558,9.5]],st:22.35+17+17,rate:[5,4,3.5]},
{m:[[1140,22.25],[588,13.5],[294,8.125]],y:[[744,13],[564,9.75],[378,6.375]],st:54.8+17+17,rate:[4,3.5,3.5]}];
const segs=[{},{},{}],yards=[];
g.traverse(o=>{if(!o.isMesh)return;const s=o.userData.seg;if(s&&segs[s.mi]&&!segs[s.mi][s.si]&&o.userData.sparRow)segs[s.mi][s.si]=o;
else if(s&&segs[s.mi]&&!segs[s.mi][s.si])segs[s.mi][s.si]=o;
const p=o.userData.part;if(p&&p.key==='yard'&&o.userData.slung)yards.push(o);});
const rings=o=>{const a=o.geometry.attributes.position,R=new Map();let lo=Infinity,hi=-Infinity;
for(let i=0;i<a.count;i++){const y=a.getY(i);lo=Math.min(lo,y);hi=Math.max(hi,y);const k=Math.round(y*1000);R.set(k,Math.max(R.get(k)||0,Math.hypot(a.getX(i),a.getZ(i))));}
const L=[...R].map(([k,r])=>[k/1000,r]).sort((p,q)=>p[0]-q[0]);
return{lo,hi,at:y=>{for(let i=1;i<L.length;i++)if(y<=L[i][0]+1e-6){const f=Math.max(0,Math.min(1,(y-L[i-1][0])/ Math.max(1e-6,L[i][0]-L[i-1][0])));return L[i-1][1]+(L[i][1]-L[i-1][1])*f;}return L[L.length-1][1];}};};
const water=18*12+4,NAME=['lower mast','topmast','topgallant mast'],MN=['fore','main','mizen'],YN=['lower yard','topsail yard','topgallant yard'];
let heads=[];
W.forEach((w,mi)=>{
w.m.forEach(([len,dia],si)=>{
const o=segs[mi][si],at=`${MN[mi]} ${NAME[si]}`;if(!o){say(v.id,'a mast of the table not built',at);return;}
const s=o.userData.seg,R=rings(o),span=s.headY-s.footY,cos=Math.cos(s.rakeDeg*Math.PI/180);
const head=(si===0?len:len)*w.rate[si]/36*IN;
if(si===0){heads[mi]=s.headY;
const step=(s.headY-len*IN)/ IN+water;
if(Math.abs(step-w.st)>1)say(v.id,"a lower mast's heel off its step",`${at}: a mast of ${(len * IN).toFixed(2)} m with its head at ${s.headY.toFixed(2)} m has its heel ${step.toFixed(1)} in over the rabbet; the step is ${w.st.toFixed(1)} in over it`);
}else if(Math.abs(span-len*IN)>.03)say(v.id,"a mast off the table's length",`${at}: ${span.toFixed(2)} m, p. 49 gives ${(len * IN).toFixed(2)}`);
const fromM=si===0?0:1.2*w.m[si-1][0]*w.rate[si-1]/36*IN,r=dia*IN/2,y0=R.lo,K=(R.hi-R.lo)/ span;
const F=si===0?[[0,1],[.25,60/61],[.5,14/15],[.75,6/7],[1,3/4]]:[[0,1],[.25,60/61],[.5,14/15],[.75,6/7],[1,9/13]];
for(const[q,k]of F){const h=fromM+(span-head-fromM)*q,got=R.at(y0+h*K);
if(Math.abs(got-r*k)>.006){say(v.id,"a mast off the table's diameter",`${at}: ${(got * 200).toFixed(1)} cm through at quarter ${q * 4}, p. 16 gives ${(r * k * 200).toFixed(1)}`);break;}}
const top=R.at(R.hi),kT=si===0?5/8:6/11;if(Math.abs(top-r*kT)>.006)say(v.id,"a masthead off the table's diameter",`${at}: ${(top * 200).toFixed(1)} cm, p. 16 gives ${(r * kT * 200).toFixed(1)}`);
});
const own=yards.filter(o=>o.userData.slung.mastX!==undefined&&Math.abs(o.userData.slung.mastX-(segs[mi][0]?segs[mi][0].userData.seg.footX:1e9))<.5)
.sort((a,b)=>a.getWorldPosition(new THREE.Vector3()).y-b.getWorldPosition(new THREE.Vector3()).y);
w.y.forEach(([len,dia],k)=>{const o=own[k],at=`${MN[mi]} ${YN[k]}`;if(!o){say(v.id,'a yard of the table not crossed',at);return;}
const R=rings(o),L=R.hi-R.lo;
if(Math.abs(L-len*IN)>.03)say(v.id,"a yard off the table's length",`${at}: ${L.toFixed(2)} m, p. 49 gives ${(len * IN).toFixed(2)}`);
for(const[q,kk]of[[0,1],[.25,30/31],[.5,7/8],[.75,.7],[1,3/7]])for(const sg of[-1,1]){const got=R.at(sg*q*L/2),wt=dia*IN/2*kk;
if(Math.abs(got-wt)>.005){say(v.id,"a yard off the table's diameter",`${at}: ${(got * 200).toFixed(1)} cm through at quarter ${q * 4}, p. 46 gives ${(wt * 200).toFixed(1)}`);return;}}});
});
if(heads[2]>heads[1]-1)say(v.id,"a mizen mast with its head over the main's",`${heads[2].toFixed(2)} m against ${heads[1].toFixed(2)} m over the water`);
}
}
if(H.gunDecks===2&&H.sparTable){
if(!H.staysails)say(v.id,"a ship with Steel's spars and no cut for her staysails",'hull.staysails is absent; the Sail-making, pp. 107 to 116');
const W={'Main topmast staysail':[18,7,19,2,792/518],'Middle staysail':[10.25,4.25,16,0,396/259],'Main topgallant staysail':[10.5,2.5,13,0,396/259],
'Mizen staysail':[9,5,15,2,1.18],'Mizen topmast staysail':[10.5,3,12,1,588/389],'Fore topmast staysail':[12,0,14,0,704/460],'Jib':[18,0,19,0,704/460]};
g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),pOf=o=>{for(let q=o;q;q=q.parent)if(q.userData&&q.userData.part)return q.userData.part;return null;};
const cl={},solid=[],gear=[],stays={},any=[];
g.traverse(o=>{if(!o.isMesh)return;const p=pOf(o),u=o.userData;if(u.standingStay)stays[u.standingStay.name]=u.standingStay.pts;if(u.staysailStay)stays[u.staysailStay.name]=u.staysailStay.pts;
if(!p)return;any.push([o,p]);
if(u.staysailOn&&u.kind!=='furl')cl[p.name]=o;else if(u.staysailGear)gear.push(u.staysailGear);
else if(['mast','yard','top','planking','deck','sail','gaff','boom','boat'].includes(p.key))solid.push([o,p]);});
const rc=new THREE.Raycaster(),cross=(a,b,m)=>{const d=b.clone().sub(a),L=d.length();if(L<1e-6)return false;rc.set(a,d.divideScalar(L));rc.near=0;rc.far=L;const s=m.material.side;m.material.side=THREE.DoubleSide;const h=rc.intersectObject(m,false);m.material.side=s;return h.length?h[0].point:false;};
const onLine=(p,P)=>{const A=new THREE.Vector3(...P[0]),B=new THREE.Vector3(...P[1]);return new THREE.Line3(A,B).closestPointToPoint(p,true,new THREE.Vector3()).distanceTo(p);};
const names=Object.keys(W),grid={};
if(H.staysails)for(const n of names){
const o=cl[n];if(!o){say(v.id,"a staysail of Steel's not set",n);continue;}
const M=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),a=o.geometry.attributes.position,row=Math.round(Math.sqrt(a.count)),P=[];for(let i=0;i<a.count;i++)P.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(M));
grid[n]={P,row,o};
const quad=o.userData.kind==='quad',[ly,by,ft,gd,k]=W[n],Y=.9144*k,c=23*.0254*k;
if(quad!==by>0){say(v.id,'a staysail with the wrong number of corners',`${n}: Steel ${by > 0 ? 'cuts it with a bunt' : 'cuts it three-cornered'}`);continue;}
const K=quad?{tack:P[0],nock:P[row-1],peek:P[row*row-1],clew:P[row*(row-1)]}:{tack:P[row-1],nock:P[row-1],peek:P[0],clew:P[row*(row-1)]};
grid[n].K=K;
const gore=n==='Jib'?3*19*.0254*k:0;
for(const[what,got,want]of[['leech',K.peek.distanceTo(K.clew),ly*Y],['foot',K.tack.distanceTo(K.clew),Math.hypot(ft*c,gore)],['bunt',K.tack.distanceTo(K.nock),Math.hypot(by*Y,gd*c)],['stay edge',K.nock.distanceTo(K.peek),Math.hypot((ft-gd)*c,(ly-by)*Y+gore)]])
if(Math.abs(got-want)>.05)say(v.id,"a staysail off Steel's cut",`${n}: its ${what} is ${got.toFixed(2)} m, his figures give ${want.toFixed(2)}`);
const S1=stays[H.staysails&&(n==='Jib'?'Jib stay':n==='Fore topmast staysail'?'Fore topmast staysail stay':n==='Mizen staysail'?'Mizen stay':n==='Mizen topmast staysail'?'Mizen topmast stay':n==='Main topmast staysail'?'Main topmast preventer stay':n+' stay')];
if(!S1)say(v.id,'a staysail with no stay',n);
else{for(const e of['nock','peek'])if(onLine(K[e],S1)>.25)say(v.id,'a staysail off its stay',`${n}: its ${e} is ${onLine(K[e], S1).toFixed(2)} m from the rope`);
if(K.peek.y<K.nock.y)say(v.id,'a staysail upside down',n);}
if(K.clew.z<.3)say(v.id,"a staysail's clew not to leeward",`${n}: z ${K.clew.z.toFixed(2)}`);
const T={};for(let i=1;i<row;i+=2)for(let j=1;j<row;j+=2)for(const q of[i*row+j-1,(i-1)*row+j])for(const[m,p]of solid){const h=cross(P[i*row+j],P[q],m);if(h){const t=T[p.key]=T[p.key]||[0,h,p.name];t[0]++;}}
for(const t in T)if(T[t][0]>2)say(v.id,'a staysail through something',`${n}: through the ${T[t][2]} at ${T[t][1].toArray().map(x => x.toFixed(1))}, ${T[t][0]} edges`);
const want=n==='Jib'||n==='Fore topmast staysail'?['sheet']:['halyard','tack','sheet'];
for(const kind of want){const G=gear.find(q=>q.name===n&&q.kind===kind);if(!G){say(v.id,'a staysail without its gear',`${n}: no ${kind}`);continue;}
const at=K[kind==='halyard'?'peek':kind==='tack'?'tack':'clew'];
for(const[a0,b0]of G.segs){const A=new THREE.Vector3(...a0),B=new THREE.Vector3(...b0);
if(A.distanceTo(at)>.1)say(v.id,"a staysail's rope off its corner",`${n}: the ${kind} starts ${A.distanceTo(at).toFixed(2)} m from it`);
if(kind==='sheet'||kind==='tack'){let near=9;for(const[m,p]of any){if(p.key==='staysailGear'||p.key==='sail')continue;const bb=new THREE.Box3().setFromObject(m);if(bb.distanceToPoint(B)>.6)continue;const A2=m.geometry.attributes.position,ix=m.geometry.index,N=ix?ix.count:A2.count,tri=new THREE.Triangle(),q=new THREE.Vector3();for(let t=0;t+2<N;t+=3){tri.a.fromBufferAttribute(A2,ix?ix.getX(t):t).applyMatrix4(m.matrixWorld);tri.b.fromBufferAttribute(A2,ix?ix.getX(t+1):t+1).applyMatrix4(m.matrixWorld);tri.c.fromBufferAttribute(A2,ix?ix.getX(t+2):t+2).applyMatrix4(m.matrixWorld);tri.closestPointToPoint(B,q);near=Math.min(near,q.distanceTo(B));}}
if(near>.45)say(v.id,"a staysail's rope ending on nothing",`${n}: the ${kind} ends at ${B.toArray().map(x => x.toFixed(1))}, ${near.toFixed(2)} m or more from any part`);}}}
}
for(const n of names)for(const m of names){if(n===m||!grid[n]||!grid[m])continue;const{P,row}=grid[n];let c=0,at;for(let i=1;i<row;i+=2)for(let j=1;j<row;j+=2)for(const q of[i*row+j-1,(i-1)*row+j]){const h=cross(P[i*row+j],P[q],grid[m].o);if(h){c++;at=h;}}
if(c)say(v.id,'two staysails through one another',`${n} and ${m} at ${at.toArray().map(x => x.toFixed(1))}, ${c} edges`);}
if(H.staysails&&grid['Mizen staysail']&&grid['Mizen staysail'].K){const t=grid['Mizen staysail'].K.tack;let d=-9;for(const[m,p]of any){if(p.key!=='forecast'||p.name!=='Quarterdeck')continue;const h=cross(new THREE.Vector3(t.x,t.y,.9),new THREE.Vector3(t.x,t.y-6,.9),m);if(h)d=Math.max(d,h.y);}
if(d>-9&&(t.y-d<6*.3048-.1||t.y-d>7*.3048+.1))say(v.id,"the mizen staysail's foot off Steel's height",`${(t.y - d).toFixed(2)} m over the quarterdeck at the tack; he has 6 or 7 ft`);}
}
{
const cub=ys=>{const n=ys.length,M=[],V=[0,0,0,0];for(let r=0;r<4;r++)M.push([0,0,0,0]);
ys.forEach((y,i)=>{const t=2*i/(n-1)-1,p=[1,t,t*t,t*t*t];for(let r=0;r<4;r++){V[r]+=p[r]*y;for(let c=0;c<4;c++)M[r][c]+=p[r]*p[c];}});
for(let c=0;c<4;c++)for(let r=c+1;r<4;r++){const f=M[r][c]/ M[c][c];for(let k=c;k<4;k++)M[r][k]-=f*M[c][k];V[r]-=f*V[c];}
const X=[0,0,0,0];for(let r=3;r>=0;r--){let s=V[r];for(let c=r+1;c<4;c++)s-=M[r][c]*X[c];X[r]=s/ M[r][r];}
return Math.max(...ys.map((y,i)=>{const t=2*i/(n-1)-1;return Math.abs(y-X[0]-X[1]*t-X[2]*t*t-X[3]*t*t*t);}));};
const bends=ys=>{let n=0,was=0,mx=0;const d2=[];for(let i=1;i<ys.length-1;i++)d2.push(ys[i-1]-2*ys[i]+ys[i+1]);d2.forEach(d=>{mx=Math.max(mx,Math.abs(d));});
d2.forEach(d=>{if(Math.abs(d)<mx*.12)return;const s=Math.sign(d);if(was&&s!==was)n++;was=s;});return n;};
let seen=0;
g.traverse(o=>{if(!o.isMesh||!o.userData.part||o.userData.part.key!=='sail'||!o.userData.kind)return;
const P=o.geometry.attributes.position,U=o.geometry.attributes.uv,kd=o.userData.kind;if(!P||!U)return;
const NW=kd==='square'?28:30,NH=kd==='square'?20:30;if(P.count!==(NW+1)*(NH+1))return;seen++;
const at=(i,j)=>i*(NH+1)+j,X=k=>P.getX(k),Y=k=>P.getY(k),Z=k=>P.getZ(k),hyp=(a,b)=>Math.hypot(X(a)-X(b),Y(a)-Y(b));
o.geometry.computeBoundingBox();const bb=o.geometry.boundingBox,br=kd==='square'?bb.max.x-bb.min.x:Math.max(bb.max.x-bb.min.x,bb.max.y-bb.min.y),h=bb.max.y-bb.min.y;
const nm=`${kd} sail at x ${((bb.min.x + bb.max.x) / 2 + o.getWorldPosition(new THREE.Vector3()).x).toFixed(1)}, head ${(bb.max.y + o.getWorldPosition(new THREE.Vector3()).y).toFixed(1)}, ${br.toFixed(1)} m`;
let w=0,b=0;for(const f of[.5]){const ci=[];for(let i=0;i<=NW;i++)ci.push(Z(at(i,Math.round(NH*f))));const cj=[];for(let j=0;j<=NH;j++)cj.push(Z(at(Math.round(NW*f),j)));w=Math.max(w,cub(ci),cub(cj));b=Math.max(b,bends(ci),bends(cj));}
if(o.userData.drape&&o.userData.drape.length){}
else if(b>5)say(v.id,'a sail striped with creases',`${nm}: ${b} bends on a middle line of the cloth, ${(w / br * 100).toFixed(2)} per cent of it off a cubic`);
let area=0;const I=o.geometry.index.array;for(let k=0;k<I.length;k+=3){const[a,q,c]=[I[k],I[k+1],I[k+2]];area+=Math.abs((U.getX(q)-U.getX(a))*(U.getY(c)-U.getY(a))-(U.getX(c)-U.getX(a))*(U.getY(q)-U.getY(a)))/2;}
if(area<.5)say(v.id,'a sail whose cloth has one coordinate',`${nm}: its texture coordinates cover ${area.toFixed(3)} of the square`);
if(kd==='tri'&&!(o.userData.held||[]).includes('foot')){const z0=[];for(let k=0;k<P.count;k++)if(U.getX(k)<1e-4)z0.push(k);let m=0;for(const k of z0)m=Math.max(m,hyp(k,z0[0]));
if(m>.05)say(v.id,'a sail seamed across its leech',`${nm}: the cloths are counted from an edge ${m.toFixed(1)} m long, and they start at the tack`);}
if(kd==='square'){let m=0;for(let i=0;i<=NW;i++)m=Math.max(m,Math.abs(Z(at(i,0))));if(m>.03)say(v.id,'a square sail whose head is off its yard',`${nm}: ${m.toFixed(2)} m before it`);
for(const i of[0,NW]){const f=-(Z(at(i,NH/2))-(Z(at(i,0))+Z(at(i,NH)))/2);if(f<.012*br)say(v.id,'a square sail with its leech in the plane of its yard',`${nm}: ${f.toFixed(2)} m forward at mid leech`);}}});
if(!H.iron)g.traverse(o=>{if(!o.isMesh||!o.userData.slung||!o.geometry.parameters||!o.geometry.parameters.height)return;
const P=o.geometry.attributes.position,L=o.geometry.parameters.height,r={};for(let k=0;k<P.count;k++){const q=Math.round(Math.abs(P.getY(k))/(L/2)*4);r[q]=Math.max(r[q]||0,Math.hypot(P.getX(k),P.getZ(k)));}
for(const[q,k]of[[1,30/31],[2,7/8],[3,7/10],[4,3/7]])if(!(r[0]>0)||Math.abs(r[q]/ r[0]-k)>.01){say(v.id,"a yard off Steel's quarters",`yard ${L.toFixed(1)} m at x ${o.userData.slung.mastX}: ${(r[q] / r[0]).toFixed(3)} of its slings at quarter ${q}, p. 46 gives ${k.toFixed(3)}`);break;}});
}
{
const bad=new Map();let seen=0;
g.traverse(o=>{if(!o.isMesh)return;for(const m of[].concat(o.material)){if(!m||!m.isShaderMaterial||m.colorWrite===false)continue;seen++;
const L=SHIPS_HULL.SHIP_LIGHT,k=o.userData.part?o.userData.part.key:o.name||'?';
if(!L||['uSun','uUp','uLightK'].some(n=>!m.uniforms[n]||m.uniforms[n].value!==L[n].value||m.clone().uniforms[n].value!==L[n].value))bad.set(k,(bad.get(k)||0)+1);}});
if(!seen)say(v.id,'a ship with no shader to judge','A-SUN found none');
for(const[k,n]of bad)say(v.id,'a part with a sun of its own',`${k}: ${n} material${n > 1 ? 's' : ''} not on SHIP_LIGHT`);
}
{
const bad=new Map();if(SHIPS_HULL.castShadows)SHIPS_HULL.castShadows(g);
g.traverse(o=>{if(!o.isMesh)return;for(const m of[].concat(o.material)){const k=o.userData.part?o.userData.part.key:o.name||'?';
if(m&&m.colorWrite===false&&o.castShadow)bad.set('a part that is not drawn and throws a shadow: '+k,1);
if(!m||!m.isShaderMaterial||m.colorWrite===false)continue;
const c=m.clone();
if(!m.lights||!m.uniforms.directionalShadowMap||!c.lights||!c.uniforms.directionalShadowMap||!/shadowOn\(/.test(m.fragmentShader))bad.set('a shader that takes no shadow: '+k,1);}});
if(!SHIPS_HULL.castShadows)say(v.id,'a ship with no shadow rule','SHIPS_HULL.castShadows is missing');
for(const k of bad.keys())say(v.id,'the shadow map',k);
}
{
g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),st={},cl=[],V=new THREE.Vector3();
g.traverse(o=>{if(!o.isMesh)return;if(o.userData.standingStay)st[o.userData.standingStay.name]=o.userData.standingStay;if(o.userData.staysailStay)st[o.userData.staysailStay.name]=o.userData.staysailStay;if(o.userData.staysailOn&&!o.userData.staysailOn.head)cl.push(o);
if(H.sparTable&&o.userData.staysail){const F=o.userData.staysail,A=o.geometry.attributes.position,b=new THREE.Box3().setFromObject(o),run=b.max.x-b.min.x;if((F.hiY-F.loY)/ run<.35)say(v.id,'a staysail on a stay too flat to set it',`mast ${F.mi}, staysail ${F.k}: ${((F.hiY - F.loY) / run).toFixed(2)} m in the metre`);}});
(H.masts||[]).forEach((mk,mi)=>(mk.staysailOn||[]).forEach((nm,k)=>{
const o=cl.find(c=>c.userData.staysailOn.mi===mi&&c.userData.staysailOn.k===k),s=st[nm];
if(!o||!s){say(v.id,'a staysail of the record not bent to its stay',`mast ${mi}, ${nm}: ${!s ? 'no such stay built' : 'no cloth built'}`);return;}
const A=new THREE.Vector3(...s.pts[0]),B=new THREE.Vector3(...s.pts[1]),L=new THREE.Line3(A,B),Q=new THREE.Vector3(),M=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),P=[];
const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++)P.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(M));
const near=P.filter(p=>L.closestPointToPoint(p,true,Q).distanceTo(p)<.2),ts=near.map(p=>L.closestPointToPointParameter(p,true)),lo=Math.min(...ts),hi=Math.max(...ts);
const need=H.staysails?.45:.6;
if(!near.length||hi-lo<need)say(v.id,'a staysail hanging off its stay',`mast ${mi}, ${nm}: ${near.length ? ((hi - lo) * 100).toFixed(0) + '% of the stay' : 'none of the cloth'} lies along the rope`);
if((A.y-B.y)/ Math.hypot(A.x-B.x,A.z-B.z)<.35)say(v.id,'a staysail on a stay too flat to set it',`mast ${mi}, ${nm}`);
}));
}
{
g.updateMatrixWorld(true);
const invG=new THREE.Matrix4().copy(g.matrixWorld).invert(),V3=new THREE.Vector3();
const DECKS=new Set(['castles','gundeck','forecast']),decks=[],bars=[];
g.traverse(o=>{
if(!o.isMesh)return;
let e=o;while(e&&!(e.userData&&e.userData.part))e=e.parent;
const pt=e?e.userData.part:null;if(!pt)return;
const cyl=o.geometry.type==='CylinderGeometry';
if(DECKS.has(pt.key)&&!cyl)decks.push(o);
if((pt.key==='castles'||pt.key==='islandRail')&&cyl)bars.push(o);
});
g.traverse(o=>{
if(!o.isMesh||!o.userData.heelOn)return;
const A=o.geometry.attributes.position;let lo=null;
for(let i=0;i<A.count;i++){V3.fromBufferAttribute(A,i).applyMatrix4(o.matrixWorld);if(!lo||V3.y<lo.y)lo=V3.clone();}
const rc=new THREE.Raycaster(lo.clone().add(new THREE.Vector3(0,.01,0)),new THREE.Vector3(0,1,0),0,6);
const hit=rc.intersectObjects(decks,false).find(h=>h.face&&Math.abs(h.face.normal.clone().transformDirection(h.object.matrixWorld).y)>.707);
const loH=lo.clone().applyMatrix4(invG);
const at=`heel at x ${loH.x.toFixed(2)} y ${loH.y.toFixed(2)}, bowsed onto ${o.userData.heelOn.on}`;
if(hit)say(v.id,'a lateen heel under a deck',`${at}: a deck stands ${hit.distance.toFixed(2)} m over it`);
if(loH.y<o.userData.heelOn.deckY-.02)say(v.id,'a lateen heel under the deck it is bowsed onto',`${at}: that deck is at y ${o.userData.heelOn.deckY}`);
});
for(const b of bars){
const h=b.geometry.parameters.height,P0=new THREE.Vector3(0,-h/2,0).applyMatrix4(b.matrixWorld).applyMatrix4(invG),
P1=new THREE.Vector3(0,h/2,0).applyMatrix4(b.matrixWorld).applyMatrix4(invG);
if(Math.abs(P0.y-P1.y)>.2*h)continue;
if(!(Math.sign(P0.z)!==Math.sign(P1.z)&&Math.abs(P0.z)>.5&&Math.abs(P1.z)>.5))continue;
if(Math.abs(P0.x-P1.x)>.05)say(v.id,'a rail askew across a deck end',`${b.parent && b.parent.userData.part ? b.parent.userData.part.name : '?'}: ends at x ${P0.x.toFixed(2)} and ${P1.x.toFixed(2)}`);
}
}
if(H.castles){
const C=H.castles,openL=new Set(C.openToWaist||[]);
if(C.openToWaist&&!C.openToWaistProvenance)say(v.id,'a castle opened on the waist with no provenance','castles.openToWaist set, castles.openToWaistProvenance absent');
for(const e of openL)if(e!=='fore'&&e!=='aft'||!C[e])say(v.id,'a castle opened on the waist that is not declared',`openToWaist names '${e}'`);
g.updateMatrixWorld(true);
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
const ptsOf=o=>{const a=o.geometry.attributes.position,out=[];
for(let i=0;i<a.count;i++)out.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).applyMatrix4(inv));return out;};
const walls=[],decks=[],beams=[];let coverMat=null;
g.traverse(o=>{if(!o.isMesh)return;
const c=o.userData.castle;
if(c&&c.tier===0&&c.kind==='wall')walls.push(o);
if(c&&c.tier===0&&c.kind==='deck')decks.push(o);
if(o.userData.breastBeam)beams.push(o);
if(o.material&&o.material.userData&&o.material.userData.covers)coverMat=o.material;});
const spans=[];
for(const w of walls){
const end=w.userData.castle.end,pts=ptsOf(w),idx=w.geometry.index;
const xs=pts.map(q=>q.x),xEnd=end==='aft'?Math.min(...xs):Math.max(...xs);
spans.push({end,x0:Math.min(...xs),x1:Math.max(...xs)});
let across=0;
for(let t=0;t<idx.count;t+=3){
const tri=[pts[idx.getX(t)],pts[idx.getX(t+1)],pts[idx.getX(t+2)]];
if(tri.every(q=>Math.abs(q.x-xEnd)<.05)&&tri.some(q=>q.z>.5)&&tri.some(q=>q.z<-.5))across++;
}
const open=openL.has(end),which=end==='aft'?'forward':'after';
if(open&&across)say(v.id,'a castle end drawn closed that the record opens on the waist',`the ${end} castle's ${which} end: ${across} faces across it at x ${xEnd.toFixed(2)}`);
if(!open&&!across)say(v.id,'a castle end left open that the record does not open',`the ${end} castle's ${which} end at x ${xEnd.toFixed(2)} has no face across it`);
if(!open)continue;
const bm=beams.find(b=>b.userData.breastBeam.end===end);
if(!bm){say(v.id,'an open castle end with no breast beam',`the ${end} castle's ${which} end`);continue;}
const bp=ptsOf(bm),top=Math.max(...bp.map(q=>q.y)),zs=bp.map(q=>q.z),bx=bp.map(q=>q.x);
let deckY=null;
for(const d of decks)if(d.userData.castle.end===end)for(const q of ptsOf(d))if(Math.abs(q.x-xEnd)<.05&&(deckY===null||q.y<deckY))deckY=q.y;
let half=0;for(const q of pts)if(Math.abs(q.x-xEnd)<.05)half=Math.max(half,Math.abs(q.z));
if(deckY===null||Math.abs(top-deckY)>.03)say(v.id,'a breast beam off its deck',`top at y ${top.toFixed(2)}, the deck at the end at ${deckY === null ? 'none' : deckY.toFixed(2)}`);
if(Math.max(...zs)-Math.min(...zs)<2*half-.1)say(v.id,'a breast beam short of the opening',`${(Math.max(...zs) - Math.min(...zs)).toFixed(2)} m across an opening ${(2 * half).toFixed(2)} m wide`);
const inSide=end==='aft'?(Math.min(...bx)>=xEnd-.02&&Math.max(...bx)<=xEnd+.4):(Math.max(...bx)<=xEnd+.02&&Math.min(...bx)>=xEnd-.4);
if(!inSide)say(v.id,'a breast beam away from the deck edge it carries',`beam x ${Math.min(...bx).toFixed(2)}-${Math.max(...bx).toFixed(2)}, the end at ${xEnd.toFixed(2)}`);
}
const covers=coverMat?coverMat.userData.covers.filter(c=>c.from!=='island'):[];
if(covers.length!==openL.size)say(v.id,'a deck under an open castle not lit as covered',`${openL.size} open end(s), ${covers.length} cover(s) on the main deck's material`);
for(const cv of covers){
const sp=spans.find(s2=>Math.abs(s2.x0-cv.x0)<.05&&Math.abs(s2.x1-cv.x1)<.05);
if(!sp)say(v.id,'a deck cover that matches no castle',`cover x ${cv.x0.toFixed(2)}-${cv.x1.toFixed(2)}`);
}
}
if(H.islands&&H.islands.list&&H.islands.list.length){
const steelI=H.build==='steel'||H.build==='iron'||!!H.iron;
g.updateMatrixWorld(true);
const invI=new THREE.Matrix4().copy(g.matrixWorld).invert();
const ptsI=o=>{const a=o.geometry.attributes.position,out=[];
for(let i=0;i<a.count;i++)out.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).applyMatrix4(invI));return out;};
const iDecks=[],mainDecks=[];let covMat=null;
g.traverse(o=>{if(!o.isMesh)return;
if(o.userData.islandDeck)iDecks.push(o);
if(o.material&&o.material.userData&&o.material.userData.covers){covMat=o.material;mainDecks.push(o);}});
const icov=covMat?covMat.userData.covers.filter(c=>c.from==='island'):[];
if(steelI){if(icov.length)say(v.id,'a steel island lit as open on the waist',`${icov.length} island cover(s) on a ${H.build || 'iron'} hull`);}
else{
if(!iDecks.length)say(v.id,'an island with no tagged deck mesh',`${H.islands.list.length} island(s), no userData.islandDeck`);
const mainPts=mainDecks.flatMap(ptsI);
for(const dm of iDecks){
const I=dm.userData.islandDeck,pts=ptsI(dm),xs=pts.map(q=>q.x);
const x0=Math.min(...xs),x1=Math.max(...xs),yLo=Math.min(...pts.map(q=>q.y));
const ends=[...(I.u0>0&&!H.islands.list.some(i=>i.name===I.name&&i.beakhead)?[-1]:[]), ...(I.u1<1?[1]:[])];
for(const w of ends){
const which=w<0?'forward':'after',xe=w<0?x0:x1;
const cv=icov.find(c=>c.name===I.name&&c.open===w);
if(!cv){say(v.id,'a deck under an open island not lit as covered',`${I.name}: its ${which} end at x ${xe.toFixed(2)} opens on the waist, no cover`);continue;}
const xc=w<0?cv.x0:cv.x1;
if(Math.abs(xc-xe)>.05)say(v.id,'an island cover off its opening',`${I.name} ${which} end: the deck ends at x ${xe.toFixed(2)}, the cover opens at ${xc.toFixed(2)}`);
if(ends.length===1&&Math.abs(cv.y-yLo)>.05)say(v.id,'an island cover at the wrong height',`${I.name}: the deck's lowest vertex at y ${yLo.toFixed(2)}, the cover at ${cv.y.toFixed(2)}`);
let out=0,worst=0;
for(const q of mainPts){
if(q.x<cv.x0||q.x>cv.x1||q.y>cv.y-.05)continue;
const t=(q.x-cv.x0)/ Math.max(cv.x1-cv.x0,1e-3)*7,k=Math.min(6,Math.floor(t));
const hw=cv.hw[k]+(cv.hw[k+1]-cv.hw[k])*(t-k);
if(Math.abs(q.z)>hw+.01){out++;worst=Math.max(worst,Math.abs(q.z)-hw);}
}
if(out)say(v.id,'a plank under an island lit as open sky',`${I.name}: ${out} main-deck vertices outboard of the cover's half-breadth, by up to ${worst.toFixed(2)} m`);
}
for(const c of icov)if(c.name===I.name&&!ends.includes(c.open))say(v.id,'an island cover on a closed end',`${I.name}: a cover opens at ${c.open}`);
}
for(const dm of iDecks){
const I=dm.userData.islandDeck,isl=H.islands.list.find(i=>i.name===I.name);
if(!isl||isl.overDeckM===undefined)continue;
const o=isl.overDeckM;
if(!(Array.isArray(o)&&o.length===2&&o.every(t=>t>1.5&&t<3.5))){say(v.id,'an island overDeckM out of shape',`${I.name}: ${JSON.stringify(o)}`);continue;}
const HS=SHIPS_HULL.hullSurface(H),xAtU=u=>(u-.5)*H.lwl+HS.rake(u);
let worst=0,at=null,lowRail=Infinity,n=0;
for(const q of ptsI(dm)){
let a=0,b=1;
for(let j=0;j<30;j++){const m=(a+b)/2;if(xAtU(m)<q.x)a=m;else b=m;}
const u=(a+b)/2;
if((isl.u[0]<=0&&u<.02)||(isl.u[1]>=1&&u>.98)||u<isl.u[0]-1e-3||u>isl.u[1]+1e-3)continue;
const uc=Math.min(isl.u[1],Math.max(isl.u[0],u));
const want=HS.deck(uc)+o[0]+(o[1]-o[0])*(uc-isl.u[0])/ Math.max(1e-6,isl.u[1]-isl.u[0]);
n++;
if(Math.abs(q.y-want)>worst){worst=Math.abs(q.y-want);at=[uc,q.y,want];}
lowRail=Math.min(lowRail,HS.islandTop(uc)-q.y);
}
if(!n)say(v.id,'an island deck with no vertex in its span',`${I.name}`);
else if(worst>.03)say(v.id,'an island deck off its recorded height',`${I.name}: at u ${at[0].toFixed(3)} the deck stands at y ${at[1].toFixed(3)}, the record (deck + overDeckM) puts it at ${at[2].toFixed(3)}`);
if(lowRail<.3)say(v.id,'an island deck at its own top',`${I.name}: the barricade over the deck falls to ${lowRail.toFixed(2)} m`);
}
{
const HSp=SHIPS_HULL.hullSurface(H),xAtP=u=>(u-.5)*H.lwl+HSp.rake(u);
const groups={},guns=[],storeys=[];const qpn=[];
g.traverse(o=>{
if(o.userData.islandPorts&&o.userData.part)groups[o.userData.part.name]=o;
if(o.isMesh&&o.material&&o.material.uniforms&&o.material.uniforms.uQPN&&o.material.uniforms.uQPN.value)qpn.push(o.material.uniforms.uQPN.value);
if(o.userData.galleryStorey&&o.isMesh){o.geometry.computeBoundingBox();storeys.push(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(invI));}
if(o.userData.part&&o.userData.part.key==='islandGun')o.traverse(c=>{if(c.isMesh)guns.push(new THREE.Vector3().setFromMatrixPosition(c.matrixWorld).applyMatrix4(invI));});
});
let want=0;
for(const isl of H.islands.list){
const P=isl.ports;if(!P)continue;
const okP=P.n>0&&P.n<=8&&P.wM>.3&&P.wM<1.5&&P.hM>.3&&P.hM<1.5&&P.sillM>=0&&P.sillM<1.5
&&Array.isArray(P.u)&&P.u.length===2&&P.u[0]>=isl.u[0]&&P.u[1]<=isl.u[1]&&P.u[0]<=P.u[1];
if(!okP){say(v.id,'an island ports record out of shape',`${isl.name}: ${JSON.stringify(P)}`);continue;}
want+=P.n;
const grp=groups[isl.name],rd=grp&&grp.userData.islandPorts;
if(!rd||rd.length!==P.n){say(v.id,'an island port count off its record',`${isl.name}: the record ${P.n}, the build ${rd ? rd.length : 'none'}`);continue;}
rd.forEach((q,i)=>{
const sill=HSp.islandDeck(q.u)+P.sillM,cap=HSp.islandTop(q.u)-(P.capM||0);
if(Math.abs(q.sill-sill)>.01)say(v.id,'an island port sill off its record',`${isl.name} port ${i + 1} at u ${q.u}: sill ${q.sill} m, the record puts it at ${sill.toFixed(3)}`);
if(q.head>cap+.005)say(v.id,'an island port through its barricade top',`${isl.name} port ${i + 1}: head ${q.head} m, the top less capM is ${cap.toFixed(3)}`);
if(q.head<q.sill+P.hM/2)say(v.id,'an island port cut away',`${isl.name} port ${i + 1}: ${(q.head - q.sill).toFixed(2)} m deep against the record's ${P.hM}`);
if(i&&xAtP(q.u)-xAtP(rd[i-1].u)<P.wM)say(v.id,'island ports overlapping',`${isl.name} ports ${i} and ${i + 1}`);
const x=xAtP(q.u);
for(const b of storeys)if(x+P.wM/2>b.min.x&&x-P.wM/2<b.max.x&&q.head>b.min.y&&q.sill<b.max.y)
say(v.id,'an island port behind a quarter gallery',`${isl.name} port ${i + 1} at x ${x.toFixed(2)}, a storey over x ${b.min.x.toFixed(2)}-${b.max.x.toFixed(2)}`);
const mine=guns.filter(gp=>Math.abs(gp.x-x)<P.wM/2);
if(mine.length!==2)say(v.id,'an island port without its two guns',`${isl.name} port ${i + 1} at x ${x.toFixed(2)}: ${mine.length} barrel(s)`);
const half=Math.abs(SHIPS_HULL.surfacePoint(H,HSp,q.u,1.0)[2]);
for(const gp of mine)if(gp.y<q.sill||gp.y>q.head||Math.abs(gp.z)>half||Math.abs(gp.z)<half-1.5)
say(v.id,'an island gun out of its port',`${isl.name} port ${i + 1}: barrel at y ${gp.y.toFixed(2)}, z ${gp.z.toFixed(2)}; port ${q.sill}-${q.head}, face ${half.toFixed(2)}`);
});
}
if(guns.length!==2*want)say(v.id,'island guns off the port count',`${guns.length} barrels for ${want} ports a side`);
if(want&&!qpn.some(n=>n===want))say(v.id,'island ports not painted',`the build reports ${want} ports, the barricade's material uploads ${JSON.stringify(qpn)}`);
if(!want&&qpn.length)say(v.id,'island ports painted without a record',`uQPN ${JSON.stringify(qpn)}`);
}
}
}
if(H.gunDecks||(H.islands&&H.islands.list&&H.islands.list.some(i=>i.ports))){
const HSg=SHIPS_HULL.hullSurface(H);g.updateMatrixWorld(true);
const invG=new THREE.Matrix4().copy(g.matrixWorld).invert();
const ptAt=(u,y)=>{let a=0,b=1;if(SHIPS_HULL.surfacePoint(H,HSg,u,1)[1]<=y)return SHIPS_HULL.surfacePoint(H,HSg,u,1);
for(let i=0;i<26;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSg,u,m)[1]<y)a=m;else b=m;}
return SHIPS_HULL.surfacePoint(H,HSg,u,(a+b)/2);};
const faceAt=(u,y)=>Math.abs(ptAt(u,y)[2]);
const uOfXY=(x,y)=>{let a=0,b=1;for(let i=0;i<24;i++){const m=(a+b)/2;if(ptAt(m,y)[0]<x)a=m;else b=m;}return(a+b)/2;};
const box=o=>new THREE.Box3().setFromObject(o).applyMatrix4(invG);
const guns=[],cars=[],bad={};
const note=(k,ex)=>{if(!bad[k])bad[k]={n:0,ex};bad[k].n++;};
const xAtG=u=>(u-.5)*H.lwl+HSg.rake(u);
const uOfX=x=>{let a=0,b=1;for(let i=0;i<30;i++){const m=(a+b)/2;if(xAtG(m)<x)a=m;else b=m;}return(a+b)/2;};
g.traverse(o=>{if(!o.isMesh)return;let key=null;
for(let pp=o;pp&&!key;pp=pp.parent)key=pp.userData&&pp.userData.part&&pp.userData.part.key;
if((key==='gun'&&H.gunDecks)||key==='islandGun')if(o.geometry.type==='CylinderGeometry'||o.geometry.type==='LatheGeometry')guns.push([o,key==='islandGun']);
if(key==='gunCarriage'||o.userData.carriage)cars.push([o,box(o)]);});
const deckMs=[];g.traverse(o=>{if(!o.isMesh)return;let p=null;for(let q=o;q&&!p;q=q.parent)p=q.userData&&q.userData.part;
if(o.userData.islandDeck)deckMs.push([o,true]);else if(p&&p.key==='deck'&&!/Waterplane|Gunwale|log/i.test(p.name||''))deckMs.push([o,false]);});
const deckUnder=(p,isl)=>{const o=p.clone().setY(p.y+.6).applyMatrix4(g.matrixWorld),d=new THREE.Vector3(0,-1,0).transformDirection(g.matrixWorld);
const L0=deckMs.filter(q=>q[1]===isl).map(q=>q[0]),keep=L0.map(q=>q.material);
L0.forEach(q=>{q.material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});});
const h=new THREE.Raycaster(o,d).intersectObjects(L0,false);L0.forEach((q,i)=>{q.material=keep[i];});
return h.length?h[0].point.clone().applyMatrix4(invG).y:null;};
let nCarried=0;
for(const[o,isl]of guns){
const gRec=H.guns&&(isl?H.guns.islands:(H.guns.tiers||[])[(o.userData.tierGun||{}).deck]);
if(gRec&&o.geometry.type==='LatheGeometry'){const Q=o.geometry.parameters.points,rm=Math.max(...Q.map(q=>q.x)),y0=Math.min(...Q.filter(q=>q.x>=.98*rm).map(q=>q.y));
const ln=Math.max(...Q.map(q=>q.y))-y0,bore=2*Q[Q.length-2].x,want=.1016*Math.cbrt(gRec.lb/9)*1.05;
if(Math.abs(ln-gRec.lenM)>.005||Math.abs(bore-want)>.001)note('a gun off its record',`${isl ? 'island' : 'tier'}: ${ln.toFixed(3)} m, bore ${bore.toFixed(4)}; a ${gRec.lb}-pounder is ${gRec.lenM} m, bore ${want.toFixed(4)}`);}
const GP=o.geometry.type==='LatheGeometry'?o.geometry.parameters.points:null;
const gRmax=GP?Math.max(...GP.map(q=>q.x)):0,gBase=GP?Math.min(...GP.filter(q=>q.x>=.98*gRmax).map(q=>q.y)):0;
const b=box(o),len=GP?Math.max(...GP.map(q=>q.y))-gBase:o.geometry.parameters.height,sg=Math.sign(b.max.z+b.min.z);
const yC=(b.min.y+b.max.y)/2,gi={u:isl?uOfX((b.min.x+b.max.x)/2):uOfXY((b.min.x+b.max.x)/2,yC)};
const face=isl?Math.abs(SHIPS_HULL.surfacePoint(H,HSg,gi.u,1)[2]):faceAt(gi.u,yC);
const outer=sg>0?b.max.z:-b.min.z,breech=outer-len,f=(outer-face)/ len;
const tag=(isl?'island':'tier')+` gun at u ${gi.u.toFixed(3)} side ${sg}`;
if(!(f>=.28&&f<=.40))note('a gun not a third outboard',`${tag}: ${(f * 100).toFixed(0)}% of the barrel outboard of the face`);
const tip=new THREE.Vector3(0,1,0).transformDirection(o.matrixWorld).transformDirection(invG);
const muzzleUp=GP?gBase<0:(o.geometry.parameters&&o.geometry.parameters.radiusTop<o.geometry.parameters.radiusBottom);
if(muzzleUp&&Math.sign(tip.z)!==sg)
note('a gun with its muzzle inboard',tag);
const r0=GP?gRmax*1.643/1.787:(b.max.y-b.min.y)/2;
if(!isl&&!(yC-r0>HSg.deck(gi.u)))continue;
nCarried++;
const xC=(b.min.x+b.max.x)/2;
const mine=cars.filter(([m,cb])=>Math.abs((cb.min.x+cb.max.x)/2-xC)<.3&&Math.sign(cb.max.z+cb.min.z)===sg);
if(mine.length!==1){note('a gun over its deck without one carriage',`${tag}: ${mine.length} carriage(s)`);continue;}
const cb=mine[0][1],cmT=mine[0][0],taT=cmT.geometry.attributes.position,McT=new THREE.Matrix4().multiplyMatrices(invG,cmT.matrixWorld),pT=new THREE.Vector3();
let deck=isl?HSg.islandDeck(gi.u):HSg.deck(gi.u);
{const lows=[null,null];
for(let j=0;j<taT.count;j++){pT.fromBufferAttribute(taT,j).applyMatrix4(McT);const tt=Math.abs(pT.z)-breech;
const w=tt>len*3/7-.35?0:Math.abs(tt)<.3?1:-1;if(w<0)continue;
if(!lows[w]||pT.y<lows[w].y)lows[w]=pT.clone();}
lows.forEach((p,w)=>{if(!p)return note('a carriage without its trucks',tag);
const yD=deckUnder(p,isl);if(yD===null)return note('a truck with no deck under it',tag);
if(w===0&&!isl)deck=yD;
if(Math.abs(p.y-yD)>.02)note('a truck off its deck',`${tag}, ${w ? 'hind' : 'fore'}: foot at ${p.y.toFixed(3)}, the deck under it ${yD.toFixed(3)}`);});}
if(cb.max.y<yC||cb.max.y>yC+.08)note('a carriage not under its trunnions',`${tag}: carriage top ${cb.max.y.toFixed(3)}, the axis ${yC.toFixed(3)}`);
const cOut=sg>0?cb.max.z:-cb.min.z,cIn=sg>0?cb.min.z:-cb.max.z;
if(cOut>face+.005)note('a carriage through its barricade',`${tag}: carriage to ${cOut.toFixed(2)}, the face ${face.toFixed(2)}`);
const casc=GP?gBase-Math.min(...GP.map(q=>q.y)):0;
if(GP){if(Math.abs(cIn-(breech-casc))>.01)note('a carriage not run back to the button',`${tag}: carriage's inboard end ${cIn.toFixed(3)}, the button ${(breech - casc).toFixed(3)}`);}
else if(cIn-breech>.25||cIn<breech-.005)note('a breech off its carriage',`${tag}: carriage's inboard end ${cIn.toFixed(2)}, the breech ${breech.toFixed(2)}`);
if(GP){
const cm=mine[0][0],ca=cm.geometry.attributes.position,Mc=new THREE.Matrix4().multiplyMatrices(invG,cm.matrixWorld),pv=new THREE.Vector3();
const bore=2*GP[GP.length-2].x,shot=bore*20/21,tTr=len*3/7;
const R2m=Math.max(...GP.filter(q=>q.y>=gBase+tTr+.7*bore&&q.y<=gBase+tTr+1.05*bore).map(q=>q.x));
const V=[];
for(let j=0;j<ca.count;j++){pv.fromBufferAttribute(ca,j).applyMatrix4(Mc);V.push([Math.abs(pv.x-xC),pv.y,Math.abs(pv.z)-breech]);}
const band=V.filter(w=>w[1]>yC-.12&&w[1]<yC+.01&&w[0]>.02&&Math.abs(w[2]-tTr)>.6*bore);
const dmin=Math.min(...band.map(w=>w[0]));
const fit=pts=>{const n=pts.length,mt=pts.reduce((a,w)=>a+w[2],0)/ n,md=pts.reduce((a,w)=>a+w[0],0)/ n;
let sxy=0,sxx=0;for(const w of pts){sxy+=(w[2]-mt)*(w[0]-md);sxx+=(w[2]-mt)**2;}
const b1=sxx>1e-9?sxy/ sxx:0;return t=>md+b1*(t-mt);};
const inner=band.filter(w=>w[0]<dmin+.5*bore),outer=band.filter(w=>w[0]>dmin+.5*bore&&w[0]<dmin+1.5*bore);
const tagC=`${tag} carriage`;
if(inner.length<2||outer.length<2)note('a carriage whose side pieces cannot be read',`${tagC}: ${inner.length} inner, ${outer.length} outer vertices`);
else{
const fi=fit(inner),fo=fit(outer);
if(Math.abs(fi(tTr)-R2m)>.006||Math.abs(fi(0)-gRmax)>.006)
note('a carriage not as wide as its gun\'s rings',`${tagC}: within ${(2 * fi(tTr)).toFixed(3)} at the trunnions (ring ${(2 * R2m).toFixed(3)}), ${(2 * fi(0)).toFixed(3)} at the breech (base ring ${(2 * gRmax).toFixed(3)})`);
if(Math.abs(fo(tTr)-fi(tTr)-bore)>.005)note('side pieces not a calibre broad',`${tagC}: ${(fo(tTr) - fi(tTr)).toFixed(3)} against a calibre of ${bore.toFixed(3)}`);
const inCheek=w=>w[0]>=fi(w[2])-.003&&w[0]<=fo(w[2])+.003;
const tF=Math.max(...V.filter(inCheek).map(w=>w[2])),tR=Math.min(...V.filter(inCheek).map(w=>w[2]));
const top=Math.max(...V.filter(inCheek).map(w=>w[1]));
const foreLow=Math.min(...V.filter(w=>inCheek(w)&&w[2]>tF-.003).map(w=>w[1]));
const rear=V.filter(w=>inCheek(w)&&w[2]<tR+.003),hRear=Math.max(...rear.map(w=>w[1]))-Math.min(...rear.map(w=>w[1]));
const hFore=top-foreLow,rec=cm.userData.carriage&&cm.userData.carriage.muller;
const truckFront=V.filter(w=>!inCheek(w)&&w[2]>tF-.003&&w[1]<yC-.6*bore);
const RFm=truckFront.length?truckFront.reduce((a,w)=>a+w[1],0)/ truckFront.length-deck:NaN;
const excused=rec&&rec.contested&&Math.abs(rec.hFore-hFore)<.005&&
Math.abs(RFm-shot)<.004&&hFore<4.5*shot;
if(Math.abs(hFore-4.5*shot)>.005&&!excused)
note('side pieces not 4.5 shot high before',`${tagC}: ${hFore.toFixed(3)} against ${(4.5 * shot).toFixed(3)}, the fore truck ${RFm.toFixed(3)} in radius${rec && rec.contested ? ' (the record calls it contested: ' + rec.contested + ')' : ''}`);
if(Math.abs(hRear-hFore/2)>.005)note('side pieces not half as high behind',`${tagC}: ${hRear.toFixed(3)} behind, ${hFore.toFixed(3)} before`);
if(rec&&rec.contested)note('a carriage stretched to its port (contested, a read)',`${tagC}: ${rec.contested}`);
const ud=o.userData.tierGun||o.userData.islandGun||{};
let port=null;
if(isl){const ip=[];g.traverse(n=>{if(n.userData.islandPorts)ip.push(...n.userData.islandPorts);});
const pq=ip.filter(w=>Math.abs(w.u-gi.u)<.01)[0];if(pq)port={sill:pq.sill,head:pq.head};}
else{let hm=null;g.traverse(n=>{if(!hm&&n.material&&n.material.uniforms&&n.material.uniforms.uTierPortHi)hm=n.material;});
const d=ud.deck;
if(hm&&d!==undefined){let lo=hm.uniforms.uTierPortLo.value.getComponent(d),hi=hm.uniforms.uTierPortHi.value.getComponent(d);
if(hm.uniforms.uTierPortRec&&hm.uniforms.uTierPortRec.value.getComponent(d)>.5&&hm.uniforms.uRecPortV){
const k=hm.uniforms.uRecPort.value.findIndex(P=>Math.round(P.z)===d&&gi.u>=P.x&&gi.u<=P.y);
if(k>=0){lo=hm.uniforms.uRecPortV.value[k].x;hi=hm.uniforms.uRecPortV.value[k].y;}}
port={sill:SHIPS_HULL.surfacePoint(H,HSg,gi.u,lo)[1],head:SHIPS_HULL.surfacePoint(H,HSg,gi.u,hi)[1]};}}
if(!port)note('a gun whose port cannot be read',tag);
else{
const yF=gBase+(face-breech);let rF=0;
for(let k=0;k+1<GP.length;k++){const A=GP[k],B=GP[k+1];
if(B.y>A.y&&yF>=A.y&&yF<=B.y)rF=Math.max(rF,A.x+(B.x-A.x)*(yF-A.y)/(B.y-A.y));}
const fLo=yC-rF,fHi=yC+rF;
if(!(rF>0)||fLo<port.sill-.003||fHi>port.head+.003)
note('a gun not inside its port',`${tag}: barrel ${fLo.toFixed(3)}-${fHi.toFixed(3)} at the face, the port ${port.sill.toFixed(3)}-${port.head.toFixed(3)}`);
if(!isl){
const yUnder=Math.min(...rear.map(w=>w[1])),axTop=yUnder+.625*shot;
const yT=gBase+tTr,aft=GP.filter(q=>q.y>=gBase-.1524&&q.y<=gBase+.1524),fwd=GP.filter(q=>q.y>yT);
const dep=th=>Math.max(...aft.map(q=>(yT-q.y)*Math.sin(th)+q.x*Math.cos(th)));
let a0=0,b0=.8;for(let k=0;k<40;k++){const m=(a0+b0)/2;if(dep(m)<yC-axTop)a0=m;else b0=m;}
const th=(a0+b0)/2,rise=Math.max(...fwd.map(q=>(q.y-yT)*Math.sin(th)+q.x*Math.cos(th)));
if(Math.abs(yC+rise-port.head)>.010)
note('a gun not laid from its port\'s head (Muller, housed)',`${tag}: housed at ${(th * 180 / Math.PI).toFixed(1)} deg its muzzle stands ${(yC + rise).toFixed(3)}, the port's head ${port.head.toFixed(3)}`);
}else{
const want=deck+6.5*shot-.00635;
if(Math.abs(yC-want)>.005&&!(yC>want&&Math.abs(fLo-port.sill)<.003))
note('an island gun not on Muller\'s construction',`${tag}: trunnions ${(yC - deck).toFixed(3)} over the deck, the construction ${(want - deck).toFixed(3)}, the barrel ${(fLo - port.sill).toFixed(3)} over the sill at the face`);
}
}
}
}
}
if(cars.length&&Array.isArray(H.tierPorts)){
const ropes={};g.traverse(o=>{if(o.isMesh&&(o.name==='gun-breechings'||o.name==='gun-tackles')){const a=o.geometry.attributes.position,Mx=new THREE.Matrix4().multiplyMatrices(invG,o.matrixWorld);
for(let j=0;j<a.count;j++)(ropes[o.name]=ropes[o.name]||[]).push(new THREE.Vector3().fromBufferAttribute(a,j).applyMatrix4(Mx));}});
for(const[m,cb]of cars){const K=m.userData.carriage||{},onIsl=K.yDeck>HSg.deck(uOfX(K.x))+.5;
for(const e of[-1,1]){const near=n=>(ropes[n]||[]).filter(p=>Math.sign(p.z)===K.sgn&&(p.x-K.x)*e>0&&Math.abs(p.x-K.x)<1.66&&Math.abs(p.y-K.yAxis)<1.2&&Math.abs(p.z)<K.zFace+.2);
const b=near('gun-breechings'),t=near('gun-tackles'),tg=`carriage at x ${K.x.toFixed(2)} side ${K.sgn}, ${e > 0 ? 'aft' : 'fore'}`;
if(!b.length||!t.length){note('a gun without its breeching or tackle',`${tg}: ${b.length} and ${t.length} vertices`);continue;}
const neck=new THREE.Vector3(K.x,K.yAxis,K.sgn*(K.zFace-K.len*2/3-1.02*K.c)),dn=Math.min(...b.map(p=>p.distanceTo(neck)));
if(dn>.12)note('a breeching off its gun\'s button',`${tg}: ${dn.toFixed(3)} m`);
const out=b.reduce((q,p)=>Math.abs(p.z)>Math.abs(q.z)?p:q,b[0]);
const skin=onIsl?Math.abs(SHIPS_HULL.surfacePoint(H,HSg,uOfX(out.x),1)[2]):faceAt(uOfXY(out.x,out.y),out.y);
if(skin-Math.abs(out.z)>.10||skin-Math.abs(out.z)<-.01)note('a breeching off the ship\'s side',`${tg}: ${(skin - Math.abs(out.z)).toFixed(3)} m inside the skin`);
let worst=null;for(const p of[...b.filter((_,i)=>i%5===0), ...t.filter((_,i)=>i%5===0)]){if(p.y-K.yDeck>.2)continue;const yD=deckUnder(p,onIsl);if(yD!==null&&yD-p.y>.02&&(!worst||yD-p.y>worst))worst=yD-p.y;}
if(worst)note('gun gear in the deck',`${tg}: ${worst.toFixed(3)} m`);
const R=K&&m.userData.gear&&m.userData.gear[e>0?'breechP':'breechN'];
if(!R||Math.abs(R.drawn-R.taut)>.02*R.taut)note('a breeching not long enough to load the gun',`${tg}: ${R ? R.drawn + ' m drawn, ' + R.taut + ' m run in' : 'no read'}`);}}
}
if(cars.length!==nCarried)note('carriages off the gun count',`${cars.length} carriages for ${nCarried} guns standing over their decks`);
for(const[k,{n,ex}]of Object.entries(bad))if(!/\(contested, a read\)/.test(k))say(v.id,k,`${n} case(s), e.g. ${ex}`);
for(const[k,{n,ex}]of Object.entries(bad))if(/\(contested, a read\)/.test(k))console.warn(`READ ${v.id}: ${k}, ${n} case(s), e.g. ${ex}`);
}
if(Array.isArray(H.tierPorts)&&H.tierPorts.some(t=>t&&t.foreM>0)){
const HSp=SHIPS_HULL.hullSurface(H);g.updateMatrixWorld(true);
const invP=new THREE.Matrix4().copy(g.matrixWorld).invert();
let hm=null;g.traverse(n=>{if(!hm&&n.material&&n.material.uniforms&&n.material.uniforms.uRecPort)hm=n.material;});
if(!hm)say(v.id,'recorded ports not drawn','the hull material has no uRecPort: the shader cuts the class pattern');
else{
const U=hm.uniforms,nRec=U.uRecPortN.value;
const mastX=[],vv=new THREE.Vector3();
g.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;
let key=null;for(let pp=o;pp&&!key;pp=pp.parent)key=pp.userData&&pp.userData.part&&pp.userData.part.key;
if(key!=='mast')return;
const a=o.geometry.attributes.position,M=new THREE.Matrix4().multiplyMatrices(invP,o.matrixWorld),V=[];
for(let j=0;j<a.count;j++){vv.fromBufferAttribute(a,j).applyMatrix4(M);V.push([vv.x,vv.y]);}
const lo=Math.min(...V.map(q=>q[1])),ring=V.filter(q=>q[1]<lo+.05);
const xf=ring.reduce((s2,q)=>s2+q[0],0)/ ring.length;
if(lo<HSp.deck(Math.min(1,Math.max(0,xf/ H.lwl+.5)))+1.5)mastX.push(xf);});
mastX.sort((a,b)=>a-b);
for(let d=0;d+1<H.tierPorts.length;d++){const A=H.tierPorts[d],C=H.tierPorts[d+1];
if(!A||!C||!(A.foreM>0)||!(C.foreM>0)||Math.abs(A.wM+A.clearM-C.wM-C.clearM)>.01)continue;
const cx=q=>{const o=[];for(let i=0;i<nRec;i++){const P=U.uRecPort.value[i],V=U.uRecPortV&&U.uRecPortV.value[i];if(Math.round(P.z)===q&&V)o.push((SHIPS_HULL.surfacePoint(H,HSp,P.x,(V.x+V.y)/2)[0]+SHIPS_HULL.surfacePoint(H,HSp,P.y,(V.x+V.y)/2)[0])/2);}return o.sort((a,b)=>a-b);};
const lo=cx(d),up=cx(d+1),off=lo.filter(x=>{const k=up.findIndex(y=>y>x);return k<1||Math.abs((up[k]+up[k-1])/2-x)>.02;});
if(off.length)say(v.id,'gun-deck ports not midway between the ports above',`${off.length} of ${lo.length}, first at x ${off[0].toFixed(2)}`);}
H.tierPorts.forEach((R,d)=>{
if(!R||!(R.foreM>0))return;
const vP=(U.uTierPortLo.value.getComponent(d)+U.uTierPortHi.value.getComponent(d))/2;
const xs=[],VV=U.uRecPortV?U.uRecPortV.value:null;
if(!VV)say(v.id,'recorded ports cut at the tier\'s height',`tier ${d}: the hull material has no uRecPortV`);
let offN=0,offW=0,offE='',inWale=0,offBand=0;
for(let i=0;i<nRec;i++){const P=U.uRecPort.value[i];if(Math.round(P.z)!==d)continue;
const vc=VV?(VV[i].x+VV[i].y)/2:vP,um=(P.x+P.y)/2;
xs.push([SHIPS_HULL.surfacePoint(H,HSp,P.x,vc)[0],SHIPS_HULL.surfacePoint(H,HSp,P.y,vc)[0]]);
const lo=SHIPS_HULL.surfacePoint(H,HSp,um,VV?VV[i].x:U.uTierPortLo.value.getComponent(d))[1],hi=SHIPS_HULL.surfacePoint(H,HSp,um,VV?VV[i].y:U.uTierPortHi.value.getComponent(d))[1];
const want=HSp.deck(um)-(R.deckBelowM||0)+R.sillM,e=Math.max(Math.abs(lo-want),Math.abs(hi-lo-R.hM));
if(e>.01){offN++;if(e>offW){offW=e;offE=`x ${(xs[xs.length - 1][0]).toFixed(2)}: sill ${lo.toFixed(3)} (Steel's ${want.toFixed(3)}), ${(hi - lo).toFixed(3)} deep (${R.hM})`;}}
const SB=SHIPS_HULL.sideBands(H),vl=VV?VV[i].x:0,vh=VV?VV[i].y:0;
if(VV&&H.paintBands&&(vl<SB.tiers[d].lo-1e-3||vh>SB.tiers[d].hi+1e-3))offBand++;
if(VV&&SB.wales.some(w=>vl<w.v0+w.thick/2-1e-3&&vh>w.v0-w.thick/2+1e-3))inWale++;}
if(offN)say(v.id,'a recorded port off Steel\'s sill or depth',`tier ${d}: ${offN} port(s), worst at ${offE}`);
if(offBand)say(v.id,'a recorded port outside its paint band',`tier ${d}: ${offBand} port(s)`);
if(inWale)say(v.id,'a wale across a recorded port',`tier ${d}: ${inWale} port(s)`);
xs.sort((a,b)=>a[0]-b[0]);
if(xs.length!==R.nSide)say(v.id,'a recorded tier cut with the wrong number of ports',`tier ${d}: ${xs.length} drawn, the record ${R.nSide}`);
const badW=xs.filter(q=>Math.abs(q[1]-q[0]-R.wM)>.010);
if(badW.length)say(v.id,'a recorded port drawn the wrong width',`tier ${d}: ${badW.length} of ${xs.length}, e.g. ${(badW[0][1] - badW[0][0]).toFixed(3)} against ${R.wM}`);
const gaps=xs.slice(1).map((q,k)=>q[0]-xs[k][1]),badG=gaps.filter(gp=>Math.abs(gp-R.clearM)>.010);
if(badG.length)say(v.id,'recorded ports drawn the wrong distance apart',`tier ${d}: ${badG.length} of ${gaps.length} spaces, e.g. ${badG[0].toFixed(3)} against ${R.clearM}`);
const PP=H.perpendiculars;
if(!PP||mastX.length!==3)say(v.id,'perpendiculars cannot be registered on the built masts',`${mastX.length} lower masts read at their feet; perpendiculars ${PP ? 'recorded' : 'not recorded'}`);
else if(xs.length){
const Q=H.tierPorts.find(t=>t&&t.foreM>0&&t.aftM>0&&t.nSide>0&&!t.aftOpen)||R;
if(R.aftOpen&&!R.contested)say(v.id,'a port row that does not close, unstated',`tier ${d}`);
const lpp=Q.foreM+Q.nSide*Q.wM+(Q.nSide-1)*Q.clearM+Q.aftM;
const est=[mastX[0]-PP.foreMastM,mastX[1]-PP.mainMastM,mastX[2]+PP.mizzenAftM-lpp],fp=est.reduce((a,b)=>a+b,0)/3;
const worst=Math.max(...est.map(e=>Math.abs(e-fp)));
if(worst>.75)say(v.id,'the masts and Steel\'s perpendiculars disagree',`estimates of the foremost perpendicular ${est.map(e => e.toFixed(2)).join(', ')}`);
if(Math.abs(xs[0][0]-(fp+R.foreM))>.10)say(v.id,'the foremost recorded port off its station',`tier ${d}: foreside at ${xs[0][0].toFixed(3)}, Steel's ${(fp + R.foreM).toFixed(3)} on the masts as built`);
}
const per=xs.map(()=>({p:0,s:0}));let outside=0;
g.traverse(o=>{const t=o.userData.tierGun;if(!t||t.deck!==d)return;
const w=new THREE.Vector3();o.getWorldPosition(w);w.applyMatrix4(invP);
const k=xs.findIndex(q=>w.x>=q[0]&&w.x<=q[1]);
if(k<0)outside++;else per[k][w.z>0?'p':'s']++;});
const cov=R.coveredAft||0,badP=per.filter((c,k)=>k<xs.length-cov?(c.p!==1||c.s!==1):(c.p!==0||c.s!==0)).length;
if(outside)say(v.id,'a gun outside every recorded port',`tier ${d}: ${outside} gun(s)`);
let over=0,overC=0,overCh=0;const covered=new Set();
g.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;
let key=null;for(let pp=o;pp&&!key;pp=pp.parent)key=pp.userData&&pp.userData.part&&pp.userData.part.key;
if(key!=='gallery'&&key!=='cathead'&&key!=='channel'&&key!=='deadeye')return;
const a=o.geometry.attributes.position,M=new THREE.Matrix4().multiplyMatrices(invP,o.matrixWorld),q=new THREE.Vector3();
for(let j=0;j<a.count;j++){q.fromBufferAttribute(a,j).applyMatrix4(M);
const k=xs.findIndex(r=>q.x>r[0]+.01&&q.x<r[1]-.01);if(k<0)continue;
const qi=U.uRecPort.value.findIndex(P=>Math.round(P.z)===d&&Math.abs(SHIPS_HULL.surfacePoint(H,HSp,(P.x+P.y)/2,vP)[0]-(xs[k][0]+xs[k][1])/2)<.10),uq=qi>=0?U.uRecPort.value[qi]:null;
const uu=uq?(uq.x+uq.y)/2:.5;
const sill=SHIPS_HULL.surfacePoint(H,HSp,uu,uq&&VV?VV[qi].x:U.uTierPortLo.value.getComponent(d))[1],head=SHIPS_HULL.surfacePoint(H,HSp,uu,uq&&VV?VV[qi].y:U.uTierPortHi.value.getComponent(d))[1];
const zS=Math.abs(SHIPS_HULL.surfacePoint(H,HSp,uu,vP)[2]);
if(q.y>sill&&q.y<head&&Math.abs(q.z)>zS-.02){if(key==='cathead')overC++;else if(key==='channel'||key==='deadeye')overCh++;else if(k<xs.length-cov)over++;else covered.add(k);}}});
if(over)say(v.id,'a quarter gallery over a gunport',`tier ${d}: ${over} gallery vertices inside a drawn port's span`);
if(overC)say(v.id,'a cathead over a gunport',`tier ${d}: ${overC} cathead vertices inside a drawn port's span`);
if(overCh)say(v.id,'a channel over a gunport',`tier ${d}: ${overCh} channel or deadeye vertices inside a drawn port's span`);
for(let k=xs.length-cov;k<xs.length;k++)if(!covered.has(k))
say(v.id,'a port recorded as under the gallery that is not',`tier ${d}: port ${k + 1} of ${xs.length} has no gun, and no gallery covers it`);
if(cov)console.warn(`READ ${v.id}: the after ${cov} port(s) of tier ${d} lie under the quarter gallery (contested, a read): ${R.contested}`);
if(badP)say(v.id,'a recorded port without one gun a side',`tier ${d}: ${badP} of ${xs.length} ports`);
});
}
}
{let lm=null;g.traverse(o=>{if(o.name==='port-lids')lm=o;});
const TL=(Array.isArray(H.tierPorts)?H.tierPorts:[]).map((R,d)=>[R,d]).filter(q=>q[0]&&q[0].lid);
if(lm&&!TL.length)say(v.id,'port lids nobody recorded',`${lm.geometry.attributes.position.count / 48} lids`);
if(!lm&&TL.length&&H.gunDecks)say(v.id,'recorded port lids not drawn',`${TL.length} tier(s)`);
if(lm&&TL.length){
const HSl=SHIPS_HULL.hullSurface(H);g.updateMatrixWorld(true);
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),LM=new THREE.Matrix4().multiplyMatrices(inv,lm.matrixWorld);
const A=lm.geometry.attributes.position,lids=[];
for(let i=0;i+47<A.count;i+=48){const V=[];for(let j=0;j<48;j++){const q=new THREE.Vector3().fromBufferAttribute(A,i+j).applyMatrix4(LM);V.push(q);}lids.push(V);}
const vAtL=(u,y)=>{let a=0,b=1;for(let i=0;i<30;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSl,u,m)[1]<y)a=m;else b=m;}return(a+b)/2;};
const skinZ=(x,y)=>{let a=.001,b=.999;for(let i=0;i<36;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSl,m,vAtL(m,y))[0]<x)a=m;else b=m;}const u=(a+b)/2;return Math.abs(SHIPS_HULL.surfacePoint(H,HSl,u,vAtL(u,y))[2]);};
let hm=null;g.traverse(n=>{if(!hm&&n.material&&n.material.uniforms&&n.material.uniforms.uRecPortV)hm=n.material;});
const fit=[];g.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position)return;let key=null;for(let q=o;q&&!key;q=q.parent)key=q.userData&&q.userData.part&&q.userData.part.key;
if(!/^(anchor|cathead|channel|deadeye)$/.test(key||''))return;const P=o.geometry.attributes.position,M=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);
for(let j=0;j<P.count;j++)fit.push([key,new THREE.Vector3().fromBufferAttribute(P,j).applyMatrix4(M)]);});
const bad={},note=(k,d)=>{(bad[k]=bad[k]||[]).push(d);};
for(const[R,d]of TL){
const D=R.lid;if(!D.paint||!D.provenance||!D.contested)say(v.id,'a port-lid record missing its paint, provenance or contested',`tier ${d}`);
const ports=[];if(hm)for(let i=0;i<hm.uniforms.uRecPortN.value;i++){const P=hm.uniforms.uRecPort.value[i],W=hm.uniforms.uRecPortV.value[i];if(Math.round(P.z)!==d)continue;
const h0=SHIPS_HULL.surfacePoint(H,HSl,P.x,W.y),h1=SHIPS_HULL.surfacePoint(H,HSl,P.y,W.y);ports.push({x0:h0[0],x1:h1[0],head:SHIPS_HULL.surfacePoint(H,HSl,(P.x+P.y)/2,W.y)[1]});}
const seen=new Set();
for(const V of lids){
const c=V.reduce((s,q)=>s.add(q),new THREE.Vector3()).multiplyScalar(1/ V.length),k=ports.findIndex(q=>c.x>q.x0-.45&&c.x<q.x1+.45&&Math.abs(c.x-(q.x0+q.x1)/2)<.9);
if(k<0){note('a port lid over no port',`x ${c.x.toFixed(2)}`);continue;}
seen.add(k+(c.z>0?'p':'s'));
const ys=V.map(q=>q.y),lo=Math.min(...ys),end=k===0||k===ports.length-1,pt=ports[k];
if(lo<pt.head+.002||lo>pt.head+.12)note('a port lid off its port\'s head',`port ${k + 1}: underside ${lo.toFixed(3)}, head ${pt.head.toFixed(3)}`);
const top=V.slice(24),tops=top.map(q=>q.y),want=D.liningM+D.plankM;
const e=[top[0].distanceTo(top[1]),top[1].distanceTo(top[2])],th=top[0].distanceTo(top[4]);
if(Math.abs(e[0]-(R.hM+D.stopM))>.01||Math.abs(e[1]-(R.wM+2*D.stopM))>.01)note('a port lid off its size',`port ${k + 1}: ${e[0].toFixed(3)} by ${e[1].toFixed(3)}`);
if(!end&&Math.abs(Math.max(...ys)-lo-want)>.01)note('a port lid off its thickness or not level',`port ${k + 1}: ${(Math.max(...ys) - lo).toFixed(3)} against ${want.toFixed(3)}`);
const gaps=top.map(q=>Math.abs(q.z)-skinZ(q.x,q.y)),g0=Math.min(...gaps);
if(g0<-.002)note('a port lid let into the side',`port ${k + 1}: ${g0.toFixed(3)} m inside the skin`);
if(g0>.10)note('a port lid off its hinge',`port ${k + 1}: ${g0.toFixed(3)} m off the skin at its nearest`);
const xs=V.map(q=>q.x),zs=V.map(q=>Math.abs(q.z)),bx=[Math.min(...xs),Math.max(...xs)],bz=[Math.min(...zs),Math.max(...zs)],by=[lo,Math.max(...ys)];
const hit=fit.find(([,q])=>q.z*c.z>0&&q.x>bx[0]&&q.x<bx[1]&&q.y>by[0]&&q.y<by[1]&&Math.abs(q.z)>bz[0]&&Math.abs(q.z)<bz[1]);
if(hit)note('a fitting through a port lid',`port ${k + 1}: ${hit[0]}`);
}
const miss=ports.length*2-seen.size;if(miss)note('a gun-deck port with no lid',`${miss} of ${ports.length * 2}`);
}
for(const[k,q]of Object.entries(bad))say(v.id,k,`${q.length} case(s), e.g. ${q[0]}`);
}
}
if(H.channels&&Array.isArray(H.channels.masts)){
const HSc=SHIPS_HULL.hullSurface(H);
const invC=new THREE.Matrix4().copy(g.matrixWorld).invert();
H.channels.masts.forEach((R,mi)=>{
const mk=(H.masts||[])[mi];if(!R||!mk)return;
const mx=(mk.at-.5)*H.lwl+HSc.rake(mk.at);
for(const sgn of[-1,1]){
const ch=[];const des=[];
g.traverse(o=>{if(!o.isMesh||o.userData.mast!==mi&&!(o.parent&&o.parent.userData.mast===mi))return;
let key=null;for(let pp=o;pp&&!key;pp=pp.parent)key=pp.userData&&pp.userData.part&&pp.userData.part.key;
const M=new THREE.Matrix4().multiplyMatrices(invC,o.matrixWorld),a=o.geometry.attributes.position,q=new THREE.Vector3(),pts=[];
for(let j=0;j<a.count;j++){q.fromBufferAttribute(a,j).applyMatrix4(M);pts.push([q.x,q.y,q.z]);}
const zc=pts.reduce((s2,p)=>s2+p[2],0)/ pts.length;if(Math.sign(zc)!==sgn)return;
if(key==='channel')ch.push({o,pts});else if(key==='deadeye')des.push(pts);});
const side=sideOf(sgn);
if(ch.length!==1||!ch[0].o.userData.channel||!ch[0].o.userData.channel.rec){say(v.id,'a recorded channel not drawn',`mast ${mi}, ${side}: ${ch.length} channel mesh(es), ${ch.length && ch[0].o.userData.channel ? 'recorded' : 'not recorded'}`);continue;}
const P=ch[0].pts,xs2=P.map(p=>p[0]),x0=Math.min(...xs2),x1=Math.max(...xs2);
if(Math.abs((x1-x0)-R.lenM)>.05)say(v.id,'a channel not Steel\'s length',`mast ${mi}, ${side}: ${(x1 - x0).toFixed(3)} m against ${R.lenM}`);
if(Math.abs((mx-x0)-R.foreM)>.10)say(v.id,'a channel\'s foremost end off its station',`mast ${mi}, ${side}: ${(mx - x0).toFixed(3)} m afore the mast against ${R.foreM}`);
let worstY=0,worstW=0;
const st=[...new Set(xs2.map(x=>x.toFixed(3)))].map(Number);
for(const x of st){
const at=P.filter(p=>Math.abs(p[0]-x)<1e-3);
const top=Math.max(...at.map(p=>p[1])),zin=Math.min(...at.map(p=>Math.abs(p[2]))),zout=Math.max(...at.map(p=>Math.abs(p[2])));
let lo=0,hi=1;for(let it=0;it<30;it++){const m=(lo+hi)/2;if(SHIPS_HULL.surfacePoint(H,HSc,m,1)[0]<x)lo=m;else hi=m;}
const sk=SHIPS_HULL.surfacePoint(H,HSc,(lo+hi)/2,1);
worstY=Math.max(worstY,Math.abs(top-sk[1]-R.thickInM));
worstW=Math.max(worstW,Math.abs((zout-Math.abs(sk[2]))-R.breadthM));
}
if(worstY>.03)say(v.id,'a channel off the top of the side',`mast ${mi}, ${side}: its upper edge stands up to ${worstY.toFixed(3)} m off a channel's depth over the sheer`);
if(worstW>.03)say(v.id,'a channel not Steel\'s breadth',`mast ${mi}, ${side}: off by up to ${worstW.toFixed(3)} m`);
if(des.length!==mk.shrouds)say(v.id,'a recorded channel without a deadeye a shroud',`mast ${mi}, ${side}: ${des.length} deadeyes, ${mk.shrouds} shrouds`);
}
});
console.warn(`READ ${v.id}: channels laid from Steel's Folio LIII (contested: ${H.channels.contested})`);
}
if(H.gunDecks||(H.islands&&H.islands.list&&H.islands.list.some(i=>i.ports))){
const bad={},seen=new Set();
const note=(k,ex)=>{if(!bad[k])bad[k]={n:0,ex};bad[k].n++;};
g.traverse(o=>{if(!o.isMesh)return;let key=null;
for(let pp=o;pp&&!key;pp=pp.parent)key=pp.userData&&pp.userData.part&&pp.userData.part.key;
if(!((key==='gun'&&H.gunDecks)||key==='islandGun'))return;
if(o.geometry.type!=='LatheGeometry'){note('a great gun that is not turned',`a ${o.geometry.type} barrel (${key})`);return;}
if(seen.has(o.geometry))return;seen.add(o.geometry);
const P=o.geometry.parameters.points.map(q=>[q.x,q.y]);
const yMouth=Math.max(...P.map(q=>q[1]));
let iB=-1;for(let i=P.length-1;i>0;i--)if(P[i][1]<P[i-1][1]-1e-6){iB=i;break;}
if(iB<0){note('a great gun with no bore',`${key}`);return;}
const rBore=P[iB][0],c=2*rBore,depth=(yMouth-P[iB][1])/ c;
if(!(depth>=2))note('a great gun bored too shallow',`${key}: ${depth.toFixed(1)} calibres`);
const rMax=Math.max(...P.map(q=>q[0])),yBase=Math.min(...P.filter(q=>q[0]>=.98*rMax).map(q=>q[1]));
const Lc=(yMouth-yBase)/ c,at=xc=>{const y=yBase+xc*c;let best=0;
for(let i=0;i+1<P.length;i++){const[ra,ya]=P[i],[rb,yb]=P[i+1];
if(yb>ya&&y>=ya&&y<=yb)best=Math.max(best,ra+(rb-ra)*(y-ya)/(yb-ya));}
return best/ c;};
const R=t=>.5+t/14,x1=Lc*2/7,x2=Lc*3/7+1,ring2=R(12.5)+.05,xm=Lc-2*ring2;
const lin=(x,xa,ra,xb,rb)=>ra+(rb-ra)*(x-xa)/(xb-xa);
const stations=[
['the vent field\'s start',.7,R(16)-(R(16)-R(14.5))*.08/(x1-.62)],
['0.3 behind the first reinforce\'s end',x1-.3,R(14.5)+(R(16)-R(14.5))*.3/(x1-.62)],
['midway down the second reinforce',(x1+x2)/2,(R(13.5)+R(12.5))/2],
['0.35 into the chase',x2+.35,lin(x2+.35,x2+.26,R(11.5),xm,R(8))],
['0.5 behind the muzzle astragal',xm-.5,lin(xm-.5,x2+.26,R(11.5),xm,R(8))],
['the muzzle\'s swelling',Lc-.45,ring2]];
for(const[nm,xc,want]of stations){const got=at(xc);
if(Math.abs(got-want)>.04)note('a great gun off Armstrong\'s metal',`${key}, ${nm}: ${got.toFixed(3)} calibres, the rule ${want.toFixed(3)}`);}
const r1=at(x1-.1),r2=at(x2-.1),baseTop=at(.13),onLine=r1+(r1-r2)*(x1-.1-.13)/(x2-x1);
if(Math.abs(baseTop-onLine)>.03)note('a base ring off the rings\' line',`${key}: ${baseTop.toFixed(3)}, the line ${onLine.toFixed(3)} calibres`);
const casc=(yBase-Math.min(...P.map(q=>q[1])))/ c;
if(Math.abs(casc-2.25)>.05)note('a cascabel off Armstrong\'s length',`${key}: ${casc.toFixed(2)} calibres`);
});
for(const[k,{n,ex}]of Object.entries(bad))say(v.id,k,`${n} case(s), e.g. ${ex}`);
}
g.traverse(bm=>{if(!bm.userData||!bm.userData.skidBoat)return;
g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),bb=new THREE.Box3().setFromObject(bm).applyMatrix4(inv);
const down=new THREE.Vector3(0,-1,0).transformDirection(g.matrixWorld),Lb=bb.max.x-bb.min.x,Bb=bb.max.z-bb.min.z,zc=(bb.max.z+bb.min.z)/2;
let miss=0,n=0;
for(let i=0;i<7;i++)for(const w of[-.5,0,.5]){const o=new THREE.Vector3(bb.min.x+Lb*(.2+.1*i),bb.max.y+.5,zc+w*.55*Bb).applyMatrix4(g.matrixWorld);n++;
if(!new THREE.Raycaster(o,down).intersectObject(bm,true).length)miss++;}
if(miss)say(v.id,'a boat you can see through',`${miss} of ${n} rays from above pass through the skid boat`);
const th=bm.children.filter(c=>c.name==='boat-thwart');
if(th.length<3)say(v.id,'a boat with no thwarts',`${th.length}`);
for(const t of th){const tb=new THREE.Box3().setFromObject(t).applyMatrix4(inv),yM=(tb.max.y+tb.min.y)/2,xM=(tb.max.x+tb.min.x)/2;
const keep=bm.material;bm.material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
const h=new THREE.Raycaster(new THREE.Vector3(xM,yM,zc).applyMatrix4(g.matrixWorld),new THREE.Vector3(0,0,1).transformDirection(g.matrixWorld)).intersectObject(bm,false);bm.material=keep;
if(!h.length){say(v.id,'a thwart outside its boat',`x ${xM.toFixed(2)}`);continue;}
const gap=h[0].point.clone().applyMatrix4(inv).z-tb.max.z;
if(gap>.07||gap<-.03)say(v.id,'a thwart that does not meet the shell',`x ${xM.toFixed(2)}: ${gap.toFixed(3)} m short`);}});
{
const FT=[19,22,26,30,32],TAB={breadth:[[7,1],[7,6],[8,9],[9,3],[9,6]],mid:[[2,10],[3,6],[3,8],[4,1],[4,3]],
afore:[[3,3],[4,2],[4,9],[5,4],[5,6]],abaft:[[3,4],[4,3],[4,10],[5,5],[5,7]],transom:[[3,4],[3,9],[5,3],[5,8],[5,11]]};
const want=(k,ft)=>{const c=i=>(TAB[k][i][0]+TAB[k][i][1]/12)*.3048;if(ft<=19)return c(0)*ft/19;if(ft>=32)return c(4);
let i=0;while(FT[i+1]<ft)i++;return c(i)+(c(i+1)-c(i))*(ft-FT[i])/(FT[i+1]-FT[i]);};
g.updateMatrixWorld(true);
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),decks=[],skids=[],chocks=[];let boat=null;
g.traverse(o=>{if(o.userData&&o.userData.skidBoat)boat=o;if(!o.isMesh)return;const p=o.userData.part;
if(p&&p.key==='deck')decks.push(o);if(p&&/^(Boat skids|Skid beam)$/.test(p.name))(o.userData.skidChock?chocks:skids).push(o);});
if(boat&&H.skidBoat===false)say(v.id,'a boat the record says she had not',H.skidBoatProvenance?'see skidBoatProvenance':'no provenance');
if(boat){
const A=boat.geometry.attributes.position,P=[];for(let i=0;i<A.count;i++)P.push([A.getX(i),A.getY(i),A.getZ(i)]);
const x0=Math.min(...P.map(p=>p[0])),x1=Math.max(...P.map(p=>p[0])),ft=(x1-x0)/.3048,low=Math.min(...P.map(p=>p[1]));
if(ft>32.1)say(v.id,'a boat longer than any long-boat',`${(ft * 0.3048).toFixed(2)} m against 32 ft (9.75 m)`);
const top=f=>Math.max(...P.filter(f).map(p=>p[1]))-low,xm=(x0+x1)/2,w=.03*(x1-x0);
const got={breadth:2*Math.max(...P.map(p=>Math.abs(p[2]))),mid:top(p=>Math.abs(p[0]-xm)<w),afore:top(p=>p[0]<x0+.05),abaft:top(p=>p[0]>x1-.05),
transom:2*Math.max(...P.filter(p=>p[0]>x1-.06).map(p=>Math.abs(p[2])))};
for(const k of Object.keys(got)){const m=want(k,Math.min(32,ft));if(Math.abs(got[k]-m)>(k==='transom'?.12:.04))
say(v.id,'a boat off Steel\'s long-boat',`${k} ${got[k].toFixed(3)} m, the table's ${m.toFixed(3)} at ${ft.toFixed(1)} ft`);}
const bb=new THREE.Box3().setFromObject(boat).applyMatrix4(inv),down=new THREE.Vector3(0,-1,0).transformDirection(g.matrixWorld);
const ray=(x,z)=>{const h=new THREE.Raycaster(new THREE.Vector3(x,bb.max.y+1,z).applyMatrix4(g.matrixWorld),down).intersectObjects(decks,false);return h.length?h[0].point.clone().applyMatrix4(inv).y:null;};
const dk=ray((bb.min.x+bb.max.x)/2,.01);
if(dk!==null&&bb.min.y<dk+.05)say(v.id,'a boat in the deck',`keel at y ${bb.min.y.toFixed(3)}, the deck's crown at ${dk.toFixed(3)}`);
if(skids.length!==2)say(v.id,'a boat not on two skids',`${skids.length}`);
const boxOf=m=>new THREE.Box3().setFromObject(m).applyMatrix4(inv);
for(const c of chocks){const q=boxOf(c),up=skids.map(boxOf).some(k=>Math.abs((k.min.x+k.max.x-q.min.x-q.max.x)/2)<.05&&k.min.y<q.max.y&&k.max.y>q.max.y&&Math.abs(q.min.z)<k.max.z+.01);
const y=ray((q.min.x+q.max.x)/2,q.max.z>0?q.max.z-.01:q.min.z+.01);
if(!up)say(v.id,'a skid chock under no skid',`top at y ${q.max.y.toFixed(3)}`);
if(y===null||Math.abs(y-q.min.y)>.03)say(v.id,'a boat\'s skid off the deck',`a chock's foot at y ${q.min.y.toFixed(3)}, the deck at ${y === null ? 'no deck' : y.toFixed(3)}`);}
for(const s of skids){const q=boxOf(s),y=ray((q.min.x+q.max.x)/2,q.max.z-.01);
if(Math.abs(bb.min.y-q.max.y)>.02)say(v.id,'a boat off her skids',`keel at y ${bb.min.y.toFixed(3)}, the skid's top at ${q.max.y.toFixed(3)}`);
const onChocks=chocks.map(boxOf).filter(c=>Math.abs((c.min.x+c.max.x-q.min.x-q.max.x)/2)<.05).length===2;
if(!boat.userData.skidBoat.overWaist&&!onChocks&&(y===null||Math.abs(y-q.min.y)>.03))say(v.id,'a boat\'s skid off the deck',`foot at y ${q.min.y.toFixed(3)}, the deck at ${y === null ? 'no deck' : y.toFixed(3)}`);}
const rb=boat.children.find(c=>c.name==='boat-ribs');
if(rb){const keep=boat.material;boat.material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});const R=rb.geometry.attributes.position,d=new THREE.Vector3();let out=0;
for(let i=0;i<R.count;i+=3){const p=new THREE.Vector3().fromBufferAttribute(R,i);d.set(0,0,p.z<0?-1:1).transformDirection(boat.matrixWorld);
const n=new THREE.Raycaster(p.applyMatrix4(boat.matrixWorld),d).intersectObject(boat,false).length;if(n%2===0)out++;}
boat.material=keep;if(out)say(v.id,'a rib outside its boat',`${out} of ${Math.ceil(R.count / 3)} vertices sampled`);}
if(!boat.children.some(c=>c.name==='boat-keel'))say(v.id,'a boat with no keel','');
}
}
if(!(H.build==='iron'||H.build==='steel')&&SHIPS_HULL.hullSurface&&(part.grating||(g.userData.hatchUnseated||[]).length)){
g.updateMatrixWorld(true);
const ft=(f,i)=>(f+i/12)*.3048,inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),M=new THREE.Matrix4(),HSh=SHIPS_HULL.hullSurface(H);
const hs=[],decks=[],solid=[];
const SK=new Set(['capstan','deck','planking','frames','keel','waterway','wale','rail','grating','sail','yard','boom','gaff','sprit','crossbeam','oar']);
const RP=/stay|shroud|sheet|brace|halyard|lift|tack|bowline|clew|bunt|fall|rope|coil|ratline|lanyard|jeer|tye|rigging|line|vang|pendant|tackle|guy/i;
const pOf=o=>{for(let q=o;q;q=q.parent)if(q.userData&&q.userData.part)return q.userData.part;return null;};
g.traverse(o=>{const p=o.userData&&o.userData.part;
if(p&&p.key==='grating'&&!o.isMesh)hs.push(o);
if(!o.isMesh)return;const q=pOf(o);if(!q)return;if(q.key==='deck')decks.push(o);
if(!SK.has(q.key)&&!RP.test(q.key))solid.push([o,q]);});
const kb=Math.min(1,H.beam/ ft(20,6)),tri=new THREE.Triangle(),v3=[0,1,2].map(()=>new THREE.Vector3());
const boxHit=(b,skipBoat)=>{for(const[o,q]of solid){if(skipBoat&&q.key==='boat')continue;
const A=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:A.count;M.multiplyMatrices(inv,o.matrixWorld);
if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(!o.geometry.boundingBox.clone().applyMatrix4(M).intersectsBox(b))continue;
for(let i=0;i<n;i+=3){for(let j=0;j<3;j++)v3[j].fromBufferAttribute(A,I?I.getX(i+j):i+j).applyMatrix4(M);
tri.set(v3[0],v3[1],v3[2]);if(b.intersectsTriangle(tri))return`${q.key}/${q.name}`;}}return null;};
const down=new THREE.Vector3(0,-1,0).transformDirection(g.matrixWorld);
const ray=(x,z,yTop)=>{const h=new THREE.Raycaster(new THREE.Vector3(x,yTop,z).applyMatrix4(g.matrixWorld),down).intersectObjects(decks,false);return h.length?h[0].point.clone().applyMatrix4(inv).y:null;};
const bf=H.beam/.3048,COL=[[20.5,5+6/12,4+8/12,4+2/12,4,2+10/12,4],[25,5.5,4+8/12,4+2/12,4,2+10/12,4],[27.5,7+4/12,5+4/12,4.5,4+4/12,4.5,4+4/12],
[32,7+4/12,5+4/12,4.5,4+4/12,4.5,4+4/12],[36,7,5.5,4.5,4+4/12,4.5,4+4/12],[42,7,5.5,4.5,4+4/12,4.5,4+4/12]];
const col=j=>{if(bf<=COL[0][0])return COL[0][j]*kb*.3048;for(let i=0;i+1<COL.length;i++)if(bf<=COL[i+1][0])
return(COL[i][j]+(COL[i+1][j]-COL[i][j])*(bf-COL[i][0])/(COL[i+1][0]-COL[i][0]))*.3048;return COL[5][j]*.3048;};
const REC={'ship-of-the-line':{'Main hatch':[ft(8,6),ft(6,4),1,'aft',-ft(6,0)],'Fore hatch':[ft(4,9),ft(4,9),0,'fore',ft(32,3)],'After hatch':[ft(4,8),ft(4,8),1,'fore',ft(6,6)],above:ft(0,3.5)},
'east-indiaman':{'Main hatch':[ft(7,0),ft(5,6),1,'aft',-ft(4,4)],'Fore hatch':[ft(4,6),ft(4,4),0,'fore',ft(20,6)],'After hatch':[ft(4,6),ft(4,4),1,'fore',ft(14,4)],above:ft(0,3)}}[v.id];
if(!!REC!==!!(H.hatchways&&H.hatchways.list))say(v.id,'a hatch record this rule has no copy of','');
const got=[],caps=[];g.traverse(o=>{if(o.userData.capstanStation)caps.push([o.position.x,o.userData.capstanStation.drumDiaM]);});
for(const o of hs){
const q=o.userData.part,mB=o.children.find(c=>c.name==='hatch-board'),mC=o.children.find(c=>c.name==='hatch-coaming');
if(!mB||!mC){say(v.id,'a hatch without a coaming or a grating',q.name);continue;}
const b=new THREE.Box3().setFromObject(mB).applyMatrix4(inv),c=new THREE.Box3().setFromObject(mC).applyMatrix4(inv);
const l=b.max.x-b.min.x,w=b.max.z-b.min.z,x=(b.min.x+b.max.x)/2,up=c.max.y+1.2;
got.push([c.min.x,c.max.x,q.name]);
const A=mC.geometry.attributes.position,pts=[];for(let i=0;i<A.count;i++)pts.push(new THREE.Vector3().fromBufferAttribute(A,i));
const end=sg=>pts.filter(p=>Math.abs(p.x-(sg<0?c.min.x:c.max.x))<.02),low=sg=>Math.min(...end(sg).map(p=>p.y)),top=sg=>Math.max(...pts.filter(p=>sg*(p.x-x)>0).map(p=>p.y));
let float=0,n=0;const fy=X=>low(-1)+(low(1)-low(-1))*(X-c.min.x)/(c.max.x-c.min.x);
for(let k=0;k<=8;k++)for(const[X,Z]of[[c.min.x+(c.max.x-c.min.x)*k/8,c.max.z],[c.min.x+(c.max.x-c.min.x)*k/8,c.min.z],[c.min.x,c.min.z+(c.max.z-c.min.z)*k/8],[c.max.x,c.min.z+(c.max.z-c.min.z)*k/8]]){
const y=ray(X,Z,up);n++;if(y===null||fy(X)>y-.005)float++;}
if(float)say(v.id,'a hatch off the deck',`${q.name}: ${float} of ${n} points of its coaming's foot are not under the planks`);
const want=REC?REC.above:.33*kb,head=(top(-1)+top(1))/2,dk=[-1,0,1].map(k=>ray(x+k*l*.5,.001,up)),d0=dk.includes(null)?null:(dk[0]+dk[2])/2;
if(d0===null||Math.abs(head-d0-want)>.05)say(v.id,'a hatch\'s coaming off its height',`${q.name}: ${d0 === null ? 'no deck' : (head - d0).toFixed(3)} m over the deck, the record's ${want.toFixed(3)}`);
const cl=.1*kb,lo=Math.min(...dk.map(y=>y===null?1e9:y));
const B1=new THREE.Box3(new THREE.Vector3(c.min.x-cl,lo+.05,c.min.z-cl),new THREE.Vector3(c.max.x+cl,c.max.y+.4,c.max.z+cl)),h1=boxHit(B1,true);
if(h1)say(v.id,'a part standing in a hatch',`${q.name} at x ${x.toFixed(2)}: ${h1}`);
const B2=new THREE.Box3(new THREE.Vector3(c.min.x+.01,lo+.02,c.min.z+.01),new THREE.Vector3(c.max.x-.01,c.min.y,c.max.z-.01));B2.max.y=Math.min(top(-1),top(1));
const solid0=solid.splice(0);solid.push(...solid0.filter(([,p])=>p.key==='boat'));const h2=boxHit(B2,false);solid.splice(0);solid.push(...solid0);
if(h2)say(v.id,'a boat in a hatch',`${q.name}: ${h2}`);
for(const[cx,D]of caps)if(cx>c.min.x-D/2-.28&&cx<c.max.x+D/2+.28)say(v.id,'a capstan on a hatch',q.name);
const j=/^Main/.test(q.name)?1:/^Fore/.test(q.name)?3:5,late=H.year>1850||(H.hatchways&&H.hatchways.count);
const W=REC?REC[q.name]:late?[H.lwl*.055,H.lwl*.055*64/88]:[col(j),col(j+1)];
if(!W||Math.abs(l-W[0])>.02||Math.abs(w-W[1])>.02)say(v.id,'a hatch off its size',`${q.name}: ${l.toFixed(3)} by ${w.toFixed(3)} m, ${W ? W[0].toFixed(3) + ' by ' + W[1].toFixed(3) : 'no row'}`);
if(REC&&W){const ms=H.masts.map(m=>(m.at-.5)*H.lwl+HSh.rake(m.at)).sort((a,e)=>a-e),x0=ms[W[2]]+W[4]+(W[3]==='aft'?-W[0]:0),off=b.min.x-x0;
const blocked=caps.some(([cx,D])=>cx>x0-.2-D/2-.3&&cx<x0+W[0]+.2+D/2+.3);
if(Math.abs(off)>.03&&!(blocked&&Math.abs(off)<2.2))say(v.id,'a hatch off its recorded station',`${q.name}: ${off.toFixed(2)} m`);}
}
const lost=g.userData.hatchUnseated||[],due=REC?3:(H.hatchways&&H.hatchways.count)||3;
if(hs.length+lost.length!==due)say(v.id,'hatches miscounted',`${hs.length} drawn and ${lost.length} unseated, ${due} due`);
if(H.hatchways&&H.hatchways.count&&hs.length!==due)say(v.id,'a recorded hatch not cut',`${hs.length} of ${due}`);
for(const q of lost){const x=(q.u-.5)*H.lwl,y=HSh.deck(q.u);if(!boxHit(new THREE.Box3(new THREE.Vector3(x-.7,y+.05,-.7),new THREE.Vector3(x+.7,y+1.2,.7)),true))say(v.id,'a hatch left out where nothing stands',`${q.name} at u ${q.u}`);}
got.sort((a,e)=>a[0]-e[0]);for(let i=0;i+1<got.length;i++)if(got[i][1]>got[i+1][0]-.1)say(v.id,'two hatches in one place',`${got[i][2]} and ${got[i + 1][2]}`);
}
{
g.updateMatrixWorld(true);
const invS=new THREE.Matrix4().copy(g.matrixWorld).invert(),segsOf={};
g.traverse(o=>{if(o.isMesh&&o.userData.seg&&o.userData.seg.mi!==undefined)(segsOf[o.userData.seg.mi]=segsOf[o.userData.seg.mi]||[]).push(o.userData.seg);});
const axisAt=(i,y)=>{const L=(segsOf[i]||[]).filter(s=>y>=s.footY-.05&&y<=s.headY+.05);const s=L[L.length-1];return s?{x:s.footX+(s.headX-s.footX)*(y-s.footY)/(s.headY-s.footY),w:(segsOf[i].indexOf(s))}:null;};
const rMax=H.beam*.030;
g.traverse(o=>{const F=o.isMesh&&o.userData.staysail;if(!F)return;
const A=o.geometry.attributes.position,M=new THREE.Matrix4().multiplyMatrices(invS,o.matrixWorld),V=new THREE.Vector3(),P=[0,4].map(k=>{const c=new THREE.Vector3();for(let j=k;j<k+4;j++)c.add(V.fromBufferAttribute(A,j).applyMatrix4(M));return c.multiplyScalar(.25);});
P.sort((a,b)=>a.x-b.x);
[[P[0],F.mi-1],[P[1],F.mi]].forEach(([p,i])=>{const a=axisAt(i,p.y);if(!a){if(segsOf[i])say(v.id,"a staysail's stay off its mast",`mast ${F.mi}, stay ${F.k}: no piece of mast ${i} stands at ${p.y.toFixed(2)}`);return;}
if(Math.abs(p.x-a.x)>rMax)say(v.id,"a staysail's stay off its mast",`mast ${F.mi}, stay ${F.k}: its end on mast ${i} is ${Math.abs(p.x - a.x).toFixed(2)} m from the mast's axis at ${p.y.toFixed(2)}`);});});
if(H.stem&&H.stem.form==='swept'&&H.bowspritStiveIn&&!H.spritGear)say(v.id,'a bowsprit with no table','hull.stem swept, hull.bowspritStiveIn, and no hull.spritGear');
if(H.spritGear){
const IN=.0254,bad=(n,w)=>say(v.id,n,w),far=(a,b,t)=>!(Math.abs(a-b)<=t);
const pOf=o=>{for(let q=o;q;q=q.parent)if(q.userData&&q.userData.part)return q.userData.part;return null;};
const ptsOf=o=>{const a=o.geometry.attributes.position,M=new THREE.Matrix4().multiplyMatrices(invS,o.matrixWorld),out=[];for(let i=0;i<a.count;i++)out.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(M));return out;};
const part={},sprits=[],hearts=[],solid=[],side=[],tris=[],tacks=[];let knee=null;
g.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position)return;const p=pOf(o);if(!p)return;
const d=o.userData.spritPart;if(d)(part[d.kind]=part[d.kind]||[]).push({d,o,V:ptsOf(o)});
if(o.userData.spritFit==='heart')hearts.push(o);
if(p.key==='bowsprit')sprits.push(ptsOf(o));
if(o.userData.headPart&&o.userData.headPart.kind==='knee')knee=o;
if(p.key==='tack')tacks.push(...ptsOf(o));
if(o.userData.kind==='tri'&&p.key==='sail')tris.push(ptsOf(o));
if(p.key==='planking'||p.key==='wale')side.push(o);
if(/^(head|headCheek|planking|wale|hawse|cathead|rail|forecast|channel|figurehead)$/.test(p.key)&&!(o.userData.headPart&&o.userData.headPart.kind==='gammoning'))solid.push([o,p]);});
const st=Math.asin(16/36),X0=H.stem.fpX-14*IN,Y0=(35.75-18-4/12)*.3048+35*IN/2/ Math.cos(st);
const sOf=q=>-(q.x-X0)*Math.cos(st)+(q.y-Y0)*Math.sin(st),nOf=q=>(q.x-X0)*Math.sin(st)+(q.y-Y0)*Math.cos(st);
const span=(V,f)=>{let a=Infinity,b=-Infinity;for(const q of V){const k=f(q);if(k<a)a=k;if(k>b)b=k;}return[a,b];};
const T0=67.5*.3048,bed=.3*T0+6*IN,len=T0-bed,at=(s,n,z)=>new THREE.Vector3(X0-Math.cos(st)*s+Math.sin(st)*n,Y0+Math.sin(st)*s+Math.cos(st)*n,z||0);
const Rs=s=>{const P=[1,60/61,11/12,4/5,5/9],t=Math.max(0,Math.min(3.9999,s/ len*4)),i=Math.floor(t);return 35*IN/2*(P[i]+(P[i+1]-P[i])*(t-i));};
{const all=[].concat(...sprits),e=span(all,sOf);if(far(e[1],len,.05)||far(e[0],-bed,.05))bad('a bowsprit off its length',`from ${e[0].toFixed(2)} to ${e[1].toFixed(2)} m along its line from the stem's head; Steel's 67 ft 6 in is ${(-bed).toFixed(2)} to ${len.toFixed(2)}`);
for(const s of[0,len/4,len/2,len*3/4,len]){const r=Math.max(...all.filter(q=>Math.abs(sOf(q)-s)<.02).map(q=>Math.abs(q.z)),0);if(far(r,Rs(s),.02))bad('a bowsprit off its diameter',`${(2 * r / IN).toFixed(1)} in at ${s.toFixed(1)} m, Steel's ${(2 * Rs(s) / IN).toFixed(1)}`);}}
const need={jibBoom:1,saddle:1,cap:1,bee:2,spritsailYard:1,bobstay:2,shroud:4,guy:2,guyFall:2,martingale:1,martingaleStay:1,lift:2,standingLift:2};
for(const k of Object.keys(need))if((part[k]||[]).length!==need[k])bad("a piece of the bowsprit's gear missing",`${k}: ${(part[k] || []).length} drawn, ${need[k]} wanted`);
if(hearts.length!==12)bad("a piece of the bowsprit's gear missing",`${hearts.length} hearts, 12 wanted`);
for(const h of hearts){const b=new THREE.Box3().setFromBufferAttribute(h.geometry.attributes.position);if(far(b.max.x-b.min.x,14*IN,.02)){bad('a heart off its size',`${((b.max.x - b.min.x) / IN).toFixed(1)} in, the table's 14`);break;}}
if(Object.keys(need).every(k=>(part[k]||[]).length===need[k])){
const JB=part.jibBoom[0].V,e=span(JB,sOf),L=50.3333*.3048,mid=s=>{const V=JB.filter(q=>Math.abs(sOf(q)-s)<.35);return{n:(span(V,nOf)[0]+span(V,nOf)[1])/2,r:Math.max(...V.map(q=>Math.abs(q.z)))};};
if(far(e[1]-e[0],L,.05))bad('a jib-boom off its length',`${((e[1] - e[0]) / 0.3048).toFixed(2)} ft, Steel's 50 ft 4 in`);
if(far(e[0],len-L/3,.06))bad('a jib-boom off its place',`its heel is ${(len - e[0]).toFixed(2)} m within the bowsprit's end, a third of its length is ${(L / 3).toFixed(2)}`);
const a=mid(e[0]+.5),c=mid(len),z=mid(e[1]-.2);
if(far(a.r*2,14.5*IN,.02)||far(c.r*2,14.5*IN,.02))bad('a jib-boom off its diameter',`${(a.r * 2 / IN).toFixed(1)} and ${(c.r * 2 / IN).toFixed(1)} in, Steel's 14 1/2`);
if(far(z.r*2,14.5*IN*2/3,.02))bad('a jib-boom off its diameter',`${(z.r * 2 / IN).toFixed(1)} in at the end, Steel's two thirds of 14 1/2`);
if(far(a.n,z.n,.05))bad("a jib-boom off the bowsprit's line",`${a.n.toFixed(2)} over it at the heel and ${z.n.toFixed(2)} at the end`);
const rest=a.n-a.r-Rs(e[0]+.5);if(!(rest>-.02&&rest<.12))bad('a jib-boom with its heel on nothing',`${rest.toFixed(3)} m over the bowsprit`);
const sd=span(part.saddle[0].V,nOf);if(sd[1]<a.n-a.r-.01||sd[0]>Rs(e[0]+.3))bad('a jib-boom with its heel on nothing',`the saddle runs from ${sd[0].toFixed(2)} to ${sd[1].toFixed(2)} over the line`);
const cp=new THREE.Box3().setFromPoints(part.cap[0].V),xc=cp.getCenter(new THREE.Vector3()).x,onX=n=>{const s=(X0+Math.sin(st)*n-xc)/ Math.cos(st);return at(s,n);},tn=onX(0),jc=onX(c.n);if(!cp.containsPoint(tn)||!cp.containsPoint(jc)||cp.max.y<jc.y+c.r||cp.min.y>tn.y-Rs(len)*.8)bad('a bowsprit cap off its spars',`from y ${cp.min.y.toFixed(2)} to ${cp.max.y.toFixed(2)}; the boom passes at ${jc.y.toFixed(2)} and the bowsprit ends at ${tn.y.toFixed(2)}`);
if(far(cp.max.y-cp.min.y,5*14.5*IN,.03))bad('a bowsprit cap off its size',`${(cp.max.y - cp.min.y).toFixed(2)} m long, Steel's five diameters of the boom are ${(72.5 * IN).toFixed(2)}`);
for(const b of part.bee){const bs=span(b.V,sOf);if(far(bs[1]-bs[0],2.25*35*IN,.25))bad('a bee off its length',`${(bs[1] - bs[0]).toFixed(2)} m`);}
const Y=part.spritsailYard[0].V,yz=span(Y,q=>q.z),yb=new THREE.Box3().setFromPoints(Y),yc=yb.getCenter(new THREE.Vector3()),yr=(yb.max.x-yb.min.x)/2;
if(far(yz[1]-yz[0],62*.3048,.05)||far(yr*2,13*IN,.02))bad('a spritsail yard off its size',`${((yz[1] - yz[0]) / 0.3048).toFixed(1)} ft by ${(2 * yr / IN).toFixed(1)} in, Steel's 62 ft 0 in by 13`);
if(far(sOf(yc),len-T0/5,.15))bad('a spritsail yard off its place',`${(len - sOf(yc)).toFixed(2)} m within the end, a fifth of the bowsprit's length is ${(T0 / 5).toFixed(2)}`);
const under=-nOf(yc)-yr-Rs(sOf(yc));if(!(under>0&&under<.15))bad('a spritsail yard not slung under the bowsprit',`${under.toFixed(3)} m under it`);
const legs=o=>{const A=o.geometry.attributes.position,M=new THREE.Matrix4().multiplyMatrices(invS,o.matrixWorld),out=[];for(let k=0;k<A.count;k+=8)out.push([k,k+4].map(q=>{const m=new THREE.Vector3(),W=[];for(let j=q;j<q+4;j++){const w=new THREE.Vector3().fromBufferAttribute(A,j).applyMatrix4(M);W.push(w);m.add(w);}return{m:m.multiplyScalar(.25),c:W[0].distanceTo(W[1])*Math.PI/ IN};}));return out;};
const cast=(a,b,list,m0,m1)=>{const A=a.clone().applyMatrix4(g.matrixWorld),B=b.clone().applyMatrix4(g.matrixWorld),d=B.clone().sub(A),L=d.length();d.normalize();const rc=new THREE.Raycaster(A.addScaledVector(d,m0),d,0,L-m0-m1);for(const[o,p]of list){const s=o.material.side;o.material.side=THREE.DoubleSide;const h=rc.intersectObject(o,false);o.material.side=s;if(h.length)return[p.key,h[0].point.clone().applyMatrix4(invS)];}return null;};
const round=(k,c,want)=>{if(far(c,want,.06))bad("a rope of the bowsprit's off its size",`${k}: ${c.toFixed(2)} in round, the table's ${want}`);};
const clear=(k,a,b,m0,m1)=>{const h=cast(a,b,solid,m0,m1);if(h)bad("a rope of the bowsprit's through something solid",`${k}: ${h[0]} at [${h[1].toArray().map(q => q.toFixed(1))}]`);};
const atSprit=(k,p)=>{const hs=hearts.map(h=>new THREE.Vector3().setFromMatrixPosition(h.matrixWorld).applyMatrix4(invS)),s=sOf(p);if(!hs.some(h=>h.distanceTo(p)<.36))bad("a rope of the bowsprit's with no heart",k);if(!hs.some(h=>h.distanceTo(p)<1.6&&Math.hypot(nOf(h),h.z)<Rs(sOf(h))+.4))bad("a rope of the bowsprit's that does not reach it",`${k}: ends at ${s.toFixed(2)} m out`);};
const kb=knee?new THREE.Box3().setFromPoints(ptsOf(knee)):null;
for(const B of part.bobstay){const Q=legs(B.o);if(Q.length!==2)bad('a bobstay that is not double',`${Q.length} parts`);
for(const[p,q]of Q){round('bobstay',p.c,8);atSprit('bobstay',p.m);clear('bobstay',p.m,q.m,.05,.05);
const h=knee&&cast(q.m.clone().setZ(q.m.z<0?-1:1),q.m.clone().setZ(0),[[knee,{key:'knee'}]],0,0);if(!h||Math.abs(h[1].z-q.m.z)>.12)bad('a bobstay off the knee of the head',`its lower end is ${h ? Math.abs(h[1].z - q.m.z).toFixed(2) + " m off the knee's side" : 'not beside it'}`);}}
for(const B of part.shroud){const[p,q]=legs(B.o)[0];round('bowsprit shroud',p.c,8);atSprit('bowsprit shroud',p.m);clear('bowsprit shroud',p.m,q.m,.05,.12);
const h=cast(q.m.clone().setZ(q.m.z*2),q.m.clone().setZ(0),side.map(o=>[o,{key:'side'}]),0,0);if(!h||Math.abs(Math.abs(h[1].z)-Math.abs(q.m.z))>.12)bad('a bowsprit shroud with no bolt in the side',`its lower end is ${h ? Math.abs(Math.abs(h[1].z) - Math.abs(q.m.z)).toFixed(2) + ' m off it' : 'beside nothing'}`);
if(!(q.m.y>1.2&&q.m.y<1.95))bad('a bowsprit shroud off the bends',`its bolt is at y ${q.m.y.toFixed(2)}; the wale runs from 1.26 to 1.90`);}
const endOn=(k,p)=>{const s=sOf(p),d=Math.hypot(nOf(p)-a.n,p.z);if(far(s,e[1],1.2)||d>.35)bad("a rope that misses the jib-boom's end",`${k}: ${(e[1] - s).toFixed(2)} m within it, ${d.toFixed(2)} off its line`);};
for(const G of part.guy){const Q=legs(G.o);round('jib-boom guy',Q[0][0].c,4.5);endOn('jib-boom guy',Q[0][0].m);const t=Q[0][1].m,dy=Math.hypot(t.x-yc.x,t.y-yc.y);if(dy>.3||far(Math.abs(t.z),62*.3048/4,.4))bad('a jib-boom guy off the spritsail yard',`${dy.toFixed(2)} m off it, ${Math.abs(t.z).toFixed(2)} m out`);
const F=part.guyFall.find(f=>f.d.sgn===G.d.sgn),Z=F&&legs(F.o)[0][1].m;if(Z){const h=cast(Z.clone().setZ(Z.z*2),Z.clone().setZ(0),side.map(o=>[o,{key:'side'}]),0,0);if(!h||Math.abs(Math.abs(h[1].z)-Math.abs(Z.z))>.35)bad('a jib-boom guy made fast to nothing',`its tackle ends ${h ? Math.abs(Math.abs(h[1].z) - Math.abs(Z.z)).toFixed(2) + ' m off the side' : 'beside nothing'}`);clear('jib-boom guy',Q[Q.length-1][0].m,Z,.1,.15);}}
{const Q=legs(part.martingaleStay[0].o),M=new THREE.Box3().setFromPoints(part.martingale[0].V);endOn('martingale stay',Q[0][0].m);if(Q[0][1].m.distanceTo(new THREE.Vector3(M.getCenter(new THREE.Vector3()).x,M.min.y,0))>.2)bad("a martingale stay off the martingale's end",'');if(M.max.y<cp.min.y||M.min.x>cp.max.x||M.max.x<cp.min.x-.2)bad('a martingale off the cap',`its top at y ${M.max.y.toFixed(2)}, the cap from ${cp.min.y.toFixed(2)}`);clear('martingale stay',Q[1][0].m,Q[1][1].m,.05,.05);}
{const lo=tris.map(V=>V.reduce((m,q)=>q.x<m.x?q:m,V[0])).sort((p,q)=>p.x-q.x)[0];if(tris.length&&(far(sOf(lo),e[1],2.0)||far(nOf(lo),a.n,.6)))bad("a jib tacked off the jib-boom's end",`${(e[1] - sOf(lo)).toFixed(2)} m within it, ${(nOf(lo) - a.n).toFixed(2)} off its line`);}
const bk=[];let yard=null;g.traverse(o=>{if(!o.isMesh)return;if(o.userData.headPart&&o.userData.headPart.kind==='boomkin')bk.push(ptsOf(o));const p=pOf(o);if(p&&p.key==='yard'){const V=ptsOf(o),b=new THREE.Box3().setFromPoints(V);if(b.max.y<20&&b.max.x<-10)yard=Math.hypot(b.max.x-b.min.x,b.max.z-b.min.z)/2;}});
if(yard&&far(H.headTable.foreYardHalfM,yard,.25))bad("a boomkin off the fore yard's length",`half the yard is ${yard.toFixed(2)} m, the record has ${H.headTable.foreYardHalfM}`);
if(tacks.length)for(const V of bk){const t=V.reduce((m,q)=>q.x<m.x?q:m,V[0]),d=Math.min(...tacks.map(q=>q.distanceTo(t)));if(d>.8)bad('a fore tack that misses its boomkin',`${d.toFixed(2)} m from the ${sideOf(t.z)} boomkin's end`);}
}
}
if(!(H.build==='iron'||H.build==='steel')&&H.islands&&H.channels&&!H.standing)say(v.id,'a full-rigged ship with no stays recorded','hull.islands, hull.channels and no hull.standing');
if(H.standing){
const ST={'Fore stay':[0,18,'bowsprit'],'Fore preventer stay':[0,11.5,'bowsprit'],'Fore topmast stay':[0,8.5,'bees'],'Fore topmast preventer stay':[0,6.5,'bees'],'Fore topgallant stay':[0,4.5,'jibBoom'],
'Main stay':[1,19,'stem'],'Main preventer stay':[1,13,'mast'],'Main topmast stay':[1,8.5,'deck'],'Main topmast preventer stay':[1,6.5,'deck'],'Main topgallant stay':[1,4.5,'lead'],
'Mizen stay':[2,8.5,'deck'],'Mizen topmast stay':[2,5,'lead'],'Mizen topgallant stay':[2,null,'lead']};
const BS={'0topmast':[3,7],'0topgallant':[2,4],'1topmast':[3,7],'1topgallant':[2,4],'2topmast':[2,null],'2topgallant':[1,null]};
const pOf=o=>{for(let q=o;q;q=q.parent)if(q.userData&&q.userData.part)return q.userData.part;return null;};
const stays={},backs={},solid=[],decks=[],chans=[],rings=[],fitD=[];let sprit=null;
g.traverse(o=>{if(!o.isMesh)return;const p=pOf(o);if(!p)return;
if(o.userData.standingStay){stays[p.name]=o;return;}
if(o.userData.standingBackstays){backs[o.userData.standingBackstays.mi+o.userData.standingBackstays.from]=o;return;}
if(p.key==='stayFit'){if(o.geometry.type==='TorusGeometry')rings.push(o.position.clone());else if(o.userData.stayFit&&o.userData.stayFit.kind==='deadeye')fitD.push(o.position.clone());return;}
if(p.key==='bowsprit')sprit=o;
if(p.key==='channel'&&o.userData.channel)chans.push(o);
if(p.key==='deck'&&!/Waterplane|Gunwale|log/i.test(p.name||'')||(p.key==='forecast'&&o.userData.islandDeck))decks.push(o);
if(!/stay|shroud|sheet|brace$|braces|halyard|lift|tack|bowline|clew|bunt|fall|rope|coil|ratline|lanyard|jeer|tye|rigging|line|vang|pendant|tackle|guy|sail|parrel|reef|footrope|bowse/i.test(p.key))solid.push([o,p]);});
const cast=(a,b,list)=>{const A=a.clone().applyMatrix4(g.matrixWorld),B=b.clone().applyMatrix4(g.matrixWorld),d=B.clone().sub(A),L=d.length();const rc=new THREE.Raycaster(A,d.normalize(),0,L),out=[];
for(const[o,p]of list){const s=o.material.side;o.material.side=THREE.DoubleSide;for(const h of rc.intersectObject(o,false))out.push([p,o,h.point.clone().applyMatrix4(invS),h.distance*a.distanceTo(b)/ L]);o.material.side=s;}return out;};
const legs=o=>{const A=o.geometry.attributes.position,M=new THREE.Matrix4().multiplyMatrices(invS,o.matrixWorld),out=[];for(let k=0;k<A.count;k+=8){const c=[k,k+4].map(q=>{const m=new THREE.Vector3(),W=[];for(let j=q;j<q+4;j++){const w=new THREE.Vector3().fromBufferAttribute(A,j).applyMatrix4(M);W.push(w);m.add(w);}m.multiplyScalar(.25);return{m,hw:W[0].distanceTo(W[1])/2};});out.push(c);}return out;};
const pieceOf=(i,y)=>{const L=(segsOf[i]||[]).slice().sort((a,b)=>a.si-b.si);return L;};
const headOn=(what,i,from,m)=>{const L=pieceOf(i,m.y),a=axisAt(i,m.y),want={lower:0,topmast:1,topgallant:2}[from];
if(!a||Math.hypot(m.x-a.x,m.z)>rMax){say(v.id,'a stay off its masthead',`${what}: ${a ? Math.hypot(m.x - a.x, m.z).toFixed(2) + ' m from the axis' : 'no mast'} at ${m.y.toFixed(2)}`);return;}
const s=L[want];if(!s||m.y<s.headY-.40*(s.headY-s.footY)||m.y>s.headY+.01)say(v.id,'a stay on the wrong piece of its mast',`${what}: leaves at ${m.y.toFixed(2)}, the ${from} mast's head is ${s ? s.headY.toFixed(2) : 'not built'}`);};
for(const[n,[i,inch,where]]of Object.entries(ST)){
const o=stays[n];if(!o){say(v.id,'a recorded stay not built',n);continue;}
const U=o.userData.standingStay,L=legs(o),E=L[L.length-1][1].m,at=n;
const hw=L[0][0].hw;if(inch&&Math.abs(hw*2*Math.PI/.0254-inch)>.05)say(v.id,'a stay off its recorded size',`${n}: ${(hw * 2 * Math.PI / 0.0254).toFixed(2)} in round, Steel's ${inch}`);
headOn(n,i,U.from,L[0][0].m);
if(where==='bowsprit'||where==='mast'){const R=rings.map(r=>r.distanceTo(E)).sort((a,b)=>a-b)[0];if(!(R<2.6))say(v.id,'a stay made fast to nothing',`${n}: the nearest collar is ${R === undefined ? 'none' : R.toFixed(2) + ' m off'}`);
const end=L[0][0].m.clone().sub(E).normalize(),far=E.clone().addScaledVector(end,-2.6),hit=cast(E,far,solid).filter(h=>h[0].key===where||(where==='mast'&&h[0].key==='mast'))[0];if(!hit)say(v.id,'a stay that misses what it is made fast to',`${n}: the line of the stay does not meet the ${where}`);}
if(where==='jibBoom'){let d=Infinity,w=null;g.traverse(q=>{if(q.isMesh&&q.userData.spritPart&&q.userData.spritPart.kind==='jibBoom')w=q;});if(w){const A=w.geometry.attributes.position,M=new THREE.Matrix4().multiplyMatrices(invS,w.matrixWorld),t=new THREE.Vector3();let mx=Infinity;for(let k=0;k<A.count;k++){t.fromBufferAttribute(A,k).applyMatrix4(M);mx=Math.min(mx,t.x);d=Math.min(d,t.distanceTo(E));}if(E.x-mx>1.2)d=Infinity;}if(!(d<.6))say(v.id,'a stay made fast to nothing',`${n}: it does not reach the jib-boom's end`);}
if(where==='bees'&&sprit){const b=new THREE.Box3().setFromBufferAttribute(sprit.geometry.attributes.position).applyMatrix4(new THREE.Matrix4().multiplyMatrices(invS,sprit.matrixWorld));const t=(E.x-b.max.x)/(b.min.x-b.max.x),y=b.min.y+(b.max.y-b.min.y)*t;if(t<.9||t>1.01||Math.abs(E.y-y)>.45||Math.abs(E.z)>.35)say(v.id,'a stay made fast to nothing',`${n}: ends at ${t.toFixed(2)} of the bowsprit, ${(E.y - y).toFixed(2)} m over its line`);}
if(where==='deck'){const h=cast(E.clone().add(new THREE.Vector3(0,1.5,0)),E.clone().add(new THREE.Vector3(0,-1.5,0)),decks.map(d=>[d,{key:'deck'}])).sort((a,b)=>b[2].y-a[2].y)[0];if(!h||Math.abs(h[2].y-E.y)>.04)say(v.id,'a stay that does not end on the deck',`${n}: ${h ? (E.y - h[2].y).toFixed(3) + ' m over the deck' : 'no deck'}`);}
if(where==='deck'||where==='lead'){const B=L[0][1].m,a=axisAt(i-1,B.y);if(!a||B.x-a.x<.05||B.x-a.x>1.0||Math.abs(B.z)>.3)say(v.id,"a stay's lead off the mast ahead",`${n}: ${a ? (B.x - a.x).toFixed(2) + ' m abaft the axis' : 'no mast'} at ${B.y.toFixed(2)}`);
if(n==='Mizen stay'){const h=cast(B,B.clone().add(new THREE.Vector3(0,-8,0)),decks.map(d=>[d,{key:'deck'}])).sort((p,q)=>q[2].y-p[2].y)[0];if(!h||Math.abs(B.y-h[2].y-12*.3048)>.12)say(v.id,"a stay's lead off the mast ahead",`the mizen stay's collar stands ${h ? (B.y - h[2].y).toFixed(2) : '?'} m over the deck, Steel's twelve feet`);}}
if(where==='lead'){const a=axisAt(i-1,E.y);if(!a||E.x-a.x>1.0)say(v.id,'a stay made fast to nothing',`${n}: its lower end at x ${E.x.toFixed(2)}`);}
if(n==='Main preventer stay'){const M0=legs(stays['Main stay']||o),x=E.x+1,yOf=LL=>{const a=LL[0][0].m,b=LL[0][1].m;return a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x);};if(yOf(L)<yOf(M0)-.02&&stays['Main stay'])say(v.id,'a preventer stay under its stay',`${n}: ${yOf(L).toFixed(2)} against ${yOf(M0).toFixed(2)} at x ${x.toFixed(1)}`);}
L.forEach(([a,b],k)=>{for(const[p,m,pt,d]of cast(a.m,b.m,solid)){if(p.key==='mast'&&k===0&&d<1.2)continue;say(v.id,'a stay through something solid',`${n}: ${p.key} / ${p.name} at [${pt.toArray().map(q => q.toFixed(1))}]`);break;}});
}
for(const[k,[pairs,inch]]of Object.entries(BS)){
const o=backs[k],i=+k[0];if(!o){say(v.id,'recorded backstays not built',k);continue;}
const U=o.userData.standingBackstays,L=legs(o),hw=L[0][0].hw;if(U.list.length!==pairs*2)say(v.id,'backstays miscounted',`${k}: ${U.list.length}, ${pairs * 2} in the table`);
if(inch&&Math.abs(hw*2*Math.PI/.0254-inch)>.05)say(v.id,'a stay off its recorded size',`backstays ${k}: ${(hw * 2 * Math.PI / 0.0254).toFixed(2)} in round, Steel's ${inch}`);
const starts=L.filter(q=>q[0].m.y>q[1].m.y&&!L.some(w=>w!==q&&w[1].m.distanceTo(q[0].m)<1e-3));
for(const[a]of starts){headOn('backstay '+k,i,U.from,a.m.clone().setZ(0));if(Math.abs(a.m.z)>rMax)say(v.id,'a stay off its masthead',`backstay ${k}: ${a.m.z.toFixed(2)} m out`);}
const C=chans.filter(c=>c.userData.mast===i),ax=axisAt(i,(segsOf[i]||[{}])[0].footY+2);
const A=o.geometry.attributes.position;if(fitD.length<4)say(v.id,'backstays with no deadeyes',k);
for(const b of U.list){const lo=new THREE.Vector3(...b.lo);if(!fitD.some(d=>d.distanceTo(lo)<.01)){say(v.id,'backstays with no deadeyes',`${k}: none at [${b.lo}]`);break;}
if(ax&&lo.x<ax.x+.5)say(v.id,'a backstay not abaft its mast',`${k}: x ${lo.x.toFixed(2)}`);
const h=cast(lo.clone().add(new THREE.Vector3(0,.5,0)),lo.clone().add(new THREE.Vector3(0,-.6,0)),C.map(c=>[c,{key:'channel'}])).sort((p,q)=>q[2].y-p[2].y)[0];
if(!h||Math.abs(lo.y-b.rd-h[2].y)>.06){say(v.id,'a backstay off its channel',`${k}: ${h ? (lo.y - b.rd - h[2].y).toFixed(3) + ' m over it' : 'no channel under it'} at x ${lo.x.toFixed(2)}`);break;}
if(new THREE.Vector3(...b.pts[b.pts.length-1]).distanceTo(lo)>3*b.rd+.4){say(v.id,'a backstay off its deadeyes',`${k}: its foot is ${new THREE.Vector3(...b.pts[b.pts.length - 1]).distanceTo(lo).toFixed(2)} m from its lower deadeye`);break;}
if(!L.some(q=>q[1].m.distanceTo(new THREE.Vector3(...b.pts[b.pts.length-1]))<.01)){say(v.id,'a backstay made fast to nothing',`${k}: no rope ends at [${b.pts[b.pts.length - 1]}]`);break;}}
for(const[a,b]of L){const bad=cast(a.m,b.m,solid).filter(h=>!/^(mast|rail|roundhouse|block|bulwarkStanchion|forecast|planking|deadeye)$/.test(h[0].key))[0];if(bad){say(v.id,'a stay through something solid',`backstay ${k}: ${bad[0].key} / ${bad[0].name} at [${bad[2].toArray().map(q => q.toFixed(1))}]`);break;}}
}
}
}
if(!(H.build==='iron'||H.build==='steel')&&H.islands&&!H.mastBitts)say(v.id,'a ship with raised decks and no bitts recorded','hull.islands and no hull.mastBitts');
if(H.mastBitts){
g.updateMatrixWorld(true);
const ftB=(f,i)=>(f+i/12)*.3048,STEEL={0:{sq:ftB(1,0),head:ftB(3,10),cb:ftB(0,9),cd:ftB(0,7)},1:{sq:ftB(1,1),cb:ftB(0,10),cd:ftB(0,8.5),top:ftB(1,10),ends:ftB(2,0)}};
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),pB=o=>{for(let q=o;q;q=q.parent)if(q.userData&&q.userData.part)return q.userData.part;return null;};
const boxes=o=>{const A=o.geometry.attributes.position,I=o.geometry.index,out=[],V=new THREE.Vector3(),M=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);
for(let k=0;k<I.count;k+=36){const b=new THREE.Box3();for(let j=k;j<k+36;j++)b.expandByPoint(V.fromBufferAttribute(A,I.getX(j)).applyMatrix4(M));out.push(b);}return out;};
const decks=[],solid=[],RPb=/stay|shroud|sheet|brace$|braces|halyard|lift|tack|bowline|clew|bunt|fall|rope|coil|ratline|lanyard|jeer|tye|rigging|line|vang|pendant|tackle|guy|sail/i;
const timber=[],pinM=[],scut=[],gear=[],mastM=[];
g.traverse(o=>{if(!o.isMesh)return;const p=pB(o);if(!p)return;
if(p.key==='mastBitts'){(p.name==='Bitt pins'?pinM:timber).push(o);return;}
if(p.key==='mastScuttle'){if(o.name==='hatch-void')scut.push(new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld)));return;}
if(p.key==='deck'&&!/Waterplane|Gunwale|log/i.test(p.name||'')||(p.key==='forecast'&&o.userData.islandDeck)){decks.push(o);return;}
if(p.key==='mast')mastM.push(o);
for(const b of(o.userData.belays||[]))gear.push(b);
if(!/^(deck|frames|planking|forecast|waterway|bulwarkStanchion|yard|boom|gaff)$/.test(p.key)&&!RPb.test(p.key))solid.push([o,p]);});
const down=new THREE.Vector3(0,-1,0).transformDirection(g.matrixWorld);
const deckUnder=(x,y,z)=>{const rc=new THREE.Raycaster(new THREE.Vector3(x,y,z).applyMatrix4(g.matrixWorld),down);const sc=new THREE.Vector3().setFromMatrixScale(g.matrixWorld).y;
const old=decks.map(o=>o.material.side);decks.forEach(o=>{o.material.side=THREE.DoubleSide;});const h=rc.intersectObjects(decks,false)[0];decks.forEach((o,k)=>{o.material.side=old[k];});return h?y-h.distance/ sc:null;};
for(const key of Object.keys(H.mastBitts.masts)){
const i=+key,F=STEEL[i],at=`mast ${i}`,T=timber.filter(o=>o.userData.mastBitts&&o.userData.mastBitts.mast===i);
if(!F){say(v.id,'bitts with no figures to read them against',at);continue;}
if(T.length!==1){say(v.id,'recorded bitts not built',`${at}: ${T.length} meshes`);continue;}
const B=boxes(T[0]),dx=b=>b.max.x-b.min.x,dy=b=>b.max.y-b.min.y,dz=b=>b.max.z-b.min.z;
const posts=B.filter(b=>dy(b)>.6),cross=B.filter(b=>dy(b)<=.6),near=(a,b,t,what)=>{if(Math.abs(a-b)>t)say(v.id,'bitts off their figure',`${at}: ${what} ${a.toFixed(3)} m against ${b.toFixed(3)}`);};
if(posts.length!==4||cross.length!==2){say(v.id,'bitts short of a timber',`${at}: ${posts.length} posts and ${cross.length} cross-pieces, 4 and 2 wanted`);continue;}
const mid=(cross[0].max.x+cross[1].min.x)/2;let mx0=1e9,mx1=-1e9;
for(const o of mastM){const b=new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));if(b.min.y<cross[0].max.y+.5&&b.max.y>cross[0].max.y+8&&Math.abs(b.min.x+.4-mid)<2.5){
const A=o.geometry.attributes.position,V=new THREE.Vector3(),M=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);let lo=1e9;for(let k=0;k<A.count;k++)lo=Math.min(lo,V.fromBufferAttribute(A,k).applyMatrix4(M).y);
for(let k=0;k<A.count;k++){V.fromBufferAttribute(A,k).applyMatrix4(M);if(V.y<lo+.4){mx0=Math.min(mx0,V.x);mx1=Math.max(mx1,V.x);}}}}
if(mx1<mx0){say(v.id,'bitts round no mast',at);continue;}
for(const sg of[-1,1]){
const P=posts.filter(b=>sg<0?b.max.x<mx0:b.min.x>mx1-.35),where=sg<0?'fore':'after';
if(P.length!==2||Math.abs(P[0].min.x-P[1].min.x)>.01||Math.abs(P[0].min.z+P[1].max.z)>.01){say(v.id,'a pair of bitts out of place',`${at}: ${P.length} posts stand ${where} of the mast (its foot spans x ${mx0.toFixed(2)} to ${mx1.toFixed(2)}), or the two are not level and equal`);continue;}
const X=cross.filter(b=>sg<0?b.min.x<P[0].min.x:b.max.x>P[0].max.x)[0];
if(!X||(sg<0?X.max.x>P[0].max.x-.05:X.min.x<P[0].min.x+.05)){say(v.id,'a cross-piece on the wrong side',`${at}, the ${where} pair`);continue;}
for(const b of P){near(dx(b),F.sq,.003,'post fore and aft');near(dz(b),F.sq,.003,'post athwart');}
near(dx(X),F.cb,.003,'cross-piece broad');near(dy(X),F.cd,.003,'cross-piece deep');
const zc=P.map(b=>(b.min.z+b.max.z)/2),d=deckUnder((P[0].min.x+P[0].max.x)/2,X.max.y,zc[0]);
if(d===null){say(v.id,'bitts with no deck under them',`${at}, the ${where} pair`);continue;}
if(Math.min(...P.map(b=>b.min.y))>d+.001)say(v.id,'bitts off the deck',`${at}, the ${where} pair: the feet ${(Math.min(...P.map(b => b.min.y)) - d).toFixed(3)} m over it`);
near(X.max.y-d,F.top||H.mastBitts.masts[key].crossTopM,.05,'cross-piece over the deck');
if(F.ends)near(X.max.z-Math.max(P[0].max.z,P[1].max.z),F.ends,.005,'cross-piece ends without the bitts');
if(F.head)near(P[0].max.y-d,F.head,.05,'heads over the deck');
else{const up=deckUnder((P[0].min.x+P[0].max.x)/2,P[0].max.y+3,zc[0]);if(up===null||P[0].max.y>up||P[0].max.y<up-.4)say(v.id,'bitts not let into the deck over them',`${at}, the ${where} pair: heads at ${P[0].max.y.toFixed(2)}, the deck over them at ${up === null ? 'none' : up.toFixed(2)}`);}
}
for(const[o,p]of solid){const bb=new THREE.Box3().setFromObject(o);const A=o.geometry.attributes.position,I=o.geometry.index,N=I?I.count:A.count,tri=new THREE.Triangle(),V3=[0,1,2].map(()=>new THREE.Vector3());let hit=0;
for(const b0 of B){const c=b0.clone().expandByScalar(-.004),w=c.clone().applyMatrix4(g.matrixWorld);if(!bb.intersectsBox(w))continue;
for(let k=0;k<N&&!hit;k+=3){for(let j=0;j<3;j++)V3[j].fromBufferAttribute(A,I?I.getX(k+j):k+j).applyMatrix4(o.matrixWorld).applyMatrix4(inv);if(c.intersectsTriangle(tri.set(...V3)))hit=1;}}
if(hit)say(v.id,'something standing in the bitts',`${at}: ${p.key} / ${p.name}`);}
const pins=[].concat(...pinM.filter(o=>o.userData.mastBitts&&o.userData.mastBitts.mast===i).map(o=>o.userData.pins||[]));
for(const p of pins)if(!cross.some(b=>p[0]>b.min.x&&p[0]<b.max.x&&p[2]>b.min.z&&p[2]<b.max.z&&p[1]>b.min.y&&p[1]<b.max.y)){say(v.id,'a bitt pin in no cross-piece',`${at}: [${p}]`);break;}
const want=gear.filter(b=>b.mast===i&&(b.part==='jeers'||(b.part==='clewline'&&!(b.tier>0))));
if(pins.length&&want.length<(i<2?4:0))say(v.id,'jeers or clew garnets belayed nowhere',`${at}: ${want.length} of 4`);
for(const b of want)if(!pins.some(p=>Math.hypot(p[0]-b.pin[0],p[1]-b.pin[1],p[2]-b.pin[2])<.05))say(v.id,'heavy gear made fast off the bitts',`${at}: the ${b.side} ${b.part} at [${b.pin}]`);
}
for(const b of gear)if(b.lead==='through the deck'){
if(!b.thru||!scut.some(q=>b.thru[0]>q.min.x&&b.thru[0]<q.max.x&&b.thru[2]>q.min.z&&b.thru[2]<q.max.z&&Math.abs(b.thru[1]-q.max.y)<.15))say(v.id,'a fall through the planks',`the ${b.side} ${b.part} of mast ${b.mast} at [${b.thru}]`);
}else if(b.pin&&b.from&&b.foot==='bitts'&&b.yDeck!==undefined)say(v.id,'a fall through the planks',`the ${b.side} ${b.part} of mast ${b.mast} records no scuttle`);
}
if(!(H.build==='iron'||H.build==='steel')&&H.islands&&SHIPS_HULL.hullSurface&&part.forecast){
if(!H.deckWorks)say(v.id,'raised decks with no furniture recorded','hull.islands and no hull.deckWorks');
else{
g.updateMatrixWorld(true);
const ft=(f,i)=>(f+i/12)*.3048,inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),M=new THREE.Matrix4(),V=new THREE.Vector3(),HSd=SHIPS_HULL.hullSurface(H);
const RPd=/stay|shroud|sheet|brace$|braces|halyard|lift|tack|bowline|clew|bunt|fall|rope|coil|ratline|lanyard|jeer|tye|rigging|line|vang|pendant|tackle|guy/i,KEY=/^(breastwork|belfry|deckWay|deckGrating|braceBitts|galleyFunnel)$/;
const pOf=o=>{for(let q=o;q;q=q.parent)if(q.userData&&q.userData.part)return q.userData.part;return null;};
const works=[],solid=[],decks=[],walls=[];
g.traverse(o=>{if(!o.isMesh)return;const p=pOf(o);if(!p)return;if(KEY.test(p.key)){works.push([o,p]);return;}
if(p.key==='forecast'){(o.userData.islandDeck?decks:walls).push(o);return;}
if(!/^(deck|frames|bulwarkStanchion|planking|sail|yard|boom|gaff|waterway)$/.test(p.key)&&!RPd.test(p.key))solid.push([o,p]);});
const hb=o=>{M.multiplyMatrices(inv,o.matrixWorld);return new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(M);};
const get=(name,mesh)=>works.filter(([o,p])=>p.name===name&&o.name===mesh).map(([o])=>o);
const down=new THREE.Vector3(0,-1,0).transformDirection(g.matrixWorld);
const dY=(x,z)=>{const h=new THREE.Raycaster(new THREE.Vector3(x,30,z).applyMatrix4(g.matrixWorld),down).intersectObjects(decks,false);return h.length?h[0].point.clone().applyMatrix4(inv).y:null;};
const near=(what,got,want,tol)=>{if(got===null||!(Math.abs(got-want)<=tol))say(v.id,'a deck work off its recorded size',`${what}: ${got === null ? 'not read' : got.toFixed(3)} m, Steel's ${want.toFixed(3)}`);};
const one=(name,mesh,f,n)=>{const m=get(name,mesh);if(m.length<(n||1)){say(v.id,'a recorded deck work not built',`${name}/${mesh}: ${m.length}`);return;}m.forEach(o=>f(hb(o),o));};
const P=ft(0,3);
for(const[n,sg,rtop,sided]of[['Quarterdeck',1,ft(3,6)-P,ft(1,3)],['Forecastle',-1,ft(1,10)-P,ft(1,2)]]){
one(n+' breast rail','breast-rail',(b,o)=>{const y=dY((b.min.x+b.max.x)/2,0);near(n+' breast rail over the deck',y===null?null:b.max.y-y,rtop,.02);
if(y!==null&&b.min.y>y+.01)say(v.id,'a deck work off its deck',n+' breast rail');
const e=HSd.islandOf?H.islands.list.find(i=>i.name===n).u[sg>0?0:1]:null,hw=Math.abs(SHIPS_HULL.surfacePoint(H,HSd,e,1)[2]);
if(b.max.z<hw-.35||b.max.z>hw||b.min.z>-hw+.35)say(v.id,'a breast rail that does not cross its deck',`${n}: z ${b.min.z.toFixed(2)}..${b.max.z.toFixed(2)}, the side at ${hw.toFixed(2)}`);
let over=0;for(const w of walls){M.multiplyMatrices(inv,w.matrixWorld);const A=w.geometry.attributes.position,I=w.geometry.index;for(let i=0;i<I.count;i+=3){const q=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(A,I.getX(i+j)).applyMatrix4(M));
if(q.some(p=>p.z>1)&&q.some(p=>p.z<-1)&&q.every(p=>Math.abs(p.x-b.min.x)<1.5)&&Math.max(...q.map(p=>p.y))>y+.05)over++;}}
if(over)say(v.id,'a wall where the breast rail stands',`${n}: ${over} triangles over the deck's edge`);});
one(n+' breast rail','breast-beam',b=>{near(n+' breast beam sided',b.max.x-b.min.x-.02,sided,.03);const y=dY((b.min.x+b.max.x)/2,0);near(n+' breast beam under the deck',y===null?null:y-b.min.y,ft(1,4),.02);});
}
one('Belfry','belfry-frame',b=>{const y=dY((b.min.x+b.max.x)/2,0);near('the belfry over the deck',y===null?null:b.max.y-y,ft(2,10)-P+ft(0,6),.02);near('the belfry across',b.max.z-b.min.z-.12,ft(3,1),.02);});
one('Belfry','bell',b=>{const y=dY((b.min.x+b.max.x)/2,0);if(y===null||b.min.y<y+.15||b.max.y>y+ft(2,7))say(v.id,'a bell out of its frame','');});
const size=(n,l,w,c)=>one(n,'hatch-void',b=>{if(l)near(n+' fore and aft',b.max.x-b.min.x,l,.02);near(n+' across',b.max.z-b.min.z,w,.02);})||one(n,'hatch-coaming',b=>{
const x=(b.min.x+b.max.x)/2,y=[b.min.x,b.max.x].map(X=>dY(X,0));near(n+' coaming over the deck',y.includes(null)?null:b.max.y-Math.max(...y),c,.035);
for(const X of[b.min.x+.01,b.max.x-.01])for(const z of[b.min.z,0,b.max.z]){const q=dY(X,z);if(q===null||b.min.y>q)say(v.id,'a deck work off its deck',n+' coaming at x '+X.toFixed(2));}});
size('Quarterdeck ladderway',ft(3,0),ft(5,2),ft(0,4));size('Forecastle ladderway',ft(2,0),ft(5,7),ft(0,3));size('Steam gratings',ft(50,0)/12-ft(0,9.5),ft(5,7),ft(0,3));size('Quarterdeck gratings',ft(90,0)/25-ft(0,10),ft(5,0),ft(0,4));
one('Quarterdeck ladderway','way-rail',b=>{const y=dY((b.min.x+b.max.x)/2,0);near('the ladderway newels over the deck',y===null?null:b.max.y-y,ft(3,6),.04);});
one('Galley funnel','funnel-coaming',b=>{const x=(b.min.x+b.max.x)/2;near("the funnel coaming's top over the upper deck",b.max.y-HSd.deck(x/ H.lwl+.5),ft(7,9),.06);near('the funnel coaming across',b.max.z-b.min.z,ft(3,3),.02);});
one('Brace bitts','brace-bitts',(b,o)=>{const y=dY((b.min.x+b.max.x)/2,0);near('the brace bitts over the deck',y===null?null:b.max.y-y,ft(3,9),.02);
const ms=H.masts.map(m=>(m.at-.5)*H.lwl+HSd.rake(m.at)).sort((a,c)=>a-c);if(!(b.min.x>ms[1]+.3&&b.max.x<ms[1]+3))say(v.id,'brace bitts not abaft the main mast','');});
const pieces=[];for(const[o,p]of works){M.multiplyMatrices(inv,o.matrixWorld);if(!/^(breast|belfry-frame|belfry-iron|way-rail|funnel|brace)/.test(o.name)){pieces.push([hb(o),p,o]);continue;}
const A=o.geometry.attributes.position,I=o.geometry.index;for(let i=0;i<I.count;i+=36){const b=new THREE.Box3();for(let k=i;k<i+36;k++)b.expandByPoint(V.fromBufferAttribute(A,I.getX(k)).applyMatrix4(M));pieces.push([b,p,o]);}}
const bad={},T=new THREE.Triangle(),q3=[0,1,2].map(()=>new THREE.Vector3());
for(const[o,p]of solid){const bb=hb(o),A=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:A.count;
for(const[b0,pw]of pieces){const b=b0.clone().expandByScalar(-.004);if(!bb.intersectsBox(b))continue;M.multiplyMatrices(inv,o.matrixWorld);
for(let i=0;i<n;i+=3){for(let j=0;j<3;j++)q3[j].fromBufferAttribute(A,I?I.getX(i+j):i+j).applyMatrix4(M);T.set(q3[0],q3[1],q3[2]);if(b.intersectsTriangle(T)){bad[`${pw.name} and ${p.key}/${p.name}`]=1;break;}}}}
for(let i=0;i<pieces.length;i++)for(let j=0;j<i;j++)if((pieces[i][1].name!==pieces[j][1].name||(/^hatch-coaming/.test(pieces[i][2].name)&&pieces[i][2].name===pieces[j][2].name))&&pieces[i][0].clone().expandByScalar(-.012).intersectsBox(pieces[j][0]))bad[`${pieces[i][1].name} and ${pieces[j][1].name}`]=1;
for(const k of Object.keys(bad))say(v.id,'a part standing in a deck work',k);
}
}
if(H.sheerTable&&!H.bodies)say(v.id,'a tabled hull without its bodies','hull.sheerTable is recorded and hull.bodies is not');
if(H.bodies){
const A=[[5.5,27.0833,27.5,12.5,38,16.2708,40.1667,16.2708],[11,25.4583,26.1875,17.4375,37.5417,17.6875,39.7083,17.6875],[16.5,24.2708,25.25,20.2708,37.1667,18.7083,39.3333,18.625],
[27.5,22.6458,24,23,36.5417,19.9167,38.7083,19.6667],[38.5,21.7292,23.4583,23.8958,36.0625,20.4583,38.2292,20.125],[49.5,21.3333,23.3542,24,35.6667,20.6667,37.8333,20.25],
[66,21.25,23.3333,24,35.3333,20.6667],[82,21.25,23.3333,24,35.3333,20.6667],[94.3333,21.25,23.3542,23.9583,35.5417,20.6667,38.5417,19.875],[105.3333,21.2917,23.4167,23.9167,35.8125,20.5417,39.3125,19.75],
[116.3333,21.4167,23.5,23.7292,36.1875,20.3542,39.6875,19.5833],[127.3333,21.7292,23.7083,23.25,36.7292,19.9375,40.2292,19.25],[138.3333,22.3333,24.0417,22.5,37.3958,19.1667,42.0625,18.5],
[149.3333,23.25,24.625,21.4167,38.1875,18.0417,42.8542,17.25],[160.3333,24.6042,25.5,19.9167,39.125,16.625,43.7917,15.75],[165.8333,25.4583,26.0833,18.8958,39.6667,15.7917,44.3333,14.9167],
[171.3333,26.4583,26.7708,17.625,40.2292,14.8958,44.8958,14.1667]];
const D=[[16.5,9.7917,4.9167],[27.5,13,6.875],[38.5,15.2292,7.6458],[66,17.5,8.1458],[105.3333,16.6875,8.0208],[127.3333,14.6875,7.2708],[149.3333,10.2917,5.2083],[160.3333,7.0417,3.5625]];
const FT=.3048,LP=175.5,WLF=18+4/12,HSb=SHIPS_HULL.hullSurface(H),Yb=h=>h>=WLF?(h-WLF)*FT:H.draught*(h/ WLF-1);
g.updateMatrixWorld(true);
const ib=new THREE.Matrix4().copy(g.matrixWorld).invert(),vb=new THREE.Vector3(),cols=new Map();
g.traverse(o=>{const p=tagOf(o);if(!o.isMesh||!p||p.key!=='planking'||!o.geometry.attributes.uv)return;
const M=new THREE.Matrix4().multiplyMatrices(ib,o.matrixWorld),a=o.geometry.attributes.position,uv=o.geometry.attributes.uv;
for(let i=0;i<a.count;i++){const k=uv.getX(i).toFixed(6);vb.fromBufferAttribute(a,i).applyMatrix4(M);if(vb.z<-.001)continue;if(!cols.has(k))cols.set(k,[]);cols.get(k).push([vb.y,Math.abs(vb.z)]);}});
const ks=[...cols.entries()].filter(([,c])=>c.length>20).map(([k,c])=>({u:+k,c:c.sort((a,b)=>a[0]-b[0])})).sort((a,b)=>a.u-b.u);
const inCol=(c,y)=>{let i=0;while(i<c.length-2&&c[i+1][0]<y)i++;const t=(y-c[i][0])/ Math.max(1e-6,c[i+1][0]-c[i][0]);return c[i][1]+(c[i+1][1]-c[i][1])*t;};
const meshHalf=(u,y)=>{let i=0;while(i<ks.length-2&&ks[i+1].u<u)i++;const t=(u-ks[i].u)/ Math.max(1e-9,ks[i+1].u-ks[i].u);return inCol(ks[i].c,y)*(1-t)+inCol(ks[i+1].c,y)*t;};
if(ks.length<50)say(v.id,'the planking has no stations to read',`${ks.length}`);
else{
const chk=(what,st,h,want,tol)=>{const y=Yb(h),u=st/ LP;if(y>HSb.sheer(u))return;const got=meshHalf(u,y);if(Math.abs(got-want*FT)>tol)
say(v.id,'a half-breadth off the table of bodies',`${what}, ${st} ft abaft the foremost perpendicular: ${got.toFixed(3)} m, the table ${(want * FT).toFixed(3)}`);};
for(const r of A){chk('the lower height of breadth',r[0],r[1],r[3],.05);chk('the upper height of breadth',r[0],r[2],r[3],.05);chk('the top-timber line',r[0],r[4],r[5],.05);}
for(const r of D)for(const[w,hu,b,l]of[['the third diagonal',13+8.75/12,13+.5/12,r[1]],['the first diagonal',7+8/12,3+10/12,r[2]]]){const n=Math.hypot(hu,b);if(hu-hu*l/ n>1)chk(w,r[0],hu-hu*l/ n,b*l/ n,.12);}
const post=meshHalf(1,.02);if(post>.5)say(v.id,'the stern open under the wing transom',`${post.toFixed(2)} m off the middle line at the waterline`);
}
const T=A.filter(r=>r.length>6).concat([]);
const uAtX=x=>{let a=0,b=1;for(let i=0;i<40;i++){const m=(a+b)/2;if((m-.5)*H.lwl+HSb.rake(m)<x)a=m;else b=m;}return(a+b)/2;};
let worst=0,wx=0;
g.traverse(o=>{const p=tagOf(o);if(!o.isMesh||!p||p.key!=='forecast'||!(o.material&&o.material.uniforms&&o.material.uniforms.uQPN))return;
const M=new THREE.Matrix4().multiplyMatrices(ib,o.matrixWorld),a=o.geometry.attributes.position;
for(let i=0;i<a.count;i++){vb.fromBufferAttribute(a,i).applyMatrix4(M);const u=uAtX(vb.x),f=u*LP;if(vb.y<HSb.sheer(u)+.8||f<T[0][0]||f>T[T.length-1][0])continue;
let k=0;while(k<T.length-2&&T[k+1][0]<f)k++;const t=(f-T[k][0])/(T[k+1][0]-T[k][0]);
const at=r=>{const h=vb.y/ FT+WLF;return r[5]+(r[7]-r[5])*(h-r[4])/(r[6]-r[4]);};
if(T[k+1][0]-T[k][0]>12)continue;
const want=(at(T[k])*(1-t)+at(T[k+1])*t)*FT,d=Math.abs(Math.abs(vb.z)-want);if(d>worst){worst=d;wx=vb.x;}}});
if(worst>.10)say(v.id,"a raised deck's side off the table's topside",`${worst.toFixed(2)} m at x ${wx.toFixed(1)}`);
}
if(H.channels){
const SH=[],TR=[],keys=new Set(['rail','forecast','roundhouse','bulwarkStanchion','pinRail','islandGun']);
g.updateMatrixWorld(true);
const is=new THREE.Matrix4().copy(g.matrixWorld).invert();
g.traverse(o=>{const p=tagOf(o);if(!o.isMesh||!p)return;
if(p.key==='shroud'&&o.userData.segs&&o.userData.mast!=null)o.userData.segs.forEach((q,i)=>SH.push({n:`mast ${o.userData.mast}, shroud ${i}`,a:new THREE.Vector3(...q[0]),b:new THREE.Vector3(...q[1])}));
else if(keys.has(p.key)){const M=new THREE.Matrix4().multiplyMatrices(is,o.matrixWorld),a=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:a.count;
for(let i=0;i+2<n;i+=3)TR.push({k:p.name||p.key,t:[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(a,I?I.getX(i+j):i+j).applyMatrix4(M))});}});
const bad={},ray=new THREE.Ray(),hit=new THREE.Vector3();
for(const s of SH){const d=s.b.clone().sub(s.a),len=d.length();d.normalize();ray.set(s.a,d);
const bx=new THREE.Box3().setFromPoints([s.a,s.b]);
for(const q of TR){if(Math.max(q.t[0].y,q.t[1].y,q.t[2].y)<bx.min.y||Math.min(q.t[0].x,q.t[1].x,q.t[2].x)>bx.max.x||Math.max(q.t[0].x,q.t[1].x,q.t[2].x)<bx.min.x)continue;
if(ray.intersectTriangle(q.t[0],q.t[1],q.t[2],false,hit)&&hit.distanceTo(s.a)<len)(bad[q.k]=bad[q.k]||new Set()).add(s.n);}}
for(const[k,w]of Object.entries(bad))say(v.id,'a shroud through the side',`${k}: ${w.size} of ${SH.length} lower shrouds, the first ${[...w][0]}`);
if(!SH.length)say(v.id,'no lower shrouds to read on recorded channels','');
}
{
const HSs=SHIPS_HULL.hullSurface(H),memo={};
const atY=y=>{const k=y.toFixed(2);if(memo[k])return memo[k];
let a=0,b=1;if(SHIPS_HULL.surfacePoint(H,HSs,1,1.0)[1]<=y)a=b=1;
for(let i=0;i<26&&a<b;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSs,1,m)[1]<y)a=m;else b=m;}
const p=SHIPS_HULL.surfacePoint(H,HSs,1,(a+b)/2);return(memo[k]=[p[0],a===b&&H.bodies?SHIPS_HULL.sideOver(H,HSs,1,y):Math.abs(p[2])]);};
g.updateMatrixWorld(true);
const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),M=new THREE.Matrix4(),q=new THREE.Vector3();
const bad={};
g.traverse(o=>{if(!o.isMesh)return;let key=null;
for(let pp=o;pp&&!key;pp=pp.parent)key=pp.userData&&pp.userData.part&&pp.userData.part.key;
if(key!=='sternlight'&&key!=='gallery'&&!(key==='transom'&&o.geometry.type==='CylinderGeometry'))return;
M.multiplyMatrices(inv,o.matrixWorld);const a=o.geometry.attributes.position;
let worst=0,inside=0,near=1e9;
for(let j=0;j<a.count;j++){q.fromBufferAttribute(a,j).applyMatrix4(M);const[xf,hf]=atY(q.y),d=q.x-xf;
if(key==='gallery'){if(d<-.05&&Math.abs(q.z)<hf-.05)inside++;near=Math.min(near,Math.hypot(d,Math.abs(q.z)-hf));}
else{const fwd=key==='transom'?.12:.05;
worst=Math.max(worst,d>.35?d-.35:d<-fwd?-fwd-d:0);}}
if(key==='gallery'){
if(inside)bad['gallery: '+inside+' vertices inside the stern']=(bad['gallery: '+inside+' vertices inside the stern']||0)+1;
if(a.count>40&&near>.08)bad['gallery drum '+near.toFixed(2)+' m off the corner']=1;
}else if(worst>0){const k=key+' off the face by '+worst.toFixed(2)+' m';bad[k]=(bad[k]||0)+1;}});
for(const[k,n]of Object.entries(bad))say(v.id,'stern furniture off the raked face',`${k} (${n} mesh(es))`);
}
if(H.quarterGallery){
g.updateMatrixWorld(true);
const invG=new THREE.Matrix4().copy(g.matrixWorld).invert(),Mg=new THREE.Matrix4(),q=new THREE.Vector3();
const HSg=SHIPS_HULL.hullSurface(H);
const cornerX=y=>{let a=0,b=1;if(SHIPS_HULL.surfacePoint(H,HSg,1,1.0)[1]<=y)return SHIPS_HULL.surfacePoint(H,HSg,1,1.0)[0];
for(let i=0;i<26;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSg,1,m)[1]<y)a=m;else b=m;}
return SHIPS_HULL.surfacePoint(H,HSg,1,(a+b)/2)[0];};
let rd=null;const bodies=[],lights=[],sashes=[];
g.traverse(o=>{if(!o.isMesh)return;let key=null;
for(let pp=o;pp&&!key;pp=pp.parent)key=pp.userData&&pp.userData.part&&pp.userData.part.key;
if(key==='gallery'){
if(o.userData.quarterGallery){rd=o.userData.quarterGallery;bodies.push(o);}
else if(o.geometry.attributes.position.count>40)say(v.id,'a recorded gallery drawn as the class drum',`a ${o.geometry.attributes.position.count}-vertex gallery mesh with no record`);
if(o.parent&&o.parent.userData.galleryLight&&o.material&&o.material.metalness>=.3)lights.push(o);
}
if(key==='sternlight'&&o.geometry.type==='ExtrudeGeometry')sashes.push(o);});
if(!rd)say(v.id,'a recorded quarter gallery not drawn','no gallery mesh carries userData.quarterGallery');
else{
if(H.quarterGallery.registerOn==='waterline'){
const W=H.sheerTable&&H.sheerTable.waterlineOverRabbetFt,F=z=>z[0]+z[1]/12;
let top=-Infinity;g.traverse(o=>{if(o.userData.taffrailBoard)top=Math.max(top,new THREE.Box3().setFromObject(o).applyMatrix4(invG).max.y);});
const wantT=W?(F(H.quarterGallery.heightsFt.taffrailTop)-F(W))*.3048:NaN;
if(!(Math.abs(top-wantT)<=.03))say(v.id,"a taffrail off Steel's height",`its board's top stands at ${top.toFixed(2)} m, the record at ${wantT.toFixed(2)}`);
}
if(Math.abs(rd.balconyDeckY-rd.modelDeckY)>.15)
say(v.id,'the gallery registered on the wrong anchor',`the balcony's deck lands at y ${rd.balconyDeckY}, the model's upper deck at the stern is ${rd.modelDeckY}`);
const ftv=x=>(Array.isArray(x)?x[0]+x[1]/12:x)*.3048;
for(const[si,st0]of rd.storeys.entries()){
const rec=H.quarterGallery.storeys[si]||{};
const st={ ...st0,rimM:+ftv(rec.rimFt).toFixed(3),lightH:+ftv(rec.lightsFt[0]).toFixed(3),lightW:+ftv(rec.lightsFt[1]).toFixed(3)};
if(H.quarterGallery.storeys.length!==rd.storeys.length)say(v.id,'a gallery storey not drawn',`the record has ${H.quarterGallery.storeys.length} storeys, the build ${rd.storeys.length}`);
for(const sgn of[-1,1]){
let xf=1e9;
for(const o of bodies.filter(o=>o.userData.galleryStorey===st.name)){Mg.multiplyMatrices(invG,o.matrixWorld);const a=o.geometry.attributes.position;
for(let j=0;j<a.count;j++){q.fromBufferAttribute(a,j).applyMatrix4(Mg);
if(Math.abs(q.y-st.floorY)<.02&&Math.sign(q.z)===sgn)xf=Math.min(xf,q.x);}}
const run=cornerX(st.floorY)-xf;
if(!(run>=st.rimM-.15&&run<=st.rimM+.05))
say(v.id,'a gallery storey off its recorded rim',`${st.name} storey, ${sideOf(sgn)}: ${xf > 1e8 ? 'no body at its floor' : run.toFixed(2) + ' m forward of the corner'}, the record ${st.rimM} m`);
const mine=lights.filter(o=>o.parent.userData.galleryLight.storey===st.name&&Math.sign(o.parent.position.z)===sgn);
if(!mine.length)say(v.id,'a gallery storey with no lights',`${st.name}, ${sideOf(sgn)}`);
for(const o of mine){const pr=o.geometry.parameters;
if(Math.abs(pr.height-st.lightH)>.01||Math.abs(pr.depth-st.lightW)>.01)
say(v.id,'a gallery light off the record',`${st.name}: ${pr.height.toFixed(3)} by ${pr.depth.toFixed(3)} m, the record ${st.lightH} by ${st.lightW}`);}
}
}
for(const o of sashes){const yc=new THREE.Vector3().setFromMatrixPosition(o.parent.matrixWorld).applyMatrix4(invG).y;
if(!rd.storeys.some(st=>Math.abs(st.lightY-yc)<=.05))
say(v.id,'a stern-light tier off the recorded storeys',`a tier centred at y ${yc.toFixed(2)}; the storeys' lights at ${rd.storeys.map(st => st.lightY).join(', ')}`);}
}
}
{
let covM=null;g.traverse(o=>{if(o.isMesh&&o.material&&o.material.userData&&o.material.userData.covers&&o.material.userData.covers.length)covM=o.material;});
if(covM){
const cvs=covM.userData.covers;
for(const c of cvs)if(!c.st||c.st.length!==8)say(v.id,'a deck cover with no per-station record for its parts',`${c.from} ${c.name}: st has ${c.st ? c.st.length : 0} stations`);
g.updateMatrixWorld(true);
const invP=new THREE.Matrix4().copy(g.matrixWorld).invert(),Mi=new THREE.Matrix4(),Mm=new THREE.Matrix4(),q=new THREE.Vector3();
const HSc=SHIPS_HULL.hullSurface(H),endX={};
const skinEnd=(uE,y)=>{const k=uE+':'+y.toFixed(2);if(endX[k]!==undefined)return endX[k];
let a=0,b=1;if(SHIPS_HULL.surfacePoint(H,HSc,uE,1.0)[1]<=y)a=b=1;
for(let i=0;i<26&&a<b;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSc,uE,m)[1]<y)a=m;else b=m;}
return(endX[k]=SHIPS_HULL.surfacePoint(H,HSc,uE,(a+b)/2)[0]);};
const under=q2=>cvs.some(c=>{if(!c.st||q2.x<c.x0||q2.x>c.x1||q2.y>c.y-.05)return false;
if(c.endIn){const xe=skinEnd(c.open<0?1:0,q2.y);
if(c.open<0?q2.x>xe-c.endIn:q2.x<xe+c.endIn)return false;}
const t=Math.min(6.999,(q2.x-c.x0)/ Math.max(c.x1-c.x0,1e-3)*7),k=Math.floor(t),f=t-k;
const st=[0,1,2].map(j=>c.st[k][j]+(c.st[k+1][j]-c.st[k][j])*f);
if(q2.y<st[2]-.05)return false;
const hw=st[0]+(st[1]-st[0])*Math.max(0,Math.min(1,(q2.y-st[2])/ Math.max(c.y-st[2],.1)));
return Math.abs(q2.z)<hw;});
const tally={};
g.traverse(o=>{const m=o.isMesh&&o.material;
if(!m||Array.isArray(m)||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial))return;
if(m.userData&&m.userData.coverLit&&m.userData.coverUniforms===covM.uniforms.uCover)return;
const a=o.geometry.attributes.position,nI=o.isInstancedMesh?o.count:1;let hit=0;
for(let i=0;i<nI&&!hit;i++){
Mm.multiplyMatrices(invP,o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(i,Mi);Mm.multiply(Mi);}
for(let j=0;j<a.count;j++){q.fromBufferAttribute(a,j).applyMatrix4(Mm);if(under(q)){hit=1;break;}}}
if(!hit)return;
let nm=o.name||'';for(let pp=o;pp&&!nm;pp=pp.parent)nm=(pp.userData&&pp.userData.part&&(pp.userData.part.name||pp.userData.part.key))||pp.name||'';
const why=!(m.userData&&m.userData.coverLit)?'no cover term':'the cover term on its own uniforms';
const key=(nm||'?')+' ('+why+')';tally[key]=(tally[key]||0)+1;});
for(const[k,n]of Object.entries(tally))say(v.id,'a part under a deck cover lit as open sky',`${k}: ${n} mesh(es)`);
}
}
if(H.side&&(H.side.atDeckM>0||H.side.waterwayFromSkinM>0)){
const R=H.side,HSd=SHIPS_HULL.hullSurface(H),L=H.lwl;
if(!(R.waterwayFromSkinM>0))say(v.id,'a recorded side the audit cannot test','side.atDeckM is recorded and side.waterwayFromSkinM is not');
else{
const xAt=u=>(u-.5)*L+HSd.rake(Math.max(.001,Math.min(.999,u)));
const uOf=x=>{let a=0,b=1;for(let j=0;j<30;j++){const m=(a+b)/2;if(xAt(m)<x)a=m;else b=m;}return(a+b)/2;};
const halfAt=(u,y)=>{if(y>=HSd.sheer(u))return Math.abs(SHIPS_HULL.surfacePoint(H,HSd,u,1.0)[2]);
let a=0,b=1;for(let i=0;i<26;i++){const m=(a+b)/2;if(SHIPS_HULL.surfacePoint(H,HSd,u,m)[1]<y)a=m;else b=m;}
return Math.abs(SHIPS_HULL.surfacePoint(H,HSd,u,(a+b)/2)[2]);};
g.updateMatrixWorld(true);
const invS=new THREE.Matrix4().copy(g.matrixWorld).invert(),Ms=new THREE.Matrix4(),qs=new THREE.Vector3(),ins=[];
g.traverse(o=>{const p=tagOf(o);if(!o.isMesh||!p||p.key!=='waterway')return;
const a=o.geometry.attributes.position;Ms.multiplyMatrices(invS,o.matrixWorld);
for(let j=0;j<a.count;j++){qs.fromBufferAttribute(a,j).applyMatrix4(Ms);const u=uOf(qs.x);
if(u<.05||u>.95)continue;ins.push(halfAt(u,qs.y)-Math.abs(qs.z));}});
if(!ins.length)say(v.id,'a recorded side the audit cannot test','no waterway mesh is drawn between u 0.05 and 0.95');
else{
ins.sort((a,b)=>a-b);
const drawn=ins[Math.floor(ins.length*.1)],off=Math.abs(drawn-R.waterwayFromSkinM);
const said=typeof R.contested==='string'&&R.contested.length>40;
if(off>.1&&!said)say(v.id,'a recorded side the model does not draw, and the record is silent',`the waterway's outboard edge stands ${drawn.toFixed(3)} m inside the skin, the record ${R.waterwayFromSkinM} m; side.contested says nothing`);
if(off<=.1&&said)say(v.id,'a recorded side still marked contested after the model draws it',`the waterway's outboard edge stands ${drawn.toFixed(3)} m inside the skin, within 0.1 m of the record's ${R.waterwayFromSkinM} m`);
}
}
}
if(H.doubleHull){
const worldM=o=>{
const a=o.geometry.attributes.position,out=[],vv=new THREE.Vector3();
o.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
for(let i=0;i<a.count;i++){vv.set(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push([vv.x,vv.y,vv.z]);}
return out;
};
const plats=[],heels=[];
const sepH=(H.hullSep||H.loa*.26)/2-H.beam/2;
g.traverse(o=>{
const p=tagOf(o);if(!o.isMesh||!p)return;
if(p.key==='platform'){
const pts=worldM(o),e={xMin:1e9,xMax:-1e9,yMax:-1e9,yMin:1e9};
for(const q of pts){e.xMin=Math.min(e.xMin,q[0]);e.xMax=Math.max(e.xMax,q[0]);e.yMax=Math.max(e.yMax,q[1]);e.yMin=Math.min(e.yMin,q[1]);}
const rec=o.userData.platform||null,PR=rec&&rec.profile&&rec.profile.length?rec.profile:null;
if(PR){
const top=Math.max(...PR.map(q=>q.yTop)),bot=Math.min(...PR.map(q=>q.yBot));
if(Math.abs(top-e.yMax)>.005||Math.abs(bot-e.yMin)>.005)
say(v.id,'a platform whose mesh is not its profile',
`the platform's profile runs y ${bot.toFixed(3)}–${top.toFixed(3)} and its mesh y ${e.yMin.toFixed(3)}–${e.yMax.toFixed(3)}`);
}
const topAt=x=>{
if(!PR)return e.yMax;
if(x<=PR[0].x)return PR[0].yTop;
if(x>=PR[PR.length-1].x)return PR[PR.length-1].yTop;
for(let k=0;k+1<PR.length;k++)
if(x>=PR[k].x&&x<=PR[k+1].x){const t=(x-PR[k].x)/(PR[k+1].x-PR[k].x);return PR[k].yTop+(PR[k+1].yTop-PR[k].yTop)*t;}
return e.yMax;
};
plats.push({ ...e,rec,topAt});
}else if(p.key==='mast'&&p.name==='Mast'){
const pts=worldM(o);let lo=pts[0],hi=pts[0];
for(const q of pts){if(q[1]<lo[1])lo=q;if(q[1]>hi[1])hi=q;}
if(hi[1]-lo[1]<Math.min(3,H.beam*.35))return;
heels.push({x:lo[0],y:lo[1],z:lo[2]});
}
});
if(!plats.length)
say(v.id,'a double hull with no platform','doubleHull is set and no platform mesh is built between the hulls');
for(const m of heels){
const pl=plats.find(p=>m.x>=p.xMin-.01&&m.x<=p.xMax+.01);
if(!pl){
if(plats.length&&Math.abs(m.z)<sepH)
say(v.id,'a mast stepped on nothing between the hulls',
`a mast's heel at x ${m.x.toFixed(2)}, z ${m.z.toFixed(2)} stands between the hulls beyond the platform's ends (x ${plats[0].xMin.toFixed(2)} to ${plats[0].xMax.toFixed(2)})`);
continue;
}
const top=pl.topAt(m.x);
if(m.y<top-.02)
say(v.id,'a mast stepped under its platform',
`a mast's heel at x ${m.x.toFixed(2)}, y ${m.y.toFixed(3)} stands ${(top - m.y).toFixed(3)} m under the platform's top at ${top.toFixed(3)}`);
else if(m.y>top+.10)
say(v.id,'a mast floating over its platform',
`a mast's heel at x ${m.x.toFixed(2)}, y ${m.y.toFixed(3)} stands ${(m.y - top).toFixed(3)} m over the platform's top at ${top.toFixed(3)}`);
}
}
{
const sq=(H.masts||[]).filter(mk=>mk.rig==='square');
if(sq.length){
const jm=(H.masts||[]).filter(mk=>mk.rig==='junk').length;
for(const[key,label]of[['lift','lift'],['sheet','sheet'],
['tack','tack'],['halyard','halyard']]){
const want=sq.length+((key==='sheet'||key==='halyard')?jm:0)-(key==='tack'?sq.filter(isSegCrossjack).filter(mk=>mk.crossjackSail!==true).length:0);
const got=part[key]?part[key].n:0;
if(got!==want)
say(v.id,'yard gear missing',
`${want} ${label} mesh(es) for ${sq.length} square mast(s), ${got} drawn`);
}
const tiers=mk=>mk.only?Math.min(mk.only,3):3;
const wantTop=sq.filter(mk=>mk.shrouds&&tiers(mk)>=2).length;
const wantTg=sq.filter(mk=>mk.shrouds&&tiers(mk)>=3).length;
let gotTop=0,gotFut=0,gotTg=0;
g.traverse(o=>{if(!o.isMesh||!o.userData.part)return;
const nm=o.userData.part.name;
if(nm==='Topmast shrouds')gotTop++;
if(nm==='Futtock shrouds')gotFut++;
if(nm==='Topgallant shrouds')gotTg++;});
if(gotTop!==wantTop||gotFut!==wantTop)
say(v.id,'topmast unstayed',
`${wantTop} topmast shroud set(s) wanted with futtocks, `+
`${gotTop} drawn (${gotFut} futtock)`);
if(gotTg!==wantTg)
say(v.id,'topgallant unstayed',
`${wantTg} topgallant set(s) wanted, ${gotTg} drawn`);
}
}
{
const ancs=[];
g.traverse(o=>{if(o.userData&&o.userData.part&&o.userData.part.key==='anchor')
ancs.push(new THREE.Box3().setFromObject(o));});
for(const bb of ancs){
const worst=Math.max(bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z);
if(worst>8.5)
say(v.id,'anchor out of scale',
`catted anchor spans ${worst.toFixed(1)} m; the largest ever forged is 5.7 m over all`);
}
}
if(H.build==='bulkhead'){
if(!part.bowtransom)say(v.id,'bulkhead ends','no bow transom drawn');
if(!part.sterntransom)say(v.id,'bulkhead ends','no stern transom drawn');
if(part.stempost)say(v.id,'bulkhead ends','a stem/sternpost on a bulkhead-built hull');
if(!part.rudder)say(v.id,'junk rudder','no rudder drawn');
else{
const c=part.rudder.x[1]-part.rudder.x[0];
if(c<H.lwl*.055)
say(v.id,'junk rudder',`chord ${c.toFixed(1)} m on ${H.lwl} m of waterline`);
if(part.rudder.y[0]>-H.draught*1.02)
say(v.id,'junk rudder',
`foot at ${part.rudder.y[0].toFixed(1)} m never reaches below the bottom (draught ${H.draught} m)`);
}
}
{
const jm=(H.masts||[]).filter(m=>m.rig==='junk').length;
if(jm&&jm===(H.masts||[]).length){
const got=part.yard?part.yard.n:0;
if(got!==jm*7)
say(v.id,'junk spar census',
`${got} spars across ${jm} junk masts (boom + five battens + yard = ${jm * 7})`);
}
}
if(part.planking&&H.draught&&
Math.abs(part.planking.y[0]+H.draught)>Math.max(.02,H.draught*.01))
say(v.id,'skin off her marks',
`skin bottoms at ${part.planking.y[0].toFixed(2)} m against a stated draught of ${H.draught} m`);
if(part.keel){
let floorY=1e9,floorPart=null;
for(const k in part)if(part[k].y[0]<floorY){floorY=part[k].y[0];floorPart=k;}
const lowered=H.build==='bulkhead'&&floorPart==='rudder';
if(floorPart!=='keel'&&!lowered&&floorY<part.keel.y[0]-.02)
say(v.id,'hangs below the keel',
`${floorPart} reaches ${floorY.toFixed(2)} m, keel bottom ${part.keel.y[0].toFixed(2)} m`);
}
if(H.flightDeck){
if(!part.hangar)say(v.id,'flight deck stands on air','no hangar casing built');
else if(part.flightdeck&&
(part.hangar.y[1]<part.flightdeck.y[0]-1.0||
part.hangar.y[0]>deckY+1.0))
say(v.id,'hangar does not span the gap',
`casing ${part.hangar.y[0].toFixed(1)}–${part.hangar.y[1].toFixed(1)} m, `+
`deck slab from ${part.flightdeck.y[0].toFixed(1)}, sheer ${deckY.toFixed(1)}`);
}
if(H.deckPark){
const acs=[];
g.updateMatrixWorld(true);
g.traverse(o=>{if(o.isGroup&&o.userData.part&&o.userData.part.key==='aircraft')
acs.push(o);});
if(!acs.length)say(v.id,'declared but not drawn','deck park');
else{
if(acs.length!==H.deckPark)
say(v.id,'deck park miscounted',`${H.deckPark} declared, ${acs.length} drawn`);
const LS=SHIPS_HULL.landingStrip(H);
const slabTop=part.flightdeck?part.flightdeck.y[1]:0;
for(const ac of acs){
const ab=new THREE.Box3().setFromObject(ac);
const cxA=(ab.min.x+ab.max.x)/2,czA=(ab.min.z+ab.max.z)/2;
if(ab.min.y>slabTop+1.0||ab.min.y<slabTop-1.8)
say(v.id,'aircraft not on the deck',
`wheels at ${ab.min.y.toFixed(1)} m, deck about ${slabTop.toFixed(1)}`);
if(Math.max(-ab.min.z,ab.max.z)>H.flightDeck*.5+.5||
Math.max(-ab.min.x,ab.max.x)>H.lwl*.51+.5)
say(v.id,'aircraft off the deck',
`at x ${cxA.toFixed(0)} z ${czA.toFixed(0)}`);
const dx=cxA-LS.cx,dz=czA-LS.cz;
const xl=dx*Math.cos(LS.rot)-dz*Math.sin(LS.rot);
const zl=dx*Math.sin(LS.rot)+dz*Math.cos(LS.rot);
if(Math.abs(zl)<LS.halfW+4&&Math.abs(xl)<LS.halfLen+9)
say(v.id,'aircraft parked foul of the landing area',
`${zl.toFixed(1)} m off the axis at x ${cxA.toFixed(0)}`);
}
let acBad=0,acNote='';
for(const ac of acs){
let lo=Infinity,hi=-Infinity,pRun=0,pTris=0;
ac.traverse(o=>{
if(!o.isMesh||!o.geometry)return;
o.geometry.computeBoundingBox();
const bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);
lo=Math.min(lo,bb.min.x);hi=Math.max(hi,bb.max.x);
const r=bb.max.x-bb.min.x;
if(r>pRun){
pRun=r;
pTris=o.geometry.index?o.geometry.index.count/3
:o.geometry.attributes.position.count/3;
}
});
if(pRun<(hi-lo)*.8||pTris<=12){
acBad++;
acNote=`principal mesh runs ${pRun.toFixed(2)} of ${(hi - lo).toFixed(2)} m `+
`at ${pTris} triangles`;
}
}
if(acBad)
say(v.id,'airframe is not one body',
`${acBad} of ${acs.length} — ${acNote} — a cone abutting a brick, `+
'not a lofted body');
}
}
if(H.flightDeck){
let islG=null;
g.traverse(o=>{
if(!islG&&o.isGroup&&o.userData.part&&o.userData.part.key==='island')
islG=o;
});
if(islG){
islG.updateMatrixWorld(true);
let lo2=Infinity,hi2=-Infinity,pRun=0,pTris=0;
islG.traverse(o=>{
if(!o.isMesh||!o.geometry)return;
o.geometry.computeBoundingBox();
const bb2=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);
lo2=Math.min(lo2,bb2.min.y);hi2=Math.max(hi2,bb2.max.y);
const r=bb2.max.y-bb2.min.y;
if(r>pRun){
pRun=r;
pTris=o.geometry.index?o.geometry.index.count/3
:o.geometry.attributes.position.count/3;
}
});
if(pRun<(hi2-lo2)*.5||pTris<=40)
say(v.id,'island is not one tower',
`principal mesh runs ${pRun.toFixed(2)} of ${(hi2 - lo2).toFixed(2)} m `+
`at ${pTris} triangles — slabs under a stick, not a lofted tower`);
}
const wantSide=(H.islandSide||'starboard')==='port'?1:-1;
const centreZ=o=>{const bb=new THREE.Box3().setFromObject(o);return(bb.min.z+bb.max.z)/2;};
if(islG){
const zc=centreZ(islG);
if(Math.sign(zc)!==wantSide)
say(v.id,'island on the wrong side',
`the island's centre stands ${Math.abs(zc).toFixed(1)} m to ${sideOf(zc)}; `+
`the record puts it to ${sideOf(wantSide)}`);
}
const lifts=[];
g.traverse(o=>{if(o.isMesh&&o.userData.part&&o.userData.part.name==='Deck-edge lift')lifts.push(o);});
for(const lf of lifts){
const zc=centreZ(lf);
if(Math.sign(zc)!==wantSide)
say(v.id,'a lift on the wrong side',
`a deck-edge lift at x ${lf.position.x.toFixed(0)} stands ${Math.abs(zc).toFixed(1)} m to `+
`${sideOf(zc)}; the lifts stand on the island's side, ${sideOf(wantSide)}`);
}
if(SHIPS_HULL.landingStrip){
const LS=SHIPS_HULL.landingStrip(H);
const fwdZ=LS.cz+Math.sin(LS.rot)*LS.halfLen,aftZ=LS.cz-Math.sin(LS.rot)*LS.halfLen;
if(Math.sign(fwdZ)===wantSide||Math.abs(fwdZ)<=Math.abs(aftZ))
say(v.id,'the angled deck runs toward the island',
`the landing area's forward end stands ${Math.abs(fwdZ).toFixed(1)} m to ${sideOf(fwdZ)} `+
`and its aft end ${Math.abs(aftZ).toFixed(1)} m to ${sideOf(aftZ)}; it should run forward `+
`to ${sideOf(-wantSide)}, away from an island to ${sideOf(wantSide)}`);
}
}
if(H.floatplanes){
const acs=[];
g.traverse(o=>{
if(o.isGroup&&o.userData.part&&o.userData.part.key==='floatplane')
acs.push(o);
});
let fpBad=0,fpNote='';
for(const ac of acs){
let lo=Infinity,hi=-Infinity,pRun=0,pTris=0;
ac.traverse(o=>{
if(!o.isMesh||!o.geometry)return;
o.geometry.computeBoundingBox();
const bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);
lo=Math.min(lo,bb.min.x);hi=Math.max(hi,bb.max.x);
const r=bb.max.x-bb.min.x;
if(r>pRun){
pRun=r;
pTris=o.geometry.index?o.geometry.index.count/3
:o.geometry.attributes.position.count/3;
}
});
if(pRun<(hi-lo)*.8||pTris<=12){
fpBad++;
fpNote=`principal mesh runs ${pRun.toFixed(2)} of ${(hi - lo).toFixed(2)} m `+
`at ${pTris} triangles`;
}
}
if(fpBad)
say(v.id,'floatplane is not one body',
`${fpBad} of ${acs.length} — ${fpNote} — a cowl, a barrel and a tail cone `+
'abutting, not a lofted body');
}
if(H.searchlights){
let bkBad=0,bkN=0,bkNote='';
g.traverse(o=>{
if(!o.isMesh||!o.userData.part||o.userData.part.name!=='Platform bracket')
return;
bkN++;
const pos=o.geometry.attributes.position;
const bkTris=o.geometry.index?o.geometry.index.count/3:pos.count/3;
let zLo=Infinity,zHi=-Infinity;
for(let i=0;i<pos.count;i++){
zLo=Math.min(zLo,pos.getZ(i));zHi=Math.max(zHi,pos.getZ(i));
}
const span=zHi-zLo;
const depth=band=>{
let yLo=Infinity,yHi=-Infinity;
for(let i=0;i<pos.count;i++)
if(band(pos.getZ(i))){
yLo=Math.min(yLo,pos.getY(i));yHi=Math.max(yHi,pos.getY(i));
}
return yHi>yLo?yHi-yLo:0;
};
const dA=depth(z=>z<zLo+span*.15);
const dB=depth(z=>z>zHi-span*.15);
const dRoot=Math.max(dA,dB),dToe=Math.min(dA,dB);
if(bkTris<=12||dRoot<2*dToe){
bkBad++;
bkNote=`depth ${dRoot.toFixed(2)} at the tower, ${dToe.toFixed(2)} at the `+
`toe, ${bkTris} triangles`;
}
});
if(bkBad)
say(v.id,'platform bracket is a slab',
`${bkBad} of ${bkN} — ${bkNote} — the same depth at its free end as at `+
'the tower face, which no cantilever web is');
}
if(H.aa||H.aaLight){
let shBad=0,shN=0,shNote='';
g.traverse(o=>{
if(!o.isMesh||!o.userData.part)return;
const nm=o.userData.part.name;
if(nm!=='High-angle mount'&&nm!=='Triple 25 mm mount')return;
shN++;
const pos=o.geometry.attributes.position;
const shTris=o.geometry.index?o.geometry.index.count/3:pos.count/3;
let yLo=Infinity,yHi=-Infinity;
for(let i=0;i<pos.count;i++){
yLo=Math.min(yLo,pos.getY(i));yHi=Math.max(yHi,pos.getY(i));
}
const h=yHi-yLo;
const maxZ=band=>{
let m=-Infinity;
for(let i=0;i<pos.count;i++)
if(band(pos.getY(i)))m=Math.max(m,pos.getZ(i));
return m;
};
const zTop=maxZ(y=>y>yHi-h*.25),zBot=maxZ(y=>y<yLo+h*.25);
if(shTris<=12||zTop>.9*zBot){
shBad++;
shNote=`${nm}: face ${zBot.toFixed(2)} at the base, ${zTop.toFixed(2)} at `+
`the crown, ${shTris} triangles`;
}
});
if(shBad)
say(v.id,'gun shield is a crate',
`${shBad} of ${shN} — ${shNote} — plumb on every side, which no gun `+
'shield is');
}
if(H.turrets){
let ssLo=Infinity,ssHi=-Infinity,pRun=0,pTris=0,ssN=0;
g.traverse(o=>{
if(!o.isMesh||!o.geometry||!o.userData.part||
o.userData.part.key!=='superstructure')return;
ssN++;
o.geometry.computeBoundingBox();
const bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);
ssLo=Math.min(ssLo,bb.min.y);ssHi=Math.max(ssHi,bb.max.y);
const r=bb.max.y-bb.min.y;
if(r>pRun){
pRun=r;
pTris=o.geometry.index?o.geometry.index.count/3
:o.geometry.attributes.position.count/3;
}
});
if(ssN&&(pRun<(ssHi-ssLo)*.6||pTris<=40))
say(v.id,'pagoda is a stack of crates',
`principal mesh runs ${pRun.toFixed(2)} of ${(ssHi - ssLo).toFixed(2)} m `+
`at ${pTris} triangles — stacked boxes, not one lofted tower`);
}
if(H.catapults){
let avBad=0,avN=0,avNote='';
const avTri=[[0,0,0],[0,0,0],[0,0,0]];
const eachTri=(geo,fn)=>{
const pos=geo.attributes.position,ix=geo.index;
const n=ix?ix.count:pos.count;
for(let i=0;i+2<n;i+=3){
for(let k=0;k<3;k++){
const vi=ix?ix.getX(i+k):i+k;
avTri[k][0]=pos.getX(vi);avTri[k][1]=pos.getY(vi);
avTri[k][2]=pos.getZ(vi);
}
fn(avTri);
}
};
g.traverse(o=>{
if(!o.isMesh||!o.userData.part)return;
const nm=o.userData.part.name;
if(nm!=='Aircraft catapult'&&nm!=='Aircraft crane'&&
nm!=='Launch rail')return;
avN++;
const geo=o.geometry;
const tris=geo.index?geo.index.count/3
:geo.attributes.position.count/3;
if(nm==='Launch rail'){
let yHi=-Infinity,cross=false;
eachTri(geo,t=>{
for(const p of t)yHi=Math.max(yHi,p[1]);
});
eachTri(geo,t=>{
if(t[0][1]>=yHi-.05&&t[1][1]>=yHi-.05&&
t[2][1]>=yHi-.05&&
Math.min(t[0][2],t[1][2],t[2][2])<-.02&&
Math.max(t[0][2],t[1][2],t[2][2])>.02)cross=true;
});
if(tris<=12||cross){
avBad++;
avNote=`${nm}: ${tris} triangles, head face in one piece across `+
'the slot line';
}
}else{
geo.computeBoundingBox();
const bb=geo.boundingBox;
const bbV=Math.max(1e-9,(bb.max.x-bb.min.x)*
(bb.max.y-bb.min.y)*(bb.max.z-bb.min.z));
let vol=0;
eachTri(geo,t=>{
const a=t[0],b=t[1],c=t[2];
vol+=(a[0]*(b[1]*c[2]-b[2]*c[1])
-a[1]*(b[0]*c[2]-b[2]*c[0])
+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
});
const fill=Math.abs(vol)/ bbV;
if(tris<=60||fill>.25){
avBad++;
avNote=`${nm}: ${tris} triangles filling ${fill.toFixed(2)} of its `+
'own box';
}
}
});
if(avBad)
say(v.id,'aviation steelwork is a crate',
`${avBad} of ${avN} — ${avNote} — a catapult is a truss, a rail is a `+
'slotted girder, a jib is a lattice');
}
const steerR153=H.steering?H.steering
:(H.build==='steel'||H.build==='iron')?'steel'
:H.build==='bulkhead'?'median':'stern';
if(steerR153==='steel'){
let rdBad=0,rdNote='';
g.traverse(o=>{
if(!o.isMesh||!o.userData.part||o.userData.part.name!=='Rudder')
return;
const geo=o.geometry,pos=geo.attributes.position;
const tris=geo.index?geo.index.count/3:pos.count/3;
let xLo=Infinity,xHi=-Infinity,zMax=0;
for(let i=0;i<pos.count;i++){
xLo=Math.min(xLo,pos.getX(i));xHi=Math.max(xHi,pos.getX(i));
zMax=Math.max(zMax,Math.abs(pos.getZ(i)));
}
let zAft=0;
for(let i=0;i<pos.count;i++)
if(pos.getX(i)>xHi-(xHi-xLo)*.10)
zAft=Math.max(zAft,Math.abs(pos.getZ(i)));
if(tris<=12||zAft>.35*zMax){
rdBad++;
rdNote=`${(zAft / Math.max(1e-9, zMax)).toFixed(2)} of full thickness `+
`at the trailing edge, ${tris} triangles`;
}
});
if(rdBad)
say(v.id,'rudder is a slab',
`${rdNote} — a balanced rudder is a foil, closed at its trailing edge`);
}
if(H.netDefence){
let ndBad=0,ndN=0,ndNote='';
let nsLo=Infinity,nsHi=-Infinity,nsRun=0,nsTris=0;
g.traverse(o=>{
if(!o.isMesh||!o.userData.part)return;
const nm=o.userData.part.name;
if(nm!=='Net shelf'&&nm!=='Boom hinge')return;
const geo=o.geometry;
geo.computeBoundingBox();
const tris=geo.index?geo.index.count/3
:geo.attributes.position.count/3;
if(nm==='Net shelf'){
ndN++;
const bb=geo.boundingBox.clone().applyMatrix4(o.matrix);
nsLo=Math.min(nsLo,bb.min.x);nsHi=Math.max(nsHi,bb.max.x);
const r=bb.max.x-bb.min.x;
if(r>nsRun){nsRun=r;nsTris=tris;}
return;
}
ndN++;
const bb=geo.boundingBox;
const bbV=Math.max(1e-9,(bb.max.x-bb.min.x)*
(bb.max.y-bb.min.y)*(bb.max.z-bb.min.z));
const pos=geo.attributes.position,ix=geo.index;
const n=ix?ix.count:pos.count;
let vol=0;
const t=[[0,0,0],[0,0,0],[0,0,0]];
for(let i=0;i+2<n;i+=3){
for(let k=0;k<3;k++){
const vi=ix?ix.getX(i+k):i+k;
t[k][0]=pos.getX(vi);t[k][1]=pos.getY(vi);t[k][2]=pos.getZ(vi);
}
vol+=(t[0][0]*(t[1][1]*t[2][2]-t[1][2]*t[2][1])
-t[0][1]*(t[1][0]*t[2][2]-t[1][2]*t[2][0])
+t[0][2]*(t[1][0]*t[2][1]-t[1][1]*t[2][0]))/6;
}
const fill=Math.abs(vol)/ bbV;
if(tris<=12||fill>.6){
ndBad++;
ndNote=`a heel fitting of ${tris} triangles filling ${fill.toFixed(2)} `+
'of its own box';
}
});
if(nsHi>nsLo&&(nsTris<=12||nsRun<(nsHi-nsLo)*.8)){
ndBad++;
ndNote=`principal shelf plate runs ${nsRun.toFixed(2)} of `+
`${(nsHi - nsLo).toFixed(2)} m at ${nsTris} triangles`;
}
if(ndBad)
say(v.id,'net defence is dry goods',
`${ndBad} of ${ndN} — ${ndNote} — a net shelf is one ledge riding the `+
'plating, and a boom heel swings in a gooseneck, not a crate');
}
if(H.boats&&H.decks&&!H.turrets&&!H.flightDeck&&part.boat){
const T=SHIPS_HULL.linerHouse(H);
const rec=T.tiers.find(t=>t.recess);
const datum=rec?rec.y0:T.top;
let off=0,worst=0;
g.traverse(o=>{
if(!o.isMesh||!o.userData.part||o.userData.part.name!=='Ship\'s boat')return;
const bb2=new THREE.Box3().setFromObject(o);
const d=bb2.min.y-datum;
if(d<-.6||d>2.2){off++;if(Math.abs(d)>Math.abs(worst))worst=d;}
});
if(off)say(v.id,'boats off the boat deck',
`${off} boats, worst ${worst.toFixed(1)} m from the boat deck datum`);
}
if(H.decks&&H.funnels&&!H.turrets&&!H.flightDeck){
if(!part.bridge)say(v.id,'no bridge','a decked steamer with no wheelhouse');
else{
const T=SHIPS_HULL.linerHouse(H);
if(Math.abs(part.bridge.y[0]-T.top)>1.5)
say(v.id,'bridge not on the boat deck',
`bridge base ${part.bridge.y[0].toFixed(1)} m, boat deck ${T.top.toFixed(1)} m`);
const frontX=(T.tiers[T.n-1].uA-.5)*H.lwl;
if(part.bridge.x[0]>frontX+.12*H.lwl)
say(v.id,'bridge not at the front',
`bridge starts ${(part.bridge.x[0] - frontX).toFixed(1)} m abaft the house front`);
}
}
if(H.funnels&&H.decks&&!H.turrets&&!H.flightDeck&&part.funnel){
const T=SHIPS_HULL.linerHouse(H);
const HS3=SHIPS_HULL.hullSurface(H);
g.updateMatrixWorld(true);
let bad=0,msg='';
g.traverse(o=>{
if(!o.isGroup||!o.userData.part||o.userData.part.key!=='funnel')return;
const bb2=new THREE.Box3().setFromObject(o);
const u=Math.max(.001,Math.min(.999,.5+((bb2.min.x+bb2.max.x)/2)/ H.lwl));
let deck=HS3.deck(u);
if(T.recorded)
for(const t of T.tiers)if(u>=t.uA&&u<=t.uB)deck=Math.max(deck,t.y1);
const d=bb2.min.y-deck;
if(d<-2.0||d>1.5){bad++;msg=`casing bottom ${d.toFixed(1)} m from its deck`;}
});
if(bad)say(v.id,'funnel does not stand on its deck',`${bad} of ${H.funnels}: ${msg}`);
}
if(H.islands){
const IL=H.islands.list;
if(!(Array.isArray(IL)&&IL.length))say(v.id,'islands with no list','hull.islands.list absent or empty');
if(!(H.islands.provenance&&H.islands.provenance.length>20))say(v.id,'islands with no provenance','hull.islands.provenance absent');
const H2=SHIPS_HULL.hullSurface(H);
const groups=[];
g.traverse(o=>{const p=o.userData&&o.userData.part;if(p&&p.key==='forecast')groups.push({o,name:p.name});});
for(const isl of(IL||[])){
const shapeOK=isl&&typeof isl.name==='string'&&Array.isArray(isl.u)&&isl.u.length===2&&isl.u[0]>=0&&isl.u[1]<=1&&isl.u[1]>isl.u[0]
&&((Array.isArray(isl.topM)&&isl.topM.length===2&&isl.topM.every(t=>typeof t==='number'))
||(Array.isArray(isl.overSheerM)&&isl.overSheerM.length===2&&isl.overSheerM.every(t=>typeof t==='number')));
if(!shapeOK){say(v.id,'an island declared out of shape',`${JSON.stringify(isl).slice(0, 120)}; want {name, u: [a, b], topM: [fwd, aft]} or overSheerM: [fwd, aft]`);continue;}
const um=(isl.u[0]+isl.u[1])/2;
const topAt=q=>H2.islandTop(q);
if(isl.overSheerM?Math.min(...isl.overSheerM)<=0:Math.min(isl.topM[0],isl.topM[1])<H2.sheer(um))
say(v.id,'an island whose top lies under the sheer',`${isl.name}: ${isl.overSheerM ? 'overSheerM ' + isl.overSheerM.join('/') : 'topM ' + isl.topM.join('/') + ' m, the sheer at its middle ' + H2.sheer(um).toFixed(2)} m`);
if(isl.railM!==undefined&&!(isl.railM>.3&&isl.railM<(isl.overSheerM?Math.min(...isl.overSheerM)+2.5:4)))
say(v.id,'an island railM out of range',`${isl.name}: railM ${isl.railM}`);
const grp=groups.find(q=>q.name===isl.name);
if(!grp){say(v.id,'an island recorded and not built',`${isl.name}, u ${isl.u[0]}-${isl.u[1]}: no forecast group of that name`);continue;}
if(!(H.build==='steel'||H.build==='iron'||H.iron)){
const P6=new THREE.Vector3();grp.o.updateMatrixWorld(true);
grp.o.traverse(o=>{
if(!o.isMesh||o.material.fragmentShader===SHADERS['DECK_FRAG.frag'])return;
if(o.material.fragmentShader!==SHADERS['HULL_FRAG.frag']){say(v.id,'a timber island drawn in a steel paint',`${isl.name}: a wall mesh of the island is not drawn in HULL_FRAG, so it shows no planking`);return;}
const uv=o.geometry.attributes.uv;
if(!uv){say(v.id,'a timber island drawn in a steel paint',`${isl.name}: a wall mesh in HULL_FRAG carries no uv, so it reads the loft's (0, 0)`);return;}
const pa=o.geometry.attributes.position;let worst=0,at=null;
for(let i=0;i<pa.count;i++){
P6.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);
let a7=0,b7=1;for(let k=0;k<40;k++){const m=(a7+b7)/2;if(loftDeckX(H,m)<P6.x)a7=m;else b7=m;}
const uq=(a7+b7)/2;
if(Math.abs(P6.y-H2.sheer(uq))>.05)continue;
const d=Math.abs(uv.getY(i)-1);if(d>worst){worst=d;at=uq;}
}
if(worst>.01)say(v.id,"a timber island's planking off the shell's at the sheer",`${isl.name}: v at the sheer is ${(1 - worst).toFixed(3)} or ${(1 + worst).toFixed(3)} at u ${at.toFixed(3)}, the shell's is 1.000`);
});
}
const bb=new THREE.Box3().setFromObject(grp.o);
let wantTop=-Infinity;
for(let k=0;k<=40;k++){const t=topAt(isl.u[0]+(isl.u[1]-isl.u[0])*k/40);if(t!==null)wantTop=Math.max(wantTop,t);}
if(Math.abs(bb.max.y-wantTop)>.15)say(v.id,'an island built off its recorded top',`${isl.name}: built top ${bb.max.y.toFixed(2)} m over the water, record ${wantTop.toFixed(2)}`);
const x0=loftDeckX(H,isl.u[0]),x1=loftDeckX(H,isl.u[1]);
if(Math.abs(bb.min.x-x0)>1.5||Math.abs(bb.max.x-x1)>1.5)say(v.id,'an island built off its recorded span',`${isl.name}: built x ${bb.min.x.toFixed(1)}..${bb.max.x.toFixed(1)} m, record u ${isl.u[0]}-${isl.u[1]} on the loft's deck-level line ${x0.toFixed(1)}..${x1.toFixed(1)}`);
for(const ue of[0,1]){
if(ue===0?isl.u[0]>0:isl.u[1]<1)continue;
const xe=loftDeckX(H,ue),built=ue===0?bb.min.x:bb.max.x;
if(Math.abs(built-xe)>.1)say(v.id,"an island short of the hull's end it runs to",`${isl.name}: built to x ${built.toFixed(2)}, the loft's ${ue === 0 ? 'stem head' : 'stern end'} at ${xe.toFixed(2)}`);
const tE=H2.islandDeck(ue),floorY=Math.min(H2.sheer(ue),tE)-.3;
let low=0,lowest=Infinity;const P3=new THREE.Vector3();
grp.o.updateMatrixWorld(true);
grp.o.traverse(o=>{if(!o.isMesh)return;const pa=o.geometry.attributes.position;
for(let i=0;i<pa.count;i++){P3.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);
if(Math.abs(P3.x-xe)<1.5&&P3.y<floorY){low++;lowest=Math.min(lowest,P3.y);}}});
const endAt=y=>{let a0=0,b0=1;for(let i=0;i<24;i++){const m=(a0+b0)/2;if(SHIPS_HULL.surfacePoint(H,H2,ue,m)[1]<y)a0=m;else b0=m;}return SHIPS_HULL.surfacePoint(H,H2,ue,(a0+b0)/2)[0];};
let past=0,worstPast=0;
grp.o.traverse(o=>{if(!o.isMesh)return;const pa=o.geometry.attributes.position;
for(let i=0;i<pa.count;i++){P3.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);
if(Math.abs(P3.x-xe)>3||P3.y>=H2.sheer(ue)-.05)continue;
const over=ue===0?endAt(P3.y)-P3.x:P3.x-endAt(P3.y);
if(over>.05){past++;worstPast=Math.max(worstPast,over);}}});
if(past)say(v.id,"an island standing out through the hull's raked end",`${isl.name}: ${past} vertices under the sheer stand up to ${worstPast.toFixed(2)} m past the shell's ${ue === 0 ? 'stem' : 'stern'} at their own height`);
if(low)say(v.id,"a bulkhead hung under the sheer at an island's closed end",`${isl.name}: ${low} vertices within 1.5 m of the ${ue === 0 ? 'stem head' : 'stern end'} reach y ${lowest.toFixed(2)}, under the floor ${floorY.toFixed(2)} (the sheer ${H2.sheer(ue).toFixed(2)}, the island's deck ${tE.toFixed(2)})`);
}
const PL=H.islands.plate;
if(PL&&!(Array.isArray(isl.cols)&&isl.cols.length===2)){say(v.id,'an island under a plate datum with no columns',`${isl.name}: hull.islands.plate is present and isl.cols is not`);continue;}
if(PL){
const xHead=loftDeckX(H,0),xStern=loftDeckX(H,1);
const xp0=xHead+(isl.cols[0]-PL.stemHeadCol)/ PL.pxPerMAlongHull,xp1=xHead+(isl.cols[1]-PL.stemHeadCol)/ PL.pxPerMAlongHull;
const e0=bb.min.x-xp0,e1=bb.max.x-xp1;
if(Math.abs(e0)>1.5||Math.abs(e1)>1.5)
say(v.id,'an island built off its plate',`${isl.name}: built x ${bb.min.x.toFixed(1)}..${bb.max.x.toFixed(1)} m, ${(bb.min.x - xHead).toFixed(1)}..${(bb.max.x - xHead).toFixed(1)} m abaft the loft's stem head; the plate's columns ${isl.cols[0]}..${isl.cols[1]} put it ${(xp0 - xHead).toFixed(1)}..${(xp1 - xHead).toFixed(1)} m abaft (${e0.toFixed(2)} / ${e1.toFixed(2)} m off; the loft's stern end ${(xStern - xHead).toFixed(1)} m abaft the head)`);
}
}
if(H.stationRead&&!H.islands.plate)say(v.id,'islands on a plate-read hull with no plate datum of their own',`hull.stationRead is present and hull.islands.plate is absent, so no island's end can be read against the plate`);
if(groups.length){
const FALL=new Set(['sheet','tack','halyard','throatHalyard','peakHalyard','jeers','clewline','buntline']);
const uAtX2=x=>{let a=0,b=1;for(let i=0;i<40;i++){const m=(a+b)/2;if(loftDeckX(H,m)<x)a=m;else b=m;}return(a+b)/2;};
const P5=new THREE.Vector3(),worst={};
g.updateMatrixWorld(true);
g.traverse(o=>{const p=tagOf(o);if(!o.isMesh||!p||!FALL.has(p.key))return;
const pa=o.geometry.attributes.position;
const legs=(o.userData.belays||[]).filter(b=>b.thru).map(b=>new THREE.Line3(new THREE.Vector3(...b.thru),new THREE.Vector3(...b.head))),Q5=new THREE.Vector3();
for(let i=0;i<pa.count;i++){P5.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);
if(legs.some(l=>l.closestPointToPoint(P5,true,Q5).distanceTo(P5)<.06))continue;
const u=uAtX2(P5.x);if(u<=.002||u>=.998)continue;
const dI=H2.islandDeck(u);if(dI===null)continue;
const half=Math.abs(SHIPS_HULL.surfacePoint(H,H2,u,1)[2]);
if(Math.abs(P5.z)>half-.10)continue;
const under=dI-P5.y;
if(under>.10&&(!worst[p.key]||under>worst[p.key].under))worst[p.key]={under,x:P5.x,y:P5.y,z:P5.z,dI};}});
for(const[k,w]of Object.entries(worst))
say(v.id,'a fall through an island deck',`${k}: a vertex at x ${w.x.toFixed(2)}, y ${w.y.toFixed(2)}, |z| ${Math.abs(w.z).toFixed(2)} lies ${w.under.toFixed(2)} m under the island's deck (${w.dI.toFixed(2)})`);
}
{
const uAtX=x=>{let a=0,b=1;for(let i=0;i<40;i++){const m=(a+b)/2;if(loftDeckX(H,m)<x)a=m;else b=m;}return(a+b)/2;};
const P4=new THREE.Vector3();
for(const isl of(IL||[])){
const grp=groups.find(q=>isl&&q.name===isl.name);if(!grp)continue;
const xa=loftDeckX(H,isl.u[0]),xb=loftDeckX(H,isl.u[1]);
let worstInset=0,atX=0;
grp.o.updateMatrixWorld(true);
grp.o.traverse(o=>{if(!o.isMesh)return;const pa=o.geometry.attributes.position;
for(let i=0;i<pa.count;i++){P4.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);
if(P4.x<xa+.5||P4.x>xb-.5)continue;
const u=uAtX(P4.x);if(P4.y<H2.sheer(u)+.2)continue;
const inset=(H.bodies?SHIPS_HULL.sideOver(H,H2,u,P4.y):Math.abs(SHIPS_HULL.surfacePoint(H,H2,u,1)[2]))-Math.abs(P4.z);
if(inset>worstInset){worstInset=inset;atX=P4.x;}}});
if(worstInset>.05)say(v.id,"an island's side standing inside the shell",`${isl.name}: a vertex at x ${atX.toFixed(1)} stands ${worstInset.toFixed(2)} m inside the shell's half-breadth`);
let capped=0,capX=0;
g.traverse(o=>{if(!o.isMesh)return;const pt=tagOf(o);if(!pt||pt.key!=='rail')return;
o.updateMatrixWorld(true);const pa=o.geometry.attributes.position;
for(let i=0;i<pa.count;i++){P4.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);
if(P4.x<xa+.5||P4.x>xb-.5)continue;
if(Math.abs(P4.y-H2.sheer(uAtX(P4.x)))<.6){capped++;capX=P4.x;}}});
if(capped)say(v.id,"a capping ridden along an island's side",`${isl.name}: ${capped} 'rail' vertices within 0.6 m of the sheer inside its span, one at x ${capX.toFixed(1)}`);
}
const PLH=H.islands.plate;
if(PLH&&Array.isArray(PLH.houseCols)){
const bbH=new THREE.Box3().makeEmpty();
g.traverse(o=>{if(!o.isMesh)return;const pt=tagOf(o);if(pt&&pt.key==='superstructure'&&pt.name==='Superstructure')bbH.expandByObject(o);});
const xH=loftDeckX(H,0),wa=xH+(PLH.houseCols[0]-PLH.stemHeadCol)/ PLH.pxPerMAlongHull,wb=xH+(PLH.houseCols[1]-PLH.stemHeadCol)/ PLH.pxPerMAlongHull;
if(bbH.isEmpty())say(v.id,'a house read off a plate and not built','islands.plate.houseCols is present and no Superstructure part exists');
else if(Math.abs(bbH.min.x-wa)>1.0||Math.abs(bbH.max.x-wb)>1.0)
say(v.id,'a house built off its plate',`built x ${bbH.min.x.toFixed(2)}..${bbH.max.x.toFixed(2)}, the plate's columns put it at ${wa.toFixed(2)}..${wb.toFixed(2)}`);
}
}
const plateTrace=(what,R,cols)=>{
if(!(R&&Array.isArray(R.colRange)))return;
const T=R.trace;
if(!(T&&Array.isArray(T.rows)&&T.rows.length>=3&&T.stepCol&&T.maxStepRows>0&&Array.isArray(T.fit)&&T.fit.length>=2&&Array.isArray(cols)&&cols.length===R.rows.length)){
say(v.id,'a plate read fitted over columns with no trace',`${what}: colRange ${R.colRange.join('-')} is recorded and trace {fromCol, stepCol, rows, maxStepRows, fit} is absent or out of shape, so the fit cannot be checked against the rows it was fitted to`);return;}
const fit=c=>T.fit.reduce((a,k)=>a*c+k,0);
let prev=-1,worst=0,wAt=null,off=0,oAt=null,n=0,ss=0,cLo=Infinity,cHi=-Infinity;
T.rows.forEach((r,i)=>{
if(r===null||r===undefined)return;
const c=T.fromCol+i*T.stepCol,e=r-fit(c);
n++;ss+=e*e;cLo=Math.min(cLo,c);cHi=Math.max(cHi,c);
if(Math.abs(e)>Math.abs(off)){off=e;oAt=c;}
if(prev>=0){const d=Math.abs(r-T.rows[prev])/(i-prev);if(d>worst){worst=d;wAt=c;}}
prev=i;
});
if(worst>T.maxStepRows)say(v.id,'a plate trace that steps onto another line',`${what}: the trace steps ${worst.toFixed(2)} rows per ${Math.abs(T.stepCol)} columns at column ${wAt}, over its limit of ${T.maxStepRows}`);
if(Math.abs(off)>2.0)say(v.id,'a plate fit that leaves its trace',`${what}: the trace's row at column ${oAt} stands ${off.toFixed(2)} px off the fit`);
cols.forEach((c,e)=>{if(Math.abs(R.rows[e]-fit(c))>.15)say(v.id,'a plate read whose end rows are not its fit',`${what}: row ${R.rows[e]} at column ${c}, the trace's fit gives ${fit(c).toFixed(2)}`);});
if(cLo!==Math.min(...R.colRange)||cHi!==Math.max(...R.colRange))say(v.id,'a plate read whose column range is not its trace',`${what}: colRange ${R.colRange.join('-')}, the kept trace spans ${cLo}-${cHi}`);
const rms=Math.sqrt(ss/ Math.max(1,n));
if(typeof R.rmsPx==='number'&&Math.abs(rms-R.rmsPx)>.05)say(v.id,'a plate read whose rms is not its trace',`${what}: rmsPx ${R.rmsPx}, the kept trace's rms about the fit is ${rms.toFixed(2)}`);
};
if(H.islands.plate)for(const isl of(IL||[])){
if(!(isl&&Array.isArray(isl.topM)&&isl.topM.length===2&&Array.isArray(isl.u)))continue;
const TR=isl.topRead;
if(!(TR&&Array.isArray(TR.rows)&&TR.rows.length===2&&Array.isArray(TR.datumRows)&&TR.datumRows.length===2&&typeof TR.datumM==='number'&&TR.pxPerM>0)){
say(v.id,'an island top under a plate datum with no read',`${isl.name}: hull.islands.plate is present and isl.topRead is absent or out of shape, so topM ${isl.topM.join('/')} m is not a reading`);continue;}
for(const e of[0,1]){
const want=TR.datumM+(TR.datumRows[e]-TR.rows[e])/ TR.pxPerM;
if(Math.abs(isl.topM[e]-want)>.05)say(v.id,'an island top off its plate read',`${isl.name} ${e ? 'aft' : 'fwd'} end: topM ${isl.topM[e]} m, the plate's row ${TR.rows[e]} over datum row ${TR.datumRows[e]} (${TR.datumM} m) at ${TR.pxPerM} px/m reads ${want.toFixed(2)} m`);
}
plateTrace(`${isl.name} top`,TR,isl.cols);
const grp=groups.find(q=>q.name===isl.name);
if(!grp)continue;
const xa=loftDeckX(H,isl.u[0]),xb=loftDeckX(H,isl.u[1]);
const P4=new THREE.Vector3(),endTop=[-Infinity,-Infinity];
grp.o.updateMatrixWorld(true);
grp.o.traverse(o=>{if(!o.isMesh)return;const pa=o.geometry.attributes.position;
for(let i=0;i<pa.count;i++){P4.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);
if(P4.x>=xa-.05&&P4.x<=xa+1.5)endTop[0]=Math.max(endTop[0],P4.y);
if(P4.x<=xb+.05&&P4.x>=xb-1.5)endTop[1]=Math.max(endTop[1],P4.y);}});
for(const e of[0,1])
if(!(Math.abs(endTop[e]-isl.topM[e])<=.15))say(v.id,'an island built off its top at one end',`${isl.name} ${e ? 'aft' : 'fwd'} end: built top ${endTop[e].toFixed(2)} m within 1.5 m of x ${(e ? xb : xa).toFixed(2)}, record ${isl.topM[e]} m`);
}
{
const WL=H.islands.wells;
if(!WL&&!(H.deck&&H.deck.belowSheerM>0))say(v.id,'islands with wells and no bulwark record','hull.islands has no wells and the deck lies at the sheer, so the shell between the islands ends at the deck');
if(WL&&!(H.islands.wellsProvenance&&H.islands.wellsProvenance.length>20))say(v.id,'wells with no provenance','hull.islands.wellsProvenance absent');
const uAtX=x=>{let a=0,b=1;for(let i=0;i<40;i++){const m=(a+b)/2;if(loftDeckX(H,m)<x)a=m;else b=m;}return(a+b)/2;};
const P5=new THREE.Vector3();
for(const w of(WL||[])){
const ok=w&&typeof w.name==='string'&&Array.isArray(w.u)&&w.u.length===2&&w.u[0]>=0&&w.u[1]<=1&&w.u[1]>w.u[0]
&&Array.isArray(w.topM)&&w.topM.length===2&&w.topM.every(t=>typeof t==='number');
if(!ok){say(v.id,'a well declared out of shape',`${JSON.stringify(w).slice(0, 120)}; want {name, u: [a, b], topM: [fwd, aft]}`);continue;}
for(const e of[0,1])if(w.topM[e]<H2.sheer(w.u[e])+.3)say(v.id,"a well's bulwark top under the deck",`${w.name} ${e ? 'aft' : 'fwd'} end: topM ${w.topM[e]} m, the sheer ${H2.sheer(w.u[e]).toFixed(2)} m`);
const TR=w.topRead;
if(!(TR&&Array.isArray(TR.rows)&&TR.rows.length===2&&Array.isArray(TR.datumRows)&&TR.datumRows.length===2&&typeof TR.datumM==='number'&&TR.pxPerM>0))
say(v.id,"a well's bulwark top with no read",`${w.name}: topRead absent or out of shape, so topM ${w.topM.join('/')} m is not a reading`);
else for(const e of[0,1]){
const want=TR.datumM+(TR.datumRows[e]-TR.rows[e])/ TR.pxPerM;
if(Math.abs(w.topM[e]-want)>.05)say(v.id,"a well's bulwark top off its plate read",`${w.name} ${e ? 'aft' : 'fwd'} end: topM ${w.topM[e]} m, row ${TR.rows[e]} over datum row ${TR.datumRows[e]} reads ${want.toFixed(2)} m`);
}
if(TR)plateTrace(`${w.name} bulwark top`,TR,w.cols);
const xa=loftDeckX(H,w.u[0]),xb=loftDeckX(H,w.u[1]);
let grp=null;
g.traverse(o=>{const pt=o.userData&&o.userData.part;if(pt&&pt.key==='wellBulwark'&&pt.name===w.name+' bulwark')grp=o;});
if(!grp){say(v.id,'a well recorded and its bulwark not built',`${w.name}: no wellBulwark group named '${w.name} bulwark'`);continue;}
const endTop=[-Infinity,-Infinity];let out=0,worstInset=0,insetX=0;
grp.updateMatrixWorld(true);
grp.traverse(o=>{if(!o.isMesh)return;const pa=o.geometry.attributes.position;
for(let i=0;i<pa.count;i++){P5.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);
if(P5.x<xa-.1||P5.x>xb+.1)out++;
if(P5.x<=xa+1.5)endTop[0]=Math.max(endTop[0],P5.y);
if(P5.x>=xb-1.5)endTop[1]=Math.max(endTop[1],P5.y);
const u=uAtX(P5.x);if(P5.y<H2.sheer(u)+.2)continue;
const inset=Math.abs(Math.abs(SHIPS_HULL.surfacePoint(H,H2,u,1)[2])-Math.abs(P5.z));
if(inset>worstInset){worstInset=inset;insetX=P5.x;}}});
for(const e of[0,1])if(!(Math.abs(endTop[e]-w.topM[e])<=.15))say(v.id,"a well's bulwark built off its top",`${w.name} ${e ? 'aft' : 'fwd'} end: built ${endTop[e].toFixed(2)} m, record ${w.topM[e]} m`);
if(out)say(v.id,"a well's bulwark built past its span",`${w.name}: ${out} vertices outside x ${xa.toFixed(2)}..${xb.toFixed(2)}`);
if(worstInset>.05)say(v.id,"a well's bulwark standing off the shell",`${w.name}: a vertex at x ${insetX.toFixed(1)} stands ${worstInset.toFixed(2)} m off the shell's half-breadth`);
const xm=(xa+xb)/2,um=uAtX(xm),wantMid=H2.wellTop(um);
let capMid=-Infinity,over=0,overBy=0;
g.traverse(o=>{if(!o.isMesh)return;const pt=tagOf(o);if(!pt||pt.key!=='rail')return;
o.updateMatrixWorld(true);const pa=o.geometry.attributes.position;
for(let i=0;i<pa.count;i++){P5.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);
if(P5.x<xa+.5||P5.x>xb-.5)continue;
if(Math.abs(P5.x-xm)<2.0)capMid=Math.max(capMid,P5.y);
const wt=H2.wellTop(uAtX(P5.x));if(wt!==null&&P5.y>wt+.15){over++;overBy=Math.max(overBy,P5.y-wt);}}});
if(!(Math.abs(capMid-wantMid)<=.15))say(v.id,"a well's capping off its bulwark top",`${w.name}: the rail tops out at ${capMid.toFixed(2)} m at x ${xm.toFixed(1)}, the bulwark line ${wantMid.toFixed(2)} m`);
if(over)say(v.id,"a well's capping standing over its bulwark top",`${w.name}: ${over} rail vertices up to ${overBy.toFixed(2)} m over the line`);
}
if(WL){
const capH=H.capM?H.capM:H.beam*.016*1.6;
const rcW=new THREE.Raycaster();
const meshesOf=(key,name)=>{const out=[];g.traverse(o=>{if(!o.isMesh)return;const pt=tagOf(o);if(pt&&pt.key===key&&(!name||pt.name===name))out.push(o);});return out;};
g.updateMatrixWorld(true);
const shoot=(meshes,u,y,sgn)=>{
const x=loftDeckX(H,u),half=Math.abs(SHIPS_HULL.surfacePoint(H,H2,u,1)[2]);
rcW.set(new THREE.Vector3(x,y,sgn*(half+3)),new THREE.Vector3(0,0,-sgn));
const hit=rcW.intersectObjects(meshes,false)[0];
return hit?{off:sgn*hit.point.z-half,o:hit.object}:null;
};
for(const w of WL){
if(!w||!Array.isArray(w.u))continue;
if(w.topRead&&!Array.isArray(w.ports)){say(v.id,"a plate-read well with its wash ports unanswered",`${w.name}: topRead is recorded and ports is absent; the plate draws or does not draw ports, and the record must say which`);continue;}
const PL=w.ports||[];
if(PL.length&&!(H.islands.portsProvenance&&H.islands.portsProvenance.length>20))say(v.id,'wash ports with no provenance','hull.islands.portsProvenance absent');
const sheets=meshesOf('wellBulwark',w.name+' bulwark'),fits=meshesOf('washPort',w.name+' wash ports');
if(PL.length&&!fits.length)say(v.id,'wash ports recorded and no fittings built',`${w.name}: no washPort group named '${w.name} wash ports'`);
PL.forEach((p,pi)=>{
const ok=p&&Array.isArray(p.u)&&p.u.length===2&&p.u[0]>=w.u[0]&&p.u[1]<=w.u[1]&&p.u[1]>p.u[0]&&p.topM>p.bottomM&&(p.doors==='closed'||p.doors==='removed');
if(!ok){say(v.id,'a wash port declared out of shape',`${w.name} port ${pi}: ${JSON.stringify(p).slice(0, 140)}`);return;}
const R=p.read;
if(!(R&&R.pxPerM>0&&typeof R.lineUnderRow==='number'&&typeof R.bottomRow==='number'&&typeof R.datumRow==='number'))say(v.id,'a wash port with no read',`${w.name} port ${pi}`);
else{
const tW=R.datumM+(R.datumRow-R.lineUnderRow)/ R.pxPerM,bW=R.datumM+(R.datumRow-R.bottomRow)/ R.pxPerM;
if(Math.abs(tW-p.topM)>.05||Math.abs(bW-p.bottomM)>.05)say(v.id,'a wash port off its plate read',`${w.name} port ${pi}: top ${p.topM}/${tW.toFixed(2)}, bottom ${p.bottomM}/${bW.toFixed(2)} m`);
}
if(p.doors==='removed'&&!(Array.isArray(p.bars)&&p.bars.length&&p.bars.every(f=>f>0&&f<1)))say(v.id,'an open wash port with no bars recorded',`${w.name} port ${pi}`);
const um=(p.u[0]+p.u[1])/2;
const lo=Math.max(p.bottomM,H2.sheer(um)-.02),hi=Math.min(p.topM,H2.wellTop(um)-capH),ym=(lo+hi)/2;
if(!(hi-lo>=.4))say(v.id,'a wash port with no room under the capping',`${w.name} port ${pi}: the opening runs ${lo.toFixed(2)}..${hi.toFixed(2)} m`);
for(const sgn of[1,-1]){
const sh=shoot(sheets,um,ym,sgn);
if(sh&&Math.abs(sh.off)<.5)say(v.id,'a wash port not cut through the bulwark',`${w.name} port ${pi}, ${sgn > 0 ? '+z' : '-z'} side: the plating stands across it at the opening's mid-height ${ym.toFixed(2)} m`);
if(p.doors==='closed'){
const d=shoot(fits.filter(o=>o.userData.washPort&&o.userData.washPort.side===sgn&&!o.userData.washPort.what),um,ym,sgn);
if(!d||d.off<-.01||d.off>.06)say(v.id,'a closed wash port with no door over it',`${w.name} port ${pi}, ${sgn > 0 ? '+z' : '-z'} side: ${d ? 'door ' + d.off.toFixed(3) + ' m off the shell' : 'the ray meets no door'}`);
}else{
const bars=fits.filter(o=>o.userData.washPort&&o.userData.washPort.side===sgn&&o.userData.washPort.what==='bar'
&&Math.abs(o.userData.washPort.u[0]-p.u[0])<1e-6);
if(bars.length!==p.bars.length)say(v.id,"an open wash port's bars not built",`${w.name} port ${pi}, ${sgn > 0 ? '+z' : '-z'} side: ${bars.length} bars, the record ${p.bars.length}`);
for(const b of bars){const by=b.getWorldPosition(new THREE.Vector3()).y;if(by<lo-.02||by>hi+.02)say(v.id,"a wash port's bar outside its opening",`${w.name} port ${pi}: a bar at ${by.toFixed(2)} m, the opening ${lo.toFixed(2)}..${hi.toFixed(2)}`);}
}
}
let capLow=Infinity,capX=0;
g.traverse(o=>{if(!o.isMesh)return;const pt=tagOf(o);if(!pt||pt.key!=='rail')return;const pa=o.geometry.attributes.position;
const xa=loftDeckX(H,p.u[0]),xb=loftDeckX(H,p.u[1]);
for(let i=0;i<pa.count;i++){P5.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);if(!(P5.x>xa+.3&&P5.x<xb-.3))continue;
const hiAt=Math.min(p.topM,H2.wellTop(uAtX(P5.x))-capH),d=P5.y-hiAt;
if(d<capLow){capLow=d;capX=P5.x;}}});
if(capLow<-.02)say(v.id,'a capping hanging over a wash port',`${w.name} port ${pi}: at x ${capX.toFixed(1)} the rail comes ${(-capLow).toFixed(2)} m down over the opening's top`);
});
const gaps=[];
const PS=PL.filter(p=>p&&Array.isArray(p.u)).map(p=>p.u).sort((a,b)=>a[0]-b[0]);
for(let i=0;i+1<PS.length;i++)gaps.push((PS[i][1]+PS[i+1][0])/2);
if(PS.length)gaps.push((w.u[0]+PS[0][0])/2);
for(const ug of gaps)for(const sgn of[1,-1]){
const ym=(H2.sheer(ug)+H2.wellTop(ug))/2,sh=shoot(sheets,ug,ym,sgn);
if(!sh||Math.abs(sh.off)>.06)say(v.id,"a well's plating missing between its ports",`${w.name} at u ${ug.toFixed(4)}, ${sgn > 0 ? '+z' : '-z'}: ${sh ? sh.off.toFixed(2) + ' m off the shell' : 'the ray meets nothing'}`);
}
}
}
}
for(const q of groups)if(!(IL||[]).some(isl=>isl&&isl.name===q.name))say(v.id,'a forecast group named for no island',`'${q.name}' built on a hull whose islands are ${(IL || []).map(i => i && i.name).join(', ')}`);
}
if(H.stationRead){
const headOf=mi=>{let hd=-Infinity;g.traverse(o=>{const sg=o.isMesh&&o.userData.seg;if(sg&&sg.mi===mi)hd=Math.max(hd,sg.headY);});return hd;};
(H.masts||[]).forEach((mk,mi)=>{
if(!(mk.rig==='pole'||mk.rig==='none'))return;
if(mk.truckWLM===undefined){say(v.id,'a pole with no truck read on a plate-read hull',`mast ${mi} at u ${mk.at}: the stations were read off the plate and the truck was not`);return;}
const tr=mk.truckRead;
if(!(tr&&tr.pxPerM>0&&typeof tr.topRow==='number'&&typeof tr.wlRow==='number')){say(v.id,'a truck height with no rows',`mast ${mi}: truckWLM ${mk.truckWLM} m and no truckRead`);return;}
const want=(tr.wlRow-tr.topRow)/ tr.pxPerM;
if(Math.abs(mk.truckWLM-want)>.05)say(v.id,'a truck off its plate read',`mast ${mi}: truckWLM ${mk.truckWLM} m, the plate's row ${tr.topRow} over waterline row ${tr.wlRow} reads ${want.toFixed(2)} m`);
const hd=headOf(mi);
if(!(Math.abs(hd-mk.truckWLM)<=.15))say(v.id,'a pole built off its read truck',`mast ${mi}: the highest segment's head stands at ${isFinite(hd) ? hd.toFixed(2) : 'nothing'} m, the read ${mk.truckWLM} m`);
});
}
{
const setsSail=(H.masts||[]).some(m=>m.rig&&m.rig!=='pole'&&m.rig!=='none')||!!H.headsails;
if(!setsSail&&H.build!=='dugout'){
if(typeof SW_STAGE_CARD!=='function')say(v.id,'a stage card the audit cannot ask','window.SW_STAGE_CARD is not defined');
else{
if(!H.machinery)say(v.id,'a hull that sets no sail with no machinery record','hull.machinery is absent, so her last stage card cannot say what drives her');
else if(!H.machineryProvenance)say(v.id,'a machinery record with no provenance','hull.machinery has no machineryProvenance');
const SKIP=new Set(['deck','rail','waterway','islandRail','stair']);
const by={};
g.traverse(o=>{const p=o.userData&&o.userData.part;if(p&&p.stage>=3)(by[p.stage]=by[p.stage]||[]).push({key:p.key,name:p.name});});
for(let st=3;st<=7;st++){
const card=SW_STAGE_CARD(v,st,by[st]||[]);
const txt=card?card[0]+' — '+card[1]:'';
if(!card){say(v.id,'a stage with no card',`stage ${st}`);continue;}
if(/canvas|topgallant|ratline|yards crossed|bent on|driven by the wind|fidded|doubling/i.test(txt))
say(v.id,'a sailing card on a hull that sets no sail',`stage ${st}: "${txt.slice(0, 120)}"`);
const adds=(by[st]||[]).some(p=>!SKIP.has(p.key));
if(adds!==/Added at this stage/.test(txt))
say(v.id,'a stage card that does not say what the stage adds',`stage ${st}: the built hull adds ${adds ? [...new Set((by[st] || []).filter(p => !SKIP.has(p.key)).map(p => p.key))].join(', ') : 'nothing'}; the card reads "${txt.slice(0, 120)}"`);
if(st===7&&H.machinery&&txt.indexOf(H.machinery)<0)
say(v.id,'a last stage card without her machinery',`stage 7 reads "${txt.slice(0, 120)}"`);
}
}
}
if(H.build!=='dugout'&&typeof SW_STAGE_CARD==='function'){
const k0=SW_STAGE_CARD(v,0,[]);
if(!k0||k0[0]!=='Keel laid')say(v.id,'a keel stage that is not the keel',`stage 0 reads "${k0 ? k0.join(' — ').slice(0, 100) : 'nothing'}"`);
else if((H.build==='steel'||H.build==='iron')&&/timber/i.test(k0[1]))say(v.id,'a metal keel told it is a timber',`stage 0 reads "${k0[1].slice(0, 100)}"`);
}
if(setsSail&&H.build!=='dugout'){
if(typeof SW_STAGE_CARD!=='function')say(v.id,'a stage card the audit cannot ask','window.SW_STAGE_CARD is not defined');
else{
const by={};
g.traverse(o=>{const p=o.userData&&o.userData.part;if(!p||p.stage<3)return;
const sg=o.userData.seg;
(by[p.stage]=by[p.stage]||[]).push(sg?{key:p.key,name:p.name,mi:sg.mi,si:sg.si}:{key:p.key,name:p.name});});
const rigs=new Set((H.masts||[]).map(m=>m.rig));
const rigs7=new Set(rigs),rigsF=new Set(rigs);
if((H.masts||[]).some(m=>m.rig==='square'&&m.lateenMizzen)){rigs7.add('lateen');rigsF.add('lateen');}
if((H.masts||[]).some(m=>m.rig==='square'&&m.spanker))rigs7.add('gaff');
const card={};
for(let st=3;st<=7;st++){
const c=SW_STAGE_CARD(v,st,by[st]||[]);
if(!c){say(v.id,'a stage with no card',`stage ${st}`);continue;}
card[st]=c[0]+' — '+c[1];
const has=k=>(by[st]||[]).some(p=>p.key===k);
const claim=(what,said,built)=>{if(said!==built)
say(v.id,'a sailing stage card that misstates what the stage adds',
`stage ${st}: the card ${said ? 'names' : 'omits'} ${what}, which the built hull ${built ? 'adds' : 'does not add'} here: "${card[st].slice(0, 140)}"`);};
claim('guns',/\bguns\b/i.test(card[st]),has('gun'));
claim('a stern rudder',/a rudder hung/i.test(card[st]),has('rudder'));
claim('quarter rudders',/quarter rudder/i.test(card[st]),has('quarterRudder'));
claim('ratlines',/ratline/i.test(card[st]),has('ratline'));
claim('braces',/\bbraces\b/i.test(card[st]),has('brace'));
if(/driven by the wind rather than carried/i.test(card[st]))say(v.id,'a sailing stage card that gestures',`stage ${st}: "${card[st].slice(0, 120)}"`);
if(st===4){
const pcs={};
for(const p of by[4]||[])if(p.key==='mast'&&p.mi!==undefined)pcs[p.mi]=Math.max(pcs[p.mi]||0,(p.si||0)+1);
const vals=Object.values(pcs);
claim('a fidded piece',/\bfid\b|fidded|topmast|topgallant/i.test(card[st]),vals.some(n=>n>1));
const bare=(by[4]||[]).some(p=>p.key==='mast'&&p.mi===undefined&&/mast$/i.test(p.name));
claim('a single pole',/single pole/i.test(card[st]),vals.some(n=>n===1)||bare);
}
if(st===5){
claim('shrouds',/^Rigged — Shrouds run/.test(card[st]),has('shroud'));
claim('stays',/\bStays hold\b/.test(card[st]),has('stay'));
}
if(st>=6){
const RIGW={square:/square/i,lateen:/lateen/i,gaff:/\bgaffs?\b/i,junk:/batten/i,crabclaw:/crab-claw/i};
const rigs6=new Set(rigs);if((H.masts||[]).some(m=>m.rig==='square'&&m.lateenMizzen))rigs6.add('lateen');
for(const[rig,re]of Object.entries(RIGW))claim(`the ${rig} rig`,re.test(card[st]),(st===7?rigs7:rigs6).has(rig));
}
}
if(typeof SW_FURLED_CARD==='function'){
const f=SW_FURLED_CARD(v);
const txt=f[0]+' — '+f[1];
const RIGF={square:/square sails/i,lateen:/lateen/i,gaff:/gaff sails/i,junk:/battened/i,crabclaw:/crab-claw/i};
for(const[rig,re]of Object.entries(RIGF))if(re.test(txt)!==rigsF.has(rig))
say(v.id,'a furled card that misnames her rig',`the ${rig} rig is ${rigsF.has(rig) ? 'carried and not named' : 'named and not carried'}: "${txt.slice(0, 140)}"`);
const gmF=(H.masts||[]).filter(m=>m.rig==='gaff');
const nBr=gmF.filter(m=>m.gaffStow==='brailed'||m.furlStow==='brailed').length;
if(nBr&&!/brailed/i.test(txt))say(v.id,'a furled card that lowers a brailed gaff',`${nBr} gaff mast(s) stow by brails and the card does not say so: "${txt.slice(0, 160)}"`);
if(gmF.length>nBr&&!/lowered onto their booms/i.test(txt))say(v.id,'a furled card that leaves a lowered gaff unsaid',`${gmF.length - nBr} gaff mast(s) lower the gaff onto the boom and the card does not say so: "${txt.slice(0, 160)}"`);
if(gmF.length===nBr&&/lowered onto their booms/i.test(txt))say(v.id,'a furled card that lowers a brailed gaff',`every gaff mast stows by brails and the card says the gaffs are lowered: "${txt.slice(0, 160)}"`);
const spF=(H.masts||[]).filter(m=>m.rig==='square'&&m.spanker);
if(spF.length){
const allBr=spF.every(m=>m.furlStow==='brailed');
if(!/spanker/i.test(txt))say(v.id,'a furled card that leaves the spanker unsaid',`${spF.length} spanker(s) carried and the card does not name one: "${txt.slice(0, 200)}"`);
else if(allBr!==/spanker is brailed/i.test(txt))say(v.id,'a furled card that stows the spanker the wrong way',`the record ${allBr ? 'brails' : 'lowers'} the spanker: "${txt.slice(0, 200)}"`);
}else if(/spanker/i.test(txt))say(v.id,'a furled card that names a spanker she does not carry',`"${txt.slice(0, 200)}"`);
}else say(v.id,'a furled card the audit cannot ask','window.SW_FURLED_CARD is not defined');
}
}
}
if(H.sheerRead){
const SR=H.sheerRead,ST=SR.stations;
if(!(Array.isArray(ST)&&ST.length>=2&&Array.isArray(SR.rows)&&SR.rows.length===ST.length&&Array.isArray(SR.datumRows)&&SR.datumRows.length===ST.length&&SR.pxPerM>0&&typeof SR.datumM==='number'))
say(v.id,'a deck line read with no rows','hull.sheerRead needs stations, rows and datumRows of one length, datumM and pxPerM');
else{
const HS=SHIPS_HULL.hullSurface(H);
const inIsland=u=>((H.islands&&H.islands.list)||[]).some(isl=>isl&&Array.isArray(isl.u)&&u>=isl.u[0]-.01&&u<=isl.u[1]+.01);
const P5=new THREE.Vector3();
const near=ST.map(()=>NaN),far=ST.map(()=>-1),xs=ST.map(([u])=>loftDeckX(H,u));
g.updateMatrixWorld(true);
g.traverse(o=>{if(!o.isMesh)return;const pt=tagOf(o);if(!pt||pt.key!=='deck')return;
const pa=o.geometry.attributes.position;
for(let i=0;i<pa.count;i++){P5.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);
for(let j=0;j<ST.length;j++)if(Math.abs(P5.x-xs[j])<=.5&&Math.abs(P5.z)>far[j]){far[j]=Math.abs(P5.z);near[j]=P5.y;}}});
ST.forEach(([u,m],j)=>{
const want=SR.datumM+(SR.datumRows[j]-SR.rows[j])/ SR.pxPerM;
if(Math.abs(m-want)>.05)say(v.id,'a deck line station off its plate read',`u ${u}: ${m} m, the plate's row ${SR.rows[j]} over datum row ${SR.datumRows[j]} reads ${want.toFixed(2)} m`);
if(Math.abs(HS.sheer(u)-m)>.05)say(v.id,'a sheer drawn off its read deck line',`u ${u}: hullSurface sheer ${HS.sheer(u).toFixed(2)} m, the read ${m} m`);
const atBreak=((SR.trace&&SR.trace.breakStations)||[]).some(b=>Math.abs(b-u)<1e-6);
if(u>.02&&u<.98&&!inIsland(u)&&!atBreak&&!(Math.abs(near[j]-m)<=.15))
say(v.id,'a deck built off its read deck line',`u ${u}: the deck's outermost vertex within 0.5 m of x ${xs[j].toFixed(2)} stands at ${near[j].toFixed(2)} m, the read ${m} m`);
});
const TR=SR.trace;
if(!(TR&&Array.isArray(TR.rows)&&TR.rows.length>=2&&TR.stepCol&&TR.maxStepRows>0&&Array.isArray(SR.cols)&&SR.cols.length===ST.length))
say(v.id,'a deck line read with no trace','hull.sheerRead needs trace {fromCol, stepCol, rows, maxStepRows} and cols, so the fit can be checked against the raw rows');
else{
const BRK=new Set();
for(const b of(TR.breaks||[])){
if(!(b&&b.col>0&&typeof b.why==='string'&&b.why.length>10))say(v.id,'a deck line break with no reason',`trace.breaks entry ${JSON.stringify(b)} needs a column and a reason`);
else BRK.add(b.col);
}
let worst=0,at=null;
for(let i=1;i<TR.rows.length;i++){const cI=TR.fromCol+i*TR.stepCol;if(BRK.has(cI))continue;const dd=Math.abs(TR.rows[i]-TR.rows[i-1]);if(dd>worst){worst=dd;at=cI;}}
if(worst>TR.maxStepRows)
say(v.id,'a deck line trace that steps onto another line',`the trace steps ${worst.toFixed(2)} rows at column ${at}, over its limit of ${TR.maxStepRows}`);
const lastCol=TR.fromCol+(TR.rows.length-1)*TR.stepCol,cMin=Math.min(TR.fromCol,lastCol),cMax=Math.max(TR.fromCol,lastCol);
ST.forEach(([u],j)=>{
const c=SR.cols[j];if(!(c>=cMin&&c<=cMax))return;
const f=(c-TR.fromCol)/ TR.stepCol,i0=Math.min(TR.rows.length-2,Math.floor(f)),t=f-i0;
let tr=TR.rows[i0]*(1-t)+TR.rows[i0+1]*t;
if(TR.stationWindowCols>0){
const nb=TR.rows.filter((_,k)=>Math.abs(TR.fromCol+k*TR.stepCol-c)<=TR.stationWindowCols).sort((x,y)=>x-y);
if(nb.length)tr=nb.length%2?nb[(nb.length-1)/2]:(nb[nb.length/2-1]+nb[nb.length/2])/2;
}
if(Math.abs(SR.rows[j]-tr)>2.0)
say(v.id,'a deck line station off its own trace',`u ${u}: the station's row ${SR.rows[j]} is ${(SR.rows[j] - tr).toFixed(2)} px off the trace's ${tr.toFixed(2)} at column ${c}`);
});
}
}
}
if(H.sheerTable){
const T=H.sheerTable,F=a=>Array.isArray(a)?a[0]+a[1]/12:NaN,FT=.3048;
const HS=SHIPS_HULL.hullSurface(H),P=SHIPS_HULL.steelPerpendiculars(H,HS);
if(!(P&&P.lpp>0)||!T.gunDeckOverRabbetFt||!T.deadFlatAbaftFpFt)
say(v.id,'a tabled deck line with no frame','hull.sheerTable needs gunDeckOverRabbetFt, deadFlatAbaftFpFt and perpendiculars that place both ends');
else{
const uAt=x=>{let a=-.2,b=1.2;for(let i=0;i<60;i++){const m=(a+b)/2;if((m-.5)*H.lwl+HS.rake(m)<x)a=m;else b=m;}return Math.min(1,Math.max(0,(a+b)/2));};
const gd=T.gunDeckOverRabbetFt,ufp=uAt(P.fp),uap=uAt(P.ap),udf=uAt(P.fp+F(T.deadFlatAbaftFpFt)*FT);
const dDf=HS.deck(udf);
for(const[nm,u,want]of[['foremost',ufp,(F(gd.afore)-F(gd.midships))*FT],['after',uap,(F(gd.abaft)-F(gd.midships))*FT]]){
const got=HS.deck(u)-dDf;
if(Math.abs(got-want)>.03)say(v.id,'a deck rising off its table',`the deck rises ${got.toFixed(3)} m from dead-flat (u ${udf.toFixed(3)}) to the ${nm} perpendicular (u ${u.toFixed(3)}); the table gives ${want.toFixed(3)} m`);
}
let far=-1,yNear=NaN;const xdf=(udf-.5)*H.lwl+HS.rake(udf),P6=new THREE.Vector3();
g.updateMatrixWorld(true);
g.traverse(o=>{if(!o.isMesh)return;const pt=tagOf(o);if(!pt||pt.key!=='deck')return;
const pa=o.geometry.attributes.position;
for(let i=0;i<pa.count;i++){P6.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);
if(Math.abs(P6.x-xdf)<=.5&&Math.abs(P6.z)>far){far=Math.abs(P6.z);yNear=P6.y;}}});
if(!(Math.abs(yNear-dDf)<=.15))say(v.id,'a deck built off its tabled line',`the deck's outermost vertex within 0.5 m of dead-flat (x ${xdf.toFixed(2)}) stands at ${yNear} m, hullSurface's deck ${dDf.toFixed(3)} m`);
const W1=F(gd.midships)-F(T.gunRoundUpFt)+F(T.lowerSillOverPlankFt)-F(T.lowerPortsOverWaterFt);
const W2=F(T.loadDraughtFt)-F(T.keelDeepFt)-F(T.falseKeelFt);
if(!(Math.abs(W1-W2)<=.25))say(v.id,'a table whose two waterlines disagree',`the sills give the waterline ${W1.toFixed(2)} ft over the rabbet and the draught ${W2.toFixed(2)} ft`);
const steelDeck=(F(gd.midships)+F(T.betweenDecksFt&&T.betweenDecksFt.midships)+F(T.upperPlankFt)-F(T.upperRoundUpFt)-W1)*FT;
if(!(Math.abs(dDf-steelDeck)<=.15)&&!(typeof T.contested==='string'&&/LEVEL/.test(T.contested)&&typeof T.levelProvenance==='string'&&T.levelProvenance.length>40))
say(v.id,'a deck level off its table, unstated',`the deck at dead-flat stands ${dDf.toFixed(2)} m over the water and Steel's ${steelDeck.toFixed(2)} m on his own waterline; sheerTable.contested must state the LEVEL and levelProvenance derive it`);
}
}
for(const isl of((H.islands&&H.islands.list)||[]))if(isl.poop){
const P=isl.poop,Hp=SHIPS_HULL.hullSurface(H),xA=u=>(u-.5)*H.lwl+Hp.rake(u);
let dk=null,fr=null;g.updateMatrixWorld(true);
g.traverse(o=>{if(o.userData.poopDeck)dk=o;if(o.userData.poopFront)fr=o;});
if(!dk){say(v.id,'a recorded roundhouse not built',P.name);continue;}
const invR=new THREE.Matrix4().copy(g.matrixWorld).invert(),q=new THREE.Vector3(),pts=[];
const a=dk.geometry.attributes.position,M=new THREE.Matrix4().multiplyMatrices(invR,dk.matrixWorld);
for(let i=0;i<a.count;i++)pts.push(q.fromBufferAttribute(a,i).applyMatrix4(M).clone());
const xF=Math.min(...pts.map(t=>t.x)),xE=xA(isl.u[1]);
if(Math.abs(xE-xF-P.lengthM)>.1)say(v.id,'a roundhouse off its length',`${P.name}: ${(xE - xF).toFixed(2)} m, the record ${P.lengthM}`);
const uAtX=x=>{let m0=isl.u[0],m1=isl.u[1];for(let k=0;k<40;k++){const m=(m0+m1)/2;if(xA(m)<x)m0=m;else m1=m;}return(m0+m1)/2;};
const uF=uAtX(xE-P.lengthM),want=u=>{const t=(u-uF)/(isl.u[1]-uF);return Hp.islandDeck(u)+P.overDeckM[0]+(P.overDeckM[1]-P.overDeckM[0])*t;};
const col=new Map();for(const t of pts){const k=t.x.toFixed(3);if(!col.has(k))col.set(k,[]);col.get(k).push(t);}
let worst=0,at=null;
for(const c of col.values()){const u=uAtX(c[0].x);if(u>.98)continue;
const hw=Math.max(...c.map(t=>Math.abs(t.z)));
for(const t of c){const e=Math.abs(t.y-want(u)-(P.roundUpM||0)*(1-(t.z/ hw)*(t.z/ hw)));if(e>worst){worst=e;at=u;}}}
if(worst>.03)say(v.id,'a roundhouse deck off its recorded height',`${P.name}: ${worst.toFixed(3)} m off at u ${at.toFixed(3)}`);
const over=Hp.islandTop(uF+.001)-want(uF+.001);
if(!(over>=0&&over<=.3))say(v.id,"a roundhouse's side off its deck",`${P.name}: the top of the side stands ${over.toFixed(2)} m over its deck at the fore end`);
if(!fr)say(v.id,'a roundhouse open at its fore end',`${P.name}: no front bulkhead`);
else{const bb=new THREE.Box3().setFromObject(fr).applyMatrix4(invR),uB=uAtX(bb.min.x);
if(bb.min.y>Hp.islandDeck(uB)+.02||bb.max.y<want(uB)-.1+(P.roundUpM||0)-.3)say(v.id,'a roundhouse front that does not close',`${P.name}: y ${bb.min.y.toFixed(2)}..${bb.max.y.toFixed(2)}`);}
const T=H.sheerTable,D=T&&T.driftsFt,R=T&&T.sheerRailOverRabbetFt,SP2=SHIPS_HULL.steelPerpendiculars(H,Hp);
if(D&&R&&T.waterlineOverRabbetFt&&SP2&&SP2.lpp>0){
const F=z=>z[0]+z[1]/12,xm=F(T.deadFlatAbaftFpFt),xb=SP2.lpp/.3048,ya=F(R.afore),ym=F(R.midships),yb=F(R.abaft);
const k2=((yb-ya)/ xb-(ym-ya)/ xm)/(xb-xm),k1=(ym-ya)/ xm-k2*xm;
const top=x=>{const f=(x-SP2.fp)/.3048;return(ya+k1*f+k2*f*f+F(D.driftRailAft)+F(D.fifeRailAft)+F(D.planksheerAft)+F(D.planksheerThick)-F(T.waterlineOverRabbetFt))*.3048;};
for(const x of[xE-P.lengthM+.02,SP2.ap]){const u=uAtX(x),got=Hp.islandTop(u);
if(Math.abs(got-top(x))>.06)say(v.id,"a roundhouse's side off Steel's drifts",`${P.name}: at x ${x.toFixed(2)} the top stands ${got.toFixed(2)} m over the water, the rails and drifts put it at ${top(x).toFixed(2)}`);}
}
}
if(H.islands){
const Hb=SHIPS_HULL.hullSurface(H),xB=u=>(u-.5)*H.lwl+Hb.rake(u),top=Hb.topDeck||Hb.islandDeck;
g.updateMatrixWorld(true);const invB=new THREE.Matrix4().copy(g.matrixWorld).invert(),q=new THREE.Vector3(),Mb=new THREE.Matrix4();
g.traverse(o=>{if(!o.isMesh||!o.userData.gaffBoom)return;
const a=o.geometry.attributes.position;Mb.multiplyMatrices(invB,o.matrixWorld);
let low=Infinity,at=null,thr=Infinity;const e=o.userData.gaffBoom,A=e.foot,B2=e.clew;
for(let k=0;k<=60;k++){const x=A[0]+(B2[0]-A[0])*k/60,y=A[1]+(B2[1]-A[1])*k/60-H.beam*.016;
if(x>xB(1))continue;let m0=0,m1=1;for(let j=0;j<40;j++){const m=(m0+m1)/2;if(xB(m)<x)m0=m;else m1=m;}
const d=top((m0+m1)/2);if(d!==null&&y-d<low){low=y-d;at=(m0+m1)/2;}}
if(Hb.islandTop(1)!==null&&B2[0]>xB(1)){const y=A[1]+(B2[1]-A[1])*(xB(1)-A[0])/(B2[0]-A[0])-H.beam*.016;thr=y-Hb.islandTop(1);}
if(low<.6)say(v.id,'a boom under the deck it swings over',`its underside stands ${low.toFixed(2)} m over the deck at u ${at.toFixed(3)}`);
if(thr<0)say(v.id,'a boom through the stern',`its underside stands ${(-thr).toFixed(2)} m under the top of the side at the stern`);});
}
if(H.sternLights){
g.updateMatrixWorld(true);let lo=Infinity,hi=-Infinity;
g.traverse(o=>{if(!o.isMesh)return;const pt=tagOf(o);if(!pt)return;const bb=new THREE.Box3().setFromObject(o);
if(pt.key==='sternlight')lo=Math.min(lo,bb.min.y);if(pt.name==='Sternpost')hi=Math.max(hi,bb.max.y);});
if(hi>lo)say(v.id,'a sternpost through the stern lights',`its head stands at y ${hi.toFixed(2)}, the lowest lights' foot at ${lo.toFixed(2)}`);
}
if(H.waleRead){
const WR=H.waleRead,ST=WR.stations,TR=WR.trace;
if(!(Array.isArray(ST)&&ST.length>=2&&Array.isArray(WR.rows)&&WR.rows.length===ST.length&&Array.isArray(WR.datumRows)&&WR.datumRows.length===ST.length
&&Array.isArray(WR.cols)&&WR.cols.length===ST.length&&WR.pxPerM>0&&typeof WR.datumM==='number'
&&TR&&Array.isArray(TR.rows)&&TR.rows.length>=2&&TR.stepCol&&TR.maxStepRows>0&&TR.stationWindowCols>0))
say(v.id,'a wale read with no rows','hull.waleRead needs stations, rows, datumRows and cols of one length, datumM, pxPerM and trace {fromCol, stepCol, rows, maxStepRows, stationWindowCols}');
else{
ST.forEach(([u,m],j)=>{
const want=WR.datumM+(WR.datumRows[j]-WR.rows[j])/ WR.pxPerM;
if(Math.abs(m-want)>.05)say(v.id,'a wale station off its plate read',`u ${u}: ${m} m, the plate's row ${WR.rows[j]} over datum row ${WR.datumRows[j]} reads ${want.toFixed(2)} m`);
});
let worst=0,at=null;
for(let i=1;i<TR.rows.length;i++){const dd=Math.abs(TR.rows[i]-TR.rows[i-1]);if(dd>worst){worst=dd;at=TR.fromCol+i*TR.stepCol;}}
if(worst>TR.maxStepRows)say(v.id,'a wale trace that steps onto another line',`the trace steps ${worst} rows at column ${at}, over its limit of ${TR.maxStepRows}`);
const lastCol=TR.fromCol+(TR.rows.length-1)*TR.stepCol;
ST.forEach(([u],j)=>{
const c=WR.cols[j];if(!(c>=TR.fromCol&&c<=lastCol))return;
const nb=TR.rows.filter((_,k)=>Math.abs(TR.fromCol+k*TR.stepCol-c)<=TR.stationWindowCols).sort((x,y)=>x-y);
if(!nb.length)return;
const md=nb.length%2?nb[(nb.length-1)/2]:(nb[nb.length/2-1]+nb[nb.length/2])/2;
if(Math.abs(WR.rows[j]-md)>2.0)say(v.id,'a wale station off its own trace',`u ${u}: the station's row ${WR.rows[j]} is ${(WR.rows[j] - md).toFixed(2)} px off the trace's ${md} at column ${c}`);
});
const read=[];g.updateMatrixWorld(true);
g.traverse(o=>{const pt=tagOf(o);if(o.isMesh&&pt&&pt.key==='wale'&&o.userData.waleRead)read.push(o);});
if(read.length!==1)say(v.id,'a read wale not drawn',`${read.length} wale meshes carry the read, where the record asks for one`);
else{
const HS=SHIPS_HULL.hullSurface(H),o=read[0],pa=o.geometry.attributes.position,P6=new THREE.Vector3();
ST.forEach(([u,m])=>{
if(u<.05||u>.95)return;
const x=SHIPS_HULL.surfacePoint(H,HS,u,.62+.38*m/ Math.max(.5,HS.sheer(u)))[0];
let sum=0,n=0;
for(let i=0;i<pa.count;i++){P6.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);if(P6.z>0&&Math.abs(P6.x-x)<=.25){sum+=P6.y;n++;}}
if(!n||Math.abs(sum/ n-m)>.10)say(v.id,'a wale built off its read line',`u ${u}: the wale's port vertices within 0.25 m of x ${x.toFixed(2)} stand at ${n ? (sum / n).toFixed(2) : 'nothing'} m, the read ${m} m`);
});
}
}
}
if(H.paintBands){
const BD=H.paintBands.bands;
if(!(Array.isArray(BD)&&BD.length&&BD[0][1]===0&&BD[BD.length-1][2]===1&&BD.every((b,i)=>(b[0]==='black'||b[0]==='ochre')&&b[2]>b[1]&&(i===0||Math.abs(b[1]-BD[i-1][2])<1e-9))))
say(v.id,'a paint band record out of order','hull.paintBands.bands must run from 0 to 1 in touching [black|ochre, from, to] bands');
else{
const HS=SHIPS_HULL.hullSurface(H),P7=new THREE.Vector3();g.updateMatrixWorld(true);
const inK=(kind,f)=>BD.some(b=>b[0]===kind&&f>=b[1]-.01&&f<=b[2]+.01);
const xMid=SHIPS_HULL.surfacePoint(H,HS,.5,.8)[0];
g.traverse(o=>{
const pt=tagOf(o);if(!o.isMesh||!pt||pt.key!=='wale')return;
const pa=o.geometry.attributes.position;let lo=Infinity,hi=-Infinity;
for(let i=0;i<pa.count;i++){P7.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);if(P7.z>0&&Math.abs(P7.x-xMid)<1){lo=Math.min(lo,P7.y);hi=Math.max(hi,P7.y);}}
if(!isFinite(lo))return;
const sh=HS.sheer(.5),fl=lo/ sh,fh=hi/ sh;
if(!BD.some(b=>b[0]==='black'&&fl>=b[1]-.01&&fh<=b[2]+.01))
say(v.id,'a wale across its paint',`a wale amidships runs ${lo.toFixed(2)}–${hi.toFixed(2)} m (${fl.toFixed(3)}–${fh.toFixed(3)} of the sheer), which no black band of the record holds`);
});
let bad=0,n=0,ex='';
g.traverse(o=>{
const pt=tagOf(o);if(!pt||pt.key!=='gun')return;
o.traverse(c=>{if(!c.isMesh)return;n++;
P7.setFromMatrixPosition(c.matrixWorld);
const L=H.loa||H.lwl,u=Math.min(1,Math.max(0,.5+P7.x/ L));
const f=P7.y/ HS.sheer(u);
if(!inK('ochre',f)){bad++;if(!ex)ex=`x ${P7.x.toFixed(1)} at ${P7.y.toFixed(2)} m (${f.toFixed(3)} of the sheer)`;}});
});
if(bad)say(v.id,'a gun out of its ochre band',`${bad} of ${n} barrels stand outside every ochre band of the record, e.g. ${ex}`);
}
}
{
g.updateMatrixWorld(true);
const A6=new THREE.Vector3(),B6=new THREE.Vector3(),C6=new THREE.Vector3(),E1=new THREE.Vector3(),E2=new THREE.Vector3();
const hit={};
g.traverse(o=>{
if(!o.isMesh||!o.material||Array.isArray(o.material)||o.material.side!==THREE.FrontSide||o.userData.facesInboard)return;
const pa=o.geometry&&o.geometry.attributes&&o.geometry.attributes.position;if(!pa)return;
const ix=o.geometry.index,nt=ix?ix.count/3:pa.count/3;if(nt>200000)return;
const flip=o.matrixWorld.determinant()<0;
const cnt={p:[0,0],s:[0,0]};
for(let t=0;t<nt;t++){
A6.fromBufferAttribute(pa,ix?ix.getX(3*t):3*t).applyMatrix4(o.matrixWorld);
B6.fromBufferAttribute(pa,ix?ix.getX(3*t+1):3*t+1).applyMatrix4(o.matrixWorld);
C6.fromBufferAttribute(pa,ix?ix.getX(3*t+2):3*t+2).applyMatrix4(o.matrixWorld);
E1.subVectors(B6,A6);E2.subVectors(C6,A6);E1.cross(E2);if(flip)E1.negate();
const L=E1.length();if(!(L>1e-12)||Math.abs(E1.z)<.5*L)continue;
const cz=(A6.z+B6.z+C6.z)/3;if(Math.abs(cz)<.05)continue;
const sd=cz>0?cnt.p:cnt.s;sd[(E1.z>0)===(cz>0)?0:1]++;
}
for(const[k,nm]of[['p','port'],['s','starboard']]){
const[out,inn]=cnt[k];
if(out+inn>=8&&inn>.9*(out+inn)){
const pt=tagOf(o),key=(pt&&pt.key)||o.name||'unnamed';
(hit[key+' ('+nm+')']=hit[key+' ('+nm+')']||[]).push(`${inn} of ${out + inn}`);
}
}
});
const io={};
g.traverse(o=>{
if(!o.isMesh||!o.material||Array.isArray(o.material)||o.material.side!==THREE.FrontSide||o.userData.facesInboard)return;
const pa=o.geometry&&o.geometry.attributes&&o.geometry.attributes.position;if(!pa)return;
const ix=o.geometry.index,nt=ix?ix.count/3:pa.count/3;if(nt<24||nt>200000)return;
const bb=new THREE.Box3().setFromObject(o),cc=bb.getCenter(new THREE.Vector3());
const flip=o.matrixWorld.determinant()<0;
let sv=0,av=0;
for(let t=0;t<nt;t++){
A6.fromBufferAttribute(pa,ix?ix.getX(3*t):3*t).applyMatrix4(o.matrixWorld).sub(cc);
B6.fromBufferAttribute(pa,ix?ix.getX(3*t+1):3*t+1).applyMatrix4(o.matrixWorld).sub(cc);
C6.fromBufferAttribute(pa,ix?ix.getX(3*t+2):3*t+2).applyMatrix4(o.matrixWorld).sub(cc);
const vv=A6.dot(E1.crossVectors(B6,C6))/6*(flip?-1:1);sv+=vv;av+=Math.abs(vv);
}
if(av>1e-9&&sv<-.6*av){const pt=tagOf(o),key=((pt&&pt.key)||'unnamed')+(o.userData.kind?'/'+o.userData.kind:'');
(io[key]=io[key]||[]).push((sv/ av).toFixed(2));}
});
g.traverse(o=>{
const pt=tagOf(o);if(!o.isMesh||!pt||pt.key!=='wale')return;
const pa=o.geometry.attributes.position,ix=o.geometry.index,nt=ix?ix.count/3:pa.count/3;
const c={'-1':[0,0,0],'1':[0,0,0]};
for(let t=0;t<nt;t++){
A6.fromBufferAttribute(pa,ix?ix.getX(3*t):3*t).applyMatrix4(o.matrixWorld);
B6.fromBufferAttribute(pa,ix?ix.getX(3*t+1):3*t+1).applyMatrix4(o.matrixWorld);
C6.fromBufferAttribute(pa,ix?ix.getX(3*t+2):3*t+2).applyMatrix4(o.matrixWorld);
const zc=(A6.z+B6.z+C6.z)/3;if(Math.abs(zc)<.05)continue;
E1.crossVectors(B6.clone().sub(A6),C6.clone().sub(A6));const L=E1.length();if(L<1e-12)continue;
const ny=E1.y/ L,sd=zc>0?'1':'-1';
c[sd][0]++;if(ny>.6)c[sd][1]++;else if(ny<-.6)c[sd][2]++;
}
for(const sd of['-1','1']){
const[n,up,dn]=c[sd];if(n<24)continue;
if(up<.2*n||dn<.2*n)
say(v.id,'a wale with no section',`${pt.name || 'wale'} (${sideOf(+sd)}): of ${n} triangles ${up} face up and ${dn} face down, so it is a ribbon of the shell with no top or underside`);
}
});
for(const k in io)say(v.id,'a part wound inside out',`${k}: ${io[k].length} mesh${io[k].length > 1 ? 'es' : ''} whose signed volume about its own centre is ${io[k].slice(0, 6).join(', ')}${io[k].length > 6 ? ', …' : ''} of its unsigned sum, so its faces point inward`);
for(const k in hit)say(v.id,'a part that faces the centreline',`${k}: ${hit[k].join(', ')} athwartships triangles face inboard on a FrontSide material, so it is culled from outside`);
}
if(part.container||part.forecast){
const H2=SHIPS_HULL.hullSurface(H);
let over=0,worst=0;
g.traverse(o=>{
if(!o.isMesh)return;
const p=tagOf(o);
if(!p||(p.key!=='container'&&p.key!=='forecast'))return;
const bb=new THREE.Box3().setFromObject(o);
let allow=0;
for(let s=0;s<=4;s++){
const u=Math.max(.001,Math.min(.999,
.5+(bb.min.x+(s/4)*(bb.max.x-bb.min.x))/ H.lwl));
allow=Math.max(allow,Math.abs(SHIPS_HULL.surfacePoint(H,H2,u,1.0)[2]));
}
allow+=Math.max(1.5,H.beam*.033);
const z=Math.max(-bb.min.z,bb.max.z);
if(z>allow){over++;worst=Math.max(worst,z-allow);}
});
if(over)say(v.id,'cargo off the deck edge',
`${over} meshes reach up to ${worst.toFixed(1)} m past the hull side at their own station`);
}
if(H.build==='steel'||H.build==='iron'){
const HS4=SHIPS_HULL.hullSurface(H);
let poke=0,worstP=0;
g.traverse(o=>{
if(!o.isMesh)return;
const p=tagOf(o);
if(!p||p.key!=='stempost')return;
const pa=o.geometry.getAttribute('position');
for(let s=0;s+3<pa.count;s+=4){
const x=pa.getX(s),y=pa.getY(s);
const zHalf=Math.max(Math.abs(pa.getZ(s)),Math.abs(pa.getZ(s+1)));
if(y<.3)continue;
let u=Math.max(.001,Math.min(.999,.5+x/ H.lwl));
const fb=HS4.sheer(u)||1;
const k=Math.max(0,Math.min(1,y/ fb));
u=Math.max(.001,Math.min(.999,.5+(x-HS4.rake(u)*k)/ H.lwl));
const shell=Math.abs(
SHIPS_HULL.surfacePoint(H,HS4,u,.62+.38*k)[2]);
if(zHalf>shell+.05){poke++;worstP=Math.max(worstP,zHalf-shell);}
}
});
if(poke)say(v.id,'post proud of a welded shell',
`${poke} stations stand up to ${worstP.toFixed(2)} m outside the plating`);
}
if(H.containers&&part.container&&part.bridge&&
part.container.y[1]>part.bridge.y[1]-2.0)
say(v.id,'the bridge cannot see over the stow',
`stack top ${(part.container.y[1] - deckY).toFixed(1)} m above deck, `+
`house top ${(part.bridge.y[1] - deckY).toFixed(1)} m`);
for(const[fld,key]of[['bridgeU','bridge'],['funnelU','funnel']]){
if(H[fld]===undefined||!part[key])continue;
const want=(H[fld]-.5)*H.lwl;
const got=(part[key].x[0]+part[key].x[1])/2;
if(Math.abs(got-want)>H.lwl*.03)
say(v.id,`${key} island off its recorded station`,
`record ${fld} = ${H[fld]} puts it at x ${want.toFixed(1)} m; `+
`built centroid x ${got.toFixed(1)} m`);
}
{
const bad={};
g.traverse(o=>{
if(!o.isMesh||!o.material||!o.material.isMeshStandardMaterial)return;
const ge=o.geometry;
if(!ge||!ge.index||!ge.attributes.normal)return;
const ix=ge.index.array,nr=ge.attributes.normal.array,ps=ge.attributes.position.array;
const faces=ix.length/3,step=Math.max(1,Math.floor(faces/40));
let dis=0,tot=0;
for(let f=0;f<faces;f+=step){
const A=ix[f*3],B=ix[f*3+1],C=ix[f*3+2];
const ax=ps[A*3],ay=ps[A*3+1],az=ps[A*3+2];
const e1=[ps[B*3]-ax,ps[B*3+1]-ay,ps[B*3+2]-az];
const e2=[ps[C*3]-ax,ps[C*3+1]-ay,ps[C*3+2]-az];
const gx=e1[1]*e2[2]-e1[2]*e2[1],
gy=e1[2]*e2[0]-e1[0]*e2[2],
gz=e1[0]*e2[1]-e1[1]*e2[0];
const gl=Math.hypot(gx,gy,gz);if(gl<1e-9)continue;
const sx=(nr[A*3]+nr[B*3]+nr[C*3])/3,
sy=(nr[A*3+1]+nr[B*3+1]+nr[C*3+1])/3,
sz=(nr[A*3+2]+nr[B*3+2]+nr[C*3+2])/3;
const sl=Math.hypot(sx,sy,sz);if(sl<1e-6)continue;
tot++;
if((gx*sx+gy*sy+gz*sz)/(gl*sl)<-.2)dis++;
}
if(tot>=8&&dis/ tot>.5){
const p=tagOf(o);const k=p?p.key:'(untagged)';
bad[k]=(bad[k]||0)+1;
}
});
const keys=Object.keys(bad);
if(keys.length)
say(v.id,'winding contradicts declared normals',
keys.map(k=>`${bad[k]} ${k} mesh(es)`).join(', ')+
' — double-sided lighting flips these the wrong way');
}
if(H.deck&&/^(teak|hinoki|pine|wood)$/.test(H.deck.covering||'')){
const covCol={teak:'8a7250',hinoki:'b3a17c',pine:'c0ad84',
wood:'a08a66'}[H.deck.covering];
let badTreads=0,coveredRoof=false;
g.traverse(o=>{
if(!o.isMesh||!o.material)return;
const p=tagOf(o);
if(p&&p.key==='stair'){
const c=o.material.uniforms&&o.material.uniforms.uCol
?o.material.uniforms.uCol.value.getHexString()
:(o.material.color?o.material.color.getHexString():'');
if(c!==covCol)badTreads++;
}
if(p&&p.key==='superstructure'&&o.material.isShaderMaterial
&&o.material.uniforms&&o.material.uniforms.uPlankW
&&o.geometry&&o.geometry.type==='ShapeGeometry')coveredRoof=true;
});
if(badTreads)
say(v.id,'stair treads ignore the recorded covering',
`${badTreads} tread mesh(es) not in ${H.deck.covering} on a ship whose record lays it`);
if(H.decks&&!H.flightDeck&&!H.turrets&&H.houseAt
&&(H.deck||{}).roofs===undefined&&!coveredRoof)
say(v.id,'record is silent on whether the covering reaches the tier roofs',
'a recorded laid covering, a walkable tier roof cascade, and no roof plate '
+'draws in the deck shader');
if((H.deck||{}).roofs==='terraces'){
const plates=[];
g.traverse(o=>{
if(!o.isMesh||!o.material||!o.geometry)return;
const p=tagOf(o);
if(!p||p.key!=='superstructure'||o.geometry.type!=='ShapeGeometry')return;
if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
plates.push({
covered:!!(o.material.isShaderMaterial&&o.material.uniforms
&&o.material.uniforms.uPlankW),
y:o.geometry.boundingBox.max.y});
});
if(plates.length){
const top=plates.reduce((a,b)=>(b.y>a.y?b:a));
if(top.covered)
say(v.id,'the crest roof wears the covering the record keeps off it',
`deck.roofs is 'terraces' yet the topmost roof plate (y ${top.y.toFixed(2)}) `
+'draws in the deck shader');
if(!plates.some(p2=>p2.covered))
say(v.id,"a 'terraces' answer with no terrace drawn in the covering",
`deck.roofs is 'terraces' yet none of ${plates.length} roof plates draws `
+'in the deck shader');
}
}
}
{
const P=v.polar||{};
const anch=P.anchor;
const cmax=P.curve?Math.max.apply(null,Object.keys(P.curve).map(k=>P.curve[k])):0;
if(!anch||!(anch.kn>0)||!anch.source)
say(v.id,'polar without an anchor','no polar.anchor {kn, kind, source} names the record');
else if(P.beatLight===0&&P.beatHard===0){
if(Math.abs(cmax-anch.kn)>.11)
say(v.id,'engine curve off its anchor',
`routes at ${cmax} kn against an anchored ${anch.kn}`);
if(v.speedKn!==undefined&&(cmax<.7*v.speedKn||cmax>1.05*v.speedKn))
say(v.id,'engine curve contradicts the card',
`routes at ${cmax} kn against a stated ${v.speedKn} — the steamer fault`);
}else if(anch.kind==='burst'){
if(Math.abs(1.55*cmax-anch.kn)>.15*anch.kn)
say(v.id,'burst anchor off the 1.55× ceiling',
`1.55 × ${cmax} = ${(1.55 * cmax).toFixed(1)} kn vs the record's ${anch.kn}`);
}else{
if(anch.kn>1.55*cmax)
say(v.id,"day's run above the hull's own ceiling",
`${anch.kn} kn recorded, curve ceiling ${(1.55 * cmax).toFixed(1)}`);
if(cmax>2*anch.kn)
say(v.id,'polar claims twice its own record',
`curve max ${cmax} kn against a day's-run anchor of ${anch.kn}`);
}
{
const eng=P.beatLight===0&&P.beatHard===0;
const ceil=(eng?cmax:1.55*cmax)+.15;
const m=(P.rigNote||'').match(/\d+(?:\.\d+)?(?=\s*kn)/g)||[];
const over=m.map(Number).filter(kn=>kn>ceil);
if(over.length)
say(v.id,"rigNote claims a speed the hull cannot make",
`note states ${over.join(', ')} kn over a ceiling of ${ceil.toFixed(1)} — another vessel's record pasted on`);
}
{
const eng=P.beatLight===0&&P.beatHard===0;
const muscled=/\b(oar|paddle)/.test(P.rig||'')&&!eng;
const F=P.floor;
if(muscled&&!(F&&F.kn>0&&F.lossKnPerMs>=0&&F.source))
say(v.id,'muscle vessel without an oar floor',
`rig says "${P.rig}" but no polar.floor {kn, lossKnPerMs, source} — route.js will wind-scale the crew`);
if(F&&eng)
say(v.id,'engine with an oar floor','a floor on a beat-0/0 polar is a contradiction — the engine curve already ignores the wind');
if(F&&cmax&&F.kn>cmax+.05)
say(v.id,'oar floor above the curve',
`floor ${F.kn} kn over a curve topping at ${cmax} — the curve at reference wind already includes the muscle`);
if(F&&F.kn-F.lossKnPerMs*8<=0)
say(v.id,'oar floor dies in its own reference wind',
`${F.kn} − ${F.lossKnPerMs}×8 ≤ 0 — she could never have made the crossing her anchor records`);
}
{
const eng=P.beatLight===0&&P.beatHard===0;
const FAM=[
['barquentine',62,78],
['square',80,95],
['lateen',72,84],
['settee',72,84],
['battened lug',62,70],
['gaff',55,68],
['crab claw',75,82],
['paddles',90,105],
];
const fam=FAM.find(f=>(P.rig||'').indexOf(f[0])>=0);
if(!eng&&fam&&(P.beatLight!==fam[1]||P.beatHard!==fam[2]))
say(v.id,"beat angles are not the rig's",
`${P.beatLight}/${P.beatHard} on a "${P.rig}" — the ${fam[0]} family's measured pair is ${fam[1]}/${fam[2]}`);
if(!eng&&!fam)
say(v.id,'rig outside the beat-angle table',
`"${P.rig}" matches no rig family — add its researched pair to the audit table`);
}
{
if(!(P.rig&&String(P.rig).trim()))
say(v.id,'no polar.rig',
"the card subtitle needs the record's rig; a missing one prints the 'no sail' fallback");
const rl=(window.SHIPS_SW&&window.SHIPS_SW.rigLine)
?window.SHIPS_SW.rigLine(v):null;
if(rl!==null&&P.rig&&!rl.endsWith(P.rig))
say(v.id,'card subtitle contradicts the rig',
`rigLine gives "${rl}" but the record's rig is "${P.rig}"`);
}
if(P.floor&&P.curve
&&typeof compilePolar==='function'&&typeof polarSpeed==='function'
&&typeof polarBeat==='function'){
const CP=compilePolar(P);
for(const a of[0,90,180]){
const kn=polarSpeed(CP,0,a);
if(Math.abs(kn-P.floor.kn)>.02){
say(v.id,'a calm slows the muscled hull',
`polarSpeed at 0 m/s, ${a}° gives ${kn.toFixed(2)} kn against a floor of ${P.floor.kn} — the crew is being wind-scaled`);
break;
}
}
}
}
{
const setKinds=['square','tri','quad'];
let setCloth=0,setFurls=0;
g.traverse(o=>{if(o.isMesh&&o.userData.kind){
if(setKinds.includes(o.userData.kind))setCloth++;
if(o.userData.kind==='furl'&&!o.userData.brailed)setFurls++;
}});
if(setFurls)
say(v.id,'a set ship carrying stowed canvas',
`${setFurls} furled rolls drawn in the set state`);
if(setCloth){
let gf=null;
try{gf=SHIPS_HULL.buildShip(H,{furled:true});}
catch(e){say(v.id,'FURLED BUILD THREW',e.message);}
if(gf){
gf.updateMatrixWorld(true);
const YF=yardRead(gf,'furled');
lateenRead(gf,'furled');
crabRead(gf,'furled');
boomRead(gf,'furled');
halRead(gf,'furled');
gaffSailRead(gf,'furled');
{
const nLow=yardLowerRead(gf,'furled');
crossjackRead(gf,'furled');
uncrossedRead(gf,'furled');
if(typeof SW_FURLED_CARD==='function'){
let nBare=0;gf.traverse(o=>{if(o.isMesh&&o.userData.bare)nBare++;});
const txt2=SW_FURLED_CARD(v,gf).join(' — ');
if((nBare>0)!==/the crossjack \(the mizzen\u2019s lowest yard\) carries no sail/.test(txt2))
say(v.id,'a furled card that misstates the crossjack',`${nBare} bare crossjack(s) in the furled build: "${txt2.slice(0, 220)}"`);
}
if(typeof SW_FURLED_CARD==='function'){
const txt=SW_FURLED_CARD(v,gf).join(' — ');
if((nLow>0)!==/yards are lowered onto the caps/.test(txt))
say(v.id,'a furled card that misstates the lowered yards',`${nLow} yard(s) lowered in the furled build: "${txt.slice(0, 220)}"`);
}
}
{
const inv=new THREE.Matrix4().copy(gf.matrixWorld).invert();
const hullPts=o=>{const a=o.geometry.attributes.position,out=[],V=new THREE.Vector3();o.updateMatrixWorld(true);
for(let k=0;k<a.count;k++){V.set(a.getX(k),a.getY(k),a.getZ(k)).applyMatrix4(o.matrixWorld).applyMatrix4(inv);out.push(V.clone());}return out;};
const axisOf=pts=>{
const c=new THREE.Vector3();for(const q of pts)c.add(q);c.divideScalar(pts.length);
let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;
for(const q of pts){const dx=q.x-c.x,dy=q.y-c.y,dz=q.z-c.z;xx+=dx*dx;xy+=dx*dy;xz+=dx*dz;yy+=dy*dy;yz+=dy*dz;zz+=dz*dz;}
const d=new THREE.Vector3(0,1,0);
for(let it=0;it<60;it++)d.set(xx*d.x+xy*d.y+xz*d.z,xy*d.x+yy*d.y+yz*d.z,xz*d.x+yz*d.y+zz*d.z).normalize();
if(d.y<0)d.negate();
let tMin=1e9,tMax=-1e9;const ts=[];
for(const q of pts){const t=(q.x-c.x)*d.x+(q.y-c.y)*d.y+(q.z-c.z)*d.z;ts.push(t);tMin=Math.min(tMin,t);tMax=Math.max(tMax,t);}
const span=tMax-tMin;
const radAt=(t0,tol)=>{let r=0;pts.forEach((q,i)=>{if(Math.abs(ts[i]-t0)<=tol)r=Math.max(r,q.clone().sub(c).addScaledVector(d,-ts[i]).length());});return r;};
return{foot:c.clone().addScaledVector(d,tMin),head:c.clone().addScaledVector(d,tMax),dir:d,centre:c,span,rFoot:radAt(tMin,span*.02),rHead:radAt(tMax,span*.02)};
};
const mastsL=[],yardsL=[],furlsL=[];
gf.traverse(o=>{if(!o.isMesh||!o.geometry)return;
if(o.userData.kind==='furl'){const pts=hullPts(o);const fc=new THREE.Vector3();for(const q of pts)fc.add(q);fc.divideScalar(pts.length);furlsL.push({c:fc,pts});return;}
const p=tagOf(o);if(!p)return;
if(p.key==='mast'&&/mast$/i.test(p.name)){const ax=axisOf(hullPts(o));if(ax.head.y-ax.foot.y>=.5)mastsL.push(ax);}
if(p.key==='yard'&&p.name==='Lateen yard')yardsL.push({ax:axisOf(hullPts(o)),rec:o.userData.lateen||null});});
for(const yd of yardsL){
const Y=yd.ax;
const want=yd.rec&&typeof yd.rec.mastX==='number'?yd.rec.mastX:Y.foot.x+(Y.head.x-Y.foot.x)/3;
let m=null,bd=1e9;for(const mm of mastsL){const dd=Math.abs(mm.foot.x-want);if(dd<bd){bd=dd;m=mm;}}
if(!m)continue;
const at=`the lateen yard from (${Y.foot.x.toFixed(2)}, ${Y.foot.y.toFixed(2)}) to (${Y.head.x.toFixed(2)}, ${Y.head.y.toFixed(2)}) on the mast at foot x ${m.foot.x.toFixed(2)}`;
const outb=Y.centre.z>=0?1:-1;
const rolls=furlsL.filter(f=>{const w=f.c.clone().sub(Y.foot),sd=w.dot(Y.dir);return w.clone().addScaledVector(Y.dir,-sd).length()<=1.5&&sd>=-.5&&sd<=Y.span+.5;});
if(!rolls.length){say(v.id,'a furled lateen yard with no roll on it',`${at} has no furled roll within 1.5 m of its line`);continue;}
for(const f of rolls){
let into=0,gap=1e9;
for(const q of f.pts){
const w=q.clone().sub(m.foot),t=w.dot(m.dir);
if(t>=-.02&&t<=m.span+.02){
const tt=Math.max(0,Math.min(1,t/ Math.max(m.span,1e-6))),r=m.rFoot+(m.rHead-m.rFoot)*tt;
const dist=w.clone().addScaledVector(m.dir,-t).length();
if(dist<r)into=Math.max(into,r-dist);
}
const wy=q.clone().sub(Y.centre),ty=wy.dot(Y.dir);
const sy=Math.max(0,Math.min(1,(ty+Y.span/2)/ Math.max(Y.span,1e-6))),rq=Y.rFoot+(Y.rHead-Y.rFoot)*sy;
gap=Math.min(gap,wy.addScaledVector(Y.dir,-ty).length()-rq);
}
const vv=f.c.clone().sub(Y.centre),sv=vv.dot(Y.dir);const perp=vv.addScaledVector(Y.dir,-sv);
const out=perp.z*outb;
if(into>.03)say(v.id,'a furled lateen roll stowed through its mast',`the roll on ${at} reaches ${into.toFixed(3)} m inside the pole`);
if(gap>.05)say(v.id,'a furled roll floating off its yard',`the roll on ${at} comes no nearer than ${gap.toFixed(3)} m to the yard's surface`);
if(out<0)say(v.id,'a furled lateen roll hung inboard of its yard',`the roll on ${at} has its centre ${(-out).toFixed(3)} m INBOARD of the yard's axis, toward the mast`);
}
}
}
{
const furlsF=[];
gf.traverse(o=>{if(o.isMesh&&o.geometry&&o.userData.kind==='furl'){
const pts=YF.hullPts(o);const fc=new THREE.Vector3();for(const q of pts)fc.add(q);fc.divideScalar(pts.length);furlsF.push({c:fc,pts,on:o.userData.onYard||null});}});
for(const yd of YF.yards){
if(!(yd.athwart||yd.slung))continue;
const c=yd.c;let seg=null,n=null;
for(const m of YF.masts){const w=c.clone().sub(m.foot),t=w.dot(m.dir),d=w.clone().addScaledVector(m.dir,-t).length();
if(!n||d<n.d)n={m,d};if(d<=1.5&&t>=-.02&&t<=m.span+.02&&(!seg||m.foot.y<seg.m.foot.y))seg={m,d};}
if(!n||n.d>1.5)continue;
const m=(seg||n).m;
const at=`the yard centred at (${c.x.toFixed(2)}, ${c.y.toFixed(2)}) on the mast at foot x ${m.foot.x.toFixed(2)}`;
const rolls=furlsF.filter(f=>Math.abs(f.c.y-c.y)<=1.5&&Math.abs(f.c.x-c.x)<=1.5&&Math.abs(f.c.z-c.z)<=1.5
&&(!f.on||(Math.abs(f.on.y-c.y)<=.05&&Math.abs(f.on.x-c.x)<=.05)));
if(yd.bare)continue;
if(!rolls.length){say(v.id,'a furled square yard with no roll on it',`${at} has no furled roll within 1.5 m of its centre`);continue;}
for(const f of rolls){
let into=0,gap=1e9;
for(const q of f.pts){
const w=q.clone().sub(m.foot),t=w.dot(m.dir);
if(t>=-.02&&t<=m.span+.02){
const tt=Math.max(0,Math.min(1,t/ Math.max(m.span,1e-6))),r=m.rFoot+(m.rHead-m.rFoot)*tt;
const dist=w.clone().addScaledVector(m.dir,-t).length();
if(dist<r)into=Math.max(into,r-dist);
}
const wy=q.clone().sub(c),ty=wy.dot(yd.ax.dir);
gap=Math.min(gap,wy.addScaledVector(yd.ax.dir,-ty).length()-yd.ax.rMid);
}
const up=f.c.clone().sub(c).dot(m.dir);
if(into>.03)say(v.id,'a furled bunt stowed through its mast',`the roll on ${at} reaches ${into.toFixed(3)} m inside the pole`);
if(gap>.05)say(v.id,'a furled roll floating off its yard',`the roll on ${at} comes no nearer than ${gap.toFixed(3)} m to the yard's surface`);
if(up<0)say(v.id,'a furled roll hung under its yard',`the roll on ${at} has its centre ${(-up).toFixed(3)} m BELOW the yard's along the mast's axis`);
}
}
}
let worn=0,furls=0;
const furlBoxes=[],sparBoxes=[];
const sparKeys=['yard','stay','bowsprit'];
gf.traverse(o=>{
if(!o.isMesh)return;
const p=tagOf(o);
if(o.userData.kind&&setKinds.includes(o.userData.kind))worn++;
if(o.userData.kind==='furl'){
furls++;furlBoxes.push(new THREE.Box3().setFromObject(o));
}else if(p&&sparKeys.includes(p.key)){
sparBoxes.push(new THREE.Box3().setFromObject(o));
}
});
if(worn)
say(v.id,'furled ship still wearing canvas',
`${worn} set cloths drawn in the furled state`);
if(!furls)
say(v.id,'furled ship with no stowed canvas',
`${setCloth} cloths when set, nothing stowed when furled`);
const slack=Math.max(1.2,H.beam*.12);
furlBoxes.forEach((fb,i)=>{
const fbx=fb.clone().expandByScalar(slack);
if(!sparBoxes.some(sb=>fbx.intersectsBox(sb)))
say(v.id,'a furled sail stowed on nothing',
`furl ${i} at y ${fb.min.y.toFixed(1)}–${fb.max.y.toFixed(1)} m touches no yard, stay or bowsprit`);
});
if((H.masts||[]).length&&(H.masts||[]).every(m=>m.rig==='junk')){
let setTop=-1e9,furlTop=-1e9;
g.traverse(o=>{if(o.isMesh&&o.userData.kind&&
setKinds.includes(o.userData.kind))
setTop=Math.max(setTop,new THREE.Box3().setFromObject(o).max.y);});
furlBoxes.forEach(fb=>{furlTop=Math.max(furlTop,fb.max.y);});
if(furlTop>mastDeckY+(setTop-mastDeckY)*.6)
say(v.id,"a junk's furled sail left hoisted",
`stowed cloth tops at ${furlTop.toFixed(1)} m against set canvas at ${setTop.toFixed(1)} m — the battens did not drop`);
}
}
}
}
{
const sq=(H.masts||[]).filter(mm=>mm.rig==='square').length;
const jk=(H.masts||[]).filter(mm=>mm.rig==='junk').length;
const lowersA=(H.masts||[]).map(mm=>lowerOf(mm));
const mainLowerA=Math.max(...lowersA,0)||1;
const aftAt=Math.max(...(H.masts||[]).map(mm=>mm.at||0),0);
const mixedSqA=(H.masts||[]).some(mm=>mm.rig==='square');
const drawnD=i=>{
const mm=H.masts[i],lo=lowersA[i];
const mz=mm.at===aftAt&&(H.masts||[]).length>=3&&!H.iron
&&mixedSqA&&lo<mainLowerA*.95
&&(mm.rig==='square'||mm.rig==='gaff'||mm.rig==='lateen');
if(mm.diaM!==undefined)return mm.diaM;
if(tabRow(mm))return tabRow(mm).diaIn*.0254;
return H.beam*.06*(mz?Math.min(lo/ mainLowerA,.60):lo/ mainLowerA);
};
const sqThick=(H.masts||[]).filter((mm,i)=>
mm.rig==='square'&&!H.iron&&!mm.oneTree&&drawnD(i)>.55).length;
const jkThick=(H.masts||[]).filter((mm,i)=>
mm.rig==='junk'&&!H.iron&&drawnD(i)>.55).length;
const nW=part.woolding?part.woolding.n:0;
const nB=part.mastband?part.mastband.n:0;
const depYearA=H.year||v.from||0;
const perMast=depYearA>=1800||jk?1:2;
const bound=Math.round((nW+nB)/ perMast);
if(bound<sqThick+jkThick)
say(v.id,'a made mast left unbound',
`${sqThick + jkThick} lower masts past 0.55 m through, ${bound} bound — `+
'timber that thick is coaked, and unbound it opens');
if(jkThick&&nB<jkThick)
say(v.id,'a made junk mast left unbound',
`${jkThick} junk masts past 0.55 m through carry ${nB} iron-strap `+
'meshes — a compound pole with no shrouds is held together by its straps alone');
if(jk&&nW)
say(v.id,'European wooldings on a junk',
`${nW} woolding meshes on a junk-rigged hull — the r61 copy class; Chinese `+
'practice is flat iron straps, no rope bands, no pale pinch-hoops');
if(bound>sqThick+jkThick)
say(v.id,'binding on a single stick',
`${bound} masts bound for ${sqThick + jkThick} past one tree — a stick one `+
'tree yields, or an iron tube, is not bound');
const depYear=H.year||v.from||0;
if(nW&&depYear>=1820)
say(v.id,'rope wooldings out of their century',
`depicted ${depYear}; iron hoops replaced wooldings about 1800`);
if(nB&&sq&&depYear&&depYear<1780)
say(v.id,'iron mast hoops before the technology',
`depicted ${depYear}; shrunk iron hoops arrive about 1800`);
if((sq||jk)&&!H.year)
say(v.id,'a dated rig with no date',
`${sq + jk} square/junk masts and no H.year — tops and bindings key off it`);
}
{
const sq=(H.masts||[]).filter(mm=>mm.rig==='square'&&!(mm.top&&mm.top.form==='none')).length;
const depYear=H.year||v.from||0;
let tops=0;
g.traverse(o=>{
const p=o.userData&&o.userData.part;
if(p&&p.key==='top'&&(p.name==='Top'||p.name==='Basket top')&&!o.isMesh)tops++;
});
if(tops&&depYear<1100)
say(v.id,'a top before the evidence',
`${tops} masthead platforms on a hull depicted ${depYear} — no classical `+
'ship carried one; the earliest here are the cog seals, 13th century');
if(sq&&depYear>=1100&&tops<sq)
say(v.id,'a masthead left bare',
`${tops} top platforms for ${sq} square lower masts, depicted ${depYear}`);
const nCb=part.corbis?part.corbis.n:0;
if(H.corbis&&!nCb)
say(v.id,'declared but not drawn','the corbis at the masthead');
if(!H.corbis&&nCb)
say(v.id,'a corbis nobody attested',
`${nCb} basket meshes on a hull whose record does not carry the corbis field`);
if(H.corbis&&nCb){
const maxShare=Math.max(...(H.masts||[]).map(mm=>mm.height||0),0);
const head=(H.lwl+H.beam)/2*maxShare;
if(part.corbis.y[1]<mastDeckY+head*.7)
say(v.id,'a corbis adrift down the mast',
`basket tops at ${part.corbis.y[1].toFixed(1)} m against a ~${head.toFixed(0)} m masthead`);
}
}
{
const anySq=(H.masts||[]).some(mm=>mm.rig==='square');
g.updateMatrixWorld(true);
const lTops=[],lTms=[],lShr=[],yardsAll=[],poles=[];
g.traverse(o=>{const p=o.userData&&o.userData.part;if(!p)return;
if(!o.isMesh&&p.key==='top'&&o.userData.lateenTop)lTops.push(o);
if(o.isMesh&&p.key==='mast'&&o.userData.lateenTopmast)lTms.push(o);
if(o.isMesh&&p.key==='mast'&&!o.userData.lateenTopmast)poles.push(o);
if(o.userData.lateenTopmastShrouds)lShr.push(o);
if(o.isMesh&&p.key==='yard')yardsAll.push(o);});
(H.masts||[]).forEach((mm,mi)=>{
const at=`masts[${mi}]`;
const myTops=lTops.filter(o=>o.userData.lateenTop.mast===mi);
const myTms=lTms.filter(o=>o.userData.lateenTopmast.mast===mi);
if(!(mm.rig==='lateen'&&anySq)){
if(myTops.length||myTms.length)say(v.id,'a lateen topmast on a mast that is not a lateen mizzen',`${at}: rig '${mm.rig}'`);
return;
}
if(typeof mm.mizzenTopsail!=='boolean'||!/^(PLATE READ|CLASS)/.test(mm.mizzenTopsailProvenance||''))
say(v.id,'a lateen mizzen with no answer for its topsail',
`${at}: mizzenTopsail ${JSON.stringify(mm.mizzenTopsail)}, provenance ${mm.mizzenTopsailProvenance ? JSON.stringify(mm.mizzenTopsailProvenance.slice(0, 40)) : 'absent'}`);
if(mm.mizzenTopsail===true)
say(v.id,'a mizzen topsail the lateen pole cannot carry',`${at}: build it as rig 'square' with lateenMizzen (r317)`);
const LT=mm.lateenTopmast;
if(!LT){
if(myTops.length||myTms.length)
say(v.id,'a mizzen topmast nobody recorded',`${at}: ${myTops.length} tops, ${myTms.length} topmasts, no lateenTopmast`);
return;
}
if(myTops.length!==1||myTms.length!==1){
say(v.id,'a recorded mizzen topmast not built',`${at}: ${myTops.length} mizzen tops and ${myTms.length} mizzen topmasts (want 1 and 1)`);
return;
}
const T=myTops[0].userData.lateenTop,M=myTms[0].userData.lateenTopmast;
const hT=T.y-T.base;
const tb=new THREE.Box3().setFromObject(myTops[0]);
const mb=new THREE.Box3().setFromObject(myTms[0]);
const lowM=lowerOf(mm);
if(lowM>0&&Math.abs(hT-LT.topOfLower*lowM)>.05)
say(v.id,'a mizzen top off its read height',`${at}: top ${hT.toFixed(2)} m over the mast's foot, read ${(LT.topOfLower * lowM).toFixed(2)} m (topOfLower ${LT.topOfLower} of ${lowM.toFixed(2)} m)`);
const wantHead=T.y+LT.headOverTop*hT;
if(Math.abs(mb.max.y-wantHead)>.01*hT)
say(v.id,'a mizzen topmast off its read height',`${at}: head ${mb.max.y.toFixed(2)} m, read ${wantHead.toFixed(2)} m (headOverTop ${LT.headOverTop})`);
const wantR=LT.topDiaOfTopHeight*hT/2,builtR=(tb.max.z-tb.min.z)/2;
if(Math.abs(builtR-wantR)>Math.max(.01*wantR,.03))
say(v.id,'a mizzen top off its read width',`${at}: radius ${builtR.toFixed(3)} m, read ${wantR.toFixed(3)} m`);
const myPole=poles.filter(o=>{const b=new THREE.Box3().setFromObject(o);
return Math.abs((b.min.x+b.max.x)/2-(tb.min.x+tb.max.x)/2)<1.5&&b.min.y<T.y&&b.max.y>T.base;});
const poleHead=Math.max(...myPole.map(o=>new THREE.Box3().setFromObject(o).max.y),-Infinity);
if(!(mb.min.y<T.y)||!(poleHead>T.y))
say(v.id,'a mizzen topmast with no doubling',`${at}: topmast heel ${mb.min.y.toFixed(2)} m, lower head ${poleHead.toFixed(2)} m, top ${T.y.toFixed(2)} m`);
if(!lShr.some(o=>o.userData.lateenTopmastShrouds.mast===mi))
say(v.id,'a mizzen topmast with no shrouds',at);
const axX=(mb.min.x+mb.max.x)/2;
yardsAll.forEach(o=>{const b=new THREE.Box3().setFromObject(o);
const cx=(b.min.x+b.max.x)/2,cy=(b.min.y+b.max.y)/2;
if(cy>T.y&&Math.abs(cx-axX)<1.5&&Math.max(b.max.x-b.min.x,b.max.z-b.min.z)>2&&b.max.y-b.min.y<1)
say(v.id,'a yard crossed on a mizzen topmast recorded bare',`${at}: '${o.userData.part.name}' at ${cy.toFixed(2)} m`);});
});
}
{
const FORMS=['none','basket'];
const tops=[],semis=[],hals=[];
g.updateMatrixWorld(true);
g.traverse(o=>{const p=o.userData&&o.userData.part;if(!p)return;
if(!o.isMesh&&p.key==='top')tops.push(o);
if(!o.isMesh&&p.key==='semi')semis.push(o);
if(o.isMesh&&p.key==='halyard')hals.push(o);});
const Vh=new THREE.Vector3();
(H.masts||[]).forEach((mm,mi)=>{
const tp=mm.top;
const mine=semis.filter(o=>o.userData.mast===mi);
if(tp&&tp.form!==undefined&&!FORMS.includes(tp.form))
say(v.id,'a top form the builder does not know',`masts[${mi}].top.form '${tp.form}'`);
if(!(tp&&tp.form==='none')){
if(mine.length)say(v.id,'a semi on a mast whose record names none',`masts[${mi}]: ${mine.length} semi groups`);
return;
}
if(!(typeof tp.provenance==='string'&&tp.provenance.length>40))
say(v.id,'a bare masthead with no source',`masts[${mi}].top.form 'none' carries no provenance`);
const onIt=tops.filter(o=>o.userData.mast===mi||(o.userData.topmastTop&&o.userData.topmastTop.mast===mi));
if(onIt.length)
say(v.id,'a top on a mast whose record says it carries none',
`masts[${mi}]: ${onIt.map(o => o.userData.part.name).join(', ')}`);
if(tp.masthead!=='semi'){
say(v.id,'a bare masthead that names no fitting',`masts[${mi}].top.masthead is '${tp.masthead}'`);
return;
}
if(mine.length!==1){
say(v.id,'a masthead fitting the record names and the drawing lacks',`masts[${mi}]: ${mine.length} semi groups, want 1`);
return;
}
const sm=mine[0],bx=new THREE.Box3().setFromObject(sm),hd=sm.userData.semi;
if(!hd||Math.abs(bx.max.y-hd.headY)>.05)
say(v.id,'a semi off the masthead',
`masts[${mi}]: block top at ${bx.max.y.toFixed(2)} m, the head at ${hd ? hd.headY.toFixed(2) : '?'} m`);
const grown=bx.clone().expandByScalar(.05);
let turns=false;
for(const hm of hals){
const P=hm.geometry.attributes.position;
for(let i=0;i<P.count&&!turns;i++){
Vh.fromBufferAttribute(P,i).applyMatrix4(hm.matrixWorld);
if(grown.containsPoint(Vh))turns=true;
}
if(turns)break;
}
if(!turns)
say(v.id,'a semi no halyard runs over',
`masts[${mi}]: no halyard vertex inside the block (y ${bx.min.y.toFixed(2)}–${bx.max.y.toFixed(2)} m)`);
});
}
{
const anc=(H.masts||[]).filter(mm=>mm.rig==='square'&&mm.only===1);
const depYear=H.year||v.from||0;
const headM=mm=>lowerOf(mm);
let nK=0;
g.traverse(o=>{const p=o.userData&&o.userData.part;
if(p&&p.key==='karchesion'&&!o.isMesh)nK++;});
const preTop=H.year!==undefined&&H.year<1100;
if(preTop&&anc.length&&nK<anc.length)
say(v.id,'an ancient masthead with no karchesion',
`${nK} karchesion mesh groups for ${anc.length} single-tier square masts `+
`depicted ${depYear} — the yard hoists to a sheave the drawing does not carry`);
if(!preTop&&nK)
say(v.id,'a karchesion out of its age',
`${nK} karchesion meshes on a hull depicted ${depYear || 'undated'} — after `+
'1100 the masthead carries a top, and the two never share a pole');
if(preTop&&anc.length&&nK){
const heads=anc.map(headM);
const hi=Math.max(...heads),lo=Math.min(...heads);
if(part.karchesion.y[1]<mastDeckY+hi*.80)
say(v.id,'a karchesion adrift down the mast',
`karchesion tops at ${part.karchesion.y[1].toFixed(1)} m against a `+
`~${hi.toFixed(0)} m masthead`);
if(part.karchesion.y[0]<mastDeckY+lo*.45)
say(v.id,'a karchesion below the hounds',
`karchesion base at ${part.karchesion.y[0].toFixed(1)} m on masts of `+
`${lo.toFixed(0)}–${hi.toFixed(0)} m`);
}
const sqAll=(H.masts||[]).filter(mm=>mm.rig==='square');
if(sqAll.length&&sqAll.every(mm=>mm.only===1)&&part.halyard){
const hi=Math.max(...sqAll.map(headM));
if(part.halyard.y[1]<mastDeckY+hi*.85)
say(v.id,'a halyard that reaches no masthead',
`halyard tops at ${part.halyard.y[1].toFixed(1)} m against a `+
`~${hi.toFixed(0)} m masthead — the fall must lead over the head sheave`);
}
}
{
const steel=H.build==='steel'||H.build==='iron';
const steelDeck=steel&&(H.deckSteel!==undefined?H.deckSteel
:!!(H.flightDeck||H.containers));
const laid=!steelDeck&&H.deckLaid!==false;
const ww=part.waterway;
if(laid&&part.deck&&!ww)
say(v.id,'a laid deck with no waterway',
'a planked weather deck and no margin plank at its edge');
if(!laid&&ww)
say(v.id,'a margin plank on a deck that has none',
`${ww.n} waterway meshes on a `+
(steelDeck?'bare steel deck':'hull with no laid deck (deckLaid: false)'));
if(laid&&ww&&part.deck){
if(Math.abs(ww.z[1]-part.deck.z[1])>.15||Math.abs(ww.z[0]-part.deck.z[0])>.15)
say(v.id,'a waterway off the deck edge',
`waterway spans z ${ww.z[0].toFixed(2)}..${ww.z[1].toFixed(2)} m against a deck at `+
`${part.deck.z[0].toFixed(2)}..${part.deck.z[1].toFixed(2)} m`);
if(ww.y[1]>deckY+.25||ww.y[1]<deckY-1.5)
say(v.id,'a waterway adrift of its deck',
`waterway tops at ${ww.y[1].toFixed(2)} m against a deck crown at ${deckY.toFixed(2)} m`);
}
}
{
const legsOf=key=>{let n=0;
g.traverse(o=>{if(!o.isMesh)return;const p=tagOf(o);
if(p&&p.key===key)n+=o.geometry.attributes.position.count;});
return Math.round(n/8);};
const HOISTY={top:1,utop:1,tg:1,utg:1,royal:1};
const sq=(H.masts||[]).filter(m=>m.rig==='square');
const jmM=(H.masts||[]).filter(m=>m.rig==='junk');
if(sq.length||jmM.length){
let want=0,nHoist=0;
for(const m of sq){
const tiers=m.only?Math.min(m.only,3):3;
const nh=m.yards?m.yards.filter(nm=>HOISTY[nm]).length
:Math.max(1,tiers-1)-(Array.isArray(m.uncrossedAtSea)?m.uncrossedAtSea.length:0);
nHoist+=nh;want+=2*nh;
}
nHoist+=jmM.length;want+=2*jmM.length;
const got=legsOf('halyard');
if(got!==want)
say(v.id,'a hoisting yard without its tie',
`${nHoist} hoisting yards want ${want} halyard legs (slings to the head, `+
`head to the rail), ${got} drawn — a count below the mark is a fall that `+
`misses its masthead, above it is a fall on a fixed yard`);
}
const vv=m=>lowerOf(m);
const seg3=sq.filter(m=>!m.yards&&(m.only?Math.min(m.only,3):3)>=2);
let wantJ=0;
if(seg3.length&&!H.iron){
const atMax=Math.max(...(H.masts||[]).map(m=>m.at));
const mainH=Math.max(...(H.masts||[]).map(vv));
wantJ=seg3.filter(m=>!((H.masts||[]).length>=3&&m.at===atMax
&&vv(m)<mainH*.95)).length;
}
const gotJ=part.jeers?part.jeers.n:0;
if(gotJ<wantJ)
say(v.id,'a course without its jeers',
`${wantJ} coursed mast(s) on a classic rig want jeer tackles at the lower `+
`masthead, ${gotJ} jeers mesh(es) drawn`);
if(gotJ>wantJ)
say(v.id,'jeers out of their age',
`${gotJ} jeers mesh(es) for ${wantJ} wanted — the doubled rig sits its `+
`lower yards on trusses, and the crossjack hangs in slings`);
let jThru=0;g.traverse(o=>{const p=o.isMesh&&tagOf(o);if(p&&p.key==='jeers')jThru+=(o.userData.belays||[]).filter(b=>b.thru).length;});
if(wantJ&&gotJ===wantJ&&legsOf('jeers')-jThru!==4*wantJ)
say(v.id,'jeers short of their tackle',
`${legsOf('jeers')} jeer legs for ${wantJ} coursed mast(s) — each pair is `+
`four: block to slings and fall to the deck, both sides`);
let nS=0;
g.traverse(o=>{const p=o.userData&&o.userData.part;
if(p&&p.key==='sheave'&&!o.isMesh)nS++;});
if(jmM.length&&nS<jmM.length)
say(v.id,'a junk masthead with no sheave',
`${nS} sheave groups for ${jmM.length} junk masts — the halyard leads over `+
`a sheave the pole does not carry`);
if(!jmM.length&&nS)
say(v.id,'a sheave out of its rig',
`${nS} through-pole sheave(s) on a hull with no junk mast`);
if(jmM.length&&part.sheave){
const heads=jmM.map(vv);
const hiJ=Math.max(...heads),loJ=Math.min(...heads);
if(part.sheave.y[1]<deckY+hiJ*.85)
say(v.id,'a sheave adrift down the mast',
`sheaves top at ${part.sheave.y[1].toFixed(1)} m against a `+
`~${hiJ.toFixed(0)} m masthead`);
if(part.sheave.y[0]<deckY+loJ*.55)
say(v.id,'a sheave below the hounds',
`sheave base at ${part.sheave.y[0].toFixed(1)} m on poles of `+
`${loJ.toFixed(0)}–${hiJ.toFixed(0)} m`);
}
}
{
const dbl=(H.masts||[]).filter(mm=>mm.rig==='square'&&mm.only!==1).length;
const nC=part.cheek?part.cheek.n:0;
if(dbl&&nC<dbl*2)
say(v.id,'a top standing on nothing',
`${nC} cheek knees for ${dbl} doubled mastheads — the trestletrees rest on air`);
if(!dbl&&nC)
say(v.id,'cheeks with no doubling to carry',
`${nC} cheek knees on a hull with no doubled square masthead`);
if(nC){
const topBoxes=[],cheekBoxes=[];
g.traverse(o=>{
const p=o.userData&&o.userData.part;
if(!p)return;
if(p.key==='top'&&!o.isMesh)topBoxes.push(new THREE.Box3().setFromObject(o));
if(p.key==='cheek'&&o.isMesh)cheekBoxes.push(new THREE.Box3().setFromObject(o));
});
const slack=Math.max(.8,H.beam*.06);
cheekBoxes.forEach((cb,i)=>{
const cbx=cb.clone().expandByScalar(slack);
if(!topBoxes.some(tb=>cbx.intersectsBox(tb)))
say(v.id,'a cheek carrying nothing',
`cheek ${i} at y ${cb.min.y.toFixed(1)}–${cb.max.y.toFixed(1)} m touches no top`);
});
}
}
{
const lowersB=(H.masts||[]).map(mm=>lowerOf(mm));
const mainLowerB=Math.max(...lowersB,0)||1;
const aftAtB=Math.max(...(H.masts||[]).map(mm=>mm.at||0),0);
const mixedSqB=(H.masts||[]).some(mm=>mm.rig==='square');
const expD=(H.masts||[]).map((mm,i)=>{
const lo=lowersB[i];
const mz=mm.at===aftAtB&&H.masts.length>=3&&!H.iron&&mixedSqB
&&lo<mainLowerB*.95
&&(mm.rig==='square'||mm.rig==='gaff'||mm.rig==='lateen');
return mz?Math.min(lo/ mainLowerB,.60):lo/ mainLowerB;
});
if((H.masts||[]).length>=2){
const cols=[];
g.traverse(o=>{
if(!o.isMesh||!o.userData.part)return;
if(o.userData.part.key!=='mast'||o.userData.part.name!=='Mast')return;
const bb=new THREE.Box3().setFromObject(o);
if(bb.max.y-bb.min.y<Math.min(3,H.beam*.35))return;
cols.push({x:(bb.min.x+bb.max.x)/2,d:bb.max.z-bb.min.z});
});
const drawn=(H.masts||[]).map(()=>0);
cols.forEach(c=>{
let bi=-1,bd=1e9;
(H.masts||[]).forEach((mm,i)=>{
const dx=Math.abs(c.x-((mm.at||0)-.5)*H.lwl);
if(dx<bd){bd=dx;bi=i;}
});
if(bi>=0&&bd<H.lwl*.12)drawn[bi]=Math.max(drawn[bi],c.d);
});
const seen=drawn.map((d,i)=>({d,e:expD[i]})).filter(s=>s.d>0);
let worst=null;
for(let i=0;i<seen.length;i++)
for(let j=i+1;j<seen.length;j++){
const r=(seen[i].d/ seen[j].d)/(seen[i].e/ seen[j].e);
const off=Math.abs(Math.log(r));
if(!worst||off>worst.off)worst={off,i,j};
}
if(worst&&worst.off>Math.log(1.35))
say(v.id,'every mast from one tree',
`lower masts drawn ${seen.map(s => s.d.toFixed(2)).join('/')} m through `+
`where their lengths ask ${seen.map(s => (H.beam * 0.06 * s.e).toFixed(2)).join('/')} — `+
"diameter follows the spar's own length (Steel 1794 p.39)");
}
}
{
if(H.iron&&(H.masts||[]).length){
const colsC=[];
g.traverse(o=>{
if(!o.isMesh||!o.userData.part)return;
if(o.userData.part.key!=='mast')return;
if(!/^(Iron|Steel|Wooden) mast$/.test(o.userData.part.name||''))return;
const bb=new THREE.Box3().setFromObject(o);
if(bb.max.y-bb.min.y<Math.min(3,H.beam*.35))return;
colsC.push({x:(bb.min.x+bb.max.x)/2,d:bb.max.z-bb.min.z});
});
(H.masts||[]).forEach((mm,i)=>{
const lo=lowerOf(mm);
const pole=mm.rig==='square'?lo*1.9
:mm.rig==='gaff'?(mm.topmast?lo*1.52:lo)
:lo;
const expDia=mm.diaM!==undefined?mm.diaM:pole/55;
let drawn=0;
colsC.forEach(c=>{
if(Math.abs(c.x-((mm.at||0)-.5)*H.lwl)<H.lwl*.12)
drawn=Math.max(drawn,c.d);
});
if(!drawn)
say(v.id,'a recorded mast not drawn',
`mast ${i} at u=${mm.at} declares ${expDia.toFixed(2)} m through and no `+
'iron mast stands at its station');
else if(Math.abs(Math.log(drawn/ expDia))>Math.log(1.25))
say(v.id,'an iron mast grown from a tree',
`mast ${i} drawn ${drawn.toFixed(2)} m through where `+
(mm.diaM!==undefined?'the record says':'the tube law derives')+
` ${expDia.toFixed(2)} m — an iron mast's diameter is the record's, or `+
'poleM/55 labelled derived (Research/IRON-MASTS.md)');
});
}
}
{
const steelMainD=(H.lwl+H.beam)/2;
const lowersD=(H.masts||[]).map(mm=>
lowerOf(mm));
const mainLowerD=Math.max(...lowersD,0)||1;
const aftAtD=Math.max(...(H.masts||[]).map(mm=>mm.at||0),0);
const mixedSqD=(H.masts||[]).some(mm=>mm.rig==='square');
const yardsD=[];
g.traverse(o=>{
if(!o.isMesh)return;
const p=tagOf(o);
if(!p||p.key!=='yard'||p.name!=='Yard')return;
const bb=new THREE.Box3().setFromObject(o);
const xE=bb.max.x-bb.min.x,yE=bb.max.y-bb.min.y,zE=bb.max.z-bb.min.z;
if(zE<=xE||yE>zE*.25)return;
yardsD.push({x:(bb.min.x+bb.max.x)/2,y:(bb.min.y+bb.max.y)/2,
len:Math.hypot(xE,zE),d:yE});
});
const byStation=new Map();
yardsD.forEach(yd=>{
let bi=-1,bd=1e9;
(H.masts||[]).forEach((mm,i)=>{
const dx=Math.abs(yd.x-((mm.at||0)-.5)*H.lwl);
if(dx<bd){bd=dx;bi=i;}
});
if(bi<0||bd>H.lwl*.18)return;
if(!byStation.has(bi))byStation.set(bi,[]);
byStation.get(bi).push(yd);
});
byStation.forEach((ys,mi)=>{
const mm=H.masts[mi];
const mz=mm.at===aftAtD&&(H.masts||[]).length>=3&&!H.iron&&mixedSqD
&&lowersD[mi]<mainLowerD*.95
&&(mm.rig==='square'||mm.rig==='gaff'||mm.rig==='lateen');
ys.sort((a,b)=>a.y-b.y).forEach((yd,rank)=>{
const rate=rank===0?(mz?.625:.700):rank<=2?.625:.600;
const exp=H.iron?yd.len/50:yd.len*rate/36;
if(Math.abs(Math.log(yd.d/ exp))>Math.log(1.35))
say(v.id,"a yard cut from the ship's beam",
`yard at u=${mm.at} tier ${rank}, ${yd.len.toFixed(1)} m long, drawn `+
`${yd.d.toFixed(2)} m through where its own length asks ${exp.toFixed(2)} — `+
(H.iron?'a steel yard is length/50 at the slings (Peking 1911, Great Eastern 1858)'
:"yard diameter follows the spar's own length (Steel 1794, "+
'"Proportional Diameters of Yards")'));
});
});
}
rows.push({id:v.id,loa:H.loa,airAboveDeck:+airM.toFixed(1),
parts:Object.keys(part).length,
funnelH:part.funnel?+(part.funnel.y[1]-deckY).toFixed(1):null});
}
{
const curveOwner={};
for(const v of list){
if(!v.polar||!v.polar.curve)continue;
const k=JSON.stringify(v.polar.curve);
if(curveOwner[k])say(v.id,'shared polar curve','byte-identical with '+curveOwner[k]);
else curveOwner[k]=v.id;
}
}
{
if(typeof btPolarSpeed!=='undefined')
say('battle','a second speed model',
'btPolarSpeed exists again — the Action must ask route.js\'s polarSpeed, not its own interpolator');
for(const fn of['compilePolar','polarSpeed','polarBeat'])
if(typeof window[fn]!=='function')
say('battle','shared polar model unreachable',
fn+' is not a page global — the battle compiles and evaluates through it at open');
}
{
const BATS=(typeof APP!=='undefined'&&APP.battles&&APP.battles.battles)||[];
const VS=(typeof APP!=='undefined'&&APP.vessels&&APP.vessels.vessels)||[];
for(const b of BATS){
if(!b.campaign)continue;
const bid='battle-'+b.id;
if(!Array.isArray(b.fleets)||b.fleets.length<2)
say(bid,'a campaign without its two fleets',
'the Action and the board need the two principals in battle.fleets[0] and [1]');
else{
b.fleets.slice(0,2).forEach((F,i)=>{
if(F.side!==undefined&&F.side!==i)
say(bid,'a principal fleet on the wrong side',
`fleets[${i}] ("${F.name}") declares side ${F.side} — the gauge names FL[0]/FL[1] by index`);
});
b.fleets.slice(2).forEach(F=>{
if(F.side!==0&&F.side!==1)
say(bid,'an attached fleet with no side',
`"${F.name}": a third fleet block must declare side 0 or 1 explicitly`);
});
}
if(typeof b.powder!=='boolean')
say(bid,'a campaign without an armament record',
'powder must be true or false — the gunfire path asks it, and absence is not an answer');
if(typeof b.year!=='number')
say(bid,'a campaign without a year','the date line is d.d + btYear(year)');
if(!Array.isArray(b.cam)||b.cam.length!==3||!b.cam.every(isFinite))
say(bid,'a campaign without a board camera','cam is [lon, lat, altitude km]');
for(const F of(b.fleets||[])){
const ves=SHIPS_BT.fleetShip?SHIPS_BT.fleetShip(b,F.id):VS.find(x=>x.id===F.id);
if(!ves||!ves.hull||!ves.polar)
say(bid,'a fleet no vessel answers to',
`fleet "${F.name}" asks for vessel "${F.id}" — not in the vessel list with hull `+
'and polar, so the Action would draw an empty sea under a working UI');
if(!(F.n>=1)||!F.name||!/^[0-9a-f]{6}$/i.test(F.color||'')||!F.chip)
say(bid,'a fleet with a broken record',
`"${F.id}": n ≥ 1, name, 6-digit color and chip are all required`);
const fm=F.form||{};
const formOk=fm.shape==='crescent'
?[fm.front,fm.depth,fm.lead].every(isFinite)
:fm.shape==='ranks'
?[fm.front,fm.rows,fm.gap].every(isFinite)&&fm.rows>=1
:false;
if(!formOk)
say(bid,'a fleet with no formation',
`"${F.id}": form.shape must be crescent (front/depth/lead) or ranks (front/rows/gap)`);
}
const C=b.campaign;
if(C.length<2)
say(bid,'a campaign of one day','the fleet heading is the track\'s own bearing, day to day');
C.forEach((day,i)=>{
for(const k of['lon','lat','elon','elat'])
if(!isFinite(day[k]))say(bid,'a campaign day off the map',`day ${i} ("${day.d}") ${k}`);
if(!(day.rng>0))say(bid,'a campaign day without a range',`day ${i} ("${day.d}")`);
if(!(day.w>=0&&day.w<=360)||!(day.f>=0&&day.f<=12))
say(bid,'a campaign day with impossible weather',
`day ${i} ("${day.d}") w=${day.w} f=${day.f}`);
if(!day.d||!day.t)say(bid,'a campaign day with no record',`day ${i}`);
if(day.a!==undefined&&day.a!==true)
say(bid,'an action flag that is not a flag',`day ${i} ("${day.d}") a=${day.a}`);
if(day.hd!==undefined&&!(day.hd>=0&&day.hd<=360))
say(bid,'a day with an impossible facing',
`day ${i} ("${day.d}") hd=${day.hd} — an authored fleet heading is a compass bearing`);
if(day.ck!==undefined||day.cs!==undefined)
if(!(day.ck>=0&&day.ck<=15)||!(day.cs>=0&&day.cs<=360))
say(bid,'a stream that is not a vector',
`day ${i} ("${day.d}") cs=${day.cs} ck=${day.ck} — a tidal stream is a set `+
'(degrees toward, 0-360) and a rate (knots), both or neither');
if(day.anc!==undefined
&&(!Array.isArray(day.anc)||!day.anc.length
||!day.anc.every(a=>a===0||a===1)))
say(bid,'an anchor that names no fleet',
`day ${i} ("${day.d}") anc=${JSON.stringify(day.anc)} — anc lists the sides (0/1) lying to anchors`);
});
if(b.shore){
const sh=b.shore;
if(!sh.src||![sh.lon0,sh.lat0,sh.lon1,sh.lat1].every(isFinite)
||!(sh.lon1>sh.lon0)||!(sh.lat1>sh.lat0))
say(bid,'a shore without bounds','shore needs src and lon0<lon1, lat0<lat1');
const pr=sh.probes||[];
if(!pr.some(p=>p.land===true)||!pr.some(p=>p.land===false))
say(bid,'a shore without witnesses',
'probes must name at least one point that is land and one that is water — '+
'a mirrored patch passes any test that only asks one side');
for(const p of pr)
if(!isFinite(p.lon)||!isFinite(p.lat)||typeof p.land!=='boolean'
||p.lon<=sh.lon0||p.lon>=sh.lon1||p.lat<=sh.lat0||p.lat>=sh.lat1)
say(bid,'a probe off its own patch',`"${p.n}"`);
if(typeof SHIPS_BT==='undefined'||typeof SHIPS_BT.btShoreElev!=='function'
||typeof SHIPS_BT.btShoreLoad!=='function')
say(bid,'a shore the Action cannot sample',
'SHIPS_BT.btShoreElev / btShoreLoad missing');
if(typeof SHIPS_BT!=='undefined'&&SHIPS_BT.SHORE_PALS
&&!SHIPS_BT.SHORE_PALS[sh.veg])
say(bid,'a shore in another climate\'s clothes',
`shore.veg "${sh.veg}" names no palette in SHORE_PALS — `+
`known: ${Object.keys(SHIPS_BT.SHORE_PALS).join(', ')}`);
else{
const B=SHIPS_BT.BT;
if(!B.shoreGrid||B.shoreFor!==b.id){
try{SHIPS_BT.btShoreLoad(b);}catch(e){}
for(let w=0;w<200&&!B.shoreReady;w++)
await new Promise(r=>setTimeout(r,50));
}
if(B.shoreGrid&&B.shoreFor===b.id&&SHIPS_BT.closeBasins){const n=SHIPS_BT.closeBasins(Float32Array.from(B.shoreGrid),B.shoreW,B.shoreH,b,b.shore,new Uint8Array(B.shoreGrid.length*4));if(n)say(b.id,'a polder drawn as sea',n+' cells at or under 0 that the sea does not reach');}
if(!B.shoreGrid||B.shoreFor!==b.id)
say(bid,'a shore that did not load',
`${sh.src} — no grid after btShoreLoad (staging the strait on open ocean)`);
else{
for(const p of pr){
const el=SHIPS_BT.btShoreElev(p.lon,p.lat);
if(p.land!==(el>0))
say(bid,'a shore that contradicts its witnesses',
`"${p.n}" (${p.lon}, ${p.lat}) reads ${el.toFixed(1)} m but must be ${p.land ? 'land' : 'water'} — `+
'mirrored, misplaced or misdecoded patch');
}
(b.campaign||[]).forEach((d,i)=>{
const el=SHIPS_BT.btShoreElev(d.lon,d.lat);
if(el>-2.0)
say(bid,'a campaign day anchored on dry land',
`day ${i} ("${d.d}") at (${d.lon}, ${d.lat}) reads ${el.toFixed(1)} m`);
});
{
const G=B.shoreGrid,W=B.shoreW,H=B.shoreH,seen=new Uint8Array(G.length),q=[];
const put=i=>{if(!seen[i]&&G[i]<=0){seen[i]=1;q.push(i);}};
for(let x=0;x<W;x++){put(x);put((H-1)*W+x);}
for(let y=0;y<H;y++){put(y*W);put(y*W+W-1);}
while(q.length){const i=q.pop(),x=i%W;
if(x>0)put(i-1);if(x<W-1)put(i+1);if(i>=W)put(i-W);if(i<G.length-W)put(i+W);}
(b.campaign||[]).forEach((d,i)=>{for(const[lo,la,who]of[[d.lon,d.lat,'station'],[d.elon,d.elat,'enemy station']]){
const x=Math.floor((lo-sh.lon0)/(sh.lon1-sh.lon0)*W),y=Math.floor((sh.lat1-la)/(sh.lat1-sh.lat0)*H);
if(x>=0&&x<W&&y>=0&&y<H&&G[y*W+x]<=0&&!seen[y*W+x])
say(bid,'a station in water the sea does not reach',
`day ${i} ("${d.d}") ${who} at (${lo}, ${la}): an inland pool, kept as sea only because a fleet is drawn in it`);
}});
}
{
const W=sh.wide,DISC=42000;
if(!W||!W.src||!W.provenance)say(bid,'A-BTWIDE a shore with no wide patch','shore.wide with src and provenance is required');
else{
if(!(W.lon0<=sh.lon0&&W.lat0<=sh.lat0&&W.lon1>=sh.lon1&&W.lat1>=sh.lat1))
say(bid,'A-BTWIDE a wide patch that does not contain the fine one',JSON.stringify([W.lon0,W.lat0,W.lon1,W.lat1]));
(b.campaign||[]).forEach((d,i)=>{
const dla=DISC/111132,dlo=DISC/(111320*Math.cos(d.lat*Math.PI/180));
const touches=!(d.lon+dlo<sh.lon0||d.lon-dlo>sh.lon1||d.lat+dla<sh.lat0||d.lat-dla>sh.lat1);
if(touches&&!(d.lon-dlo>=W.lon0&&d.lon+dlo<=W.lon1&&d.lat-dla>=W.lat0&&d.lat+dla<=W.lat1))
say(bid,'A-BTWIDE a land disc past the wide patch',`day ${i} ("${d.d}"): its 42 km disc reaches the fine patch and leaves the wide one`);
});
if(!B.wideGrid||!B.wideB||B.wideB.lon0!==W.lon0||B.wideB.lat1!==W.lat1)
say(bid,'A-BTWIDE a wide patch that did not load',W.src);
else{
const mid=[(sh.lon0+sh.lon1)/2,(sh.lat0+sh.lat1)/2],eps=.000005;
for(const[lo,la,dlo,dla]of[[sh.lon0,mid[1],1,0],[sh.lon1,mid[1],-1,0],[mid[0],sh.lat0,0,1],[mid[0],sh.lat1,0,-1]]){
const ein=SHIPS_BT.btShoreElev(lo+dlo*eps,la+dla*eps),eout=SHIPS_BT.btShoreElev(lo-dlo*eps,la-dla*eps);
if(Math.abs(ein-eout)>1.5)say(bid,'A-BTWIDE a step at the fine patch\'s edge',`(${lo}, ${la}): ${ein.toFixed(1)} m inside, ${eout.toFixed(1)} m outside`);
}
}
}
for(const k of['BT_LAND_VERT.vert','BT_LAND_FRAG.frag','SEA_FRAG.frag'])
if(!/float btShoreAt\(/.test(SHADERS[k]||'')||!/smoothstep\(0\.0, 1500\.0/.test(SHADERS[k]||''))
say(bid,'A-BTWIDE a shader without the two-raster rule',k);
if(!/\/ 1500/.test(SHIPS_BT.btShoreElev.toString())||!/wideGrid/.test(SHIPS_BT.btShoreElev.toString()))
say(bid,'A-BTWIDE the grounding grid without the two-raster rule','btShoreElev must blend the wide patch over 1500 m as BTSHORE does');
for(const k of['BT_LAND_VERT.vert','BT_LAND_FRAG.frag','SEA_FRAG.frag'])
if(!/BT_TIDE_OF\(tf\)/.test(SHADERS[k]||''))say(bid,'A-TIDE a shader that does not take the tide off the flats',k);
if(!/tideGrid/.test(SHIPS_BT.btShoreElev.toString()))
say(bid,'A-TIDE the grounding grid without the tide','btShoreElev must take BT.tide off the cells tideGrid marks');
const tidal=(b.campaign||[]).filter(d=>d.tide);
if(tidal.length&&!b.tideProvenance)say(bid,'A-TIDE a tide with no provenance',`${tidal.length} days carry tide`);
if(tidal.length&&!(B.tideGrid&&B.tideGrid.some(v=>v>.5)))
say(bid,'A-TIDE a tide on a patch with no flats',`${tidal.length} days carry tide; the shore raster marks no intertidal cell`);
for(const d of tidal)
if(!(Math.abs(d.tide.h)<4&&(d.tide.rise===1||d.tide.rise===-1)&&Array.isArray(d.tide.ev)))
say(bid,'A-TIDE a malformed tide',`${d.d}: ${JSON.stringify(d.tide)}`);
if(tidal.length&&b.tideProvenance){
const tp=b.tideProvenance,nm=tp.indexOf('Not modelled');
if(!/age of the tide/.test(nm<0?tp:tp.slice(0,nm))||(nm>=0&&/age of the tide/.test(tp.slice(nm))))
say(bid,'A-TIDE springs on the full moon','tideProvenance must state the age of the tide as modelled (S2 lagging M2)');
}
for(const d of tidal)
if(!(Array.isArray(d.tide.s)&&d.tide.s.length===3&&isFinite(d.ck)&&isFinite(d.cs)&&d.ck>=0&&d.ck<6))
say(bid,'A-STREAM a tide with no stream',`${d.d}: tide.s ${JSON.stringify(d.tide.s)}, ck ${d.ck}, cs ${d.cs}`);
const SOf=SHIPS_BT.btStreamOf||(d=>d.stream||(d.tide&&d.tide.s));
for(const d of(b.campaign||[]))
if(isFinite(d.ck)&&!SOf(d))say(bid,'A-STREAM a stream entered by hand',`${d.d}: ck ${d.ck}, cs ${d.cs}, no stream record`);
else if(d.stream&&!(Array.isArray(d.stream)&&d.stream.length===3&&isFinite(d.ck)&&isFinite(d.cs)&&d.ck>=0&&d.ck<6))
say(bid,'A-STREAM a malformed stream',`${d.d}: stream ${JSON.stringify(d.stream)}, ck ${d.ck}, cs ${d.cs}`);
if((b.campaign||[]).some(d=>SOf(d))&&!b.streamProvenance)say(bid,'A-STREAM a stream with no provenance','streamProvenance');
if(SHIPS_BT.btSetDay&&!/btStreamOf\(d\)/.test(String(SHIPS_BT.btSetDay)))
say(bid,'A-STREAM a stream record the header cannot read','btSetDay must read the day\'s stream through btStreamOf');
if(SHIPS_BT.btSetDay&&!/streamGauge/.test(String(SHIPS_BT.btSetDay)))
say(bid,'A-STREAM the stream takes the weather gauge on every day','btSetDay must ask streamGauge before replacing the gauge line');
if(!/btRides/.test(String(SHIPS_BT.btFrame)))
say(bid,'A-STREAM an anchored ship on the fleet heading','btFrame must swing an anchored ship to btRides');
if(b.campaign.some(d=>Array.isArray(d.anc)&&d.anc.length)){
const cv=String(SHIPS_BT.btCanvas||'');
if(!/btCanvas\(\)/.test(String(SHIPS_BT.btSetDay))||!/btAnchored/.test(cv)||!/furled: true/.test(cv))
say(bid,'A-FURL an anchored fleet under sail','btSetDay must call btCanvas, which furls the canvas of a ship btAnchored names');
else if(B.spec&&B.spec.id===b.id)
for(const s of B.ships)
if(SHIPS_BT.BT.anc.indexOf(s.side)>=0&&!s.fleetFurled&&!(s.furl&&s.furl.visible&&!s.set.visible))
say(bid,'A-FURL an anchored ship under sail',`${s.id}, side ${s.side}, on ${b.campaign[B.day].d}`);
}
if(typeof SHIPS_BT.btTarget!=='function'||!/btTarget\(\)/.test(String(SHIPS_BT.btFrame))||!/tgtXZ\[0\], 12, BT\.tgtXZ\[1\]/.test(String(SHIPS_BT.btFrame)))
say(bid,'A-CAMTARGET the camera cannot be aimed','btFrame must orbit btTarget() and fit the sun on BT.tgtXZ');
else if(B.spec&&B.spec.id===b.id&&B.shoreGrid){
const keep=B.tgt;
for(const d of b.campaign)if(isFinite(d.elon)&&isFinite(d.elat)){
B.tgt={lon:d.elon,lat:d.elat};
const[x,z]=SHIPS_BT.btTarget(),e1=SHIPS_BT.btElevLocal(x,z),e0=SHIPS_BT.btShoreElev(d.elon,d.elat);
if(Math.abs(e1-e0)>.5)say(bid,'A-CAMTARGET a target off its place',`${d.d}: ${d.elon}, ${d.elat} reads ${e0.toFixed(1)} m on the raster and ${e1.toFixed(1)} m through btTarget`);
}
B.tgt=keep;
}
const fd=b.campaign.filter(d=>d.fire);
if(fd.length){
if(!b.fireShip||!b.fireProvenance)say(bid,'A-FIRE fireships with no model or record','fireShip, fireProvenance');
for(const d of fd){
const f=d.fire,km=Array.isArray(f)&&Math.hypot((f[0]-d.lon)*70*Math.cos(d.lat*Math.PI/180)/ .629,(f[1]-d.lat)*111.1);
if(!(Array.isArray(f)&&f.every(isFinite)&&km<5))say(bid,'A-FIRE fireships out of the day',`${d.d}: ${JSON.stringify(f)}`);
}
const sf=String(SHIPS_BT.btStepFire||'');
if(!/btFire\(/.test(String(SHIPS_BT.btSetDay))||!/btStepFire\(/.test(String(SHIPS_BT.btFrame))||!sf||/Math\.random/.test(sf)||!/uFire/.test(SHADERS['SEA_FRAG.frag']||''))
say(bid,'A-FIRE fireships not drawn','btSetDay must call btFire, btFrame btStepFire (no Math.random), and SEA_FRAG must carry uFire');
else if(B.spec&&B.spec.id===b.id){
const day=b.campaign[B.day],lit=B.sea.material.uniforms.uFire.value.filter(v=>v.w>0).length;
const shown=B.fire?B.fire.ships.filter(f=>f.obj.visible):[];
if(day.fire&&(lit!==8||shown.length!==8))say(bid,'A-FIRE fireships not drawn',`${day.d}: ${shown.length} shown, ${lit} lit`);
if(!day.fire&&(lit||shown.length))say(bid,'A-FIRE fireships on a day without them',`${day.d}: ${shown.length} shown, ${lit} lit`);
if(day.fire&&B.shoreGrid)for(const f of shown)if(SHIPS_BT.btElevLocal(f.x,f.z)>-2)say(bid,'A-FIRE a fireship on land',`${day.d} at (${f.x.toFixed(0)}, ${f.z.toFixed(0)})`);
}
const SH=window.SHADERS||{},H=window.SHIPS_HULL;
const lightless=['HULL_FRAG.frag','DECK_FRAG.frag','STEEL_FRAG.frag','SAIL_FRAG.frag'].filter(k=>{
const src=SH[k]||'',sl=src.slice(src.indexOf('vec3 shipLit('),src.indexOf('vec3 shipLit(')+600);
return!/vec3 fireOn\(vec3 P, vec3 N\)/.test(src)||!/fireOn\(vP, N\)/.test(k==='SAIL_FRAG.frag'?src:sl)||(k==='SAIL_FRAG.frag'&&!/fireOn\(vP, -N\)/.test(src));
});
if(lightless.length||!/uFire/.test(String(SHIPS_BT.btFrame).match(/setLight\([^;]*/)||'')||!/fire/.test(String(H.setLight)))
say(bid,'A-FIRE-LIGHT the fire does not light the ships',lightless.length?lightless.join(', ')+' without fireOn':'btFrame must pass the sea\'s uFire to setLight, and setLight write it');
const litShips=((H.SHIP_LIGHT.uFire||{}).value||[]).filter(v=>v.w>0).length;
if(litShips&&!(B.spec&&B.fire&&B.fire.on))say(bid,'A-FIRE-LIGHT a fire lights a scene that has none',`${litShips} lit in SHIP_LIGHT`);
if(!Array.isArray(b.fireSet)||!b.fireSet.length||!/set: BT\.spec\.fireSet/.test(String(SHIPS_BT.btFire)))
say(bid,'A-FIRE-SET fireships under every sail','the battle must name the set sails (fireSet) and btFire pass them to buildShip');
else{
const fv=SHIPS_BT.fleetShip(b,b.fireShip),G=H.buildShip(fv.hull,{fine:true,set:b.fireSet}),wrong=[],hits=new Set();
G.traverse(o=>{const u=o.userData||{};
const t=u.slung&&!u.bare?{mi:u.slung.mast,names:[u.slung.tier,u.slung.kind],furled:!!u.slung.furled}
:u.lateen&&o.isMesh?{mi:u.lateen.mast,names:['lateen'],furled:!!u.lateen.furled}:null;
if(!t)return;
const named=t.names.map(n=>t.mi+':'+n).filter(k=>b.fireSet.includes(k));
named.forEach(k=>hits.add(k));
if((named.length>0)===t.furled)wrong.push(t.mi+':'+t.names[0]+(t.furled?' furled':' set'));});
const unknown=b.fireSet.filter(k=>!hits.has(k));
if(wrong.length||unknown.length)say(bid,'A-FIRE-SET a fireship\'s canvas is not the record\'s',(wrong.length?'wrong: '+wrong.join(', '):'')+(unknown.length?' no such tier: '+unknown.join(', '):''));
if(B.spec&&B.spec.id===b.id&&B.fire&&B.fire.ships.length){
const pu=B.fire.ships[0].obj.children[0].userData;
if(JSON.stringify(pu.set)!==JSON.stringify(b.fireSet))say(bid,'A-FIRE-SET fireships under every sail','the Action\'s fireship was not built with fireSet');
}
}
}
}
}
if(B.spec&&B.spec.id===b.id&&B.shoreFor===b.id&&B.shoreGrid){
for(const s of B.ships){
const el=SHIPS_BT.btElevLocal(s.x,s.z);
if(el>0)
say(bid,'a ship on dry land',
`side ${s.side} at local (${s.x.toFixed(0)}, ${s.z.toFixed(0)}) sits on ${el.toFixed(1)} m of ground`);
}
}
}
if(typeof SHIPS_BT!=='undefined'&&SHIPS_BT.btFrame
&&!/btElevLocal/.test(String(SHIPS_BT.btFrame)))
say(bid,'a helm that ignores the shore',
'btFrame no longer refuses a grounding step — ships will sail up the hillsides');
}
}
if(window.SHIPS_BT){
const src=String(SHIPS_BT.btFrame);
if(/GRAVELINES/.test(src))
say('battle','gunfire by regex again',
'btFrame matches the day\'s prose for GRAVELINES — the a flag and powder are the record');
if(!/\.a\b/.test(src)||!/powder/.test(src))
say('battle','gunfire not asking the record',
'btFrame must gate its broadsides on the day\'s a flag and the battle\'s powder field');
if(typeof SHIPS_BT.formStation!=='function')
say('battle','the formation model unreachable',
'SHIPS_BT.formStation is the one implementation both views draw');
if(typeof startCampaign==='function'&&!/formStation/.test(String(startCampaign)))
say('battle','the board keeps its own formation',
'startCampaign no longer draws SHIPS_BT.formStation — two shapes for one fleet');
if(typeof SHIPS_BT.btYear!=='function'||SHIPS_BT.btYear(-480)!=='480 BC'
||SHIPS_BT.btYear(1588)!=='1588')
say('battle','a year that cannot go BC',
'btYear(-480) must read "480 BC" — Salamis is dated like the vessels are');
const src158=String(SHIPS_BT.btFrame);
if(BATS.some(b=>(b.campaign||[]).some(dd=>dd.ck!==undefined))
&&!/curMs/.test(src158))
say('battle','a helm that ignores the stream',
'a campaign day carries a tidal rate (ck) but btFrame never reads BT.curMs — the tide would be a caption, not a force');
if(BATS.some(b=>(b.campaign||[]).some(dd=>dd.anc!==undefined))
&&!/anchored|\.anc\b/.test(src158))
say('battle','an anchor the helm never feels',
'a campaign day states the anchor fact (anc) but btFrame never reads it — the anchored fleet would drift on the stream its cable holds');
}
if(typeof startCampaign==='function'&&typeof stepCampaign==='function'
&&typeof clearCampaign==='function'){
for(const b of BATS){
if(!b.campaign||!b.fleets)continue;
try{
startCampaign(b);
stepCampaign(.001);
}catch(e){
say('battle-'+b.id,'a board that cannot draw its campaign',
'startCampaign/stepCampaign threw: '+e.message);
}finally{
try{clearCampaign();}catch(e){}
}
}
}
}
if(typeof selectEra==='function'&&typeof seaLevelAt==='function'
&&window.SHIPS_ROUTE&&typeof S!=='undefined'&&typeof eraTracks!=='undefined'
&&APP.chapters&&APP.voyages){
const RT=window.SHIPS_ROUTE;
const eraHome=S.era;
const chs=APP.chapters.chapters||[];
const drain=async()=>{
for(let w=0;w<2000&&typeof fleetQueueBusy==='function'&&fleetQueueBusy();w++){
try{if(typeof pumpFleetQueue==='function')pumpFleetQueue(24);}catch(e){break;}
await new Promise(r=>setTimeout(r,0));
}
};
for(let e=0;e<chs.length;e++){
try{selectEra(e);}catch(err){
say('era-'+e,'an era that cannot build its fleet','selectEra threw: '+err.message);
continue;
}
await drain();
const want=Math.round((seaLevelAt(S.year)||0)/5)*5;
if(RT.FINE.ready&&RT.FINE.datum!==want)
say('era-'+e,'the router and the renderer hold two shorelines',
`FINE.datum ${RT.FINE.datum} m against seaLevelAt(${S.year}) = ${want} m — `
+'every track in this era was planned on a coastline the viewer is not shown');
for(const tr of eraTracks){
const legs=tr.legs||[];
let ashore=0,total=0,run=0,maxRun=0,at=null;
const test=(lon,lat)=>{
total++;
if(!RT.fineIsWater(lon,lat)){
ashore++;run++;if(run>maxRun)maxRun=run;
if(!at)at=[lon,lat];
}else run=0;
};
for(let i=0;i<legs.length;i++){
test(legs[i].lon,legs[i].lat);
if(i<legs.length-1){
const b=legs[i+1],dl=((b.lon-legs[i].lon+540)%360)-180;
test(legs[i].lon+dl/2,(legs[i].lat+b.lat)/2);
}
}
if(maxRun>=2)
say(tr.name||tr.vesselId,'a voyage drawn on the model\'s own land',
`era ${e}: ${ashore} of ${total} track samples ashore at the era's own sea `
+`level, longest run ${maxRun}`
+(at?`, first at (${at[0].toFixed(2)}, ${at[1].toFixed(2)})`:''));
if(typeof showVoyageCard==='function'&&document.getElementById('cRows')){
const vv=((APP.voyages.voyages||APP.voyages)||[])
.find(x=>x.name===tr.name);
if(vv){
try{
showVoyageCard(vv);
const rowsTxt=document.getElementById('cRows').textContent||'';
const has=rowsTxt.indexOf('Route fallback')>=0;
const need=!!(tr.give&&(tr.give.legs||tr.give.unfixed||tr.give.ashore));
if(need&&!has)
say(tr.name,'a give-up the card does not confess',
`era ${e}: the track carries give ${JSON.stringify(tr.give)} and the `
+'voyage card shows no Route fallback row');
if(!need&&has)
say(tr.name,'a caveat on a clean track',
`era ${e}: the card shows a Route fallback row but the track's own `
+'ledger is clean');
}catch(err){
say(tr.name,'a voyage card that cannot open',
'showVoyageCard threw: '+err.message);
}
}
}
}
}
try{selectEra(eraHome);await drain();}catch(e){}
}
if(typeof fillLandRow==='function'&&typeof selectEra==='function'
&&window.SHIPS_ROUTE&&APP.ports&&APP.chapters){
const RT=window.SHIPS_ROUTE;
const eraHome2=S.era;
const drain2=async()=>{
for(let w=0;w<2000&&typeof fleetQueueBusy==='function'&&fleetQueueBusy();w++){
try{if(typeof pumpFleetQueue==='function')pumpFleetQueue(24);}catch(e){break;}
await new Promise(r=>setTimeout(r,0));
}
};
try{
selectEra(0);await drain2();
const cell=document.createElement('div');
cell.innerHTML='<table><tr><td class="pc-land">—</td></tr></table>';
if(typeof PSGV!=='undefined')PSGV.landKey=undefined;
fillLandRow(cell,{at:{lon:126.4,lat:-10.1}});
const txt=cell.querySelector('.pc-land').textContent;
for(const p of(APP.ports.ports||[]))
if(p.name&&txt.includes(p.name))
say('passage-readout','a gazetteer that names a place out of its own time',
`era 0, year ${S.year}: the land row reads "${txt}" — "${p.name}" is a port `
+'of the modern record naming a coast sixty millennia before any port existed');
const m=txt.match(/^(\d+) nm/);
if(m&&RT.FINE&&RT.FINE.ready){
const texNm=40075/ RT.FINE.w*Math.cos(-10.1*Math.PI/180)/1.852;
if(+m[1]<texNm)
say('passage-readout','a distance the field cannot state',
`the land row reads "${txt}" but the fine raster's texel here is `
+`${texNm.toFixed(1)} nm — sub-texel ranges must say "under"`);
}
}catch(e){
say('passage-readout','a land row that cannot be asked','fillLandRow threw: '+e.message);
}
try{selectEra(eraHome2);await drain2();}catch(e){}
}
const SOURCES=[
{file:'audit-hulls.js',helper:'sideOf',shapes:[
new RegExp("[<>]=?\\s*0\\s*\\?\\s*'(?:port|starboard|stbd|z[+−])",'g'),
new RegExp(":\\s*'(?:port|starboard|stbd|z[+−])(?: side)?'",'g')]},
{file:'js/hull.js',helper:'sideName',shapes:[
new RegExp("[<>]=?\\s*0\\s*\\?\\s*'[,\\s]*(?:port|starboard|stbd|z[+−])\\b",'gi'),
new RegExp("\\?[^:\\n]*:\\s*'[,\\s]*(?:port|starboard|stbd|z[+−])\\b[^']*'",'gi')]},
];
for(const S of SOURCES){
try{
const src=await(await fetch(S.file,{cache:'no-store'})).text();
const lines=new Set();
for(const re of S.shapes){let m;while((m=re.exec(src)))lines.add(src.slice(0,m.index).split('\n').length);}
if(lines.size)
say(S.file.replace(/^js\//,''),'a side spelled outside '+S.helper,
`${lines.size} line${lines.size === 1 ? '' : 's'} spell${lines.size === 1 ? 's' : ''} a side from a sign (line${lines.size === 1 ? '' : 's'} ${[...lines].sort((a, b) => a - b).join(', ')}); every side-naming message goes through ${S.helper}`);
}catch(e){
say(S.file.replace(/^js\//,''),'an audit that cannot read its source',`fetch(${S.file}) threw: `+e.message);
}
}
if(typeof SW!=='undefined'&&SW.layout&&SW.layout.length>2){
let pr=null;
for(const e of SW.layout){let g;try{g=SHIPS_HULL.buildShip(e.v.hull,{fine:true});}catch(err){say(e.id,'a berth that cannot be measured',err.message);pr=null;continue;}
g.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g),lo=e.x+b.min.x,hi=e.x+b.max.x;
if(pr&&lo-pr.hi<2)say(e.id,"a ship that reaches into the next berth",`${(lo - pr.hi).toFixed(1)} m clear of ${pr.id}`);
pr={hi,id:e.id};}
}
if(typeof SW!=='undefined'&&SW.renderer&&SHIPS_HULL.setLight){
const mats=new Map(),V3=(x,y,z)=>new THREE.Vector3(x,y,z),L=SHIPS_HULL.SHIP_LIGHT,keep=[L.uSun.value.x,L.uSun.value.y,L.uSun.value.z];
for(const id of['ship-of-the-line','azzam','titanic']){const e=SW.layout.find(q=>q.id===id);if(!e)continue;
SHIPS_HULL.buildShip(e.v.hull,{fine:true}).traverse(o=>{const m=o.material;if(!o.isMesh||!m||!m.isShaderMaterial||m.colorWrite===false)return;
const k=m.fragmentShader.length+'/'+m.vertexShader.length;if(!mats.has(k)||(mats.get(k).m.uniforms.uCoverN&&mats.get(k).m.uniforms.uCoverN.value>0))mats.set(k,{m,key:o.userData.part?o.userData.part.key:'?'});});}
const T=new THREE.WebGLRenderTarget(64,64),px=new Uint8Array(64*64*4),R=SW.renderer;
const geo=new THREE.PlaneGeometry(4,4);geo.rotateY(Math.PI/2);
const shot=(m,sun,at)=>{const sc=new THREE.Scene(),me=new THREE.Mesh(geo,m);me.frustumCulled=false;sc.add(me);const c=new THREE.PerspectiveCamera(20,1,.1,100);c.position.copy(at);c.lookAt(0,0,0);
SHIPS_HULL.setLight(sun);const was=R.getRenderTarget(),sh=R.shadowMap.autoUpdate,ac=R.autoClear;R.shadowMap.autoUpdate=false;R.autoClear=true;R.setRenderTarget(T);R.clear();R.render(sc,c);R.readRenderTargetPixels(T,0,0,64,64,px);R.setRenderTarget(was);R.shadowMap.autoUpdate=sh;R.autoClear=ac;
let s=0,n=0;for(let i=0;i<px.length;i+=4){const j=i/4,x=j%64,y=(j-x)/64;if(x<26||x>37||y<26||y>37)continue;s+=px[i]+px[i+1]+px[i+2];n++;}return s/ n/3;};
const a=Math.PI/3,out=[];
for(const{m,key}of mats.values()){
const A=shot(m,V3(1,.4,0),V3(5,0,8.66)),B=shot(m,V3(1,.4,0),V3(5,0,-8.66)),C=shot(m,V3(-1,.4,0),V3(5,0,8.66)),D=shot(m,V3(-1,.4,0),V3(5,0,-8.66));
out.push(`${key} ${A.toFixed(1)} ${B.toFixed(1)} ${C.toFixed(1)} ${D.toFixed(1)}`);
if(A<4){say('every ship','a shader that draws nothing in the test',`${key}: ${A.toFixed(1)}`);continue;}
if(Math.abs(A-B)>.05*Math.max(A,B)||Math.abs(C-D)>.08*Math.max(C,D))say('every ship','a light that goes round with the eye',`${key}: ${A.toFixed(0)} and ${B.toFixed(0)} from the two sides, ${C.toFixed(0)} and ${D.toFixed(0)} with the sun behind`);
const SH=(blocked,dir,at)=>{if(!SHIPS_HULL.fitSun)return 0;const sc=new THREE.Scene(),me=new THREE.Mesh(geo,m),li=new THREE.DirectionalLight(0xffffff,1);me.frustumCulled=false;me.receiveShadow=true;me.castShadow=true;sc.add(me,li,li.target);
li.castShadow=true;li.shadow.mapSize.set(1024,1024);SHIPS_HULL.fitSun(li,dir,V3(0,0,0),6);SHIPS_HULL.setLight(dir);
if(blocked){const b=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,depthWrite:false}));b.position.copy(dir).normalize().multiplyScalar(4);b.castShadow=true;b.frustumCulled=false;sc.add(b);}
const c=new THREE.PerspectiveCamera(20,1,.1,100);c.position.copy(at);c.lookAt(0,0,0);const was=R.getRenderTarget(),ac=R.autoClear,au=R.shadowMap.autoUpdate;R.autoClear=true;R.shadowMap.autoUpdate=true;R.setRenderTarget(T);R.clear();R.render(sc,c);R.readRenderTargetPixels(T,0,0,64,64,px);R.setRenderTarget(was);R.autoClear=ac;R.shadowMap.autoUpdate=au;if(li.shadow.map)li.shadow.map.dispose();
let s=0,n=0;for(let i=0;i<px.length;i+=4){const j=i/4,x=j%64,y=(j-x)/64;if(x<26||x>37||y<26||y>37)continue;s+=px[i]+px[i+1]+px[i+2];n++;}return s/ n/3;};
const P0=SH(false,V3(1,.4,0),V3(5,0,8.66)),P1=SH(true,V3(1,.4,0),V3(5,0,8.66));
out.push(`${key} shadow ${P0.toFixed(1)} ${P1.toFixed(1)}`);
if(Math.abs(P0-A)>.03*A)say('every ship','a surface that shades itself',`${key}: ${A.toFixed(0)} with no map, ${P0.toFixed(0)} under one`);
if(P1>.85*P0||P1<.1*P0)say('every ship','a surface no shadow falls on',`${key}: ${P0.toFixed(0)} in the sun, ${P1.toFixed(0)} behind a square that stops it`);
if(C>.90*A||C<.15*A)say('every ship','a surface with no shadowed side',`${key}: ${A.toFixed(0)} with the sun before it, ${C.toFixed(0)} with the sun behind it`);
}
if(mats.size<4)say('every ship','a ship shader the test did not reach',`${mats.size} kinds`);
window.__SUN_REPORT=out;
SHIPS_HULL.setLight(V3(...keep));
const key=SW.key.position.clone().sub(SW.key.target.position).normalize(),gu=SW.ground.material.uniforms.uSun.value.clone().normalize();
for(const[n,d]of[["the ship's shaders",V3(...keep)],['the water',gu],['the sky',SW.sky.material.uniforms.uSun.value.clone().normalize()]])
if(d.angleTo(key)>1*Math.PI/180)say('shipwright','two suns in one scene',`${n}: ${(d.angleTo(key) * 180 / Math.PI).toFixed(1)} degrees from the key light`);
}else say('every ship','a ship lit by no scene','SHIPS_HULL.setLight is missing');
for(const f of['app','battle','shipwright','yard']){const s=await(await fetch('js/'+f+'.js',{cache:'no-store'})).text();
if(/\.render\(/.test(s)&&!/setLight\(/.test(s))say(f+'.js','a scene that draws ships and sets no sun','no setLight before its render');}
{const T=async f=>(await fetch('js/'+f+'.js',{cache:'no-store'})).text(),ap=await T('app'),ps=await T('passage'),sw=await T('shipwright');
if(!/renderer\.shadowMap\.enabled\s*=\s*(true|!0)/.test(ap)||!/psgShadow\(\)/.test(ap)||!/fitSun\(PSG\.sun/.test(ps))say('passage.js','a close-up whose sun draws no shadow','the map is off, or is not laid about the ship');
if(!/fitSun\(SW\.key/.test(sw))say('shipwright.js','a key light whose map is not laid about the ship','no fitSun');
const W0=typeof SW!=='undefined'&&SW.ground&&SW.ground.material;
if(!W0||!W0.lights||!SW.ground.receiveShadow||!/shadowOn\(/.test(W0.fragmentShader))say('shipwright.js','water that takes no shadow','the sea of the Shipwright');
else{const R=SW.renderer,T2=new THREE.WebGLRenderTarget(64,64),px=new Uint8Array(64*64*4),geo=new THREE.PlaneGeometry(8,8),dir=new THREE.Vector3(.1,1,.1);
const m=W0.clone();m.uniforms.uWind.value=1;m.uniforms.uWave.value=SHIPS_SEA.seaWaveUniform(0).map(w=>(w.w=.001,w));m.uniforms.uCam.value=new THREE.Vector3(0,12,.01);
const one=(map,block)=>{const sc=new THREE.Scene(),me=new THREE.Mesh(geo,m),li=new THREE.DirectionalLight(0xffffff,1);me.rotation.x=-Math.PI/2;me.frustumCulled=false;me.receiveShadow=map;sc.add(me,li,li.target);
li.castShadow=map;li.shadow.mapSize.set(512,512);SHIPS_HULL.fitSun(li,dir,new THREE.Vector3(0,0,0),8);
if(block){const b=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,depthWrite:false}));b.rotation.x=-Math.PI/2;b.position.y=3;b.castShadow=true;b.frustumCulled=false;sc.add(b);}
const c=new THREE.PerspectiveCamera(20,1,.1,100);c.position.set(0,12,.01);c.lookAt(0,0,0);const was=R.getRenderTarget(),ac=R.autoClear,au=R.shadowMap.autoUpdate;R.autoClear=true;R.shadowMap.autoUpdate=true;R.setRenderTarget(T2);R.clear();R.render(sc,c);R.readRenderTargetPixels(T2,0,0,64,64,px);R.setRenderTarget(was);R.autoClear=ac;R.shadowMap.autoUpdate=au;if(li.shadow.map)li.shadow.map.dispose();
let q=0,n=0;for(let y=26;y<38;y++)for(let x=26;x<38;x++){const i=(y*64+x)*4;q+=px[i]+px[i+1]+px[i+2];n++;}return q/ n/3;};
const a=one(false,false),b=one(true,false),c=one(true,true);(window.__SUN_REPORT||[]).push(`water ${a.toFixed(1)} ${b.toFixed(1)} ${c.toFixed(1)}`);
if(a<2||Math.abs(a-b)>.04*a)say('shipwright.js','water that shades itself',`${a.toFixed(1)} with no map, ${b.toFixed(1)} under one`);
if(c>.85*b)say('shipwright.js','water no shadow falls on',`${b.toFixed(1)} in the sun, ${c.toFixed(1)} behind a square that stops it`);}
if(!/new window\.SHIPS_HULL\.ShipMaterial/.test(ps))say('passage.js','water that takes no shadow','the sea of the close-up');}
{const bt=await(await fetch('js/battle.js',{cache:'no-store'})).text(),L=SHADERS['BT_LAND_FRAG.frag'],S=SHADERS['SEA_FRAG.frag'];
if(!/uHasDepth\s*>\s*1\.5/.test(S)||!/uHasDepth\.value\s*=\s*2/.test(bt))say('battle.js','a sea drawn over the land','the Action’s water does not read the shore');
if(!/eF\s*<=\s*0\.0\s*&&\s*vE\s*</.test(L))say('battle.js','a land drawn over the sea','the Action’s ground does not read the shore');
if(!SHIPS_BT.closeBasins)say('battle.js','a polder drawn as sea','closeBasins is missing');
const d=SHADERS['DECK_FRAG.frag'];if((d.match(/lineCov\(d(Seam|Butt)/g)||[]).length<2)say('DECK_FRAG','a seam read at one point of the pixel','lineCov is not used on both');}
if(!SHIPS_PSG.rideSea||!SHIPS_SEA.restAt)say('passage.js','a ship that floats on other water','rideSea is missing');
else{const P=SHIPS_PSG.PSG,was=P.sea,D={x:1234.5,y:-777.25};let worst=0,at='';
P.sea={material:{uniforms:{uDrift:{value:D}}}};
try{for(const yaw of[0,.7,2.1,-1.3,3.0])for(const t of[1,7.3,22]){const o=new THREE.Object3D();o.rotation.order='YXZ';o.rotation.y=yaw;
const r=SHIPS_PSG.rideSea(o,31,-52,yaw,3,t,7,.2,.3);o.position.set(31,r.y,-52);o.updateMatrixWorld(true);
for(const[x,z]of[[0,2],[0,-2],[1,0],[-1,0]]){const w=new THREE.Vector3(x,0,z).applyMatrix4(o.matrixWorld),q=SHIPS_SEA.restAt(w.x+D.x,w.z+D.y,t,7),e=Math.abs(SHIPS_SEA.seaAt(q.x,q.z,t,7).y-w.y);if(e>worst){worst=e;at=`yaw ${yaw}, t ${t}, ${x} across and ${z} along`;}}}}finally{P.sea=was;}
(window.__SUN_REPORT||[]).push('ride '+worst.toFixed(3));
if(worst>.12)say('passage.js','a ship that floats on other water',`${worst.toFixed(2)} m from the surface at ${at}`);}
{const T=(()=>{
const P=s=>{const m=s.match(/[\d.]+/g);if(!m)return[0,0,0,0];const a=m.map(Number);if(s.startsWith('color('))return[a[0]*255,a[1]*255,a[2]*255,a[3]===undefined?1:a[3]];return[a[0],a[1],a[2],a.length>3?a[3]:1];};
const over=(a,b)=>{const k=a[3]+b[3]*(1-a[3]);return k?[0,1,2].map(i=>(a[i]*a[3]+b[i]*b[3]*(1-a[3]))/k).concat(k):[0,0,0,0];};
const L=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*f[0]+.7152*f[1]+.0722*f[2];};
const out={};
for(const e of document.querySelectorAll('body *')){
if(/^(SCRIPT|STYLE|CANVAS|OPTION)$/.test(e.tagName))continue;
if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
let g=[0,0,0,0],x=e,op=1;
while(x&&g[3]<.995){const s=getComputedStyle(x);op*=x===e?+s.opacity:1;let b=P(s.backgroundColor);
if(s.backgroundImage.includes('gradient')){const cs=s.backgroundImage.match(/rgba?\([^)]+\)/g)||[];const ops=cs.map(P).sort((p,q)=>q[3]-p[3])[0];if(ops)b=over(b,ops);}
g=over(g,b);if(x.tagName==='BODY'||s.position==='fixed'&&g[3]<.3)break;x=x.parentElement;}
if(g[3]<.5)continue;
g=over(g,[239,234,222,1]);
const c0=P(getComputedStyle(e).color);c0[3]*=op;const c=over(c0,g),a=L(c),b=L(g),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
const sel=(e.parentElement&&e.parentElement.className?'.'+String(e.parentElement.className).split(' ').join('.')+'>':'')+e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.split(' ').join('.'):'');
const px=parseFloat(getComputedStyle(e).fontSize);
if(!out[sel]||out[sel][0]>r)out[sel]=[+r.toFixed(2),px,g.slice(0,3).map(Math.round).join(),c.slice(0,3).map(Math.round).join(),e.textContent.trim().slice(0,28)];
}
return out;
})();
for(const k in T)if(T[k][0]>1.001&&T[k][0]<4.5)say('styles.css','type that cannot be read on its ground',`${T[k][0]} to 1: ${k} "${T[k][4]}"`);
const R=getComputedStyle(document.documentElement),tok=n=>R.getPropertyValue(n).trim();
const lum=h=>{const f=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<= .03928?v/12.92:Math.pow((v+ .055)/1.055,2.4);});return .2126*f[0]+ .7152*f[1]+ .0722*f[2];};
for(const n of['--ink','--ink-dim','--ink-faint','--brass','--verdigris']){const r=(lum('#ece4d0')+ .05)/(lum(tok(n))+ .05);if(r<4.5)say('styles.css','type that cannot be read on its ground',`${n} ${tok(n)} is ${r.toFixed(2)} to 1 on a chosen row`);}}
if(SHIPS_BT.btOpen&&APP.battles){
const B=SHIPS_BT.BT;const hit=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z;if(Math.hypot(dx,dz)>(a.loa+b.loa)/2)return 0;let m=1e9;
for(const h of[a.hd,a.hd+Math.PI/2,b.hd,b.hd+Math.PI/2]){const u=[-Math.sin(h),Math.cos(h)],r=s=>Math.abs(u[0]*-Math.sin(s.hd)+u[1]*Math.cos(s.hd))*s.loa/2+Math.abs(u[0]*Math.cos(s.hd)+u[1]*Math.sin(s.hd))*(s.room||s.beam)/2;
m=Math.min(m,r(a)+r(b)-Math.abs(dx*u[0]+dz*u[1]));}return Math.max(0,m);};
for(const b of APP.battles.battles.filter(q=>q.campaign&&q.fleets)){
SHIPS_BT.btOpen(b);for(let i=0;i<400&&b.shore&&!(B.shoreReady&&B.shoreGrid&&B.shoreFor);i++)await new Promise(r=>setTimeout(r,25));
await new Promise(r=>setTimeout(r,1500));
if(!B.sun.castShadow||!B.sea.receiveShadow||!B.ships.every(s=>{let c=false;s.obj.traverse(o=>{if(o.isMesh&&o.castShadow)c=true;});return c;}))say(b.id,'a fleet with no shadows','castShadow');
for(let d=0;d<b.campaign.length;d++){SHIPS_BT.btGoDay(d);let n=0,w=0,dry=0;
B.ships.forEach((s,i)=>{if(SHIPS_BT.btElevLocal(s.x,s.z)>-1.9)dry++;for(let j=0;j<i;j++){const q=hit(s,B.ships[j]);if(q>.3){n++;w=Math.max(w,q);}}});
if(n)say(b.id,'two hulls in one water',`${b.campaign[d].d}: ${n} pairs, the worst ${w.toFixed(1)} m`);
if(dry)say(b.id,'a ship on land',`${b.campaign[d].d}: ${dry}`);
const across=[];
B.ships.forEach((s,i)=>{const ax=[-Math.sin(s.hd),Math.cos(s.hd)],bm=[Math.cos(s.hd),Math.sin(s.hd)];let top=-1e9;
for(const u of[-.5,-.25,0,.25,.5])for(const v of[-.5,0,.5]){
const e=SHIPS_BT.btElevLocal(s.x+ax[0]*u*s.loa+bm[0]*v*s.beam,s.z+ax[1]*u*s.loa+bm[1]*v*s.beam);if(e>top)top=e;}
if(top>0)across.push(`#${i} ${top.toFixed(1)} m`);});
if(across.length)say(b.id,'a hull that lies across the shore',`${b.campaign[d].d}: ${across.length} ships (${across.slice(0, 4).join(', ')})`);
if(d%3&&!b.campaign[d].ck)continue;
const h0=B.ships.map(s=>s.hd),on=B.on;B.on=true;const keep=B.renderer.render;B.renderer.render=()=>{};
try{for(let k=0;k<50;k++)SHIPS_BT.btFrame(0,.1);}finally{B.renderer.render=keep;B.on=on;}
const sw=B.ships.filter((s,i)=>Math.abs(Math.atan2(Math.sin(s.hd-h0[i]),Math.cos(s.hd-h0[i])))>.6).length;
if(sw)say(b.id,'a ship that leaves her course on her station',`${b.campaign[d].d}: ${sw} ships`);
const under=B.ships.filter(s=>s.thru>.08).length,U=B.sea.material.uniforms;
if((b.campaign[d].way||0)>.3&&B.way>.15&&B.ships.filter(q=>q.thru>.7*Math.hypot(B.wayX+Math.sin(B.curTo)*B.curMs,B.wayZ-Math.cos(B.curTo)*B.curMs)).length<B.ships.length/2)say(b.id,'a fleet that lies stopped under sail',b.campaign[d].d);
if(!U.uWakeN||U.uWakeN.value!==Math.min(under,U.uWakePose.value.length))say(b.id,'a ship with no wake',`${b.campaign[d].d}: ${under} under way`);
else for(let i=0;i<U.uWakeN.value;i++){const P=U.uWakePose.value[i],Q=U.uWakeBody.value[i],s=B.ships.find(q=>Math.hypot(q.x-P.x,q.z-P.y)<.01),f=s&&new THREE.Vector3(0,0,1).applyQuaternion(s.obj.quaternion);
if(!s||f.x*P.z+f.z*P.w<.95){say(b.id,'a wake that is not behind its ship',b.campaign[d].d);break;}
if(Q.w<Q.x*Q.x){say(b.id,'a wake cut short',`${Math.sqrt(Math.max(0, Q.w)).toFixed(0)} m for a ship of ${Q.x}`);break;}}
if(!B.over)say(b.id,'water that does not go by a fleet under way','no drift');else if(Math.abs(B.over.length()-B.way*5)>.06*Math.max(1,B.way*5))say(b.id,'water that does not go by a fleet under way',`${b.campaign[d].d}: ${B.over.length().toFixed(1)} m in 5 s at ${B.way.toFixed(2)} m/s`);}}
if(!B.sea.material.uniforms.uWakeGrid)say('action','a ship with no wake','no grid');
SHIPS_BT.btClose();
for(const[n,m]of[['close-up',SHIPS_PSG.PSG.sea],['action',B.sea]])if(m&&m.material.uniforms.uWakeBody&&!/wakeReach2/.test(await(await fetch('js/'+(n==='action'?'battle':'passage')+'.js',{cache:'no-store'})).text()))say(n,'a wake cut short','uWakeBody.w is not wakeReach2');
}
{const S=SHADERS['SEA_FRAG.frag'],at=S.indexOf('float shipWake('),W=at<0?'':S.slice(at,S.indexOf('void main',at)),pull=r=>(r.exec(W)||[])[1];
const PH=pull(/float ph\s*=\s*([^;]+);/),G=pull(/vec2\s+g\s*=\s*([^;]+);/),SE=/float seen\s*=\s*1\.0\s*-\s*smoothstep\(([\d.]+),\s*([\d.]+),\s*length\(/.exec(W);
if(!PH||!G)say('SEA_FRAG','a wake drawn without its dispersion','no phase and gradient of both families in shipWake');
else{
const ph=new Function('kx','sec','mc','t','f','return '+PH.replace(/\(f == 0 \? [^)]*\)/,'0')),k0=.2;
const gr=new Function('k0','sec','t','dir','side','return '+G);
for(const f of[0,1]){let worst=0,off=0;
const psi=(x,y)=>{const m=y/ x,d=Math.sqrt(1-8*m*m),t=f?(1+d)/(4*m):(1-d)/(4*m);return ph(k0*x,Math.sqrt(1+t*t),m,t,f);};
for(const x of[20,100,400])for(const m of[.05,.12,.2,.28,.33]){const y=m*x,h=1e-3,kx=(psi(x+h,y)-psi(x-h,y))/(2*h),ky=(psi(x,y+h)-psi(x,y-h))/(2*h);
worst=Math.max(worst,Math.abs(kx*kx/(k0*Math.hypot(kx,ky))-1));
const d=Math.sqrt(1-8*m*m),t=f?(1+d)/(4*m):(1-d)/(4*m),s=Math.sqrt(1+t*t);
off=Math.max(off,Math.abs(gr(k0,s,t,-1,0)-kx)+Math.abs(gr(k0,s,t,0,1)-ky));}
if(worst>.01)say('SEA_FRAG','a wake that breaks the dispersion',`${f ? 'divergent' : 'transverse'}: kx^2 against k0 |k| is out by ${(100 * worst).toFixed(0)} per cent`);
if(off>.01)say('SEA_FRAG','a wake lit by another wave than is drawn',`${f ? 'divergent' : 'transverse'}: the gradient is out by ${off.toFixed(3)} /m`);}
if(!SE||+SE[2]>Math.PI)say('SEA_FRAG','a wake wave drawn finer than the pixels','a wave is drawn until its phase turns '+(SE?SE[2]:'without limit')+' rad a pixel; two pixels a wave is 3.14');
if(!/slope\s*\+=\s*g\s*\/\s*k\s*\*\s*st\s*\*\s*seen/.test(W)||!/wn\s*=\s*normalize\(wn\s*-\s*vec3\(wakeS\.x/.test(S))say('SEA_FRAG','a wake that is paint',"the waves' slope does not reach the water's normal");
if(!/lost\s*\+=\s*0\.5\s*\*\s*st\s*\*\s*st\s*\*\s*\(1\.0\s*-\s*seen\s*\*\s*seen\)/.test(W))say('SEA_FRAG','a wake whose lost slope is forgotten','the waves a pixel is too wide for are not kept as roughness');
if((S.match(/wakeS,\s*lost,\s*air\)/g)||[]).length<2)say('SEA_FRAG','a view whose wakes make no waves','the fleet and the close-up do not both gather the slope');
const zb=pull(/zb\s*=\s*([^;]+?)\s*,\s*xb/);if(!zb||!/k0/.test(zb))say('SEA_FRAG','a bow wave that does not scale with speed',zb||'no height in shipWake');
}}
{const S=SHADERS['SEA_FRAG.frag'],pull=r=>(r.exec(S)||[])[1],bad=(k,d)=>say('SEA_FRAG',k,d);
const V=/s2all\s*=\s*([\d.]+)\s*\+\s*([\d.]+)\s*\*\s*uWind/.exec(S),GL=pull(/float glit\s*=\s*F\s*\*\s*([^;]+);/);
if(!V||Math.abs(+V[1]-.003)>2e-4||Math.abs(+V[2]-.00512)>3e-4)bad('a glitter that is not as wide as the sea is rough',V?V[0]:'no measured slope');
if(!GL)bad('a glitter with no slopes in it','no lobe of facets');
else{const f=new Function('exp','s2','t2','nh','mv','g','return '+GL);
for(const s2 of[.01,.04,.12]){let I=0;const n=4000;for(let i=0;i<n;i++){const b=(i+.5)/ n*Math.PI/2,c=Math.cos(b),t2=Math.tan(b)**2;
I+=f(Math.exp,s2,t2,c,.5,{x:0,y:0})*2*c*2*Math.PI*Math.sin(b)*(Math.PI/2/ n);}
if(Math.abs(I-1)>.02)bad('a glitter whose facets do not add up to the sea',`${I.toFixed(3)} at a slope of ${s2}`);}}
if(!/F\s*=\s*0\.02\s*\+\s*0\.98\s*\*\s*pow\(1\.0\s*-\s*clamp\(dot\(V,\s*Hv\)/.test(S))bad("a glitter that is reflected at the water's angle","Fresnel is not the facet's");
if(!/s2\s*=\s*min\([^;]*s2all\s*-\s*shownS[^;]*\+\s*lost/.test(S))bad('a roughness that counts a wave twice or not at all','s2 is not the sea less what is drawn and the wakes lost');
if(!/vec3 sky\s*=\s*sky(Clear|Lit)\(/.test(S)||!/mix\(body,\s*sky,\s*fres\)/.test(S))bad('water that reflects another sky','not skyClear, or not all that Fresnel returns');
if(!/vec3 col\s*=\s*sky(Clear|Lit)\(/.test(SHADERS['SKY_FRAG.frag']))say('SKY_FRAG','a dome that is not the sky the water reflects','no skyClear');
for(const k of['SEA_FRAG.frag','LAND_FRAG.frag','BT_LAND_FRAG.frag']){const q=SHADERS[k].replace(/float haze\([^}]*\}/,'');
if(!/mix\([^;]*sky(Clear\(0\.0\)|Lit\(0\.0,)[^;]*haze\(dist\)\)/.test(q)||/exp\(-\s*dist|uFogD|HORIZON_C/.test(q))say(k,'a surface with an atmosphere of its own',"not the sky's horizon by haze()");}
const hz=+(/haze\(float dist\)\s*\{\s*return 1\.0\s*-\s*exp\(-dist\s*\/\s*([\d.]+)\)/.exec(S)||[])[1],Q=SHIPS_BT.BT&&SHIPS_BT.BT.scene&&SHIPS_BT.BT.scene.fog;
if(Q&&!(Math.abs(Math.exp(-((5000*Q.density)**2))-Math.exp(-5000/ hz))<.01))say('the Action','spars that fade by another air than the sea',`at 5 km ${Math.exp(-((5000 * Q.density) ** 2)).toFixed(2)} is left of them, and ${Math.exp(-5000 / hz).toFixed(2)} of the water`);
if(!/col\s*=\s*mix\(uShoreC,\s*col,[^;]*\bby\b/.test(SHADERS['BT_LAND_FRAG.frag']))say('BT_LAND_FRAG','sand with no sea beside it','the beach is laid by height alone');}
{const SK=SHADERS['SKY_FRAG.frag'],bad=(k,d)=>say('ATMO',k,d);
const T=/const vec3 SUN_TAU = vec3\(([^)]*)\);/.exec(SK),M=/float airMass\(float h\)\s*\{\s*return ([^;]+);/.exec(SK),W=/airMass\(clamp\(h, ([\d.]+), 1\.0\)\) - ([\d.]+)/.exec(SK);
if(!T||!M||!W)bad('a sun of one colour','no SUN_TAU, airMass or sunTint');
else{const tau=T[1].split(',').map(Number),am=new Function('h','asin','pow','degrees',`return ${M[1]};`);
const m=h=>am(h,Math.asin,Math.pow,x=>x*180/ Math.PI);
for(const[d,ky]of[[30,1.995],[10,5.60],[5,10.32],[0,38.09]]){const g=m(Math.sin(d*Math.PI/180));if(Math.abs(g/ ky-1)>.01)bad('a sun reddened through the wrong air',`${g.toFixed(3)} air masses at ${d} degrees for ${ky}`);}
const tint=h=>{const k=Math.max(m(Math.min(1,Math.max(+W[1],h)))- +W[2],0),x=tau.map(t=>Math.exp(-t*k)),l=.2126*x[0]+.7152*x[1]+.0722*x[2];return x.map(v=>v/ l);};
const js=(typeof SHIPS_PSG!=='undefined'&&SHIPS_PSG.sunTint)||null;
if(!js)say('passage.js','lamps of another colour than the sky','no sunTint');
for(const h of[.03,.06,.15,.3,.5,.72,.95]){const g=tint(h);
if(js){const j=js(h);if(g.some((v,i)=>Math.abs(v-j[i])>1e-3))say('passage.js','lamps of another colour than the sky',`${j.map(v => v.toFixed(3))} for ${g.map(v => v.toFixed(3))} at ${h}`);}
if(h>=.72&&g.some(v=>Math.abs(v-1)>2e-3))bad('a high sun that is not white',`${g.map(v => v.toFixed(3))} at ${h}`);}
const lo=tint(.06);if(!(lo[0]>1.4&&lo[2]<.5))bad('a setting sun that is not red',`${lo.map(v => v.toFixed(2))} at 3.4 degrees`);}
const L=SHADERS['HULL_FRAG.frag'];
if(!/SUN_K \* uLightK\.x \* sunOn\(N\) \* sunVis \* uSunC\)/.test(L))say('LIGHT','a ship lit by a sun of one colour','shipLit does not take uSunC');
for(const k of['HULL_FRAG.frag','DECK_FRAG.frag','STEEL_FRAG.frag'])if(!/uSunC \* spec \* lam/.test(SHADERS[k]))say(k,'a white sheen in a red light','spec without uSunC');
if(!/E0 = SUN_K \* uLightK\.x \* sunOn\(N\) \* sunVis \* uSunC/.test(SHADERS['SAIL_FRAG.frag'])||!/E1 = SUN_K \* uLightK\.x \* sunOn\(-N\) \* sunVis \* uSunC/.test(SHADERS['SAIL_FRAG.frag']))say('SAIL_FRAG','canvas lit by a sun of one colour','E0 or E1 without uSunC');
if(typeof SHIPS_HULL!=='undefined'&&!(SHIPS_HULL.SHIP_LIGHT&&SHIPS_HULL.SHIP_LIGHT.uSunC))say('hull.js','a ship lit by a sun of one colour','SHIP_LIGHT has no uSunC');
if(!/skyLit\(h, cosA, L\)/.test(SK)||!/tint \* beam \* \(1\.0 - smoothstep/.test(SK))bad('a sky that does not know where the sun is','SKY_FRAG takes no skyLit or draws no disc');
const SE=SHADERS['SEA_FRAG.frag'];
if(!/vec3 sky = skyLit\(/.test(SE)||!/mix\(col, skyLit\(0\.0, dot\(-V, L\), L\), haze\(dist\)\)/.test(SE))say('SEA_FRAG','water that reflects another sky','no skyLit');
if(!/exp\(-SUN_TAU \* airMass\(/.test(SE))say('SEA_FRAG','a glitter through other air','not SUN_TAU and airMass');
if(!/skyLit\(0\.0, dot\(normalize\(vP - uCam\), L\), L\)/.test(SHADERS['LAND_FRAG.frag'])||!/mix\(sunTint\(L\.y\), vec3\(1\.0\), moonlit\(L\.y\)\)/.test(SHADERS['LAND_FRAG.frag']))say('LAND_FRAG','land under another sun','no skyLit or sunTint');
const kk=(typeof SHIPS_PSG!=='undefined'&&SHIPS_PSG.keyK)||null;
if(!kk)say('passage.js','a sun put out in one step','no keyK');
else{let w=0,at=0;for(let h=-.2;h<.3;h+=.001){const d=Math.abs(kk(h+.001)-kk(h));if(d>w){w=d;at=h;}}
if(w>.02)say('passage.js','a sun put out in one step',`the key moves ${w.toFixed(3)} in a thousandth at ${at.toFixed(3)}`);}}
{const F=SHADERS['FRAG.frag']||'',LF=SHADERS['LAND_FRAG.frag']||'',bad=(k,d)=>say('FRAG',k,d);
const g=/vec3 groundSunC\(float h\)\{\s*float m = moonlit\(h\);\s*float D = ([\d.]+) \* max\(h, 0\.06 \+ 0\.04 \* m\) \* min\(1\.0, 0\.35 \+ 1\.5 \* max\(h, 0\.0\)\);\s*vec3 W = D \* vec3\(([^)]*)\), A = ([\d.]+) \* vec3\(([^)]*)\);\s*return \(W \* mix\(sunTint\(h\), vec3\(1\.0\), m\) \+ A\) \/ \(W \+ A\);/.exec(F);
const l=/col \*= ([\d.]+) \* lam \* vec3\(([^)]*)\) \* mix\(sunTint\(L\.y\), vec3\(1\.0\), moonlit\(L\.y\)\) \+ ([\d.]+) \* \(0\.5 \+ 0\.5 \* nrm\.y\) \* vec3\(([^)]*)\);/.exec(LF);
const nums=(t)=>t.split(',').map(Number),same=(x,y)=>x.length===y.length&&x.every((v,i)=>Math.abs(v-y[i])<1e-9);
if(!/vec3 sunTint\(float h\)/.test(F)||!/vec3 groundSunC\(float h\)/.test(F))bad('a globe under another sun','FRAG has not the ATMO law');
for(const k in SHADERS)if(/^\s*#include/m.test(SHADERS[k]))say(k,'a shader that cannot compile','an #include the bundle did not expand: '+(/^\s*#include[^\n]*/m.exec(SHADERS[k])[0]).slice(0,60));
if(!g)bad('a globe under another sun','no groundSunC of the close-up form');
else if(!l)say('LAND_FRAG','the close-up ground under another law','flat-ground light not found');
else if(+g[1]!==+l[1]||+g[3]!==+l[3]||!same(nums(g[2]),nums(l[2]))||!same(nums(g[4]),nums(l[4])))bad("a globe lit by another rig than the close-up's ground",`beam ${g[1]} (${g[2]}) sky ${g[3]} (${g[4]}) for ${l[1]} (${l[2]}) sky ${l[3]} (${l[4]})`);
if(!/col \*= mix\(vec3\(0\.32\), groundSunC\(hSun\), day\);/.test(F)||!/float hSun = dot\(n, normalize\(uSun\)\);/.test(F))bad('a terminator of one colour','the day term does not take groundSunC(hSun)');
if(/vec3\(1\.16, 0\.92, 0\.78\)/.test(F))bad('a cloud with a warm band of its own','the r406-removed cloud warmth is back');
const SK=SHADERS['SKY_FRAG.frag'],T=/const vec3 SUN_TAU = vec3\(([^)]*)\);/.exec(SK),M=/float airMass\(float h\)\s*\{\s*return ([^;]+);/.exec(SK);
if(g&&T&&M){const tau=nums(T[1]),am=new Function('h','asin','pow','degrees',`return ${M[1]};`);
const air=h=>am(h,Math.asin,Math.pow,x=>x*180/ Math.PI),sst=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const tint=h=>{const k=Math.max(air(Math.min(1,Math.max(.04,h)))-1.387,0),x=tau.map(t=>Math.exp(-t*k)),L=.2126*x[0]+.7152*x[1]+.0722*x[2];return x.map(v=>v/ L);};
const C=h=>{const m=1-sst(-.02,.06,h),D=+g[1]*Math.max(h,.06+.04*m)*Math.min(1,.35+1.5*Math.max(h,0)),W=nums(g[2]).map(v=>D*v),A=nums(g[4]).map(v=>+g[3]*v),t=tint(h);
return W.map((w,i)=>(w*(t[i]+(1-t[i])*m)+A[i])/(w+A[i]));};
for(const h of[.72,.85,1]){const c=C(h);if(c.some(v=>Math.abs(v-1)>2e-3))bad('a high sun on the globe that is not white',`${c.map(v => v.toFixed(3))} at ${h}`);}
for(const h of[.06,.1,.2,.34]){const c=C(h);if(!(c[0]>1.01&&c[2]<.99))bad('a low sun on the globe that is not warm',`${c.map(v => v.toFixed(3))} at ${h}`);}
for(let h=-.3;h<=1;h+=.01){const c=C(h);if(c.some(v=>Math.abs(v-1)>.1)){bad('a terminator painted in a band',`${c.map(v => v.toFixed(3))} at ${h.toFixed(2)}`);break;}}
{const c=C(-.1);if(c.some(v=>Math.abs(v-1)>1e-3))bad('a sun under the horizon that colours the ground',`${c.map(v => v.toFixed(3))} at -0.1`);}}}
{const bad=(k,d)=>say('battle',k,d),BTS=(typeof SHIPS_BT!=='undefined')?SHIPS_BT:null;
if(!BTS||!BTS.btSunOf||!BTS.sunDecl)bad('a battle with one sun','no btSunOf or sunDecl');
else{const D=(md,y)=>BTS.sunDecl(md,y||2000)*180/ Math.PI,el=v=>Math.asin(v.y)*180/ Math.PI,az=v=>(Math.atan2(-v.x,v.z)*180/ Math.PI+360)%360;
for(const[md,ky]of[[[6,21],23.44],[[12,21],-23.44],[[3,20],-.3],[[9,22],.4]])if(Math.abs(D(md)-ky)>.8)bad('a sun at the wrong declination',`${D(md).toFixed(2)} on ${md} for ${ky}`);
if(!(D([6,21],-480)>23.6&&D([6,21],-480)<23.9))bad('an obliquity of the wrong century',`${D([6, 21], -480).toFixed(2)} at the solstice of 480 BC`);
const b0={lat:38,year:2000},S=(sun)=>BTS.btSunOf(b0,{sun});
const noon=S({md:[3,20],h:12}).dir;if(Math.abs(el(noon)-52)>1||Math.abs(az(noon)-180)>1)bad("a noon sun that is not in the south at 90 minus the latitude",`${el(noon).toFixed(1)} up at ${az(noon).toFixed(0)}`);
const mo=S({md:[3,20],h:9}).dir;if(!(mo.x<0&&az(mo)>90&&az(mo)<180))bad('a morning sun in the west',`bearing ${az(mo).toFixed(0)}, x ${mo.x.toFixed(2)} (+X is west)`);
for(const at of['rise','set']){const e=el(S({md:[10,17],at,h:0}).dir);if(Math.abs(e+.83)>.05)bad('a sunrise or sunset off the horizon',`${at}: ${e.toFixed(2)}`);}
if(!(el(S({md:[8,7],h:.5}).dir)<-15))bad('a sun up at midnight','half past midnight at 38 north in August');
const B=(APP.battles&&APP.battles.battles)||[];
for(const b of B){if(!b.campaign||!b.fleets)continue;
if(!b.sunProvenance)bad(b.id+': a battle with no account of its hours','no sunProvenance');
b.campaign.forEach((d,i)=>{const s=d.sun;
if(!s||!Array.isArray(s.md)||!(s.md[0]>=1&&s.md[0]<=12&&s.md[1]>=1&&s.md[1]<=31))return bad(b.id+': a day with no date for its sun',`day ${i}`);
if(!['recorded','read','inferred','fallback'].includes(s.kind))bad(b.id+': an hour with no source',`day ${i}: kind ${s.kind}`);
if(s.kind!=='fallback'&&!s.w)bad(b.id+': an hour with no words',`day ${i}`);
if(s.kind==='recorded'&&!(typeof s.srcProvenance==='string'&&s.srcProvenance.length>12))bad(b.id+': a recorded hour that names no source',`day ${i}`);
if('contested'in s&&!(typeof s.contested==='string'&&s.contested.length>12))bad(b.id+': a contested hour that does not say how',`day ${i}`);
if(s.kind==='fallback'&&(isFinite(s.h)||s.at))bad(b.id+': a fallback that names an hour',`day ${i}`);
const v=BTS.btSunOf(b,d).dir;if(!(Math.abs(Math.hypot(v.x,v.y,v.z)-1)<1e-6))bad(b.id+': a sun of the wrong length',`day ${i}`);});}}
const J=(typeof SHIPS_BT!=='undefined'&&SHIPS_BT.BT)||null;
if(J&&J.sky&&J.sea){if(J.sky.material.uniforms.uSun.value!==J.sunDir||J.sea.material.uniforms.uSun.value!==J.sunDir||(J.land&&J.land.material.uniforms.uSun.value!==J.sunDir))bad('a sky, a sea or a land under another sun','uSun is not BT.sunDir');}
if(!/vec3 L = normalize\(uSun\), K = normalize\(vec3\(L\.x, max\(L\.y, 0\.06 \+ 0\.04 \* moonlit\(L\.y\)\), L\.z\)\);/.test(SHADERS['BT_LAND_FRAG.frag'])||!/skyLit\(0\.0, dot\(normalize\(vP - uCam\), L\), L\) \* atmoBright\(uSun\)/.test(SHADERS['BT_LAND_FRAG.frag']))bad("the Action's land under another sun",'BT_LAND_FRAG does not take the close-up law');
}
{const F=SHADERS['LAND_FRAG.frag'],VT=SHADERS['LAND_VERT.vert'],SE=SHADERS['SEA_FRAG.frag'],bad=(k,d)=>say('LAND',k,d);
const W=/vec4 rsW\(float f\)\s*\{\s*return 0\.5\s*\*\s*vec4\(([^;]+)\);/.exec(F),D=/vec4 rsD\(float f\)\s*\{\s*return 0\.5\s*\*\s*vec4\(([^;]+)\);/.exec(F);
if(!W||!D)bad('ground with no surface of its own between samples','no rsW or rsD');
else{const w=new Function('f',`return [${W[1]}].map(x=>x/2)`),d=new Function('f',`return [${D[1]}].map(x=>x/2)`),S=[3,40,11,90,25];
const at=(i,f,g)=>g(f).reduce((s,x,k)=>s+x*S[i+k],0);
if(Math.abs(at(0,0,w)-40)>1e-9||Math.abs(at(0,1,w)-11)>1e-9)bad("ground that does not pass through the map's samples",`${at(0, 0, w)} for 40`);
if(Math.abs(at(0,1,d)-at(1,0,d))>1e-9)bad("ground with a crease at a texel's edge",`${at(0, 1, d)} and ${at(1, 0, d)}`);
for(const f of[.2,.5,.8])if(Math.abs((at(0,f+1e-5,w)-at(0,f-1e-5,w))/2e-5-at(0,f,d))>1e-3)bad("a slope that is not the ground's",`at ${f}`);}
for(const[k,q]of[['LAND_FRAG',F],['LAND_VERT',VT],['SEA_FRAG',SE]]){
if(!/rasterElev\(/.test(q.replace(/vec4 rasterElev\(/,'')))say(k,"a coast that is not the other surfaces' coast",'does not take rasterElev');
if(!/clamp\(dot\(X,\s*wy\),\s*lo,\s*hi\)/.test(q))say(k,'an island where the map has none','the surface is not kept between its four samples');}
if(!/float h = ldLand\(e, amp, m\);/.test(VT))bad('a coast at the edges of the mesh',"a shore triangle is held at the sea's level");
if(!/min\(amp,\s*1\.4\s*\*\s*e\)\s*\*\s*ldDetail/.test(VT))bad("a wall along the water's edge",'the detail is whole from the first metre');
if(!/normalize\(vec3\(gE\s*\//.test(F))bad('a ridge lit on its far side','+X is west');
for(const k of['LAND_FRAG.frag','FRAG.frag'])if(!/groundCover\((?!vec2 ll, float)/.test(SHADERS[k]))say(k,'land with no cover','does not take groundCover');
const G=/vec3 groundCover\([^{]*\{([\s\S]*?)\n\}/.exec(F);
if(!G)bad('land with no cover','no groundCover');
else{const V=v=>[].concat(v),vec3=(...a)=>a.length===1?[a[0],a[0],a[0]]:a;
const smoothstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const mix=(a,b,t)=>Array.isArray(a)?a.map((x,i)=>x+(b[i]-x)*t):a+(b-a)*t,mul=(a,k)=>a.map(x=>x*k);
let src=G[1].replace(/\/\/.*$/gm,'').replace(/vec3 c = texture2D\([\s\S]*?\)\.rgb;/,'let c = CL;').replace(/\b(float|vec3) (\w+) =/g,'let $2 =')
.replace(/(vec3\([^()]*\))\s*\*\s*\(([^()]*)\)/g,'mul($1, $2)').replace(/woods\s*\*\s*\(([^()]*)\)/g,'mul(woods, $1)')
.replace(/ll\.y/g,'LAT').replace(/\b(max|min|cos)\(/g,'Math.$1(').replace(/\bc\.r\b/g,'c[0]').replace(/\bc\.g\b/g,'c[1]').replace(/\bc\.b\b/g,'c[2]');
let f=null;try{f=new Function('CL','LAT','z','slope','n1','n2','uMonth','vec3','smoothstep','mix','mul',src);}catch(e){bad('a cover the audit cannot run',String(e));}
if(f){const at=(MI,Tw,Tc,z=0,mo=6.5,lat=.8)=>f([Math.sqrt(MI/2.25),(Tw+20)/60,(Tc+50)/85],lat,z,0,.5,.5,mo,vec3,smoothstep,mix,mul);
const lum=c=>.3*c[0]+.6*c[1]+.1*c[2],rf=at(1.8,28,26),ds=at(.03,34,20),md=at(.7,25,11),tn=at(1.0,7,-15),ic=at(1.0,-4,-30),hi=at(1.2,20,8,5200),wi=at(1.2,18,-12,0,.5);
if(!(rf[1]>1.3*rf[0]&&lum(rf)<.08))bad('rain forest that is not dark and green',rf.map(x=>x.toFixed(3)).join(' '));
if(!(ds[0]>1.15*ds[1]&&ds[1]>1.2*ds[2]&&lum(ds)>.18))bad('a desert that is not bright and red',ds.map(x=>x.toFixed(3)).join(' '));
if(!(lum(md)>1.1*lum(rf)&&lum(md)<.6*lum(ds)))bad('a summer-dry hill that is forest or desert',md.map(x=>x.toFixed(3)).join(' '));
if(!(lum(at(1.2,12.5,0))<.75*lum(tn)))bad('no tree line at a warmest month of 10 degrees',`${lum(at(1.2, 12.5, 0)).toFixed(3)} and ${lum(tn).toFixed(3)}`);
for(const[n,c]of[['a warmest month of -4',ic],['a hill of 5,200 m',hi],['a January of -12',wi]])if(!(lum(c)>.4))bad('no snow where the climate has it',`${n}: ${lum(c).toFixed(3)}`);
if(!(lum(at(1.2,18,-12))<.2))bad('snow in July','a July of 18 degrees');}}
}
{const F=SHADERS['FRAG.frag'],SE=SHADERS['SEA_FRAG.frag'],bad=(k,d)=>say('FRAG',k,d),G=/float capFoam\(float wind, float crestN, float seenC, float patchN, float seenP\)\s*\{([\s\S]*?)\n\}/.exec(SE);
if(!G)say('SEA_FRAG','white water by no law','no capFoam');
else{const cl=(x,a,b)=>Math.min(b,Math.max(a,x)),mx=(a,b,t)=>a+(b-a)*t;
const f=new Function('wind','crestN','seenC','patchN','seenP','clamp','mix','pow','sqrt','log','exp','abs','max',G[1].replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'').replace(/\bfloat (\w+)\s*=/g,'let $1 ='));
const at=(u,c,s)=>f(u,c,s,0,0,cl,mx,Math.pow,Math.sqrt,Math.log,Math.exp,Math.abs,Math.max);
for(const u of[5,8,12]){const w=3.84e-6*u**3.41/.485,g=at(u,0,0);if(Math.abs(g/ w-1)>.1)say('SEA_FRAG','a share of white water that is not the measured one',`${g.toFixed(5)} for ${w.toFixed(5)} at ${u} m/s`);}
if(!(at(8,2,1)>2*at(8,0,1)))say('SEA_FRAG','white water that does not know a crest','no more on a crest of two deviations');}
for(const[k,q]of[['FRAG',F],['SEA_FRAG',SE]])if(!/capFoam\(uWind,\s*crest/.test(q))say(k,'white water by a law of its own','does not take capFoam');
if(!/foam \* breakF \* 0\.70 \* \(1\.0 - smoothstep\(0\.0, 0\.5, seen\)\)/.test(F))bad('wind marks kilometres long on water whose waves are seen','they do not go');
if(!/uZoom\)\s*\*\s*\(1\.0 - seen\)/.test(F)||!/exp\(-t2 \/ s2\) \/ \(12\.566 \* s2 \* nh \* nh \* nh \* nh \* mv\)/.test(F))bad("a sun on the map's water that is not the close-up's",'no slopes, or two suns');}
if(SHIPS_BT.btOpen&&APP.battles){
const B=SHIPS_BT.BT,LEFT=new Set(['frames','grating','capstan','logtop','planking','-']);
const tris=o=>(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3,full={};
for(const b of APP.battles.battles.filter(q=>q.campaign&&q.fleets)){
if(b.id==='armada')for(const d of b.campaign){const w=d.w*Math.PI/180,up=(d.elon-d.lon)*Math.cos(d.lat*Math.PI/180)*Math.sin(w)+(d.elat-d.lat)*Math.cos(w)>0;
if(up===(d.d==='30 July'||d.d==='2 Aug'))say(b.id,'a day whose markers contradict its text',`${d.d}: the ${up ? 'English' : 'Armada'} to windward`);}
if(b.shore){SHIPS_BT.btOpen(b);for(let i=0;i<400&&!(SHIPS_BT.BT.shoreReady&&SHIPS_BT.BT.shoreFor===b.id);i++)await new Promise(r=>setTimeout(r,25));
for(const d of b.campaign){const e=SHIPS_BT.btShoreElev(d.lon,d.lat);if(e>0)say(b.id,'a fleet that stands on land',`${d.d}: ${e.toFixed(0)} m up`);}}
if(!SHIPS_BT.fleetShip){say(b.id,'a ship in a fleet that is not whole','no fleetShip');continue;}
if(b.hulls&&!b.hullsProvenance)say(b.id,'a hull of a battle’s own with no provenance','hullsProvenance');
for(const F of b.fleets){
const L=F.ships||[[F.id,F.n]];
if(F.ships&&(!F.shipsProvenance||L.reduce((a,q)=>a+q[1],0)!==F.n))say(b.id,'a fleet whose numbers are not accounted for',`${F.name}: ${L.map(q => q[1]).join('+')} of ${F.n}`);
for(const[id]of L){const v=SHIPS_BT.fleetShip(b,id),own=(b.hulls||{})[id],y0=own?own.hull.year:v&&(v.era||[])[0];
if(!v||!v.hull)say(b.id,'a fleet no vessel answers to',id);
else if(y0>b.year)say(b.id,'a ship not yet built',`${F.name}: ${id} of ${y0} in ${b.year}`);
if(!v||!v.hull||full[b.id+id])continue;
const W=SHIPS_HULL.buildShip(v.hull,{furled:!!F.furled,fleet:true}),G=SHIPS_HULL.buildShip(v.hull,{furled:!!F.furled,fine:true}),K={};full[b.id+id]=1;
G.updateMatrixWorld(true);
G.traverse(o=>{if(!o.isMesh)return;for(let p=o;p&&p!==G;p=p.parent)if(!p.visible)return;let p=o;while(p&&!(p.userData&&p.userData.part))p=p.parent;const k=p?p.userData.part.key:'-';K[k]=(K[k]||0)+tris(o);});
const D=W.userData.welded||{},off=Object.keys(K).filter(k=>!LEFT.has(k)&&Math.abs((D[k]||0)-K[k])>Math.max(.5,.01*K[k]));let n=0;W.traverse(o=>{if(o.isMesh)n++;});
if(off.length)say(b.id,'a ship in a fleet that is not whole',`${id}: ${off.map(k => k + ' ' + (D[k] || 0) + ' of ' + K[k]).join(', ')}`);
if(n>24)say(b.id,'a ship in a fleet that is not welded',`${id}: ${n} draws`);
const x=g=>{const q=new THREE.Box3().setFromObject(g,true);return[q.min.x,q.max.x,q.min.y,q.max.y,q.min.z,q.max.z];},p=x(W),q=x(G),far=Math.max(...p.map((a,i)=>Math.abs(a-q[i])));
if(far>.4)say(b.id,'a ship in a fleet that is not whole',`${id}: her extents are ${far.toFixed(2)} m out`);
}}
SHIPS_BT.btOpen(b);
for(const F of b.fleets)for(const[id,n]of F.ships||[[F.id,F.n]]){const got=B.ships.filter(s=>s.id===id).length;if(got<n)say(b.id,'a fleet whose numbers are not accounted for',`${id}: ${got} of ${n} drawn`);}
for(const s of B.ships){let ok=false;s.obj.traverse(o=>{if(o.isMesh&&o.geometry.attributes.color)ok=true;});if(!ok){say(b.id,'a ship in a fleet that is not whole',`${s.id}: the Action draws another build`);break;}}
}
SHIPS_BT.btClose();
}
if(!SHIPS_SEA.windSea||!SHIPS_SEA.rideWater)say('sea.js','a battle on the ocean’s sea','windSea or rideWater is missing');
else{
const BL=APP.battles.battles;
for(const b of BL){if(!b.campaign||!b.campaign.length)continue;
if(!b.seaProvenance)say(b.id,'a fetch with no answer','seaProvenance is missing');
for(const d of b.campaign){const U=.836*Math.pow(d.f,1.5),to=(d.w+180)*Math.PI/180;
if(!(d.fetch>0&&d.fetch<=800)||!(d.depth>0)){say(b.id,'a fetch with no answer',`${d.d}: fetch ${d.fetch}, depth ${d.depth}`);continue;}
const T=SHIPS_SEA.windSea(U,d.fetch*1000,d.depth,to),H=4*Math.sqrt(T.reduce((q,w)=>q+w[3]*w[3]/2,0));
let ex=0,ez=0;T.forEach(w=>{const e=w[3]*w[3],n=Math.hypot(w[0],w[1]);ex+=e*w[0]/ n;ez+=e*w[1]/ n;});
const turn=Math.acos(Math.min(1,(ex*-Math.sin(to)+ez*Math.cos(to))/ Math.hypot(ex,ez)))*180/ Math.PI;
if(Math.abs(H-T.Hs)>.02*T.Hs||H>.0289*Math.max(.25,U*U))say(b.id,'a sea its wind did not raise',`${d.d}: ${H.toFixed(2)} m from a table that states ${T.Hs.toFixed(2)}, the wind's full sea ${(0.0288 * U * U).toFixed(2)}`);
if(!(turn<15))say(b.id,'a sea that runs across its wind',`${d.d}: ${turn.toFixed(0)} degrees`);}}
for(const f of['app','battle','passage','shipwright','yard']){const t=await(await fetch('js/'+f+'.js',{cache:'no-store'})).text();
if(/floatShip\(/.test(t))say(f+'.js','a hull floated outside rideWater','a call of floatShip');
if(/position\.y\s*=\s*Math\.sin/.test(t))say(f+'.js','a hull that rides a sine of its own','position.y = Math.sin');}
if(!/rideWater\(/.test(await(await fetch('js/battle.js',{cache:'no-store'})).text()))say('battle.js','a hull that rides a sine of its own','no rideWater');
if(!/position\.y\s*=\s*-\(proto\.userData\.waterlineY/.test(await(await fetch('js/battle.js',{cache:'no-store'})).text()))say('battle.js','a hull not floated on her marks','no waterlineY');
if(SHIPS_BT.BT.ships&&SHIPS_BT.BT.ships.length&&SHIPS_BT.BT.ships.some(q=>Math.abs(q.obj.children[0].position.y+(q.obj.children[0].userData.waterlineY||0))>.01))say('battle.js','a hull not floated on her marks','the Action');
if(SHIPS_BT.BT.sea){const A=SHIPS_BT.BT.sea.material.uniforms,Z=SHIPS_BT.BT.seaBack.material.uniforms;for(const k of Object.keys(Z))if(!A[k])say('action','a uniform taken from another sea',k);if(A.uBack&&A.uBack.value!==0)say('action','the near sea stands at the far plane','uBack');}
if(!/uBack:\s*{\s*value:\s*0\s*}/.test(await(await fetch('js/battle.js',{cache:'no-store'})).text()))say('action','a uniform taken from another sea','uBack');
let worst=0,at='';
for(const sea of[7,SHIPS_SEA.windSea(12.3,1e5,27,2.4)])for(const along of['x','z'])for(const r of[0,900])for(const yaw of[0,.7,2.1,-1.3])for(const t of[1,22]){
const T=SHIPS_SEA.seaDrawn(sea,r,.02),o=new THREE.Object3D();o.rotation.y=yaw;
const q0=SHIPS_SEA.rideWater(o,31,-52,yaw,along,3,t,sea,.2,.3,null,r,.02);o.position.set(31,q0.y,-52);o.updateMatrixWorld(true);
for(const p of along==='x'?[[1.4,0],[-1.4,0],[0,.7],[0,-.7]]:[[0,1.4],[0,-1.4],[.7,0],[-.7,0]]){const w=new THREE.Vector3(p[0],0,p[1]).applyMatrix4(o.matrixWorld),q=SHIPS_SEA.restAt(w.x,w.z,t,T),e=Math.abs(SHIPS_SEA.seaAt(q.x,q.z,t,T).y-w.y);if(e>worst){worst=e;at=`along ${along}, yaw ${yaw}, t ${t}, r ${r}`;}}}
(window.__SUN_REPORT||[]).push('rideWater '+worst.toFixed(3));
if(worst>.12)say('sea.js','a ship that floats on other water',`${worst.toFixed(2)} m from the surface at ${at}`);
for(const[n,m]of[['shipwright',typeof SW!=='undefined'&&SW.ground],['close-up',SHIPS_PSG.PSG.sea],['action',SHIPS_BT.BT.sea]]){if(!m)continue;
const u=m.material.uniforms.uMesh,P=m.geometry.attributes.position,I=m.geometry.index;if(!u){say(n,'a sea whose mesh draws waves it cannot hold','no uMesh');continue;}
let g=0;for(let i=Math.floor(I.count/2/3)*3,e=Math.min(I.count,i+6000);i+2<e;i+=3)for(const[a,b]of[[0,1],[1,2]]){const x=I.getX(i+a),y=I.getX(i+b),rr=Math.max(Math.hypot(P.getX(x),P.getY(x)),Math.hypot(P.getX(y),P.getY(y)));g=Math.max(g,Math.min(Math.abs(Math.hypot(P.getX(x),P.getY(x))-Math.hypot(P.getX(y),P.getY(y)))||1e9,1e9)/ rr);}
if(g<1e8&&u.value<.9*g)say(n,'a sea whose mesh draws waves it cannot hold',`uMesh ${u.value.toFixed(4)}, the rings stand ${g.toFixed(4)} apart`);}
for(const n of['SEA_VERT.vert','SEA_FRAG.frag']){const src=SHADERS[n],nums=t=>(t.match(/\d+\.\d+/g)||[]).map(Number).sort().join(),m=/return (1\.5 \* sin[^;]+);/.exec(src),q=/return (1\.5 \* Math\.sin[^;]+);/.exec(SHIPS_SEA.crestPhase?SHIPS_SEA.crestPhase.toString():'');
if(!m||!q||[...new Set(nums(m[1]).split(','))].join()!==[...new Set(nums(q[1]).split(','))].join()||(src.match(/crestPhase\(/g)||[]).length<2)say('sea.js','a hull and a mesh on two phases',n);}
const V=SHADERS['SEA_VERT.vert'],G=SHADERS['SEA_FRAG.frag'];
if(!/smoothstep\(L \/ 5\.0, L \/ 2\.5, r \* uMesh\)/.test(V)||Math.abs(SHIPS_SEA.meshVis(100,13,.02)-1)>1||Math.abs(SHIPS_SEA.meshVis(100,6,.02)-(()=>{const k=Math.min(1,Math.max(0,(2-1.2)/1.2));return 1-k*k*(3-2*k);})())>1e-6)say('sea.js','a hull and a mesh that lose a wave by two laws','meshVis');
if(/varying\s+vec3\s+vN|vCrest/.test(V+G))say('SEA_FRAG','a wave read at a vertex','the swell’s normal or crest is a varying');
}
{const s=await(await fetch('js/app.js',{cache:'no-store'})).text(),i=s.search(/NP\.sky\.visible\s*=\s*false/),j=s.search(/NP\.sky\.visible\s*=\s*true/),w=s.slice(i,j);
const off=w.search(/scene\.background\s*=\s*null/),r=w.search(/\.render\(scene,\s*camera\)/);
if(i<0||j<i||off<0||r<off||!/scene\.background\s*=\s*paperBg/.test(w.slice(r)))say('app.js','a sky painted out by the pass after it','the globe is drawn over the near sky with its background colour on');}
return{problems,checked:rows.length,rows};
})()