// Baut eine einzige HTML-Datei: läuft im Browser, im Spielserver und in der Desktop-Version.
import { build } from 'esbuild'; import fs from 'node:fs';
const r = await build({ entryPoints: ['src/client/main.js'], bundle: true, format: 'iife', target: 'es2022', minify: !process.argv.includes('--dev'), write: false, legalComments: 'none', charset: 'utf8' });
const f = w => fs.readFileSync(`node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-${w}-normal.woff2`).toString('base64');
const css = [500, 600, 700].map(w => `@font-face{font-family:"Barlow Semi Condensed";font-weight:${w};src:url(data:font/woff2;base64,${f(w)}) format("woff2")}`).join('') + fs.readFileSync('src/client/style.css', 'utf8');
const h = fs.readFileSync('src/client/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/game.html', h); console.log('dist/game.html', (h.length / 1e6).toFixed(2), 'MB');
// Dieselbe Datei für GitHub Pages (Branch main, Ordner /docs)
fs.mkdirSync('docs', { recursive: true }); fs.writeFileSync('docs/index.html', h); fs.writeFileSync('docs/.nojekyll', '');
