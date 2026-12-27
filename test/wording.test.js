import test from 'node:test';
import assert from 'node:assert/strict';
import { ganjiIndex } from '../src/engine/constants.js';
import { charLabel, clockText, cutText, josa, listChars, namesOf, peopleText, percentText } from '../src/engine/wording.js';

const pillars = '기묘 병자 무오 무오'.split(' ').map(ganjiIndex);

test('받침에 맞는 조사를 고른다', () => {
  assert.equal(josa('사주', '은', '는'), '사주는');
  assert.equal(josa('신살들', '은', '는'), '신살들은');
  assert.equal(josa('오(午)', '을', '를'), '오(午)를');
  assert.equal(josa('신(辛)', '이', '가'), '신(辛)이');
  assert.equal(josa('서울', '으로', '로'), '서울로');
  assert.equal(josa('백호살', '으로', '로'), '백호살로');
  assert.equal(josa('충', '으로', '로'), '충으로');
  assert.equal(josa('대설', '으로부터', '로부터'), '대설로부터');
  assert.equal(josa('입춘', '으로부터', '로부터'), '입춘으로부터');
});

test('자리 이름과 글자를 함께 말한다', () => {
  assert.equal(charLabel(pillars, 's2'), '일간 무(戊)');
  assert.equal(charLabel(pillars, 'b1'), '월지 자(子)');
  assert.equal(charLabel(pillars, 's3'), '시주 천간 무(戊)');
  assert.equal(listChars(['b1', 'b2']), '월지와 일지');
  assert.equal(listChars(['s2', 'b2', 'b1']), '일간, 일지와 월지');
});

test('비율과 시각 표기', () => {
  assert.equal(percentText(0.4599), '46.0%');
  assert.equal(percentText(0.0001), '0.01%');
  assert.equal(percentText(0.99012), '99.0%');
  assert.equal(percentText(1), '100%');
  assert.equal(clockText(90), '01:30');
  assert.equal(clockText(-30), '23:30');
});

test('비율을 사람 수로 말한다', () => {
  assert.equal(peopleText(0.4599), '100명 중 46명');
  assert.equal(peopleText(0.0667), '100명 중 7명');
  assert.equal(peopleText(0.004), '1,000명 중 4명');
  assert.equal(peopleText(0.00001), '1,000명 중 1명');
  assert.equal(peopleText(1), '100명 중 100명');
});

test('사주를 네 기둥의 이름으로 부른다', () => {
  assert.equal(namesOf(pillars), '기묘 병자 무오 무오');
  assert.equal(namesOf([...pillars.slice(0, 3), null]), '기묘 병자 무오');
});

test('소수 둘째 자리 아래는 버린다', () => {
  assert.deepEqual([cutText(5.4996), cutText(5.5), cutText(16.3), cutText(0.029)], ['5.49', '5.50', '16.30', '0.02']);
});
