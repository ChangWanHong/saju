import test from 'node:test';
import assert from 'node:assert/strict';
import { computeChart } from '../src/engine/pillars.js';
import { alternativeTexts, pillarWorkings } from '../src/engine/working.js';

const chartAt = (year, month, day, hour, minute = 0) => computeChart({ year, month, day, hour, minute, timeUnknown: false, lunar: null });
const unknown = (year, month, day) => computeChart({ year, month, day, hour: null, minute: null, timeUnknown: true, lunar: null });
const pick = (chart, id) => pillarWorkings(chart).find((w) => w.id === id);

test('네 기둥의 계산식이 답과 맞는다', () => {
  const chart = chartAt(1995, 8, 24, 15, 30);
  assert.deepEqual(pillarWorkings(chart).map((w) => w.id), ['clock', 'year', 'month', 'day', 'hour']);
  assert.equal(pick(chart, 'clock').formula, '15:30 − 30분 = 15:00');
  assert.equal(pick(chart, 'year').formula, '(1995 − 4) ÷ 60 = 33 … 11');
  assert.equal(pick(chart, 'year').result, '갑자에서 11칸 뒤, 을해');
  assert.equal(pick(chart, 'month').formula, '무인에서 6칸 뒤, 갑신');
  assert.equal(pick(chart, 'day').formula, '30,563 ÷ 60 = 509 … 23');
  assert.equal(pick(chart, 'day').result, '갑자에서 23칸 뒤, 정해');
  assert.equal(pick(chart, 'hour').formula, '경자에서 8칸 뒤, 무신');
  assert.match(pick(chart, 'month').text, /입추.*백로.*신\(申\)월/);
  assert.match(pick(chart, 'hour').text, /15:30~17:30/);
});

test('음력이면 양력으로 바꾼 날부터 보여준다', () => {
  const lunarOf = (leap, month, day) => pillarWorkings(computeChart({ year: 2023, month, day, hour: 12, minute: 0, timeUnknown: false, lunar: { year: 2023, month: 2, day: 10, leap } }))[0];
  assert.deepEqual([lunarOf(false, 3, 1).id, lunarOf(false, 3, 1).formula], ['calendar', '음력 2023.02.10 = 양력 2023.03.01']);
  assert.equal(lunarOf(true, 3, 31).formula, '음력 2023.02.10 윤달 = 양력 2023.03.31');
});

test('입춘 전이면 지난해로 친다고 말한다', () => {
  assert.match(pick(chartAt(1996, 1, 10, 12), 'year').text, /1996년 입춘.*전.*1995년/);
  assert.match(pick(chartAt(1996, 3, 10, 12), 'year').text, /1996년 입춘.*뒤.*1996년/);
});

test('첫 칸이면 칸 수를 어색하게 말하지 않는다', () => {
  const chart = chartAt(1984, 2, 20, 0, 40);
  assert.equal(pick(chart, 'year').result, '나머지가 0이면 갑자');
  assert.match(pick(chart, 'month').formula, /^첫 달이라 그대로 병인$/);
  assert.match(pick(chart, 'hour').formula, /^첫 시라 그대로 /);
});

test('서머타임과 옛 표준시를 식으로 보여준다', () => {
  assert.equal(pick(chartAt(1988, 7, 15, 14, 0), 'clock').formula, '14:00 − 1시간 − 30분 = 12:30');
  assert.equal(pick(chartAt(1957, 7, 15, 14, 0), 'clock').formula, '14:00 − 1시간 = 13:00');
  assert.equal(pick(chartAt(1957, 1, 15, 14, 0), 'clock').formula, null);
  assert.match(pick(chartAt(1988, 5, 8, 2, 30), 'clock').text, /없던 시각/);
  assert.match(pick(chartAt(1988, 10, 9, 2, 30), 'clock').text, /두 번/);
});

test('날이 바뀐 까닭을 말한다', () => {
  assert.match(pick(chartAt(2001, 6, 10, 23, 40), 'day').text, /다음 날/);
  assert.match(pick(chartAt(1988, 7, 15, 0, 20), 'day').text, /전날/);
  // 표준시에 따라 시계로는 23:00, 23:30, 00:30이지만 해 시각으로는 늘 23:00이 경계다
  for (const birth of [[1958, 1, 15, 23, 10], [2001, 6, 10, 23, 40]]) assert.match(pick(chartAt(...birth), 'day').text, /해 시각 23:00부터는 자시라 다음 날로 센다/);
});

test('시각을 모르면 시계와 시주 풀이가 없다', () => {
  assert.deepEqual(pillarWorkings(unknown(1995, 8, 24)).map((w) => w.id), ['year', 'month', 'day']);
});

test('다르게 나올 수 있는 답을 문장으로 알린다', () => {
  const say = (chart) => alternativeTexts(chart).join(' ');
  assert.match(say(chartAt(1995, 8, 24, 15, 31)), /2분 일찍.*시주가 정미/);
  assert.match(say(chartAt(1995, 8, 24, 15, 15)), /30분을 빼지 않는.*시주가 무신/);
  assert.match(say(chartAt(2001, 6, 10, 23, 45)), /자정에 날을 바꾸는.*일주가/);
  assert.match(say(chartAt(2024, 2, 4, 17, 0)), /입춘.*연주와 월주가 갑진, 병인/);
  // 1995년 입추는 공표 시각으로 8월 8일 08:52
  assert.match(say(chartAt(1995, 8, 8, 8, 40)), /입추.*월주가 갑신/);
  assert.match(say(unknown(2024, 2, 4)), /이날 17:\d\d쯤 입춘.*연주와 월주가 갑진, 병인/);
  assert.equal(say(chartAt(1995, 8, 24, 14, 30)), '');
});
