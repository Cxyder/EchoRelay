import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

test('local documentation links and PNGs resolve from their own directories', () => {
  const pages = ['README.md', ...readdirSync('docs').filter(f => f.endsWith('.md')).map(f => 'docs/' + f)];
  for (const page of pages) {
    for (const [, href] of readFileSync(page, 'utf8').matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(https:|#)/.test(href)) continue;
      const path = resolve(dirname(page), href.split('#')[0]);
      assert.ok(existsSync(path), page + ' links to missing ' + href);
      if (path.endsWith('.png')) {
        const bytes = readFileSync(path);
        assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
        assert.equal(bytes.readUInt32BE(16), 960);
        assert.equal(bytes.readUInt32BE(20), 600);
      }
    }
  }
});

// An isolated shell fixture exercises the onboarding prompts and URL parser.
// No real Docker commands or public tunnel are allowed in this test.
test('launcher reuses the saved ID and prints only the current HTTPS endpoint', { skip: process.platform === 'win32' }, t => {
  const dir = mkdtempSync(join(tmpdir(), 'relay-launch-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  copyFileSync('relay.sh', join(dir, 'relay.sh'));
  writeFileSync(join(dir, 'docker'), [
    '#!/bin/sh', 'set -eu', 'case "$*" in',
    '  "compose version") exit 0 ;;',
    '  "compose up "* ) test "$TRIAL_WORD" = "diorama"; test "$TRIAL_MINUTES" = "480" ;;',
    '  "compose --profile quick up -d --no-deps tunnel") exit 0 ;;',
    '  "compose --profile quick logs "* ) echo "https://previous.trycloudflare.com"; echo "| https://current-123.trycloudflare.com |" ;;',
    '  "compose --profile quick ps -q tunnel") echo "fake" ;;',
    '  *) exit 99 ;;', 'esac', '',
  ].join('\n'), { mode: 0o700 });
  const invoke = input => spawnSync('/bin/sh', ['relay.sh', 'quick', 'held', '480', 'diorama'], {
    env: { PATH: dir + ':/usr/bin:/bin' }, cwd: dir, input, encoding: 'utf8',
  });
  assert.notEqual(invoke('not an ID\n').status, 0);
  assert.equal(existsSync(join(dir, '.env')), false);
  const configured = invoke('amzn1.ask.skill.11111111-2222-4333-8444-555555555555\n');
  assert.equal(configured.status, 0, configured.stderr);
  assert.match(configured.stdout, /https:\/\/current-123.trycloudflare.com\/alexa/);
  assert.doesNotMatch(configured.stdout, /previous|amzn1/);
  assert.equal(statSync(join(dir, '.env')).mode & 0o077, 0);
  assert.equal(invoke('').status, 0);
});
