// 이 사주의 풀이를 흔한 것부터. 비교하는 사주가 있으면 함께 듣는 풀이에 표시한다.
import { byCommonness } from '../app/selection.js';
import { h } from './dom.js';
import { readingLink, shareRow } from './parts.js';

const line = ({ census, compared }) => (fact) => shareRow(census.share(fact.key),
  readingLink(`common-${fact.key}`, fact.key, fact.text), compared?.keys.has(fact.key) && h('span', { class: 'also' }, '같음'));

export const commonView = (view) => [
  h('h2', { id: 'common-title' }, '얼마나 흔한 풀이인가'),
  h('ol', { class: 'shares' }, byCommonness(view.reading, view.census).map(line(view))),
];
