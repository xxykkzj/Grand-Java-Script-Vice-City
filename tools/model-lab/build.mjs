import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const outArg = process.argv.indexOf('--out');
const outDir = outArg > 0 && process.argv[outArg + 1]
  ? process.argv[outArg + 1]
  : (process.platform === 'win32' ? path.join(os.tmpdir(), 'lab') : '/tmp/lab');

const out = await build({
  entryPoints: [fileURLToPath(new URL('./lab.js', import.meta.url))],
  bundle: true,
  write: false,
  format: 'iife',
});
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'index.html');
fs.writeFileSync(outFile, `<!doctype html><body style="margin:0;overflow:hidden"><script>${out.outputFiles[0].text}</script></body>`);
console.log('ok', outFile);
