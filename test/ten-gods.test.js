import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { TEN_GODS, elementCounts, tenGodIndex, tenGodsOf } from '../src/engine/ten-gods.js';
import { chartAt, elementCodes, godMasks } from '../src/engine/enumerate.js';
import { ganjiIndex } from '../src/engine/constants.js';

const python = JSON.parse(readFileSync(new URL('./fixtures/python-engine.json', import.meta.url)));
const chartOf = (text) => text.split(' ').map(ganjiIndex);

test('십성표: 갑과 계에서 본 열 천간', () => {
  const row = (me) => Array.from({ length: 10 }, (_, other) => TEN_GODS[tenGodIndex(me, other)]).join(' ');
  assert.equal(row(0), '비견 겁재 식신 상관 편재 정재 편관 정관 편인 정인');
  assert.equal(row(9), '상관 식신 정재 편재 정관 편관 정인 편인 겁재 비견');
});

test('지지는 본기로 십성을 정하고, 근거 글자를 함께 준다', () => {
  const gods = tenGodsOf(chartOf('기묘 병자 무오 무오'));
  assert.deepEqual(gods.map((g) => `${g.char}:${g.name}`), ['s0:겁재', 'b0:정관', 's1:편인', 'b1:정재', 'b2:정인', 's3:비견', 'b3:정인']);
  assert.equal(tenGodsOf([15, 12, 54, null]).length, 5);
});

test('오행 개수', () => {
  assert.deepEqual(elementCounts(chartOf('기묘 병자 무오 무오')), [1, 3, 3, 0, 1]);
  assert.equal(elementCounts([15, 12, 54, null]).reduce((a, b) => a + b), 6);
});

test('전체 51만 8,400개의 오행 개수가 파이썬 엔진과 같다', () => {
  const codes = elementCodes(true);
  assert.equal(codes.length, python.charts);
  const base9 = Uint32Array.from(codes, (code) => [0, 1, 2, 3, 4].reduce((sum, i) => sum + ((code >> (i * 4)) & 15) * 9 ** i, 0));
  assert.equal(createHash('sha256').update(base9).digest('hex'), python.elementsSha256);
});

test('전체 51만 8,400개의 십성 열 개가 파이썬 엔진과 같다', () => {
  const masks = godMasks(true);
  assert.equal(createHash('sha256').update(new Uint8Array(masks.buffer)).digest('hex'), python.godsSha256);
});

test('한 사람 풀이의 십성과 전수표의 십성이 같다', () => {
  const masks = godMasks(true);
  for (let i = 0; i < masks.length; i += 3001) {
    const mine = tenGodsOf(chartAt(i, true)).reduce((bits, god) => bits | (1 << god.index), 0);
    assert.equal(mine, masks[i]);
  }
});
