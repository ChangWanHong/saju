import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CRITERIA, askForResult, changeForm, initialState, missingDigits, pickRandom, problemOf, samePillars, tidyForm } from '../src/app/state.js';

const START = initialState();
const SOLVED = changeForm(START, { date: '19950824', time: '1530' });

test('처음에는 아무것도 적혀 있지 않고, 나무라지도 않는다', () => {
  assert.deepEqual([START.form.date, START.form.time, START.form.calendar, START.form.timeUnknown], ['', '', 'solar', false]);
  assert.deepEqual([START.chart, START.pillars, problemOf(START)], [null, null, '']);
  assert.deepEqual(START.criteria, DEFAULT_CRITERIA);
});

test('계산 코드가 오기 전에 적은 것이 있으면 그것으로 시작한다', () => {
  const early = initialState({ calendar: 'lunar', date: '19950824', time: '1530' });
  assert.deepEqual([early.error, early.chart.birth.lunar.month], [null, 8]);
  const half = initialState({ date: '1995' });
  assert.deepEqual([half.form.date, half.chart, problemOf(half)], ['1995', null, '']);
});

test('다 적으면 결과가 나오고, 받은 상태는 그대로다', () => {
  assert.equal(SOLVED.error, null);
  assert.equal(SOLVED.chart.pillars.length, 4);
  assert.equal(SOLVED.pillars, SOLVED.chart.pillars);
  assert.equal(START.form.date, '');
});

test('날짜까지만 적으면 연월일 세 기둥이 먼저 나온다', () => {
  const dated = changeForm(START, { date: '19950824' });
  assert.equal(dated.chart, null);
  assert.deepEqual(dated.pillars, [...SOLVED.pillars.slice(0, 3), null]);
  assert.deepEqual(changeForm(dated, { time: '2530' }).pillars, dated.pillars);
  assert.equal(changeForm(START, { time: '1530' }).pillars, null);
});

test('적는 중이거나 틀리면 앞의 결과를 남기지 않는다', () => {
  for (const date of ['1995', '19950231']) assert.deepEqual([changeForm(SOLVED, { date }).chart, changeForm(SOLVED, { date }).pillars], [null, null]);
});

test('틀린 값은 바로 말하고, 빠진 값은 단추를 누른 뒤에 말한다', () => {
  assert.match(problemOf(changeForm(START, { date: '19950231', time: '1530' })), /2월은 28일까지/);
  const typing = changeForm(START, { date: '1995' });
  assert.equal(problemOf(typing), '');
  const asked = askForResult(typing);
  assert.match(problemOf(asked), /여덟 자리/);
  assert.equal(problemOf(changeForm(asked, { date: '19950' })), '');
  assert.match(problemOf(askForResult(START)), /생년월일/);
  assert.match(problemOf(askForResult(changeForm(START, { date: '19950824' }))), /시각 모름/);
  assert.equal(problemOf(askForResult(SOLVED)), '');
});

test('시각을 모른다고 하면 날짜만으로 결과가 나온다', () => {
  const solved = changeForm(START, { date: '19950824', timeUnknown: true });
  assert.deepEqual([solved.error, solved.chart.pillars[3]], [null, null]);
});

test('틀린 칸을 보고 적는 중인지 가린다', () => {
  const wrong = changeForm(SOLVED, { date: '19950231', time: '15' });
  assert.deepEqual([wrong.error.field, wrong.error.incomplete], ['date', false]);
  const typing = changeForm(SOLVED, { time: '15' });
  assert.deepEqual([typing.error.field, typing.error.incomplete, missingDigits(typing.form, 'time')], ['time', true, 2]);
});

test('생일이 바뀌면 비교하던 사주와 성별은 지운다', () => {
  const used = { ...SOLVED, compared: [1, 2, 3, 4], gender: 'male' };
  const next = changeForm(used, { date: '19950825' });
  assert.deepEqual([next.compared, next.gender], [null, null]);
});

const tidied = (changes) => tidyForm(changeForm(START, changes)).form;

test('적는 동안은 그대로 두고, 칸을 떠나면 읽기 좋게 다듬는다', () => {
  const typing = changeForm(START, { date: '1995-8-2' });
  assert.equal(typing.form.date, '1995-8-2');
  assert.equal(tidyForm(typing).form.date, '1995.08.02');
  assert.equal(tidyForm(typing).chart, typing.chart);
  assert.equal(tidied({ date: '19950824', time: '1530' }).date, '1995.08.24');
  assert.equal(tidied({ date: '1995년 8월 24일' }).date, '1995.08.24');
  assert.deepEqual([tidied({ time: '1530' }).time, tidied({ time: '3:05' }).time, tidied({ time: '15시' }).time], ['15:30', '03:05', '15:00']);
});

test('다듬은 값을 다시 읽어도 같은 결과다', () => {
  const state = tidyForm(changeForm(START, { date: '1995-8-24', time: '15시' }));
  assert.deepEqual(changeForm(state, {}).chart, state.chart);
  assert.equal(changeForm(state, {}).error, null);
});

test('다 적지 않은 값은 다듬지 않고, 몇 자리가 남았는지 센다', () => {
  const typing = changeForm(START, { date: '1995' });
  assert.equal(tidyForm(typing).form.date, '1995');
  assert.equal(missingDigits(typing.form, 'date'), 4);
  assert.equal(changeForm(START, { date: '19950824999' }).form.date, '19950824');
});

test('윤달 표시는 그달에 윤달이 있을 때만 남는다', () => {
  const lunar = changeForm(START, { calendar: 'lunar', date: '20230210', time: '1200' });
  assert.equal(lunar.canLeap, true);
  assert.equal(changeForm(lunar, { leap: true }).chart.birth.month, 3);
  const moved = changeForm(changeForm(lunar, { leap: true }), { date: '20240210' });
  assert.deepEqual([moved.canLeap, moved.form.leap, moved.error], [false, false, null]);
});

test('윤달을 고른 채 날짜를 다시 적어도 표시가 남는다', () => {
  const leap = changeForm(START, { calendar: 'lunar', date: '20230210', time: '1200', leap: true });
  assert.deepEqual([leap.canLeap, leap.form.leap], [true, true]);
  const retyped = Array.from('20230211').reduce((state, _, i) => changeForm(state, { date: '20230211'.slice(0, i + 1) }), leap);
  assert.equal(retyped.form.leap, true);
  assert.deepEqual([retyped.chart.birth.year, retyped.chart.birth.month, retyped.chart.birth.day], [2023, 4, 1]);
});

test('비교할 사주는 시각을 아는지에 맞춰 고른다', () => {
  assert.equal(pickRandom(true, () => 0.999999).length, 4);
  assert.equal(pickRandom(false, () => 0.5)[3], null);
});

test('두 사주가 같은지 견준다', () => {
  assert.equal(samePillars([1, 2, 3, null], [1, 2, 3, null]), true);
  assert.equal(samePillars([1, 2, 3, 4], [1, 2, 3, 5]), false);
});
