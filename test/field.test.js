import test from 'node:test';
import assert from 'node:assert/strict';
import { runCensus } from '../src/engine/census.js';
import { ganjiIndex } from '../src/engine/constants.js';
import { chartAt, chartCount } from '../src/engine/enumerate.js';
import { SIDE, indexAt, mixtureField, overlapField, pillarsAt, placeOf, toneRange } from '../src/engine/field.js';
import { averageOverlap, buildReading } from '../src/engine/reading.js';

const CRITERIA = { scope: 'broad', pairs: 'all', base: 'both' };
const SAMPLE = ['을해', '갑신', '정해', '무신'].map(ganjiIndex);
const sum = (values) => values.reduce((a, b) => a + b, 0);
const spots = (hasHour) => [0, 1, 777, 4321, 40_009, chartCount(hasHour) - 1];

test('지도는 720 x 720이고 점 하나가 사주 하나다', () => {
  assert.equal(SIDE * SIDE, chartCount(true));
  const seen = new Set(Array.from({ length: SIDE }, (_, x) => indexAt(x, x, true)));
  assert.equal(seen.size, SIDE);
});

test('자리에서 사주를, 사주에서 자리를 찾는다', () => {
  assert.deepEqual(placeOf(SAMPLE), { x: 11 * 12 + 6, y: 23 * 12 + 8 });
  for (const index of spots(true)) {
    const pillars = chartAt(index, true);
    const { x, y } = placeOf(pillars);
    assert.deepEqual(pillarsAt(x, y, true), pillars);
    assert.equal(indexAt(x, y, true), index);
  }
});

test('시각을 모르면 하루가 세로 열두 점이고, 자리는 그 가운데다', () => {
  for (const index of spots(false)) {
    const pillars = chartAt(index, false);
    const { x, y } = placeOf(pillars);
    assert.equal(y % 12, 6);
    assert.deepEqual([pillarsAt(x, y - 6, false), pillarsAt(x, y + 5, false)], [pillars, pillars]);
    assert.equal(indexAt(x, y, false), index);
  }
});

for (const hasHour of [true, false]) {
  test(`말마다 지도에 칠한 점의 수가 집계와 같다 (시각 ${hasHour ? '앎' : '모름'})`, () => {
    const census = runCensus({ hasHour, criteria: CRITERIA });
    const readings = spots(hasHour).flatMap((index) => buildReading(chartAt(index, hasHour), CRITERIA));
    const keys = [...new Set(readings.map((fact) => fact.key))];
    assert.ok(keys.length > 25);
    for (const key of keys) assert.equal(sum(overlapField([key], { hasHour, criteria: CRITERIA })), census.count(key), key);
  });

  test(`겹치는 말의 수가 두 풀이를 직접 견준 것과 같다 (시각 ${hasHour ? '앎' : '모름'})`, () => {
    const pillars = hasHour ? SAMPLE : [...SAMPLE.slice(0, 3), null];
    const reading = buildReading(pillars, CRITERIA);
    const keys = reading.map((fact) => fact.key);
    const field = overlapField(keys, { hasHour, criteria: CRITERIA });
    const { x, y } = placeOf(pillars);
    assert.equal(field[indexAt(x, y, hasHour)], reading.length);
    const average = averageOverlap(reading, runCensus({ hasHour, criteria: CRITERIA }));
    assert.ok(Math.abs(sum(field) / field.length - average) < 1e-9);
    for (const index of spots(hasHour)) {
      const others = new Set(buildReading(chartAt(index, hasHour), CRITERIA).map((fact) => fact.key));
      assert.equal(field[index], keys.filter((key) => others.has(key)).length);
    }
  });
}

test('좋은 말과 안 좋은 말이 섞였는지의 지도가 집계와 같다', () => {
  for (const scope of ['broad', 'narrow']) {
    const criteria = { ...CRITERIA, scope };
    const { both, goodOnly, badOnly, neither } = runCensus({ hasHour: true, criteria }).mixture;
    const counts = [0, 0, 0, 0];
    mixtureField({ hasHour: true, criteria }).forEach((kind) => { counts[kind] += 1; });
    assert.deepEqual(counts, [both, goodOnly, badOnly, neither]);
  }
});

test('색의 양 끝은 드문 값을 빼고 잡되, 언제나 벌어져 있다', () => {
  assert.deepEqual(toneRange(Uint8Array.from({ length: 1000 }, (_, i) => (i === 0 ? 0 : i === 1 ? 50 : 3 + (i % 8)))), { low: 3, high: 10 });
  const { low, high } = toneRange(new Uint8Array(100));
  assert.ok(high > low);
});

test('모르는 열쇠로 지도를 그리면 알린다', () => {
  assert.throws(() => overlapField(['별자리:사자'], { hasHour: true, criteria: CRITERIA }), /별자리/);
});
