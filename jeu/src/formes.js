// Formes lisses calculées ici : épines de jade et lanternes. Elles reviennent partout, elles doivent être parfaites.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { vivant } from './matiere.js';
const BR3 = 'float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));} float nn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}';
/** Une grande griffe de jade recourbée, 1 m de haut, large dans le sens de la route. */
export function epine(mobile) {
  const N = mobile ? 14 : 22, K = mobile ? 14 : 22, p = [], ix = [], T = Math.PI * 2;
  for (let i = -1; i <= N; i++) { const pied = i < 0 ? .42 : 0, t = Math.max(0, i) / N, u = 1 - Math.pow(1 - t, 1.25), y = -.06 + u * 1.06, cx = .12 - .52 * Math.pow(u, 2.1), l = .295 * Math.pow(Math.max(0, 1 - Math.pow(u, 1.7)), .72) * (1 + .22 * Math.exp(-u * 9)), e = .125 * Math.pow(Math.max(0, 1 - Math.pow(u, 1.8)), .7) * (1 + .35 * Math.exp(-u * 9)); for (let j = 0; j < K; j++) { const a = j / K * T, c = Math.cos(a), s = Math.sin(a); p.push(cx + c * l, y - pied - c * l * .55 * u, Math.sign(s) * Math.pow(Math.abs(s), 1.25) * e); } }
  for (let i = 0; i <= N; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K; ix.push(a, a + K, b, b, a + K, b + K); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const JADE = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying float vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vG=0.;\n#ifdef USE_INSTANCING\nvG=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*437.5);\n#endif');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying float vG;\n' + BR3)
    .replace('#include <map_fragment>', `float vn=nn(vec3(vO.x*7.,vO.y*3.2,vO.z*7.)+vG*9.); float fi=nn(vec3(vO.x*34.+vn*3.,vO.y*3.,vO.z*26.)+vG*5.); { float h=clamp(vO.y,0.,1.); vec3 c=mix(vec3(.028,.17,.10),vec3(.10,.42,.27),smoothstep(0.,.5,h+vn*.22)); c=mix(c,vec3(.46,.80,.62),smoothstep(.5,1.05,h+vn*.2)); c*=.82+.36*fi; c=mix(c,vec3(.34,.29,.21),smoothstep(.13,-.03,h+(vn-.5)*.16)*.8); diffuseColor.rgb=c*(.9+.2*vG); }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness+.22*fi-.08*vn;')
    .replace('#include <opaque_fragment>', `{ float f=1.-saturate(dot(normal,normalize(vViewPosition))); float h=clamp(vO.y,0.,1.); outgoingLight+=vec3(.22,.62,.40)*(pow(f,2.6)*.55+.10)*(.25+h)*jour; vec3 rf=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); float ci=smoothstep(-.1,.75,rf.y); outgoingLight+=mix(vec3(.16,.15,.10),vec3(.62,.80,.95),ci)*(.05+.75*pow(f,4.)+.10*smoothstep(.55,.62,rf.y+.06*fi))*jour; }\n#include <opaque_fragment>`).replace('uniform vec3 diffuse;', 'uniform vec3 diffuse; uniform float jour;');
  s.uniforms.jour = JOUR;
};
export const JOUR = { value: 1 };
export const matJade = () => vivant(new THREE.MeshStandardMaterial({ roughness: .16, metalness: 0 }), JADE);
export const matJadeLoin = () => new THREE.MeshStandardMaterial({ color: '#58b98a', roughness: .35, emissive: '#1c6b48', emissiveIntensity: .35 });
/** Lanterne de papier rouge sur son poteau de bois. */
export function lanterne(mobile) {
  const P = [], q = mobile ? 20 : 32, aj = (g, coul, lum = 0) => { const x = g.index ? g.toNonIndexed() : g, n = x.attributes.position.count, c = new THREE.Color(coul), k = new Float32Array(n * 3), l = new Float32Array(n).fill(lum); for (let i = 0; i < n; i++) k.set([c.r, c.g, c.b], i * 3); x.setAttribute('color', new THREE.BufferAttribute(k, 3)); x.setAttribute('lum', new THREE.BufferAttribute(l, 1)); x.deleteAttribute('uv'); P.push(x); };
  const bois = '#7a2418', or = '#d99a35', L = (pts, n = q) => new THREE.LatheGeometry(pts.map(v => new THREE.Vector2(...v)), n);
  aj(L([[0, 0], [.2, 0], [.2, .1], [.17, .16], [.13, .2], [.12, .5], [.085, .56], [.075, 2.85], [.1, 2.9], [.1, 2.98], [.05, 3.06], [0, 3.1]]), bois); aj(L([[.128, .3], [.142, .32], [.142, .38], [.128, .4]]), or); aj(L([[.08, 2.5], [.098, 2.52], [.098, 2.58], [.08, 2.6]]), or);
  const bras = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.34, 2.8, 0], [.1, 2.76, 0], [-.3, 2.76, 0], [-.6, 2.8, 0], [-.72, 2.9, 0]].map(v => new THREE.Vector3(...v))), mobile ? 14 : 24, .048, 10); aj(bras, bois); aj(new THREE.SphereGeometry(.065, 12, 8).translate(-.72, 2.9, 0), or); aj(new THREE.SphereGeometry(.062, 12, 8).translate(.34, 2.8, 0), or);
  const x = -.52, y = 2.18; aj(new THREE.CylinderGeometry(.012, .012, .3, 6).translate(x, 2.63, 0), '#3a2418');
  const R = 8, S = mobile ? 40 : 72, pts = []; for (let i = 0; i <= S; i++) { const a = -Math.PI / 2 * .84 + i / S * Math.PI * .84, c = Math.cos(a), b = .5 + .5 * Math.cos(i / S * R * Math.PI * 2); pts.push([.315 * c * (1 - .035 * Math.pow(b, 6)), y + .3 * Math.sin(a)]); } aj(L(pts, mobile ? 28 : 44).translate(x, 0, 0), '#ff2a14', 1);
  for (const s of [-1, 1]) aj(L([[0, s * .33], [.085, s * .33], [.1, s * .3], [.1, s * .27], [.08, s * .262]].map(v => [v[0], y + v[1]]).sort((a, b) => a[1] - b[1])).translate(x, 0, 0), or); aj(L([[0, -.36], [.022, -.37], [.03, -.42], [.02, -.44], [.034, -.62], [0, -.63]].map(v => [v[0], y + v[1]]), 10).translate(x, 0, 0), '#e0452a', .25);
  return mergeGeometries(P).translate(0, -.04, 0);
}
const PAPIER = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lum; varying float vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=lum;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL;').replace('#include <emissivemap_fragment>', 'float fa=saturate(dot(normal,normalize(vViewPosition))); totalEmissiveRadiance+=mix(vColor.rgb*.9,vec3(1.6,.42,.10),fa*fa*fa)*vL*1.15;');
};
export const matLanterne = () => vivant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }), PAPIER);
/** Le feu : deux flammes tournées vers l'écran et des braises au sol. */
export function feu() { const g = []; for (const k of [0, 1, 2]) { const x = new THREE.PlaneGeometry(1, 1); x.setAttribute('sorte', new THREE.BufferAttribute(new Float32Array(4).fill(k), 1)); g.push(x); } return mergeGeometries([g[2], g[1], g[0]]); }
export const FEU_V = `attribute float sorte; varying vec2 vU; varying float vI, vS; void main(){ vU=uv; vS=sorte; vI=float(gl_InstanceID)*3.7+sorte*11.3; vec4 c=instanceMatrix*vec4(0.,0.,0.,1.); float l=length(instanceMatrix[0].xyz), h=length(instanceMatrix[1].xyz);
vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vec3 av=normalize(vec3(viewMatrix[0][2],0.,viewMatrix[2][2])); vec4 p; if(sorte>1.5) { p=instanceMatrix*vec4(position.x*2.9,0.,position.y*2.6,1.); p.y+=.15; } else { float k=sorte<.5?1.:.82; p=vec4(c.xyz+r*(position.x*2.5*l*k+(sorte-.0)*.16)+vec3(0.,(position.y+.5)*5.4*h*(sorte<.5?1.:1.12)+.06,0.)-av*sorte*.35,1.); }
p.xyz=plie(p.xyz); gl_Position=projectionMatrix*viewMatrix*p; }`;
export const FEU_F = `varying vec2 vU; varying float vI, vS; uniform float uT; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float a=0.,b=.5;for(int i=0;i<4;i++){a+=b*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;b*=.5;}return a;}
void main(){ if(vS>1.5){ vec2 q=vU*2.-1.; float r=length(q); float c=fb(q*4.+vI); float fe=pow(1.-abs(c*2.-1.),7.); float g=smoothstep(1.,.1,r); vec3 k=vec3(1.6,.34,.04)*g*g*(.34+.10*sin(uT*7.+vI)+.06*sin(uT*17.+vI))+vec3(3.,.95,.12)*fe*g; float no=smoothstep(1.,.35,r)*.55; gl_FragColor=vec4(k,no); return; }
float y=vU.y, t=uT*1.5; vec2 p=vec2((vU.x-.5)*2.,y); float w=fb(vec2(p.x*1.7+vI,y*2.2-t*1.5)); p.x+=(w-.47)*(.25+y*1.15); float d=fb(vec2(p.x*2.6+vI*1.7,y*3.-t*2.3)+w*1.1); float large=.60*pow(max(0.,1.-y),.62)*(.55+.75*smoothstep(0.,.16,y)); float f=1.-abs(p.x)/max(large,.001); f=f*1.15+(d-.52)*(1.1+y*2.); f*=smoothstep(1.,.62,y); f*=smoothstep(1.,.78,abs(vU.x*2.-1.)); float a=smoothstep(.02,.42,f)*smoothstep(0.,.16,y+.05*w);
vec3 c=mix(vec3(.85,.06,.005),vec3(1.75,.40,.02),smoothstep(.08,.55,f)); c=mix(c,vec3(2.5,1.25,.22),smoothstep(.5,1.15,f*(1.15-y*.45))); gl_FragColor=vec4(c*a,a*.7);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
