// 연결 그림에서 고른 것의 내용. 풀이를 골랐으면 근거, 글자를 골랐으면 거기서 나온 풀이들
import { linksOf } from '../app/selection.js';
import { stemOf } from '../engine/constants.js';
import { isYang, tenGodsOf } from '../engine/ten-gods.js';
import { charLabel } from '../engine/wording.js';
import { h } from './dom.js';
import { evidenceLines } from './evidence.js';
import { letterOf, readingLink } from './parts.js';

const factDetail = (fact, view) => [h('h3', {}, fact.text), evidenceLines(fact, view), readingLink(`detail-${fact.key}`, fact.key, '자세한 풀이')];

function charDetail(char, { chart, facts }) {
  const { element } = letterOf(chart.pillars, char);
  const god = tenGodsOf(chart.pillars).find((item) => item.char === char);
  const yang = god ? god.yang : isYang(stemOf(chart.pillars[Number(char[1])]));
  const told = linksOf({ type: 'char', id: char }, facts).map(({ key }) => facts.get(key));
  return [
    h('h3', {}, charLabel(chart.pillars, char)),
    h('p', { class: 'kind' }, [element, yang ? '양' : '음', god ? god.name : '나'].join(', ')),
    h('ul', { class: 'from-letter' }, told.map((fact) => h('li', {}, h('button', { type: 'button', id: `from-${fact.key}`, 'data-fact': fact.key }, fact.text)))),
  ];
}

export function detailView(selection, view) {
  if (!selection) return [];
  return selection.type === 'fact' ? factDetail(view.facts.get(selection.id), view) : charDetail(selection.id, view);
}
