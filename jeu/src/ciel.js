// Ciel, soleil, mer de nuages, dragon au loin. Tout ce groupe suit le coureur et tourne doucement avec lui.
import * as THREE from 'three';
import { U } from './matiere.js';
import { epine, matJadeLoin, JOUR } from './formes.js';
const C = c => new THREE.Color(c);
// Les heures de la course : aube, plein or, crépuscule, orage, nuit claire
const H = [
  { s: 0, haut: '#3f78bd', bas: '#ffae6b', soleil: '#ffc27a', brume: '#eba26d', lum: '#ffb768', li: 4.3, amb: '#c3d2ff', sol: '#7d4a3a', ai: .95, nuage: '#ffdcb4', ombre: '#a8686a', orage: 0 },
  { s: 700, haut: '#1f6cc4', bas: '#ffca7c', soleil: '#ffdf9a', brume: '#eebb78', lum: '#ffd08a', li: 4.6, amb: '#c9dcff', sol: '#80603f', ai: 1., nuage: '#fff0d4', ombre: '#c08a64', orage: 0 },
  { s: 1400, haut: '#33257a', bas: '#ff7a55', soleil: '#ff9a5a', brume: '#d8685f', lum: '#ff8f58', li: 4.2, amb: '#c7a8ff', sol: '#5a3363', ai: .95, nuage: '#ffa98c', ombre: '#74366f', orage: 0 },
  { s: 2050, haut: '#0c0628', bas: '#4c31a8', soleil: '#9a78ff', brume: '#2f1f70', lum: '#a996ff', li: 2.7, amb: '#8f84ff', sol: '#231a48', ai: 1.15, nuage: '#6a55c4', ombre: '#1a1240', orage: 1 },
  { s: 2750, haut: '#050f30', bas: '#25689c', soleil: '#cdeaff', brume: '#1d4a78', lum: '#bcdcff', li: 3., amb: '#86adff', sol: '#1f2c55', ai: 1.1, nuage: '#6a9ccc', ombre: '#10224c', orage: 0 },
  { s: 3300, haut: '#3f78bd', bas: '#ffae6b', soleil: '#ffc27a', brume: '#eba26d', lum: '#ffb768', li: 4.3, amb: '#c3d2ff', sol: '#7d4a3a', ai: .95, nuage: '#ffdcb4', ombre: '#a8686a', orage: 0 }];
for (const h of H) for (const k of ['haut', 'bas', 'soleil', 'brume', 'lum', 'amb', 'sol', 'nuage', 'ombre']) h[k] = C(h[k]);
const BRUIT = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float a=0.,b=.5;for(int i=0;i<5;i++){a+=b*n2(p);p=p*2.03+7.;b*=.5;}return a;}`;
export class Ciel {
  constructor(scene, tex, modeles, mobile) {
    this.scene = scene; this.g = new THREE.Group(); scene.add(this.g); this.cap = 0; this.e = {}; for (const k in H[0]) this.e[k] = H[0][k].isColor ? H[0][k].clone() : H[0][k]; this.eclair = 0; this.tE = 4;
    scene.fog = new THREE.Fog('#fff', 45, 235);
    const e = this.e, u = this.u = { haut: { value: e.haut }, bas: { value: e.bas }, sol_: { value: e.soleil }, brume: { value: e.brume }, nuage: { value: e.nuage }, ombre: { value: e.ombre }, dir: { value: new THREE.Vector3() }, ecl: { value: 0 }, orage: { value: 0 }, uT: U.uT, mer: { value: tex.mer }, centre: { value: new THREE.Vector3() } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 40), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 v; uniform vec3 haut,bas,sol_,brume,nuage,dir; uniform float ecl,orage,uT; ${BRUIT}
      void main(){ vec3 d=normalize(v); float y=max(d.y,0.); vec3 c=mix(brume,bas,smoothstep(0.,.12,y)); c=mix(c,haut,smoothstep(.05,.42,y)); float s=max(dot(d,dir),0.);
      c+=sol_*(pow(s,6.)*.22+pow(s,40.)*.35)*(1.-orage*.7); c=mix(c,sol_*1.5,smoothstep(.9985,.9992,s)*(1.-orage));
      vec2 p=d.xz/(d.y+.22); float f=fbm(p*2.2+uT*.01), g=smoothstep(.45,.85,f+orage*.25)*smoothstep(.02,.25,y); c=mix(c,mix(nuage,sol_,pow(s,3.)*.5),g*(.55+.3*orage));
      float et=step(.9975,h2(floor(d.xz/(d.y+.4)*190.)))*smoothstep(.2,.5,y)*(1.-smoothstep(.06,.22,dot(haut,vec3(.33)))); c+=et*(1.-g);
      c+=ecl*vec3(.75,.7,1.)*(.25+f*.6); gl_FragColor=vec4(c,1.); #include <tonemapping_fragment>\n #include <colorspace_fragment>\n}`.replace('; #include', ';\n#include') }));
    this.dome.renderOrder = -10; this.g.add(this.dome);
    // mer de nuages
    tex.mer.wrapS = tex.mer.wrapT = THREE.RepeatWrapping;
    this.mer = new THREE.Mesh(new THREE.CircleGeometry(860, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, depthWrite: false, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `varying vec3 w; uniform sampler2D mer; uniform vec3 brume,nuage,ombre,sol_,dir,centre; uniform float uT,ecl; void main(){ vec2 d=w.xz-centre.xz; float r=length(d);
      float a=texture2D(mer,w.xz*.0052+uT*vec2(.0021,.001)).g, b=texture2D(mer,w.zx*.0021-uT*vec2(.0008,.0013)).g; float k=clamp((a*.55+b*.6-.32)*1.7,0.,1.2); vec3 c=mix(ombre,nuage,k); float s=max(dot(normalize(vec3(d.x,0.,d.y)),normalize(vec3(dir.x,0.,dir.z))),0.); c+=sol_*pow(s,8.)*.35*k;
      c=mix(c,brume,smoothstep(120.,640.,r)); c+=ecl*vec3(.75,.7,1.)*.42; gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
    this.mer.position.y = -34; this.mer.renderOrder = -9; this.g.add(this.mer);
    // gros nuages, face à la caméra
    const n = mobile ? 26 : 42; this.nuages = []; const quad = new THREE.PlaneGeometry(1, 1);
    for (const t of [0, 1, 2]) {
      const N = Math.ceil(n / 3), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.uv = quad.attributes.uv; const p = new Float32Array(N * 4), o = new Float32Array(N);
      for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, r = 95 + Math.pow(Math.random(), .7) * 430, e = [70, 130, 95][t] * (.6 + Math.random() * .9) * (r / 300 + .45); p.set([Math.cos(a) * r, -40 + Math.random() * (18 + r * .09) + e * .08, Math.sin(a) * r, e], i * 4); o[i] = Math.random() < .5 ? -1 : 1; }
      g.setAttribute('pos', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('sens', new THREE.InstancedBufferAttribute(o, 1)); g.instanceCount = N;
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, t: { value: tex['nuage' + (t + 1)] } }, vertexShader: `attribute vec4 pos; attribute float sens; varying vec2 vU; varying float vD; varying vec3 vW; uniform float uT; void main(){ vU=vec2(sens*(uv.x-.5)+.5,uv.y); float a=uT*.0035; vec3 q=vec3(pos.x*cos(a)-pos.z*sin(a),pos.y,pos.x*sin(a)+pos.z*cos(a)); vec4 c=modelMatrix*vec4(q,1.); vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); c.xyz+=r*position.x*pos.w; c.y+=position.y*pos.w; vW=c.xyz; vD=length(q.xz); gl_Position=projectionMatrix*viewMatrix*c; }`,
        fragmentShader: `uniform sampler2D t; uniform vec3 nuage,ombre,brume,sol_,dir; uniform float ecl; varying vec2 vU; varying float vD; varying vec3 vW; void main(){ vec4 x=texture2D(t,vU); float l=x.g; vec3 c=mix(ombre,nuage,smoothstep(.3,.95,l*.7+vU.y*.38)); float s=max(dot(normalize(vW-cameraPosition),dir),0.); c+=sol_*pow(s,5.)*.35; c+=ecl*.4; c=mix(c,brume,smoothstep(180.,640.,vD)*.55); gl_FragColor=vec4(c,x.a*.93*smoothstep(0.,.18,vU.y));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
      m.frustumCulled = false; m.renderOrder = -7; this.g.add(m);
    }
    this.dragon = new Dragon(this.g, tex, modeles, this);
    // éclairage
    this.hemi = new THREE.HemisphereLight(); scene.add(this.hemi); this.sol = new THREE.DirectionalLight(); this.sol.castShadow = true; const o = this.sol.shadow; o.mapSize.set(mobile ? 1536 : 4096, mobile ? 1536 : 4096); Object.assign(o.camera, { left: -16, right: 16, top: 26, bottom: -12, near: 1, far: 90 }); o.bias = -.0005; o.normalBias = .035; o.radius = mobile ? 1.4 : 2.4; scene.add(this.sol, this.sol.target);
  }
  maj(dt, s, pos, cap, reduit) {
    const m = ((s % 3300) + 3300) % 3300; let i = 0; while (i < H.length - 2 && H[i + 1].s <= m) i++; const a = H[i], b = H[i + 1], t0 = (m - a.s) / (b.s - a.s), t = THREE.MathUtils.smoothstep(t0, .35, 1), e = this.e;
    for (const k in a) if (a[k].isColor) e[k].lerpColors(a[k], b[k], t); else e[k] = a[k] + (b[k] - a[k]) * t;
    let d = cap - this.cap; this.cap += d * (1 - Math.exp(-dt * 1.5)); this.g.position.set(pos.x, 0, pos.z); this.g.rotation.y = this.cap;
    // le soleil reste devant, un peu sur le côté : contre-jour doré
    const az = this.cap + .62, el = .42; const D = this.u.dir.value.set(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); this.dirMonde = D; this.u.centre.value.copy(pos);
    this.dome.rotation.y = -this.cap; this.mer.rotation.y = -this.cap;
    this.tE -= dt; if (e.orage > .5 && this.tE < 0) { this.eclair = reduit ? .25 : 1; this.tE = 3 + Math.random() * 6; this.surEclair?.(); } this.eclair *= Math.exp(-dt * 5); this.u.ecl.value = this.eclair; this.u.orage.value = e.orage;
    JOUR.value = Math.min(1.1, e.li / 4.3) * (e.soleil.g * .5 + .5); this.scene.fog.color.copy(e.brume); this.scene.fog.near = 45 - e.orage * 15; this.scene.fog.far = 240 - e.orage * 50;
    this.hemi.color.copy(e.amb); this.hemi.groundColor.copy(e.sol); this.hemi.intensity = e.ai + this.eclair * 2.5; this.sol.color.copy(e.lum); this.sol.intensity = e.li + this.eclair * 3;
    const az2 = this.cap + 1.05; this.sol.target.position.copy(pos); this.sol.position.set(-Math.sin(az2) * 32, 23, -Math.cos(az2) * 32).add(pos); this.dragon.maj(dt, s, pos);
  }
}
/** Le dragon : un long cou qui sort des nuages, et sa tête qui surveille. Il grandit à mesure qu'on approche. */
class Dragon {
  constructor(parent, tex, modeles, ciel) {
    this.g = new THREE.Group(); parent.add(this.g); this.ciel = ciel; const pts = [[-150, -70, 60], [-120, -20, 20], [-60, 6, -10], [10, -8, 10], [62, -34, 40], [84, -10, 5], [50, 32, -28], [2, 48, -10], [-14, 74, 14], [-2, 100, 10], [14, 112, -2]].map(p => new THREE.Vector3(...p)); const c = this.c = new THREE.CatmullRomCurve3(pts);
    const N = 300, M = 40, F = c.computeFrenetFrames(N), p = [], u = [], ix = []; this.epines = [];
    for (let i = 0; i <= N; i++) { const t = i / N, P = c.getPointAt(t), r = 12.5 * (1 - .52 * t); let h = new THREE.Vector3(0, 1, 0).addScaledVector(F.tangents[i], -F.tangents[i].y); if (t > .62) h.lerp(new THREE.Vector3(-.75, .2, 1), THREE.MathUtils.smoothstep(t, .62, .8)); h.addScaledVector(F.tangents[i], -h.dot(F.tangents[i])).normalize(); const l = new THREE.Vector3().crossVectors(F.tangents[i], h); for (let j = 0; j <= M; j++) { const a = j / M * 2 * Math.PI, x = Math.cos(a) * r, y = Math.sin(a) * r * .92; p.push(P.x + h.x * y + l.x * x, P.y + h.y * y + l.y * x, P.z + h.z * y + l.z * x); u.push(j / M * 5, t * 34); } if (i % 6 === 0 && t > .02 && t < .97) this.epines.push([P.clone().addScaledVector(h, r * .8), h.clone(), F.tangents[i].clone(), r]); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
    const loin = m => { m.fog = false; m.onBeforeCompile = s => { s.uniforms.brume = ciel.u.brume; s.uniforms.uT = U.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>').replace('#include <project_vertex>', '#include <project_vertex>\nvY=(modelMatrix*vec4(transformed,1.)).y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY; uniform vec3 brume; uniform float voile_;').replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,brume,clamp(mix(voile_+.35,voile_,smoothstep(-20.,60.,vY)),0.,1.));\n#include <opaque_fragment>'); s.uniforms.voile_ = this.voile; }; m.side = THREE.DoubleSide; return m; };
    this.voile = { value: .5 }; const t = tex.ecailles.clone(); t.needsUpdate = true; t.anisotropy = 8; const tn = tex.ecailles_n.clone(); tn.wrapS = tn.wrapT = t.wrapS = t.wrapT = THREE.RepeatWrapping; tn.needsUpdate = true; this.g.add(new THREE.Mesh(g, loin(new THREE.MeshStandardMaterial({ map: t, normalMap: tn, normalScale: new THREE.Vector2(1.6, 1.6), color: '#fff6ea', roughness: .7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .16 }))));
    const I = new THREE.InstancedMesh(epine(true), loin(matJadeLoin()), this.epines.length), m = new THREE.Matrix4(), z = new THREE.Vector3(); this.epines.forEach(([P, h, T, r], i) => { z.crossVectors(T, h); m.makeBasis(T, h, z).scale(new THREE.Vector3(r * .9, r * .95, r * .6)).setPosition(P); I.setMatrixAt(i, m); }); I.frustumCulled = false; this.g.add(I);
    this.tete = new THREE.Group(); const T = modeles.tete; T.material.emissive.set('#fff'); T.material.emissiveMap = T.material.map; T.material.emissiveIntensity = .3; const mt = new THREE.Mesh(T.geometry, loin(T.material)); mt.scale.setScalar(66); this.tete.add(mt); this.tete.position.set(12, 96, 4); this.g.add(this.tete);
  }
  maj(dt, s, pos) {
    const t = U.uT.value, p = Math.min(1, (s % 3300) / 3000), d = 330 - 170 * p; this.g.position.set(Math.sin(t * .05) * 24 + 30, -26 + Math.sin(t * .35) * 3 + pos.y * .5, -d); this.g.scale.setScalar(.92 + p * .1);
    this.voile.value = .34 - .16 * p; this.tete.rotation.set(Math.sin(t * .4) * .06, .55 + Math.sin(t * .22) * .45, Math.sin(t * .31) * .05);
  }
}
