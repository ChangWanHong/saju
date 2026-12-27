// 여러 화면이 함께 쓰는 조각
import { BRANCHES, BRANCH_ELEMENT, ELEMENTS, STEMS, STEM_ELEMENT, branchOf, stemOf } from '../engine/constants.js';
import { SIDE } from '../engine/field.js';
import { percentText } from '../engine/wording.js';
import { h } from './dom.js';

export const number = (value) => value.toLocaleString('ko-KR');

/** 's2' → {letter: '정', element: '화'} */
export function letterOf(pillars, char) {
  const ganji = pillars[Number(char[1])];
  if (ganji === null) return null;
  return char[0] === 's'
    ? { letter: STEMS[stemOf(ganji)], element: ELEMENTS[STEM_ELEMENT[stemOf(ganji)]] }
    : { letter: BRANCHES[branchOf(ganji)], element: ELEMENTS[BRANCH_ELEMENT[branchOf(ganji)]] };
}

export function table(props, heads, rows) {
  return h('table', props,
    h('thead', {}, h('tr', {}, heads.map((head) => h('th', { scope: 'col' }, head)))),
    h('tbody', {}, rows));
}

export const row = (first, ...cells) => h('tr', {}, h('th', { scope: 'row' }, first), cells.map((cell) => h('td', {}, cell)));

/** 펼쳐 보는 상세. id가 있어야 다시 그려도 열린 채로 남는다. */
export const more = (id, summary, ...children) => h('details', { id }, h('summary', { id: `${id}-summary` }, summary), h('div', { class: 'more' }, ...children));

/** 이름과 설명을 짝지은 목록. [[이름, 설명], …] */
export const terms = (pairs) => h('dl', {}, pairs.map(([name, text]) => h('div', {}, h('dt', {}, name), h('dd', {}, text))));

/** 자세한 풀이로 데려가는 단추. 같은 풀이로 가는 단추가 여럿이라 id는 자리마다 따로 준다. */
export const readingLink = (id, key, ...children) => h('button', { type: 'button', class: 'quiet', id, 'data-go': key }, ...children);

/** 비율 한 줄: 말, 막대, 백분율. */
export const shareRow = (share, ...words) => h('li', { vars: { share } }, h('div', {}, words), h('i', { 'aria-hidden': 'true' }), h('b', {}, percentText(share)));

/** 모든 사주의 지도에서 x나 y의 자리를 지도 크기의 백분율로. */
export const spotOf = (value) => `${((value + 0.5) / SIDE) * 100}%`;
