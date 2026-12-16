"use strict";
/* Red Lantern Workshop: the 3D bikes (three.js r128). Units are metres, x forward, y up, +z = right side of the bike.
   buildMoto draws the geared bikes from a spec in MOTO, buildWave the Wave Alpha, buildScooter the automatics.
   Proportions and colours follow the shop's photos; small parts are approximate. Generated API: window.Bike3D. */
{
const EX = {engine:[0,0,0], oil:[0,-0.16,0.34], intake:[-0.15,0.34,0], fuel:[0,0.42,0], ignition:[0.12,0.38,-0.32], cooling:[0.38,0.12,0.2], exhaust:[0,-0.04,0.5], clutch:[0,0,0.5], drive:[0,0,-0.5], brakes:[0,0,0.45], wheels:[0,0,0], forks:[0.3,0.12,0], rearsusp:[-0.2,0.1,0], frame:[0,0,0], controls:[0.2,0.34,0], body:[0,0.3,0], electrics:[-0.1,0.2,-0.4], lights:[0.3,0.2,0]};
const ORDER = PART_ORDER;
const V = (x,y,z)=>new THREE.Vector3(x,y,z||0);
function M(color, o={}){ return new THREE.MeshStandardMaterial({color:new THREE.Color(color).convertSRGBToLinear(), envMapIntensity:o.env||0.9, metalness:o.m!=null?o.m:0.25, roughness:o.r!=null?o.r:0.55, transparent:!!o.t, opacity:o.t||1, emissive:o.e||0x000000, emissiveIntensity:o.ei||0}); }
function mesh(geo, mat){ return new THREE.Mesh(geo, mat); }
function tube(a, b, r, mat){
  const d = b.clone().sub(a), len = d.length();
  const m = mesh(new THREE.CylinderGeometry(r, r, len, 12), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize());
  return m;
}
function path(points, r, mat){ const g = new THREE.Group(); for(let i=0;i<points.length-1;i++){ g.add(tube(points[i], points[i+1], r, mat)); const j = mesh(new THREE.SphereGeometry(r,10,8), mat); j.position.copy(points[i+1]); g.add(j);} return g; }
function box(w,h,d,mat){ return mesh(new THREE.BoxGeometry(w,h,d), mat); }
function at(obj, x,y,z, rz, rx, ry){ obj.position.set(x,y,z||0); if(rz) obj.rotation.z=rz; if(rx) obj.rotation.x=rx; if(ry) obj.rotation.y=ry; return obj; }
function grp(){ return new THREE.Group(); }
function loc(bx,by,rz,lx,ly){ return [bx + Math.cos(rz)*lx - Math.sin(rz)*ly, by + Math.sin(rz)*lx + Math.cos(rz)*ly]; }
class Helix extends THREE.Curve{ constructor(r,h,turns){super(); this.r=r; this.h=h; this.n=turns;} getPoint(t, target=new THREE.Vector3()){ const a=t*Math.PI*2*this.n; return target.set(Math.cos(a)*this.r, t*this.h - this.h/2, Math.sin(a)*this.r);} }
function prof(pts, depth, mat, o={}){
  let p2 = pts.map(p=>new THREE.Vector2(p[0],p[1]));
  if(o.smooth) p2 = new THREE.CatmullRomCurve3(pts.map(p=>V(p[0],p[1])), true, "centripetal").getPoints(o.smooth).map(p=>new THREE.Vector2(p.x,p.y));
  const b = o.bev!=null? o.bev : 0.008, d = Math.max(0.002, depth-2*b);
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(p2), {depth:d, bevelEnabled:b>0, bevelThickness:b, bevelSize:b*0.8, bevelSegments:o.seg||3, curveSegments:8, steps:1});
  g.translate(0,0,-d/2);
  return mesh(g, mat);
}
function strip(f, x0, x1, th, depth, mat){
  const top=[], bot=[];
  for(let i=0;i<=16;i++){ const x=x0+(x1-x0)*i/16; top.push([x,f(x)]); bot.unshift([x,f(x)-th]); }
  return prof(top.concat(bot), depth, mat, {bev:Math.min(0.004, th/3)});
}
function beam(a, b, h, d, mat){ const m=box(Math.hypot(b.x-a.x,b.y-a.y),h,d,mat); m.position.set((a.x+b.x)/2,(a.y+b.y)/2,0); m.rotation.z=Math.atan2(b.y-a.y,b.x-a.x); return m; }
function inst(geo, mat, list){
  const im = new THREE.InstancedMesh(geo, mat, list.length), bb = new THREE.Box3(), tmp = new THREE.Box3();
  geo.computeBoundingBox();
  list.forEach((m,i)=>{ im.setMatrixAt(i,m); bb.union(tmp.copy(geo.boundingBox).applyMatrix4(m)); });
  im.instanceMatrix.needsUpdate = true; geo.boundingBox = bb; im.frustumCulled = false;
  return im;
}
function instTubes(pairs, r, mat){
  const up=V(0,1,0);
  return inst(new THREE.CylinderGeometry(r,r,1,6), mat, pairs.map(([a,b])=>{ const d=b.clone().sub(a), len=d.length(); return new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), V(1,len,1)); }));
}
function knobs(R, T, n, mat){
  const list=[];
  for(let i=0;i<n;i++) [[-0.62,0],[0.62,0.5],[0,0.25]].forEach(([b,off],k)=>{ if(k===2 && i%2) return;
    const a=(i+off)/n*Math.PI*2, rad=(R-T)+T*Math.cos(b)+0.003;
    list.push(new THREE.Matrix4().compose(V(Math.cos(a)*rad, Math.sin(a)*rad, T*Math.sin(b)), new THREE.Quaternion().setFromAxisAngle(V(0,0,1), a-Math.PI/2), V(1,1,1))); });
  return inst(new THREE.BoxGeometry(0.022,0.011,0.02), mat, list);
}
function spokedWheel(R, T, o){
  const g = grp();
  g.add(mesh(new THREE.TorusGeometry(R-T, T, 16, 72), o.tyre));
  if(o.knobs) g.add(knobs(R, T, o.knobs, o.tyre));
  const rr = R-2*T+0.006;
  const rim = mesh(new THREE.TorusGeometry(rr, 0.009, 8, 64), o.rim); rim.scale.z = 2.6; g.add(rim);
  const hubR = o.hubR, fz = o.fz;
  const hub = mesh(new THREE.CylinderGeometry(hubR*0.72, hubR*0.72, fz*2+0.02, 18), o.hub); hub.rotation.x=Math.PI/2; g.add(hub);
  [-1,1].forEach(s=>{ const fl=mesh(new THREE.CylinderGeometry(hubR, hubR, 0.006, 22), o.hub); fl.rotation.x=Math.PI/2; fl.position.z=s*fz; g.add(fl); });
  const pairs=[];
  for(let i=0;i<36;i++){ const s=i%2?1:-1, a=i/36*Math.PI*2, lace=((i>>1)%2?1:-1)*0.45;
    pairs.push([V(Math.cos(a)*hubR*0.9, Math.sin(a)*hubR*0.9, s*fz), V(Math.cos(a+lace)*(rr-0.008), Math.sin(a+lace)*(rr-0.008), s*0.006)]); }
  g.add(instTubes(pairs, 0.0021, o.spoke));
  const ax = mesh(new THREE.CylinderGeometry(0.01,0.01,fz*2+0.1,10), o.spoke); ax.rotation.x=Math.PI/2; g.add(ax);
  return g;
}
function sprocket(n, r, th, mat, holes){
  const pts=[]; for(let i=0;i<n*2;i++){ const a=i/(n*2)*Math.PI*2, rr=i%2? r-0.0045 : r+0.004; pts.push(new THREE.Vector2(Math.cos(a)*rr, Math.sin(a)*rr)); }
  const sh = new THREE.Shape(pts);
  for(let i=0;i<(holes||0);i++){ const a=i/holes*Math.PI*2, h=new THREE.Path(); h.absarc(Math.cos(a)*r*0.6, Math.sin(a)*r*0.6, r*0.17, 0, Math.PI*2, true); sh.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(sh, {depth:th, bevelEnabled:false, curveSegments:10}); g.translate(0,0,-th/2);
  return mesh(g, mat);
}
/* chain: links spaced evenly along the real path (tangent runs plus the wrap on each sprocket) */
function chainLoop(c1, r1, c2, r2, z, links, mat){
  const dx=c2.x-c1.x, dy=c2.y-c1.y, L=Math.hypot(dx,dy), th=Math.atan2(dy,dx), al=Math.acos((r1-r2)/L);
  let ta=th+al, tb=th-al; if(Math.sin(tb)>Math.sin(ta)) [ta,tb]=[tb,ta];
  const P=(c,r,a)=>new THREE.Vector2(c.x+Math.cos(a)*r, c.y+Math.sin(a)*r), T2=Math.PI*2, md=v=>((v%T2)+T2)%T2;
  const arc=(c,r,a0,a1,thr,out)=>{ let s=md(a1-a0); if(md(thr-a0)>s) s-=T2; for(let i=1;i<24;i++) out.push(P(c,r,a0+s*i/24)); };
  const pts=[P(c1,r1,ta), P(c2,r2,ta)]; arc(c2,r2,ta,tb,th,pts); pts.push(P(c2,r2,tb), P(c1,r1,tb)); arc(c1,r1,tb,ta,th+Math.PI,pts);
  const cum=[0]; for(let i=1;i<=pts.length;i++) cum.push(cum[i-1]+pts[i%pts.length].distanceTo(pts[i-1]));
  const total=cum[cum.length-1], pitch=total/links, list=[]; let j=0;
  for(let k=0;k<links;k++){ const s=k*pitch; while(cum[j+1]<s) j++;
    const a=pts[j], b=pts[(j+1)%pts.length], t=(s-cum[j])/((cum[j+1]-cum[j])||1);
    list.push(new THREE.Matrix4().compose(V(a.x+(b.x-a.x)*t, a.y+(b.y-a.y)*t, z), new THREE.Quaternion().setFromAxisAngle(V(0,0,1), Math.atan2(b.y-a.y,b.x-a.x)), V(1,1,1))); }
  return inst(new THREE.BoxGeometry(pitch*0.92, 0.0085, 0.017), mat, list);
}
function shockAbs(a, b, body, spr, r){
  const g=grp(); g.add(tube(a,b,0.011,body));
  const q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0), b.clone().sub(a).normalize()), len=a.distanceTo(b);
  const sp=mesh(new THREE.TubeGeometry(new Helix(r, len*0.58, 8), 120, 0.0045, 6), spr); sp.position.copy(a).lerp(b,0.55); sp.quaternion.copy(q); g.add(sp);
  [0.06,0.9].forEach(t=>{ const c=mesh(new THREE.CylinderGeometry(r*0.8,r*0.8,0.025,14), body); c.position.copy(a).lerp(b,t); c.quaternion.copy(q); g.add(c); });
  return g;
}
function kit(model){
  const root=grp(), parts={};
  ORDER.forEach(id=>{ const g=grp(); g.userData.partId=id; parts[id]=g; root.add(g); });
  const piece=(id,obj,ex)=>{ obj.userData.home=obj.position.clone(); obj.userData.ex=V(...(ex||EX[id])); parts[id].add(obj); return obj; };
  const m={paint:M(model.paint,{m:0.15,r:0.28}), white:M(0xecedeb,{m:0.05,r:0.45}), alu:M(0xb9c0c6,{m:0.7,r:0.35}), cast:M(0x9da4aa,{m:0.6,r:0.5}),
    steel:M(0x8d959c,{m:0.8,r:0.3}), dark:M(0x2a2e33,{m:0.4,r:0.6}), black:M(0x222428,{m:0.1,r:0.6}), frame:M(0x1f2226,{m:0.5,r:0.45}),
    tyre:M(0x232427,{m:0,r:0.9,env:0.5}), chrome:M(0xd9dee2,{m:0.95,r:0.15}), oil:M(0xd4a017,{m:0.1,r:0.3,t:0.85}), red:M(0xc0302a,{m:0.2,r:0.4}),
    lamp:M(0xfff4d6,{m:0.1,r:0.2,e:0xfff1c8,ei:0.5}), tail:M(0xd0201c,{m:0.1,r:0.3,e:0xb01010,ei:0.4}), amber:M(0xf0a020,{m:0.1,r:0.3,e:0xb06a00,ei:0.3}),
    seat:M(0x26272a,{m:0,r:0.75}), rubber:M(0x101112,{m:0,r:0.95}), chain:M(0x3a3d42,{m:0.7,r:0.4}), spring:M(0xd23a2a,{m:0.3,r:0.4}),
    plug:M(0xf2f2f2,{m:0.1,r:0.3}), bat:M(0x1d1f22,{r:0.7}), cap:M(0xd9a300,{m:0.2,r:0.4}), gauge:M(0xf4f4f0,{r:0.6})};
  return {root, parts, piece, m};
}
function finish(k){
  k.root.traverse(o=>{ if(o.isMesh){ o.material=o.material.clone(); o.userData.base={opacity:o.material.opacity, transparent:o.material.transparent, emissive:o.material.emissive.clone(), ei:o.material.emissiveIntensity};
    let p=o; while(p && !p.userData.partId) p=p.parent; o.userData.part=p?p.userData.partId:null; } });
  const A={}; Object.keys(k.anchor||{}).forEach(i=>{ const a=k.anchor[i]; A[i]=Array.isArray(a)?V(a[0],a[1],a[2]):a; });
  return {root:k.root, parts:k.parts, anchor:A};
}
function cyl(r, h, mat, x, y, z, axis){ const c=mesh(new THREE.CylinderGeometry(r,r,h,20), mat); c.position.set(x,y,z||0); if(axis==="z") c.rotation.x=Math.PI/2; if(axis==="x") c.rotation.z=Math.PI/2; return c; }
function buildWave(model){
  const k=kit(model), {piece, m}=k;
  const fx=0.6135, rx=-0.6135, Rf=0.279, Tf=0.033, Rr=0.288, Tr=0.037;
  const F=V(fx,Rf), Rw=V(rx,Rr), d=V(-0.446,0.895), back=V(-0.895,-0.446);
  const onFork=t=>F.clone().addScaledVector(d,t), U=onFork(0.66), Lc=onFork(0.50);
  /* wheels */
  const wf=spokedWheel(Rf,Tf,{tyre:m.tyre, rim:m.alu, hub:m.cast, spoke:m.chrome, hubR:0.06, fz:0.035}); wf.position.copy(F); piece("wheels", wf, [0.36,0,0]);
  const wr=spokedWheel(Rr,Tr,{tyre:m.tyre, rim:m.alu, hub:m.cast, spoke:m.chrome, hubR:0.065, fz:0.04}); wr.position.copy(Rw); piece("wheels", wr, [-0.36,0,0]);
  /* brakes: drum front (left) and rear (right), front cable, rear rod and pedal */
  const bf=grp(); bf.position.copy(F);
  bf.add(cyl(0.062,0.04,m.cast,0,0,-0.045,"z")); bf.add(cyl(0.066,0.01,m.dark,0,0,-0.068,"z"));
  const fa=box(0.01,0.07,0.01,m.steel); fa.position.set(-0.03,0.07,-0.075); fa.rotation.z=0.4; bf.add(fa);
  piece("brakes", bf, [0.36,0,-0.3]);
  const sT=U.clone().addScaledVector(d,0.03), gy=sT.y+0.075;
  const bc=grp(); bc.add(path([V(sT.x-0.01,gy,0.25), V(0.40,0.86,0.12), V(0.50,0.60,-0.02), V(fx-0.06,Rf+0.13,-0.075), V(fx-0.06,Rf+0.1,-0.075)], 0.004, m.black));
  piece("brakes", bc, [0.3,0.2,0]);
  const br=grp(); br.position.copy(Rw);
  br.add(cyl(0.066,0.04,m.cast,0,0,0.045,"z")); br.add(cyl(0.07,0.01,m.dark,0,0,0.068,"z"));
  const ra=box(0.012,0.08,0.01,m.steel); ra.position.set(0.02,0.065,0.078); ra.rotation.z=-0.3; br.add(ra);
  piece("brakes", br, [-0.36,0,0.3]);
  const bp=grp(); bp.add(tube(V(rx+0.04,Rr+0.1,0.08), V(-0.08,0.215,0.125), 0.004, m.steel));
  bp.add(path([V(-0.08,0.215,0.13), V(0.0,0.215,0.14), V(0.04,0.235,0.15)], 0.008, m.steel)); const pad=box(0.035,0.012,0.04,m.rubber); pad.position.set(0.05,0.24,0.155); bp.add(pad);
  piece("brakes", bp, [0,-0.05,0.3]);
  /* forks */
  const fk=grp();
  [-1,1].forEach(s=>{ const z=s*0.075; fk.add(tube(U.clone().setZ(z), onFork(0.30).setZ(z), 0.014, m.chrome)); fk.add(tube(onFork(0.32).setZ(z), onFork(-0.03).setZ(z), 0.02, m.cast)); });
  const clb=box(0.05,0.025,0.19,m.black); clb.position.copy(Lc).addScaledVector(back,0.01); clb.quaternion.setFromUnitVectors(V(0,1,0), d); fk.add(clb);
  const stem=box(0.05,0.03,0.12,m.dark); stem.position.copy(U).addScaledVector(back,0.01); stem.quaternion.setFromUnitVectors(V(0,1,0), d); fk.add(stem);
  piece("forks", fk);
  /* frame: one big backbone tube, seat rails, footpeg bar, centre and side stands */
  const fr=grp(), FM=m.frame;
  const hB=Lc.clone().addScaledVector(back,0.03).addScaledVector(d,-0.02), hT=U.clone().addScaledVector(back,0.03);
  fr.add(tube(hB,hT,0.025,FM));
  fr.add(path([hB.clone().addScaledVector(d,0.03), V(0.30,0.66), V(0.16,0.50), V(0.02,0.43), V(-0.12,0.44), V(-0.22,0.52)], 0.03, FM));
  [-1,1].forEach(s=>{ const z=s*0.065;
    fr.add(path([V(-0.22,0.52,0), V(-0.30,0.58,z), V(-0.45,0.66,z), V(-0.82,0.72,z)], 0.013, FM));
    const pp=box(0.08,0.12,0.012,FM); pp.position.set(-0.30,0.40,s*0.08); fr.add(pp);
    fr.add(cyl(0.017,0.09,m.rubber,-0.07,0.20,s*0.175,"z"));
    const pb=box(0.035,0.012,0.06,m.dark); pb.position.set(-0.40,0.325,s*0.12); fr.add(pb); fr.add(cyl(0.013,0.065,m.rubber,-0.40,0.33,s*0.175,"z"));
    fr.add(tube(V(-0.15,0.19,s*0.07), V(-0.24,0.005,s*0.09), 0.01, m.dark));
  });
  fr.add(tube(V(-0.07,0.20,-0.13), V(-0.07,0.20,0.13), 0.011, m.steel));
  fr.add(tube(V(-0.24,0.005,-0.09), V(-0.24,0.005,0.09), 0.01, m.dark));
  fr.add(tube(V(-0.08,0.20,-0.10), V(-0.20,0.012,-0.22), 0.009, m.dark));
  const hg=box(0.05,0.05,0.06,FM); hg.position.set(0.0,0.415,0); fr.add(hg);
  piece("frame", fr);
  /* engine: crankcase with the cylinder lying almost flat, pointing forward; kick-starter on the right */
  const en=grp();
  en.add(prof([[-0.29,0.18],[0.0,0.17],[0.07,0.22],[0.075,0.34],[-0.03,0.40],[-0.22,0.39],[-0.31,0.31]], 0.22, m.alu, {bev:0.02}));
  const Bx=0.06, By=0.29, rz=-1.396;
  const bar=at(grp(), Bx, By, 0, rz);
  bar.add(at(mesh(new THREE.CylinderGeometry(0.05,0.054,0.11,24), m.cast), 0, 0.055, 0));
  const hd=box(0.13,0.07,0.14,m.alu); hd.position.y=0.15; bar.add(hd);
  const vc=box(0.09,0.03,0.11,m.cast); vc.position.y=0.2; bar.add(vc);
  en.add(bar);
  en.add(path([V(-0.22,0.30,0.12), V(-0.25,0.33,0.15), V(-0.31,0.39,0.155)], 0.009, m.steel)); const kp=box(0.03,0.014,0.045,m.black); kp.position.set(-0.32,0.40,0.168); en.add(kp);
  piece("engine", en);
  const cw=(lx,ly,z)=>{ const [x,y]=loc(Bx,By,rz,lx,ly); return V(x,y,z||0); };
  /* cooling: fins */
  const co=grp(), fins=at(grp(), Bx, By, 0, rz);
  for(let i=0;i<6;i++){ const f=box(0.15,0.006,0.15,m.alu); f.position.y=0.012+i*0.018; fins.add(f); }
  for(let i=0;i<2;i++){ const f=box(0.152,0.006,0.152,m.alu); f.position.y=0.128+i*0.018; fins.add(f); }
  co.add(fins); piece("cooling", co);
  /* oil */
  const oi=grp();
  oi.add(prof([[-0.27,0.19],[0.0,0.18],[0.05,0.23],[-0.29,0.245]], 0.18, m.oil, {bev:0.005}));
  oi.add(cyl(0.016,0.03,m.cap,-0.17,0.22,0.125,"z"));
  oi.add(cyl(0.012,0.022,m.steel,-0.08,0.165,0));
  piece("oil", oi);
  /* clutch: right cover; seesaw gear pedal on the left, no clutch lever */
  const cl=grp();
  cl.add(cyl(0.09,0.03,m.alu,-0.08,0.29,0.12,"z")); cl.add(cyl(0.04,0.012,m.cast,-0.08,0.29,0.14,"z"));
  cl.add(path([V(-0.20,0.26,-0.15), V(-0.10,0.24,-0.13), V(0.02,0.25,-0.15)], 0.008, m.steel));
  cl.add(cyl(0.012,0.04,m.rubber,-0.205,0.265,-0.165,"z")); cl.add(cyl(0.012,0.04,m.rubber,0.025,0.255,-0.165,"z"));
  piece("clutch", cl);
  /* drive: sprockets, chain, full chain case */
  const dr=grp(), zc=-0.095, c1=V(-0.24,0.29), r1=0.0285, r2=0.0708;
  const fs=sprocket(14,r1,0.008,m.steel); fs.position.set(c1.x,c1.y,zc); dr.add(fs);
  const rsp=sprocket(35,r2,0.006,m.steel,5); rsp.position.set(Rw.x,Rw.y,zc); dr.add(rsp);
  dr.add(chainLoop(c1,r1,Rw,r2,zc,96,m.chain));
  const cc=prof([[c1.x+0.06,c1.y+0.02],[c1.x,c1.y+0.055],[Rw.x+0.02,Rw.y+0.095],[Rw.x-0.09,Rw.y+0.02],[Rw.x-0.03,Rw.y-0.09],[c1.x+0.01,c1.y-0.05]], 0.035, M(0x2d3136,{m:0.3,r:0.5,t:0.6}), {smooth:40, bev:0.006});
  cc.position.z=-0.105; dr.add(cc);
  piece("drive", dr);
  /* rear suspension: pressed-steel swingarm, two shocks */
  const rs=grp(), piv=V(-0.30,0.36);
  [-1,1].forEach(s=>{ const b=beam(piv, Rw, 0.045, 0.018, m.frame); b.position.z=s*0.075; rs.add(b); });
  rs.add(tube(V(-0.33,0.355,-0.075),V(-0.33,0.355,0.075),0.013,m.frame));
  rs.add(cyl(0.013,0.18,m.steel,piv.x,piv.y,0,"z"));
  [-1,1].forEach(s=>rs.add(shockAbs(V(-0.56,0.315,s*0.095), V(-0.47,0.64,s*0.095), m.dark, m.chrome, 0.024)));
  piece("rearsusp", rs);
  /* intake: airbox under the seat front, tube to the carburettor, manifold to the top of the head */
  const it=grp();
  const ab=box(0.14,0.10,0.14,m.black); ab.position.set(-0.20,0.61,0); it.add(ab);
  const port=cw(-0.07,0.15), carbP=V(0.12,0.42);
  it.add(path([V(-0.13,0.60), V(-0.02,0.515), carbP.clone().add(V(-0.04,0,0))], 0.02, m.rubber));
  it.add(tube(carbP.clone().add(V(0.035,0,0)), port, 0.017, m.dark));
  piece("intake", it);
  /* fuel: 3.7 L tank under the seat, cap, hose, carburettor */
  const fu=grp();
  fu.add(prof([[-0.29,0.735],[-0.62,0.745],[-0.62,0.665],[-0.31,0.635]], 0.16, M(0x6c7378,{m:0.3,r:0.6}), {bev:0.015}));
  fu.add(cyl(0.024,0.015,m.black,-0.34,0.755,0));
  fu.add(cyl(0.028,0.065,m.alu,carbP.x,carbP.y,0,"x")); fu.add(cyl(0.024,0.03,m.alu,carbP.x,carbP.y-0.035,0));
  fu.add(path([V(-0.30,0.64,0.06), V(-0.10,0.53,0.07), V(0.08,0.45,0.04), carbP.clone().add(V(0,0.02,0.02))], 0.005, m.rubber));
  piece("fuel", fu);
  /* ignition */
  const ig=grp(), pP=cw(-0.01,0.165,-0.075);
  ig.add(cyl(0.009,0.04,m.plug,pP.x,pP.y,pP.z,"z")); ig.add(cyl(0.013,0.045,m.black,pP.x,pP.y,pP.z-0.04,"z"));
  const coil=box(0.05,0.04,0.04,m.black); coil.position.set(0.15,0.52,-0.05); ig.add(coil);
  ig.add(path([V(pP.x,pP.y,pP.z-0.065), V(0.18,0.44,-0.08), V(0.15,0.50,-0.05)], 0.004, m.black));
  piece("ignition", ig);
  /* exhaust: header under the engine to the right, silencer along the right side with a heat shield */
  const ex=grp(), ep=cw(0.065,0.15);
  ex.add(path([ep, V(0.20,0.175,0.03), V(0.10,0.158,0.07), V(-0.12,0.163,0.115), V(-0.27,0.205,0.15)], 0.017, m.chrome));
  const mA=V(-0.27,0.21,0.16), mB=V(-0.66,0.30,0.16);
  const muf=mesh(new THREE.CylinderGeometry(0.04,0.045,1,20), m.chrome); muf.scale.y=mA.distanceTo(mB); muf.position.copy(mA).lerp(mB,0.5); muf.quaternion.setFromUnitVectors(V(0,1,0), mB.clone().sub(mA).normalize()); ex.add(muf);
  const hs=beam(V(-0.29,0.24),V(-0.50,0.29),0.06,0.008,m.black); hs.position.z=0.205; ex.add(hs);
  const tip=mesh(new THREE.CylinderGeometry(0.014,0.014,0.04,12), m.steel); tip.position.copy(mB); tip.quaternion.copy(muf.quaternion); ex.add(tip);
  piece("exhaust", ex);
  /* controls: grips, front brake lever (right only), mirrors, speedometer in the handlebar cover */
  const ct=grp();
  [-1,1].forEach(s=>{
    ct.add(tube(V(sT.x,gy-0.005,s*0.12), V(sT.x-0.01,gy,s*0.36), 0.011, m.steel));
    ct.add(cyl(0.016,0.1,m.rubber,sT.x-0.01,gy,s*0.31,"z"));
    if(s>0) ct.add(path([V(sT.x+0.02,gy+0.005,0.2), V(sT.x+0.06,gy+0.005,0.25), V(sT.x+0.07,gy,0.34)], 0.006, m.alu));
    ct.add(tube(V(sT.x-0.02,gy+0.04,s*0.13), V(sT.x-0.07,gy+0.24,s*0.2), 0.005, m.black));
    const mr=mesh(new THREE.SphereGeometry(1,16,10), m.black); mr.scale.set(0.012,0.04,0.06); mr.position.set(sT.x-0.075,gy+0.26,s*0.21); ct.add(mr);
  });
  const dial=cyl(0.05,0.004,m.gauge,0.35,1.012,0); dial.scale.z=0.55; ct.add(dial);
  ct.add(path([V(sT.x-0.01,gy,0.25), V(0.37,0.86,0.10), V(0.25,0.55,0.06), carbP.clone().add(V(0,0.03,0.02))], 0.004, m.black));
  piece("controls", ct);
  /* body: front mask, leg shield, frame cover, rear body, seat, grab rail, handlebar cover, front fender, plate */
  piece("body", loft([[0.20,0.30,0.018,0.10],[0.26,0.42,0.03,0.165],[0.355,0.58,0.045,0.195],[0.425,0.73,0.05,0.165],[0.415,0.86,0.035,0.105]], m.paint), [0.28,0.1,0]);
  piece("body", loft([[0.155,0.36,0.015,0.15],[0.20,0.46,0.022,0.185],[0.275,0.62,0.025,0.19],[0.315,0.80,0.02,0.14]], M(0xaeb4ba,{m:0.3,r:0.4})), [0.12,0.05,0]);
  piece("body", prof([[0.24,0.60],[0.12,0.50],[-0.02,0.47],[-0.10,0.48],[-0.10,0.42],[0.02,0.405],[0.16,0.45],[0.27,0.54]], 0.10, m.dark, {smooth:30, bev:0.012}), [0,0.3,0]);
  piece("body", loft([[-0.90,0.785,0.014,0.045],[-0.72,0.745,0.042,0.10],[-0.46,0.695,0.07,0.13],[-0.2,0.665,0.085,0.12],[-0.03,0.675,0.055,0.08]], m.paint), [-0.1,0.3,0]);
  [-1,1].forEach(s=>{ const g=prof([[-0.74,0.755],[-0.45,0.705],[-0.2,0.64],[-0.4,0.725]], 0.008, M(0xd9dee2,{m:0.2,r:0.4}), {bev:0.002}); g.position.z=s*0.132; piece("body", g, [-0.1,0.3,s*0.05]); });
  piece("body", loft([[-0.70,0.805,0.02,0.085],[-0.5,0.80,0.034,0.12],[-0.25,0.78,0.038,0.125],[-0.05,0.765,0.032,0.09],[0.02,0.755,0.015,0.05]], m.seat), [0,0.45,0]);
  piece("body", path([V(-0.30,0.79,0.118), V(-0.66,0.795,0.10), V(-0.745,0.80,0.0), V(-0.66,0.795,-0.10), V(-0.30,0.79,-0.118)], 0.01, m.alu), [-0.12,0.42,0]);
  piece("body", prof([[0.27,0.925],[0.30,1.0],[0.42,1.01],[0.47,0.965],[0.44,0.905],[0.32,0.895]], 0.30, m.paint, {smooth:36, bev:0.025}), [0.2,0.25,0]);
  piece("body", fender(F, Rf+0.03, 0.55, 2.95, 0.062, m.paint), [0.3,0.15,0]);
  const pl=box(0.012,0.11,0.17,M(0xf0f0f0,{r:0.6})); pl.position.set(-0.86,0.60,0); pl.rotation.z=-0.3; piece("body", pl, [-0.3,0,0]);
  piece("body", strip(x=>0.70-0.14*(-0.70-x)/0.16, -0.86, -0.70, 0.01, 0.12, m.black), [-0.3,0,0]);
  /* electrics: battery under the seat front, regulator, stator cover on the left, loom */
  const el=grp();
  const bat=box(0.07,0.085,0.10,m.bat); bat.position.set(-0.07,0.64,0); el.add(bat);
  el.add(cyl(0.007,0.014,m.red,-0.05,0.69,0.03)); el.add(cyl(0.007,0.014,m.black,-0.09,0.69,0.03));
  const reg=box(0.05,0.05,0.02,M(0x2a2f33,{m:0.6,r:0.4})); reg.position.set(-0.13,0.68,-0.09); el.add(reg);
  el.add(cyl(0.085,0.03,m.alu,-0.11,0.29,-0.12,"z"));
  el.add(path([V(-0.07,0.69,0), V(0.05,0.62,-0.03), V(0.25,0.70,-0.03), V(0.36,0.93,0)], 0.006, M(0x111111,{r:0.9})));
  piece("electrics", el);
  /* lights: headlight in the handlebar cover, indicators on the mask and the tail, tail light, horn */
  const li=grp();
  const hl=mesh(new THREE.CylinderGeometry(0.05,0.05,0.025,26), m.lamp); hl.rotation.z=Math.PI/2; hl.scale.z=1.25; hl.position.set(0.478,0.955,0); li.add(hl);
  [[0.47,0.82,0.085],[-0.83,0.73,0.11]].forEach(([x,y,z])=>[-1,1].forEach(s=>{ const ind=box(0.03,0.022,0.035,m.amber); ind.position.set(x,y,s*z); li.add(ind); }));
  const tl=box(0.04,0.05,0.12,m.tail); tl.position.set(-0.875,0.745,0); li.add(tl);
  li.add(cyl(0.028,0.014,m.black,0.43,0.60,0,"x"));
  piece("lights", li);
  k.anchor={wheels:V(fx,Rf*2-0.03),brakes:V(fx,Rf,-0.07),controls:V(0.31,0.99,0.31),lights:V(0.49,0.955),fuel:V(-0.34,0.78),oil:V(-0.17,0.22,0.14),drive:V(-0.42,0.30,-0.12),clutch:V(0.03,0.26,-0.17),body:V(-0.45,0.8),exhaust:V(-0.5,0.27,0.2)};
  return finish(k);
}

/* ───────────── New helpers ───────────── */
/* loft: a rounded body along a spine in the side view. Each section is [x, y, half thickness, half width, z offset]. */
function loft(secs, mat, o={}){
  const R=o.rings||30, S=o.seg||28, e=2/(o.n||2.7), tuck=o.tuck||0;
  const A=new THREE.CatmullRomCurve3(secs.map(s=>V(s[0],s[1],s[2])),false,"catmullrom",0.5), B=new THREE.CatmullRomCurve3(secs.map(s=>V(s[3],s[4]||0,0)),false,"catmullrom",0.5);
  const pos=[], idx=[], pw=v=>Math.sign(v)*Math.pow(Math.abs(v),e);
  for(let i=0;i<=R;i++){
    const u=i/R, p=A.getPoint(u), b=B.getPoint(u), a0=A.getPoint(Math.max(0,u-0.01)), a1=A.getPoint(Math.min(1,u+0.01));
    let tx=a1.x-a0.x, ty=a1.y-a0.y; const l=Math.hypot(tx,ty)||1; tx/=l; ty/=l;
    const t=Math.max(0.001,p.z), w=Math.max(0.001,b.x);
    for(let j=0;j<S;j++){ const a=j/S*Math.PI*2, c=pw(Math.cos(a)), s=pw(Math.sin(a)), ww=w*(1-tuck*Math.max(0,-c));
      pos.push(p.x-ty*t*c, p.y+tx*t*c, b.y+s*ww); }
  }
  for(let i=0;i<R;i++) for(let j=0;j<S;j++){ const a=i*S+j, b=i*S+(j+1)%S, c=a+S, d=b+S; idx.push(a,b,c, b,d,c); }
  [0,R].forEach(i=>{ const u=i/R, p=A.getPoint(u), b=B.getPoint(u), c=pos.length/3; pos.push(p.x,p.y,b.y); for(let j=0;j<S;j++){ const a=i*S+j, q=i*S+(j+1)%S; i?idx.push(a,q,c):idx.push(q,a,c); } });
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  const mt=mat.clone(); mt.side=THREE.DoubleSide; return mesh(g,mt);
}
function fender(c, R, a0, a1, w, mat){
  const N=28, K=10, pos=[], idx=[];
  for(let i=0;i<=N;i++){ const u=i/N, a=a0+(a1-a0)*u, ww=w*(1-0.3*Math.pow(Math.abs(u*2-1),4));
    for(let j=0;j<=K;j++){ const v=j/K*2-1, r=R-0.6*ww*Math.pow(Math.abs(v),2.6); pos.push(c.x+Math.cos(a)*r, c.y+Math.sin(a)*r, v*ww); } }
  for(let i=0;i<N;i++) for(let j=0;j<K;j++){ const a=i*(K+1)+j; idx.push(a,a+1,a+K+1, a+1,a+K+2,a+K+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  const mt=mat.clone(); mt.side=THREE.DoubleSide; return mesh(g,mt);
}
function castWheel(R, T, o){
  const g=grp(); g.add(mesh(new THREE.TorusGeometry(R-T,T,18,72),o.tyre));
  const rr=R-2*T+0.012, hw=T*0.8;
  const band=mesh(new THREE.CylinderGeometry(rr,rr,hw*2,56,1,true),o.rim.clone()); band.material.side=THREE.DoubleSide; band.rotation.x=Math.PI/2; g.add(band);
  [-1,1].forEach(s=>{ const lip=mesh(new THREE.TorusGeometry(rr-0.004,0.006,8,64),o.lip||o.rim); lip.position.z=s*hw; g.add(lip); });
  const hub=mesh(new THREE.CylinderGeometry(0.042,0.042,o.hw||0.12,22),o.rim); hub.rotation.x=Math.PI/2; g.add(hub);
  const n=o.n||5, L=rr-0.03;
  for(let i=0;i<n;i++){ const a=i/n*Math.PI*2; (o.split?[-0.16,0.16]:[0]).forEach(da=>{
    const sh=new THREE.Shape([new THREE.Vector2(0,-0.016),new THREE.Vector2(L,-0.009),new THREE.Vector2(L,0.009),new THREE.Vector2(0,0.016)]);
    const sp=mesh(new THREE.ExtrudeGeometry(sh,{depth:0.02,bevelEnabled:true,bevelThickness:0.004,bevelSize:0.003,bevelSegments:1}),o.rim); sp.geometry.translate(0.03,0,-0.01);
    sp.rotation.z=a+da; g.add(sp); }); }
  const ax=mesh(new THREE.CylinderGeometry(0.01,0.01,0.2,10),o.axle); ax.rotation.x=Math.PI/2; g.add(ax);
  return g;
}
function discBrake(c, r, z, calA, mDisc, mCal, mHub){
  const g=grp(); g.position.copy(c);
  const sh=new THREE.Shape(); sh.absarc(0,0,r,0,Math.PI*2); const h=new THREE.Path(); h.absarc(0,0,r*0.62,0,Math.PI*2,true); sh.holes.push(h);
  for(let i=0;i<16;i++){ const a=i/16*Math.PI*2, rr=r*(i%2?0.75:0.88), q=new THREE.Path(); q.absarc(Math.cos(a)*rr,Math.sin(a)*rr,0.0055,0,Math.PI*2,true); sh.holes.push(q); }
  const d=mesh(new THREE.ExtrudeGeometry(sh,{depth:0.004,bevelEnabled:false,curveSegments:40}),mDisc); d.position.z=z-0.002; g.add(d);
  for(let i=0;i<5;i++){ const b=box(r*0.66,0.014,0.004,mHub); const a=i/5*Math.PI*2; b.position.set(Math.cos(a)*r*0.33,Math.sin(a)*r*0.33,z); b.rotation.z=a; g.add(b); }
  const cal=prof([[-0.045,-0.022],[0.045,-0.022],[0.04,0.026],[-0.035,0.03]],0.05,mCal,{bev:0.006}); cal.position.set(Math.cos(calA)*r*0.88,Math.sin(calA)*r*0.88,z); cal.rotation.z=calA+Math.PI/2; g.add(cal);
  return g;
}
function canister(a, b, r0, r1, mat, cap){
  const g=grp(), len=a.distanceTo(b), q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());
  const c=mesh(new THREE.LatheGeometry([[0.012,0],[r0*0.7,0],[r0,0.05],[r1,0.82],[r1*0.94,0.95],[r1*0.55,1],[0.012,1]].map(p=>new THREE.Vector2(p[0],p[1]*len)),26),mat); c.position.copy(a); c.quaternion.copy(q); g.add(c);
  const t=mesh(new THREE.CylinderGeometry(r1*0.42,r1*0.42,0.03,16),cap); t.position.copy(b); t.quaternion.copy(q); g.add(t);
  return g;
}

/* ───────────── Geared bikes ───────────── */
function buildMoto(model, S){
  const k=kit(model), {piece,m}=k, X=h=>M(h,{m:0.15,r:0.3});
  const fx=S.wb/2, rx=-fx, {Rf,Tf,Rr,Tr}=S, rk=S.rake*Math.PI/180, d=V(-Math.sin(rk),Math.cos(rk)), back=V(-Math.cos(rk),-Math.sin(rk));
  const F=V(fx,Rf), Rw=V(rx,Rr), on=t=>F.clone().addScaledVector(d,t), U=on(S.U), Lc=on(S.U-0.16), sT=U.clone().addScaledVector(d,0.03);
  const [ox,oy]=S.o, q=(x,y,z)=>V(x+ox,y+oy,z||0), core=(id,g,ex)=>{ g.position.x+=ox; g.position.y+=oy; return piece(id,g,ex); };
  const cast=m.cast, eng=S.blackEngine?M(0x3a3d42,{m:0.5,r:0.45}):m.alu, forkM=S.fork?M(S.fork,{m:0.7,r:0.3}):m.cast;
  /* wheels */
  const rim=S.rim?M(S.rim,{m:0.4,r:0.4}):m.alu;
  const mk=(R,T,f)=>S.spoke?spokedWheel(R,T,{tyre:m.tyre,rim:rim,hub:m.cast,spoke:m.steel,knobs:S.knobs?40:0,hubR:f?0.05:0.062,fz:f?0.038:0.05}):castWheel(R,T,{tyre:m.tyre,rim:rim,lip:S.lip?M(S.lip,{m:0.5,r:0.35}):null,axle:m.steel,n:S.cast||5,split:S.split});
  const wf=mk(Rf,Tf,true); wf.position.copy(F); piece("wheels",wf,[0.38,0,0]);
  const wr=mk(Rr,Tr,false); wr.position.copy(Rw); piece("wheels",wr,[-0.38,0,0]);
  /* brakes */
  const bz=-Math.max(0.058,Tf+0.014);
  if(model.fb==="disc") piece("brakes",discBrake(F,S.disc||0.13,bz,2.5,m.steel,S.cal?M(S.cal,{m:0.5,r:0.35}):m.dark,m.dark),[0.38,0,-0.32]);
  else { const b=grp(); b.position.copy(F); b.add(cyl(0.07,0.045,m.cast,0,0,-0.045,"z")); b.add(cyl(0.074,0.01,m.alu,0,0,-0.07,"z")); const a=box(0.01,0.07,0.01,m.steel); a.position.set(-0.03,0.07,-0.078); a.rotation.z=0.4; b.add(a); piece("brakes",b,[0.38,0,-0.32]); }
  const line=grp(); line.add(path([V(sT.x-0.04,sT.y+S.rise,0.25),V(sT.x+0.04,sT.y-0.02,0.1),Lc.clone().add(V(0.035,0,-0.1)),on(0.3).add(V(-0.03,0,-0.1)),V(fx-0.09,Rf+0.1,bz)],0.0042,m.black));
  if(model.fb==="disc"){ const mc=box(0.04,0.03,0.045,m.black); mc.position.set(sT.x-0.04,sT.y+S.rise+0.035,0.25); line.add(mc); }
  piece("brakes",line,[0.3,0.2,0]);
  if(model.rb==="disc") piece("brakes",discBrake(Rw,0.105,Math.max(0.07,Tr+0.02),0.75,m.steel,m.dark,m.dark),[-0.38,0,0.32]);
  else { const b=grp(); b.position.copy(Rw); b.add(cyl(0.072,0.045,m.cast,0,0,0.055,"z")); b.add(cyl(0.076,0.012,m.alu,0,0,0.082,"z")); const a=box(0.012,0.09,0.01,m.steel); a.position.set(0.02,0.07,0.093); a.rotation.z=-0.3; b.add(a); piece("brakes",b,[-0.38,0,0.32]);
    piece("brakes",tube(V(rx+0.04,Rr+0.11,0.098),q(-0.09,0.33,0.125),0.004,m.steel),[0,-0.05,0.3]); }
  const bp=grp(); bp.add(path([V(-0.09,0.33,0.13),V(0,0.32,0.14),V(0.06,0.335,0.15)],0.008,m.steel)); const pad=box(0.04,0.012,0.04,m.black); pad.position.set(0.07,0.34,0.155); bp.add(pad); core("brakes",bp,[0,-0.05,0.3]);
  /* forks */
  const fk=grp(), fz=Math.max(0.078,Tf+0.036), split=S.U*0.47;
  [-1,1].forEach(s=>{ const z=s*fz; fk.add(tube(U.clone().addScaledVector(d,0.03).setZ(z),on(split).setZ(z),S.usd?0.023:0.0155,S.usd?forkM:m.chrome)); fk.add(tube(on(split+0.02).setZ(z),on(-0.03).setZ(z),S.usd?0.017:0.022,S.usd?m.chrome:forkM));
    if(S.gaiter) fk.add(tube(on(split-0.01).setZ(z),on(S.U-0.2).setZ(z),0.025,m.rubber)); });
  [U,Lc].forEach((P,i)=>{ const c=box(0.055,0.026,fz*2+0.05,i?m.black:m.alu); c.position.copy(P).addScaledVector(back,0.015); c.quaternion.setFromUnitVectors(V(0,1,0),d); fk.add(c); });
  piece("forks",fk);
  /* frame */
  const fr=grp(), FM=S.frame?X(S.frame):m.frame, hB=Lc.clone().addScaledVector(back,0.035).addScaledVector(d,-0.03), hT=U.clone().addScaledVector(back,0.035).addScaledVector(d,0.01);
  fr.add(tube(hB,hT,0.026,FM));
  fr.add(path(S.low?[hB.clone().addScaledVector(d,0.05),q(0.2,0.74),q(0,0.66),q(-0.10,0.60),q(-0.115,0.44)]:[hT.clone().addScaledVector(d,-0.04),q(0.12,0.85),q(-0.02,0.79),q(-0.10,0.66),q(-0.115,0.44)],0.02,FM));
  fr.add(path([hB.clone().addScaledVector(d,0.03),q(0.31,0.62),q(0.29,0.44)],0.019,FM));
  const rail=S.low?q(-0.10,0.60):q(-0.02,0.79), [tx,ty]=S.tail;
  [-1,1].forEach(s=>{ const z=s*0.065;
    fr.add(path([q(0.29,0.44),q(0.26,0.33,z),q(0.19,0.272,z),q(-0.06,0.272,z),q(-0.115,0.36,z),q(-0.115,0.5,z)],0.015,FM));
    fr.add(path([rail.clone().setZ(z),V((rail.x+tx)/2,(rail.y+ty)/2-0.01,z),V(tx,ty,z)],0.012,FM)); fr.add(tube(q(-0.115,0.52,z),V((rail.x+tx)/2-0.06,(rail.y+ty)/2-0.01,z),0.011,FM));
    const pp=box(0.09,0.16,0.012,S.alu?m.alu:FM); pp.position.copy(q(-0.115,0.46,s*0.078)); fr.add(pp);
    const peg=box(0.05,0.02,0.085,m.black); peg.position.copy(q(-0.06,0.345,s*0.17)); fr.add(peg); const pb=box(0.035,0.012,0.06,m.dark); pb.position.copy(q(-0.06,0.35,s*0.105)); fr.add(pb);
    fr.add(tube(q(-0.15,0.5,s*0.085),q(-0.36,0.47,s*0.105),0.009,S.alu?m.alu:FM)); const p2=box(0.04,0.016,0.07,m.black); p2.position.copy(q(-0.37,0.47,s*0.145)); fr.add(p2); });
  fr.add(tube(q(-0.03,0.30,-0.09),V(-0.16+ox,0.012,-0.21),0.01,m.dark)); piece("frame",fr);
  /* engine */
  const en=grp(); en.add(prof([[-0.11,0.30],[0.19,0.30],[0.245,0.36],[0.235,0.47],[0.15,0.52],[0.02,0.535],[-0.08,0.52],[-0.13,0.44]],S.twin?0.25:0.2,eng,{bev:0.02}));
  const Bx=0.135, By=0.50, rz=-(S.lean||15)*Math.PI/180, bar=at(grp(),Bx,By,0,rz), zw=S.twin?0.24:0.15;
  if(model.liquid){ bar.add(at(box(0.125,0.12,zw,eng),0,0.06,0)); for(let i=0;i<3;i++) bar.add(at(box(0.13,0.004,zw+0.005,m.dark),0,0.03+i*0.03,0)); } else bar.add(at(mesh(new THREE.CylinderGeometry(0.056,0.06,0.13,24),cast),0,0.06,0));
  bar.add(at(box(0.145,0.075,zw,eng),0,0.16,0)); bar.add(at(prof([[-0.065,0],[0.065,0],[0.05,0.04],[-0.05,0.04]],zw*0.9,S.blackEngine?m.dark:cast,{bev:0.006}),0,0.2,0)); en.add(bar);
  if(model.kick!==false&&!model.liquid){ en.add(path([V(-0.07,0.45,0.12),V(-0.10,0.44,0.15),V(-0.19,0.40,0.155)],0.009,m.steel)); const kp=box(0.03,0.015,0.05,m.black); kp.position.set(-0.2,0.395,0.17); en.add(kp); }
  core("engine",en);
  const cw=(lx,ly,z)=>{ const [x,y]=loc(Bx,By,rz,lx,ly); return V(x,y,z||0); };
  /* cooling */
  const co=grp();
  if(model.liquid){ const r=at(grp(),0.345,0.60,0,-0.16); r.add(box(0.03,0.2,0.24,m.dark)); for(let i=0;i<11;i++) r.add(at(box(0.036,0.004,0.2,m.steel),0.002,-0.085+i*0.017,0)); r.add(at(box(0.034,0.21,0.025,m.alu),0,0,0.12)); r.add(at(box(0.034,0.21,0.025,m.alu),0,0,-0.12)); const fan=cyl(0.075,0.012,m.black,-0.03,0,0,"x"); r.add(fan); co.add(r);
    co.add(path([V(0.33,0.68,0.11),V(0.27,0.70,0.1),cw(0.03,0.17,0.085)],0.011,m.rubber)); co.add(path([V(0.335,0.51,-0.1),V(0.26,0.46,-0.11),V(0.17,0.44,-0.115)],0.011,m.rubber));
    const res=box(0.045,0.08,0.035,M(0xe8eef0,{t:0.7,r:0.3})); res.position.set(-0.16,0.6,0.1); co.add(res); const fl=box(0.04,0.045,0.03,M(0x2fae7a,{r:0.4})); fl.position.set(-0.16,0.585,0.1); co.add(fl);
  } else { const f=at(grp(),Bx,By,0,rz); for(let i=0;i<7;i++) f.add(at(box(0.165,0.006,0.165,eng),0,0.012+i*0.018,0)); for(let i=0;i<3;i++) f.add(at(box(0.172,0.006,0.172,eng),0,0.137+i*0.016,0)); co.add(f); }
  core("cooling",co);
  /* oil */
  const oi=grp(); oi.add(prof([[-0.09,0.315],[0.18,0.315],[0.215,0.37],[-0.11,0.37]],0.16,m.oil,{bev:0.005})); oi.add(cyl(0.018,0.03,m.cap,-0.035,0.37,S.twin?0.14:0.115,"z")); oi.add(cyl(0.012,0.022,m.steel,0.03,0.288,0)); core("oil",oi);
  /* clutch and gear pedal */
  const ez=S.twin?0.025:0, cl=grp(), cov=S.cover?M(S.cover,{m:0.6,r:0.35}):eng; cl.add(cyl(0.088,0.03,cov,0.05,0.42,0.112+ez,"z")); cl.add(cyl(0.05,0.012,S.cover?cov:cast,0.05,0.42,0.132+ez,"z"));
  cl.add(path([V(-0.035,0.40,-0.12),V(0.02,0.37,-0.14),V(0.065,0.36,-0.15)],0.007,m.steel)); cl.add(cyl(0.009,0.04,m.rubber,0.07,0.365,-0.165,"z")); core("clutch",cl);
  const cb=grp(); cb.add(path([V(sT.x-0.04,sT.y+S.rise+0.01,-0.27),V(sT.x+0.02,sT.y-0.02,-0.11),q(0.29,0.74,0.07),q(0.18,0.55,0.1),q(0.12,0.47,0.11)],0.0045,m.black)); cb.add(path([V(sT.x+S.back+0.02,sT.y+S.rise,-0.27),V(sT.x+S.back+0.065,sT.y+S.rise,-0.31),V(sT.x+S.back+0.075,sT.y+S.rise-0.005,-0.40)],0.006,m.alu)); piece("clutch",cb,[0.15,0.2,-0.3]);
  /* chain */
  const dr=grp(), zc=-Math.max(0.1,Tr+0.035), c1=q(-0.05,0.385), r2=S.sp||0.092, fs=sprocket(15,0.0335,0.008,m.steel); fs.position.set(c1.x,c1.y,zc); dr.add(fs);
  const rs2=sprocket(45,r2,0.006,m.steel,6); rs2.position.set(Rw.x,Rw.y,zc); dr.add(rs2); dr.add(chainLoop(c1,0.0335,Rw,r2,zc,Math.round((2*c1.distanceTo(Rw)+Math.PI*(r2+0.0335))/0.0127),m.chain));
  const cg=beam(V(c1.x-0.1,c1.y+0.065),V(Rw.x+0.02,Rw.y+r2+0.03),0.02,0.03,m.black); cg.position.z=zc; dr.add(cg); piece("drive",dr);
  /* rear suspension */
  const rs=grp(), piv=q(-0.115,0.42), SA=S.alu?m.alu:m.frame;
  [-1,1].forEach(s=>{ const b=beam(piv,Rw,0.042,0.022,SA); b.position.z=s*Math.max(0.08,Tr+0.018); rs.add(b); const a=box(0.03,0.025,0.03,m.alu); a.position.set(rx+0.015,Rr,s*Math.max(0.08,Tr+0.018)); rs.add(a); }); rs.add(tube(q(-0.17,0.415,-0.08),q(-0.17,0.415,0.08),0.015,SA)); rs.add(cyl(0.014,0.2,m.steel,piv.x,piv.y,0,"z"));
  const spr=S.spring?M(S.spring,{m:0.3,r:0.35}):m.spring;
  if(S.twinShock) [-1,1].forEach(s=>rs.add(shockAbs(V(rx+0.06,Rr+0.04,s*0.115),V(rx+0.2,ty-0.02,s*0.105),m.dark,spr,0.027))); else rs.add(shockAbs(q(-0.22,0.42),S.low?q(-0.14,0.62):q(-0.13,0.73),m.alu,spr,0.03));
  piece("rearsusp",rs);
  /* intake, fuel, ignition, battery */
  const it=grp(), by=S.low?-0.08:0; it.add(prof([[-0.21,0.79+by],[-0.44,0.79+by],[-0.44,0.66+by],[-0.33,0.61+by],[-0.22,0.63+by]],0.15,m.black,{bev:0.015}));
  const port=cw(-0.072,0.16), cP=V(port.x-0.07,port.y-0.01); it.add(tube(V(-0.22,0.73+by),cP.clone().add(V(-0.03,0)),0.024,m.rubber)); it.add(tube(cP.clone().add(V(0.035,0)),port,0.02,m.dark)); core("intake",it);
  const fu=grp(); fu.add(cyl(0.031,0.07,m.alu,cP.x,cP.y,0,"x")); if(model.carb!==false) fu.add(cyl(0.027,0.035,m.alu,cP.x,cP.y-0.04,0)); else fu.add(cyl(0.009,0.05,m.black,cP.x+0.02,cP.y+0.045,0)); fu.add(path([V(0.02,S.low?0.7:0.80,-0.05),V(0.03,0.72,-0.05),cP.clone().add(V(0,0.03,-0.02))],0.005,m.rubber)); core("fuel",fu);
  const ig=grp(), pP=cw(0,0.17,-zw/2-0.005); ig.add(cyl(0.009,0.045,m.plug,pP.x,pP.y,pP.z,"z")); ig.add(cyl(0.014,0.05,m.black,pP.x,pP.y,pP.z-0.04,"z")); const coil=box(0.06,0.04,0.045,m.black); coil.position.set(0.18,0.765,-0.03); ig.add(coil); ig.add(path([V(pP.x,pP.y,pP.z-0.06),V(0.18,0.71,-0.1),V(0.18,0.765,-0.05)],0.004,m.black)); core("ignition",ig);
  const el=grp(), bat=box(0.113,0.1,0.07,m.bat); bat.position.set(-0.14,0.69+by,-0.06); el.add(bat); el.add(cyl(0.008,0.016,m.red,-0.11,0.745+by,-0.045)); el.add(cyl(0.008,0.016,m.steel,-0.17,0.745+by,-0.045)); el.add(cyl(0.078,0.03,eng,0.08,0.42,-0.112-ez,"z")); el.add(path([V(-0.14,0.75+by,-0.06),V(0,0.79+by,-0.05),V(0.2,0.8+by*0.5,-0.04)],0.006,m.rubber)); core("electrics",el);
  /* exhaust */
  const ex=grp(), ep=cw(0.072,0.14), pm=S.pipe?M(S.pipe,{m:0.8,r:0.3}):m.steel, [ax,ay,bx2,by2,mr]=S.muf, mz=S.mufz||0.155;
  (S.twin?[-0.06,0.06]:[0]).forEach(z=>ex.add(path([q(ep.x,ep.y,z),q(0.30,0.60,0.05+z*0.5),q(0.295,0.44,0.07+z*0.3),q(0.22,0.31,0.092)],0.017,pm)));
  ex.add(path([q(0.22,0.31,0.092),q(0.02,0.293,0.105)].concat(S.high?[q(-0.15,0.35,0.13)]:[q(-0.12,0.3,0.125)],[V(ax,ay,mz)]),0.0175,pm));
  ex.add(canister(V(ax,ay,mz),V(bx2,by2,mz+0.01),mr*0.85,mr,S.mufc?M(S.mufc,{m:S.mufm!=null?S.mufm:0.9,r:0.25}):m.dark,m.steel));
  if(S.shield){ const a=V(ax,ay,mz).lerp(V(bx2,by2,mz),0.12), b=V(ax,ay,mz).lerp(V(bx2,by2,mz),0.68), h=beam(a,b,mr*1.15,0.01,M(S.shield,{m:0.4,r:0.4})); h.position.z=mz+mr; ex.add(h); }
  piece("exhaust",ex);
  /* controls */
  const ct=grp(), bw=S.bw||0.39, gx=sT.x+S.back, gy=sT.y+S.rise;
  [-1,1].forEach(s=>{ ct.add(path([V(sT.x,sT.y+0.03,s*0.05),V(sT.x,sT.y+0.03+S.rise*0.3,s*0.13),V(gx+0.02,gy-0.005,s*(bw-0.12)),V(gx,gy,s*(bw+0.02))],0.011,S.barc?M(S.barc,{m:0.8,r:0.25}):m.dark)); ct.add(cyl(0.017,0.11,m.rubber,gx+0.004,gy,s*(bw-0.035),"z"));
    const sw=prof([[-0.02,-0.018],[0.02,-0.018],[0.02,0.02],[-0.02,0.02]],0.045,m.black,{bev:0.004}); sw.position.set(gx+0.008,gy,s*(bw-0.115)); ct.add(sw);
    if(s>0) ct.add(path([V(gx+0.02,gy,s*(bw-0.12)),V(gx+0.065,gy,s*(bw-0.08)),V(gx+0.075,gy-0.005,s*(bw+0.01))],0.006,m.alu));
    ct.add(tube(V(gx+0.02,gy+0.01,s*(bw-0.14)),V(gx-0.02,gy+0.17,s*(bw-0.07)),0.0048,m.black)); const mr2=mesh(new THREE.SphereGeometry(1,18,12),m.black); mr2.scale.set(0.012,S.roundMirror?0.05:0.036,S.roundMirror?0.05:0.065); mr2.position.set(gx-0.022,gy+0.2,s*(bw-0.05)); ct.add(mr2); const gl=mesh(new THREE.SphereGeometry(1,16,10),m.chrome); gl.scale.set(0.004,S.roundMirror?0.043:0.029,S.roundMirror?0.043:0.056); gl.position.set(gx-0.032,gy+0.2,s*(bw-0.05)); ct.add(gl); });
  const st=cyl(0.011,0.012,M(0xd62a1e,{r:0.4,e:0xd62a1e,ei:0.2}),gx-0.016,gy+0.012,bw-0.115,"x"); ct.add(st);
  const cl0=cyl(0.045,0.035,m.black,sT.x+0.035,sT.y+0.07,0); cl0.rotation.z=0.95; ct.add(cl0); const face=cyl(0.038,0.003,m.gauge,sT.x+0.02,sT.y+0.081,0); face.rotation.z=0.95; ct.add(face);
  ct.add(path([V(gx+0.01,gy-0.01,bw-0.13),V(sT.x+0.03,sT.y-0.03,0.1),q(0.2,0.8,0.05)],0.004,m.black)); piece("controls",ct);
  /* body and lights */
  const b={V,M,X,m,F,Rw,U,Lc,sT,on,q,piece,p:model.paint, gx,gy,bw,
    L:(id,secs,c,ex,o)=>{ const g=loft(secs,typeof c==="number"||typeof c==="string"?X(c):c,o); if(o&&o.shell) g.userData.shell=true; return piece(id,g,ex); },
    P:(pts,dp,z,c,ex,o)=>[-1,1].forEach(s=>{ const g=prof(pts,dp,typeof c==="number"||typeof c==="string"?X(c):c,Object.assign({smooth:40,bev:Math.min(0.008,dp*0.35)},o)); g.position.z=s*z; piece("body",g,[ex[0],ex[1],s*ex[2]]); }),
    fend:(R,a0,a1,w,c)=>piece("body",fender(F,R,a0,a1,w,typeof c==="object"?c:X(c)),[0.3,0.15,0]),
    rack:(x0,x1,y,w,c)=>{ const g=grp(), mt=c||m.dark; [-1,1].forEach(s=>{ g.add(path([V(x0,y-0.01,s*w),V(x1+0.04,y,s*w),V(x1,y,s*w*0.5)],0.008,mt)); g.add(tube(V((x0+x1)/2,y,s*w),V((x0+x1)/2,y-0.06,s*w*0.8),0.007,mt)); }); g.add(tube(V(x1,y,-w*0.5),V(x1,y,w*0.5),0.008,mt)); for(let i=0;i<3;i++){ const x=x0+(x1-x0)*(0.25+i*0.24); g.add(tube(V(x,y,-w),V(x,y,w),0.006,mt)); } piece("body",g,[-0.15,0.4,0]); },
    plate:(x,y,r)=>{ const g=grp(); g.add(at(box(0.01,0.12,0.18,M(0xf4f4f0,{m:0,r:0.6})),x,y,0,r||-0.3)); g.add(tube(V(x+0.01,y+0.05),V(x+0.1,y+0.12),0.012,m.black)); piece("body",g,[-0.3,0,0]); },
    lampRound:(x,y,r,c)=>{ const g=grp(); g.position.set(x,y,0); const sh=mesh(new THREE.SphereGeometry(r,26,18,0,Math.PI*2,0,Math.PI/2),c||m.chrome); sh.rotation.z=Math.PI/2; sh.scale.y=0.9; g.add(sh); g.add(cyl(r*0.93,0.012,m.lamp,0.004,0,0,"x")); const ring=mesh(new THREE.TorusGeometry(r*0.97,0.006,8,36),m.chrome); ring.rotation.y=Math.PI/2; g.add(ring); g.rotation.z=-0.06; piece("lights",g); },
    lamps:(list)=>{ const g=grp(); list.forEach(([x,y,z,w,h,r])=>{ const u=grp(), sh=mesh(new THREE.SphereGeometry(1,22,16),m.black), e=mesh(new THREE.SphereGeometry(1,22,16),m.lamp); sh.scale.set(0.022,h*1.14,w*1.12); e.scale.set(0.02,h*0.9,w*0.9); e.position.x=0.006; u.add(sh); u.add(e); u.position.set(x,y,z); u.rotation.set(0,z?(z>0?-0.45:0.45):0,r||0,"YZX"); g.add(u); }); piece("lights",g); },
    tl:(x,y,w)=>{ const g=grp(); g.add(at(prof([[-0.03,-0.018],[0.03,-0.012],[0.03,0.018],[-0.02,0.016]],w||0.1,m.tail,{bev:0.005}),x,y,0)); piece("lights",g,[-0.3,0.15,0]); },
    ind:(x,y,z0,z1)=>{ const g=grp(); [-1,1].forEach(s=>{ g.add(tube(V(x,y,s*z0),V(x,y,s*z1),0.005,m.black)); const i=mesh(new THREE.SphereGeometry(0.017,12,8),m.amber); i.scale.set(1.4,0.9,1); i.position.set(x,y,s*(z1+0.008)); g.add(i); }); piece("lights",g,[x>0?0.3:-0.3,0.15,0]); },
    screen:(secs)=>piece("body",loft(secs,M(0xbfd6e6,{m:0,r:0.05,t:0.38}),{n:3.5}),[0.3,0.2,0]),
    box:(x,y,w,h,dz,c)=>piece("body",at(prof([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2*0.6],[w/2-0.03,h/2],[-w/2+0.03,h/2],[-w/2,h/2*0.6]],dz,c,{bev:0.02}),x,y,0),[-0.15,0.42,0]),
    cap:(x,y,r)=>{ const c=cyl(0.028,0.012,m.chrome,x,y,0); c.rotation.z=r||0; piece("fuel",c,[0,0.5,0]); }};
  S.body(b);
  piece("lights",cyl(0.03,0.016,m.black,Lc.x-0.02,Lc.y-0.07,0.03,"x"));
  k.anchor=Object.assign({wheels:V(fx+Rf*0.6,Rf*1.72),brakes:V(fx,Rf,bz),controls:V(gx,gy+0.02,bw-0.06),clutch:V(gx+0.06,gy,-bw+0.02),oil:q(-0.035,0.37,0.13),drive:V((c1.x+Rw.x)/2,(c1.y+Rw.y)/2+0.05,zc),exhaust:V(bx2,by2,mz+mr),frame:q(-0.11,0.2,-0.17),engine:q(0.05,0.47,0.12)},S.anchor||{});
  return finish(k);
}

/* ───────────── The geared bikes, one by one ───────────── */
const sideBox=(b,x,y,w,h)=>[-1,1].forEach(s=>{ const g=prof([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],0.16,b.m.black,{bev:0.018}); g.position.set(x,y,s*0.27); b.piece("body",g,[-0.15,0.15,s*0.35]);
  const t=box(w*0.9,0.012,0.165,b.m.steel); t.position.set(x,y+h*0.22,s*0.27); b.piece("body",t,[-0.15,0.15,s*0.35]); });
const guards=(b,c)=>[-1,1].forEach(s=>{ const g=loft([[b.gx+0.09,b.gy-0.045,0.012,0.03,0],[b.gx+0.095,b.gy,0.014,0.085,0],[b.gx+0.08,b.gy+0.045,0.01,0.05,0]],c,{n:3}); g.position.z=s*(b.bw-0.03); b.piece("controls",g,[0.1,0.1,s*0.1]); });
const MOTO = {
xr150:{wb:1.36,Rf:0.332,Tf:0.045,Rr:0.318,Tr:0.054,rake:27,U:0.72,o:[0,0],rise:0.1,back:-0.07,tail:[-0.72,0.81],muf:[-0.3,0.52,-0.78,0.72,0.052],mufz:0.135,high:true,spoke:true,knobs:true,disc:0.12,alu:true,roundMirror:true,gaiter:true,fork:"#aab0b5",shield:"#1c1e21",spring:"#c9ced2",bw:0.4,
 body(b){ const p=b.p, dark=p==="#15171a", a=dark?"#d8371a":"#17191c";
  b.L("fuel",[[-0.12,0.835,0.03,0.06],[0,0.872,0.066,0.1],[0.12,0.905,0.084,0.125],[0.23,0.925,0.078,0.11],[0.31,0.92,0.04,0.07]],p,[0,0.42,0],{shell:1}); b.cap(0.16,0.992,0.12);
  b.L("body",[[-0.66,0.862,0.018,0.085],[-0.5,0.862,0.034,0.112],[-0.25,0.85,0.044,0.11],[-0.05,0.87,0.042,0.08],[0.06,0.925,0.022,0.055]],b.m.seat,[0,0.42,0]);
  b.P([[0.34,0.93],[0.40,0.80],[0.33,0.66],[0.22,0.66],[0.10,0.78],[0.06,0.88],[0.2,0.95]],0.02,0.128,p,[0.05,0.2,0.3]);
  b.P([[0.345,0.9],[0.385,0.8],[0.33,0.69],[0.28,0.72],[0.31,0.8],[0.2,0.87]],0.012,0.141,a,[0.05,0.2,0.34],{smooth:0});
  b.P([[-0.08,0.83],[-0.1,0.66],[-0.22,0.6],[-0.42,0.69],[-0.72,0.80],[-0.7,0.845],[-0.4,0.84]],0.02,0.098,p,[-0.05,0.2,0.28]);
  b.L("body",[[-0.98,0.795,0.008,0.06],[-0.8,0.83,0.014,0.085],[-0.55,0.835,0.022,0.085]],p,[-0.15,0.35,0]);
  b.L("body",[[0.36,0.775,0.02,0.055],[0.52,0.79,0.018,0.085],[0.75,0.765,0.013,0.085],[0.93,0.715,0.008,0.06],[1.01,0.685,0.005,0.03]],p,[0.3,0.2,0]);
  b.L("body",[[0.455,0.815,0.03,0.07],[0.475,0.92,0.045,0.105],[0.435,1.03,0.035,0.095],[0.39,1.09,0.012,0.06]],p,[0.3,0.2,0]);
  b.lamps([[0.508,0.91,0,0.078,0.062,0.15]]); b.ind(0.40,0.89,0.08,0.17); b.ind(-0.86,0.77,0.05,0.13); b.tl(-0.93,0.83); b.plate(-0.96,0.66); b.rack(-0.5,-0.88,0.885,0.11); },
 anchor:{lights:[0.54,0.91,0],fuel:[0.15,0.99,0],body:[-0.4,0.9,0]}},
crf150:{wb:1.375,Rf:0.348,Tf:0.042,Rr:0.332,Tr:0.054,rake:27.5,U:0.76,o:[0.01,0.02],rise:0.09,back:-0.07,tail:[-0.74,0.87],muf:[-0.32,0.56,-0.78,0.74,0.052],mufz:0.135,high:true,spoke:true,knobs:true,rim:"#1d1f22",disc:0.12,usd:true,fork:"#c9962c",blackEngine:true,spring:"#c4161c",bw:0.41,
 body(b){ const r="#cf1a1f",w=b.m.white;
  b.L("fuel",[[-0.1,0.885,0.025,0.05],[0.03,0.92,0.05,0.085],[0.16,0.95,0.065,0.1],[0.29,0.965,0.035,0.06]],"#1d1f22",[0,0.42,0],{shell:1}); b.cap(0.17,1.018,0.12);
  b.L("body",[[-0.82,0.93,0.012,0.06],[-0.55,0.925,0.028,0.09],[-0.25,0.915,0.034,0.095],[0,0.94,0.034,0.07],[0.13,0.985,0.018,0.05]],r,[0,0.42,0]);
  b.P([[0.36,0.97],[0.46,0.86],[0.36,0.70],[0.24,0.74],[0.13,0.83],[0.04,0.93],[0.2,0.99]],0.02,0.125,r,[0.05,0.2,0.3],{smooth:0});
  b.P([[0.4,0.91],[0.43,0.86],[0.33,0.73],[0.27,0.77],[0.33,0.85],[0.15,0.92]],0.012,0.138,w,[0.05,0.2,0.34],{smooth:0});
  b.P([[-0.1,0.89],[-0.12,0.72],[-0.26,0.68],[-0.5,0.8],[-0.78,0.9],[-0.4,0.9]],0.02,0.092,w,[-0.05,0.2,0.28],{smooth:0});
  b.L("body",[[-1.02,0.90,0.007,0.04],[-0.82,0.91,0.012,0.075],[-0.6,0.90,0.018,0.08]],r,[-0.15,0.35,0]);
  b.L("body",[[0.36,0.805,0.018,0.05],[0.52,0.825,0.018,0.08],[0.78,0.8,0.012,0.08],[0.98,0.745,0.007,0.05],[1.06,0.715,0.004,0.025]],r,[0.3,0.2,0]);
  b.P([[0.6,0.66],[0.66,0.45],[0.72,0.33],[0.66,0.34],[0.58,0.5]],0.012,0.118,r,[0.3,0.1,0.2]);
  b.L("body",[[0.47,0.86,0.025,0.07],[0.49,0.95,0.04,0.1],[0.455,1.05,0.03,0.095],[0.41,1.12,0.01,0.06]],w,[0.3,0.2,0]);
  b.lamps([[0.522,0.935,0,0.07,0.05,0.15]]); b.ind(0.42,0.92,0.08,0.16); b.ind(-0.88,0.86,0.05,0.12); b.tl(-0.95,0.885,0.07); b.plate(-0.98,0.74); },
 anchor:{lights:[0.555,0.935,0],fuel:[0.17,1.02,0],body:[-0.4,0.95,0]}},
wr155:{wb:1.43,Rf:0.352,Tf:0.042,Rr:0.335,Tr:0.055,rake:27.5,U:0.77,o:[0.02,0.03],rise:0.09,back:-0.07,tail:[-0.74,0.88],muf:[-0.34,0.57,-0.8,0.75,0.052],mufz:0.135,high:true,spoke:true,knobs:true,disc:0.12,fork:"#1f2226",spring:"#2a2e33",bw:0.41,
 body(b){ const k="#17191c",c="#1f7fc4";
  b.L("fuel",[[-0.08,0.90,0.025,0.05],[0.05,0.935,0.055,0.09],[0.18,0.965,0.068,0.105],[0.31,0.975,0.035,0.06]],k,[0,0.42,0],{shell:1}); b.cap(0.18,1.035,0.12);
  b.L("body",[[-0.82,0.945,0.012,0.06],[-0.55,0.94,0.028,0.09],[-0.25,0.93,0.034,0.1],[0,0.955,0.034,0.07],[0.13,1.0,0.018,0.05]],b.m.seat,[0,0.42,0]);
  b.P([[0.38,0.98],[0.47,0.86],[0.37,0.71],[0.25,0.75],[0.14,0.84],[0.05,0.945],[0.22,1.0]],0.02,0.128,k,[0.05,0.2,0.3],{smooth:0});
  b.P([[0.41,0.93],[0.44,0.87],[0.35,0.77],[0.31,0.81],[0.1,0.9],[0.24,0.93]],0.012,0.141,c,[0.05,0.2,0.34],{smooth:0});
  b.P([[-0.1,0.9],[-0.12,0.74],[-0.26,0.7],[-0.5,0.82],[-0.78,0.92],[-0.4,0.92]],0.02,0.092,k,[-0.05,0.2,0.28],{smooth:0});
  b.P([[-0.36,0.86],[-0.5,0.85],[-0.76,0.915],[-0.45,0.9]],0.01,0.104,c,[-0.05,0.2,0.3],{smooth:0});
  b.L("body",[[-1.02,0.915,0.007,0.04],[-0.82,0.925,0.012,0.075],[-0.6,0.915,0.018,0.08]],k,[-0.15,0.35,0]);
  b.L("body",[[0.38,0.82,0.018,0.05],[0.55,0.84,0.018,0.08],[0.82,0.815,0.012,0.08],[1.02,0.76,0.007,0.05],[1.1,0.73,0.004,0.025]],k,[0.3,0.2,0]);
  b.P([[0.66,0.64],[0.71,0.45],[0.75,0.34],[0.69,0.35],[0.63,0.52]],0.012,0.118,c,[0.3,0.1,0.2]);
  b.L("body",[[0.49,0.87,0.025,0.07],[0.51,0.96,0.04,0.095],[0.475,1.06,0.028,0.09],[0.43,1.14,0.01,0.06]],k,[0.3,0.2,0]);
  b.lamps([[0.54,0.945,0,0.065,0.055,0.15]]); b.ind(0.44,0.93,0.08,0.16); b.ind(-0.88,0.875,0.05,0.12); b.tl(-0.95,0.9,0.07); b.plate(-0.98,0.75); },
 anchor:{lights:[0.575,0.945,0],fuel:[0.18,1.03,0],body:[-0.4,0.97,0]}},
cb150x:{wb:1.315,Rf:0.298,Tf:0.05,Rr:0.309,Tr:0.064,rake:25.5,U:0.76,o:[0,-0.04],rise:0.1,back:-0.09,tail:[-0.7,0.83],muf:[-0.27,0.3,-0.7,0.47,0.062],mufz:0.17,cast:5,split:true,rim:"#24262a",lip:"#9a6a2c",disc:0.145,usd:true,fork:"#c9962c",blackEngine:true,cover:"#9a6a3c",spring:"#c4161c",bw:0.4,
 body(b){ const k="#191b1f",s="#a9afb4",o="#d9731f";
  b.L("fuel",[[-0.12,0.80,0.03,0.06],[0,0.85,0.075,0.11],[0.12,0.895,0.095,0.14],[0.25,0.9,0.085,0.13],[0.34,0.88,0.04,0.08]],k,[0,0.42,0],{shell:1,tuck:0.2}); b.cap(0.15,0.992,0.1);
  b.L("body",[[-0.62,0.885,0.02,0.09],[-0.42,0.87,0.035,0.125],[-0.28,0.815,0.04,0.12],[-0.08,0.80,0.035,0.095],[0.02,0.84,0.015,0.06]],b.m.seat,[0,0.42,0]);
  b.P([[0.40,0.95],[0.53,0.86],[0.47,0.72],[0.34,0.60],[0.24,0.62],[0.12,0.74],[0.1,0.86],[0.25,0.93]],0.026,0.148,k,[0.05,0.2,0.3]);
  b.P([[0.42,0.9],[0.47,0.83],[0.36,0.7],[0.31,0.74],[0.34,0.82],[0.22,0.89]],0.012,0.166,s,[0.05,0.2,0.34],{smooth:0});
  b.P([[0.2,0.905],[0.43,0.925],[0.47,0.88],[0.42,0.905]],0.01,0.164,o,[0.05,0.2,0.36],{smooth:0});
  b.L("body",[[-0.82,0.87,0.015,0.05],[-0.6,0.835,0.04,0.09],[-0.35,0.775,0.05,0.105],[-0.12,0.74,0.04,0.09]],k,[-0.1,0.3,0]);
  b.L("body",[[0.42,0.80,0.04,0.09],[0.52,0.875,0.06,0.125],[0.50,0.97,0.045,0.12],[0.42,1.04,0.02,0.08]],k,[0.3,0.2,0]);
  b.screen([[0.47,1.02,0.005,0.1],[0.42,1.12,0.005,0.12],[0.35,1.22,0.004,0.09]]);
  b.P([[0.27,0.4],[0.36,0.36],[0.28,0.24],[0.02,0.215],[-0.06,0.26],[0.08,0.3]],0.02,0.118,s,[0.1,-0.12,0.25]);
  b.fend(b.F.y+0.03,0.75,2.75,0.07,k);
  [-1,1].forEach(z=>b.piece("body",path([V(0.31,0.66,z*0.12),V(0.37,0.58,z*0.22),V(0.31,0.36,z*0.22),V(0.16,0.24,z*0.14)],0.012,b.m.black),[0.1,0,z*0.3]));
  b.lamps([[0.575,0.885,0.055,0.045,0.03,0.1],[0.575,0.885,-0.055,0.045,0.03,0.1]]); b.ind(0.47,0.78,0.13,0.19); b.ind(-0.82,0.76,0.04,0.12); b.tl(-0.84,0.865,0.07); b.plate(-0.9,0.63); b.rack(-0.5,-0.9,0.93,0.12); },
 anchor:{lights:[0.61,0.89,0.05],fuel:[0.15,1,0],body:[-0.42,0.91,0]}},
versys:{wb:1.45,Rf:0.334,Tf:0.05,Rr:0.322,Tr:0.065,rake:24.3,U:0.74,o:[0.03,-0.03],rise:0.11,back:-0.1,tail:[-0.74,0.83],muf:[-0.3,0.3,-0.75,0.47,0.06],mufz:0.175,spoke:true,disc:0.145,twin:true,blackEngine:true,fork:"#24262a",mufc:"#8d959c",spring:"#2a2e33",bw:0.42,
 body(b){ const k="#1b1d20",g="#3a3e44";
  b.L("fuel",[[-0.12,0.82,0.03,0.07],[0,0.87,0.08,0.12],[0.14,0.925,0.1,0.155],[0.28,0.93,0.09,0.145],[0.38,0.91,0.045,0.09]],k,[0,0.42,0],{shell:1,tuck:0.2}); b.cap(0.16,1.03,0.1);
  b.L("body",[[-0.66,0.89,0.02,0.1],[-0.45,0.88,0.035,0.135],[-0.3,0.825,0.04,0.13],[-0.08,0.81,0.035,0.105],[0.02,0.85,0.015,0.065]],b.m.seat,[0,0.42,0]);
  b.P([[0.44,0.98],[0.58,0.86],[0.50,0.70],[0.38,0.54],[0.27,0.5],[0.18,0.66],[0.12,0.86],[0.28,0.95]],0.028,0.16,k,[0.05,0.2,0.3]);
  b.P([[0.36,0.8],[0.46,0.72],[0.37,0.57],[0.29,0.56],[0.23,0.7]],0.012,0.18,g,[0.05,0.2,0.34]);
  b.L("body",[[-0.82,0.865,0.015,0.05],[-0.6,0.84,0.04,0.095],[-0.35,0.785,0.055,0.115],[-0.12,0.75,0.045,0.1]],g,[-0.1,0.3,0]);
  b.L("body",[[0.48,0.80,0.04,0.09],[0.57,0.89,0.06,0.13],[0.55,0.99,0.045,0.125],[0.47,1.06,0.02,0.09]],k,[0.3,0.2,0]);
  b.screen([[0.52,1.04,0.005,0.12],[0.46,1.17,0.005,0.15],[0.37,1.33,0.004,0.12]]);
  b.P([[0.3,0.42],[0.36,0.36],[0.28,0.26],[0.04,0.235],[-0.06,0.28],[0.1,0.32]],0.02,0.14,k,[0.1,-0.12,0.25]);
  b.fend(b.F.y+0.03,0.75,2.75,0.075,k); guards(b,b.m.black);
  b.lamps([[0.632,0.9,0.05,0.055,0.045,0.1],[0.632,0.9,-0.05,0.055,0.045,0.1]]); b.ind(0.5,0.78,0.14,0.2); b.ind(-0.82,0.76,0.04,0.12); b.tl(-0.84,0.86,0.08); b.plate(-0.92,0.63); b.rack(-0.5,-0.95,0.93,0.13);
  b.box(-0.76,1.07,0.36,0.25,0.4,b.m.black); sideBox(b,-0.62,0.66,0.38,0.28); },
 anchor:{lights:[0.67,0.9,0.05],fuel:[0.16,1.03,0],body:[-0.4,0.92,0]}},
gsx:{wb:1.3,Rf:0.292,Tf:0.048,Rr:0.304,Tr:0.064,rake:25.5,U:0.69,o:[0,-0.06],rise:0.07,back:-0.07,tail:[-0.68,0.83],muf:[-0.27,0.28,-0.68,0.46,0.06],mufz:0.17,cast:5,split:true,rim:"#1d1f22",disc:0.14,blackEngine:true,fork:"#24262a",spring:"#2a2e33",bw:0.38,
 body(b){ const k="#191b1f",w="#e9ebea",y="#c8dc1e";
  b.L("fuel",[[-0.12,0.77,0.03,0.06],[0,0.82,0.075,0.115],[0.12,0.865,0.095,0.15],[0.25,0.87,0.08,0.14],[0.34,0.85,0.035,0.08]],k,[0,0.42,0],{shell:1,tuck:0.2}); b.cap(0.14,0.962,0.1);
  b.L("body",[[-0.66,0.885,0.018,0.07],[-0.45,0.855,0.03,0.11],[-0.28,0.79,0.036,0.12],[-0.08,0.77,0.032,0.095],[0.01,0.8,0.015,0.06]],b.m.seat,[0,0.42,0]);
  b.P([[0.36,0.91],[0.47,0.80],[0.40,0.66],[0.30,0.63],[0.2,0.74],[0.08,0.84],[0.24,0.9]],0.026,0.146,w,[0.05,0.2,0.3]);
  b.L("body",[[-0.80,0.88,0.015,0.045],[-0.62,0.84,0.035,0.085],[-0.35,0.75,0.045,0.1],[-0.12,0.70,0.04,0.085]],k,[-0.1,0.3,0]);
  b.P([[-0.8,0.895],[-0.62,0.885],[-0.42,0.8],[-0.6,0.835]],0.012,0.088,y,[-0.1,0.3,0.15],{smooth:0});
  b.L("body",[[0.40,0.76,0.035,0.08],[0.475,0.83,0.05,0.1],[0.45,0.93,0.035,0.095],[0.38,0.99,0.012,0.06]],k,[0.3,0.2,0]);
  b.L("body",[[0.47,0.9,0.012,0.08],[0.435,0.965,0.012,0.085],[0.38,1.01,0.008,0.06]],w,[0.33,0.25,0]);
  b.P([[0.31,0.38],[0.37,0.33],[0.28,0.2],[-0.02,0.185],[-0.1,0.23],[0.06,0.27]],0.02,0.11,y,[0.1,-0.12,0.25],{smooth:0});
  b.L("body",[[-0.06,0.2,0.012,0.1],[0.1,0.195,0.014,0.11],[0.28,0.215,0.014,0.1]],y,[0.05,-0.2,0]);
  b.fend(b.F.y+0.03,0.8,2.75,0.07,k);
  b.lamps([[0.515,0.835,0,0.075,0.05,0.15]]); b.ind(0.40,0.79,0.1,0.17); b.ind(-0.8,0.79,0.04,0.12); b.tl(-0.83,0.885,0.06); b.plate(-0.88,0.65); },
 anchor:{lights:[0.55,0.835,0],fuel:[0.14,0.97,0],body:[-0.4,0.88,0]}},
gd110:{wb:1.26,Rf:0.302,Tf:0.037,Rr:0.306,Tr:0.041,rake:26.5,U:0.68,o:[0.01,-0.07],rise:0.11,back:-0.11,tail:[-0.7,0.74],muf:[-0.22,0.22,-0.72,0.31,0.045],mufz:0.15,spoke:true,twinShock:true,fork:"#b4babf",pipe:"#d9dee2",mufc:"#d9dee2",barc:"#d9dee2",spring:"#d9dee2",bw:0.38,
 body(b){ const k="#15171a";
  b.L("fuel",[[-0.12,0.78,0.035,0.06],[0,0.815,0.07,0.105],[0.13,0.84,0.088,0.125],[0.25,0.845,0.075,0.11],[0.32,0.835,0.035,0.06]],k,[0,0.42,0],{shell:1,n:2.4}); b.cap(0.15,0.928,0.08);
  const st=grp(); st.add(loft([[-0.70,0.80,0.026,0.1],[-0.5,0.795,0.04,0.125],[-0.25,0.78,0.042,0.125],[-0.05,0.79,0.04,0.095],[0.0,0.8,0.02,0.06]],b.m.seat)); for(let i=0;i<7;i++) st.add(at(box(0.008,0.008,0.2,b.m.black),-0.6+i*0.075,0.838-Math.abs(i-2)*0.003,0)); b.piece("body",st,[0,0.42,0]);
  b.P([[-0.06,0.75],[-0.05,0.62],[-0.2,0.57],[-0.34,0.63],[-0.36,0.74]],0.02,0.095,k,[-0.05,0.2,0.28]);
  b.L("body",[[-0.86,0.745,0.02,0.07],[-0.62,0.75,0.034,0.095],[-0.3,0.735,0.03,0.095]],k,[-0.1,0.3,0]);
  b.fend(b.F.y+0.035,0.62,2.95,0.062,k); b.piece("body",fender(b.Rw,b.Rw.y+0.04,0.6,2.9,0.07,b.X(k)),[-0.3,0.15,0]);
  [-1,1].forEach(s=>{ const g=grp(); g.add(prof([[-0.14,-0.1],[0.14,-0.1],[0.15,0.08],[-0.15,0.08]],0.09,b.X("#1d1b1a"),{bev:0.016})); g.add(prof([[-0.155,0],[0.155,0],[0.16,0.1],[-0.16,0.1]],0.1,b.X("#25211f"),{bev:0.012})); [-0.07,0.07].forEach(x=>{ g.add(at(box(0.022,0.1,0.006,b.m.black),x,-0.01,s*0.052)); g.add(at(box(0.026,0.022,0.008,b.m.chrome),x,-0.03,s*0.056)); }); g.position.set(-0.52,0.63,s*0.2); b.piece("body",g,[-0.1,0.1,s*0.35]); });
  b.lampRound(b.Lc.x+0.13,b.Lc.y+0.05,0.083); b.ind(0.44,0.77,0.09,0.16); b.ind(-0.8,0.7,0.06,0.14); b.tl(-0.87,0.76,0.11); b.plate(-0.91,0.6); b.rack(-0.5,-0.9,0.845,0.12,b.m.chrome); },
 anchor:{fuel:[0.15,0.935,0],body:[-0.3,0.83,0],lights:[0.6,0.76,0]}},
en125:{wb:1.275,Rf:0.302,Tf:0.04,Rr:0.306,Tr:0.046,rake:26.5,U:0.69,o:[0.01,-0.06],rise:0.11,back:-0.1,tail:[-0.7,0.76],muf:[-0.22,0.23,-0.74,0.32,0.046],mufz:0.15,cast:5,rim:"#1d1f22",lip:"#b9c0c6",disc:0.13,twinShock:true,fork:"#b4babf",pipe:"#d9dee2",mufc:"#d9dee2",barc:"#d9dee2",spring:"#d9dee2",bw:0.38,
 body(b){ const r="#c4161c",k="#17191c";
  b.L("fuel",[[-0.13,0.79,0.035,0.06],[0,0.83,0.07,0.11],[0.13,0.86,0.09,0.135],[0.25,0.86,0.078,0.12],[0.33,0.845,0.035,0.065]],r,[0,0.42,0],{shell:1}); b.cap(0.15,0.95,0.08);
  b.L("body",[[-0.72,0.855,0.022,0.095],[-0.52,0.835,0.038,0.125],[-0.28,0.785,0.04,0.125],[-0.07,0.79,0.036,0.095],[0.0,0.81,0.02,0.06]],b.m.seat,[0,0.42,0]);
  b.P([[-0.05,0.76],[-0.04,0.62],[-0.2,0.57],[-0.36,0.64],[-0.38,0.74]],0.02,0.097,k,[-0.05,0.2,0.28]);
  b.L("body",[[-0.92,0.835,0.02,0.06],[-0.7,0.795,0.045,0.1],[-0.35,0.74,0.04,0.1]],r,[-0.1,0.3,0]);
  b.fend(b.F.y+0.035,0.65,2.8,0.065,r); b.piece("body",fender(b.Rw,b.Rw.y+0.045,0.9,2.8,0.07,b.X(k)),[-0.3,0.15,0]);
  b.lampRound(b.Lc.x+0.13,b.Lc.y+0.05,0.083,b.m.black); b.ind(0.44,0.78,0.09,0.16); b.ind(-0.84,0.75,0.06,0.14); b.tl(-0.94,0.825,0.1); b.plate(-0.94,0.63); b.rack(-0.5,-0.88,0.9,0.12,b.m.alu); },
 anchor:{fuel:[0.15,0.955,0],body:[-0.4,0.87,0],lights:[0.6,0.77,0]}},
cb125:{wb:1.28,Rf:0.297,Tf:0.042,Rr:0.305,Tr:0.05,rake:26,U:0.69,o:[0.01,-0.06],rise:0.09,back:-0.09,tail:[-0.68,0.79],muf:[-0.26,0.25,-0.7,0.38,0.052],mufz:0.16,cast:5,split:true,rim:"#1d1f22",disc:0.13,cal:"#c9962c",twinShock:true,blackEngine:true,spring:"#c4161c",mufc:"#9da4aa",bw:0.38,
 body(b){ const k="#15171a";
  b.L("fuel",[[-0.13,0.785,0.03,0.06],[0,0.83,0.072,0.115],[0.12,0.865,0.09,0.145],[0.25,0.865,0.078,0.13],[0.33,0.85,0.035,0.075]],k,[0,0.42,0],{shell:1,tuck:0.15}); b.cap(0.14,0.958,0.1);
  b.L("body",[[-0.68,0.865,0.022,0.09],[-0.48,0.845,0.035,0.12],[-0.28,0.79,0.04,0.12],[-0.07,0.785,0.035,0.095],[0.0,0.81,0.018,0.06]],b.m.seat,[0,0.42,0]);
  b.P([[0.35,0.88],[0.42,0.78],[0.35,0.66],[0.26,0.67],[0.15,0.77],[0.2,0.86]],0.022,0.138,k,[0.05,0.2,0.3]);
  b.P([[-0.05,0.75],[-0.05,0.62],[-0.2,0.57],[-0.36,0.65],[-0.4,0.75]],0.02,0.097,b.m.black,[-0.05,0.2,0.28]);
  b.L("body",[[-0.88,0.85,0.016,0.05],[-0.65,0.81,0.045,0.095],[-0.35,0.745,0.045,0.1]],k,[-0.1,0.3,0]);
  b.fend(b.F.y+0.035,0.7,2.8,0.07,k); b.piece("body",fender(b.Rw,b.Rw.y+0.045,0.9,2.7,0.07,b.m.black),[-0.3,0.15,0]);
  b.L("body",[[0.42,0.76,0.035,0.08],[0.49,0.83,0.05,0.1],[0.465,0.93,0.035,0.1],[0.39,0.99,0.012,0.07]],k,[0.3,0.2,0]);
  b.lamps([[0.528,0.83,0,0.078,0.06,0.15]]); b.ind(0.42,0.79,0.1,0.17); b.ind(-0.82,0.77,0.06,0.14); b.tl(-0.9,0.845,0.08); b.plate(-0.92,0.63); b.rack(-0.5,-0.98,0.91,0.12,b.m.alu); },
 anchor:{lights:[0.565,0.83,0],fuel:[0.14,0.965,0],body:[-0.4,0.88,0]}},
winner:{wb:1.278,Rf:0.283,Tf:0.045,Rr:0.298,Tr:0.06,rake:26,U:0.68,o:[0.02,-0.09],low:true,rise:0.07,back:-0.06,tail:[-0.66,0.72],muf:[-0.24,0.24,-0.66,0.4,0.055],mufz:0.165,cast:5,split:true,rim:"#1d1f22",disc:0.125,cal:"#c9962c",blackEngine:true,fork:"#24262a",spring:"#c4161c",bw:0.36,
 body(b){ const p=b.p,k="#1b1d21",w="#e4e7ea";
  b.L("fuel",[[-0.56,0.69,0.04,0.075],[-0.42,0.67,0.06,0.085],[-0.28,0.65,0.05,0.075]],"#6c7378",[0,0.4,0],{n:4}); b.piece("fuel",cyl(0.026,0.014,b.m.black,-0.42,0.735,0),[0,0.45,0]);
  b.L("body",[[-0.72,0.83,0.02,0.08],[-0.52,0.81,0.036,0.12],[-0.3,0.775,0.04,0.125],[-0.12,0.765,0.034,0.09],[-0.05,0.765,0.018,0.05]],b.m.seat,[0,0.45,0]);
  b.L("body",[[-0.12,0.71,0.05,0.07],[0.02,0.68,0.055,0.065],[0.16,0.71,0.06,0.07],[0.28,0.80,0.05,0.09]],k,[0,0.32,0]);
  b.P([[0.37,0.94],[0.50,0.80],[0.44,0.64],[0.37,0.48],[0.36,0.33],[0.22,0.23],[0.02,0.215],[0.1,0.33],[0.14,0.5],[0.12,0.62],[0.24,0.75]],0.03,0.15,p,[0.1,0.1,0.32]);
  b.P([[0.40,0.66],[0.42,0.60],[0.30,0.42],[0.12,0.27],[0.22,0.44],[0.30,0.58]],0.012,0.17,p==="#c4161c"?w:"#12254f",[0.1,0.1,0.36],{smooth:0});
  b.L("body",[[0.38,0.62,0.04,0.09],[0.5,0.74,0.06,0.12],[0.49,0.87,0.05,0.13],[0.40,0.97,0.025,0.09]],p,[0.3,0.2,0]);
  b.L("body",[[0.41,0.95,0.02,0.07],[0.37,1.04,0.018,0.1],[0.30,1.08,0.012,0.08]],k,[0.25,0.3,0]);
  b.L("body",[[-0.88,0.805,0.016,0.035],[-0.68,0.755,0.05,0.095],[-0.42,0.685,0.08,0.125],[-0.18,0.64,0.085,0.11],[-0.06,0.66,0.05,0.07]],p,[-0.1,0.3,0]);
  b.P([[-0.1,0.66],[-0.12,0.5],[-0.3,0.52],[-0.5,0.62],[-0.4,0.67]],0.02,0.1,k,[-0.05,0.15,0.28]);
  b.fend(b.F.y+0.03,0.6,2.75,0.068,p);
  b.piece("body",path([V(-0.45,0.845,0.1),V(-0.74,0.87,0.08),V(-0.8,0.87,0),V(-0.74,0.87,-0.08),V(-0.45,0.845,-0.1)],0.01,b.m.alu),[-0.12,0.42,0]);
  b.lamps([[0.55,0.79,0.065,0.055,0.026,0.2],[0.55,0.79,-0.065,0.055,0.026,0.2]]); b.ind(0.46,0.69,0.12,0.16); b.ind(-0.82,0.71,0.04,0.12); b.tl(-0.87,0.8,0.06); b.plate(-0.88,0.6); },
 anchor:{lights:[0.575,0.805,0.06],fuel:[-0.42,0.74,0],body:[-0.42,0.85,0]}}
};

/* ───────────── The automatics ───────────── */
function buildScooter(model, S){
  const k=kit(model), {piece,m}=k, X=h=>M(h,{m:S.matt?0.1:0.15,r:S.matt?0.6:0.28}), p=model.paint, nvx=S.nvx;
  const fx=S.wb/2, rx=-fx, {Rf,Tf,Rr,Tr}=S, rk=26*Math.PI/180, d=V(-Math.sin(rk),Math.cos(rk)), back=V(-Math.cos(rk),-Math.sin(rk));
  const F=V(fx,Rf), Rw=V(rx,Rr), on=t=>F.clone().addScaledVector(d,t), U=on(0.68), Lc=on(0.42), sT=on(0.78), gy=sT.y+0.04, gx=sT.x-0.04, bw=0.34;
  const B=(secs,c,ex,o)=>piece("body",loft(secs,typeof c==="string"?X(c):c,o),ex);
  const rim=M(S.rim,{m:0.4,r:0.4}), wh=(R,T)=>castWheel(R,T,{tyre:m.tyre,rim:rim,axle:m.steel,n:5,split:nvx});
  const wf=wh(Rf,Tf); wf.position.copy(F); piece("wheels",wf,[0.36,0,0]); const wr=wh(Rr,Tr); wr.position.copy(Rw); piece("wheels",wr,[-0.36,0,0]);
  piece("brakes",discBrake(F,nvx?0.115:0.095,Tf+0.02,2.5,m.steel,m.dark,m.dark),[0.36,0,0.3]);
  const rb=grp(); rb.position.copy(Rw); rb.add(cyl(0.07,0.03,m.cast,0,0,-0.045,"z")); piece("brakes",rb,[-0.3,0,-0.2]);
  const ln=grp(); ln.add(path([V(gx+0.02,gy,0.2),Lc.clone().add(V(0.02,0.1,0.06)),on(0.28).add(V(-0.03,0,0.085)),V(fx-0.06,Rf+0.08,Tf+0.03)],0.004,m.black)); ln.add(path([V(gx+0.02,gy,-0.2),V(0.31,0.85,-0.05),V(0.27,0.6,-0.06),V(0.17,0.22,-0.1),V(-0.3,0.22,-0.16),V(rx+0.05,Rr-0.06,-0.15)],0.004,m.black)); piece("brakes",ln,[0.2,0.1,0]);
  const fk=grp(), fz=Tf+0.035; fk.add(tube(Lc,U,0.022,m.steel)); const tb=box(0.05,0.03,fz*2+0.04,m.black); tb.position.copy(Lc); fk.add(tb); [-1,1].forEach(s=>{ fk.add(tube(Lc.clone().setZ(s*fz),on(0.2).setZ(s*fz),0.014,m.chrome)); fk.add(tube(on(0.24).setZ(s*fz),on(-0.02).setZ(s*fz),0.02,m.cast)); }); piece("forks",fk);
  /* frame */
  const fr=grp(); fr.add(tube(Lc.clone().addScaledVector(d,0.06).addScaledVector(back,0.02),U,0.028,m.frame)); fr.add(path([on(0.56).addScaledVector(back,0.03),V(0.26,0.5),V(0.2,0.24),V(0.1,0.19)],0.024,m.frame));
  [-1,1].forEach(s=>{ const z=s*0.1; fr.add(path([V(0.1,0.19,0),V(0.02,0.18,z),V(-0.14,0.19,z),V(-0.24,0.42,z),V(-0.45,0.58,z),V(-0.74,0.70,z)],0.014,m.frame)); fr.add(tube(V(-0.22,0.2,s*0.07),V(-0.34,0.005,s*0.13),0.011,m.dark)); }); fr.add(tube(V(-0.34,0.005,-0.13),V(-0.34,0.005,0.13),0.011,m.dark)); fr.add(tube(V(-0.05,0.19,-0.12),V(-0.13,0.01,-0.22),0.009,m.dark)); piece("frame",fr);
  /* engine: cylinder lying flat in front of the crankcase */
  const en=grp(); en.add(prof([[-0.36,0.2],[-0.22,0.18],[-0.17,0.24],[-0.18,0.34],[-0.28,0.37],[-0.38,0.33]],0.17,m.alu,{bev:0.02})); en.add(at(box(0.07,0.11,0.12,m.cast),-0.14,0.285,0)); en.add(at(box(0.07,0.125,0.13,m.alu),-0.07,0.285,0)); en.add(at(box(0.03,0.1,0.11,m.dark),-0.02,0.285,0)); piece("engine",en);
  const co=grp();
  if(model.liquid){ co.add(at(box(0.19,0.17,0.03,m.dark),-0.27,0.29,0.125)); for(let i=0;i<9;i++) co.add(at(box(0.17,0.004,0.036,m.steel),-0.27,0.22+i*0.0175,0.127)); co.add(at(prof([[-0.11,-0.1],[0.11,-0.1],[0.11,0.1],[-0.11,0.1]],0.02,m.black,{bev:0.004}),-0.27,0.29,0.1)); co.add(path([V(-0.18,0.35,0.12),V(-0.12,0.37,0.08),V(-0.09,0.345,0.03)],0.01,m.rubber)); co.add(at(box(0.04,0.05,0.03,M(0x2fae7a,{r:0.4})),-0.1,0.42,0.1)); }
  else { for(let i=0;i<5;i++) co.add(at(box(0.005,0.14,0.14,m.alu),-0.165+i*0.015,0.285,0)); co.add(cyl(0.085,0.03,m.black,-0.28,0.28,0.11,"z")); for(let i=0;i<10;i++){ const b=box(0.05,0.006,0.012,m.steel), a=i/10*Math.PI*2; b.position.set(-0.28+Math.cos(a)*0.05,0.28+Math.sin(a)*0.05,0.13); b.rotation.z=a; co.add(b); } }
  piece("cooling",co,[0.1,-0.05,0.35]);
  const oi=grp(); oi.add(prof([[-0.35,0.2],[-0.22,0.185],[-0.19,0.225],[-0.36,0.25]],0.13,m.oil,{bev:0.005})); oi.add(cyl(0.015,0.03,m.cap,-0.33,0.235,0.11,"z")); oi.add(cyl(0.012,0.02,m.steel,-0.28,0.178,0)); piece("oil",oi);
  /* belt drive */
  const zc=-0.135, c1=V(-0.27,0.28), c2=V(rx+0.01,Rr+0.01), dr=grp(); dr.add(cyl(0.062,0.05,m.alu,c1.x,c1.y,zc,"z")); dr.add(cyl(0.068,0.045,m.steel,c2.x,c2.y,zc,"z")); dr.add(chainLoop(c1,0.052,c2,0.058,zc,110,M(0x17181a,{m:0,r:0.9})));
  const cs=prof([[c1.x+0.09,c1.y+0.01],[c1.x+0.03,c1.y+0.1],[c1.x-0.12,c1.y+0.085],[c2.x,c2.y+0.095],[c2.x-0.09,c2.y+0.02],[c2.x-0.04,c2.y-0.08],[c1.x-0.05,c1.y-0.09],[c1.x+0.07,c1.y-0.07]],0.085,M("#2d3136",{m:0.4,r:0.45,t:0.62}),{smooth:44,bev:0.014}); cs.position.z=zc-0.008; dr.add(cs); piece("drive",dr,[0,0,-0.4]);
  const cl=grp(); cl.add(cyl(0.06,0.028,m.cast,c2.x,c2.y,zc-0.055,"z")); cl.add(cyl(0.022,0.034,m.steel,c2.x,c2.y,zc-0.058,"z")); for(let i=0;i<3;i++){ const a=i/3*Math.PI*2; cl.add(cyl(0.011,0.034,m.dark,c2.x+Math.cos(a)*0.04,c2.y+Math.sin(a)*0.04,zc-0.058,"z")); } piece("clutch",cl,[0,0,-0.6]);
  /* intake, fuel, ignition, electrics */
  const it=grp(), ab=prof([[c1.x-0.06,0.40],[c2.x+0.03,0.39],[c2.x-0.02,0.5],[c1.x-0.08,0.5]],0.085,m.black,{bev:0.016}); ab.position.z=-0.15; it.add(ab); it.add(path([V(c1.x-0.1,0.45,-0.11),V(-0.22,0.46,-0.04),V(-0.12,0.42,0),V(-0.08,0.345,0)],0.019,m.rubber)); piece("intake",it,[-0.15,0.15,-0.4]);
  const fu=grp(), tk=M("#6c7378",{m:0.3,r:0.6}); if(nvx){ fu.add(loft([[-0.12,0.33,0.06,0.09],[0.02,0.33,0.085,0.1],[0.16,0.36,0.08,0.085],[0.2,0.42,0.04,0.06]],tk,{n:4})); fu.add(tube(V(0.06,0.4),V(0.06,0.565),0.022,m.black)); fu.add(cyl(0.032,0.02,m.black,0.06,0.585,0)); }
  else { fu.add(loft([[-0.72,0.67,0.04,0.08],[-0.58,0.64,0.065,0.1],[-0.46,0.6,0.05,0.085]],tk,{n:4})); fu.add(cyl(0.028,0.018,m.black,-0.6,0.712,0)); } fu.add(cyl(0.009,0.045,m.black,-0.1,0.375,0)); fu.add(path([nvx?V(-0.08,0.36,0.05):V(-0.46,0.58,0.05),V(-0.1,0.4,0.02)],0.005,m.rubber)); piece("fuel",fu,[0,nvx?0.5:0.42,0]);
  const ig=grp(); ig.add(cyl(0.009,0.04,m.plug,-0.075,0.285,0.085,"z")); ig.add(cyl(0.014,0.045,m.black,-0.075,0.285,0.12,"z")); ig.add(path([V(-0.075,0.285,0.14),V(-0.13,0.36,0.12),V(-0.19,0.4,0.07)],0.004,m.black)); ig.add(at(box(0.05,0.035,0.035,m.black),-0.2,0.42,0.06)); piece("ignition",ig,[0.25,0.1,0.25]);
  const el=grp(), bx=nvx?0.3:-0.29, byy=nvx?0.62:0.6; el.add(at(box(0.07,0.1,0.11,m.bat),bx,byy,0)); el.add(cyl(0.007,0.014,m.red,bx,byy+0.057,0.03)); el.add(cyl(0.007,0.014,m.steel,bx,byy+0.057,-0.03)); el.add(path(nvx?[V(bx,byy+0.05,0),V(0.3,0.75,-0.04),V(0.28,0.85,-0.03)]:[V(bx,byy-0.04,-0.06),V(-0.2,0.3,-0.11),V(-0.1,0.2,-0.11),V(0.14,0.2,-0.08),V(0.24,0.5,-0.05),V(0.28,0.85,-0.03)],0.006,m.rubber)); piece("electrics",el,[0,0.35,-0.1]);
  /* exhaust, rear shock */
  const ex=grp(); ex.add(path([V(-0.07,0.225,0.03),V(-0.09,0.17,0.08),V(-0.25,0.16,0.14),V(-0.36,0.19,0.16)],0.016,m.steel)); ex.add(canister(V(-0.34,0.2,0.165),V(rx-0.2,Rr+0.12,0.175),0.05,nvx?0.066:0.058,m.dark,m.steel)); const hs=beam(V(-0.4,0.245),V(rx-0.1,Rr+0.1),0.075,0.01,nvx?m.black:m.chrome); hs.position.z=0.236; ex.add(hs); piece("exhaust",ex);
  const rs=grp(); (nvx?[-1,1]:[-1]).forEach(s=>rs.add(shockAbs(V(rx-0.02,Rr+0.1,s*0.15),V(rx+0.06,0.64,s*0.13),m.dark,S.spring?M(S.spring,{m:0.4,r:0.3}):m.spring,0.026))); piece("rearsusp",rs,[-0.25,0.15,0]);
  /* controls */
  const ct=grp(); [-1,1].forEach(s=>{ ct.add(path([V(sT.x,gy-0.01,s*0.06),V(gx+0.01,gy,s*0.2),V(gx-0.01,gy,s*(bw+0.02))],0.011,m.steel)); ct.add(cyl(0.017,0.11,m.rubber,gx-0.005,gy,s*(bw-0.035),"z")); ct.add(path([V(gx+0.02,gy,s*0.21),V(gx+0.06,gy,s*0.25),V(gx+0.07,gy-0.005,s*(bw+0.01))],0.006,m.alu)); ct.add(tube(V(gx+0.02,gy+0.02,s*0.17),V(gx-0.03,gy+0.2,s*0.27),0.005,m.black)); const mr=mesh(new THREE.SphereGeometry(1,16,10),m.black); mr.scale.set(0.013,0.04,0.066); mr.position.set(gx-0.035,gy+0.225,s*0.29); ct.add(mr); const gl=mesh(new THREE.SphereGeometry(1,14,8),m.chrome); gl.scale.set(0.004,0.032,0.057); gl.position.set(gx-0.046,gy+0.225,s*0.29); ct.add(gl); });
  const dl=cyl(0.055,0.004,m.gauge,gx+0.035,gy+0.062,0); dl.scale.z=1.3; dl.rotation.z=0.5; ct.add(dl); ct.add(cyl(0.01,0.012,M(0xd62a1e,{r:0.4}),gx-0.012,gy+0.015,0.225,"x")); piece("controls",ct);
  /* body */
  B([[gx-0.01,gy-0.03,0.02,0.1],[gx+0.05,gy+0.005,0.05,0.16],[gx+0.12,gy+0.02,0.045,0.12],[gx+0.17,gy,0.015,0.06]],p,[0.15,0.35,0]);
  if(nvx){
    B([[0.2,0.2,0.03,0.11],[0.27,0.36,0.05,0.15],[0.36,0.55,0.07,0.17],[0.43,0.72,0.075,0.17],[0.4,0.87,0.05,0.13],[0.31,0.95,0.015,0.08]],p,[0.3,0.12,0]);
    B([[0.16,0.24,0.03,0.17],[0.2,0.45,0.04,0.2],[0.27,0.66,0.045,0.2],[0.28,0.84,0.03,0.16]],m.black,[0.14,0.1,0]);
    B([[-0.2,0.5,0.1,0.1],[-0.02,0.47,0.1,0.095],[0.12,0.5,0.095,0.09],[0.24,0.6,0.06,0.1]],m.black,[0,0.3,0]);
    [-1,1].forEach(s=>{ const g=prof([[0.26,0.36],[0.2,0.2],[-0.2,0.17],[-0.3,0.28],[-0.16,0.42],[0.05,0.3]],0.06,X("#1b1d21"),{bev:0.016}); g.position.z=s*0.175; piece("body",g,[0,0,s*0.25]); piece("body",at(box(0.3,0.01,0.07,m.rubber),0.02,0.235,s*0.185),[0,0,s*0.25]); });
    B([[0.43,0.92,0.012,0.08],[0.37,1.0,0.01,0.1],[0.3,1.05,0.006,0.07]],M(0x2b3038,{m:0,r:0.1,t:0.7}),[0.25,0.3,0]);
    B([[-0.9,0.835,0.014,0.035],[-0.7,0.765,0.07,0.11],[-0.44,0.67,0.12,0.15],[-0.2,0.56,0.14,0.145],[-0.05,0.45,0.08,0.12]],p,[-0.12,0.28,0]);
    B([[-0.78,0.865,0.018,0.07],[-0.6,0.855,0.04,0.12],[-0.44,0.81,0.045,0.145],[-0.2,0.765,0.05,0.14],[-0.06,0.72,0.03,0.09]],m.seat,[0,0.45,0]);
    [-1,1].forEach(s=>{ const g=prof([[-0.68,0.82],[-0.36,0.71],[-0.14,0.6],[-0.4,0.7]],0.008,X(S.accent),{bev:0.002}); g.position.z=s*0.148; piece("body",g,[-0.12,0.28,0]); });
  } else {
    B([[0.2,0.2,0.03,0.13],[0.26,0.36,0.045,0.17],[0.35,0.54,0.06,0.19],[0.41,0.7,0.065,0.18],[0.37,0.84,0.05,0.14],[0.3,0.92,0.02,0.08]],p,[0.3,0.12,0]);
    B([[0.15,0.25,0.025,0.17],[0.18,0.45,0.03,0.19],[0.26,0.66,0.035,0.18],[0.27,0.84,0.025,0.13]],m.black,[0.14,0.1,0]);
    B([[-0.2,0.215,0.025,0.14],[0.02,0.21,0.022,0.165],[0.2,0.215,0.022,0.15]],m.black,[0,-0.1,0]);
    B([[-0.88,0.765,0.018,0.05],[-0.68,0.70,0.08,0.115],[-0.44,0.60,0.145,0.15],[-0.26,0.49,0.17,0.155],[-0.15,0.35,0.1,0.14],[-0.13,0.25,0.04,0.13]],p,[-0.12,0.28,0]);
    B([[-0.78,0.805,0.02,0.085],[-0.58,0.795,0.042,0.13],[-0.34,0.755,0.052,0.14],[-0.16,0.71,0.045,0.11],[-0.12,0.69,0.02,0.07]],M(S.seat,{m:0,r:0.7}),[0,0.45,0]);
    piece("body",path([V(-0.5,0.79,0.14),V(-0.8,0.825,0.11),V(-0.88,0.83,0),V(-0.8,0.825,-0.11),V(-0.5,0.79,-0.14)],0.011,m.alu),[-0.12,0.42,0]);
  }
  piece("body",fender(F,Rf+0.028,0.62,2.8,nvx?0.08:0.066,X(p)),[0.32,0.1,0]); piece("body",fender(Rw,Rr+0.035,1.5,2.9,0.06,m.black),[-0.3,0.1,0]);
  piece("body",at(box(0.01,0.12,0.18,M(0xf4f4f0,{m:0,r:0.6})),-0.9,0.6,0,-0.3),[-0.3,0,0]); piece("body",tube(V(-0.89,0.64),V(-0.76,0.71),0.014,m.black),[-0.3,0,0]);
  /* lights */
  const li=grp(), eye=(x,y,z,w0,h)=>{ const u=grp(), sh=mesh(new THREE.SphereGeometry(1,22,16),m.black), e=mesh(new THREE.SphereGeometry(1,22,16),m.lamp); sh.scale.set(0.02,h*1.25,w0*1.14); e.scale.set(0.018,h*0.9,w0*0.9); e.position.x=0.006; u.add(sh); u.add(e); u.position.set(x,y,z); u.rotation.set(0,z?(z>0?-0.6:0.6):0,z?0.5:0.35,"YZX"); li.add(u); };
  if(nvx){ eye(0.492,0.73,0.085,0.062,0.024); eye(0.492,0.73,-0.085,0.062,0.024); } else eye(gx+0.17,gy+0.015,0,0.065,0.034);
  [[nvx?0.46:0.45,0.64,nvx?0.12:0.125],[-0.84,0.72,0.07]].forEach(([x,y,z])=>[-1,1].forEach(s=>{ const i=mesh(new THREE.SphereGeometry(0.02,12,8),m.amber); i.scale.set(1.2,0.8,1.5); i.position.set(x,y,s*z); li.add(i); }));
  li.add(at(prof([[-0.03,-0.025],[0.02,-0.02],[0.03,0.02],[-0.02,0.02]],nvx?0.08:0.1,m.tail,{bev:0.006}),-0.875,nvx?0.8:0.745,0)); li.add(cyl(0.028,0.016,m.black,0.34,0.5,0,"x")); piece("lights",li);
  k.anchor={wheels:V(fx+Rf*0.6,Rf*1.8),brakes:V(gx+0.065,gy,-bw+0.03),controls:V(gx,gy+0.02,bw-0.04),lights:nvx?V(0.52,0.745,0.07):V(gx+0.2,gy+0.015),fuel:nvx?V(0.06,0.6):V(-0.6,0.74),oil:V(-0.33,0.235,0.13),drive:V((c1.x+c2.x)/2,0.3,zc-0.06),exhaust:V(rx-0.1,Rr+0.12,0.24),body:V(-0.5,0.85)};
  return finish(k);
}
const SCOOT = {
 vision:{wb:1.255,Rf:0.277,Tf:0.038,Rr:0.262,Tr:0.044,rim:"#c3c8cc",seat:"#7a4a2a",spring:"#2a2e33"},
 nvx125:{wb:1.35,Rf:0.272,Tf:0.052,Rr:0.28,Tr:0.066,nvx:true,rim:"#1d1f22",accent:"#d9dee2"},
 nvx155:{wb:1.35,Rf:0.272,Tf:0.052,Rr:0.28,Tr:0.066,nvx:true,matt:true,rim:"#1d1f22",spring:"#c9962c",accent:"#b98a3a"}
};
const PAINT = {vision:"#e9ebec"};
function build(model, paint){
  const c=Object.assign({},model,{paint:paint||(model.paints&&model.paints[0])||PAINT[model.id]||"#191b1f"});
  return c.id==="wave"?buildWave(c):c.gear==="auto"?buildScooter(c,SCOOT[c.id==="nvx"?(c.paint===c.paints[1]?"nvx155":"nvx125"):c.id]):buildMoto(c,MOTO[c.id]);
}

/* ───────────── Scene, camera and touch ───────────── */
const SIDE = {drive:-1,ignition:-1,electrics:-1,clutch:-1,frame:-1,exhaust:1,brakes:1,oil:1,engine:1,cooling:1,controls:1};
const DOTS = ["controls","brakes","fuel","lights","wheels","oil","drive","exhaust","body"];
let el, cv, R, scene, cam, ctl, bike=null, model=null, meshes=[], cur=null, xray=false, ex=0, exT=0, goal=null, raf=0, last=0, cb={}, pin;
const dots={}, ray=new THREE.Raycaster(), tmp=V(0,0,0);
const reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

/* a small bright room, only used for reflections */
function room(){
  const s=new THREE.Scene(), b=(c,i,w,h,x,y,z)=>{ const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide})); q.position.set(x,y,z); q.lookAt(0,0,0); s.add(q); };
  s.background=new THREE.Color(0x6f6a5e); b(0xffffff,5,7,3,0,6,0.1); b(0xffffff,3,5,3,-5,3,5); b(0xfff1cc,2.4,5,3,5,3,-5); b(0xffffff,2,2,5,7,1,3); b(0x8a6a10,0.8,14,14,0,-4,0.1); return s;
}
function init(stage, opts){
  el=stage; cb=opts||{};
  R=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"low-power"}); cv=R.domElement;
  R.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); R.outputEncoding=THREE.sRGBEncoding; R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate=false;
  cv.setAttribute("aria-hidden","true"); el.insertBefore(cv,el.firstChild);
  cv.addEventListener("webglcontextlost",e=>{ e.preventDefault(); cb.lost&&cb.lost(); });
  scene=new THREE.Scene(); const pm=new THREE.PMREMGenerator(R); scene.environment=pm.fromScene(room(),0.035).texture; pm.dispose();
  cam=new THREE.PerspectiveCamera(30,1,0.05,30);
  scene.add(new THREE.HemisphereLight(0xffffff,0xb08a20,0.35));
  const sun=new THREE.DirectionalLight(0xffffff,1.15); sun.position.set(1.2,3.2,1.8); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=5; sun.shadow.bias=-0.0006;
  Object.assign(sun.shadow.camera,{left:-1.7,right:1.7,top:1.8,bottom:-1.4,near:0.5,far:7}); scene.add(sun);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.ShadowMaterial({color:0x3a2400,opacity:0.34})); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
  ctl=new THREE.OrbitControls(cam,cv); ctl.enableDamping=!reduce; ctl.dampingFactor=0.12; ctl.enablePan=false; ctl.minPolarAngle=0.25; ctl.maxPolarAngle=1.62; ctl.minDistance=0.55; ctl.maxDistance=9; ctl.addEventListener("change",kick);
  pin=document.createElement("div"); pin.className="pin"; pin.hidden=true; el.appendChild(pin);
  DOTS.forEach(id=>{ const b=document.createElement("button"); b.type="button"; b.className="dot"; b.hidden=true; b.addEventListener("click",()=>cb.pick&&cb.pick(id)); el.appendChild(b); dots[id]=b; });
  let down=null;
  cv.addEventListener("pointerdown",e=>{ down={x:e.clientX,y:e.clientY,id:e.pointerId}; goal=null; });
  cv.addEventListener("pointerup",e=>{ if(!down||down.id!==e.pointerId) return; const mv=Math.hypot(e.clientX-down.x,e.clientY-down.y); down=null; if(mv>7) return; const id=hit(e); if(id) cb.pick&&cb.pick(id===cur?null:id); else if(cur) cb.pick&&cb.pick(null); });
  new ResizeObserver(size).observe(el); size();
}
function hit(e){
  const r=cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
  const h=ray.intersectObjects(meshes.filter(m=>m.material.opacity>0.5),false)[0]; return h?h.object.userData.part:null;
}
/* distance from which something of this length and height fits the stage */
function fit(len,h){ const t=Math.tan(cam.fov*Math.PI/360); return Math.max(h/2/t,len/2/(t*cam.aspect)); }
function size(){
  const w=el.clientWidth,h=el.clientHeight; if(!w||!h) return; const was=cam.aspect;
  R.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix();
  if(bike&&Math.abs(was-cam.aspect)>0.02) cur?focus(cur,true):home(true); kick();
}
function go(pos,tgt,now){ if(now||reduce){ goal=null; cam.position.copy(pos); ctl.target.copy(tgt); ctl.update(); } else goal={pos,tgt}; kick(); }
function home(now,dir){ const d=(dir||V(0.62,0.3,1)).clone().normalize(), y=exT?0.6:0.54; go(d.multiplyScalar((fit(2.14,1.72)+0.35)*(exT?1.32:1)).add(V(0,y,0)),V(0,y,0),now); }
function bounds(id){ const g=bike.parts[id]; g.updateWorldMatrix(true,true); return new THREE.Box3().setFromObject(g); }
function focus(id,now){
  const a=bike.anchor[id], b=bounds(id), c=b.getCenter(V(0,0,0)), s=b.getSize(V(0,0,0)), small=!exT&&a&&["brakes","controls","lights","oil","fuel"].includes(id);
  const z=cam.position.z-ctl.target.z, side=id==="brakes"&&a?(Math.sign(a.z)||1):SIDE[id]||Math.sign(z)||1;
  const t=small?a.clone().lerp(c,id==="oil"||id==="fuel"?0.5:0.12):c.clone(); t.lerp(V(0,0.5,0),0.15);
  const dir=id==="lights"?V(1,0.22,0.75*side):id==="controls"?V(-0.55,0.75,0.9*side):V(["wheels","forks","brakes"].includes(id)?0.45:0.2,0.28,side);
  const far=fit(2.12,1.4)+0.3, dist=Math.min(far*(exT?1.2:1),Math.max(1.5,small?1.95*Math.max(1,1.1/cam.aspect):fit(s.x*1.25+0.25,s.y*1.25+0.25)+0.2));
  go(dir.normalize().multiplyScalar(dist).add(t),t,now);
}
function look(){
  const red=new THREE.Color(0xde2e0c).convertSRGBToLinear();
  meshes.forEach(o=>{ const b=o.userData.base,m=o.material,pt=o.userData.part; let op=b.opacity,tr=b.transparent;
    if(xray&&!cur&&(pt==="body"||(o.userData.shell&&pt==="fuel"))){ op=0.13; tr=true; }
    if(cur&&pt!==cur){ op=Math.min(op,0.11); tr=true; }
    /* the chosen part is drawn last, so the see-through bike around it never dulls it */
    const mine=cur&&pt===cur, clear=mine&&b.transparent&&pt!=="oil"; if(mine){ op=clear?0.35:1; tr=true; }
    m.opacity=op; m.transparent=tr; m.depthWrite=op>0.5; o.renderOrder=mine?(clear?4:3):op<0.5?2:0;
    if(cur&&pt===cur){ m.color.copy(b.color).lerp(red,pt==="oil"?0.85:0.62); m.emissive.copy(red); m.emissiveIntensity=0.22; } else { m.color.copy(b.color); m.emissive.copy(b.emissive); m.emissiveIntensity=b.ei; }
    m.needsUpdate=true; });
  kick();
}
function place(){ Object.values(bike.parts).forEach(g=>g.children.forEach(c=>{ if(c.userData.home) c.position.copy(c.userData.home).addScaledVector(c.userData.ex,ex); })); R.shadowMap.needsUpdate=true; }
function drop(){ if(!bike) return; scene.remove(bike.root); bike.root.traverse(o=>{ if(o.isMesh){ o.geometry.dispose(); o.material.dispose(); } }); bike=null; }
function setBike(m,paint){
  const same=model&&model.id===m.id; drop(); model=m; bike=build(m,paint); meshes=[];
  bike.root.traverse(o=>{ if(o.isMesh){ o.userData.base.color=o.material.color.clone(); o.castShadow=true; meshes.push(o); } });
  scene.add(bike.root); if(!same){ ex=exT=0; xray=false; cur=null; } place(); look(); if(!same) home(true); labels();
}
function labels(){ if(!el||!cb.label) return; DOTS.forEach(id=>{ const t=cb.label(id); dots[id].setAttribute("aria-label",t); dots[id].title=t; }); if(cur) pin.textContent=cb.label(cur); kick(); }
function select(id,fly){ if(!bike) return; const was=cur; cur=id&&bike.parts[id]?id:null; look(); if(cur){ pin.textContent=cb.label?cb.label(cur):cur; if(fly!==false) focus(cur); } else if(was&&fly!==false) home(); }
function explode(on){ if(!bike) return; exT=on?1:0; if(reduce){ ex=exT; place(); } cur?focus(cur):home(false,cam.position.clone().sub(ctl.target)); kick(); }
function setXray(on){ xray=on; if(bike) look(); }
function view(s){ if(bike) home(false,V(s==="left"?-0.02:0.02,0.12,s==="left"?-1:1)); }
function overlay(){
  const w=el.clientWidth,h=el.clientHeight, cz=cam.position.z-ctl.target.z;
  const put=(n,p)=>{ tmp.copy(p).project(cam); const ok=tmp.z<1&&Math.abs(tmp.x)<0.98&&Math.abs(tmp.y)<0.98; if(ok) n.style.transform=`translate(${((tmp.x+1)/2*w).toFixed(1)}px,${((1-tmp.y)/2*h).toFixed(1)}px)`; return ok; };
  const show=!cur&&exT===0&&ex<0.02;
  DOTS.forEach(id=>{ const a=bike.anchor[id], far=a&&Math.abs(a.z)>0.05&&a.z*cz<-0.02; dots[id].hidden=!(show&&a&&!far&&put(dots[id],a)); });
  if(cur){ const b=bounds(cur), c=b.getCenter(V(0,0,0)); c.y=b.max.y; pin.hidden=false; tmp.copy(c).project(cam); const half=pin.offsetWidth/2+8, px=Math.min(w-half,Math.max(half,(tmp.x+1)/2*w)), top=px-half<200?112:48; pin.style.transform=`translate(${px.toFixed(1)}px,${Math.min(h-70,Math.max(top,(1-tmp.y)/2*h-8)).toFixed(1)}px)`; } else pin.hidden=true;
}
function kick(){ if(!raf){ last=performance.now(); raf=requestAnimationFrame(frame); } }
function frame(now){
  raf=0; const dt=Math.min(0.25,Math.max(0.001,(now-last)/1000)); last=now; let more=false; if(!bike) return;
  if(Math.abs(ex-exT)>0.002){ ex+=(exT-ex)*Math.min(1,dt*6); place(); more=true; } else if(ex!==exT){ ex=exT; place(); }
  if(goal){ const k=1-Math.exp(-dt*5), o=cam.position.clone().sub(ctl.target), g=goal.pos.clone().sub(goal.tgt); ctl.target.lerp(goal.tgt,k);
    const so=new THREE.Spherical().setFromVector3(o), sg=new THREE.Spherical().setFromVector3(g), T=Math.PI*2; let da=sg.theta-so.theta; da=((da+Math.PI)%T+T)%T-Math.PI;
    so.theta+=da*k; so.phi+=(sg.phi-so.phi)*k; so.radius+=(sg.radius-so.radius)*k; cam.position.setFromSpherical(so).add(ctl.target);
    if(Math.abs(da)<0.004&&Math.abs(sg.radius-so.radius)<0.006&&ctl.target.distanceTo(goal.tgt)<0.004) goal=null; more=true; }
  if(ctl.update()) more=true;
  R.render(scene,cam); overlay(); if(more&&!raf) raf=requestAnimationFrame(frame);
}
window.Bike3D = {init,setBike,select,explode,xray:setXray,view,home:()=>home(),labels,debug:()=>({cam,ctl,bike,meshes,R,scene})};
}
