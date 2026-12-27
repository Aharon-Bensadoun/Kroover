// Tout le son est fabriqué ici : tambours, cordes pincées, nappe, et les bruits du jeu.
export class Son {
  constructor() { this.on = true; this.niv = 0; this.combo = 0; }
  demarre() { if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.m = c.createGain(); this.m.gain.value = this.on ? .8 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -16; this.m.connect(k).connect(c.destination);
    this.mus = c.createGain(); this.mus.gain.value = .5; this.mus.connect(this.m); const n = c.sampleRate * 1.8, ir = c.createBuffer(2, n, c.sampleRate); for (let j = 0; j < 2; j++) { const d = ir.getChannelData(j); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); } const cv = c.createConvolver(); cv.buffer = ir; this.rev = c.createGain(); this.rev.gain.value = .35; this.rev.connect(cv).connect(this.m);
    const b = this.bruit = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const v = c.createBufferSource(); v.buffer = b; v.loop = true; this.fv = c.createBiquadFilter(); this.fv.type = 'bandpass'; this.fv.frequency.value = 500; this.gv = c.createGain(); this.gv.gain.value = 0; v.connect(this.fv).connect(this.gv).connect(this.m); v.start(); this.pas = 0; this.t = c.currentTime + .1; }
  coupe(on) { this.on = on; if (this.m) this.m.gain.setTargetAtTime(on ? .8 : 0, this.c.currentTime, .05); }
  note(f, t, d, { type = 'sine', g = .2, vers = null, a = .004, rev = false, dest = this.m } = {}) { const c = this.c; if (!c) return; const o = c.createOscillator(), k = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + d); k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + a); k.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(k).connect(dest); if (rev) k.connect(this.rev); o.start(t); o.stop(t + d + .02); }
  souffle(t, d, f, g, vers = f, q = 1, dest = this.m) { const c = this.c; if (!c) return; const s = c.createBufferSource(), b = c.createBiquadFilter(), k = c.createGain(); s.buffer = this.bruit; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(vers, t + d); k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(.0004, t + d); s.connect(b).connect(k).connect(dest); s.start(t, Math.random() * .5, d + .05); }
  taiko(t, g, f = 95) { this.note(f, t, .42, { g: g * .9, vers: f * .42, dest: this.mus }); this.souffle(t, .07, 900, g * .5, 300, .8, this.mus); }
  /** Appelé à chaque image : programme la musique un peu en avance. */
  maj(actif, v, tension) {
    const c = this.c; if (!c) return; const T = c.currentTime; this.gv.gain.setTargetAtTime(actif ? .02 + v * .0022 : 0, T, .3); this.fv.frequency.setTargetAtTime(350 + v * 28, T, .3); this.mus.gain.setTargetAtTime(actif ? .55 : .28, T, .4); if (this.t < T - .5) this.t = T + .05;
    if (this.style === 'galaxie') return this.synthe(actif, tension, T);
    const dt = 60 / (112 + tension * 26) / 4, G = [0, 3, 5, 7, 10], B = [0, 0, -4, -2]; while (this.t < T + .18) {
      const p = this.pas++, i = p % 16, mes = Math.floor(p / 16), base = 110 * Math.pow(2, B[Math.floor(mes / 2) % 4] / 12), t = this.t;
      if (actif) { if ([0, 6, 8].includes(i) || (i === 14 && mes % 2)) this.taiko(t, i ? .3 : .5); if (i === 4 || i === 12) this.taiko(t, .26, 190); if (i % 2 === 0 && tension > .15) this.souffle(t, .035, 6500, .05, 6500, 2, this.mus); if (tension > .5 && (i === 10 || i === 11)) this.taiko(t, .2, 140); }
      if (i % 4 === 0 || (actif && [3, 6, 11].includes(i))) this.note(base / 2 * (i === 6 ? 1.5 : 1), t, .3, { type: 'triangle', g: .22, dest: this.mus });
      const h = Math.sin(p * 12.9898 + mes) * 43758.5, r = h - Math.floor(h); if ((actif ? r < .5 : r < .26) && i % 2 === 0) { const d = G[Math.floor(r * 97) % 5] + (Math.floor(r * 31) % 2) * 12; this.note(base * 2 * Math.pow(2, d / 12), t, .55, { type: 'sawtooth', g: .035, dest: this.mus, rev: true }); this.note(base * 4 * Math.pow(2, d / 12), t, .4, { g: .05, dest: this.mus, rev: true }); }
      if (i === 0 && mes % 2 === 0) for (const d of [0, 7, 15]) this.note(base * Math.pow(2, d / 12), t, dt * 34, { type: 'sine', g: .045, a: .7, dest: this.mus, rev: true });
      this.t += dt;
    }
  }
  /** Galaxie : pulsation électronique, basse roulante et arpège qui scintille. */
  synthe(actif, tension, T) {
    const dt = 60 / (118 + tension * 20) / 4, A = [[0, 3, 7, 12], [-4, 0, 3, 8], [3, 7, 10, 15], [-2, 2, 5, 10]], f = d => 110 * Math.pow(2, d / 12), o = this.mus;
    while (this.t < T + .18) {
      const p = this.pas++, i = p % 16, mes = Math.floor(p / 16), a = A[Math.floor(mes / 2) % 4], t = this.t;
      if (actif) { if (i % 4 === 0) this.note(150, t, .26, { g: .5, vers: 42, dest: o }); if (i === 4 || i === 12) this.souffle(t, .16, 1900, .22, 1200, .7, o); if (i % 4 === 2) this.souffle(t, .05, 8200, .07, 8200, 1.5, o); if (tension > .35 && i % 2) this.souffle(t, .025, 9500, .035, 9500, 2, o); }
      if (i % 4 !== 0 || !actif) if (i % 2 === 0 || actif) this.note(f(a[0]) / 2, t, .15, { type: 'sawtooth', g: actif ? .085 : .04, dest: o });
      if (actif || i % 2 === 0) { const d = a[[0, 1, 2, 3, 2, 1, 3, 2][(p + (mes % 4 === 3 ? 3 : 0)) % 8]] + 12 * (1 + (i % 8 === 7)); this.note(f(d) * 2, t, .24, { type: 'triangle', g: .055, dest: o, rev: true }); if (tension > .6) this.note(f(d) * 4, t, .12, { type: 'square', g: .012, dest: o, rev: true }); }
      if (i === 0 && mes % 2 === 0) for (const d of a) { this.note(f(d) * 2, t, dt * 34, { type: 'sawtooth', g: .011, a: .5, dest: o, rev: true }); this.note(f(d) * 2.008, t, dt * 34, { type: 'sine', g: .03, a: .7, dest: o, rev: true }); }
      this.t += dt;
    }
  }
  get n() { return this.c?.currentTime ?? 0; }
  soleil(k) { const f = 880 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, k)] / 12), t = this.n; this.note(f, t, .16, { type: 'triangle', g: .13 }); this.note(f * 2, t + .045, .22, { g: .08, rev: true }); }
  saut() { this.souffle(this.n, .22, 500, .22, 1700); } glisse() { this.souffle(this.n, .5, 1500, .2, 420, .7); } file() { this.souffle(this.n, .1, 1100, .1, 1700); }
  tourne() { this.souffle(this.n, .4, 420, .28, 2200); this.note(330, this.n, .25, { type: 'triangle', g: .1, vers: 660, rev: true }); }
  objet() { [0, 4, 7, 12].forEach((d, i) => this.note(523 * Math.pow(2, d / 12), this.n + i * .055, .4, { type: 'triangle', g: .13, rev: true })); } relais() { this.note(300, this.n, .16, { type: 'square', g: .05, vers: 900 }); this.souffle(this.n, .22, 900, .22, 3200); }
  voile() { [0, 5, 9].forEach(d => this.note(660 * Math.pow(2, d / 12), this.n, .9, { g: .09, rev: true })); this.souffle(this.n, .5, 3000, .12, 700); }
  choc() { const t = this.n; this.note(120, t, .5, { g: .7, vers: 34 }); this.souffle(t, .3, 700, .6, 120, .6); } chute() { this.note(520, this.n, 1.1, { type: 'triangle', g: .14, vers: 70, rev: true }); this.souffle(this.n, 1, 1300, .2, 200); }
  bouclier() { const t = this.n; for (const f of [990, 1486, 2210]) this.note(f, t, .7, { g: .1, rev: true }); this.note(140, t, .3, { g: .45, vers: 60 }); } cloche() { const t = this.n; for (const [f, g] of [[196, .2], [392.5, .12], [523, .08], [785, .05]]) this.note(f, t, 2, { g, rev: true }); } tonnerre() { this.souffle(this.n + .25, 1.8, 180, .7, 50, .5); } record() { [0, 4, 7, 12, 16].forEach((d, i) => this.note(440 * Math.pow(2, d / 12), this.n + i * .09, .6, { type: 'triangle', g: .14, rev: true })); }
}
