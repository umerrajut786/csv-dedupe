import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));

function entryProgram() {
  const outputDir = mkdtempSync(join(tmpdir(), 'entry-'));
  const run = spawnSync(process.execPath, [join(root, 'main.ts')], {
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: outputDir }, encoding: 'utf8',
  });
  assert.equal(run.status, 0, run.stderr);
  return readFileSync(join(outputDir, 'entry.txt'), 'utf8');
}

function dedupe(program, input) {
  const dir = mkdtempSync(join(tmpdir(), 'csv-'));
  const inputDir = mkdtempSync(join(tmpdir(), 'in-'));
  const outputDir = mkdtempSync(join(tmpdir(), 'out-'));
  writeFileSync(join(dir, 'main.mjs'), program);
  writeFileSync(join(inputDir, 'case.in'), input);
  const run = spawnSync(process.execPath, [join(dir, 'main.mjs')], {
    env: { ...process.env, MAKEFUN_INPUT_DIR: inputDir, MAKEFUN_OUTPUT_DIR: outputDir },
    encoding: 'utf8',
  });
  assert.equal(run.status, 0, run.stderr);
  return readFileSync(join(outputDir, 'case.out'), 'utf8');
}

test('entry is a main.mjs program within 1000 characters', () => {
  const program = entryProgram();
  assert.ok(program.trimEnd().length <= 1000, `${program.trimEnd().length} chars`);
  assert.ok(program.includes('new Set()'));
  assert.ok(program.includes('/input'));
  assert.ok(program.includes('/output'));
});

test('header once, duplicates dropped, first occurrence and order kept', () => {
  const program = entryProgram();
  assert.equal(
    dedupe(program, 'id,name\n1,ana\n2,bob\n1,ana\n3,cy\n2,bob\n'),
    'id,name\n1,ana\n2,bob\n3,cy\n');
});

test('whole-line comparison and one trailing empty line ignored', () => {
  const program = entryProgram();
  // "1,ana " differs from "1,ana"; the final blank line is not a row,
  // but an interior empty row is data and is kept once.
  assert.equal(
    dedupe(program, 'h\n1,ana\n1,ana \n\n\n1,ana\n\n'),
    'h\n1,ana\n1,ana \n\n');
  assert.equal(dedupe(program, 'only,header\n'), 'only,header\n');
  assert.equal(dedupe(program, 'h\na\na'), 'h\na\n');
});
