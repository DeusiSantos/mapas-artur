// Junta o CSS do Leaflet e o CSS da biblioteca (Tailwind compilado) num único dist/styles.css.
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const leafletDist = dirname(require.resolve('leaflet/dist/leaflet.css'));
const tailwind = require.resolve('tailwindcss/lib/cli.js');

execFileSync(process.execPath, [tailwind, '-i', 'src/styles.css', '-o', 'dist/.tw.css', '--minify'], { stdio: 'inherit' });
writeFileSync('dist/styles.css', `${readFileSync(join(leafletDist, 'leaflet.css'), 'utf8')}\n${readFileSync('dist/.tw.css', 'utf8')}`);
cpSync(join(leafletDist, 'images'), 'dist/images', { recursive: true });
rmSync('dist/.tw.css');
