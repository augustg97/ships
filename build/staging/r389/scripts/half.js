require('./lib.js')(process.argv[2])(`
const S=__V.find(v=>v.id==='ship-of-the-line').hull, H=SHIPS_HULL.hullSurface(S), P=SHIPS_HULL.steelPerpendiculars(S,H), F=0.3048;
console.log(JSON.stringify(P), 'lpp default', 176*F);
const ap=P.ap||P.fp+176*F; const uAt=x=>{let a=0,b=1;for(let i=0;i<50;i++){const m=(a+b)/2; if((m-0.5)*S.lwl+H.rake(m)<x)a=m;else b=m;}return (a+b)/2;};
const rows=[['X',5.5,0,16.27,16.27,40.17],['U',11,0,17.69,17.69],['S',16.5,0,18.71,18.62],['O',27.5,0,19.92,19.67],['K',38.5,0,20.46,20.125],['F',49.5,0,20.67,20.25],['0',66,0,20.67,20.25],
['4',0,93.5,20.67,20.25],['8',0,81.17,20.67,19.875],['12',0,70.17,20.52,19.75],['16',0,59.17,20.35,19.58],['20',0,48.17,19.96,19.25],['24',0,37.17,19.17,18.5],['28',0,26.17,18.04,17.25],['32',0,15.17,16.6,15.75],['34',0,9.67,15.79,14.92],['36',0,4.17,14.9,14.17]];
for(const r of rows){const x=r[1]?P.fp+r[1]*F:ap-r[2]*F,u=uAt(x),h=Math.abs(SHIPS_HULL.surfacePoint(S,H,u,1)[2]);console.log(r[0],'x',x.toFixed(2),'u',u.toFixed(3),'model',h.toFixed(3),'steel',(r[3]*F).toFixed(3),'d',(h-r[3]*F).toFixed(3),'topside',(r[4]*F).toFixed(3),'sheer',H.sheer(u).toFixed(2),'top',(H.islandTop(u)||0).toFixed(2));}
console.log(H.keel(0.5), S.draught);
`);
