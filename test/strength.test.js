import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ganjiIndex } from '../src/engine/constants.js';
import { FORMULAS, judgeStrength } from '../src/engine/strength.js';
import { chartAt, strengthCodes } from '../src/engine/enumerate.js';

const python = JSON.parse(readFileSync(new URL('./fixtures/python-engine.json', import.meta.url)));
const chartOf = (text) => text.split(' ').map(ganjiIndex);

test('세 공식의 채점 내역을 더하면 점수가 된다', () => {
  const [score, two, steps] = judgeStrength(chartOf('기묘 병자 무오 무오'));
  assert.equal(score.lines.length, 8);
  assert.equal(score.lines.reduce((sum, line) => sum + (line.met ? line.points : 0), 0), score.total);
  // 내 편: 기10 병10 무10 무10 오15 오15 = 70점
  assert.deepEqual([score.total, score.verdict], [70, 1]);
  assert.deepEqual(two.lines.map((line) => line.met), [false, true, true]);
  assert.deepEqual(steps.lines.map((line) => line.met), [false, true, true]);
  assert.deepEqual([two.verdict, steps.verdict], [1, 0]);
});

test('딱 절반이면 월지로 정한다', () => {
  let ties = 0;
  for (let i = 0; i < 518_400; i += 7) {
    const [score] = judgeStrength(chartAt(i, true));
    if (score.total !== 55) continue;
    ties += 1;
    assert.equal(score.verdict, score.lines.find((line) => line.char === 'b1').met ? 1 : -1);
  }
  assert.ok(ties > 0);
});

test('전체 51만 8,400개의 세 공식 답이 파이썬 엔진과 같다', () => {
  const codes = strengthCodes(true);
  assert.equal(createHash('sha256').update(codes).digest('hex'), python.strength.sha256);
  const histogram = new Array(27).fill(0);
  codes.forEach((code) => { histogram[code] += 1; });
  assert.deepEqual(histogram, python.strength.histogram);
});

test('한 사람 풀이와 전수 집계의 답이 같다', () => {
  const codes = strengthCodes(true);
  for (let i = 0; i < codes.length; i += 3989) {
    const verdicts = judgeStrength(chartAt(i, true)).map((f) => f.verdict + 1);
    assert.equal(verdicts[0] * 9 + verdicts[1] * 3 + verdicts[2], codes[i]);
  }
});

test('시각을 모르면 풀지 않는다', () => {
  assert.equal(judgeStrength([15, 12, 54, null]), null);
});
