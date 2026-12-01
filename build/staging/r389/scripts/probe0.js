require('./lib.js')(process.argv[2])(`
const S=__V.find(v=>v.id==='ship-of-the-line').hull, H=SHIPS_HULL.hullSurface(S), P=SHIPS_HULL.steelPerpendiculars(S,H);
console.log(JSON.stringify(P), 'rake0',H.rake(0),'sheer0',H.sheer(0),H.sheer(0.03),H.sheer(0.1));
for(const v of [0,.1,.3,.5,.62,.7,.8,.9,1]) console.log(v, SHIPS_HULL.surfacePoint(S,H,0,v).map(x=>+x.toFixed(2)).join(' '), '|', SHIPS_HULL.surfacePoint(S,H,0.01,v).map(x=>+x.toFixed(2)).join(' '), '|', SHIPS_HULL.surfacePoint(S,H,0.05,v).map(x=>+x.toFixed(2)).join(' '));
console.log(S.masts.map(m=>((m.at-.5)*S.lwl+H.rake(m.at)).toFixed(2)), H.islandDeck(0.05),H.islandTop(0.05),H.deck(0.05),H.keel(0),H.keel(.1),H.keel(.2));
console.log(Object.keys(SHIPS_HULL).join(' '));
`);
