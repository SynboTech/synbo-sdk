#!/usr/bin/env node
// Regenerate OpenAPI types from Multilingual Content Service public contract.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname, resolve} from 'node:path';
import {mkdirSync} from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(here, '..');
const input = resolve(pkgRoot, '../../../Multilingual Content Service/api/openapi.yaml');
const outDir = resolve(pkgRoot, 'src/generated');
const output = resolve(outDir, 'openapi.ts');

mkdirSync(outDir, {recursive: true});
const res = spawnSync(
  'npx',
  ['--yes', 'openapi-typescript@7', input, '-o', output, '--enum', 'false'],
  {stdio: 'inherit', cwd: outDir},
);
if (res.status !== 0) process.exit(res.status ?? 1);
console.log(`Generated ${output}`);
