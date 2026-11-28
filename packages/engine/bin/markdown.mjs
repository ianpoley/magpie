#!/usr/bin/env node

const { paths } = await import('../src/config.ts');
const { buildMarkdownFiles } = await import('../src/sync/run.ts');
const { err, ui, tildePaths } = await import('../src/terminal.ts');

const files = paths();
const { built, errors } = await buildMarkdownFiles(files);
for (const error of errors) console.error(`${err.dim('[markdown]')} ${err.red(`✗ ${error}`)}`);
if (built.length > 0) console.log(`${ui.paint.dim('[markdown]')} built ${built.join(' and ')} into ${tildePaths(files.markdownDir)}`);
if (built.length + errors.length === 0) console.error(`${err.dim('[markdown]')} ${err.yellow(`▲ there is no export to build from in ${tildePaths(files.dataDir)}`)}`);
process.exit(errors.length > 0 || built.length === 0 ? 1 : 0);
