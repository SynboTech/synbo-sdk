import {readFile} from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const root = manifest.exports?.['.'];
if (manifest.main !== 'dist/index.js' || manifest.types !== 'dist/index.d.ts' || root?.import !== './dist/index.js' || root?.types !== './dist/index.d.ts') {
  throw new Error('package entrypoints must target built dist files');
}
await import(new URL('../dist/index.js', import.meta.url));
