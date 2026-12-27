// Tout ce qui s'écrit par-dessus le jeu.
export const $ = i => document.getElementById(i);
export const espace = n => String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, ',');
const F = d => `<svg viewBox="0 0 24 24" style="transform:rotate(${d}deg)"><path d="M12 4v16M5 13l7 7 7-7"/></svg>`; export const FLECHE = { bas: F(0), haut: F(180), gauche: F(90), droite: F(-90) };
const IC = { perle: '<svg viewBox="0 0 24 24"><path d="M5 3v9a7 7 0 0 0 14 0V3M5 8h4M15 8h4M9 3v9a3 3 0 0 0 6 0V3"/></svg>', bouclier: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/></svg>', ailes: '<svg viewBox="0 0 24 24"><path d="M12 13C9 6 5 5 2 5c0 5 2 8 6 9-2 0-3 0-4-1 1 4 5 6 8 4 3 2 7 0 8-4-1 1-2 1-4 1 4-1 6-4 6-9-3 0-7 1-10 8z"/></svg>' };
const COUL = { perle: '#ffc23d', bouclier: '#4dffa8', ailes: '#ffffff' };
export class Hud {
  constructor() { this.v = {}; }
  /** Dessine la jauge de la carte : colonne du dragon, ou route arc-en-ciel vers la galaxie. */
  carte(nom, txt) {
    this.v = {}; if (nom === 'galaxie') return this.route(txt);
    const H = 144, N = 16, at = t => [17 + 7 * Math.sin(t * Math.PI * 2.2), 182 - t * H]; this.at = at; const li = (a, b) => 'M' + Array.from({ length: 31 }, (_, i) => at(a + (b - a) * i / 30).map(v => v.toFixed(1)).join(' ')).join('L'); let p = ''; for (let i = 0; i < N; i++) { const t = (i + .5) / N, [x, y] = at(t), L = 6 + 7 * Math.sin(Math.PI * Math.min(1, t * .9 + .1)); p += `<path d="M${x} ${y + 6}Q${x + L * .7} ${y + 3} ${x + L} ${y - 7}Q${x + 3} ${y - 5} ${x} ${y - 5}z"/>`; } const [hx, hy] = at(1);
    $('jauge').innerHTML = `<svg role="img" aria-label="${txt.jauge}" viewBox="-4 0 44 190" height="190"><path d="${li(0, 1)}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="7" stroke-linecap="round"/><path id="jf" d="${li(0, 1)}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" pathLength="1" stroke-dasharray="0 2"/><g fill="#fff" fill-opacity=".85">${p}<path d="M${hx - 7} ${hy - 2}l-7 -5 1 -7 8 -4 3 -12c2 4 2 8 1 11l3 1 6 -10c1 6 -1 11 -4 14l2 14z"/></g><circle id="jp" r="8" stroke="#fff" stroke-width="3"/></svg>`;
  }
  route(txt) {
    const at = this.at = t => [18 + 11 * Math.sin(t * Math.PI * 2.6) * (1 - t * .45), 184 - t * 150], d = k => 'M' + Array.from({ length: 41 }, (_, i) => { const t = i / 40, [x, y] = at(t); return (x + k * (1 - t * .6)).toFixed(1) + ' ' + y.toFixed(1); }).join('L');
    $('jauge').innerHTML = `<svg role="img" aria-label="${txt.jauge}" viewBox="-4 0 44 194" height="194"><g fill="none" stroke-width="2.4" stroke-linecap="round">${['#ff3a4c', '#a54bff', '#3f7bff', '#3be05f', '#ffd21f', '#ff861c'].map((c, i) => `<path d="${d((i - 2.5) * 2.3)}" stroke="${c}" stroke-opacity=".55"/>`).join('')}</g><path id="jf" d="${d(0)}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" pathLength="1" stroke-dasharray="0 2"/><g transform="translate(${at(1)[0].toFixed(1)} 20) rotate(-18)"><ellipse rx="15" ry="7" fill="#b98cff" fill-opacity=".45"/><ellipse rx="9" ry="4.4" fill="#ffd9ee" fill-opacity=".8"/><circle r="3.2" fill="#fff"/></g><circle id="jp" r="8" stroke="#fff" stroke-width="3"/></svg>`;
  }
  si(k, v, f) { if (this.v[k] !== v) { this.v[k] = v; f(v); } }
  maj(j) {
    this.si('m', Math.floor(j.s0), v => $('metres').textContent = espace(v)); this.si('n', j.soleils, v => { $('nb').textContent = espace(v); pop($('soleils')); }); this.si('x', j.mult, v => { $('mult').textContent = '×' + v; if (v > 1) pop($('mult')); }); this.si('r', j.record, v => $('record').textContent = v ? 'Best ' + espace(v) + ' m' : 'First run');
    this.si('g', Math.round(Math.min(1, (j.s0 % 3000) / 3000) * 200), v => { const t = v / 200, [x, y] = this.at(t); $('jp').setAttribute('cx', x); $('jp').setAttribute('cy', y); $('jf').setAttribute('stroke-dasharray', t + ' 2'); });
    const B = Object.entries(j.bonus).filter(([, b]) => b.t > 0); this.si('b', B.map(([k, b]) => k + Math.round(b.t / b.T * 40)).join(), () => $('bonus').innerHTML = B.map(([k, b]) => `<div style="--k:${COUL[k]};--p:${b.t / b.T * 100}"><span>${IC[k]}</span></div>`).join(''));
  }
  geste(t, f) { this.si('ge', t ? t + f : '', v => { if (v) $('geste').innerHTML = `<span>${t}</span>${f}`; $('geste').classList.toggle('on', !!v); }); }
  annonce(t, c) { const a = $('annonce'); a.innerHTML = `<span class="marque"></span>`; a.firstChild.textContent = t; a.firstChild.style.background = c; a.classList.remove('on'); void a.offsetWidth; a.classList.add('on'); }
  flash(c, o = .5, d = 350) { $('flash').style.background = c; $('flash').animate([{ opacity: o }, { opacity: 0 }], { duration: d, easing: 'ease-out' }); }
}
const pop = e => { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };
