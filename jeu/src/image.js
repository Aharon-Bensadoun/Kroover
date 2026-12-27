// L'image finale : rendu en haute précision sans crénelage, lueur douce, netteté, grain anti-dégradés en bandes.
import * as THREE from 'three';
/** Ombres sans grain : une grille régulière de points filtrés au lieu d'un tirage par pixel. À appeler avant de créer les matières. */
export function ombresLisses(mobile) {
  const c = THREE.ShaderChunk.shadowmap_pars_fragment, a = c.indexOf('float phi = interleavedGradientNoise'), b = c.indexOf(') * 0.2;', a); if (a < 0 || b < 0) return; const n = mobile ? 1 : 2, l = [];
  let tot = 0; for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) { const p = (n + 1 - Math.abs(x)) * (n + 1 - Math.abs(y)); tot += p; l.push(`${p}.*texture(shadowMap,vec3(shadowCoord.xy+vec2(${x}.,${y}.)*radius,shadowCoord.z))`); }
  THREE.ShaderChunk.shadowmap_pars_fragment = c.slice(0, a) + `shadow=(${l.join('+')})/${tot}.;` + c.slice(b + 8);
}
const SOMMET = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Image_ {
  constructor(r, mobile) {
    this.r = r; this.ok = !!r.extensions.get('EXT_color_buffer_float') || !!r.extensions.get('EXT_color_buffer_half_float'); if (!this.ok) return;
    const T = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false }; this.hdr = new THREE.WebGLRenderTarget(4, 4, { ...T, depthBuffer: true, samples: 4 }); this.n = mobile ? 4 : 5; this.p0 = mobile ? 4 : 2; this.b = Array.from({ length: this.n }, () => new THREE.WebGLRenderTarget(4, 4, T));
    this.sc = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q); const M = (u, f, o) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: SOMMET, fragmentShader: f, depthTest: false, depthWrite: false, ...o });
    this.bas = M({ t: { value: null }, px: { value: new THREE.Vector2() }, seuil: { value: 0 } }, `varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float seuil; vec3 l(vec2 o){ vec3 c=min(texture2D(t,v+o*px).rgb,vec3(12.)); if(seuil>0.){ float m=max(c.r,max(c.g,c.b)); c*=smoothstep(seuil,seuil*2.6,m)/(1.+m*.12); } return c; }
      void main(){ vec3 c=l(vec2(0.))*.125; c+=(l(vec2(-1.,-1.))+l(vec2(1.,-1.))+l(vec2(-1.,1.))+l(vec2(1.,1.)))*.125; c+=(l(vec2(-2.,0.))+l(vec2(2.,0.))+l(vec2(0.,-2.))+l(vec2(0.,2.)))*.0625; c+=(l(vec2(-2.,-2.))+l(vec2(2.,-2.))+l(vec2(-2.,2.))+l(vec2(2.,2.)))*.03125; gl_FragColor=vec4(max(c,0.),1.); }`);
    this.haut = M({ t: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,v).rgb*4.; for(int i=0;i<4;i++){ vec2 o=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.); c+=texture2D(t,v+o*px).rgb*2.; vec2 d=i==0?vec2(1.,1.):i==1?vec2(-1.,1.):i==2?vec2(1.,-1.):vec2(-1.,-1.); c+=texture2D(t,v+d*px).rgb; } gl_FragColor=vec4(c/16.,1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
    this.fin = M({ t: { value: this.hdr.texture }, b: { value: this.b[0].texture }, px: { value: new THREE.Vector2() }, force: { value: .085 }, net: { value: .32 } }, `varying vec2 v; uniform sampler2D t,b; uniform vec2 px; uniform float force,net; float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec3 c=texture2D(t,v).rgb, n=texture2D(t,v+vec2(0.,px.y)).rgb, s=texture2D(t,v-vec2(0.,px.y)).rgb, e=texture2D(t,v+vec2(px.x,0.)).rgb, o=texture2D(t,v-vec2(px.x,0.)).rgb; vec3 lo=min(c,min(min(n,s),min(e,o))), hi=max(c,max(max(n,s),max(e,o)));
      c=clamp(c+(c-(n+s+e+o)*.25)*net,lo,hi); c+=texture2D(b,v).rgb*force; gl_FragColor=vec4(max(c,0.),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 g=gl_FragColor.rgb; float l=dot(g,vec3(.3,.59,.11)); g=mix(vec3(l),g,1.07); g=mix(g,g*g*(3.-2.*g),.16); g+=(h(gl_FragCoord.xy)+h(gl_FragCoord.xy+71.)-1.)/255.; gl_FragColor=vec4(g,1.); }`);
  }
  taille(w, h, part = 1) { if (!this.ok) return; this.fin.uniforms.net.value = .3 + .35 * Math.max(0, Math.min(1, 1 - part)); this.hdr.setSize(w, h); let k = this.p0; for (const b of this.b) { b.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))); k *= 2; } this.fin.uniforms.px.value.set(1 / w, 1 / h); }
  passe(m, cible) { this.q.material = m; this.r.setRenderTarget(cible); this.r.render(this.sc, this.cam); }
  rend(scene, cam) {
    const r = this.r; if (!this.ok) return r.render(scene, cam); r.setRenderTarget(this.hdr); r.render(scene, cam); const s = r.shadowMap.autoUpdate, ac = r.autoClear; r.shadowMap.autoUpdate = false; r.autoClear = false;
    let src = this.hdr; for (let i = 0; i < this.n; i++) { const u = this.bas.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.seuil.value = i ? 0 : 1.15; this.passe(this.bas, this.b[i]); src = this.b[i]; }
    for (let i = this.n - 1; i > 0; i--) { const u = this.haut.uniforms; u.t.value = this.b[i].texture; u.px.value.set(1 / this.b[i].width, 1 / this.b[i].height); this.passe(this.haut, this.b[i - 1]); }
    this.passe(this.fin, null); r.shadowMap.autoUpdate = s; r.autoClear = ac;
  }
}
