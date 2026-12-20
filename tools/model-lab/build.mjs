import { build } from 'esbuild';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const html = path.resolve(process.argv[2] ?? path.join(tmpdir(), 'lab', 'index.html'));
const out = await build({
  entryPoints: [fileURLToPath(new URL('./lab.js', import.meta.url))], bundle: true, write: false, format: 'iife',
});
fs.mkdirSync(path.dirname(html), { recursive: true });
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><title>Neon Coast Model Lab</title><body style="margin:0"><script>${out.outputFiles[0].text}</script></body>`);
console.log(html);
