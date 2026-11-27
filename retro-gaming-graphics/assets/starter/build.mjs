// Bundles src/main.js (+ three.js) into dist/ (no CDN needed). `node build.mjs --serve` serves it.
import { build, context } from 'esbuild';
import { cpSync, mkdirSync } from 'node:fs';
const serve = process.argv.includes('--serve');
mkdirSync('dist', { recursive: true });
cpSync('index.html', 'dist/index.html');
const opts = { entryPoints: ['src/main.js'], bundle: true, format: 'iife', target: ['es2020'], outfile: 'dist/main.js', minify: !serve, sourcemap: serve ? 'inline' : false, logLevel: 'info' };
if (serve) {
  const ctx = await context(opts);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: 'dist', port: 5190, host: '127.0.0.1' });
  console.log(`retro starter on http://127.0.0.1:${port}`);
} else { await build(opts); console.log('built dist/'); }
