import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ganjiName } from '../src/engine/constants.js';
import { computeChart } from '../src/engine/pillars.js';

const at = (year, month, day, hour, minute = 0) => computeChart({ year, month, day, hour, minute, timeUnknown: false, lunar: null });
const names = (chart) => chart.pillars.map((g) => (g === null ? null : ganjiName(g))).join(' ');

test('널리 알려진 명식', () => {
  assert.equal(names(at(1915, 11, 25, 2)), '을묘 정해 경신 정축');
  assert.equal(names(at(1917, 11, 14, 4)), '정사 신해 경신 무인');
  assert.equal(names(at(2000, 1, 1, 12)), '기묘 병자 무오 무오');
});

test('파이썬 엔진과 무작위 시각 800개가 같다', () => {
  const rows = JSON.parse(readFileSync(new URL('./fixtures/python-moments.json', import.meta.url)));
  assert.equal(rows.length, 800);
  for (const [year, month, day, hour, minute, expected] of rows) {
    assert.equal(names(at(year, month, day, hour, minute)), expected, `${year}-${month}-${day} ${hour}:${minute}`);
  }
});

test('해와 달은 설날이 아니라 입춘에 바뀐다', () => {
  assert.equal(names(at(1989, 2, 4, 0)).slice(0, 5), '무진 을축');
  assert.equal(names(at(1989, 2, 4, 15)).slice(0, 5), '기사 병인');
});

test('과정에 나온 숫자를 그대로 따라가면 답이 나온다', () => {
  const { steps, pillars } = at(1995, 8, 24, 15, 30);
  assert.equal(steps.year.quotient * 60 + steps.year.remainder, steps.year.sajuYear - 4);
  assert.equal(steps.year.remainder, pillars[0]);
  assert.equal(steps.day.quotient * 60 + steps.day.remainder, steps.day.daysSinceBase);
  assert.equal(steps.day.remainder, pillars[2]);
  assert.equal((steps.month.firstGanji + steps.month.index) % 60, pillars[1]);
  assert.equal((steps.hour.firstGanji + steps.hour.index) % 60, pillars[3]);
  assert.deepEqual([steps.month.start.name, steps.month.end.name], ['입추', '백로']);
  assert.deepEqual([steps.clock.correction, steps.clock.solar.hour, steps.clock.solar.minute], [30, 15, 0]);
});

test('밤 11시 30분부터는 다음 날 일주로 본다', () => {
  const before = at(2001, 6, 10, 23, 29);
  const after = at(2001, 6, 10, 23, 30);
  assert.equal(after.pillars[2], (before.pillars[2] + 1) % 60);
  assert.equal(after.steps.day.dayShift, 1);
  assert.equal(before.steps.day.dayShift, 0);
  // 서머타임 때 0시 20분은 해 시각으로 전날 밤 10시 50분이다
  assert.equal(at(1988, 7, 15, 0, 20).steps.day.dayShift, -1);
  assert.equal(after.pillars[3] % 12, 0);
});

test('서머타임과 옛 표준시를 벗겨내고 시주를 정한다', () => {
  const summer = at(1988, 7, 15, 14, 0);
  assert.equal(summer.steps.clock.correction, 90);
  assert.equal(ganjiName(summer.pillars[3]).slice(1), '오');
  assert.equal(at(1957, 1, 15, 13, 10).steps.clock.correction, 0);
  assert.equal(ganjiName(at(1957, 1, 15, 13, 10).pillars[3]).slice(1), '미');
});

test('시각을 모르면 시주를 비운다', () => {
  const chart = computeChart({ year: 1995, month: 8, day: 24, hour: null, minute: null, timeUnknown: true, lunar: null });
  assert.equal(names(chart).startsWith(names(at(1995, 8, 24, 12)).slice(0, 8)), true);
  assert.equal(chart.pillars[3], null);
  assert.equal(chart.steps.hour, null);
});

test('경계 근처면 달라질 수 있는 답을 함께 알린다', () => {
  const kinds = (chart) => chart.alternatives.map((a) => a.kind);
  assert.deepEqual(kinds(at(1995, 8, 24, 14, 30)), []);
  assert.deepEqual(kinds(at(1995, 8, 24, 15, 32)), ['hour']);
  assert.ok(kinds(at(2024, 2, 4, 17, 0)).includes('term'));
  assert.ok(kinds(at(2001, 6, 10, 23, 45)).includes('night'));
  // 30분을 빼지 않는 만세력이면 시주가 달라지는 때
  const plain = at(1995, 8, 24, 15, 15).alternatives;
  assert.deepEqual(plain.map((a) => a.kind), ['clock']);
  assert.equal(ganjiName(plain[0].pillars[3]).slice(1), '신');
  assert.equal(ganjiName(at(1995, 8, 24, 15, 15).pillars[3]).slice(1), '미');
  assert.deepEqual(kinds(at(1957, 1, 15, 13, 15)), []);
  for (const alternative of at(2024, 2, 4, 17, 0).alternatives) assert.equal(alternative.pillars.length, 4);
  const unknown = computeChart({ year: 2024, month: 2, day: 4, hour: null, minute: null, timeUnknown: true, lunar: null });
  assert.deepEqual(kinds(unknown), ['term']);
});
