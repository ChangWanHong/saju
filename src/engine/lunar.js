// 음력을 양력으로 바꾸기 (음력 1912~2050년)
import { fromJulianDay } from './gregorian.js';
import { FIRST_LUNAR_YEAR, FIRST_NEW_YEAR_JD, LAST_LUNAR_YEAR, LUNAR_YEARS } from './lunar-table.js';

const DIGITS = 5;

function readYear(index) {
  const code = parseInt(LUNAR_YEARS.slice(index * DIGITS, (index + 1) * DIGITS), 16);
  const leap = Math.floor(code / 8192);
  const count = leap ? 13 : 12;
  return Array.from({ length: count }, (_, i) => {
    const passedLeap = leap > 0 && i >= leap;
    return { month: passedLeap ? i : i + 1, leap: leap > 0 && i === leap, days: (code >> i) & 1 ? 30 : 29 };
  });
}

/** 모든 달을 시작일과 함께 한 줄로 편 표. */
const MONTHS = (() => {
  const all = Array.from({ length: LAST_LUNAR_YEAR - FIRST_LUNAR_YEAR + 1 }, (_, i) => readYear(i).map((m) => ({ ...m, year: FIRST_LUNAR_YEAR + i }))).flat();
  let next = FIRST_NEW_YEAR_JD;
  return all.map((m) => {
    const start = next;
    next += m.days;
    return { ...m, start };
  });
})();

const findMonth = (year, month, leap) => MONTHS.find((m) => m.year === year && m.month === month && m.leap === leap);

/** 그해의 윤달 번호. 없으면 0. */
export const leapMonthOf = (year) => MONTHS.find((m) => m.year === year && m.leap)?.month ?? 0;

/** 그 달의 날수. 없는 달이면 0. */
export const lunarMonthLength = (year, month, leap) => findMonth(year, month, leap)?.days ?? 0;

/** 음력을 양력으로. 없는 날이면 null. */
export function lunarToSolar({ year, month, day, leap }) {
  const found = findMonth(year, month, leap);
  if (!found || day < 1 || day > found.days) return null;
  return fromJulianDay(found.start + day - 1);
}
