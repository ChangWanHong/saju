// 풀이 글의 약속: 말마다 한 줄 풀이와 자세한 풀이가 있고, 어느 주제인지 정해져 있다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, STEMS } from '../src/engine/constants.js';
import { LABELS } from '../src/engine/labels.js';
import { TEN_GODS } from '../src/engine/ten-gods.js';
import { CAREER_MEANINGS, GOD_MEANINGS, LUCK_MEANINGS } from '../src/engine/meanings/gods.js';
import { LABEL_MEANINGS } from '../src/engine/meanings/labels.js';
import { COMPLETE_MEANING, MANY_MEANINGS, MISSING_MEANINGS, STEM_MEANINGS, STRENGTH_MEANINGS } from '../src/engine/meanings/self.js';
import { TOPICS } from '../src/engine/meanings/topics.js';

const every = [STEM_MEANINGS, GOD_MEANINGS, CAREER_MEANINGS, MISSING_MEANINGS, MANY_MEANINGS, [COMPLETE_MEANING], STRENGTH_MEANINGS, LABEL_MEANINGS].flatMap((group) => Object.values(group));

test('나올 수 있는 말마다 풀이가 있다', () => {
  assert.equal(STEM_MEANINGS.length, STEMS.length);
  assert.deepEqual([MISSING_MEANINGS.length, MANY_MEANINGS.length], [ELEMENTS.length, ELEMENTS.length]);
  for (const group of [GOD_MEANINGS, CAREER_MEANINGS, LUCK_MEANINGS]) assert.deepEqual(Object.keys(group).sort(), [...TEN_GODS].sort());
  assert.deepEqual(Object.keys(LABEL_MEANINGS).sort(), LABELS.map(({ name }) => name).sort());
  assert.deepEqual(Object.keys(STRENGTH_MEANINGS).sort(), ['-1', '0', '1']);
});

test('한 줄 풀이는 짧고, 자세한 풀이는 두 문장 넘게 그 뜻을 푼다', () => {
  const topics = TOPICS.map(({ id }) => id);
  for (const { topic, text, detail } of every) {
    assert.ok(topics.includes(topic), text);
    assert.ok(text.length >= 8 && text.length <= 32 && !text.endsWith('.'), text);
    assert.ok(detail.length >= 70 && detail.length <= 190, `${detail.length}: ${text}`);
    const sentences = detail.split(/(?<=\.) /);
    assert.ok(sentences.length >= 2 && sentences.every((one) => one.endsWith('다.')), detail);
    assert.ok(sentences.every((one) => one.length <= 75), detail);
  }
  assert.equal(new Set(every.map(({ detail }) => detail)).size, every.length);
});

test('10년 운은 주제 한 마디와 두 문장 풀이로 말한다', () => {
  for (const { theme, detail } of Object.values(LUCK_MEANINGS)) {
    assert.ok(theme.length >= 4 && theme.length <= 7, theme);
    assert.ok(detail.length >= 35 && detail.length <= 70, `${detail.length}: ${detail}`);
    assert.ok(detail.split(/(?<=\.) /).length === 2 && detail.endsWith('다.'), detail);
  }
});
