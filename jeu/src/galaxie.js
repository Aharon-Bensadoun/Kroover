// Carte Galaxie : six rubans de verre et de néon dans l'espace, et les six coureurs de Kroov, chacun sur le sien.
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { LARGE, bombe } from './chemin.js';
import { vivant, Lot, U, PLI } from './matiere.js';
import { feu, FEU_V, FEU_F } from './formes.js';
import { Monde, TR, ailes, al } from './monde.js';
import { Coureur, combinaison, course, cycle } from './coureur.js';
import * as O from './objets_galaxie.js';
const V = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Matrix4(), E = new THREE.Vector3(), Q = new THREE.Quaternion(), C = c => new THREE.Color(c);
/** Les rubans : couleur, place, demi-largeur. Le numéro 2 est la piste du joueur. */
export const RUBANS = [{ c: '#ff0f2e', x: -12.7, l: 2.05, r: -2 }, { c: '#8a1cff', x: -7.5, l: 2.05, r: -1 }, { c: '#0a3dff', x: 0, l: LARGE, r: 0 }, { c: '#0fdc3c', x: 7.5, l: 2.05, r: 1 }, { c: '#ffc400', x: 12.7, l: 2.05, r: 2 }, { c: '#ff7206', x: 17.9, l: 2.05, r: 3 }, { c: '#ffd9e6', x: -15.7, l: .07, r: -2.4 }, { c: '#ffe6d9', x: -16.7, l: .05, r: -2.7 }, { c: '#e2ffe6', x: 20.9, l: .07, r: 3.4 }];
const place = (R, s) => { const c = Math.sign(R.r), n = Math.abs(R.r); return [R.x + c * n * .55 * (1 + Math.sin(s * .017 + c * 1.3)), n ? -.1 - n * .1 + n * .34 * Math.sin(s * .023 + c * 2.1) : 0]; };
const VISTA = matchMedia('(pointer:coarse)').matches ? 168 : 228;
export class MondeGalaxie extends Monde {
  batit(tex, mod, mobile) {
    const scene = this.scene; this.mobile = mobile; this.reflet = { t: { value: tex.galaxie }, dir: { value: new THREE.Vector3(0, .15, -1) }, dr: { value: new THREE.Vector3(1, 0, 0) }, ht: { value: new THREE.Vector3(0, 1, 0) }, ta: { value: .2 } };
    this.mRuban = vivant(new THREE.MeshStandardMaterial({ color: '#05030b', roughness: .2, metalness: .1, transparent: true, side: THREE.DoubleSide, fog: false }), s => {
      Object.assign(s.uniforms, { gT: this.reflet.t, gD: this.reflet.dir, gR: this.reflet.dr, gH: this.reflet.ht, gA: this.reflet.ta }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 teinte; attribute vec4 plan; varying vec3 vT, vW; varying vec4 vR; varying float vD;').replace('mvPosition.xyz=plie(mvPosition.xyz);', 'vD=dot(mvPosition.xyz-uJ,uF); mvPosition.xyz=plie(mvPosition.xyz); vW=mvPosition.xyz; vT=teinte; vR=plan;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vT, vW; varying vec4 vR; varying float vD; uniform float uT, gA; uniform sampler2D gT; uniform vec3 gD, gR, gH;
float hr(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float nr(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hr(i),hr(i+vec2(1,0)),f.x),mix(hr(i+vec2(0,1)),hr(i+vec2(1,1)),f.x),f.y); }
float tr(float d,float w){ float a=fwidth(d)*.9+.002; return clamp((w+a-abs(d))/(2.*a),0.,1.)*min(1.,w/a+.12); }`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=0.;').replace('#include <opaque_fragment>', `{ float x=vR.x, s=vR.y, l=vR.z, e=l-abs(x), centre=step(3.,l), loin=smoothstep(${VISTA}.,${(VISTA * .62).toFixed(1)},vD);
if(l<.2) { outgoingLight=vT*1.5; diffuseColor.a=loin; }
else if(vR.w>.5) { outgoingLight=vT*(.15+1.1*vR.x); diffuseColor.a=loin; }
else { vec3 c=vT, vif=mix(c,vec3(.86,.94,1.),centre>.5?.30:.16); float onde=pow(.5+.5*sin(s*.16-uT*5.),14.);
float fil=pow(nr(vec2(x*5.,s*.05-uT*.55)),3.)*.9+pow(nr(vec2(x*17.+4.,s*.11-uT*1.2)),6.)*1.6;
float bande=smoothstep(.12,.3,e)*smoothstep(1.02,.7,e), l1=tr(e-.1,.05), l2=tr(e-.92,.026), l3=centre*tr(e-1.12,.02);
vec3 lu=c*(centre>.5?.19:.075)*(1.+.5*nr(vec2(x*.7,s*.09))); lu+=c*bande*(.42+.5*fil+.5*onde); lu+=c*exp(-max(e-.1,0.)*3.4)*.42; lu+=c*fil*.16*smoothstep(.9,1.4,e);
lu+=vif*l1*(1.75+1.5*onde)+vif*(l2*1.15+l3*.9); lu+=centre*vif*tr(abs(x)-1.1,.022)*step(.45,fract(s*.25))*.85;
vec3 R=reflect(normalize(vW-cameraPosition),normalize(vec3((nr(vec2(x*2.,s*.7))-.5)*.008,1.,(nr(vec2(x*2.+9.,s*.7))-.5)*.02))); float k=dot(R,gD); vec2 q=vec2(dot(R,gR),dot(R,gH))/max(k,.01)/gA; if(k>0.&&abs(q.x)<1.&&abs(q.y)<1.) lu+=texture2D(gT,.5+.5*q).rgb*.3*smoothstep(1.,.7,max(abs(q.x),abs(q.y)));
outgoingLight+=lu; float bri=max(l1,max(l2,l3)); diffuseColor.a=mix(centre>.5?.86:.76,1.,max(bri,bande*.4))*loin; } }
#include <opaque_fragment>`);
    }); this.mRuban.customProgramCacheKey = () => 'ruban';
    const neon = O.matNeon(), roc = O.matNeon(false, true), mir = O.matNeon(true), L = (g, n, ombre = true, refl = false, mat = neon) => { const l = new Lot(scene, g, mat, n, ombre); return refl ? l.miroir(scene, mir) : l; }, fin = mobile ? 9 : 16;
    this.lots = { muret: L(O.haie(), 60, true, true), poutre: L(O.barrage(), 14, true, true), portique: L(O.portique(), 8, true, true), cloche: L(O.planete(), 8), corde: L(O.corde(), 8, false), rocher: L(O.meteore(fin, 1), 12, true, true, roc), porte: L(O.porte(), 6, false, true), soleil: L(O.etoile(), 200), perle: L(O.aimant(), 6), amulette: L(O.bouclier(), 6), coffre: L(O.capsule(), 6), seuil: L(O.seuil(), 40, false), cerceau: L(O.cerceau(), 6, false), roche: L(O.meteore(mobile ? 5 : 8, 0, 4), 90, false, false, roc), lave: L(O.meteore(mobile ? 6 : 9, 1, 9), 24, false, false, roc) };
    this.lots.ailes = new Lot(scene, ailes(), vivant(new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: .4, side: THREE.DoubleSide, emissive: '#cfe4ff', emissiveIntensity: .5 })), 6);
    this.lots.feu = new Lot(scene, feu(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: PLI + FEU_V, fragmentShader: FEU_F.replace(/#include <tonemapping_fragment>/, 'gl_FragColor.rgb=vec3(gl_FragColor.b*.9+gl_FragColor.r*.42,gl_FragColor.g*.75,gl_FragColor.r*1.35);\n#include <tonemapping_fragment>').replace('gl_FragColor=vec4(k,no); return;', 'gl_FragColor=vec4(k.r*.5+k.b,k.g*.7,k.r*1.3,no); return;') }), 14, false);
    // poussière d'étoiles qui défile
    const n = mobile ? 220 : 480, P = new Float32Array(n * 3), K = new Float32Array(n); for (let i = 0; i < n; i++) { P.set([Math.random() * 90, Math.random() * 46, Math.random() * 90], i * 3); K[i] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('k', new THREE.BufferAttribute(K, 1)); this.uP = { ...U, h: { value: 800 } };
    this.poudre = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.uP, vertexShader: 'attribute float k; uniform vec3 uJ; uniform float uT,h; varying vec3 vC; void main(){ vec3 b=vec3(90.,46.,90.), p=mod(position-uJ+b*.5,b)-b*.5+uJ; vec4 q=viewMatrix*vec4(p,1.); float d=-q.z; vC=mix(mix(vec3(.45,.6,1.),vec3(1.,.55,.9),step(.6,k)),vec3(1.,.85,.6),step(.85,k))*smoothstep(45.,22.,length(p-uJ))*smoothstep(1.5,5.,d)*(.6+.4*sin(uT*3.+k*40.)); gl_PointSize=min(6.,(.022+.03*k*k)*h/max(1.,d)); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*pow(max(0.,1.-r),1.6)*1.6,1.); }' })); this.poudre.frustumCulled = false; scene.add(this.poudre);
  }
  teinte(ciel) { const d = ciel.dirG, r = this.reflet; r.dir.value.copy(d); r.dr.value.set(-d.z, 0, d.x).normalize(); r.ht.value.crossVectors(r.dr.value, d).normalize(); r.ta.value = ciel.taG; }
  /** Les cinq autres coureurs, chacun sur son ruban. */
  equipe(modele, avecOmbre) {
    this.amis = RUBANS.slice(0, 6).map((R, i) => ({ R, i })).filter(a => a.i !== 2).map(({ R, i }, n) => { const m = combinaison(['#2fdc48', '#ffcf1c', '', '#ff2036', '#9434ff', '#1f74ff'][i]), c = new Coureur(clone(modele), m); c.simple = true; c.peau.castShadow = avecOmbre; c.miroir(); this.scene.add(c.g); return { R, c, ph: n * .37, d: 0, v: 0, n }; });
  }
  pas(a, s, x, y) { this.par.chemin.matrice(s, x, y, Math.PI, 1, M); M.decompose(a.c.g.position, a.c.g.quaternion, a.c.g.scale); }
  anime(dt, j, cam, h) {
    this.uP.h.value = h; if (!this.amis) return; const t = this.t, tan = Math.tan(cam.fov * Math.PI / 360) * cam.aspect, pret = Math.min(1, j.s0 / 60), vit = j.mort ? 0 : j.v; this.tour = (this.tour ?? 0) + 1;
    for (const a of this.amis) {
      const vu = Math.max(3.5, Math.min(36, Math.abs(a.R.x) * 1.12 / tan - 5)), but = (3 + (vu - 3) * pret) + (2.2 + vu * .16) * Math.sin(t * (.23 + a.n * .04) + a.n * 2.1) * pret; if (a.neuf !== this.par) { a.neuf = this.par; a.d = but; a.sP = 0; a.v = 0; } const d0 = a.d; a.d += (but - a.d) * (1 - Math.exp(-dt * .9)); a.v += (Math.max(j.mort ? 11 : 0, vit + (dt ? (a.d - d0) / dt : 0)) - a.v) * (1 - Math.exp(-dt * 6)); if (j.mort) a.d += a.v * dt;
      a.ph += a.v * dt / Math.max(.3, cycle(a.v)); const s = j.s + a.d, [x, y] = place(a.R, s); this.pas(a, s, x, y - bombe(x) + bombe(a.R.x)); a.dt = (a.dt ?? 0) + dt; if (!this.mobile || (this.tour + a.n) % 2 === 0) { a.c.vers(course(a.ph, Math.max(.5, a.v)), a.dt, 'course'); a.dt = 0; } a.c.reflete(0);
    }
  }
  pose(c, h = 0) {
    const ch = this.par.chemin, t = this.t;
    switch (c.type) {
      case 'muret': return ch.matrice(c.s, c.x, 0, 0, 1, M);
      case 'poutre': return ch.matrice(c.s, 0, -bombe(0), 0, 1, M);
      case 'cloche': return ch.matrice(c.s, 0, -.1, 0, 1, M);
      case 'voile': return ch.matrice(c.s, 0, 0, 0, 1, M);
      case 'perle': return ch.matrice(c.s, c.x, .85 + Math.sin(t * 3) * .1, t * 1.6, .95, M);
      case 'soleil': return ch.matrice(c.s, c.x, c.h + Math.sin(t * 3 + c.s) * .05, t * 2.6 + c.s * .3, .82, M);
      case 'amulette': return ch.matrice(c.s, c.x, .35 + Math.sin(t * 3) * .1, Math.sin(t * 1.6) * .7, .95, M);
      case 'coffre': return ch.matrice(c.s, c.x, .3 + Math.sin(t * 3) * .07, t * .9, .9, M);
    } return super.pose(c, h);
  }
  troncon(k) {
    const par = this.par, ch = par.chemin, s0 = k * TR, o = { mailles: [], places: [] }; this.tr.set(k, o); const pos = new THREE.Vector3(), rot = new THREE.Quaternion(), p = [], no = [], co = [], pl = [], ix = [], trou = s => par.trous.some(t => s >= t.s0 && s < t.s1);
    const pt = (x, y, n, c, a, b, l, w) => { V.set(x, y, 0).applyQuaternion(rot).add(pos); N.copy(n).applyQuaternion(rot); p.push(V.x, V.y, V.z); no.push(N.x, N.y, N.z); co.push(c.r, c.g, c.b); pl.push(a, b, l, w); }, haut = new THREE.Vector3(0, 1, 0), coul = RUBANS.map(R => C(R.c)); let base = 0; const rang = [];
    for (let i = 0; i <= TR; i++) {
      const s = s0 + i; ch.repere(s, pos, rot); let q = 0;
      RUBANS.forEach((R, r) => {
        const [cx, cy] = place(R, s), F = r === 2 ? 8 : R.l < .2 ? 1 : 2, y = x => r === 2 ? bombe(x) : cy + bombe(R.x); const d = q; for (let j = 0; j <= F; j++) { const x = -R.l + 2 * R.l * j / F; pt(cx + x, y(x), haut, coul[r], x, s, R.l, 0); q++; } if (!i) rang.push([d, F, r === 2]);
        if (R.l > .2) for (const c of [-1, 1]) { const e = q; N.set(c, 0, 0); const n = new THREE.Vector3(c, 0, 0); pt(cx + c * R.l, y(R.l), n, coul[r], 1, s, R.l, 1); pt(cx + c * R.l * .985, y(R.l) - .26, n, coul[r], 0, s, R.l, 1); q += 2; if (!i) rang.push([e, 1, r === 2]); }
      }); base = q;
    }
    for (let i = 0; i < TR; i++) for (const [d, F, piste] of rang) if (!(piste && trou(s0 + i))) for (let j = 0; j < F; j++) { const a = i * base + d + j; ix.push(a, a + 1, a + base, a + 1, a + base + 1, a + base); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('teinte', new THREE.Float32BufferAttribute(co, 3)); g.setAttribute('plan', new THREE.Float32BufferAttribute(pl, 4)); g.setIndex(ix); const m = new THREE.Mesh(g, this.mRuban); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = -2; this.scene.add(m); o.mailles.push(m);
    for (const t of par.trous) for (const s of [t.s0, t.s1]) if (s >= s0 && s < s0 + TR) this.place(o, 'seuil', ch.matrice(s, 0, -.04, 0, 1, M));
    if (k % 13 === 6) this.place(o, 'cerceau', ch.matrice(s0 + 5, 0, 0, 0, 1, M));
    for (let i = 0; i < 4; i++) { const a = al(k * 7.3 + i * 3.1), c = al(k * 3.7 + i) < .5 ? -1 : 1, x = c * ((c > 0 ? 27 : 22) + a * a * 46), e = .35 + 2.6 * Math.pow(al(k + i * 9.7), 3) * (1 + a); this.place(o, al(k * 1.9 + i * 5) < .22 ? 'lave' : 'roche', ch.matrice(s0 + al(i * 4.4 + k) * TR, x, -9 + al(k * 2.3 + i) * 22, a * 9, E.set(e * 1.25, e, e), M, a * 6, a * 4)); }
  }
  faitVoile(c) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(5.35, 48).translate(0, 3.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...U, ouvert: { value: 0 } }, vertexShader: PLI + 'varying vec2 vU; void main(){ vU=uv*2.-1.; vec4 w=modelMatrix*vec4(position,1.); w.xyz=plie(w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec2 vU; uniform float uT, ouvert; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} void main(){ float r=length(vU), a=atan(vU.y,vU.x)+3./(r+.25)-uT*1.6; vec2 q=vec2(cos(a),sin(a)); float f=n(q*2.4+r*3.)*.6+n(q*6.-uT)*.4; vec3 c=mix(vec3(.45,.12,1.),vec3(1.,.42,.75),f); c=mix(c,vec3(1.,.8,.4),smoothstep(.55,.0,r)); float k=.16+.75*pow(f,2.5)+.6*exp(-r*5.)+.5*smoothstep(.8,1.,r); gl_FragColor=vec4(c*k*(1.-ouvert)*(1.+ouvert*3.),1.); }` }));
    this.par.chemin.matrice(c.s, 0, 0, 0, 1, m.matrix); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 4; this.scene.add(m); return m;
  }
}
// ---------- le ciel
const H = [ // couleurs de l'espace au fil de la course
  { s: 0, haut: '#04020f', bas: '#170a3a', a: '#5a1fc0', b: '#1b3fb8', lum: '#ffe9ff', li: 2.9, amb: '#a99cff', sol: '#ff7a2a', ai: 1.15 }, { s: 700, haut: '#02051a', bas: '#0a1c52', a: '#1450d0', b: '#0a90b8', lum: '#e6f1ff', li: 3., amb: '#93b4ff', sol: '#ff7a2a', ai: 1.15 },
  { s: 1400, haut: '#0e0216', bas: '#3b0a40', a: '#d01c86', b: '#5a20c8', lum: '#ffe2ee', li: 2.9, amb: '#dc9cff', sol: '#ff6a3a', ai: 1.1 }, { s: 2050, haut: '#010c12', bas: '#06323a', a: '#0fa878', b: '#1a50c8', lum: '#e4fff4', li: 2.9, amb: '#8cd8ff', sol: '#ff8a2a', ai: 1.1 },
  { s: 2750, haut: '#12050a', bas: '#4a1a18', a: '#ff6a20', b: '#c0207a', lum: '#fff0d8', li: 3.2, amb: '#ffb08c', sol: '#ff7a2a', ai: 1.15 }, { s: 3300, haut: '#04020f', bas: '#170a3a', a: '#5a1fc0', b: '#1b3fb8', lum: '#ffe9ff', li: 2.9, amb: '#a99cff', sol: '#ff7a2a', ai: 1.15 }];
for (const h of H) for (const k of ['haut', 'bas', 'a', 'b', 'lum', 'amb', 'sol']) h[k] = C(h[k]);
export class CielGalaxie {
  constructor(scene, tex, mod, mobile) {
    this.scene = scene; this.g = new THREE.Group(); scene.add(this.g); this.cap = 0; this.e = {}; for (const k in H[0]) this.e[k] = H[0][k].isColor ? H[0][k].clone() : H[0][k]; Object.assign(this.e, { orage: 0, brume: C('#05020e'), soleil: C('#ffd9f0') }); scene.fog = new THREE.Fog(this.e.brume, 90, 250); this.dirG = new THREE.Vector3(0, .15, -1); this.taG = .2;
    const e = this.e, u = this.u = { haut: { value: e.haut }, bas: { value: e.bas }, ca: { value: e.a }, cb: { value: e.b }, uT: U.uT, voie: { value: tex.voielactee } }; tex.voielactee.wrapS = THREE.RepeatWrapping;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 v; uniform vec3 haut,bas,ca,cb; uniform float uT; uniform sampler2D voie;
      vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); } float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); float r=0.; for(int k=0;k<8;k++){ vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1); vec3 w=mix(1.-f,f,o); r+=h33(i+o).x*w.x*w.y*w.z; } return r; }
      // px : taille d'un pixel, mesurée une fois sur la direction (jamais dans la grille : elle saute d'une case à l'autre et dessinerait leurs bords) ; mg : place libre autour de l'étoile, pour qu'elle s'éteigne avant le bord de sa case
      vec3 etoiles(vec3 d,float pd,float N,float seuil,float t){ vec3 p=d*N, i=floor(p), h=h33(i); if(h.x<seuil) return vec3(0.); vec3 c=normalize(i+.25+.5*h33(i+7.)); vec3 o=c*N-i; o=min(o,1.-o); float mg=min(o.x,min(o.y,o.z)); if(mg<=.02) return vec3(0.); float a=length(d-c)*N, px=pd*N+.0001, r=t*(.5+h.y); float k=smoothstep(r+px,max(0.,r-px),a)*min(1.,r*r/(px*px)+.25)+exp(-a*a/(r*r*10.))*.12; k*=smoothstep(mg,mg*.4,a); vec3 col=h.z<.55?vec3(.85,.9,1.):h.z<.7?vec3(1.,.75,.5):h.z<.8?vec3(1.,.25,.3):h.z<.88?vec3(.3,1.,.75):h.z<.95?vec3(.45,.55,1.):vec3(1.,.4,1.); return col*k*(.7+.3*sin(uT*(1.+h.y*3.)+h.z*60.))*(.35+h.y*h.y*2.2); }
      void main(){ vec3 d=normalize(v); float y=d.y; vec3 c=mix(bas,haut,smoothstep(-.05,.55,abs(y)))*.55; float n=n3(d*3.2+vec3(0.,uT*.006,0.)), m=n3(d*7.+n*2.+4.), f=n3(d*16.+m*2.); float g=smoothstep(.42,.85,n*.6+m*.3+f*.12); c+=mix(ca,cb,smoothstep(.3,.7,n3(d*2.1+9.)))*g*g*.55; c*=.75+.5*f;
      vec2 q=vec2(atan(d.x,-d.z)/6.2832*3.+.5,(y-.12)*.95+.5); vec3 t=texture2D(voie,q).rgb; c+=t*mix(vec3(1.),ca*2.2,.45)*.9*smoothstep(.62,.4,abs(q.y-.5));
      float pd=max(length(dFdx(d)),length(dFdy(d)))*.9; c+=etoiles(d,pd,30.,.93,.030)*2.+etoiles(d,pd,70.,.90,.036)*1.3+etoiles(d,pd,140.,.88,.05)*.8; gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); this.dome.renderOrder = -10; this.g.add(this.dome);
    // images du ciel, ajoutées en lumière
    const img = (t, w, az, el, d, k, ordre) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: t }, k: { value: k }, uT: U.uT }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform float k,uT; void main(){ vec3 c=texture2D(t,v).rgb; float r=length(v-.5)*2.; vec2 g=v*150.; float s=fract(sin(dot(floor(g),vec2(12.99,78.23)))*43758.5); c*=1.+.5*max(0.,sin(uT*2.+s*400.))*step(.9,s)*smoothstep(.48,.05,length(fract(g)-.5)); gl_FragColor=vec4(c*(.55+c)*k*smoothstep(1.,.72,r),1.);\n#include <colorspace_fragment>\n}' })); m.scale.setScalar(w); m.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, -Math.cos(az) * Math.cos(el) * d); m.lookAt(0, 0, 0); m.renderOrder = ordre; this.g.add(m); return m; };
    this.gal = img(tex.galaxie, 330, -.05, .2, 720, .8, -8); this.neb = img(tex.nebuleuse, 230, -.46, .24, 780, .9, -9); this.neb2 = img(tex.nebuleuse, 300, 2.2, .3, 800, .8, -9); this.gal2 = img(tex.galaxie, 210, -2., .35, 800, .8, -9);
    // croissants de lune et géante aux anneaux
    this.lunes = [[.2, .335, 11, '#d9e2ff', 0], [.34, .22, 15, '#ffeedd', 0], [-.3, .375, 8, '#cfd4ff', 0], [.62, .33, 62, '#ffffff', 1], [-1.2, .2, 48, '#ffffff', 1]].map(([az, el, r, c, texte]) => { const d = 640, m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.ShaderMaterial({ fog: false, uniforms: { c: { value: C(c) }, t: { value: tex.planete }, k: { value: texte }, uT: U.uT }, vertexShader: 'varying vec3 n; varying vec2 v; varying vec3 p; void main(){ n=normalize(normalMatrix*normal); v=uv; vec4 q=modelViewMatrix*vec4(position,1.); p=q.xyz; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec3 n,p; varying vec2 v; uniform vec3 c; uniform sampler2D t; uniform float k,uT; void main(){ vec3 N=normalize(n), l=normalize(mix(vec3(-.8,.45,-.2),vec3(-.62,.4,.62),k)); float d=smoothstep(-.02,.45,dot(N,l)), b=pow(1.-max(0.,dot(N,-normalize(p))),3.); vec3 q=mix(c,texture2D(t,v+vec2(uT*.002,0.)).rgb,k); gl_FragColor=vec4(q*(d*1.25+.012)+vec3(.45,.35,1.)*b*(d*.9+.05),1.);\n#include <colorspace_fragment>\n}' })); m.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, -Math.cos(az) * Math.cos(el) * d); m.rotation.z = .4; m.renderOrder = -6; this.g.add(m); if (texte) { const a = new THREE.Mesh(new THREE.RingGeometry(r * 1.35, r * 2.15, 96), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 v; void main(){ float r=(length(v)/${r.toFixed(1)}-1.35)/.8; float f=.5+.5*sin(r*38.+sin(r*90.)); float a=smoothstep(0.,.08,r)*smoothstep(1.,.85,r)*(.25+.6*f)*step(.05,abs(r-.62)+.02); gl_FragColor=vec4(mix(vec3(.75,.6,1.),vec3(1.,.8,.7),f)*.75,a*.8);\n#include <colorspace_fragment>\n}` })); a.rotation.set(1.25, .25, 0); a.renderOrder = -5; m.add(a); } return m; });
    this.g.add(this.loin = this.ruban());
    this.hemi = new THREE.HemisphereLight(); scene.add(this.hemi); this.sol = new THREE.DirectionalLight(); this.sol.castShadow = true; const o = this.sol.shadow; o.mapSize.set(mobile ? 1024 : 3072, mobile ? 1024 : 3072); Object.assign(o.camera, { left: -16, right: 16, top: 26, bottom: -12, near: 1, far: 90 }); o.bias = -.0005; o.normalBias = .035; o.radius = mobile ? 1.4 : 2.4; scene.add(this.sol, this.sol.target); this.contre = new THREE.DirectionalLight('#b48cff', 2.2); scene.add(this.contre, this.contre.target);
  }
  /** Au loin, la route arc-en-ciel continue en lacets jusqu'à la galaxie. */
  ruban() {
    const c = new THREE.CatmullRomCurve3([[8, -40, -215], [40, -22, -290], [110, 2, -390], [70, 24, -470], [-60, 36, -500], [-170, 46, -530], [-215, 58, -590], [-150, 70, -650], [-20, 80, -670], [90, 90, -660], [135, 100, -690], [80, 112, -730], [-30, 126, -735]].map(p => new THREE.Vector3(...p))), n = 320, P = [], T = [], ix = [], A = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const u = i / n; c.getPoint(u, A); c.getTangent(u, t); l.set(-t.z, 0, t.x).normalize(); const w = 25 * Math.pow(1 - u, .8) + 3.5; for (const k of [-1, 1]) { P.push(A.x + l.x * w * k, A.y + w * .12 * k * Math.sin(u * 12), A.z + l.z * w * k); T.push(k * .5 + .5, u); } if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, c: { value: RUBANS.slice(0, 6).map(R => C(R.c)) } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uT; uniform vec3 c[6]; void main(){ float x=v.x*6., i=min(5.,floor(x)), f=fract(x); vec3 k=c[0]; for(int j=1;j<6;j++) if(float(j)<=i) k=c[j]; float w=fwidth(x), b=mix(smoothstep(.5,.36,abs(f-.5))*(.35+1.6*smoothstep(.16,.42,abs(f-.5))),.8,smoothstep(.25,.8,w)); float p=1.+1.2*pow(.5+.5*sin(v.y*46.-uT*2.2),10.); gl_FragColor=vec4(k*b*p*1.15*smoothstep(0.,.12,v.y)*smoothstep(1.,.86,v.y),1.);\n#include <colorspace_fragment>\n}' })); m.renderOrder = -7; m.frustumCulled = false; return m;
  }
  /** Bandes de lumière que le métal et le verre reflètent. */
  studio(es) { for (const [c, k, a, h] of [['#ffffff', 5, 2.6, .9], ['#3a8bff', 7, 1.4, .25], ['#ff3fae', 6, -1.4, .25], ['#ff8a2a', 5, 0, -.5], ['#a86bff', 6, 3.6, .5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 130), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: THREE.DoubleSide, fog: false })); m.position.set(Math.sin(a) * 500, h * 500, -Math.cos(a) * 500); m.lookAt(0, 0, 0); es.add(m); } }
  maj(dt, s, pos, cap) {
    const m = ((s % 3300) + 3300) % 3300; let i = 0; while (i < H.length - 2 && H[i + 1].s <= m) i++; const a = H[i], b = H[i + 1], t = THREE.MathUtils.smoothstep((m - a.s) / (b.s - a.s), .35, 1), e = this.e; for (const k in a) if (a[k].isColor) e[k].lerpColors(a[k], b[k], t); else e[k] = a[k] + (b[k] - a[k]) * t; e.brume.copy(e.bas).multiplyScalar(.25);
    this.cap += (cap - this.cap) * (1 - Math.exp(-dt * .8)); this.g.position.set(pos.x, 0, pos.z); this.g.rotation.y = this.cap; this.dome.rotation.y = -this.cap; this.scene.fog.color.copy(e.brume);
    const p = Math.min(1, m / 3000), T = U.uT.value, w = 300 + 260 * p; this.gal.scale.setScalar(w); this.gal.rotation.z = Math.sin(T * .05) * .05; this.dirG.copy(this.gal.position).applyAxisAngle(N.set(0, 1, 0), this.cap); this.taG = w / 2 / 720; this.dirG.normalize(); this.neb.rotation.z = T * .004;
    this.hemi.color.copy(e.amb); this.hemi.groundColor.copy(e.sol); this.hemi.intensity = e.ai; this.sol.color.copy(e.lum); this.sol.intensity = e.li; const az = this.cap + 2.35; this.sol.target.position.copy(pos); this.sol.position.set(-Math.sin(az) * 26, 30, -Math.cos(az) * 26).add(pos); this.contre.target.position.copy(pos); this.contre.color.copy(e.a).lerp(C('#ffffff'), .35); this.contre.position.set(-Math.sin(this.cap + .5) * 30, 14, -Math.cos(this.cap + .5) * 30).add(pos);
  }
}
