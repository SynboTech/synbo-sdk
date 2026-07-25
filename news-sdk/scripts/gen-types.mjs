#!/usr/bin/env node
// 1) Refresh NEWS public OpenAPI subset into this package
// 2) Generate TypeScript types from the package-local openapi.public.yaml
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname, resolve} from 'node:path';
import {mkdirSync, existsSync} from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(here, '..');
const extract = resolve(pkgRoot, 'scripts/extract-public-openapi.mjs');
const input = resolve(pkgRoot, 'openapi.public.yaml');
const outDir = resolve(pkgRoot, 'src/generated');
const output = resolve(outDir, 'openapi.ts');

const extractRes = spawnSync(process.execPath, [extract], {stdio: 'inherit'});
if (extractRes.status !== 0) process.exit(extractRes.status ?? 1);

if (!existsSync(input)) {
  console.error(`Missing ${input}`);
  process.exit(1);
}

mkdirSync(outDir, {recursive: true});
const res = spawnSync(
  'npx',
  ['--yes', 'openapi-typescript@7', input, '-o', output, '--enum', 'false'],
  {stdio: 'inherit', cwd: outDir},
);
if (res.status !== 0) process.exit(res.status ?? 1);
console.log(`Generated ${output}`);
