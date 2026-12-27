import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FILE, VIRAGE, bombe } from './chemin.js';
import { Parcours } from './parcours.js';
import { U } from './matiere.js';
import { Monde } from './monde.js';
import { Ciel } from './ciel.js';
import { MondeGalaxie, CielGalaxie } from './galaxie.js';
import { CARTES } from './cartes.js';
import { Coureur, combinaison, course, cycle, saut, POSES, ORANGE } from './coureur.js';
import { Effets } from './effets.js';
import { Son } from './son.js';
import { Image_, ombresLisses } from './image.js';
import { Hud, $, FLECHE, espace } from './hud.js';

const Q = new URLSearchParams(location.search), mobile = matchMedia('(pointer:coarse)').matches || Q.has('mobile'), reduit = matchMedia('(prefers-reduced-motion:reduce)').matches;
const garde = { lit(k, d) { try { return JSON.parse(localStorage.getItem('kroover.' + k)) ?? d; } catch { return d; } }, ecrit(k, v) { try { localStorage.setItem('kroover.' + k, JSON.stringify(v)); } catch { } } };
const r = new THREE.WebGLRenderer({ canvas: $('vue'), antialias: false, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .8; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; ombresLisses(mobile); const image = new Image_(r, mobile);
let scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(60, 1, .15, 1000); const plein = () => Math.min(mobile ? Math.min(devicePixelRatio, 2.5) : Math.max(1.5, Math.min(devicePixelRatio, 2)), Math.sqrt((mobile ? 2.6e6 : 6.2e6) / (innerWidth * innerHeight))); let dens = Math.min(plein(), garde.lit('dens', 9) * 1.15);
function taille() { const w = innerWidth, h = innerHeight; r.setPixelRatio(dens); r.setSize(w, h, false); image.taille(r.domElement.width, r.domElement.height, dens / devicePixelRatio); cam.aspect = w / h; cam.updateProjectionMatrix(); if (effets) effets.u.h.value = h * dens; }
let effets, monde, ciel, coureur, matiere, hud, homme, loin; const mondes = {}; let carte = CARTES[Q.get('carte')] ? Q.get('carte') : garde.lit('carte', 'galaxie'); if (!CARTES[carte]) carte = 'galaxie'; let TXT = CARTES[carte]; const clefRecord = () => carte === 'dragon' ? 'record' : 'record.' + carte; const son = new Son(); son.on = garde.lit('son', true);
const PALIERS = [[300, 'Ember trail'], [1500, 'Jade trail'], [5000, 'Star trail'], [15000, 'Rainbow trail']];

// ---------- état d'une partie
let etat = 'accueil', j = null, par = null; const tampon = { t: 0, g: '' };
function neuve(graine) {
  par = new Parcours(graine ?? (Math.random() * 1e9 | 0), carte); par.etends(520); monde.charge(par);
  coureur?.pose0(); j = { s: 6, s0: 0, x: 0, f: 1, y: 0, vy: 0, sauts: 0, glisse: 0, ph: 0, v: 0, soleils: 0, mult: 1, serie: 0, bonus: { perle: { t: 0, T: 8 }, bouclier: { t: 0, T: 30 }, ailes: { t: 0, T: 5 } }, inv: 0, g: G, souffle: 0, heurts: 0, treb: 0, mort: null, tm: 0, iV: 0, combo: 0, tc: 0, record: garde.lit(clefRecord(), 0), battu: false, heurt: 0, lac: 0, aides: 0, tete: false };
}
const DUREE = .72, HAUT = 1.15, G = 8 * HAUT / DUREE ** 2, SAUT = 4 * HAUT / DUREE; // un saut : 1,15 m de haut, 0,72 s
const BORD = 1, REPRISE = .9; // on peut encore sauter 1 m après le bord, et se rattraper 90 cm avant l'autre
const FREINE = new Set(['muret', 'poutre', 'feu', 'rocher', 'cloche']);
/** Saut parti trop tôt : on l'allonge juste assez pour franchir ce qui vient, plutôt que de retomber dedans. */
function elan() {
  let fin = 0, pres = 1e9; const v = Math.max(6, j.v); for (const t of par.trous) if (t.s1 > j.s && t.s0 - j.s < v * DUREE * 1.6) { fin = t.s1 - REPRISE * .6; pres = t.s0; break; }
  for (const c of monde.actifs) if (c.type === 'muret' && !c.passe && c.s > j.s && c.s < pres && Math.abs(c.x - (j.f - 1) * FILE) < 1.2) { pres = c.s; fin = c.s + .5 + v * .1; }
  const T = (fin - j.s) / v, d = T > DUREE && T < DUREE * 1.65 ? T : DUREE, h = HAUT + .3 * (d / DUREE - 1); j.g = 8 * h / d ** 2; return 4 * h / d;
}
const cm = { p: new THREE.Vector3(), r: new THREE.Vector3(), ok: false, sec: 0, x: 0, h: 0, roul: 0 };
const A = new THREE.Vector3(), B = new THREE.Vector3(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), MI = new THREE.Vector3();

// ---------- gestes
function geste(g) {
  if (etat !== 'course' || j.mort) return; 
  if (g === 'gauche' || g === 'droite') {
    const d = g === 'gauche' ? 1 : -1;     const n = Math.max(0, Math.min(2, j.f - d)); if (n !== j.f) { j.f = n; son.file(); }
  } else if (g === 'haut') {
    if (j.bonus.ailes.t > 0) return; if (!j.sauts) { { const a = j.ph % 1; j.tete1 = a > .47 && a < .97; } j.vy = elan(); j.v0 = j.vy; j.y0 = j.y; j.sauts++; j.glisse = 0; son.saut(); ch(j.s, j.x, .1, A); effets.jette(A, 8, TXT.poussiere, { v: 1.8, haut: 1, taille: .45, lum: false, a: .4, g: 1 }); } else { tampon.t = .28; tampon.g = g; }
  } else if (g === 'bas') { if (j.y > .05) { j.vy = Math.min(j.vy, -15); tampon.t = .4; tampon.g = g; } else if (j.glisse < .3) { j.glisse = .85; son.glisse(); } }
}
function ch(s, x, h, v) { return par.chemin.point(s, x, h, v); }
let doigt = null;
addEventListener('pointerdown', e => { if (e.target.closest('button,.ecran')) return; doigt = { x: e.clientX, y: e.clientY, id: e.pointerId }; }, { passive: true });
addEventListener('pointermove', e => { if (!doigt || e.pointerId !== doigt.id) return; const x = e.clientX - doigt.x, y = e.clientY - doigt.y, m = Math.min(28, innerWidth * .06); if (Math.max(Math.abs(x), Math.abs(y)) < m) return; geste(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'gauche' : 'droite') : (y < 0 ? 'haut' : 'bas')); doigt = null; }, { passive: true });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => doigt = null); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('touchmove', e => { if (!e.target.closest('.voile')) e.preventDefault(); }, { passive: false });
const T = { ArrowLeft: 'gauche', KeyA: 'gauche', KeyQ: 'gauche', ArrowRight: 'droite', KeyD: 'droite', ArrowUp: 'haut', KeyW: 'haut', KeyZ: 'haut', Space: 'haut', ArrowDown: 'bas', KeyS: 'bas' };
addEventListener('keydown', e => { if (e.repeat) return; if (etat === 'course') { if (T[e.code]) { e.preventDefault(); geste(T[e.code]); } else if (e.code === 'Escape' || e.code === 'KeyP') pause(true); } else if (etat === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) pause(false); else if ((e.code === 'Space' || e.code === 'Enter') && !(e.target instanceof HTMLButtonElement)) { if (etat === 'accueil' && !$('bJouer').disabled || etat === 'fin' && !$('fin').hidden) { e.preventDefault(); lance(); } } });

// ---------- écrans
function lance(g) { son.demarre(); neuve(typeof g === 'number' ? g : undefined); etat = 'course'; for (const i of ['accueil', 'fin', 'pause']) $(i).hidden = true; $('hud').hidden = false; cm.ok = false; hud.geste(''); $('annonce').classList.remove('on'); hud.flash('#fff', .5, 500); document.activeElement?.blur(); }
function pause(o) { if (o ? etat !== 'course' || j.mort : etat !== 'pause') return; etat = o ? 'pause' : 'course'; $('pause').hidden = !o; document.body.classList.toggle('pause', o); if (o) { $('bReprendre').focus({ preventScroll: true }); son.c?.suspend(); } else { son.c?.resume(); temps = performance.now(); } }
function accueil() { etat = 'accueil'; document.body.classList.remove('pause'); $('accueil').hidden = false; $('hud').hidden = $('fin').hidden = $('pause').hidden = true; son.c?.resume(); neuve(7); }
function fini() {
  etat = 'fin'; const m = Math.floor(j.s0), rec = j.record, tot0 = garde.lit('total', 0), tot = tot0 + j.soleils; garde.ecrit('total', tot); if (m > rec) garde.ecrit(clefRecord(), m); $('hud').hidden = true; $('fin').hidden = false; $('fRaison').textContent = TXT.fin[j.mort]; $('fMetres').textContent = espace(m) + ' m';
  const reste = 3000 - m; $('fPresque').textContent = m > rec && rec ? 'New record' : !rec ? 'First record' : rec - m < 400 ? `${espace(Math.max(1, rec - m))} m from your record` : reste > 0 ? `${espace(reste)} m ${TXT.but}` : TXT.atteint; if (m > rec) son.record();
  $('fSoleils').textContent = espace(j.soleils); $('fRecord').textContent = espace(Math.max(m, rec)) + ' m';
  const p = PALIERS.find(p => p[0] > tot) ?? PALIERS.at(-1), g = PALIERS.filter(p => p[0] > tot0 && p[0] <= tot).at(-1); $('fpNom').textContent = g ? 'Unlocked: ' + g[1] : p[1]; $('fpNb').textContent = `${espace(tot)} of ${espace(p[0])} ${TXT.monnaie}`; $('fpBarre').style.width = Math.min(100, tot0 / p[0] * 100) + '%'; setTimeout(() => $('fpBarre').style.width = Math.min(100, tot / p[0] * 100) + '%', 120); $('bEncore').focus({ preventScroll: true });
}
const HP = c => `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l6 5V4L8 9z"/>${c ? '<path d="M17 9a4 4 0 0 1 0 6M19.500 6a8 8 0 0 1 0 12"/>' : '<path d="M18 9l5 6M23 9l-5 6"/>'}</svg>`;
function majSon() { $('bSon').innerHTML = HP(son.on); $('bSon').setAttribute('aria-pressed', !son.on); $('bSon2').textContent = son.on ? 'Sound off' : 'Sound on'; } function basculeSon() { son.coupe(!son.on); garde.ecrit('son', son.on); majSon(); }
$('bJouer').onclick = $('bEncore').onclick = () => lance(); $('bPause').onclick = () => pause(true); $('bReprendre').onclick = () => pause(false); $('bQuitter').onclick = $('bAccueil').onclick = accueil; $('bSon').onclick = $('bSon2').onclick = basculeSon; document.addEventListener('visibilitychange', () => document.hidden && pause(true)); addEventListener('blur', () => { if (!Q.has('test')) pause(true); }); majSon();

// ---------- règles
function meurt(pourquoi) {
  if (j.mort || Q.has('immortel')) return true; const b = j.bonus; if (j.inv > 0 || b.ailes.t > 0) return false;
  if (b.bouclier.t > 0) { b.bouclier.t = 0; j.inv = 1.6; if (pourquoi === 'trou') { j.g = G; j.vy = j.v0 = 8; j.y = j.y0 = .1; j.sauts = 1; } son.bouclier(); hud.flash('#4dffa8', .4); hud.annonce('Saved', '#4bcb34'); ch(j.s, j.x, 1, A); effets.jette(A, 40, '#6dffb8', { v: 6, haut: 4, taille: .16, ecart: .6 }); cm.sec += .5; j.mult = Math.max(1, j.mult - 2); return false; }
  if (FREINE.has(pourquoi) && j.souffle <= 0) { // premier choc : il trébuche et repart
    j.souffle = 10; j.heurts++; j.inv = 1.4; j.treb = .5; j.v *= .7; j.mult = Math.max(1, j.mult - 2); son.choc(); if (pourquoi === 'cloche') son.cloche(); cm.sec += .6; hud.flash('#fff', .35); hud.annonce('Careful', '#f03a44'); ch(j.s + .5, j.x, .8, A); effets.jette(A, 26, TXT.eclat, { v: 4, haut: 4, taille: .5, lum: false, a: .6 }); navigator.vibrate?.(60); return false; }
  j.mort = pourquoi; j.tm = 0; j.vm = j.v; if (pourquoi === 'trou') son.chute(); else { son.choc(); cm.sec += 1.1; hud.flash('#fff', .55); ch(j.s + .6, j.x, 1.1, A); effets.jette(A, 26, TXT.eclat, { v: 4, haut: 4, taille: .55, lum: false, a: .6 }); effets.jette(A, 22, '#ffd27a', { v: 6, haut: 4, taille: .12 }); } if (pourquoi === 'cloche') son.cloche(); navigator.vibrate?.([40, 40, 90]); hud.geste(''); return true;
}
function franchi() { j.serie++; if (j.serie % 5 === 0) j.mult = Math.min(10, j.mult + 1); }
function traverse(c, dt) {
  const ds = c.s - j.s, b = j.bonus, vole = b.ailes.t > 0, dx = Math.abs(c.x - j.x);
  switch (c.type) {
    case 'soleil': {
      const aim = b.perle.t > 0 && ds < 17 && ds > -2; if (aim) { c.vole = true; const k = 1 - Math.exp(-dt * 11); c.x += (j.x - c.x) * k; c.h += (j.y + .9 - c.h) * k; c.s += (j.s + .4 - c.s) * k; monde.lots.soleil.pose(c.i, monde.pose(c)); }
      if (Math.abs(c.s - j.s) < .95 && Math.abs(c.x - j.x) < 1 && Math.abs(c.h - j.y - .9) < 1.1) { j.soleils += j.mult; j.combo = j.tc > 0 ? j.combo + 1 : 0; j.tc = .55; son.soleil(j.combo); ch(c.s, c.x, c.h, A); effets.jette(A, 7, '#ffd257', { v: 2, haut: 2.4, taille: .11, vie: .45 }); monde.retire(c); } return; }
    case 'perle': case 'amulette': case 'ailes': case 'coffre':
      if (Math.abs(ds) < 1.2 && dx < 1.25 && j.y < 2.2) { son.objet(); ch(c.s, c.x, 1.1, A); effets.jette(A, 40, { perle: '#ffc23d', amulette: '#4dffa8', ailes: '#fff6dc', coffre: '#ffb03a' }[c.type], { v: 4.5, haut: 4.5, taille: .13, ecart: .4, vie: .9, a: .6 }); if (c.type === 'perle') { b.perle.t = b.perle.T = 10; hud.annonce(TXT.perle, '#f2cd24'); } if (c.type === 'amulette') { b.bouclier.t = 30; hud.annonce(TXT.amulette, '#4bcb34'); } if (c.type === 'ailes') { b.ailes.t = 5; hud.annonce('You can fly', '#ffffff'); for (let i = 0; i < 34; i++) { const n = par.met('soleil', j.s + 16 + i * 2.1, FILE * Math.sin(i * .28), { h: 3.6 }); n.i = monde.lots.soleil.prend(monde.pose(n)); n.lot = 'soleil'; monde.actifs.add(n); par.choses.pop(); } } if (c.type === 'coffre') { const n = 20 * j.mult; j.soleils += n; hud.annonce(`${espace(n)} ${TXT.monnaie}`, '#ff861c'); } monde.retire(c); } return;
  }
  if (c.passe) return; const profond = { muret: .35, poutre: .35, feu: .55, rocher: .8, cloche: .45, voile: .5 }[c.type];
  if (ds < -profond) { c.passe = true; if (c.type !== 'voile' && j.inv <= 0) franchi(); return; } if (ds > profond) return;
  let touche = false; switch (c.type) { case 'muret': touche = dx < 1.15 && j.y < .3 && j.vy <= 0; break; case 'poutre': touche = j.glisse <= 0 || j.y > .6; break; case 'feu': touche = dx < .8; break; case 'rocher': touche = dx < 1 && j.y < 1.75; break; case 'cloche': touche = Math.abs(c.bx - j.x) < 1; }
  if (c.type === 'voile') { c.passe = c.ouv = true; son.voile(); ch(c.s, j.x, 1.4, A); effets.jette(A, 60, '#ffd27a', { v: 5, haut: 4, taille: .2, ecart: 1.4 }); hud.flash('#ffd27a', .3); j.soleils += 10 * j.mult; j.mult = Math.min(10, j.mult + 1); hud.annonce(TXT.porte, '#f2cd24'); return; }
  if (!touche || vole) return;
  if (!meurt(c.type)) { c.passe = true; if (c.type === 'muret' || c.type === 'rocher') monde.retire(c); }
}
function aide() { // montre le geste à faire, tant que le joueur découvre
  if (j.bonus.ailes.t > .6) return hud.geste('');
  if (garde.lit('parties', 0) > 2 && j.s0 > 40) return hud.geste('');
  let m = null; for (const t of par.trous) if (t.s0 > j.s && t.s0 - j.s < j.v * .8) m = 'haut'; if (!m) for (const c of monde.actifs) { const d = c.s - j.s; if (d > .5 && d < j.v * .8) { if (c.type === 'poutre') m = 'bas'; if (c.type === 'muret' && Math.abs(c.x - (j.f - 1) * FILE) < 1.3) m = 'haut'; } } hud.geste(m ? { haut: 'Jump', bas: 'Slide' }[m] : '', FLECHE[m]);
}
function avance(dt) {
  const b = j.bonus, ch_ = par.chemin; if (j.mort) return agonie(dt); const dj = dt; const v = par.vitesse(j.s0) * (b.ailes.t > 0 ? 1.3 : 1); j.v += (v - j.v) * (1 - Math.exp(-dt * (j.s0 < 5 ? 3 : 2))); const av = j.v * dj; j.s += av; j.s0 += av; j.ph += av / Math.max(.3, cycle(j.v));
  for (const k in b) b[k].t = Math.max(0, b[k].t - dt); j.inv = Math.max(0, j.inv - dt); j.tc -= dt; tampon.t -= dt;
  const xc = (j.f - 1) * FILE, x0 = j.x; j.x += (xc - j.x) * (1 - Math.exp(-dj * 13)); j.lac += ((x0 - j.x) / Math.max(dj, .001) * 2.4 - j.lac) * (1 - Math.exp(-dt * 14));
  // hauteur
  const trou = par.trous.find(t => j.s > t.s0 + BORD && j.s < t.s1 - REPRISE); if (b.ailes.t > 0) { j.y += (2.7 + Math.sin(j.ph * 2) * .1 - j.y) * (1 - Math.exp(-dt * 5)); j.vy = 0; j.sauts = 1; j.glisse = 0; if (b.ailes.t < .1) j.inv = 1.3; }
  else { if (j.y > 0 || j.vy > 0 || trou) { j.vy -= j.g * dj; j.y += j.vy * dj; if (j.y <= 0) { if (trou && j.inv <= 0) { if (meurt('trou')) { if (!j.mort) j.y = 0; } } else { if (j.sauts) { ch(j.s, j.x, .05, A); effets.jette(A, 7, TXT.poussiere, { v: 1.8, haut: .8, taille: .45, lum: false, a: .4, g: 1 }); } if (j.sauts) { j.ph = Math.ceil(j.ph) + (j.tete1 ? 0 : .5); coureur.recoit(Math.min(.11, -j.vy * .013)); } j.y = 0; j.vy = 0; j.sauts = 0; if (tampon.t > 0) { tampon.t = 0; geste(tampon.g); } } } } }
  j.souffle -= dt; j.treb = Math.max(0, j.treb - dj); j.glisse = Math.max(0, j.glisse - dj); if (j.glisse > 0) for (const c of monde.actifs) if (c.type === 'poutre' && !c.passe && c.s - j.s > -.5 && c.s - j.s < j.v * .55) j.glisse = Math.max(j.glisse, .14); // glissade partie tôt : elle tient jusqu'à la poutre
  while (par.trous.length && par.trous[0].s1 < j.s - 20) { par.trous.shift(); } for (const t of par.trous) if (!t.vu && t.s1 < j.s) { t.vu = true; franchi(); }
  // virage
  const vi = par.virages[j.iV]; if (vi) { if (!vi.pris && j.s > vi.s) { vi.pris = true; son.tourne(); } if (j.s > vi.s + (vi.L ?? VIRAGE)) j.iV++; }
  for (const c of [...monde.actifs]) { if (c.type === 'voile') { if (c.ouv) c.voile && (c.voile.material.uniforms.ouvert.value = Math.min(1, c.voile.material.uniforms.ouvert.value + dt * 4)); } if (c.s - j.s < 18) traverse(c, dj); if (j.mort) break; }
  if (!j.battu && j.record && j.s0 > j.record) { j.battu = true; hud.annonce('New record', '#f2cd24'); son.record(); } if (!j.tete && j.s0 > 3000) { j.tete = true; hud.annonce(TXT.atteint, '#ff861c'); son.record(); j.soleils += 100 * j.mult; hud.flash('#ffd27a', .7, 900); }
  // allure du corps
  if (b.ailes.t > 0) coureur.vers(POSES.vol, dj, 'vol', .3); else if (j.glisse > .1) coureur.vers(POSES.glisse, dj, 'glisse', .19);
  else if (j.y > .02 || j.vy > 0) { const v0 = j.v0 || SAUT, fin = Math.sqrt(v0 * v0 + 2 * j.g * (j.y0 || 0)); coureur.vers(saut(Math.max(0, Math.min(1, (v0 - j.vy) / (v0 + fin))), j.tete1, j.v), dj, 'saut', .11); }
  else { if (coureur.allure === 'glisse') j.ph = Math.ceil(j.ph) + .38; const p = course(j.ph, j.v); if (j.treb > 0) { const k = Math.sin(Math.PI * j.treb / .5); p.tang += 20 * k; p.haL += 20 * k; p.haR += 20 * k; p.dos += 16 * k; p.cou -= 20 * k; p.epL += 25 * k; p.epR += 25 * k; p.adL -= 22 * k; p.adR -= 22 * k; } coureur.vers(p, dj, 'course', coureur.allure === 'glisse' || (coureur.allure === 'course' && coureur.dE > .2) ? .26 : .15); }
  if (j.y < .05 && j.glisse > 0 && Math.random() < .8) { ch(j.s + .3, j.x, .06, A); effets.jette(A, 2, '#ffbe6a', { v: 1.5, haut: 1.8, taille: .09, vie: .4 }); } const pas = Math.floor(j.ph * 2); if (pas !== j.pas && j.y < .05 && !j.glisse) { j.pas = pas; ch(j.s - .2, j.x + (pas % 2 ? .14 : -.14), .05, A); effets.jette(A, 2, TXT.poussiere, { v: .7, haut: .9, taille: .16, lum: false, a: .28, g: 1, vie: .5 }); }
  const tot = garde.total ??= garde.lit('total', 0); if (tot >= 300 && Math.random() < .7) { ch(j.s - .2, j.x, .7 + j.y, A); const c = tot >= 15000 ? new THREE.Color().setHSL(performance.now() / 900 % 1, .9, .6) : tot >= 5000 ? '#dfe9ff' : tot >= 1500 ? '#4dffa8' : '#ff8a3d'; effets.jette(A, 1, c, { v: .4, haut: .5, taille: .13, g: 0, vie: .7 }); }
}
function agonie(dt) {
  j.tm += dt; if (j.mort === 'trou') { j.vy -= 25 * dt; j.y += j.vy * dt; j.s += j.v * dt * .45; j.v *= Math.exp(-dt * 1.2); coureur.vers(POSES.chute, dt, 'chute', .35); } else { j.v *= Math.exp(-dt * 7); if (j.tm < .4) j.s -= dt * 3.2; j.y = Math.max(0, j.y - dt * 5); coureur.vers(j.tm < .14 ? POSES.heurt : POSES.tombe, dt, j.tm < .14 ? 'heurt' : 'tombe', j.tm < .14 ? .1 : .38); }
  if (j.tm > 1.25) { garde.ecrit('parties', garde.lit('parties', 0) + 1); garde.total = undefined; fini(); }
}
function placeCoureur() { const g = coureur.g; par.chemin.matrice(j.s, j.x, j.y, Math.PI + j.lac * .055, 1, M, 0, 0); M.decompose(g.position, g.quaternion, g.scale); g.visible = !(j.inv > 0 && j.bonus.ailes.t <= 0 && Math.floor(performance.now() / 70) % 3 === 0); }
function camera(dt) {
  const p = cam.aspect < .8, c = par.chemin, gl = j.glisse > 0 ? 1 : 0, v = j.v; const rec = p ? 5.7 : 5.2, h = p ? 3.35 : 2.85; const s = j.mort ? Math.max(1, j.s - rec - .4) : j.s - rec; cm.x += (j.x * .72 - cm.x) * (1 - Math.exp(-dt * 7)); cm.h += (Math.max(0, j.y) * .42 - cm.h) * (1 - Math.exp(-dt * 7));
  c.repere(s, A, q); A.add(MI.set(cm.x, h + cm.h - gl * .35, 0).applyQuaternion(q)); const courbe = Math.min(1, Math.abs(c.capA(j.s + 9) - c.capA(Math.max(0, j.s - 6))) / 1.3), kc = courbe * courbe * (3 - 2 * courbe); c.repere(j.s + (p ? 7.5 : 9) * (1 - .86 * kc), B, q); // en virage, on regarde le coureur
  B.add(MI.set(cm.x * .75, (p ? 1.05 : 1.35) + cm.h * .8, 0).applyQuaternion(q)); const f = cm.ok ? 1 - Math.exp(-dt * 16) : 1; cm.ok = true; cm.p.lerp(A, f); cm.r.lerp(B, f); // suit en souplesse
  if (f < 1) { MI.copy(A).sub(cm.p); const l = MI.length(); if (l > 2.2) cm.p.addScaledVector(MI, (l - 2.2) / l); MI.copy(B).sub(cm.r); const m = MI.length(); if (m > 2.6) cm.r.addScaledVector(MI, (m - 2.6) / m); }
  cam.position.copy(cm.p); cm.sec *= Math.exp(-dt * 5); if (!reduit) { const t = performance.now() * .001, k = cm.sec * .32; cam.position.x += Math.sin(t * 61) * k; cam.position.y += Math.sin(t * 53 + 1) * k + Math.sin(j.ph * 4 * Math.PI) * .018; } cam.lookAt(cm.r); const roul = c.lit(c.devers, j.s) * .5 - j.lac * .0035; cm.roul += (roul - cm.roul) * (1 - Math.exp(-dt * 6)); cam.rotateZ(cm.roul); const fov = (p ? 66 : 54) + (reduit ? 0 : (v - 10) * .9); cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt * 4)); cam.updateProjectionMatrix();
}
// ---------- boucle
let temps = 0, tq = 0, nq = 0, lourd = 0, avant = null;
/** Garde l'image fluide : si l'appareil peine, on baisse la finesse ; si ça ne change rien (écran bridé), on la remet. */
function regle(dt) {
  lourd = dt < .05 ? 0 : lourd + 1; if (dt < .05 || lourd > 4) { tq += dt; nq++; } /* un à-coup isolé ne compte pas */ if (tq < 1.5 || Q.has('fixe')) return; const m = tq / nq * 1000; tq = nq = 0;
  if (avant) { const a = avant; avant = null; if (m > a.m * .93) { dens = a.dens; taille(); tq = -1e9; return; } garde.ecrit('dens', dens); }
  if (m > 19.5 && dens > .85) { avant = { m, dens }; dens = Math.max(.85, dens * Math.max(.74, Math.min(.92, Math.sqrt(16.5 / m)))); taille(); }
}
function rendu(dt) {
  U.uT.value += dt; const c = par.chemin; ch(j.s, 0, 0, U.uJ.value); const cap = c.capA(j.s); U.uF.value.set(-Math.sin(cap), 0, -Math.cos(cap)); const t = U.uT.value; U.uC.value.set(.0003 + .00055 * Math.sin(t * .13), .0011 * Math.sin(t * .11)); monde.maj(dt, j.s, effets); placeCoureur(); camera(dt); ciel.maj(dt, j.s0, U.uJ.value, cap, reduit); monde.teinte(ciel); monde.anime(dt, j, cam, effets.u.h.value); if (coureur.r) { coureur.r.visible = carte === 'galaxie' && (j.mort !== 'trou') && !par.trous.some(t => j.s > t.s0 && j.s < t.s1); coureur.reflete(j.y); } effets.maj(dt, ciel.e.orage, coureur.g.position); image.rend(scene, cam);
}
function boucle(t) {
  requestAnimationFrame(boucle); const dt = Math.min(.05, (t - temps) / 1000 || .016); temps = t; if (etat === 'pause' || etat === 'fin' || etat === 'accueil') { son.maj(false, 0, 0); if (etat === 'fin' && !$('fin').hidden) rendu(dt * .25); return; }
  avance(dt); if (etat === 'course') { aide(); hud.maj(j); } son.maj(!j.mort, j.v, Math.min(1, j.s0 / 2200)); rendu(dt); regle(dt); 
}
async function tente(l, u) { for (let i = 0; ; i++) try { return await l.loadAsync(u); } catch (e) { if (i > 3) throw e; await new Promise(r => setTimeout(r, 400 * 2 ** i)); } }
let tour = 0; const G3 = new GLTFLoader(); G3.register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'images_simples' }; });
/** Prépare une carte (une seule fois), puis la met en scène. */
async function charge(nom) {
  const moi = ++tour, C = CARTES[nom], B = $('bJouer'); carte = nom; TXT = C; habille(); B.disabled = true; B.textContent = 'Loading';
  const total = C.images.length + C.modeles.length + 2; let fait = 0; const un = p => p.then(v => { fait++; if (moi === tour && B.disabled) B.textContent = 'Loading ' + Math.round(fait / total * 100) + ' %'; return v; });
  const m = mondes[nom] ??= (async () => {
    const L = new THREE.TextureLoader(), tex = {}, mod = {}, sc = new THREE.Scene(); const [, objs] = await Promise.all([Promise.all(C.images.map(async n => { const t = tex[n] = await un(tente(L, `./${n}.webp`)); if (nom === 'galaxie' ? true : !n.endsWith('_n') && n !== 'mer' && !n.startsWith('nuage')) t.colorSpace = THREE.SRGBColorSpace; })), Promise.all(C.modeles.map(n => un(tente(G3, `./${n}.glb`)))), (homme ??= tente(G3, './coureur.glb')), nom === 'galaxie' ? (loin ??= tente(G3, './coureur_loin.glb')) : 0]);
    for (const o of objs) o.scene.traverse(x => { if (x.isMesh) mod[x.name] = x; }); const gal = nom === 'galaxie', ci = new (gal ? CielGalaxie : Ciel)(sc, tex, mod, mobile), mo = new (gal ? MondeGalaxie : Monde)(sc, tex, mod, mobile); if (gal) mo.equipe((await loin).scene, !mobile); ci.surEclair = () => etat === 'course' && son.tonnerre();
    const pm = new THREE.PMREMGenerator(r), es = new THREE.Scene(); ci.maj(.016, 300, new THREE.Vector3(), 0, true); es.add(ci.dome.clone()); ci.studio?.(es); sc.environment = pm.fromScene(es, 0, 1, 1000).texture; sc.environmentIntensity = gal ? .55 : .3; pm.dispose(); return { scene: sc, ciel: ci, monde: mo };
  })(); m.catch(() => { delete mondes[nom]; homme = loin = undefined; });
  const x = await m, H = await homme; if (moi !== tour) return; if (!coureur) { matiere = combinaison(ORANGE); coureur = new Coureur(H.scene, matiere); coureur.miroir(); effets = new Effets(x.scene, mobile); hud = new Hud(); }
  scene = x.scene; monde = x.monde; ciel = x.ciel; scene.add(coureur.g, effets.m, effets.pluie); hud.carte(carte, TXT); son.style = carte; garde.ecrit('carte', nom); neuve(7); taille(); r.compile(scene, cam); rendu(.016); B.disabled = false; B.textContent = 'Play';
}
function habille() { document.body.dataset.carte = carte; $('titre').textContent = TXT.nom; $('texte').innerHTML = TXT.texte; $('fMonnaie').textContent = TXT.monnaie[0].toUpperCase() + TXT.monnaie.slice(1) + ' collected'; for (const b of document.querySelectorAll('#cartes button')) b.setAttribute('aria-checked', b.dataset.c === carte); }
function choisit(nom) { if (nom === carte && !$('bJouer').disabled) return; charge(nom).catch(rate); } function rate(e) { console.error(e); $('bJouer').textContent = 'Could not load'; }
for (const b of document.querySelectorAll('#cartes button')) b.onclick = () => choisit(b.dataset.c);
addEventListener('resize', () => coureur && taille());
if (Q.has('test')) { const K = { image, lance, geste, r, cam, avance, rendu, choisit, saute(s) { j.s += s - j.s0; j.s0 = s; while (par.virages[j.iV]?.s + (par.virages[j.iV]?.L ?? VIRAGE) < j.s) j.iV++; par.etends(j.s + 500); monde.vide(); monde.iC = 0; while (par.choses[monde.iC]?.s < j.s) monde.iC++; cm.ok = false; } }; for (const [k, f] of Object.entries({ j: () => j, par: () => par, monde: () => monde, ciel: () => ciel, scene: () => scene, hud: () => hud, coureur: () => coureur, effets: () => effets, carte: () => carte })) Object.defineProperty(K, k, { get: f }); window.K_ = K; }
charge(carte).then(() => { if (window.K_) window.K = window.K_; requestAnimationFrame(boucle); }).catch(rate);
