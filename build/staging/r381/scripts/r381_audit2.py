R='/Users/augustgweon/Ships/'
p=R+'Research/audit-hulls.js'; t=open(p).read()
a="    /* ── A-CHANNEL-RECORD (round 365)"
assert t.count(a)==1
t=t.replace(a,r"""    /* ── A-PORT-LID (round 381): EVERY GUN-DECK PORT HAS ITS LID, OPEN AND LEVEL. Where a tier's record carries lid
       (Steel, Folios XXV-XXVI), read off the built 'port-lids' mesh (48 vertices a lid): (a) one lid a side over each
       port the shader cuts; (b) its underside clear of the port's head, "clear of the underside of the upper sills,
       when the lids are opened level", and within 0.12 m of it; (c) its thickness, its breadth and its reach from the
       side are the record's within 1 cm, and only the foremost and the after lid slope; (d) its hinge edge stands
       outside the skin and within 0.10 m of it; (e) no anchor, cathead, channel or deadeye vertex inside it, and no
       tier gun's axis within the lid; (f) a record without paint, provenance or contested is convicted, and so is a
       drawn lid on a tier with no record. */
    { let lm = null; g.traverse(o => { if (o.name === 'port-lids') lm = o; });
      const TL = (Array.isArray(H.tierPorts) ? H.tierPorts : []).map((R, d) => [R, d]).filter(q => q[0] && q[0].lid);
      if (lm && !TL.length) say(v.id, 'port lids nobody recorded', `${lm.geometry.attributes.position.count / 48} lids`);
      if (!lm && TL.length && H.gunDecks) say(v.id, 'recorded port lids not drawn', `${TL.length} tier(s)`);
      if (lm && TL.length) {
        const HSl = SHIPS_HULL.hullSurface(H); g.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), LM = new THREE.Matrix4().multiplyMatrices(inv, lm.matrixWorld);
        const A = lm.geometry.attributes.position, lids = [];
        for (let i = 0; i + 47 < A.count; i += 48) { const V = []; for (let j = 0; j < 48; j++) { const q = new THREE.Vector3().fromBufferAttribute(A, i + j).applyMatrix4(LM); V.push(q); } lids.push(V); }
        const vAtL = (u, y) => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (SHIPS_HULL.surfacePoint(H, HSl, u, m)[1] < y) a = m; else b = m; } return (a + b) / 2; };
        const skinZ = (x, y) => { let a = 0.001, b = 0.999; for (let i = 0; i < 36; i++) { const m = (a + b) / 2; if (SHIPS_HULL.surfacePoint(H, HSl, m, vAtL(m, y))[0] < x) a = m; else b = m; } const u = (a + b) / 2; return Math.abs(SHIPS_HULL.surfacePoint(H, HSl, u, vAtL(u, y))[2]); };
        let hm = null; g.traverse(n => { if (!hm && n.material && n.material.uniforms && n.material.uniforms.uRecPortV) hm = n.material; });
        const fit = []; g.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; let key = null; for (let q = o; q && !key; q = q.parent) key = q.userData && q.userData.part && q.userData.part.key;
          if (!/^(anchor|cathead|channel|deadeye)$/.test(key || '')) return; const P = o.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
          for (let j = 0; j < P.count; j++) fit.push([key, new THREE.Vector3().fromBufferAttribute(P, j).applyMatrix4(M)]); });
        const bad = {}, note = (k, d) => { (bad[k] = bad[k] || []).push(d); };
        for (const [R, d] of TL) {
          const D = R.lid; if (!D.paint || !D.provenance || !D.contested) say(v.id, 'a port-lid record missing its paint, provenance or contested', `tier ${d}`);
          const ports = []; if (hm) for (let i = 0; i < hm.uniforms.uRecPortN.value; i++) { const P = hm.uniforms.uRecPort.value[i], W = hm.uniforms.uRecPortV.value[i]; if (Math.round(P.z) !== d) continue;
            const h0 = SHIPS_HULL.surfacePoint(H, HSl, P.x, W.y), h1 = SHIPS_HULL.surfacePoint(H, HSl, P.y, W.y); ports.push({ x0: h0[0], x1: h1[0], head: SHIPS_HULL.surfacePoint(H, HSl, (P.x + P.y) / 2, W.y)[1] }); }
          const seen = new Set();
          for (const V of lids) {
            const c = V.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / V.length), k = ports.findIndex(q => c.x > q.x0 - 0.45 && c.x < q.x1 + 0.45 && Math.abs(c.x - (q.x0 + q.x1) / 2) < 0.9);
            if (k < 0) { note('a port lid over no port', `x ${c.x.toFixed(2)}`); continue; }
            seen.add(k + (c.z > 0 ? 'p' : 's'));
            const ys = V.map(q => q.y), lo = Math.min(...ys), end = k === 0 || k === ports.length - 1, pt = ports[k];
            if (lo < pt.head + 0.002 || lo > pt.head + 0.12) note('a port lid off its port\'s head', `port ${k + 1}: underside ${lo.toFixed(3)}, head ${pt.head.toFixed(3)}`);
            const top = V.slice(24), tops = top.map(q => q.y), want = D.liningM + D.plankM;
            /* the plank box: corners a0/a1 (along), b0/b1 (out), c0/c1 (up) as swept; edges from its first face */
            const e = [top[0].distanceTo(top[1]), top[1].distanceTo(top[2])], th = top[0].distanceTo(top[4]);
            if (Math.abs(e[0] - (R.hM + D.stopM)) > 0.01 || Math.abs(e[1] - (R.wM + 2 * D.stopM)) > 0.01) note('a port lid off its size', `port ${k + 1}: ${e[0].toFixed(3)} by ${e[1].toFixed(3)}`);
            if (!end && Math.abs(Math.max(...ys) - lo - want) > 0.01) note('a port lid off its thickness or not level', `port ${k + 1}: ${(Math.max(...ys) - lo).toFixed(3)} against ${want.toFixed(3)}`);
            const hinge = top.slice().sort((a, b) => Math.hypot(a.x - top[0].x, a.z - top[0].z) - Math.hypot(b.x - top[0].x, b.z - top[0].z)).length ? top.filter(q => Math.abs(q.distanceTo(top[1]) - 0) > 0.5 || q.distanceTo(top[0]) < 0.2) : [];
            /* the hinge edge: for each lid, the plank's vertices nearest the skin */
            const gaps = top.map(q => Math.abs(q.z) - skinZ(q.x, q.y)), g0 = Math.min(...gaps);
            if (g0 < -0.002) note('a port lid let into the side', `port ${k + 1}: ${g0.toFixed(3)} m inside the skin`);
            if (g0 > 0.10) note('a port lid off its hinge', `port ${k + 1}: ${g0.toFixed(3)} m off the skin at its nearest`);
            const xs = V.map(q => q.x), zs = V.map(q => Math.abs(q.z)), bx = [Math.min(...xs), Math.max(...xs)], bz = [Math.min(...zs), Math.max(...zs)], by = [lo, Math.max(...ys)];
            const hit = fit.find(([, q]) => q.z * c.z > 0 && q.x > bx[0] && q.x < bx[1] && q.y > by[0] && q.y < by[1] && Math.abs(q.z) > bz[0] && Math.abs(q.z) < bz[1]);
            if (hit) note('a fitting through a port lid', `port ${k + 1}: ${hit[0]}`);
          }
          const miss = ports.length * 2 - seen.size; if (miss) note('a gun-deck port with no lid', `${miss} of ${ports.length * 2}`);
        }
        for (const [k, q] of Object.entries(bad)) say(v.id, k, `${q.length} case(s), e.g. ${q[0]}`);
      }
    }
    /* ── A-CHANNEL-RECORD (round 365)""")
# drop the unused hinge line
import re
i=t.index("            const hinge = top.slice()"); j=t.index("\n",i); t=t[:i].rstrip(' ')+t[j+1:]
t=t.replace("       tier gun's axis within the lid; (f)","       (f)").replace("no anchor, cathead, channel or deadeye vertex inside it, and no\n","no anchor, cathead, channel or deadeye vertex inside it;\n")
open(p,'w').write(t); open(R+'web/audit-hulls.js','w').write(t)
