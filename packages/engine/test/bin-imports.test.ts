import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BIN = fileURLToPath(new URL('../bin/', import.meta.url));
const DESTRUCTURED = /\{([^{}]+)\}\s*=\s*await import\(['"](\.\.?\/[^'"]+)['"]\)/g;
const NAMESPACE = /\b(\w+)\s*=\s*await import\(['"](\.\.\/src\/[^'"]+)['"]\)/g;
const STATIC = /^import\s*\{([^{}]+)\}\s*from\s*['"](\.\.?\/[^'"]+)['"]/gm;
const EXPORTED = /^export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/gm;

async function exportsOf(specifier: string): Promise<Record<string, unknown>> {
  const path = resolve(BIN, specifier);
  if (specifier.startsWith('../src/')) return import(pathToFileURL(path).href);
  return Object.fromEntries([...readFileSync(path, 'utf8').matchAll(EXPORTED)].map(([, name]) => [name, true]));
}

const takenNames = (list: string): string[] =>
  list
    .split(',')
    .map((part) => part.split(':')[0].split('=')[0].split(/\s+as\s+/)[0].trim())
    .filter(Boolean);

test('every name a bin script takes from src is exported there', async () => {
  const missing: string[] = [];
  let checked = 0;
  for (const file of readdirSync(BIN).filter((name) => name.endsWith('.mjs'))) {
    const source = readFileSync(join(BIN, file), 'utf8');
    for (const [, list, specifier] of [...source.matchAll(DESTRUCTURED), ...source.matchAll(STATIC)]) {
      const exported = await exportsOf(specifier);
      for (const name of takenNames(list)) {
        checked += 1;
        if (!(name in exported)) missing.push(`${file} takes ${name} from ${specifier}`);
      }
    }
    for (const [, binding, specifier] of source.matchAll(NAMESPACE)) {
      const exported = await exportsOf(specifier);
      for (const [, member] of source.matchAll(new RegExp(`(?<![\\w/.-])${binding}\\.(\\w+)`, 'g'))) {
        checked += 1;
        if (!(member in exported)) missing.push(`${file} reads ${binding}.${member} from ${specifier}`);
      }
    }
  }
  assert.deepEqual(missing, []);
  assert.ok(checked > 50, `only ${checked} names were checked, so the patterns no longer match how bin imports src`);
});
