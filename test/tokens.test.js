// 색의 약속: 테마에 따라 색을 고르지 못하는 브라우저에서도 밝은 화면의 색이 그대로 나온다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
const COLOR = String.raw`(?:rgb\([^)]*\)|#[0-9a-f]+)`;
const PAIR = new RegExp(String.raw`light-dark\((${COLOR}), ${COLOR}\)`, 'g');
const declared = (text) => new Map([...text.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]));

test('밝은 화면의 색은 기본값과 테마별 값에 똑같이 적혀 있다', () => {
  const [plain, themed = ''] = css.split('@supports');
  assert.doesNotMatch(plain, /:\s*light-dark\(/);
  const basics = declared(plain);
  const pairs = [...declared(themed)].filter(([, value]) => value.includes('light-dark('));
  assert.ok(pairs.length > 20);
  pairs.forEach(([name, value]) => assert.equal(basics.get(name), value.replace(PAIR, '$1'), name));
});
