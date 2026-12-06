import { build } from 'esbuild'; import fs from 'fs';
const out = await build({ entryPoints: [new URL('./lab.js', import.meta.url).pathname], bundle: true, write: false, format: 'iife' });
fs.mkdirSync('/tmp/lab', { recursive: true });
fs.writeFileSync('/tmp/lab/index.html', `<!doctype html><body style="margin:0"><script>${out.outputFiles[0].text}</script></body>`);
console.log('ok');
