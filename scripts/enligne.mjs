// Construit le jeu et le met en ligne sur GitHub Pages (branche gh-pages, qui ne contient que le jeu prêt à jouer). Usage : node scripts/enligne.mjs [essai]
import { execFileSync, execSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), dir = mkdtempSync(join(tmpdir(), 'kroover-')), git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8' }), lis = (...f) => readFileSync(join(R, ...f), 'utf8').trim();
execSync(`npx vite build --outDir "${dir}" --emptyOutDir --logLevel error`, { cwd: join(R, 'jeu'), stdio: 'inherit' });
// Les bibliothèques et polices libres demandent que leur licence accompagne le jeu
const three = JSON.parse(lis('jeu/node_modules/three/package.json'));
writeFileSync(join(dir, 'licences.txt'), [`three ${three.version} (${three.license})\n\n${lis('jeu/node_modules/three/LICENSE')}`, `Archivo\n\n${lis('marque/OFL-Archivo.txt')}`, `Manrope\n\n${lis('marque/OFL-Manrope.txt')}`].join(`\n\n${'='.repeat(78)}\n\n`) + '\n');
writeFileSync(join(dir, '.nojekyll'), ''); console.log(readdirSync(dir).join('  '));
if (process.argv[2] === 'essai') { console.log(dir); process.exit(0); }
const g = (...a) => execFileSync('git', a, { cwd: R, encoding: 'utf8' }).trim(), rev = g('rev-parse', '--short', 'HEAD');
git('init', '-q', '-b', 'gh-pages'); for (const k of ['user.name', 'user.email']) git('config', k, g('config', k)); git('config', 'core.autocrlf', 'false');
git('add', '-A'); git('commit', '-q', '-m', `Kroover, version ${rev}`);
git('push', '-q', '--force', g('config', 'remote.origin.url'), 'gh-pages'); // une seule version en ligne : pas d'historique de gros fichiers
rmSync(dir, { recursive: true, force: true }); console.log('envoyé :', rev);
