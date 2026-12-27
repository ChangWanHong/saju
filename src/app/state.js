// 화면 상태. 모든 함수는 받은 상태를 고치지 않고 새 상태를 돌려준다.
import { parseBirth, splitDate, splitTime } from '../engine/birth.js';
import { chartAt, chartCount } from '../engine/enumerate.js';
import { leapMonthOf } from '../engine/lunar.js';
import { computeChart } from '../engine/pillars.js';

const DATE_DIGITS = 8;
const MONTH_DIGITS = 6;
const TIME_DIGITS = 4;
const MAX_TYPED = 16;
const EMPTY_FORM = Object.freeze({ calendar: 'solar', leap: false, date: '', time: '', timeUnknown: false });
export const DEFAULT_CRITERIA = Object.freeze({ scope: 'broad', pairs: 'all', base: 'both' });

const pad = (value, size = 2) => String(value).padStart(size, '0');

/** 나눠 적은 값('1995-8-4')은 자리를 채워 이어 붙이고, 아직 적는 중이면 적은 데까지만 잇는다. */
function digitsOf(text, size, partSizes) {
  const parts = text.split(/\D+/).filter(Boolean);
  const isSplit = parts.length === partSizes.length;
  return (isSplit ? parts.map((part, i) => pad(part, partSizes[i])) : parts).join('').slice(0, size);
}

const dateDigits = (text) => digitsOf(text, DATE_DIGITS, [4, 2, 2]);
const timeDigits = (text) => digitsOf(text, TIME_DIGITS, [2, 2]);

/** 숫자만 적었으면 자릿수를 넘긴 만큼 자른다. 기호를 섞어 적는 중이면 건드리지 않는다. */
const trim = (text, size) => (/^\d*$/.test(text) ? text.slice(0, size) : text.slice(0, MAX_TYPED));

/** 적힌 달에 윤달이 있는지. 달까지 아직 안 적었으면 알 수 없어서 앞의 답을 그대로 둔다. */
function canBeLeap({ calendar, date }, before) {
  if (calendar !== 'lunar') return false;
  const digits = dateDigits(date);
  if (digits.length < MONTH_DIGITS) return before;
  return leapMonthOf(Number(digits.slice(0, 4))) === Number(digits.slice(4, MONTH_DIGITS));
}

/** 그 칸을 다 적으려면 몇 자리가 남았는지. */
export const missingDigits = ({ date, time }, field) => (field === 'time' ? TIME_DIGITS - timeDigits(time).length : DATE_DIGITS - dateDigits(date).length);

/** 시각을 아직 못 읽었을 때, 날짜만으로 정해지는 연월일 세 기둥. */
function pillarsWithoutTime(form) {
  const parsed = parseBirth({ ...form, timeUnknown: true });
  return parsed.ok ? computeChart(parsed.value).pillars : null;
}

/** 입력 칸이 바뀐 새 상태. chart는 다 적었을 때만 있고, pillars는 적은 데까지 나온 기둥이다. */
export function changeForm(state, changes) {
  const raw = { ...state.form, ...changes };
  const cleaned = { ...raw, date: trim(raw.date, DATE_DIGITS), time: trim(raw.time, TIME_DIGITS) };
  const canLeap = canBeLeap(cleaned, state.canLeap);
  const form = { ...cleaned, leap: canLeap && cleaned.leap };
  const next = { ...state, form, canLeap, isAsked: false, compared: null, gender: null };
  const parsed = parseBirth(form);
  if (!parsed.ok) {
    const { field, message } = parsed;
    return { ...next, chart: null, pillars: pillarsWithoutTime(form), error: { field, message, incomplete: missingDigits(form, field) > 0 } };
  }
  const chart = computeChart(parsed.value);
  return { ...next, chart, pillars: chart.pillars, error: null };
}

/** 결과를 보자고 단추를 누른 상태. 이제부터는 빠진 칸도 말해 준다. */
export const askForResult = (state) => ({ ...state, isAsked: true });

/** 입력칸 아래에 적을 말. 틀린 값은 바로, 덜 적은 값은 단추를 누른 뒤에만 말한다. */
export const problemOf = ({ error, isAsked }) => (error && (isAsked || !error.incomplete) ? error.message : '');

const showDate = ([year, month, day]) => `${year}.${pad(month)}.${pad(day)}`;
const showTime = ([hour, minute]) => `${pad(hour)}:${pad(minute)}`;

const tidy = (text, split, show) => {
  const parts = split(text.trim());
  return parts ? show(parts) : text;
};

/** 칸을 떠날 때 적은 값을 '1995.08.24', '15:30'으로 다듬는다. 결과는 그대로다. */
export function tidyForm(state) {
  const { date, time } = state.form;
  return { ...state, form: { ...state.form, date: tidy(date, splitDate, showDate), time: tidy(time, splitTime, showTime) } };
}

/** 첫 상태. early는 계산 코드가 오기 전에 이미 적어 둔 것이다. */
export const initialState = (early = {}) => changeForm({ form: EMPTY_FORM, criteria: DEFAULT_CRITERIA, canLeap: false }, early);

export const samePillars = (a, b) => a.every((ganji, i) => ganji === b[i]);

/** 전수표에서 아무 사주나 하나. */
export const pickRandom = (hasHour, random = Math.random) => chartAt(Math.floor(random() * chartCount(hasHour)), hasHour);
