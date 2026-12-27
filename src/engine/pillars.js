// 생년월일시 → 네 기둥. 답과 함께 중간 계산을 모두 돌려준다.
import { CYCLE, mod, stemOf } from './constants.js';
import { hourGanji, monthGanji } from './first-stems.js';
import { fromJulianDay, julianDay } from './gregorian.js';
import { SOLAR_OFFSET, utcToWall, wallToUtc } from './korean-time.js';
import { monthSpan, springStart } from './solar-terms.js';

const MINUTE = 60_000;
const DAY_MINUTES = 1440;
const SLOT_MINUTES = 120;
const LAST_WINTER_MONTHS = 10; // 자월(10)과 축월(11)은 입춘 전이라 1~2월이면 지난해로 친다
const YEAR_ZERO = 4; // 서기 4년이 갑자년
/** 날짜를 세기 시작하는 갑자일: 1911년 12월 20일 */
export const DAY_BASE = Object.freeze({ year: 1911, month: 12, day: 20, jd: 2419391 });
const NEAR_TERM_MINUTES = 60;
const NEAR_SLOT_MINUTES = 10;

const jdOf = ({ year, month, day }) => julianDay(year, month, day);

/** 연주와 월주: 태양 위치로 정한다. */
function solveYearMonth(utc) {
  const wall = utcToWall(utc);
  const { index, start, end } = monthSpan(utc);
  const beforeSpring = wall.month <= 2 && index >= LAST_WINTER_MONTHS;
  const sajuYear = wall.year - (beforeSpring ? 1 : 0);
  const order = sajuYear - YEAR_ZERO;
  const ganji = mod(order, CYCLE);
  const firstGanji = monthGanji(stemOf(ganji), 0);
  return {
    year: { calendarYear: wall.year, spring: springStart(wall.year), beforeSpring, sajuYear, quotient: Math.floor(order / CYCLE), remainder: ganji, ganji },
    month: { index, start, end, firstGanji, ganji: mod(firstGanji + index, CYCLE) },
  };
}

/** 일주와 시주: 해 시각(offset 기준)으로 정한다. 밤 11시부터 다음 날 자시다. */
function solveDayHour(utc, offset) {
  const shifted = Math.floor(utc / MINUTE) + offset + 60;
  const jd = Math.floor(shifted / DAY_MINUTES) + 2440588;
  const minutes = mod(shifted, DAY_MINUTES);
  const index = Math.floor(minutes / SLOT_MINUTES);
  const daysSinceBase = jd - DAY_BASE.jd;
  const day = mod(daysSinceBase, CYCLE);
  const firstGanji = hourGanji(stemOf(day), 0);
  return {
    day: { date: fromJulianDay(jd), jd, daysSinceBase, quotient: Math.floor(daysSinceBase / CYCLE), remainder: day, ganji: day },
    hour: { index, intoSlot: minutes % SLOT_MINUTES, firstGanji, ganji: mod(firstGanji + index, CYCLE) },
  };
}

/** 바로 옆 절기 달로 넘어갔을 때의 연주·월주. */
function neighborMonth(boundary, side, rest) {
  const { year, month } = solveYearMonth(boundary.time + side * MINUTE);
  return { kind: 'term', term: boundary, later: side > 0, pillars: [year.ganji, month.ganji, ...rest] };
}

function termAlternatives({ start, end }, from, to, rest) {
  return [
    ...(start.time > from ? [neighborMonth(start, -1, rest)] : []),
    ...(end.time < to ? [neighborMonth(end, 1, rest)] : []),
  ];
}

function hourAlternatives(utc, clock, solved) {
  const [year, month] = [solved.year.ganji, solved.month.ganji];
  const into = solved.hour.intoSlot;
  const left = SLOT_MINUTES - into;
  const jump = into < NEAR_SLOT_MINUTES ? -(into + 1) : left;
  const nearSlot = into < NEAR_SLOT_MINUTES || left <= NEAR_SLOT_MINUTES;
  const next = solveDayHour(utc + jump * MINUTE, SOLAR_OFFSET);
  const plain = solveDayHour(utc, clock.standard);
  const plainDiffers = plain.hour.index !== solved.hour.index || plain.day.jd !== solved.day.jd;
  const isLateNight = solved.day.dayShift === 1;
  return [
    ...(nearSlot ? [{ kind: 'hour', minutes: Math.abs(jump), later: jump > 0, pillars: [year, month, next.day.ganji, next.hour.ganji] }] : []),
    ...(plainDiffers ? [{ kind: 'clock', pillars: [year, month, plain.day.ganji, plain.hour.ganji] }] : []),
    ...(isLateNight ? [{ kind: 'night', pillars: [year, month, mod(solved.day.ganji - 1, CYCLE), solved.hour.ganji] }] : []),
  ];
}

function readClock(birth) {
  const { year, month, day } = birth;
  const wall = birth.timeUnknown ? { year, month, day, hour: 12, minute: 0 } : { year, month, day, hour: birth.hour, minute: birth.minute };
  const { utc, offset, dst, irregular } = wallToUtc(wall);
  const correction = offset - SOLAR_OFFSET;
  const solar = new Date(utc + SOLAR_OFFSET * MINUTE);
  return {
    wall, utc, offset, dst, irregular, correction, standard: offset - (dst ? 60 : 0), solar: { hour: solar.getUTCHours(), minute: solar.getUTCMinutes() },
  };
}

function withoutTime(birth, clock, solved) {
  const from = wallToUtc({ ...clock.wall, hour: 0 }).utc;
  const pillars = [solved.year.ganji, solved.month.ganji, solved.day.ganji, null];
  return {
    birth, pillars, steps: { clock, year: solved.year, month: solved.month, day: { ...solved.day, dayShift: 0 }, hour: null },
    alternatives: termAlternatives(solved.month, from, from + DAY_MINUTES * MINUTE, [solved.day.ganji, null]),
  };
}

/** birth: {year, month, day, hour, minute, timeUnknown, lunar} */
export function computeChart(birth) {
  const clock = readClock(birth);
  const { utc, wall, correction } = clock;
  const { year, month } = solveYearMonth(utc);
  const { day, hour } = solveDayHour(utc, SOLAR_OFFSET);
  if (birth.timeUnknown) return withoutTime(birth, clock, { year, month, day });
  const solved = { year, month, day: { ...day, dayShift: day.jd - jdOf(wall) }, hour };
  const from = hour.index * SLOT_MINUTES - 60 + correction;
  const near = NEAR_TERM_MINUTES * MINUTE;
  return {
    birth,
    pillars: [year.ganji, month.ganji, day.ganji, hour.ganji],
    steps: { clock, ...solved, hour: { ...hour, from, to: from + SLOT_MINUTES } },
    alternatives: [...termAlternatives(month, utc - near, utc + near, [day.ganji, hour.ganji]), ...hourAlternatives(utc, clock, solved)],
  };
}
