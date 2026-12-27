// 이름만 다르고 뜻이 비슷한 신살을 묶어, 하나라도 든 사주를 센다.
import { LABELS, attachedLabels } from '../engine/labels.js';
import { percentText } from '../engine/wording.js';
import { h } from './dom.js';
import { more, shareRow, terms } from './parts.js';

const mineDot = () => h('i', { class: 'mine-dot', 'aria-hidden': 'true' });

/** 묶음은 고른 신살 범위와 상관없이 늘 모든 신살로 센다. 붉은 점도 같은 범위로 찍는다. */
export function themesView({ census, chart, criteria }) {
  const mine = new Set(attachedLabels(LABELS, chart.pillars, criteria).map((item) => item.name));
  const sorted = [...census.themes].sort((a, b) => b.count - a.count);
  const heard = (theme) => theme.labels.some((name) => mine.has(name));
  const [top] = sorted;
  return [
    h('h2', { id: 'themes-title' }, `‘${top.title}’는 말은 ${percentText(top.count / census.total)}가 듣는다`),
    h('p', { class: 'small' }, mineDot(), '이 사주도 듣는 말'),
    h('ol', { class: 'shares' }, sorted.map((theme) => shareRow(theme.count / census.total,
      h('p', {}, theme.title, heard(theme) && [mineDot(), h('span', { class: 'hidden' }, ', 이 사주도 들음')])))),
    more('more-themes', '함께 묶은 신살', terms(sorted.map((theme) => [theme.title, theme.labels.join(', ')]))),
  ];
}
