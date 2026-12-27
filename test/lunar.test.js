import test from 'node:test';
import assert from 'node:assert/strict';
import { leapMonthOf, lunarMonthLength, lunarToSolar } from '../src/engine/lunar.js';
import { fromJulianDay, julianDay } from '../src/engine/gregorian.js';

const iso = ({ year, month, day }) => `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
const solar = (year, month, day, leap = false) => iso(lunarToSolar({ year, month, day, leap }));

test('알려진 설날과 추석', () => {
  const newYears = ['1985-02-20', '1988-02-18', '1989-02-06', '1990-01-27', '1997-02-08', '2000-02-05', '2024-02-10', '2025-01-29', '2026-02-17', '2027-02-07', '2028-01-27'];
  for (const date of newYears) assert.equal(solar(Number(date.slice(0, 4)), 1, 1), date);
  assert.equal(solar(1989, 8, 15), '1989-09-14');
  assert.equal(solar(2023, 8, 15), '2023-09-29');
  assert.equal(solar(2025, 8, 15), '2025-10-06');
});

test('알려진 윤달', () => {
  const leaps = { 1917: 2, 1957: 8, 1984: 10, 1987: 6, 1990: 5, 2004: 2, 2006: 7, 2012: 3, 2014: 9, 2017: 5, 2020: 4, 2023: 2, 2025: 6, 1989: 0, 2024: 0 };
  for (const [year, month] of Object.entries(leaps)) assert.equal(leapMonthOf(Number(year)), month, year);
  assert.equal(solar(2023, 2, 1, true), '2023-03-22');
});

test('브라우저 내장 한국 음력과 1912~2050년이 같다 (2017년 2월 초하루만 예외)', () => {
  const format = new Intl.DateTimeFormat('en-u-ca-dangi', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
  const differences = [];
  for (let jd = julianDay(1912, 2, 18); jd <= julianDay(2050, 12, 31); jd += 1) {
    const date = fromJulianDay(jd);
    const parts = Object.fromEntries(format.formatToParts(Date.UTC(date.year, date.month - 1, date.day)).map((p) => [p.type, p.value]));
    const mine = lunarToSolar({ year: Number(parts.relatedYear), month: parseInt(parts.month, 10), day: Number(parts.day), leap: parts.month.endsWith('bis') });
    if (!mine || iso(mine) !== iso(date)) differences.push(iso(date));
  }
  // 2017년 2월 합삭은 26일 23시 58분이라 26일이 초하루다(국내 음력 달력 datedb.net도 같다). 내장 달력은 27일로 본다.
  assert.deepEqual([differences.length, differences[0], differences.at(-1)], [30, '2017-02-26', '2017-03-27']);
});

test('없는 날은 null이다', () => {
  assert.equal(lunarToSolar({ year: 2024, month: 2, day: 1, leap: true }), null);
  assert.equal(lunarToSolar({ year: 1989, month: 1, day: 31, leap: false }), null);
  assert.ok([29, 30].includes(lunarMonthLength(1989, 1, false)));
  assert.equal(lunarToSolar({ year: 1911, month: 1, day: 1, leap: false }), null);
});
