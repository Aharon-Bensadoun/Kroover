// Tout le décor passe par la même courbure : au loin, la route ondule comme un dos vivant.
import * as THREE from 'three';
export const U = { uJ: { value: new THREE.Vector3() }, uF: { value: new THREE.Vector3(0, 0, -1) }, uC: { value: new THREE.Vector2() }, uT: { value: 0 } };
export const PLI = `uniform vec3 uJ; uniform vec3 uF; uniform vec2 uC; uniform float uT;
vec3 plie(vec3 p){ float d=dot(p-uJ,uF), k=max(0.,d-10.); vec3 r=normalize(cross(uF,vec3(0.,1.,0.))); p.y+=-uC.x*k*k+sin(d*.05-uT*1.1)*min(k*.028,2.6); p+=r*(uC.y*k*k+sin(d*.031-uT*.7)*min(k*.02,2.)); return p; }`;
export function vivant(mat, extra) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PLI)
      .replace('#include <project_vertex>', `vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;
#endif
mvPosition=modelMatrix*mvPosition; mvPosition.xyz=plie(mvPosition.xyz); mvPosition=viewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`);
    extra?.(s);
  };
  mat.customProgramCacheKey = () => 'vivant' + (extra ? extra.toString().length : 0); return mat;
}
/** Un lot d'objets identiques dessinés d'un coup ; chaque chose prend une place et la rend. */
export class Lot {
  constructor(scene, geo, mat, n, ombre = true) { this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.castShadow = ombre; this.m.receiveShadow = ombre; this.libres = Array.from({ length: n }, (_, i) => n - 1 - i); for (let i = 0; i < n; i++) this.m.setMatrixAt(i, ZERO); this.haut = 0; this.m.count = 0; scene.add(this.m); }
  /** Reflet dans le sol poli : les mêmes objets, tête en bas. */
  miroir(scene, mat) { const r = this.r = new THREE.InstancedMesh(this.m.geometry, mat, 1); r.instanceMatrix = this.m.instanceMatrix; r.count = 0; r.frustumCulled = false; scene.add(r); return this; }
  prend(M) { const i = this.libres.pop(); if (i === undefined) return -1; this.m.setMatrixAt(i, M); this.m.count = Math.max(this.m.count, i + 1); if (this.r) this.r.count = this.m.count; this.m.instanceMatrix.needsUpdate = true; return i; }
  pose(i, M) { if (i < 0) return; this.m.setMatrixAt(i, M); this.m.instanceMatrix.needsUpdate = true; }
  rend(i) { if (i < 0) return; this.m.setMatrixAt(i, ZERO); this.m.instanceMatrix.needsUpdate = true; this.libres.push(i); }
}
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
