// 과정: 강약. 공개된 공식 셋을 나란히 대 본다
import { BRANCH_ELEMENT, DAY, STEM_ELEMENT, branchOf, stemOf } from '../engine/constants.js';
import { strengthByHour } from '../engine/by-hour.js';
import { VERDICT_NAMES } from '../engine/reading.js';
import { FORMULAS, FULL_SCORE, HIDDEN_ELEMENTS, judgeStrength } from '../engine/strength.js';
import { GROUPS, groupIndex } from '../engine/ten-gods.js';
import { charLabel, charName, charText, josa, percentText } from '../engine/wording.js';
import { h } from './dom.js';
import { letterOf, more, readingLink, terms } from './parts.js';

const DESCRIPTIONS = {
  score: `내 편 점수가 ${FULL_SCORE}점의 절반을 넘으면 신강. 딱 절반이면 월지로 정한다.`,
  two: '득령, 득지, 득세 중 둘 이상이면 신강. 일지 속에 숨은 같은 오행도 득지로 친다.',
  steps: '득령에 하나라도 더하면 신강. 득령만 있거나 나머지 둘만 있으면 중화.',
};

const elementOf = (pillars, char) => {
  const ganji = pillars[Number(char[1])];
  return char[0] === 's' ? STEM_ELEMENT[stemOf(ganji)] : BRANCH_ELEMENT[branchOf(ganji)];
};
const groupName = (pillars, char) => GROUPS[groupIndex(stemOf(pillars[DAY]), elementOf(pillars, char))].name;

function totalText({ total, facts }) {
  if (total * 2 !== FULL_SCORE) return `내 편 ${total}점, 절반은 ${FULL_SCORE / 2}점`;
  return `내 편 ${total}점, 딱 절반. 월지가 ${facts.season ? '내 편' : '남의 편'}`;
}

/** 110점을 여덟 글자의 몫으로 나눈 띠. 내 편이면 채운다. 가운데 금이 절반이다. */
function scoreBar(pillars, result) {
  const cells = result.lines.map(({ char, points, met }) => h('li', { class: met ? 'met' : null, vars: { points } },
    h('b', {}, letterOf(pillars, char).letter),
    h('small', {}, String(points)),
    h('span', { class: 'hidden' }, `${charName(char)} ${points}점, ${met ? '내 편' : '남의 편'}`)));
  return h('div', { class: 'score' }, h('ol', {}, cells), h('p', { class: 'small' }, totalText(result)));
}

function conditionText(pillars, { id, count }) {
  const day = charText(pillars, 'b2');
  const hidden = [...HIDDEN_ELEMENTS[branchOf(pillars[DAY])]].join('·');
  if (id === 'season') return ['득령', `${josa(charLabel(pillars, 'b1'), '이', '가')} ${groupName(pillars, 'b1')}`];
  if (id === 'ground') return ['득지', `일지 ${josa(day, '이', '가')} ${groupName(pillars, 'b2')}`];
  if (id === 'deepGround') return ['득지', `일지 ${josa(day, '은', '는')} ${groupName(pillars, 'b2')}, 속에 `, h('span', { class: 'word' }, hidden)];
  return ['득세', `나머지 중 내 편 ${count}개`];
}

const conditionLine = (pillars) => (line) => {
  const [name, ...text] = conditionText(pillars, line);
  return h('li', { class: line.met ? 'met' : null }, h('b', {}, name), h('span', {}, text), h('small', {}, line.met ? '맞음' : '아님'));
};

const formulaView = (pillars) => (result) => h('li', {},
  h('h3', {}, result.name),
  result.id === 'score' ? scoreBar(pillars, result) : h('ul', { class: 'conditions' }, result.lines.map(conditionLine(pillars))),
  h('p', { class: 'verdict' }, readingLink(`formula-${result.id}`, `strength:${result.verdict}`, VERDICT_NAMES[result.verdict])));

/** 시각을 모를 때: 열두 시를 다 넣어 본 공식별 답의 횟수. */
const byHour = (pillars) => strengthByHour(pillars).map(({ name, strong, balanced, weak }) => {
  const counts = [['신강', strong], ['중화', balanced], ['신약', weak]].filter(([, n]) => n > 0);
  return h('li', {}, h('h3', {}, name), h('p', {}, counts.map(([verdict, n]) => `${verdict} ${n}번`).join(', ')));
});

/** 답이 갈리는 비율은 시주까지 있을 때만 센다. */
function splitText({ strength, total }) {
  const [split, opposite] = [strength.split, strength.opposite].map((count) => percentText(count / total));
  return ['공식끼리 답이 갈리는 사주', `${split}. 신강과 신약이 함께 나오는 사주는 ${opposite}`];
}

const rules = ({ hasHour, census }) => terms([
  ['내 편', '나와 같은 오행(비겁)과 나를 낳는 오행(인성). 많으면 신강, 적으면 신약'],
  ['득령, 득지, 득세', '월지가 내 편, 일지가 내 편, 나머지 가운데 셋 이상이 내 편'],
  ...FORMULAS.map(({ id, name }) => [name, DESCRIPTIONS[id]]),
  ...(hasHour ? [splitText(census)] : []),
]);

export function strengthView(view) {
  const { chart: { pillars }, hasHour } = view;
  return [
    !hasHour && h('p', { class: 'small' }, '열두 시를 하나씩 넣은 답'),
    hasHour
      ? h('ul', { class: 'formulas' }, judgeStrength(pillars).map(formulaView(pillars)))
      : h('ul', { class: 'formulas byhour' }, byHour(pillars)),
    more('more-strength', '공식 자세히', rules(view)),
  ];
}
