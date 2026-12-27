import test from 'node:test';
import assert from 'node:assert/strict';
import { ganjiFrom, STEMS, BRANCHES } from '../src/engine/constants.js';
import { fillHours, missingByHour, strengthByHour } from '../src/engine/by-hour.js';
import { elementCounts } from '../src/engine/ten-gods.js';
import { judgeStrength } from '../src/engine/strength.js';

const chartOf = (text) => [...text.split(' ').map(([s, b]) => ganjiFrom(STEMS.indexOf(s), BRANCHES.indexOf(b))), null];

test('시각을 모르면 열두 시를 하나씩 넣은 사주 열두 개가 된다', () => {
  const all = fillHours(chartOf('을해 갑신 정해'));
  assert.equal(all.length, 12);
  assert.equal(new Set(all.map((pillars) => pillars[3])).size, 12);
  assert.ok(all.every((pillars) => pillars.slice(0, 3).join() === all[0].slice(0, 3).join()));
});

test('공식마다 열두 번의 답을 센다', () => {
  const pillars = chartOf('을해 갑신 정해');
  const counted = strengthByHour(pillars);
  assert.deepEqual(counted.map((row) => row.name), ['점수제', '셋 중 둘', '3단계 표']);
  counted.forEach((row, i) => {
    assert.equal(row.strong + row.balanced + row.weak, 12);
    assert.equal(row.strong, fillHours(pillars).filter((full) => judgeStrength(full)[i].verdict === 1).length);
  });
});

test('비어 있던 오행이 열두 시 가운데 몇 번 끝까지 없는지 센다', () => {
  const pillars = chartOf('갑자 병자 갑자');
  assert.deepEqual(missingByHour(pillars).map(({ element }) => element), [2, 3]);
  missingByHour(pillars).forEach(({ element, still }) => assert.equal(still, fillHours(pillars).filter((full) => elementCounts(full)[element] === 0).length));
  assert.deepEqual(missingByHour(chartOf('을해 갑신 정축')), []);
});
