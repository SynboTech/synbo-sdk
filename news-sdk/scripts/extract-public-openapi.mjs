#!/usr/bin/env node
// Extract user-facing NEWS paths into FrontApp/sdk/news-sdk/openapi.public.yaml
// (versioned with the SDK). Optionally mirrors to NEWS Service/api when present.
import {readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, resolve} from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(here, '..');
const newsRoot = resolve(pkgRoot, '../../../NEWS Service');
const fullSpec = resolve(newsRoot, 'api/openapi.yaml');
const publicSpecInSdk = resolve(pkgRoot, 'openapi.public.yaml');
const publicSpecInNews = resolve(newsRoot, 'api/openapi.public.yaml');

async function loadYaml() {
  try {
    return (await import('yaml')).default;
  } catch {
    spawnSync('npm', ['install', '--no-save', '--no-audit', '--no-fund', 'yaml@2'], {
      cwd: '/tmp',
      stdio: 'inherit',
    });
    const require = createRequire('/tmp/package.json');
    return require('yaml');
  }
}

if (!existsSync(fullSpec)) {
  if (existsSync(publicSpecInSdk)) {
    console.log(`Source openapi.yaml missing; keeping existing ${publicSpecInSdk}`);
    process.exit(0);
  }
  console.error(`Missing NEWS OpenAPI source: ${fullSpec}`);
  process.exit(1);
}

const YAML = await loadYaml();
const data = YAML.parse(readFileSync(fullSpec, 'utf8'));

const publicPaths = {
  '/api/v1/contents': ['get'],
  '/api/v1/contents/{contentId}': ['get'],
  '/api/v1/feeds/{feedKey}': ['get'],
};

const refs = new Set();
function walk(o) {
  if (Array.isArray(o)) return o.forEach(walk);
  if (o && typeof o === 'object') {
    for (const [k, v] of Object.entries(o)) {
      if (k === '$ref' && typeof v === 'string' && v.startsWith('#/components/')) refs.add(v);
      else walk(v);
    }
  }
}

const pathsOut = {};
for (const [p, methods] of Object.entries(publicPaths)) {
  const item = data.paths[p];
  if (!item) throw new Error(`missing path ${p}`);
  const out = {};
  for (const m of methods) {
    if (!item[m]) throw new Error(`missing ${m.toUpperCase()} ${p}`);
    out[m] = item[m];
  }
  if (item.parameters) out.parameters = item.parameters;
  pathsOut[p] = out;
  walk(out);
}

const components = data.components || {};
const needed = {
  schemas: new Set(),
  parameters: new Set(),
  headers: new Set(),
  responses: new Set(),
  securitySchemes: new Set(['serviceToken']),
};

function addRef(ref) {
  const parts = ref.split('/');
  if (parts.length < 4 || parts[1] !== 'components') return;
  const kind = parts[2];
  const name = parts[3];
  if (!needed[kind]) needed[kind] = new Set();
  if (needed[kind].has(name)) return;
  needed[kind].add(name);
  walk(components[kind]?.[name]);
}

let prev = -1;
while (refs.size !== prev) {
  prev = refs.size;
  for (const r of [...refs]) addRef(r);
}

const out = {
  openapi: data.openapi,
  info: {
    title: 'NEWS Service Public API',
    version: data.info?.version || '0.9.0',
    description:
      'User-facing published contents and feeds only. Admin and editorial write APIs are excluded.',
  },
  servers: data.servers || [{url: '/'}],
  paths: pathsOut,
  components: {},
};
for (const [kind, names] of Object.entries(needed)) {
  if (!names.size) continue;
  out.components[kind] = {};
  for (const n of [...names].sort()) {
    if (components[kind]?.[n]) out.components[kind][n] = components[kind][n];
  }
}

const yamlText = YAML.stringify(out);
writeFileSync(publicSpecInSdk, yamlText);
console.log(`Wrote canonical ${publicSpecInSdk}`);

if (existsSync(resolve(newsRoot, 'api'))) {
  mkdirSync(resolve(newsRoot, 'api'), {recursive: true});
  copyFileSync(publicSpecInSdk, publicSpecInNews);
  console.log(`Mirrored ${publicSpecInNews}`);
}
