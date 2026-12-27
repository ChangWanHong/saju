// 여덟 글자에서 풀이를 만든다. 풀이마다 근거 글자, 규칙, 전수 집계의 열쇠가 붙는다.
// tone: good 좋은 말, bad 안 좋은 말, mixed 한 문장에 둘을 섞은 말, neutral 중립
import { DAY, ELEMENTS, MONTH, STEM_ELEMENT, stemOf } from './constants.js';
import { MANY } from './census.js';
import { explainLabel } from './explain.js';
import { findMatches, labelsShown } from './labels.js';
import { CAREER_MEANINGS, GOD_MEANINGS } from './meanings/gods.js';
import { LABEL_MEANINGS } from './meanings/labels.js';
import { COMPLETE_MEANING, MANY_MEANINGS, MISSING_MEANINGS, STEM_MEANINGS, STRENGTH_MEANINGS } from './meanings/self.js';
import { placesOf } from './places.js';
import { judgeStrength } from './strength.js';
import { charsOfElement, elementCounts, isYang, tenGodsOf } from './ten-gods.js';
import { charLabel, joinWords, josa, stemText } from './wording.js';

export const VERDICT_NAMES = Object.freeze({ 1: '신강', 0: '중화', '-1': '신약' });
const COUNT_WORDS = { 6: '여섯', 8: '여덟' };

/** 근거를 적는 순서: 나(일간)가 먼저, 나머지는 연월일시. */
const EVIDENCE_ORDER = ['s2', 's0', 'b0', 's1', 'b1', 'b2', 's3', 'b3'];

const unique = (values) => [...new Set(values)];
const allChars = (pillars) => pillars.flatMap((ganji, i) => (ganji === null ? [] : [`s${i}`, `b${i}`]));

/** 풀이 하나. seats는 그 말이 걸린 글자들이고, 자리를 따지지 않는 말이면 비운다. */
const factOf = (meaning, { seats = [], ...rest }) => ({ ...rest, ...meaning, places: placesOf(seats) });

function stemItem(pillars) {
  const stem = stemOf(pillars[DAY]);
  const element = ELEMENTS[STEM_ELEMENT[stem]];
  return factOf(STEM_MEANINGS[stem], {
    key: `stem:${stem}`, source: '일간', tone: 'mixed', title: `일간 ${stemText(stem)}`, chars: [`s${DAY}`],
    rule: `일주의 천간이 ‘나’다. ${josa(stemText(stem), '은', '는')} 오행으로 ${element}, 음양으로 ${isYang(stem) ? '양' : '음'}이다.`,
  });
}

function strengthItems(pillars) {
  const results = judgeStrength(pillars);
  if (!results) return [];
  const allies = results[0].lines.filter((line) => line.met).map((line) => line.char);
  const others = allChars(pillars).filter((char) => !allies.includes(char));
  const evidence = { 1: allies, 0: allChars(pillars), '-1': others };
  return unique(results.map((result) => result.verdict)).map((verdict) => {
    const names = results.filter((result) => result.verdict === verdict).map((result) => `‘${result.name}’`);
    const isAgreed = names.length === results.length;
    const who = isAgreed ? '강약 공식 셋 모두' : `강약 공식 셋 중 ${josa(joinWords(names), '은', '는')}`;
    const rule = `${who} ${josa(VERDICT_NAMES[verdict], '으로', '로')} 본다.`;
    const meaning = STRENGTH_MEANINGS[verdict];
    // 공식마다 답이 다르면 반대되는 풀이가 나란히 나온다. 어느 공식의 말인지 풀이 앞에 밝힌다
    return factOf(isAgreed ? meaning : { ...meaning, detail: `${rule} ${meaning.detail}` }, {
      key: `strength:${verdict}`, source: '강약', tone: 'neutral', title: VERDICT_NAMES[verdict], chars: evidence[verdict], rule,
    });
  });
}

function elementItems(pillars) {
  const counts = elementCounts(pillars);
  const all = allChars(pillars);
  const size = `${COUNT_WORDS[all.length]} 글자`;
  const missing = counts.flatMap((count, e) => (count > 0 ? [] : [factOf(MISSING_MEANINGS[e], {
    key: `elements:none:${e}`, source: '오행', tone: 'bad', title: `${ELEMENTS[e]} 없음`, chars: all,
    rule: `${size} 중 ${ELEMENTS[e]}인 글자가 하나도 없다.`,
  })]));
  const many = counts.flatMap((count, e) => (count < MANY ? [] : [factOf(MANY_MEANINGS[e], {
    key: `elements:many:${e}`, source: '오행', tone: 'mixed', title: `${ELEMENTS[e]} 많음`, chars: charsOfElement(pillars, e),
    rule: `${size} 중 ${ELEMENTS[e]}인 글자가 ${count}개다. ${MANY}개부터 많다고 본다.`,
  })]));
  const complete = missing.length > 0 ? [] : [factOf(COMPLETE_MEANING, {
    key: 'elements:complete', source: '오행', tone: 'good', title: '오행 모두 갖춤', chars: all, rule: `${size}에 목, 화, 토, 금, 수가 모두 있다.`,
  })];
  return [...complete, ...missing, ...many];
}

function godItems(pillars) {
  const gods = tenGodsOf(pillars);
  const me = charLabel(pillars, `s${DAY}`);
  const month = gods.find((god) => god.char === `b${MONTH}`);
  const career = factOf(CAREER_MEANINGS[month.name], {
    key: `monthGod:${month.name}`, source: '십성', tone: 'neutral', title: `월지 ${month.name}`, chars: [`s${DAY}`, month.char],
    rule: `${me}에게 ${josa(charLabel(pillars, month.char), '은', '는')} ${josa(month.name, '이다', '다')}. 월지로 일의 성향을 본다.`,
  });
  const present = unique(gods.map((god) => god.name)).map((name) => {
    const chars = gods.filter((god) => god.name === name).map((god) => god.char);
    return factOf(GOD_MEANINGS[name], {
      key: `god:${name}`, source: '십성', tone: 'mixed', title: name, chars: [`s${DAY}`, ...chars], seats: chars,
      rule: `${me}에게 ${josa(joinWords(chars.map((c) => charLabel(pillars, c))), '은', '는')} ${josa(name, '이다', '다')}.`,
    });
  });
  return [career, ...present];
}

/** 신살이 걸린 글자. 짝은 둘 다, 나머지는 찾은 글자다. 늘 일주만 보는 신살은 자리를 따지지 않는다. */
function seatsOf({ kind }, matches) {
  if (kind === 'dayPillar') return [];
  return matches.flatMap(({ chars }) => (kind === 'pair' ? chars : chars.slice(-1)));
}

function labelItems(pillars, criteria) {
  return labelsShown(criteria.scope).flatMap((item) => {
    const matches = findMatches(item, pillars, criteria);
    if (matches.length === 0) return [];
    return [factOf(LABEL_MEANINGS[item.name], {
      key: `label:${item.name}`, source: '신살', tone: item.tone === 'both' ? 'neutral' : item.tone, title: item.name, seats: seatsOf(item, matches),
      chars: EVIDENCE_ORDER.filter((char) => matches.some(({ chars }) => chars.includes(char))), rule: explainLabel(item, pillars, matches).join(' '),
    })];
  });
}

/** 이 사주가 받는 풀이. 나 자신부터 놓는다. criteria: {scope, pairs, base} */
export function buildReading(pillars, criteria) {
  return [stemItem(pillars), ...strengthItems(pillars), ...elementItems(pillars), ...godItems(pillars), ...labelItems(pillars, criteria)];
}

/** 아무 사주나 하나 골랐을 때 내 풀이 가운데 평균 몇 개가 같은가. */
export const averageOverlap = (reading, census) => reading.reduce((sum, item) => sum + census.share(item.key), 0);
