import re
p='/Users/augustgweon/Ships/web/js/battle.js'
s=open(p).read()
old="""    BT.land = new THREE.Mesh(radialDisc(6, 42000, 240, 288, 6371000.0),"""
new="""    BT.landOld = /[?&]lm=0\\b/.test(location.search);                    // r454: the A/B; the r396 disc, fixed at the day's anchor
    BT.land = new THREE.Mesh(BT.landOld ? radialDisc(6, 42000, 240, 288, 6371000.0) : shoreDisc(15, 0.0125, 42000, 504, 6371000.0),"""
assert s.count(old)==1; s=s.replace(old,new)
old2="""function btShoreUse(battle, sh) {"""
new2="""/* r454: THE LAND'S MESH IS SPACED BY ITS DISTANCE FROM THE CAMERA. Until this round it was radialDisc's log rings, 3.8 per cent of
   their range apart, fixed at the day's anchor. Beachy Head stands 6.5 km from 5 August's anchor, where those rings are 245 m apart
   radially and 142 m round, so its 160 m chalk face (from -8 m to 130 m in two 30 m cells of the raster) was drawn as one slope
   across a 245 m cell, seen from anywhere. Every cliff more than a few kilometres from the anchor had the same fault. The disc now
   rides with the camera, as the sea's does, and its rings stand max(cmin, k r) apart: 15 m (half the raster's cell) out to
   1.2 km, 1.25 per cent of the range beyond, with 504 spokes (1.25 per cent round). A cliff 2.5 km from the camera now falls
   across 31 m cells. The vertex stage samples the raster at the vertex's WORLD position, so sliding the mesh moves no ground;
   what slides is where the samples fall, as it does for the sea's crests. The Earth's drop is built in from the disc's middle,
   which is now the camera, the same middle the sea's drop is measured from. */
function shoreDisc(cmin, k, r1, seg, curveR) {
  const rs = [];
  for (let r = cmin; r < r1; r += Math.max(cmin, k * r)) rs.push(r);
  rs.push(r1);
  const pos = [0, 0, 0], idx = [];
  for (const r of rs) {
    const drop = Math.sqrt(Math.max(0, curveR * curveR - r * r)) - curveR;
    for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2; pos.push(Math.cos(a) * r, Math.sin(a) * r, drop); }
  }
  for (let j = 0; j < seg; j++) idx.push(0, 1 + j, 1 + (j + 1) % seg);
  for (let i = 0; i < rs.length - 1; i++) {
    const a0 = 1 + i * seg, b0 = 1 + (i + 1) * seg;
    for (let j = 0; j < seg; j++) { const jn = (j + 1) % seg; idx.push(a0 + j, b0 + j, b0 + jn, a0 + j, b0 + jn, a0 + jn); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.userData.rings = rs.length;
  return g;
}
function btShoreUse(battle, sh) {"""
assert s.count(old2)==1; s=s.replace(old2,new2)
old3="""  if (BT.land && BT.land.visible) BT.land.material.uniforms.uCam.value.copy(BT.cam.position);"""
new3="""  if (BT.land && BT.land.visible) {
    BT.land.material.uniforms.uCam.value.copy(BT.cam.position);
    if (!BT.landOld) BT.land.position.set(BT.cam.position.x, 0, BT.cam.position.z);   // r454: the disc's dense middle is under the camera
  }"""
assert s.count(old3)==1; s=s.replace(old3,new3)
open(p,'w').write(s)
print('ok')
