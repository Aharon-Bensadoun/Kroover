// La route : une ligne qui serpente, échantillonnée tous les mètres. Cap 0 = vers -Z.
import * as THREE from 'three';
export const LARGE = 4.4, FILE = 2.2, VIRAGE = 14;
const q = new THREE.Quaternion(), m = new THREE.Matrix4(), T = new THREE.Vector3(), D = new THREE.Vector3(), H = new THREE.Vector3(), P = new THREE.Vector3(), S = new THREE.Vector3();
export class Chemin {
  constructor(alea) { this.a = alea; this.x = []; this.y = []; this.z = []; this.cap = []; this.pente = []; this.devers = []; this.c = { x: 0, z: 0, cap: 0 }; this.f1 = alea() * 6; this.f2 = alea() * 6; }
  get longueur() { return this.x.length; }
  /** Ajoute n mètres ; tourne = angle total ajouté (virage). */
  ajoute(n, tourne = 0, large = false) { // large : grand virage régulier, relevé comme une piste
    for (let i = 0; i < n; i++) {
      const s = this.x.length, c = this.c, t = (i + .5) / n, k = !tourne ? 0 : large ? tourne / n / .75 * lisse(Math.min(1, t * 4)) * lisse(Math.min(1, (1 - t) * 4)) : tourne / n * (1 - Math.cos(2 * Math.PI * t));
      const lib = Math.min(1, s / 60), ond = tourne && !large ? 0 : lib * .0052 * Math.sin(s * .047 + this.f1);
      const haut = u => lib * (2.6 * Math.sin(u * .041 + this.f2) + 1.1 * Math.sin(u * .093)), y = haut(s), p = Math.atan(haut(s + 1) - y);
      this.x.push(c.x); this.y.push(y); this.z.push(c.z); this.cap.push(c.cap); this.pente.push(p); this.devers.push((tourne ? k * (large ? 6.5 : 1.1) : 0) + ond * 9);
      c.cap += k + ond; c.x -= Math.sin(c.cap); c.z -= Math.cos(c.cap);
    }
  }
  lit(t, s) { const i = Math.max(0, Math.min(t.length - 2, Math.floor(s))), f = s - i; return t[i] + (t[i + 1] - t[i]) * f; }
  capA(s) { return this.lit(this.cap, s); }
  /** Repère de la route en s : position dans pos, orientation dans rot (-Z = avant). */
  repere(s, pos, rot) {
    pos.set(this.lit(this.x, s), this.lit(this.y, s), this.lit(this.z, s));
    rot.setFromEuler(E.set(this.lit(this.pente, s), this.lit(this.cap, s), this.lit(this.devers, s), 'YXZ')); return this;
  }
  point(s, x, h, sortie) { this.repere(s, sortie, q); return sortie.add(D.set(x, h + bombe(x), 0).applyQuaternion(q)); }
  matrice(s, x, h, lacet, ech, sortie, tangage = 0, roulis = 0) {
    this.repere(s, P, q); P.add(D.set(x, h + bombe(x), 0).applyQuaternion(q)); q.multiply(Q2.setFromEuler(E.set(tangage, lacet, roulis, 'YXZ')));
    return sortie.compose(P, q, ech.isVector3 ? ech : S.setScalar(ech));
  }
}
const E = new THREE.Euler(), Q2 = new THREE.Quaternion();
const lisse = t => t * t * (3 - 2 * t);
export const bombe = x => -.011 * Math.min(x * x, 30);
export function hasard(g) { return () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
