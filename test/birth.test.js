import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBirth } from '../src/engine/birth.js';

const base = { calendar: 'solar', leap: false, date: '19950824', time: '1530', timeUnknown: false };
const parse = (changes) => parseBirth({ ...base, ...changes });

test('숫자 여덟 자리와 구분 기호를 모두 받는다', () => {
  const expected = { year: 1995, month: 8, day: 24, hour: 15, minute: 30, timeUnknown: false, lunar: null };
  assert.deepEqual(parse({}), { ok: true, value: expected });
  for (const date of ['1995-08-24', '1995.8.24', '1995 8 24', '1995년 8월 24일', '1995 0824', '199508 24']) assert.deepEqual(parse({ date }).value, expected);
  for (const time of ['15:30', '15시 30분', '15 30', '15.30']) assert.deepEqual(parse({ time }).value, expected);
});

test('시각을 모르면 시각 칸을 보지 않는다', () => {
  const { ok, value } = parse({ time: '', timeUnknown: true });
  assert.equal(ok, true);
  assert.deepEqual([value.hour, value.minute, value.timeUnknown], [null, null, true]);
});

test('음력은 양력으로 바꾸고 원래 음력도 남긴다', () => {
  const { value } = parse({ calendar: 'lunar', date: '19890815' });
  assert.deepEqual([value.year, value.month, value.day], [1989, 9, 14]);
  assert.deepEqual(value.lunar, { year: 1989, month: 8, day: 15, leap: false });
  assert.deepEqual(parse({ calendar: 'lunar', date: '20230201', leap: true }).value.day, 22);
});

test('틀린 입력은 어느 칸이 왜 틀렸는지 알려준다', () => {
  const cases = [
    [{ date: '' }, 'date', /생년월일/], [{ date: '950824' }, 'date', /여덟 자리/], [{ date: '19950231' }, 'date', /2월은 28일까지/],
    [{ date: '19951301' }, 'date', /13월은 없음/], [{ date: '19950800' }, 'date', /1일부터/], [{ date: '19111231' }, 'date', /1912년/], [{ date: '20510101' }, 'date', /2050년/],
    [{ time: '' }, 'time', /시각/], [{ time: '153' }, 'time', /네 자리/], [{ time: '2460' }, 'time', /0~23/], [{ time: '1260' }, 'time', /0~59/],
    [{ calendar: 'lunar', date: '20240201', leap: true }, 'leap', /2024년에는 윤달 없음/], [{ calendar: 'lunar', date: '20230301', leap: true }, 'leap', /윤2월/],
    [{ calendar: 'lunar', date: '19890131' }, 'date', /음력.*(29|30)일까지/], [{ calendar: 'lunar', date: '20501230' }, 'date', /2050년/],
  ];
  for (const [changes, field, pattern] of cases) {
    const result = parse(changes);
    assert.equal(result.ok, false, JSON.stringify(changes));
    assert.equal(result.field, field, JSON.stringify(changes));
    assert.match(result.message, pattern);
  }
});

test('글자가 아닌 값이 와도 던지지 않는다', () => {
  for (const date of [null, undefined, 42, '<b>1995</b>', '٣'.repeat(8)]) assert.equal(parseBirth({ ...base, date }).ok, false);
});
