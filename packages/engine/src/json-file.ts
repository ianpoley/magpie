import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { isRecord } from './util.ts';

export function readJsonObject(path: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(readFileSync(path, 'utf8'));
    return isRecord(value) ? value : {};
  } catch {
    return {};
  }
}

export function writeJson(path: string, value: unknown, options: { ownerOnlyDir?: boolean } = {}): void {
  mkdirSync(dirname(path), { recursive: true, ...(options.ownerOnlyDir ? { mode: 0o700 } : {}) });
  const draft = `${path}.${process.pid}.tmp`;
  writeFileSync(draft, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(draft, path);
}

export function updateJson(path: string, change: (current: Record<string, unknown>) => Record<string, unknown>): void {
  writeJson(path, change(readJsonObject(path)));
}
