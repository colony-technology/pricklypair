import { build } from 'esbuild';
import { statSync } from 'node:fs';
await build({
  entryPoints: ['web/app.src.js'],
  outfile: 'web/app.js',
  bundle: true,
  minify: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2022'],
  legalComments: 'inline',
  sourcemap: false
});
console.log('Browser WebAuthn/dice client built:', statSync('web/app.js').size, 'bytes');
