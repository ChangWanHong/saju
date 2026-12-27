import test from 'node:test';
import assert from 'node:assert/strict';
import { runCensus } from '../src/engine/census.js';
import { ganjiIndex } from '../src/engine/constants.js';
import { buildReading } from '../src/engine/reading.js';
import { byCommonness, keepIfPresent, linksOf, toggle } from '../src/app/selection.js';

const CRITERIA = { scope: 'broad', pairs: 'all', base: 'both' };
const PILLARS = ['을해', '갑신', '정해', '무신'].map(ganjiIndex);
const reading = buildReading(PILLARS, CRITERIA);
const facts = new Map(reading.map((fact) => [fact.key, fact]));

test('같은 것을 다시 누르면 고른 것이 풀린다', () => {
  const picked = toggle(null, { type: 'fact', id: 'label:형' });
  assert.deepEqual(picked, { type: 'fact', id: 'label:형' });
  assert.equal(toggle(picked, { type: 'fact', id: 'label:형' }), null);
  assert.deepEqual(toggle(picked, { type: 'char', id: 's2' }), { type: 'char', id: 's2' });
});

test('말을 고르면 근거 글자로, 글자를 고르면 거기서 나온 말로 이어진다', () => {
  assert.deepEqual(linksOf({ type: 'fact', id: 'label:형' }, facts), [{ char: 'b0', key: 'label:형' }, { char: 'b2', key: 'label:형' }]);
  const fromMonth = linksOf({ type: 'char', id: 'b1' }, facts);
  assert.ok(fromMonth.length > 1);
  assert.ok(fromMonth.every(({ char, key }) => char === 'b1' && facts.get(key).chars.includes('b1')));
  assert.deepEqual(linksOf(null, facts), []);
});

test('다시 계산해 사라진 말이나 빈 글자는 고른 것에서 빠진다', () => {
  const withoutHour = [...PILLARS.slice(0, 3), null];
  assert.equal(keepIfPresent({ type: 'fact', id: 'label:괴강살' }, facts, PILLARS), null);
  assert.deepEqual(keepIfPresent({ type: 'fact', id: 'label:형' }, facts, PILLARS), { type: 'fact', id: 'label:형' });
  assert.equal(keepIfPresent({ type: 'char', id: 'b3' }, facts, withoutHour), null);
  assert.deepEqual(keepIfPresent({ type: 'char', id: 'b3' }, facts, PILLARS), { type: 'char', id: 'b3' });
  assert.equal(keepIfPresent(null, facts, PILLARS), null);
});

test('흔한 말부터 늘어놓고 받은 풀이는 건드리지 않는다', () => {
  const census = runCensus({ hasHour: true, criteria: CRITERIA });
  const before = reading.map((fact) => fact.key);
  const counts = byCommonness(reading, census).map((fact) => census.count(fact.key));
  assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
  assert.deepEqual(reading.map((fact) => fact.key), before);
});
