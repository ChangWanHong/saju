// 과정: 일간을 '나'로 놓고 나머지 글자의 이름(십성)과 오행 개수를 구한다
import { DAY, ELEMENTS, STEM_ELEMENT, mod, stemOf } from '../engine/constants.js';
import { missingByHour } from '../engine/by-hour.js';
import { GROUPS, charsOfElement, isYang, tenGodsOf } from '../engine/ten-gods.js';
import { charName, charText, josa, stemText } from '../engine/wording.js';
import { h } from './dom.js';
import { letterOf, more, readingLink, table, terms } from './parts.js';

/** 표의 한 칸: 십성 이름과, 그 자리에 드는 내 글자. */
function godCell(name, pillars, gods) {
  const mine = gods.filter((god) => god.name === name);
  if (mine.length === 0) return h('td', { class: 'god' }, name);
  return h('td', { class: 'god on' }, readingLink(`relation-${name}`, `god:${name}`, name), h('span', {}, mine.map((god) => charText(pillars, god.char)).join(', ')));
}

function relationTable({ pillars }) {
  const me = stemOf(pillars[DAY]);
  const gods = tenGodsOf(pillars);
  const rows = GROUPS.map((group, i) => h('tr', {},
    h('th', { scope: 'row' }, group.relation, h('small', {}, `${ELEMENTS[mod(STEM_ELEMENT[me] + i, 5)]}, ${group.name}`)),
    godCell(group.same, pillars, gods), godCell(group.other, pillars, gods)));
  return table({ class: 'relations' }, [`나, ${stemText(me)}`, '음양이 같으면', '음양이 다르면'], rows);
}

/** 오행마다 그 오행인 글자를 쌓는다. */
const elementStack = ({ pillars }) => ELEMENTS.map((name, element) => {
  const chars = charsOfElement(pillars, element);
  return h('li', {},
    h('span', { class: 'stack' }, chars.map((char) => h('b', { class: char === `s${DAY}` ? 'day' : null, title: charName(char) }, letterOf(pillars, char).letter))),
    h('span', { class: 'element' }, name, h('small', {}, `${chars.length}개`)));
});

const stillMissing = ({ element, still }) => `${josa(ELEMENTS[element], '은', '는')} 열두 시를 다 넣어도 12번 중 ${still}번 없다.`;

function rules({ birth, pillars }) {
  const me = stemOf(pillars[DAY]);
  const missing = birth.timeUnknown ? missingByHour(pillars).map(stillMissing) : [];
  return terms([
    ['나', `일주의 천간. 이 사주는 ${josa(stemText(me), '이고', '고')}, 음양으로 ${isYang(me) ? '양' : '음'}이다.`],
    ['십성', '나와의 오행 관계 다섯에 음양이 같은지 다른지를 더해 열 가지. 지지의 음양은 속에 품은 대표 천간으로 본다.'],
    ['오행', '목, 화, 토, 금, 수 순서로 다음을 낳고, 하나 건너를 이긴다.'],
    ...(missing.length > 0 ? [['시각 모름', `두 글자가 비었다. ${missing.join(' ')}`]] : []),
  ]);
}

export const relationsView = ({ chart }) => [
  h('div', { class: 'relation-grid' }, relationTable(chart), h('ul', { class: 'elements', 'aria-label': '오행 개수' }, elementStack(chart))),
  more('more-relations', '규칙 자세히', rules(chart)),
];
