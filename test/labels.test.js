import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ganjiIndex } from '../src/engine/constants.js';
import { LABELS, attachedLabels, findMatches, labelsInScope, labelsShown, rowsInUse, ruleTable } from '../src/engine/labels.js';
import { explainLabel } from '../src/engine/explain.js';
import { chartAt, labelMasks } from '../src/engine/enumerate.js';

const python = JSON.parse(readFileSync(new URL('./fixtures/python-engine.json', import.meta.url)));
const LOOSE = { pairs: 'all', base: 'both' };
const STRICT = { pairs: 'adjacent', base: 'year' };
const chartOf = (text) => text.split(' ').map(ganjiIndex);
const labelsOf = (pillars, options) => attachedLabels(LABELS, pillars, options).map((label) => label.name);
const sha = (masks) => createHash('sha256').update(new Uint8Array(masks.low.buffer)).update(new Uint8Array(masks.high.buffer)).digest('hex');

test('신살 순서는 기준값과 같다', () => {
  assert.deepEqual(LABELS.map((label) => label.name), python.labels);
});

for (const [name, options] of [['loose', LOOSE], ['strict', STRICT]]) {
  test(`전체 51만 8,400개의 신살 33개가 파이썬 엔진과 같다 (${name})`, () => {
    assert.equal(sha(labelMasks(true, options)), python[name].sha256);
  });
}

test('한 사람 풀이와 전수 집계가 같은 규칙을 쓴다', () => {
  for (const options of [LOOSE, STRICT, { pairs: 'adjacent', base: 'both' }, { pairs: 'all', base: 'year' }]) {
    const { low, high } = labelMasks(true, options);
    for (let i = 0; i < low.length; i += 4999) {
      const mine = labelsOf(chartAt(i, true), options);
      const counted = LABELS.filter((_, k) => (k < 32 ? (low[i] >>> k) & 1 : (high[i] >>> (k - 32)) & 1)).map((label) => label.name);
      assert.deepEqual(mine, counted, `${i}번째 사주`);
    }
  }
});

test('근거 글자를 정확히 짚는다', () => {
  const pillars = chartOf('기묘 병자 무오 무오');
  const evidence = (name, options = LOOSE) => findMatches(LABELS.find((l) => l.name === name), pillars, options).map((m) => m.chars.join('+'));
  assert.deepEqual(evidence('충'), ['b1+b2', 'b1+b3']);
  assert.deepEqual(evidence('충', STRICT), ['b1+b2']);
  assert.deepEqual(evidence('양인살'), ['s2+b2', 's2+b3']);
  assert.deepEqual(evidence('공망'), ['s2+b2+b1']);
});

test('근거로 든 기둥만 남겨도 같은 신살이 붙는다', () => {
  for (let i = 0; i < 518_400; i += 5003) {
    const pillars = chartAt(i, true);
    for (const label of LABELS) {
      for (const { chars } of findMatches(label, pillars, LOOSE)) {
        const alone = pillars.map((g, position) => (chars.some((c) => Number(c[1]) === position) ? g : null));
        assert.ok(findMatches(label, alone, LOOSE).some((m) => m.chars.join() === chars.join()), label.name);
      }
    }
  }
});

test('모든 판정을 말로 설명한다', () => {
  const labels = ['천을귀인', '천덕귀인', '충', '공망', '백호살', '역마살'];
  for (let i = 0; i < 518_400; i += 9001) {
    const pillars = chartAt(i, true);
    for (const label of LABELS.filter((l) => labels.includes(l.name))) {
      const matches = findMatches(label, pillars, LOOSE);
      const sentences = explainLabel(label, pillars, matches);
      assert.equal(sentences.length > 0, matches.length > 0);
      assert.equal(new Set(sentences).size, sentences.length, '같은 설명을 되풀이하지 않는다');
      assert.ok(sentences.every((text) => /^[^,·]*[가-힣].*다\.$/.test(text)), sentences.join());
    }
  }
  const pillars = chartOf('기묘 병자 무오 무오');
  const say = (name, chart = pillars) => { const item = LABELS.find((l) => l.name === name); return explainLabel(item, chart, findMatches(item, chart, LOOSE)); };
  assert.deepEqual(say('양인살'), ['일간이 무(戊)면 오(午)를 찾는다. 오(午)는 일지와 시지에 있다.']);
  assert.deepEqual(say('충'), ['자(子)와 오(午)는 충이다. 자(子)는 월지, 오(午)는 일지와 시지에 있다.']);
  assert.deepEqual(say('형'), ['자(子)와 묘(卯)는 형이다. 자(子)는 월지, 묘(卯)는 연지에 있다.', '오(午)끼리는 형이다. 오(午)는 일지와 시지에 있다.']);
  assert.deepEqual(say('해', chartOf('을해 갑신 정해 무신')), ['신(申)과 해(亥)는 해다. 신(申)은 월지와 시지, 해(亥)는 연지와 일지에 있다.']);
  assert.deepEqual(say('겁살', chartOf('을해 갑신 정해 무신')), ['연지와 일지 해(亥)는 해(亥)·묘(卯)·미(未) 묶음이라 신(申)을 찾는다. 신(申)은 월지와 시지에 있다.']);
  assert.deepEqual(say('공망'), ['무오 일주는 갑인부터 계해까지 열흘에 든다. 이 열흘에 없는 지지는 자(子)·축(丑)이다. 자(子)는 월지에 있다.']);
  assert.deepEqual(say('삼합·반합', chartOf('갑신 병자 무진 무오')), ['신(申)·자(子)·진(辰)이 모두 있어 삼합이다. 신(申)은 연지, 자(子)는 월지, 진(辰)은 일지에 있다.']);
  assert.deepEqual(say('삼합·반합', chartOf('을축 신사 계유 계축')), ['사(巳)·유(酉)·축(丑)이 모두 있어 삼합이다. 사(巳)는 월지, 유(酉)는 일지, 축(丑)은 연지와 시지에 있다.']);
  assert.deepEqual(say('삼합·반합', chartOf('갑신 병자 무오 갑인')), ['신(申)과 자(子)는 반합이다. 신(申)은 연지, 자(子)는 월지에 있다.', '인(寅)과 오(午)는 반합이다. 인(寅)은 시지, 오(午)는 일지에 있다.']);
  assert.deepEqual(say('백호살', chartOf('갑진 정축 무오 무오')), ['갑진(甲辰)은 백호살로 치는 일곱 기둥 중 하나다. 연주에 있다.', '정축(丁丑)은 백호살로 치는 일곱 기둥 중 하나다. 월주에 있다.']);
});

test('시각을 모르면 시주를 근거로 쓰지 않는다', () => {
  const pillars = [...chartOf('기묘 병자 무오'), null];
  for (const label of LABELS) {
    for (const match of findMatches(label, pillars, LOOSE)) assert.ok(match.chars.every((c) => !c.endsWith('3')));
  }
  assert.equal(labelMasks(false, LOOSE).low.length, 43_200);
});

test('기준에 따라 세는 신살이 14개 또는 29개다', () => {
  assert.equal(labelsInScope('narrow').length, 14);
  assert.equal(labelsInScope('broad').length, 29);
  assert.deepEqual(['good', 'bad'].map((tone) => labelsInScope('broad').filter((l) => l.tone === tone).length), [13, 16]);
});

test('조견표마다 제목과 줄이 있다', () => {
  const tableOf = (name) => ruleTable(LABELS.find((l) => l.name === name));
  for (const { name } of LABELS) {
    const { title, rows } = tableOf(name);
    assert.ok(title && rows.length > 0 && rows.every((row) => row.when), name);
  }
  assert.deepEqual([tableOf('천을귀인').rows.length, tableOf('천을귀인').rows[0]], [10, { when: '갑', then: '축·미' }]);
  assert.deepEqual(tableOf('천덕귀인').rows[0], { when: '자', then: '사(巳)' });
  assert.deepEqual([tableOf('형').rows.length, tableOf('형').rows[0]], [11, { when: '인·사' }]);
  assert.deepEqual(tableOf('괴강살').rows[0], { when: '경진' });
  assert.deepEqual(tableOf('공망').rows[0], { when: '갑자~계유', then: '술·해' });
});

test('조견표에서 이 사주가 보는 줄을 짚는다', () => {
  const both = { pairs: 'all', base: 'both' };
  const used = (name, pillars, options = both) => rowsInUse(LABELS.find((l) => l.name === name), pillars.map(ganjiIndex), options);
  const sample = ['을해', '갑신', '정해', '무신'];
  assert.deepEqual(used('천을귀인', sample), [3]);
  assert.deepEqual(used('천덕귀인', sample), [8]);
  assert.deepEqual(used('겁살', sample), [3]);
  assert.deepEqual(used('겁살', ['갑자', '병인', '을축', '병자']), [0, 1]);
  assert.deepEqual(used('겁살', ['갑자', '병인', '을축', '병자'], { ...both, base: 'year' }), [0]);
  assert.deepEqual([used('형', sample), used('해', sample), used('육합', sample)], [[10], [4], []]);
  assert.deepEqual(used('공망', sample), [2]);
  assert.deepEqual(used('백호살', ['갑자', '병인', '임술', '병오']), [5]);
});

test('붙은 신살은 건넨 목록 안에서만 찾는다', () => {
  const pillars = chartOf('을해 갑신 정해 무신');
  const names = (scope) => attachedLabels(labelsShown(scope), pillars, LOOSE).map((label) => label.name);
  assert.deepEqual(names('broad'), ['천을귀인', '금여', '형', '해', '겁살']);
  assert.deepEqual(names('narrow'), ['천을귀인', '형']);
});
