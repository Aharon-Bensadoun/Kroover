// Fabrique la route par tronçons de 12 m et pose dessus tout ce qu'on rencontre.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LARGE, VIRAGE, FILE, bombe } from './chemin.js';
import { vivant, Lot, U, PLI } from './matiere.js';
import { epine, lanterne, feu, matJade, matLanterne, FEU_V, FEU_F } from './formes.js';
export const TR = 12, DEVANT = matchMedia('(pointer:coarse)').matches ? 176 : 236, DERRIERE = 18, M = new THREE.Matrix4(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Vector3();
const PROFIL = [[LARGE, bombe(LARGE)], [LARGE + .5, .05], [LARGE + 1.5, -.25], [6.9, -1.4], [8.2, -3.4], [8.8, -6], [8.2, -9], [5.5, -12]];
const HALO = { perle: ['#ffc23d', 2.3], amulette: ['#4dffa8', 2.1], ailes: ['#c99a4a', 2], coffre: ['#ff8a3d', 2.2] };
export class Monde {
  constructor(scene, tex, mod, mobile) {
    this.scene = scene; this.tr = new Map(); this.actifs = new Set(); this.t = 0; this.lueur = { value: new THREE.Color() }; this.batit(tex, mod, mobile); this.faitHalos();
  }
  batit(tex, mod, mobile) {
    const scene = this.scene;
    const r = (t, n) => { for (const x of [t, n]) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = mobile ? 8 : 16; } return { map: t, normalMap: n }; };
    this.mSol = vivant(new THREE.MeshStandardMaterial({ ...r(tex.sol, tex.sol_n), roughness: .8, normalScale: new THREE.Vector2(1.7, 1.7) }), s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + BR).replace('#include <map_fragment>', `#include <map_fragment>
{ vec2 p=vMapUv; float b=abs(p.x-.5)*2./1.222; float n=nb(p*2.3)*.6+nb(p*7.)*.4; diffuseColor.rgb*=mix(vec3(.80,.66,.50),vec3(1.02,.92,.78),nb(p*vec2(1.4,.55)+3.)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.36,.52,.30),smoothstep(.62,1.05,b+n*.42-.16)); diffuseColor.rgb*=mix(.72,1.,smoothstep(.28,.62,texture2D(map,p).g)); }`); });
    this.mCorps = vivant(new THREE.MeshStandardMaterial({ ...r(tex.ecailles, tex.ecailles_n), roughness: .5, color: '#e6d8c0', normalScale: new THREE.Vector2(1.8, 1.8) }));
    this.mPierre = vivant(new THREE.MeshStandardMaterial({ ...r(tex.pierre, tex.pierre_n), roughness: .95, color: '#8a705c', side: THREE.DoubleSide }), s => { s.uniforms.lueur = this.lueur; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 lueur;').replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,lueur,smoothstep(-.12,-1.5,vMapUv.y));\n#include <opaque_fragment>'); });
    this.mFond = vivant(new THREE.MeshBasicMaterial({ map: tex.mer, side: THREE.DoubleSide }));
    const L = (n, k, ombre, geo, mat) => new Lot(scene, geo ?? mod[n].geometry, mat ?? vivant(mod[n].material), k, ombre); const f = mobile ? .7 : 1;
    this.lots = { epine: L('', 220, true, epine(mobile), matJade()), muret: L('muret', 60), poutre: L('poutre', 14), portique: L('portique', 8), cloche: L('cloche', 8), rocher: L('rocher', 12), lanterne: L('', 44, true, lanterne(mobile), matLanterne()), statue: L('statue', 10), temple: L('temple', 30, false), porte: L('porte', 34, false), coffre: L('coffre', 6), amulette: L('amulette', 6), corde: L('', 8, true, new THREE.CylinderGeometry(.05, .05, 1, 6).translate(0, -.5, 0), vivant(new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 1 }))), galet: L('', 260, false, new THREE.IcosahedronGeometry(1, mobile ? 1 : 2), vivant(new THREE.MeshStandardMaterial({ map: tex.pierre, roughness: 1, color: '#b39a80' }))) };
    for (const k of ['porte', 'poutre', 'muret', 'temple', 'cloche', 'portique', 'rocher', 'statue', 'coffre', 'amulette']) { const m = mod[k].material; for (const x of [m.map, m.normalMap]) if (x) x.anisotropy = mobile ? 4 : 12; m.normalScale.set(1.25, 1.25); m.emissive.set('#ffe2c4'); m.emissiveMap = m.map; m.emissiveIntensity = k === 'coffre' || k === 'amulette' ? .4 : .17; if (k === 'statue') { m.color.setRGB(1.9, 1.75, 1.6); m.emissiveIntensity = .5; } if (k === 'rocher') { m.color.setRGB(1.7, 1.5, 1.3); m.emissiveIntensity = .5; } if (k === 'porte' || k === 'temple' || k === 'poutre') { m.color.setRGB(1.3, 1.24, 1.16); m.emissiveIntensity = .3; } if (k === 'cloche') { m.color.set('#ffe9cf'); m.emissiveIntensity = .3; } }
    { const t = mod.temple.material; t.emissive.set('#ffb070'); t.emissiveIntensity = .26; }
    const c = new THREE.CylinderGeometry(.4, .4, .09, 48, 1).rotateX(Math.PI / 2), an = new THREE.TorusGeometry(.39, .055, 10, mobile ? 32 : 48), co = new THREE.CylinderGeometry(.2, .2, .13, 6).rotateX(Math.PI / 2), ray = [...Array(8)].map((_, i) => new THREE.BoxGeometry(.05, .1, .12).translate(0, .285, 0).rotateZ(i * Math.PI / 4)); const G = mergeGeometries([c, an, co, ...ray].map((g, i) => { const x = g.index ? g.toNonIndexed() : g; x.deleteAttribute('uv'); const n = x.attributes.position.count, k = new Float32Array(n * 3); for (let j = 0; j < n; j++) k.set(i ? [1, .72, .16] : [.78, .33, .03], j * 3); x.setAttribute('color', new THREE.BufferAttribute(k, 3)); return x; }));
    this.lots.soleil = L('', 200, true, G, vivant(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .3, emissive: '#ff9a10', emissiveIntensity: .32 })));
    this.lots.perle = L('', 6, true, new THREE.SphereGeometry(.5, 28, 20), vivant(new THREE.MeshStandardMaterial({ color: '#ffcf57', metalness: .55, roughness: .16, emissive: '#ff9d00', emissiveIntensity: .7 })));
    this.lots.ailes = L('', 6, true, ailes(), vivant(new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: .5, side: THREE.DoubleSide, emissive: '#ffe0a0', emissiveIntensity: .22 })));
    // feu
    this.lots.feu = L('', 14, false, feu(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: PLI + FEU_V, fragmentShader: FEU_F }));
  }
  faitHalos() {
    // halos lumineux tournés vers l'écran
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), N = this.nH = 40; g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; this.hP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.hC = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); g.setAttribute('pos', this.hP); g.setAttribute('coul', this.hC); g.instanceCount = N;
    this.halos = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: PLI + 'attribute vec4 pos; attribute vec3 coul; varying vec2 vU; varying vec3 vC; void main(){ vU=uv*2.-1.; vC=coul; vec4 p=viewMatrix*vec4(plie(pos.xyz),1.); p.xy+=position.xy*pos.w; p.z+=.2; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 vU; varying vec3 vC; uniform float uT; void main(){ float r=length(vU), a=atan(vU.y,vU.x); float l=pow(max(0.,1.-r),2.2); l+=pow(max(0.,1.-r),1.2)*.22*pow(.5+.5*sin(a*8.+uT*1.3),3.); gl_FragColor=vec4(vC*l,1.);\n#include <colorspace_fragment>\n}' })); this.halos.frustumCulled = false; this.halos.renderOrder = 5; this.scene.add(this.halos);
  }
  /** Ce qui bouge avec la lumière du ciel. */
  teinte(ciel) { this.mFond.color.copy(ciel.e.brume).lerp(ciel.e.soleil, .45).multiplyScalar(1.25); this.lueur.value.copy(this.mFond.color).multiplyScalar(.9); }
  anime() { }
  vide() { for (const k of [...this.tr.keys()]) this.casse(k); for (const c of [...this.actifs]) this.retire(c); this.iC = 0; }
  charge(par) { this.vide(); this.par = par; this.iC = 0; }
  troncon(k) {
    const par = this.par, ch = par.chemin, s0 = k * TR, o = { mailles: [], places: [] }; this.tr.set(k, o); const pos = new THREE.Vector3(), rot = new THREE.Quaternion(), n = new THREE.Vector3();
    const maille = (p, no, uv, ix, mat, rec = true) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (no) g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); if (!no) g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = rec; this.scene.add(m); o.mailles.push(m); };
    const X = [-LARGE, -3.2, -2, -1, 0, 1, 2, 3.2, LARGE], C = X.length, p = [], no = [], uv = [], ix = [], trou = s => par.trous.some(t => s >= t.s0 && s < t.s1);
    const pb = [], nb = [], ub = [], ib = [], K = PROFIL.length;
    for (let i = 0; i <= TR; i++) {
      const s = s0 + i; ch.repere(s, pos, rot);
      for (const x of X) { V.set(x, bombe(x), 0).applyQuaternion(rot).add(pos); n.set(.022 * x, 1, 0).normalize().applyQuaternion(rot); p.push(V.x, V.y, V.z); no.push(n.x, n.y, n.z); uv.push(x / 7.2 + .5, s / 7.2); }
      if (i < TR && !trou(s)) for (let j = 0; j < C - 1; j++) { const a = i * C + j; ix.push(a, a + 1, a + C, a + 1, a + C + 1, a + C); }
      for (const c of [-1, 1]) { let l = 0; for (let j = 0; j < K; j++) { const [x, y] = PROFIL[j], A = PROFIL[Math.max(0, j - 1)], B = PROFIL[Math.min(K - 1, j + 1)]; if (j) l += Math.hypot(x - A[0], y - A[1]); V.set(c * x, y, 0).applyQuaternion(rot).add(pos); n.set(c * -(B[1] - A[1]), B[0] - A[0], 0).normalize().applyQuaternion(rot); pb.push(V.x, V.y, V.z); nb.push(n.x, n.y, n.z); ub.push(s / 4.5, 1 - l / 4.5); } }
      if (i < TR) for (const c of [0, 1]) for (let j = 0; j < K - 1; j++) { const a = (i * 2 + c) * K + j, b = a + 2 * K; if (c) ib.push(a, a + 1, b, a + 1, b + 1, b); else ib.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    maille(p, no, uv, ix, this.mSol); maille(pb, nb, ub, ib, this.mCorps);
    // trous : parois de roche, nuages lumineux au fond
    for (const t of par.trous) if (t.s0 >= s0 && t.s0 < s0 + TR) {
      const w = [], u = [], I = [], add = (a, b, h) => { const k = w.length / 3; for (const [s, x, y] of [[a[0], a[1], 0], [b[0], b[1], 0], [a[0], a[1], h], [b[0], b[1], h]]) { ch.point(s, x, y, V); w.push(V.x, V.y, V.z); u.push((s + x) / 4, y / 4); } I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); };
      for (let j = 0; j < 6; j++) { const a = -LARGE + j * LARGE / 3, b = a + LARGE / 3; add([t.s0, a], [t.s0, b], -8); add([t.s1, a], [t.s1, b], -8); } for (let s = t.s0; s < t.s1; s++) for (const x of [-LARGE, LARGE]) add([s, x], [s + 1, x], -8); maille(w, null, u, I, this.mPierre);
      const f = [], fu = [], fi = []; for (let s = t.s0; s <= t.s1; s++) for (const x of [-LARGE, LARGE]) { ch.point(s, x, -7, V); f.push(V.x, V.y, V.z); fu.push(x / 14, s / 14); } for (let i = 0; i < t.s1 - t.s0; i++) fi.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); maille(f, null, fu, fi, this.mFond, false);
      for (const s of [t.s0, t.s1]) for (let x = -LARGE; x <= LARGE; x += .55) { const e = .22 + al(s * 7 + x) * .42; this.place(o, 'galet', ch.matrice(s + (s === t.s0 ? 1 : -1) * (.05 + al(x * 9 + s) * .22), x, -e * .75, al(x + s) * 6, E.set(e * 1.3, e, e), M)); }
    }
    // épines de jade, galets, lanternes, statues des virages
    const pres = s => par.virages.some(v => s > v.s - 1 && s < v.s + VIRAGE + 1);
    for (let i = 0; i < TR; i += 2.4) for (const c of [-1, 1]) { const s = s0 + i + (c > 0 ? 1.2 : 0), coin = par.virages.some(v => s > v.s - 7 && s < v.s + VIRAGE + 7), e = coin ? 1.5 + .7 * al(s * 3.1 + c) : 1.7 + 1.5 * al(s * 3.1 + c) + (al(s) > .84 ? 1.3 : 0); const v = par.virages.find(v => s > v.s - 1.5 && s < v.s + VIRAGE + 1); if (v && c === v.dir) continue; if (par.choses.some(x => (x.type === 'voile' || x.type === 'cloche') && Math.abs(x.s - s) < (x.type === 'voile' ? 4.4 : 2.2))) continue; this.place(o, 'epine', ch.matrice(s, c * (LARGE + 1.05 + (v && c === -v.dir ? .7 : 0)), -.5, Math.PI / 2, E.set(e * 1.1, e, e * 1.05), M, -c * .28, 0)); }
    for (let i = 0; i < 7; i++) { const s = s0 + al(k * 9 + i) * TR, c = al(i * 5 + k) < .5 ? -1 : 1, e = .16 + al(k + i * 3) * .3; this.place(o, 'galet', ch.matrice(s, c * (LARGE - .1 + al(i + k * 2) * .7), -.05, i, e, M)); }
    if (k % 2 === 0) for (const c of [-1, 1]) if (!pres(s0 + 3)) this.place(o, 'lanterne', ch.matrice(s0 + 3 + c, c * (LARGE + .35), -.1, c > 0 ? Math.PI : 0, 1, M));
    for (const v of par.virages) for (let i = 0; i <= 6; i++) { const s = v.s + .8 + i * 2.1; if (s >= s0 && s < s0 + TR) { const x = i === 3 ? 'statue' : 'muret'; this.place(o, x, ch.matrice(s, -v.dir * -(LARGE + .35), i === 3 ? .1 : 0, i === 3 ? v.dir * -Math.PI / 2 : Math.PI / 2, i === 3 ? 1.15 : E.set(1.35, 1.3, 1), M)); } }
    for (const d of par.decor) if (d.s >= s0 && d.s < s0 + TR) this.place(o, d.type, ch.matrice(d.s, d.x, d.h, d.y, d.e * (d.type === 'temple' ? 1 : .42), M));
  }
  place(o, lot, m) { o.places.push([lot, this.lots[lot].prend(m)]); }
  casse(k) { const o = this.tr.get(k); for (const m of o.mailles) { this.scene.remove(m); m.geometry.dispose(); } for (const [l, i] of o.places) this.lots[l].rend(i); this.tr.delete(k); }
  retire(c) { if (c.i !== undefined) { this.lots[c.lot ?? c.type]?.rend(c.i); c.i = undefined; } if (c.i2 !== undefined) { this.lots.cloche.rend(c.i2); this.lots.corde.rend(c.i3); c.i2 = undefined; } if (c.voile) { this.scene.remove(c.voile); c.voile.geometry.dispose(); c.voile.material.dispose(); c.voile = null; } this.actifs.delete(c); }
  pose(c, h = 0) {
    const ch = this.par.chemin, t = this.t; let m;
    switch (c.type) {
      case 'soleil': m = ch.matrice(c.s, c.x, c.h + Math.sin(t * 3 + c.s) * .05, t * 3.2 + c.s * .35, .62, M); break;
      case 'perle': m = ch.matrice(c.s, c.x, 1 + Math.sin(t * 3) * .1, t, .6, M); break;
      case 'coffre': m = ch.matrice(c.s, c.x, .3 + Math.sin(t * 3) * .06, Math.PI + Math.sin(t * 1.5) * .4, .66, M); break;
      case 'amulette': case 'ailes': m = ch.matrice(c.s, c.x, .6 + Math.sin(t * 3) * .1, Math.sin(t * 1.6) * .6, c.type === 'ailes' ? .62 : .64, M); break;
      case 'muret': m = ch.matrice(c.s, c.x, -.06, c.lac, E.set(1, 1.25, .78), M); break;
      case 'poutre': m = ch.matrice(c.s, 0, -.06, 0, E.set(1.12, .5, .45), M); break;
      case 'feu': m = ch.matrice(c.s, c.x, -.1, 0, E.set(.8, .46 + .05 * Math.sin(t * 9 + c.ph), .8), M); break;
      case 'rocher': m = ch.matrice(c.s, c.x, 1.05, 0, 1, M, (c.d ?? 0) / 1.1); break;
      case 'cloche': m = ch.matrice(c.s, 0, -.1, 0, E.set(1.38, 1, 1), M); break;
      case 'voile': m = ch.matrice(c.s, 0, -.15, 0, 1.15, M); break;
    } return m;
  }
  /** Position de la cloche pour un coureur à la distance ds : elle finit toujours du même côté. */
  balance(ds, cote) { return cote * FILE * 1.05 * Math.cos(Math.min(1, Math.abs(ds) / 60) * 15); }
  maj(dt, s, eff) {
    this.t += dt; const par = this.par, ch = par.chemin; par.etends(s + DEVANT + 260); const a = Math.max(0, Math.floor((s - DERRIERE) / TR)), b = Math.floor((s + DEVANT) / TR);
    for (const k of [...this.tr.keys()]) if (k < a || k > b) this.casse(k); let budget = this.tr.size < 4 ? 99 : 2; for (let k = a; k <= b && budget; k++) if (!this.tr.has(k)) { this.troncon(k); budget--; }
    const L = par.choses; while (this.iC < L.length && L[this.iC].s < s + 170) { const c = L[this.iC++]; if (c.fini) continue; c.lot = { cloche: 'portique', voile: 'porteV' }[c.type] ?? c.type; if (c.type === 'voile') { c.lot = 'porte'; c.i = this.lots.porte.prend(this.pose(c)); c.voile = this.faitVoile(c); } else c.i = this.lots[c.lot].prend(this.pose(c)); if (c.type === 'cloche') { c.i2 = this.lots.cloche.prend(M); c.i3 = this.lots.corde.prend(M); } this.actifs.add(c); }
    let h = 0;
    for (const c of this.actifs) {
      if (c.s < s - (RAMASSE.has(c.type) ? 1.4 : 12)) { this.retire(c); continue; }
      if (c.type === 'rocher' && c.s - s < 62) { c.s -= c.v * dt; c.d = (c.d ?? 0) + c.v * dt; if (eff && Math.random() < .3) { ch.point(c.s, c.x, .1, V); eff.jette(V, 1, '#cdb79a', { v: 1.2, haut: .8, taille: .5, vie: .8, g: 1, lum: false, a: .4 }); } }
      if (c.type === 'cloche') { const x = c.bx = this.balance(c.s - s, c.cote); const an = Math.asin(x / 6.85), H = 8.35; this.lots.cloche.pose(c.i2, ch.matrice(c.s, x, H - 6.85 * Math.cos(an) - bombe(x), 0, .8, M, 0, an)); this.lots.corde.pose(c.i3, ch.matrice(c.s, 0, H, 0, E.set(1, 5.75, 1), M, 0, an)); }
      if (['soleil', 'perle', 'coffre', 'amulette', 'ailes', 'feu', 'rocher'].includes(c.type) && c.i !== undefined && !c.vole) this.lots[c.lot].pose(c.i, this.pose(c));
      const H = HALO[c.type] ?? (c.type === 'feu' ? ['#ff6a10', 3.4] : null); if (H && h < this.nH && c.s - s < 120) { ch.point(c.s, c.x, c.type === 'feu' ? .9 : 1, V); const k = c.type === 'feu' ? .32 : .5, q = TC.set(H[0]); this.hP.setXYZW(h, V.x, V.y, V.z, H[1]); this.hC.setXYZ(h, q.r * k, q.g * k, q.b * k); h++; }
    }
    for (; h < this.nH; h++) this.hP.setXYZW(h, 0, -999, 0, 0); this.hP.needsUpdate = this.hC.needsUpdate = true;
  }
  faitVoile(c) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 10, 10, 10).translate(0, 4.9, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, coul: { value: new THREE.Color('#ffb83d') }, ouvert: { value: 0 } }, vertexShader: PLI + 'varying vec2 vU; void main(){ vU=uv; vec3 p=position; p.z+=sin(p.x*1.6+uT*2.)*.12; vec4 w=modelMatrix*vec4(p,1.); w.xyz=plie(w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'varying vec2 vU; uniform vec3 coul; uniform float uT, ouvert; void main(){ float x=vU.x*7.6; float f=.5+.5*sin(x*3.+sin(vU.y*7.-uT*2.4)*1.3); float g=.5+.5*sin(x*7.3-uT*1.7+vU.y*4.); float haut=smoothstep(1.,.82,vU.y+pow(abs(vU.x-.5)*2.,3.)*.38); float a=(.62+.25*f)*haut; vec3 c=coul*(.75+.7*f*g)+vec3(1.)*pow(f*g,4.)*.5; gl_FragColor=vec4(c*1.25,a*(1.-ouvert));\n#include <colorspace_fragment>\n}' }));
    this.par.chemin.matrice(c.s, 0, -.1, 0, 1.15, m.matrix); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 4; this.scene.add(m); return m;
  }
}
/** Paire d'ailes : trois rangs de plumes de chaque côté d'un médaillon. */
export function ailes() {
    const pl_ = (L, l) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(l, L * .3, l * .75, L * .78); s.quadraticCurveTo(l * .4, L, 0, L); s.quadraticCurveTo(-l * .55, L * .55, 0, 0); return new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 5 }); }, W = [];
    for (const c of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 8 - r; i++) { const u = i / (7 - r), g = pl_((.95 - r * .24) * (.55 + .6 * Math.sin(Math.PI * (.25 + u * .6))), .13); g.rotateZ(-(.35 + 1.75 * (1 - u))).translate(.1 + u * .62, .55 + Math.sin(u * 2.2) * .28, .03 * r + i * .006); if (c < 0) g.scale(-1, 1, 1); W.push(g); } const med = new THREE.SphereGeometry(.17, 14, 10).scale(1, 1, .5).translate(0, .62, .06);
  return mergeGeometries([...W, med].map(g => { const x = g.index ? g.toNonIndexed() : g; x.deleteAttribute('uv'); return x; }));
}
const RAMASSE = new Set(['soleil', 'perle', 'amulette', 'ailes', 'coffre']);
const BR = 'float hb(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float nb(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hb(i),hb(i+vec2(1,0)),f.x),mix(hb(i+vec2(0,1)),hb(i+vec2(1,1)),f.x),f.y);}';
const TC = new THREE.Color(); export const al = x => { const v = Math.sin(x * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
