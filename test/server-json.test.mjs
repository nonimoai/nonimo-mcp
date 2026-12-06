// The MCP Registry caps server.json `description` at 100 characters. 0.2.0-0.2.2 went out cut mid-word
// («…plan and billing. Run», external audit of 6-dec-2026): this keeps it whole, short and a finished sentence.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const server = JSON.parse(readFileSync(join(RAIZ, 'server.json'), 'utf8'));

test('server.json: the registry description fits in 100 characters and is not cut', () => {
  const d = server.description;
  assert.ok(typeof d === 'string' && d.length > 0 && d.length <= 100, `description is ${d?.length} characters (registry max 100)`);
  assert.match(d, /[.!]$/, 'description must end as a sentence, not cut mid-word');
  assert.doesNotMatch(d, /\bRun$/, 'the old cut text is back');
});
