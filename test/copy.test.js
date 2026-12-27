// 화면 말투의 약속: 짧게 적고 '~요'나 '~니다'로 끝내지 않는다. 묻지 않은 것은 말하지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const codes = readdirSync(new URL('src', root), { recursive: true }).filter((name) => name.endsWith('.js')).map((name) => `src/${name}`);
const withoutComments = (text) => text.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm, '');
const POLITE_ENDING = /[가-힣]*(?:요|니다)(?![가-힣])/g;
const NOUNS = ['필요', '중요', '주요'];

const UNASKED = /브라우저에서만|저장·전송|전송 없음|전수 집계|꼬리표|예시:|세는 중|기준 결과/g;

test('묻지 않은 안내와 지어낸 낱말이 화면에 없다', () => {
  for (const name of ['index.html', ...codes.filter((one) => /^src\/(ui|app)\/|^src\/main/.test(one))]) {
    assert.deepEqual(withoutComments(readFileSync(new URL(name, root), 'utf8')).match(UNASKED) ?? [], [], name);
  }
});

test('화면에 나오는 말은 ~요나 ~니다로 끝나지 않는다', () => {
  assert.ok(codes.length > 40);
  for (const name of ['index.html', ...codes]) {
    const words = withoutComments(readFileSync(new URL(name, root), 'utf8')).match(POLITE_ENDING) ?? [];
    assert.deepEqual(words.filter((word) => !NOUNS.includes(word)), [], name);
  }
});
