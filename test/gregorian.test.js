import test from 'node:test';
import assert from 'node:assert/strict';
import { daysInMonth, fromJulianDay, julianDay } from '../src/engine/gregorian.js';

test('율리우스 적일: 알려진 값', () => {
  assert.equal(julianDay(2000, 1, 1), 2451545);
  assert.equal(julianDay(1912, 1, 1), 2419403);
});

test('율리우스 적일과 날짜는 서로 되돌릴 수 있다', () => {
  for (let jd = julianDay(1911, 12, 1); jd <= julianDay(2051, 3, 1); jd += 1) {
    const { year, month, day } = fromJulianDay(jd);
    assert.equal(julianDay(year, month, day), jd);
  }
});

test('달마다 날수', () => {
  assert.equal(daysInMonth(2000, 2), 29);
  assert.equal(daysInMonth(1900, 2), 28);
  assert.deepEqual([4, 7, 8, 11, 12].map((month) => daysInMonth(1995, month)), [30, 31, 31, 30, 31]);
});
