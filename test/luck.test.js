import test from 'node:test';
import assert from 'node:assert/strict';
import { ganjiName } from '../src/engine/constants.js';
import { computeChart } from '../src/engine/pillars.js';
import { luckCycles, luckRule } from '../src/engine/luck.js';
import { cutText } from '../src/engine/wording.js';

const chart = (year, month, day, hour = 12) => computeChart({ year, month, day, hour, minute: 0, timeUnknown: false, lunar: null });

test('대운은 월주에서 앞뒤로 한 칸씩 간다', () => {
  const { forward, backward } = luckCycles(chart(1995, 8, 24));
  const names = (cycle) => cycle.decades.slice(0, 3).map((d) => ganjiName(d.ganji)).join(' ');
  assert.equal(ganjiName(chart(1995, 8, 24).pillars[1]), '갑신');
  assert.equal(names(forward), '을유 병술 정해');
  assert.equal(names(backward), '계미 임오 신사');
});

test('시작 나이는 절기까지 날수를 3으로 나눈 값이다', () => {
  const { forward, backward } = luckCycles(chart(1995, 8, 24));
  assert.equal(forward.term.name, '백로');
  assert.equal(backward.term.name, '입추');
  assert.equal(forward.startAge, Math.max(1, Math.round(forward.days / 3)));
  assert.equal(backward.startAge, Math.max(1, Math.round(backward.days / 3)));
  assert.ok(forward.days + backward.days > 29 && forward.days + backward.days < 32);
  assert.equal(forward.decades[1].age - forward.decades[0].age, 10);
});

test('방향은 연간의 음양과 성별로 갈린다', () => {
  assert.deepEqual([luckCycles(chart(1995, 8, 24)).male, luckCycles(chart(1995, 8, 24)).female], ['backward', 'forward']);
  assert.deepEqual([luckCycles(chart(1996, 8, 24)).male, luckCycles(chart(1996, 8, 24)).female], ['forward', 'backward']);
});

test('10년 운의 근거는 해의 음양, 출발하는 월주, 절기까지의 날수를 말한다', () => {
  const born = chart(1995, 8, 24);
  assert.match(luckRule(born, 'male'), /^을해년은 음의 해라 남자는 월주 갑신에서 거꾸로 간다\. 앞 절기 입추로부터 1\d\.\d\d일\. 사흘을 1년으로 쳐서 5세부터 10년마다 바뀐다\.$/);
  assert.match(luckRule(born, 'female'), /여자는 월주 갑신에서 앞으로 간다\. 다음 절기 백로까지 /);
  assert.match(luckRule(chart(2026, 12, 26), 'female'), /앞 절기 대설로부터 /);
  assert.match(luckRule(chart(1996, 8, 24), 'male'), /^병자년은 양의 해라 남자는 .* 앞으로 간다/);
});

test('시각을 모르면 낮 12시로 셈했다고 밝힌다', () => {
  const born = computeChart({ year: 1995, month: 8, day: 24, hour: null, minute: null, timeUnknown: true, lunar: null });
  assert.match(luckRule(born, 'male'), /시각을 몰라 낮 12시로 셈했다\. 한 살쯤 다를 수 있다\.$/);
  assert.doesNotMatch(luckRule(chart(1995, 8, 24), 'male'), /낮 12시/);
});

test('화면에 적는 셈을 반올림하면 시작 나이와 같다', () => {
  const births = Array.from({ length: 400 }, (_, i) => chart(1950 + (i % 90), 1 + (i % 12), 1 + (i % 28), i % 24));
  births.flatMap((one) => { const { forward, backward } = luckCycles(one); return [forward, backward]; }).forEach(({ days, startAge }) => {
    assert.equal(startAge, Math.max(1, Math.round(Number(cutText(days / 3)))));
  });
});
