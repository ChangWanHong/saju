import test from 'node:test';
import assert from 'node:assert/strict';
import { monthSpan, sunLongitude, termTime } from '../src/engine/solar-terms.js';

const MINUTE = 60_000;
// 널리 공표된 이분이지와 입춘 시각(UTC)
const PUBLISHED = [
  [1989, 0, Date.UTC(1989, 2, 20, 15, 28)], [1989, 90, Date.UTC(1989, 5, 21, 9, 53)],
  [1989, 180, Date.UTC(1989, 8, 23, 1, 20)], [1989, 270, Date.UTC(1989, 11, 21, 21, 22)],
  [2000, 0, Date.UTC(2000, 2, 20, 7, 35)], [2000, 90, Date.UTC(2000, 5, 21, 1, 48)],
  [2000, 180, Date.UTC(2000, 8, 22, 17, 27)], [2000, 270, Date.UTC(2000, 11, 21, 13, 37)],
  [2024, 0, Date.UTC(2024, 2, 20, 3, 6)], [2024, 90, Date.UTC(2024, 5, 20, 20, 51)],
  [2021, 315, Date.UTC(2021, 1, 3, 14, 59)], [2022, 315, Date.UTC(2022, 1, 3, 20, 51)],
  [2024, 315, Date.UTC(2024, 1, 4, 8, 27)], [2025, 315, Date.UTC(2025, 1, 3, 14, 10)],
];

test('절기 시각은 공표값과 5분 안에서 맞는다', () => {
  for (const [year, longitude, expected] of PUBLISHED) {
    const gap = Math.abs(termTime(year, longitude) - expected) / MINUTE;
    assert.ok(gap < 5, `${year}년 황경 ${longitude}도: ${gap.toFixed(1)}분 차이`);
  }
});

test('절기 시각의 태양 황경은 그 절기 값이다', () => {
  for (let i = 0; i < 12; i += 1) {
    const longitude = (315 + 30 * i) % 360;
    const gap = ((sunLongitude(termTime(1970, longitude)) - longitude + 540) % 360) - 180;
    assert.ok(Math.abs(gap) < 1e-4);
  }
});

test('한 달은 절기에서 다음 절기까지다', () => {
  const span = monthSpan(Date.UTC(2000, 0, 1, 3));
  assert.equal(span.index, 10);
  assert.equal(span.start.name, '대설');
  assert.equal(span.end.name, '소한');
  assert.ok(span.start.time <= Date.UTC(2000, 0, 1, 3) && Date.UTC(2000, 0, 1, 3) < span.end.time);
});

test('해를 넘기는 달도 앞뒤 절기를 바르게 잡는다', () => {
  for (let day = 0; day < 800; day += 1) {
    const moment = Date.UTC(1999, 0, 1) + day * 86_400_000;
    const { start, end } = monthSpan(moment);
    assert.ok(start.time <= moment && moment < end.time);
    const length = (end.time - start.time) / 86_400_000;
    assert.ok(length > 29 && length < 32, `${length}일`);
  }
});
