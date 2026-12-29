// Writes live.txt: the build number and the SHA-256 of every game file. The app downloads whatever changed.
// usage: node live.mjs          raise the build number if any game file changed
//        node live.mjs --check  fail if live.txt is out of date
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), list = join(root, 'live.txt');
const walk = p => (statSync(join(root, p)).isDirectory() ? readdirSync(join(root, p)).flatMap(f => walk(`${p}/${f}`)) : [p]);
const files = ['index.html', 'privacy.html', 'style.css', 'cover.jpg', 'icon-phone.png', 'manifest.json', 'src', 'vendor', 'fonts'].flatMap(walk).sort();
const body = files.map(f => `${createHash('sha256').update(readFileSync(join(root, f))).digest('hex')} ${f}\n`).join('');
const old = existsSync(list) ? readFileSync(list, 'utf8') : 'build 0\n', cut = old.indexOf('\n') + 1, build = Number(old.slice(6, cut));
if (old.slice(cut) === body) console.log(`Build ${build}, up to date`);
else if (process.argv.includes('--check')) { console.error('live.txt is out of date: run node apps/live.mjs'); process.exit(1); }
else { writeFileSync(list, `build ${build + 1}\n${body}`); console.log(`Build ${build + 1}`); }
