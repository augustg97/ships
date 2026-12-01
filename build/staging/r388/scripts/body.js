require('./lib.js')(process.argv[2])(`
const S=__V.find(v=>v.id==='ship-of-the-line').hull, H=SHIPS_HULL.hullSurface(S), P=SHIPS_HULL.steelPerpendiculars(S,H), F=0.3048;
const uAt=x=>{let a=0,b=1;for(let i=0;i<50;i++){const m=(a+b)/2; if((m-0.5)*S.lwl+H.rake(m)<x)a=m;else b=m;}return (a+b)/2;};
const wlR=22.25; // feet, r380's level, printed below
console.log(JSON.stringify(S.sheerTable.waterlineOverRabbetFt), S.sheerTable.levelProvenance.slice(0,900));
const rows=[['X',5.5,27.08,27.5,12.5],['U',11,25.46,26.19,17.44],['S',16.5,24.27,25.25,20.27],['O',27.5,22.65,24,23],['K',38.5,21.73,23.46,23.9],['F',49.5,21.33,23.35,24],['0',66,21.25,23.33,24],
['20',P.lpp/F-48.17,21.73,23.71,23.25],['28',P.lpp/F-26.17,23.25,24.625,21.42],['32',P.lpp/F-15.17,24.6,25.5,19.92],['36',P.lpp/F-4.17,26.46,26.77,17.625]];
for(const r of rows){const x=P.fp+r[1]*F,u=uAt(x);let m=0,ym=0;const prof=[];for(let v=0.5;v<=1.0001;v+=0.02){const p=SHIPS_HULL.surfacePoint(S,H,u,v);if(Math.abs(p[2])>m){m=Math.abs(p[2]);ym=p[1];}}
 const w=SHIPS_HULL.surfacePoint(S,H,u,0.62);console.log(r[0],'u',u.toFixed(3),'max',m.toFixed(2),'at y',ym.toFixed(2),'steel',(r[4]*F).toFixed(2),'wl',Math.abs(w[2]).toFixed(2));}
`);
