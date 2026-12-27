import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
const meta = readFileSync(new URL('./src/meta.js', import.meta.url), 'utf8');

await build({
  entryPoints: [new URL('./src/main.js', import.meta.url).pathname],
  bundle: true,
  format: 'iife',
  target: ['es2018'],
  outfile: new URL('./e-hentai-ultimate-downloader.user.js', import.meta.url).pathname,
  banner: { js: meta },
  // Bundle the unminified JSZip dist so the artifact stays readable and keeps its license header.
  alias: { jszip: 'jszip/dist/jszip.js' },
  legalComments: 'inline',
  loader: { '.css': 'text' },
  minify: false,
  charset: 'utf8',
  logLevel: 'info',
  logOverride: {
    'commonjs-variable-in-esm': 'silent',
  },
});
