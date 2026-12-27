// 풀이 하나의 근거: 어느 글자가, 어떤 규칙으로, 몇 명에게 같은 풀이를 주는지
import { charLabel, peopleText } from '../engine/wording.js';
import { boardView } from './board.js';
import { h } from './dom.js';

/** 같은 풀이를 받는 사람, 규칙, 드러나는 곳. 연결 그림도 함께 쓴다. 10년 운처럼 세지 않는 것은 사람 수를 뺀다. */
export function evidenceLines(fact, { facts, census }) {
  return [
    facts.has(fact.key) && h('p', { class: 'share' }, h('b', {}, peopleText(census.share(fact.key))), ' 같은 풀이'),
    h('p', { class: 'rule' }, fact.rule),
    fact.places.length > 0 && h('p', { class: 'places' }, h('span', {}, '드러나는 곳'), ` ${fact.places.join(', ')}`),
  ];
}

export function evidenceView(fact, view) {
  const { pillars } = view.chart;
  const name = `근거 글자 ${fact.chars.map((char) => charLabel(pillars, char)).join(', ')}`;
  return h('div', { class: 'evidence' }, boardView(pillars, { lit: fact.chars, name }), h('div', {}, evidenceLines(fact, view)));
}
