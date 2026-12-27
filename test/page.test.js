// 첫 화면 파일의 약속: 생일이 나갈 길을 막아 두었고, 가리키는 파일이 모두 있다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { FORMULAS } from '../src/engine/strength.js';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
const directives = Object.fromEntries(policy.split(';').map((part) => part.trim().split(/\s+/)).map(([name, ...values]) => [name, values]));
const inlineScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
const hashOf = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

test('따로 허락하지 않은 것은 모두 막는다', () => {
  assert.deepEqual(directives['default-src'], ["'none'"]);
  assert.deepEqual(directives['form-action'], ["'none'"]);
  assert.deepEqual(directives['base-uri'], ["'none'"]);
  assert.deepEqual(directives['img-src'], ['data:']);
  assert.equal('connect-src' in directives, false);
});

test('페이지에 적힌 코드는 해시로 허락한 것뿐이다', () => {
  assert.deepEqual(directives['script-src'], ["'self'", ...inlineScripts.map(hashOf)]);
  assert.doesNotMatch(html, /\son[a-z]+=/);
  assert.doesNotMatch(html, /\sstyle=/);
});

test('강약 공식마다 출처가 적혀 있다', () => {
  const sources = [...html.matchAll(/<a href="https:\/\/[^"]+">([^<]+)<\/a>/g)].map((match) => match[1]);
  assert.equal(FORMULAS.length, 3);
  FORMULAS.forEach(({ name }) => assert.ok(sources.some((text) => text.includes(name)), name));
});

test('가리키는 파일이 모두 있다', () => {
  const files = [...html.matchAll(/(?:src|href)="((?:src|styles)\/[^"]+)"/g)].map((match) => match[1]);
  assert.ok(files.length > 5);
  files.forEach((file) => assert.ok(existsSync(new URL(file, root)), file));
});
