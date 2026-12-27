// 입력값 검사. 틀리면 어느 칸이 왜 틀렸고 어떻게 고치는지 짧게 알려준다.
import { daysInMonth } from './gregorian.js';
import { leapMonthOf, lunarMonthLength, lunarToSolar } from './lunar.js';

export const MIN_YEAR = 1912;
export const MAX_YEAR = 2050;

const fail = (field, message) => ({ ok: false, field, message });
const textOf = (value) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '');

/** '19950824', '1995 0824', '1995-08-24', '1995년 8월 24일'을 모두 읽는다. */
export function splitDate(text) {
  const match = text.match(/^(\d{4})[^\d<>]*(\d{2})[^\d<>]*(\d{2})[^\d<>]*$/) ?? text.match(/^(\d{4})[^\d<>]+(\d{1,2})[^\d<>]+(\d{1,2})[^\d<>]*$/);
  return match ? match.slice(1, 4).map(Number) : null;
}

/** '1530', '15:30', '15 30', '15시 30분', '15시'를 읽는다. */
export function splitTime(text) {
  const match = text.match(/^(\d{2})(\d{2})$/) ?? text.match(/^(\d{1,2})\s*[:시.\s]\s*(\d{1,2})?\s*분?$/);
  return match ? [Number(match[1]), Number(match[2] ?? 0)] : null;
}

function checkCommon([year, month, day]) {
  if (year < MIN_YEAR || year > MAX_YEAR) return fail('date', `${MIN_YEAR}년~${MAX_YEAR}년만 계산 가능`);
  if (month < 1 || month > 12) return fail('date', `${month}월은 없음. 1월~12월만 가능`);
  if (day < 1) return fail('date', '0일은 없음. 1일부터 가능');
  return null;
}

function readSolar([year, month, day]) {
  const last = daysInMonth(year, month);
  if (day > last) return fail('date', `${year}년 ${month}월은 ${last}일까지`);
  return { ok: true, value: { year, month, day, lunar: null } };
}

function readLunar([year, month, day], leap) {
  const leapMonth = leapMonthOf(year);
  if (leap && leapMonth === 0) return fail('leap', `${year}년에는 윤달 없음`);
  if (leap && leapMonth !== month) return fail('leap', `${year}년 윤달은 윤${leapMonth}월뿐`);
  const last = lunarMonthLength(year, month, leap);
  if (day > last) return fail('date', `음력 ${year}년 ${leap ? '윤' : ''}${month}월은 ${last}일까지`);
  const solar = lunarToSolar({ year, month, day, leap });
  if (solar.year > MAX_YEAR) return fail('date', `양력 ${MAX_YEAR}년까지만 계산 가능`);
  return { ok: true, value: { ...solar, lunar: { year, month, day, leap } } };
}

function readTime(time) {
  const text = textOf(time);
  if (!text) return fail('time', '태어난 시각 입력. 모르면 ‘시각 모름’ 선택');
  const parts = splitTime(text);
  if (!parts) return fail('time', '시각은 숫자 네 자리. 오전 9시 30분은 0930');
  const [hour, minute] = parts;
  if (hour > 23) return fail('time', '시는 0~23. 밤 12시는 0000');
  if (minute > 59) return fail('time', '분은 0~59');
  return { ok: true, value: { hour, minute } };
}

/** 입력 칸의 값을 계산할 수 있는 생년월일시로. {ok, value} 또는 {ok: false, field, message} */
export function parseBirth({ calendar, leap, date, time, timeUnknown }) {
  const text = textOf(date);
  if (!text) return fail('date', '생년월일 입력. 예: 19950824');
  const parts = splitDate(text);
  if (!parts) return fail('date', '생년월일은 숫자 여덟 자리. 예: 19950824');
  const problem = checkCommon(parts);
  if (problem) return problem;
  const day = calendar === 'lunar' ? readLunar(parts, Boolean(leap)) : readSolar(parts);
  if (!day.ok) return day;
  const clock = timeUnknown ? { ok: true, value: { hour: null, minute: null } } : readTime(time);
  if (!clock.ok) return clock;
  return { ok: true, value: { ...day.value, ...clock.value, timeUnknown: Boolean(timeUnknown) } };
}
