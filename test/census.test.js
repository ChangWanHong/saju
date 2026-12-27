import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runCensus } from '../src/engine/census.js';

const python = JSON.parse(readFileSync(new URL('./fixtures/python-engine.json', import.meta.url)));
const BROAD = { scope: 'broad', pairs: 'all', base: 'both' };
const NARROW = { scope: 'narrow', pairs: 'adjacent', base: 'both' };
const percent = (value) => Number((value * 100).toFixed(2));
const sum = (values) => values.reduce((a, b) => a + b, 0);

test('넓게 세면 99.0%가 좋은 말과 안 좋은 말을 둘 다 듣는다', () => {
  const { total, mixture, good, bad } = runCensus({ hasHour: true, criteria: BROAD });
  assert.equal(total, 518_400);
  assert.deepEqual(Object.values(mixture).map((n) => percent(n / total)), [99, 0.52, 0.47, 0.01]);
  assert.equal(sum(Object.values(mixture)), total);
  assert.equal(good.length, 14);
  assert.equal(bad.length, 17);
  // 개수 분포를 다 더하면 파이썬이 신살마다 센 수의 합과 정확히 같다
  assert.equal(sum(good.map((n, i) => n * i)), sum(python.loose.counts.slice(0, 13)));
  assert.equal(sum(bad.map((n, i) => n * i)), sum(python.loose.counts.slice(13, 29)));
});

test('좁게 세면 83.0%다', () => {
  const { total, mixture } = runCensus({ hasHour: true, criteria: NARROW });
  assert.deepEqual(Object.values(mixture).map((n) => percent(n / total)), [82.98, 10.76, 5.72, 0.54]);
});

test('신살별 개수가 파이썬 엔진과 같다', () => {
  const { count } = runCensus({ hasHour: true, criteria: BROAD });
  python.labels.forEach((name, i) => assert.equal(count(`label:${name}`), python.loose.counts[i], name));
});

test('일간은 열 가지가 똑같이 10%다', () => {
  const { share } = runCensus({ hasHour: true, criteria: BROAD });
  for (let stem = 0; stem < 10; stem += 1) assert.equal(percent(share(`stem:${stem}`)), 10);
});

test('십성과 오행 비율이 앞서 검증한 값과 같다', () => {
  const { share } = runCensus({ hasHour: true, criteria: BROAD });
  assert.equal(percent(share('god:식신')).toFixed(1), '52.1');
  assert.equal(percent(share('god:편재')).toFixed(1), '53.3');
  assert.equal(percent(share('god:정관')).toFixed(1), '49.9');
  assert.equal(percent(share('god:겁재')).toFixed(1), '49.5');
  assert.equal(percent(share('elements:complete')).toFixed(1), '30.6');
  assert.equal(percent(share('monthGod:편인')).toFixed(1), '10.0');
});

test('강약 공식은 26.7%에서 답이 갈리고 14.0%에서 정반대다', () => {
  const { strength, total } = runCensus({ hasHour: true, criteria: BROAD });
  assert.equal(percent(strength.split / total).toFixed(1), '26.7');
  assert.equal(percent(strength.opposite / total).toFixed(1), '14.0');
});

test('뜻이 같은 신살을 묶으면 그중 하나라도 붙는 비율이 나온다', () => {
  const { themes, total, count } = runCensus({ hasHour: true, criteria: BROAD });
  assert.ok(themes.length >= 4);
  for (const theme of themes) {
    const counts = theme.labels.map((name) => count(`label:${name}`));
    assert.ok(theme.count >= Math.max(...counts) && theme.count <= Math.min(total, sum(counts)), theme.title);
  }
});

test('시각을 모르면 여섯 글자 43,200개와 비교하고 강약은 세지 않는다', () => {
  const census = runCensus({ hasHour: false, criteria: BROAD });
  assert.equal(census.total, 43_200);
  assert.equal(census.strength, null);
  assert.equal(sum(Object.values(census.mixture)), 43_200);
});

test('모르는 열쇠를 물으면 조용히 0을 주지 않고 알린다', () => {
  assert.throws(() => runCensus({ hasHour: true, criteria: BROAD }).share('label:없는것'), /없는것/);
});
