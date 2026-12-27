// node outils/photo.mjs url sortie.png [largeur hauteur attente code]
import { createRequire } from 'node:module'; const { chromium } = createRequire('C:/Users/bensa/source/repos/Krooven/package.json')('playwright-core');
const [, , url, out, w = 1600, h = 1000, att = 1500, code] = process.argv;
const b = await chromium.launch({ channel: 'chrome', headless: false, args: ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('console', m => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 900))); p.on('pageerror', e => console.log('ERREUR', e.stack));
await p.goto(url); await p.waitForTimeout(+att); if (code) console.log(JSON.stringify(await p.evaluate(code))); await p.screenshot({ path: out }); await b.close();
