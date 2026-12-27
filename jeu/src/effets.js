// Étincelles, poussière, pluie, traînées de vitesse : des points de lumière dans un seul tampon.
import * as THREE from 'three';
export class Effets {
  constructor(scene, mobile) {
    const n = this.n = mobile ? 420 : 800; this.i = 0; this.d = Array.from({ length: n }, () => ({ v: 0 })); const g = this.geo = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3).fill(-999); this.c = new Float32Array(n * 4); this.t = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('coul', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('taille', new THREE.BufferAttribute(this.t, 1)); this.u = { h: { value: 800 } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u, vertexShader: 'attribute vec4 coul; attribute float taille; varying vec4 vC; uniform float h; void main(){ vC=coul; vec4 p=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=taille*h/max(.5,-p.z); }', fragmentShader: 'varying vec4 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,r); a*=a; float k=abs(vC.a); gl_FragColor=vec4(vC.rgb*a*k, vC.a<0.?0.:a*k);\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; this.m.renderOrder = 20; scene.add(this.m);
    const N = mobile ? 260 : 520, L = new Float32Array(N * 6); for (let i = 0; i < N; i++) { const x = (Math.random() - .5) * 26, y = Math.random() * 18, z = (Math.random() - .5) * 26; L.set([x, y, z, x + .06, y + .85, z], i * 6); } const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.BufferAttribute(L, 3)); this.pluie = new THREE.LineSegments(gl, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, a: { value: 0 }, o: { value: new THREE.Vector3() } }, vertexShader: 'uniform float uT; uniform vec3 o; void main(){ vec3 p=position; p.y=mod(p.y-uT*26.-o.y,18.)-3.; p.xz=mod(p.xz-o.xz+13.,26.)-13.; gl_Position=projectionMatrix*viewMatrix*vec4(p+o,1.); }', fragmentShader: 'uniform float a; void main(){ gl_FragColor=vec4(.75,.78,1.,a*.32); }' })); this.pluie.frustumCulled = false; this.pluie.visible = false; scene.add(this.pluie);
  }
  /** k > 0 : lumière qui s'ajoute ; sinon matière (poussière). */
  jette(pos, n, coul, { v = 3, haut = 2, vie = .7, taille = .12, g = 6, lum = true, a = 1, suite = null, ecart = .2 } = {}) {
    const c = new THREE.Color(coul); for (let i = 0; i < n; i++) { const k = this.i = (this.i + 1) % this.n, d = this.d[k]; Object.assign(d, { v: vie * (.6 + Math.random() * .7), V: vie, x: (Math.random() - .5) * 2 * v, y: haut * (.4 + Math.random()), z: (Math.random() - .5) * 2 * v, g, a: (lum ? -1 : 1) * a, t: taille * (.6 + Math.random() * .8), lum }); if (suite) { d.x += suite.x; d.y += suite.y; d.z += suite.z; }
      this.p.set([pos.x + (Math.random() - .5) * ecart * 2, pos.y + (Math.random() - .5) * ecart * 2, pos.z + (Math.random() - .5) * ecart * 2], k * 3); this.c.set([c.r, c.g, c.b, 0], k * 4); }
  }
  maj(dt, orage, pos) {
    for (let k = 0; k < this.n; k++) { const d = this.d[k]; if (d.v <= 0) { this.t[k] = 0; continue; } d.v -= dt; d.y -= d.g * dt; this.p[k * 3] += d.x * dt; this.p[k * 3 + 1] += d.y * dt; this.p[k * 3 + 2] += d.z * dt; const f = Math.max(0, d.v / d.V); this.c[k * 4 + 3] = d.a * Math.min(1, f * 1.6); this.t[k] = d.lum ? d.t * (.4 + f * .6) : d.t * (1.9 - f); }
    for (const a of ['position', 'coul', 'taille']) this.geo.attributes[a].needsUpdate = true;
    const p = this.pluie; p.visible = orage > .05; p.material.uniforms.uT.value += dt; p.material.uniforms.a.value = orage; p.material.uniforms.o.value.copy(pos);
  }
}
