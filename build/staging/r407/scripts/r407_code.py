import re
def edit(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1, (p, a[:80], s.count(a))
        s=s.replace(a,b)
    open(p,'w').write(s)
R='/Users/augustgweon/Ships/web/'
edit(R+'shaders/BT_LAND_VERT.vert.glsl',[
("""const float BTL_R = 6371000.0;

float shoreElev(vec2 ll){
  vec2 d = ll * 57.29577951;
  vec2 uv = vec2((d.x - uB.x) / (uB.z - uB.x), (d.y - uB.y) / (uB.w - uB.y));
  if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return -30.0;
  /* row 0 of the image is the patch's NORTH edge */
  vec3 t = texture2D(uShore, vec2(uv.x, 1.0 - uv.y)).rgb;
  return (t.r * 65280.0 + t.g * 255.0) / 65535.0 * 20000.0 - 11000.0;
}""",
"""#include "BTSHORE.chunk.glsl"

const float BTL_R = 6371000.0;

/* row 0 of each image is its patch's NORTH edge */
float shoreElev(vec2 ll){ return btShoreAt(uShore, uB, ll * 57.29577951); }""")])
edit(R+'shaders/BT_LAND_FRAG.frag.glsl',[
("""const float BTL_R = 6371000.0;

float shoreElevF(vec2 ll){
  vec2 d = ll * 57.29577951;
  vec2 uv = vec2((d.x - uB.x) / (uB.z - uB.x), (d.y - uB.y) / (uB.w - uB.y));
  if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return -30.0;
  vec3 t = texture2D(uShore, vec2(uv.x, 1.0 - uv.y)).rgb;
  return (t.r * 65280.0 + t.g * 255.0) / 65535.0 * 20000.0 - 11000.0;
}""",
"""#include "BTSHORE.chunk.glsl"

const float BTL_R = 6371000.0;

float shoreElevF(vec2 ll){ return btShoreAt(uShore, uB, ll * 57.29577951); }""")])
edit(R+'shaders/SEA_FRAG.frag.glsl',[
("""#include "RASTER.chunk.glsl"
#include "CAPS.chunk.glsl\"""","""#include "RASTER.chunk.glsl"
#include "CAPS.chunk.glsl"
#include "BTSHORE.chunk.glsl\""""),
("""    vec2 q = vec2((uv.x - 0.5) * 360.0, (0.5 - uv.y) * 180.0);
    q = (q - uShoreB.xy) / (uShoreB.zw - uShoreB.xy);
    if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) return -30.0;
    uv = vec2(q.x, 1.0 - q.y);
  }""","""    return btShoreAt(uDepth, uShoreB, vec2((uv.x - 0.5) * 360.0, (0.5 - uv.y) * 180.0)) - uSeaLevel;   // r407: the fine patch inside the wide one
  }""")])
B=R+'js/battle.js'
edit(B,[
("  shoreW: 0, shoreH: 0, shoreB: null, dayLonR: 0, dayLatR: 0,",
 "  shoreW: 0, shoreH: 0, shoreB: null, dayLonR: 0, dayLatR: 0,\n  wideGrid: null, wideW: 0, wideH: 0, wideB: null,      // r407: the wide patch (shore.wide), drawn outside the fine one"),
("""                uHasDepth: { value: 0 }, uShoreB: { value: new THREE.Vector4() } },""",
 """                uHasDepth: { value: 0 }, uShoreB: { value: new THREE.Vector4() },
                uShoreW: { value: null }, uBW: { value: new THREE.Vector4() } },   // r407: BTSHORE's wide patch; uBW all 0 is none"""),
("""function btShoreElev(lonDeg, latDeg) {
  const B = BT.shoreB;
  if (!B || !BT.shoreGrid) return -30;
  const u = (lonDeg - B.lon0) / (B.lon1 - B.lon0);
  const v = (latDeg - B.lat0) / (B.lat1 - B.lat0);
  if (u <= 0 || u >= 1 || v <= 0 || v >= 1) return -30;
  const x = Math.min(BT.shoreW - 1.001, Math.max(0, u * BT.shoreW - 0.5));
  const y = Math.min(BT.shoreH - 1.001, Math.max(0, (1 - v) * BT.shoreH - 0.5));
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const G = BT.shoreGrid, W = BT.shoreW;
  const a = G[yi * W + xi] * (1 - fx) + G[yi * W + xi + 1] * fx;
  const b = G[(yi + 1) * W + xi] * (1 - fx) + G[(yi + 1) * W + xi + 1] * fx;
  return a * (1 - fy) + b * fy;
}""",
"""function btGridAt(G, W, H, B, lonDeg, latDeg) {
  const u = (lonDeg - B.lon0) / (B.lon1 - B.lon0);
  const v = (latDeg - B.lat0) / (B.lat1 - B.lat0);
  if (u <= 0 || u >= 1 || v <= 0 || v >= 1) return null;
  const x = Math.min(W - 1.001, Math.max(0, u * W - 0.5));
  const y = Math.min(H - 1.001, Math.max(0, (1 - v) * H - 0.5));
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const a = G[yi * W + xi] * (1 - fx) + G[yi * W + xi + 1] * fx;
  const b = G[(yi + 1) * W + xi] * (1 - fx) + G[(yi + 1) * W + xi + 1] * fx;
  return a * (1 - fy) + b * fy;
}
/* r407: BTSHORE.chunk.glsl's rule. The wide patch outside the fine one; inside, the fine takes over across 1.5 km */
function btShoreElev(lonDeg, latDeg) {
  const B = BT.shoreB;
  if (!B || !BT.shoreGrid) return -30;
  const e = BT.wideGrid ? btGridAt(BT.wideGrid, BT.wideW, BT.wideH, BT.wideB, lonDeg, latDeg) : null;
  const f = btGridAt(BT.shoreGrid, BT.shoreW, BT.shoreH, B, lonDeg, latDeg);
  if (f === null) return e === null ? -30 : e;
  if (!BT.wideGrid) return f;
  const m = Math.min(Math.min(lonDeg - B.lon0, B.lon1 - lonDeg) * 111195 * Math.cos(latDeg * Math.PI / 180),
                     Math.min(latDeg - B.lat0, B.lat1 - latDeg) * 111195);
  const t = Math.min(1, Math.max(0, m / 1500)), s = t * t * (3 - 2 * t);
  return (e === null ? -30 : e) + (f - (e === null ? -30 : e)) * s;
}"""),
("""  window.fetchRetry(sh.src, 'blob')
    .then(b => createImageBitmap(b, { colorSpaceConversion: 'none' }))
    .then(img => {
      if (BT.shoreFor !== battle.id) return;         // a different battle opened meanwhile""",
"""  BT.wideGrid = null;
  const dec = b => createImageBitmap(b, { colorSpaceConversion: 'none' });
  Promise.all([window.fetchRetry(sh.src, 'blob').then(dec), sh.wide ? window.fetchRetry(sh.wide.src, 'blob').then(dec) : null])
    .then(([img, imgW]) => {
      if (BT.shoreFor !== battle.id) return;         // a different battle opened meanwhile
      /* r407: the wide patch, decoded and basin-closed as the fine one is below */
      let cvW = null;
      if (imgW) {
        cvW = document.createElement('canvas'); cvW.width = imgW.width; cvW.height = imgW.height;
        const cw = cvW.getContext('2d', { willReadFrequently: true }); cw.drawImage(imgW, 0, 0);
        const iw = cw.getImageData(0, 0, cvW.width, cvW.height), pw = iw.data, GW = new Float32Array(cvW.width * cvW.height);
        for (let i = 0; i < GW.length; i++) GW[i] = (pw[i * 4] * 256 + pw[i * 4 + 1]) / 65535 * 20000 - 11000;
        if (closeBasins(GW, cvW.width, cvW.height, battle, sh.wide, pw)) cw.putImageData(iw, 0, 0);
        BT.wideGrid = GW; BT.wideW = cvW.width; BT.wideH = cvW.height;
        BT.wideB = { lon0: sh.wide.lon0, lat0: sh.wide.lat0, lon1: sh.wide.lon1, lat1: sh.wide.lat1 };
      }"""),
("""      US.uDepth.value = tex; US.uShoreB.value.copy(U.uB.value); US.uAnchor.value.copy(U.uDay.value); US.uHasDepth.value = 2;""",
"""      US.uDepth.value = tex; US.uShoreB.value.copy(U.uB.value); US.uAnchor.value.copy(U.uDay.value); US.uHasDepth.value = 2;
      if (!U.uShoreW) { U.uShoreW = { value: null }; U.uBW = { value: new THREE.Vector4() }; }
      if (cvW) {
        const tw = new THREE.CanvasTexture(cvW);
        tw.minFilter = tw.magFilter = THREE.LinearFilter; tw.wrapS = tw.wrapT = THREE.ClampToEdgeWrapping;
        tw.generateMipmaps = false; tw.colorSpace = THREE.NoColorSpace; tw.flipY = false;   // the same rows as the CPU grid
        U.uShoreW.value = US.uShoreW.value = tw;
        U.uBW.value.set(sh.wide.lon0, sh.wide.lat0, sh.wide.lon1, sh.wide.lat1); US.uBW.value.copy(U.uBW.value);
      } else { U.uBW.value.set(0, 0, 0, 0); US.uBW.value.set(0, 0, 0, 0); }"""),
])
print('ok')
