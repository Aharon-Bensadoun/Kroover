// Ce qu'on rencontre : trous, murets, poutres, feu, rochers, cloches, voiles, virages, soleils et objets.
import { Chemin, hasard, FILE, VIRAGE } from './chemin.js';
const file = f => (f - 1) * FILE;
export class Parcours {
  constructor(graine, carte = 'dragon') {
    this.carte = carte; this.suite = 30;
    this.a = hasard(graine); this.chemin = new Chemin(this.a); this.choses = []; this.trous = []; this.virages = []; this.decor = [];
    this.n = 0; this.cap = 0; this.dernier = ''; this.objet = 90; this.prochain = 330; this.section(true);
  }
  tire(l) { return l[Math.floor(this.a() * l.length)]; }
  vitesse(s) { return 10.5 + 7 * (1 - Math.exp(-s / 1500)); }
  met(type, s, x = 0, plus = {}) { const c = { type, s, x, h: 0, ...plus }; this.choses.push(c); return c; }
  soleils(s, f, n, h = () => .85, pas = 1.9) { for (let i = 0; i < n; i++) this.met('soleil', s + i * pas, typeof f === 'function' ? f(i / Math.max(1, n - 1)) : file(f), { h: h(i / Math.max(1, n - 1)) }); }
  /** Galaxie : longues courbes relevées, et des obstacles d'un bout à l'autre. */
  sectionLarge(debut) {
    const c = this.chemin, L = debut ? 105 : Math.round(26 + this.a() * 44); c.ajoute(L);
    const sens = this.cap ? -Math.sign(this.cap) : (this.a() < .5 ? 1 : -1), but = sens * (.4 + .75 * this.a()), angle = but - c.c.cap, sV = c.longueur, n = Math.round(Math.abs(angle) * 54); this.cap = but;
    c.ajoute(n, angle, true); this.virages.push({ s: sV, dir: Math.sign(angle), L: n, pris: false }); this.suite = this.remplit(this.suite, c.longueur - 34, debut); this.n++;
  }
  section(debut) {
    if (this.carte === 'galaxie') return this.sectionLarge(debut);
    const c = this.chemin, s0 = c.longueur, L = debut ? 118 : Math.round(78 + this.a() * 60); c.ajoute(L);
    // sens du virage : on ne s'éloigne jamais de plus d'un quart de tour
    const dir = this.cap ? -Math.sign(this.cap) : (this.a() < .5 ? 1 : -1); this.cap += dir;
    const sV = c.longueur; c.ajoute(VIRAGE, dir * Math.PI / 2); this.virages.push({ s: sV, dir, pris: false });
    c.ajoute(12); this.remplit(debut ? 30 : s0 + 4, sV - 24, debut); this.soleils(sV - 12, 1, 6, undefined, 2); this.soleils(sV + 1, t => -dir * 1.2, 7, undefined, 2); this.n++;
    for (let s = s0; s < c.longueur; s += 1) if (this.a() < .055 && Math.abs(s - sV - 7) > 16) this.decor.push({ type: this.a() < .5 ? 'temple' : 'porte', s, x: (this.a() < .5 ? -1 : 1) * (8.2 + this.a() * 2.5), h: -2.6 - this.a() * 1.4, y: this.a() * 6.28, e: .7 + this.a() * .6 });
  }
  etends(s) { while (this.chemin.longueur < s) this.section(false); }
  remplit(s, fin, debut) {
    let i = 0;
    while (s < fin) {
      const v = this.vitesse(s), dur = Math.min(1, s / 1800), ecart = v * (1.8 - .5 * dur); let t;
      if (debut) t = ['trou', 'poutre', 'muret'][i] ?? 'rien';
      else if (s > this.prochain) { t = 'voile'; this.prochain = s + 380 + this.a() * 160; }
      else do t = this.tire(['trou', 'trou', 'muret', 'muret', 'poutre', 'poutre', 'feu', 'feu', ...(s > 320 ? ['rocher', 'rocher'] : []), ...(s > 480 ? ['cloche', 'cloche'] : []), ...(dur < .4 ? ['rien'] : [])]); while (t === this.dernier);
      if (s + (t === 'voile' ? 6 : 0) > fin) break;
      this[t](s, v, dur); this.dernier = t; i++;
      if (s > this.objet && t !== 'voile') { const k = this.tire(['perle', 'amulette', 'ailes', 'coffre', 'coffre']); this.met(k, s + ecart * .55, file(Math.floor(this.a() * 3)), { h: 1 }); this.objet = s + 130 + this.a() * 90; }
      s += ecart * (.95 + this.a() * .35) + (t === 'voile' ? 8 : 0);
    } return s;
  }
  rien(s) { this.soleils(s, Math.floor(this.a() * 3), 7); }
  trou(s, v) { const L = Math.round(1.6 + v * .13); s = Math.round(s); this.trous.push({ s0: s, s1: s + L }); const f = Math.floor(this.a() * 3), m = v * .36; this.soleils(s + L / 2 - m, f, 7, t => .95 + 4.6 * t * (1 - t), m / 3); }
  muret(s, v, dur) {
    const l = this.a() < .45 ? [0, 1, 2] : this.tire([[0, 1], [1, 2], [0, 2]]); for (const f of l) this.met('muret', s, file(f), { lac: this.a() < .5 ? 0 : Math.PI });
    const f = [0, 1, 2].find(k => !l.includes(k)); if (f === undefined) { const g = Math.floor(this.a() * 3), m = v * .36; this.soleils(s - m, g, 7, t => .95 + 4.6 * t * (1 - t), m / 3); } else this.soleils(s - 6, f, 7);
  }
  poutre(s) { this.met('poutre', s); this.soleils(s - 5, Math.floor(this.a() * 3), 6, () => .5); }
  feu(s) { const l = this.a() < .4 ? [Math.floor(this.a() * 3)] : this.tire([[0, 1], [1, 2], [0, 2]]); for (const f of l) this.met('feu', s, file(f), { ph: this.a() * 9 }); this.soleils(s - 5, [0, 1, 2].find(k => !l.includes(k)), 6); }
  rocher(s) { const f = Math.floor(this.a() * 3); this.met('rocher', s + 14, file(f), { v: 6.5, part: false }); this.soleils(s - 2, (f + 1 + Math.floor(this.a() * 2)) % 3, 6); }
  cloche(s) { const c = this.a() < .5 ? -1 : 1; this.met('cloche', s, 0, { cote: c }); this.soleils(s - 5, 1 - c, 6); }
  voile(s) { this.met('voile', s, 0); this.soleils(s + 3, 1, 5); }
}
