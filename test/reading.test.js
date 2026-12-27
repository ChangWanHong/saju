import test from 'node:test';
import assert from 'node:assert/strict';
import { runCensus } from '../src/engine/census.js';
import { BRANCHES, STEMS, ganjiFrom } from '../src/engine/constants.js';
import { chartAt } from '../src/engine/enumerate.js';
import { averageOverlap, buildReading } from '../src/engine/reading.js';

const chartOf = (text) => text.split(' ').map(([s, b]) => ganjiFrom(STEMS.indexOf(s), BRANCHES.indexOf(b)));
const CRITERIA = { scope: 'broad', pairs: 'all', base: 'both' };
const census = runCensus({ hasHour: true, criteria: CRITERIA });

test('어떤 사주든 모든 문장에 근거 글자와 비율이 붙는다', () => {
  for (let i = 0; i < 518_400; i += 1511) {
    for (const item of buildReading(chartAt(i, true), CRITERIA)) {
      assert.ok(item.text.length > 5 && item.rule.length > 5, item.key);
      assert.ok(item.chars.length > 0 && item.chars.every((c) => /^[sb][0-3]$/.test(c)), item.key);
      const share = census.share(item.key);
      assert.ok(share > 0 && share <= 1, `${item.key}: ${share}`);
      assert.ok(['good', 'bad', 'mixed', 'neutral'].includes(item.tone));
    }
  }
});

test('풀이는 그 말이 이 사주의 어느 자리에 걸리는지도 말한다', () => {
  const placesIn = (text) => { const reading = buildReading(chartOf(text), CRITERIA); return (key) => reading.find((item) => item.key === key).places; };
  const places = placesIn('을해 갑신 정해 무신');
  assert.deepEqual(places('god:정재'), ['직장·청년기', '자식·말년']);
  assert.deepEqual(places('label:천을귀인'), ['집안·초년', '배우자·중년']);
  assert.deepEqual(places('label:겁살'), ['직장·청년기', '자식·말년']);
  assert.deepEqual(places('label:해'), ['평생']);
  for (const key of ['stem:3', 'monthGod:정재', 'elements:complete', 'strength:-1']) assert.deepEqual(places(key), [], key);
  // 괴강살은 누구나 일주만 보므로 자리가 풀이를 바꾸지 않는다
  assert.deepEqual(placesIn('갑진 병자 경진 병자')('label:괴강살'), []);
  assert.deepEqual(placesIn('갑진 병자 경진 병자')('label:백호살'), ['집안·초년']);
});

test('풀이는 나 자신부터 시작하고 주제가 붙는다', () => {
  for (let i = 0; i < 518_400; i += 20_011) {
    const reading = buildReading(chartAt(i, true), CRITERIA);
    assert.match(reading[0].key, /^stem:/);
    assert.ok(reading.every(({ topic, detail }) => ['self', 'work', 'people', 'care'].includes(topic) && detail.length >= 70));
    assert.ok(['self', 'work'].every((topic) => reading.some((item) => item.topic === topic)));
  }
});

test('공식마다 강약이 다르면 어느 공식의 말인지 풀이에 적는다', () => {
  const strengths = (text) => buildReading(chartOf(text), CRITERIA).filter((item) => item.source === '강약').map(({ title, detail }) => [title, detail.split('. ')[0]]);
  assert.deepEqual(strengths('을축 무인 신사 기축'), [['신약', "강약 공식 셋 중 ‘점수제’와 ‘3단계 표’는 신약으로 본다"], ['신강', "강약 공식 셋 중 ‘셋 중 둘’은 신강으로 본다"]]);
  assert.deepEqual(strengths('을해 갑신 정해 무신').map(([title, first]) => [title, first.includes('공식')]), [['신약', false]]);
});

test('오행이 다 있다는 풀이는 고르다고까지 말하지 않는다', () => {
  // 다섯 오행이 모두 있으면서 한 오행이 셋 넘게 몰린 사주도 많다
  const { title, text, detail } = buildReading(chartOf('갑자 병자 임인 신축'), CRITERIA).find((item) => item.key === 'elements:complete') ?? {};
  assert.ok(title && !/고루|치우치지/.test(title + text + detail), title + text + detail);
});

test('같은 문장이 두 번 나오지 않는다', () => {
  for (let i = 0; i < 518_400; i += 2003) {
    const keys = buildReading(chartAt(i, true), CRITERIA).map((item) => item.key);
    assert.equal(new Set(keys).size, keys.length);
  }
});

test('좁은 기준이면 유명한 신살만 문장이 된다', () => {
  const pillars = chartAt(12_345, true);
  const labels = (criteria) => buildReading(pillars, criteria).filter((item) => item.source === '신살').length;
  assert.ok(labels({ ...CRITERIA, scope: 'narrow' }) <= labels(CRITERIA));
});

test('시각을 모르면 강약 문장이 없고 시주 근거도 없다', () => {
  const reading = buildReading([15, 12, 54, null], CRITERIA);
  assert.equal(reading.some((item) => item.source === '강약'), false);
  assert.ok(reading.every((item) => item.chars.every((c) => !c.endsWith('3'))));
});

test('남과 겹치는 문장 수의 평균은 비율의 합이다', () => {
  const reading = buildReading(chartAt(100_000, true), CRITERIA);
  const expected = reading.reduce((sum, item) => sum + census.share(item.key), 0);
  assert.ok(Math.abs(averageOverlap(reading, census) - expected) < 1e-9);
});

test('좋은 말, 안 좋은 말, 섞인 말, 중립을 나눠 적는다', () => {
  const reading = buildReading(chartOf('을해 갑신 정해 무신'), { scope: 'broad', pairs: 'all', base: 'both' });
  const toneOf = (key) => reading.find((item) => item.key === key).tone;
  assert.equal(toneOf('stem:3'), 'mixed');
  assert.equal(toneOf('god:상관'), 'mixed');
  assert.equal(toneOf('monthGod:정재'), 'neutral');
  assert.equal(toneOf('strength:-1'), 'neutral');
  assert.equal(toneOf('label:천을귀인'), 'good');
  assert.equal(toneOf('label:겁살'), 'bad');
  for (const { tone, text } of reading) if (tone === 'mixed') assert.match(text, /지만|대신/);
  assert.equal(buildReading(chartOf('무인 무인 무신 무신'), { scope: 'broad', pairs: 'all', base: 'both' }).find((item) => item.key === 'label:역마살').tone, 'neutral');
});

test('근거 글자는 나를 먼저, 그다음은 연월일시 순서로 적는다', () => {
  const reading = buildReading(chartOf('을해 갑신 정해 무신'), CRITERIA);
  const charsOf = (key) => reading.find((item) => item.key === key).chars;
  assert.deepEqual(charsOf('label:천을귀인'), ['s2', 'b0', 'b2']);
  assert.deepEqual(charsOf('label:겁살'), ['b0', 'b1', 'b2', 'b3']);
  assert.deepEqual(charsOf('god:정관'), ['s2', 'b0', 'b2']);
});
