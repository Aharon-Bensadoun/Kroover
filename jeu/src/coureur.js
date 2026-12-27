// Le coureur : squelette animé par le calcul. Angles en degrés, dans le repère du corps (Y haut, Z devant, X sa gauche).
import * as THREE from 'three';
const NUL = { x: 0, y: 0, tang: 0, roul: 0, lac: 0, dos: 0, vrille: 0, penche: 0, cou: 0, haL: 0, haR: 0, ecL: 0, ecR: 0, geL: 0, geR: 0, chL: 0, chR: 0, epL: 0, epR: 0, adL: 30, adR: 30, roL: 0, roR: 0, coL: 0, coR: 0, poing: 45 };
const P = o => ({ ...NUL, ...o });
const cat = (pts, t) => { // courbe périodique passant par les points [temps, valeur]
  const n = pts.length; let i = n - 1; while (i >= 0 && pts[i][0] > t) i--; const g = k => { const w = Math.floor(k / n), p = pts[((k % n) + n) % n]; return [p[0] + w, p[1]]; };
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), h = c[0] - b[0], u = (t - b[0]) / h, m0 = (c[1] - a[1]) / (c[0] - a[0]) * h, m1 = (d[1] - b[1]) / (d[0] - b[0]) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * b[1] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c[1] + (u3 - u2) * m1;
};
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, TAU = 2 * Math.PI;
// Un cycle = deux pas. Le pied touche le sol en 0, le quitte en .25 (temps ramené), puis revient par l'avant.
const CUISSE = [[0, 30], [.12, 5], [.25, -24], [.33, -27], [.43, -10], [.53, 18], [.63, 50], [.73, 70], [.82, 66], [.92, 44]], GENOU = [[0, 24], [.1, 40], [.25, 22], [.33, 42], [.43, 98], [.53, 130], [.63, 120], [.73, 92], [.82, 56], [.92, 24]], CHEV = [[0, 2], [.12, 14], [.25, -26], [.34, -30], [.47, -12], [.62, 6], [.78, 8], [.92, 5]];
/** Longueur parcourue pendant un cycle, à la vitesse v : la cadence monte peu, c'est la foulée qui s'allonge. */
export const cycle = v => v / (v < 10 ? 1.1 + .062 * v : 1.72 + .035 * (v - 10));
const TENUE = .9, APPUI = v => { const D = Math.max(.3, cycle(v)), l = Math.min(TENUE, D * .4); return { D, l, st: l / D }; };
export function course(ph, v) {
  const { D, l, st } = APPUI(v), k = .55 + .45 * Math.min(1, v / 9), vif = Math.max(0, Math.min(1, (v - 9) / 9)), tang = 10 + 4 * vif, o = { tang, pied: {} };
  const c = Math.cos(TAU * (ph - .72)), f = (((ph * 2) % 1) + 1) % 1, s2 = st * 2, Tv = (.5 - st) * D / v, mont = Math.min(.06, 1.226 * Tv * Tv), // c = 1 : genou gauche au plus haut
    y = f > s2 ? 4 * mont * (f - s2) * (1 - f) / (1 - s2) ** 2 : -Math.min(.04, 4 * mont * s2 / (Math.PI * (1 - s2))) * Math.sin(Math.PI * f / s2), // en l'air : une vraie chute libre ; au sol : la jambe amortit
    app = Math.cos(TAU * (ph - st / 2)), cb = Math.cos(TAU * (ph - .745)); // app = 1 : appui gauche ; les bras suivent les jambes avec un léger retard
  for (const [C, d] of [['L', 0], ['R', .5]]) {
    const a = (((ph + d) % 1) + 1) % 1, u = a < st ? a / st * .25 : .25 + (a - st) / (1 - st) * .75; o['ha' + C] = cat(CUISSE, u) * k + tang; o['ge' + C] = cat(GENOU, u) * (.6 + .4 * k); o['ch' + C] = cat(CHEV, u); o['ec' + C] = -4;
    // pied tenu au sol : la pointe recule exactement à la vitesse de la route
    const t = a > st + (1 - st) * .6 ? a - 1 : a, z0 = l * .47; let z, h = .008, w = 1, ta = 4 * (1 - ss(0, .25, t / st)) + 58 * ss(.38, 1.02, t / st);
    if (t < 0) { const e = -t / .1; w = 1 - ss(0, 1, e); z = z0 + D * .1 * (e - e * e * .5) * .55; h += .10 * e * e; ta = 4 + 4 * e; } else if (t > st) { const e = (t - st) / .12; w = 1 - ss(0, 1, e); z = z0 - l - D * .12 * (e - e * e * .5) * .8; h += .20 * e * e; ta = 58 + 14 * e; } else z = z0 - D * t;
    o.pied[C] = { w: Math.abs(t) > .3 && t < 0 ? 0 : Math.max(0, w), z, h, ta };
    const b = C === 'L' ? -cb : cb; o['ep' + C] = -16 + 45 * b; o['co' + C] = 72 + 13 * b + 7 * b * b; o['ad' + C] = 25 + 5 * b; o['ro' + C] = 10 + 16 * b;
  }
  return P({ ...o, x: .016 * app, y: -.068 + y, lac: -8 * c, roul: 4 * app, penche: -5.5 * app, dos: 13 + 3 * vif, vrille: 18 * cb, cou: -17 - 4 * vif, poing: 62 });
}
const PAIRES = Object.keys(NUL).filter(k => k.endsWith('L')).map(k => k.slice(0, -1)), COTE = ['roul', 'lac', 'vrille', 'penche', 'x'];
const miroir = p => { const o = { ...p }; for (const k of PAIRES) { o[k + 'L'] = p[k + 'R']; o[k + 'R'] = p[k + 'L']; } for (const k of COTE) o[k] = -p[k]; return o; };
const mele = (a, b, t) => { const o = {}; for (const k in NUL) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
// Saut, genou gauche en tête : impulsion, passage groupé, ouverture de la jambe qui va se poser.
const S1 = P({ tang: 6, dos: 2, vrille: 16, lac: -8, haL: 88, geL: 96, chL: 8, haR: -22, geR: 10, chR: -38, epL: -48, epR: 74, coL: 34, coR: 62, adL: 26, adR: 27, roL: 4, roR: 22, cou: -10, poing: 50 });
const S2 = P({ y: .02, tang: 14, dos: 12, vrille: 10, lac: -6, haL: 98, geL: 62, chL: 12, haR: 12, geR: 98, chR: -25, epL: -30, epR: 58, coL: 20, coR: 44, adL: 6, adR: 10, roL: 0, roR: 14, cou: -14, poing: 25 });
const S3 = P({ y: 0, tang: 9, dos: 8, haL: 52, geL: 30, chL: 8, haR: 4, geR: 92, chR: -20, epL: 12, epR: 18, coL: 22, coR: 26, adL: 4, adR: 8, cou: -14, poing: 25 });
/** u : avancement du saut, de 0 (impulsion) à 1 (retour au sol). Finit dans la foulée de course. */
export function saut(u, gauche, v) {
  const p = u < .42 ? mele(S1, S2, ss(.06, .42, u)) : mele(S2, S3, ss(.42, .82, u)); return mele(gauche ? p : miroir(p), course((gauche ? 0 : .5) - (1 - u) * .16 + 1, v), ss(.72, 1, u));
}
export const POSES = {
  glisse: P({ y: -.80, tang: -56, haL: 32, geL: 8, chL: 4, ecL: -3, haR: 74, geR: 92, chR: 0, ecR: 4, epL: -34, epR: 46, adL: 2, adR: 8, coL: -6, coR: 34, dos: 26, vrille: -10, cou: 26, poing: 20 }),
  vol: P({ y: .1, tang: 74, haL: -6, haR: 6, geL: 16, geR: 26, chL: -45, chR: -45, epL: 0, epR: 0, adL: -46, adR: -46, coL: -20, coR: -20, cou: -52, poing: 5 }),
  attente: P({ epL: 4, epR: 4, adL: 33, adR: 33, coL: -8, coR: -8, ecL: 3, ecR: 3, poing: 18 }),
  chute: P({ tang: -28, roul: 20, haL: 60, haR: -10, geL: 60, geR: 80, epL: 150, epR: 120, adL: -30, adR: -40, coL: 10, coR: 20, dos: -15, poing: 5 }),
  tombe: P({ y: -.82, tang: 84, haL: 14, haR: 40, geL: 30, geR: 80, epL: 130, epR: 100, adL: 5, adR: -10, coL: 30, coR: 50, cou: -10, poing: 20 }),
  heurt: P({ tang: 38, haL: 50, geL: 60, haR: -10, geR: 70, epL: 70, epR: -40, adL: 0, adR: -20, coL: 20, coR: 20, dos: 20, cou: -20, poing: 10 }),
};
const R = Math.PI / 180, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), r1 = new THREE.Quaternion(), r2 = new THREE.Quaternion(), [t1, h, g, e, a1, a2, n1, but] = Array.from({ length: 8 }, () => new THREE.Vector3());
const rot = (...l) => { q1.identity(); for (const [ax, an] of l) q1.multiply(q2.setFromAxisAngle(ax, an * R)); return q1; };
export class Coureur {
  constructor(gltf, matiere) {
    this.g = new THREE.Group(); this.corps = gltf; this.g.add(gltf); this.os = {}; this.p = { ...POSES.attente }; this.matiere = matiere;
    gltf.updateMatrixWorld(true); gltf.traverse(o => { if (o.isBone) this.os[o.name] = { o, w: o.getWorldQuaternion(new THREE.Quaternion()), p: o.getWorldPosition(new THREE.Vector3()) }; if (o.isSkinnedMesh) { o.material = matiere; o.castShadow = true; o.frustumCulled = false; this.peau = o; } });
    for (const k in this.os) { const b = this.os[k], pa = this.os[b.o.parent.name]; b.pi = (pa ? pa.w : b.o.parent.getWorldQuaternion(new THREE.Quaternion())).clone().invert(); b.pos = b.o.position.clone(); }
    const d = (a, b) => this.os[b].p.clone().sub(this.os[a].p).normalize(); this.axe = {}; this.main = {}; for (const c of ['l', 'r']) {
      this.axe[c] = d('upperarm_' + c, 'lowerarm_' + c).cross(d('lowerarm_' + c, 'hand_' + c)).normalize();
      const doigt = d('middle_01_' + c, 'middle_03_' + c), large = d('pinky_01_' + c, 'index_01_' + c), paume = large.clone().cross(doigt).normalize(), pouce = d('thumb_01_' + c, 'thumb_03_' + c); if (paume.dot(this.os['thumb_03_' + c].p.clone().sub(this.os['index_01_' + c].p)) < 0) paume.negate();
      const bras = d('lowerarm_' + c, 'hand_' + c); this.main[c] = { plie: doigt.clone().cross(paume).normalize(), pouce: pouce.clone().cross(paume.clone().multiplyScalar(.8).add(doigt.clone().multiplyScalar(.5)).normalize()).normalize(), ferme: paume.clone().multiplyScalar(.6).add(doigt).cross(large.clone().negate()).normalize(), bras }; // le pouce avance devant la paume, puis se couche sur les doigts
    }
  }
  /** Reflet dans un sol poli : le même corps, retourné sous la route. */
  miroir() {
    const p = this.peau, m = p.material.clone(), h = this.hM = { value: 0 }, base = p.material.onBeforeCompile; m.side = THREE.DoubleSide; m.onBeforeCompile = s => { base(s); s.uniforms.hM = h; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float hM;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed.y=2.*hM-max(transformed.y,hM);'); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=.75;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'reflet';
    const r = this.r = new THREE.SkinnedMesh(p.geometry, m); r.bind(p.skeleton, p.bindMatrix); r.position.copy(p.position); r.quaternion.copy(p.quaternion); r.scale.copy(p.scale); r.frustumCulled = false; r.castShadow = r.receiveShadow = false; p.parent.add(r);
  }
  reflete(saut) { this.hM.value = -saut - this.corps.position.y; }
  met(nom, q) { const b = this.os[nom]; b.o.quaternion.copy(b.pi).multiply(q).multiply(b.w); }
  /** Applique la pose voulue. Quand l'allure change, l'écart avec la pose précédente s'efface en « duree » secondes, sans jamais ramollir la course. */
  vers(cible, dt, allure = '', duree = .16) {
    if (allure !== this.allure) { this.ecart = {}; for (const c in NUL) this.ecart[c] = this.p[c] - cible[c]; this.tE = 0; this.dE = duree; this.allure = allure; }
    this.tE = (this.tE ?? 1) + dt; const d = this.ecart ? 1 - ss(0, 1, this.tE / this.dE) : 0, dy = this.ecart ? 1 - ss(0, 1, this.tE / this.dE / (this.dE > .2 ? .62 : 1)) : 0; for (const c in NUL) this.p[c] = cible[c] + (d ? this.ecart[c] * (c === 'y' ? dy : d) : 0); // le bassin remonte avant les jambes
    this.tC = (this.tC ?? 9) + dt; const u = this.tC / .065; this.p.y -= (this.choc ?? 0) * u * Math.exp(1 - u); if (cible.pied) this.pied = cible.pied; this.tenue = Math.max(0, Math.min(1, (this.tenue ?? 0) + (cible.pied ? dt / .07 : -dt / .05))); this.applique();
  }
  /** Réception d'un saut : les jambes amortissent. */
  recoit(c) { this.choc = c; this.tC = 0; this.tenue = .75; }
  pose0() { this.ecart = null; this.allure = null; this.tenue = 0; this.choc = 0; }
  /** Position et orientation d'un os dans le repère du coureur. */
  lieu(o, p, r) { p.copy(o.position); r.copy(o.quaternion); for (let a = o.parent; a && a !== this.g; a = a.parent) { p.multiply(a.scale).applyQuaternion(a.quaternion).add(a.position); r.premultiply(a.quaternion); } }
  tourne(o, dq) { this.lieu(o.parent, t1, r1); o.quaternion.premultiply(r1).premultiply(dq).premultiply(r1.invert()); }
  oriente(nom, angle, w) { const b = this.os[nom]; this.lieu(b.o.parent, t1, r1); q3.setFromAxisAngle(X, angle * R).multiply(b.w).premultiply(r1.invert()); b.o.quaternion.slerp(q3, w); }
  tient(c, f, w) { // jambe pliée juste ce qu'il faut pour que la pointe du pied reste posée
    const pi = this.os['foot_' + c]; this.lieu(pi.o, e, r2); n1.copy(pi.p).sub(this.os['ball_' + c].p).applyAxisAngle(X, f.ta * R); but.set((c === 'l' ? 1 : -1) * .115, f.h + n1.y, f.z + n1.z).sub(e).multiplyScalar(w).add(e); this.plie(c);
    this.oriente('foot_' + c, f.ta, w); this.oriente('ball_' + c, Math.min(f.ta, 10) * .5 + Math.max(0, f.ta - 60), w);
  }
  plie(c) { // amène la cheville sur « but » en pliant hanche et genou
    const cu = this.os['thigh_' + c].o, mo = this.os['calf_' + c].o, pi = this.os['foot_' + c].o; this.lieu(cu, h, r2); this.lieu(mo, g, r2); this.lieu(pi, e, r2);
    const l1 = g.distanceTo(h), l2 = e.distanceTo(g), d = Math.min(but.distanceTo(h), (l1 + l2) * .997), pli = Math.PI - Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)))); a1.copy(g).sub(h).normalize(); a2.copy(e).sub(g).normalize(); const ici = a1.angleTo(a2); n1.copy(a1).cross(a2); if (n1.length() < .02) n1.copy(X); n1.normalize(); if (n1.x < .2) n1.copy(X);
    this.tourne(mo, q3.setFromAxisAngle(n1, pli - ici)); this.lieu(pi, e, r2); a1.copy(e).sub(h).normalize(); a2.copy(but).sub(h).normalize(); this.tourne(cu, q3.setFromUnitVectors(a1, a2));
  }
  applique() {
    const p = this.p; this.corps.position.set(p.x, p.y, 0); this.met('pelvis', rot([Y, p.lac], [X, p.tang], [Z, p.roul]));
    for (const n of ['spine_01', 'spine_02', 'spine_03']) this.met(n, rot([Y, p.vrille / 3], [X, p.dos / 3], [Z, p.penche / 3])); this.met('neck_01', rot([Y, -p.vrille * .45 - p.lac * .5], [X, p.cou * .5])); this.met('head', rot([Y, -p.vrille * .4 - p.lac * .5], [X, p.cou * .5]));
    for (const [c, C, s] of [['l', 'L', 1], ['r', 'R', -1]]) {
      // la jambe reste dans l'axe de la course quand le bassin tourne ; repliée, le tibia revient derrière la cuisse
      this.met('thigh_' + c, rot([Y, -p.lac], [X, -p['ha' + C]], [Z, s * p['ec' + C]])); this.met('calf_' + c, rot([X, p['ge' + C]], [Z, -s * 5 * ss(20, 80, p['ge' + C])])); this.met('foot_' + c, rot([X, -p['ch' + C]])); this.met('ball_' + c, rot([X, Math.min(0, p['ch' + C]) * .7]));
      this.met('clavicle_' + c, rot([Z, s * Math.max(0, -p['ad' + C]) * .25])); this.met('upperarm_' + c, rot([X, -p['ep' + C]], [Z, -s * p['ad' + C]], [Y, -s * p['ro' + C]])); this.met('lowerarm_' + c, rot([this.axe[c], p['co' + C]])); { const m = this.main[c]; this.met('hand_' + c, rot([m.bras, s * (p['to' + C] ?? 0)], [m.plie, 6])); }
      if (!this.simple || !this.mains) for (const f of ['index', 'middle', 'ring', 'pinky']) for (const i of ['01', '02', '03']) this.met(`${f}_${i}_${c}`, rot([this.main[c].plie, p.poing * (i === '01' ? .85 : 1.1)])); if (!this.simple || !this.mains) for (const i of ['01', '02', '03']) this.met(`thumb_${i}_${c}`, rot([this.main[c][i === '01' ? 'pouce' : 'ferme'], p.poing * (i === '01' ? .55 : .75)]));
    }
    this.mains = true;
    if (this.pied && this.tenue > 0) for (const [c, C] of [['l', 'L'], ['r', 'R']]) { const f = this.pied[C], w = f.w * this.tenue; if (w > .001) this.tient(c, f, w); }
    if (this.allure !== 'chute' && this.allure !== 'vol') for (const c of ['l', 'r']) { this.lieu(this.os['ball_' + c].o, n1, r2); this.lieu(this.os['foot_' + c].o, e, r2); const m = Math.max(.008 - n1.y, .05 - e.y); if (m > .001) { but.copy(e); but.y += m; this.plie(c); } } // jamais sous le sol
  }
}
/** Combinaison : tissu mat à fins plis, liseré de lumière. */
export const ORANGE = '#ff7a18';
export function combinaison(coul) {
  const m = new THREE.MeshStandardMaterial({ color: coul, roughness: .58, metalness: 0 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vO; float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fil(vec3 p){ float d=step(p.z,.0)*smoothstep(.0065,.003,abs(p.x))*step(.98,p.y); return d; }
float pli(vec3 p){ float a=n3(vec3(p.x*9.,p.y*30.+4.*n3(p*7.),p.z*9.)); float b=n3(p*vec3(26.,14.,26.)+7.); float g=smoothstep(.10,.0,abs(p.y-1.08))+smoothstep(.09,.0,abs(p.y-.56))+smoothstep(.07,.0,abs(p.y-.13))+smoothstep(.06,.0,abs(p.y-1.52)); float r=n3(vec3(p.x*6.,p.y*62.+6.*n3(p*9.),p.z*6.)); return a*.5+b*.25+r*g*.28; }`)
      .replace('#include <normal_fragment_maps>', `{ float e=.004, h0=pli(vO); vec3 dx=dFdx(vViewPosition), dy=dFdy(vViewPosition); float hx=dFdx(h0), hy=dFdy(h0); vec3 r1=cross(dy,normal), r2=cross(normal,dx); float d=dot(dx,r1); vec3 g=sign(d)*(hx*r1+hy*r2); normal=normalize(abs(d)*normal-.011*g); }`)
      .replace('#include <opaque_fragment>', `float bord=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); float pl=pli(vO); outgoingLight+=diffuseColor.rgb*(.13+bord*1.0); outgoingLight*=(.78+.38*pl)*(1.-.38*fil(vO));\n#include <opaque_fragment>`);
  }; return m;
}
