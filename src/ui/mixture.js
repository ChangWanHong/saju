// 좋은 말과 안 좋은 말을 함께 듣는 사주를 모두 메우고, 예외만 점으로 남긴 하늘
import { SIDE, mixtureField, placeOf } from '../engine/field.js';
import { percentText } from '../engine/wording.js';
import { h } from './dom.js';
import { cssColor, paintField } from './paint.js';
import { spotOf } from './parts.js';

const STAR_COLORS = ['--band', '--star-good', '--star-bad', '--star-none'];

function sky({ chart, criteria, hasHour }) {
  const canvas = h('canvas', { width: SIDE, height: SIDE });
  paintField(canvas, mixtureField({ hasHour, criteria }), STAR_COLORS.map(cssColor), hasHour);
  const me = placeOf(chart.pillars);
  return h('div', { class: 'sky', 'aria-hidden': 'true', vars: { 'me-x': spotOf(me.x), 'me-y': spotOf(me.y) } }, canvas, h('i', { class: 'dot' }));
}

const star = (kind, text) => h('li', {}, h('i', { class: kind, 'aria-hidden': 'true' }), text);

export function mixtureView(view) {
  const { mixture, total } = view.census;
  const [both, good, bad, none] = [mixture.both, mixture.goodOnly, mixture.badOnly, mixture.neither].map((count) => percentText(count / total));
  return [
    h('div', { class: 'band-text' },
      h('h2', { id: 'mixture-title' }, ...[`${both}가`, '좋은 말과', '안 좋은 말을', '함께 듣는다'].flatMap((words) => [h('span', { class: 'word' }, words), ' '])),
      h('ul', { class: 'stars' }, star('good', `좋은 말만 ${good}`), star('bad', `안 좋은 말만 ${bad}`), star('none', `둘 다 없음 ${none}`), star('me', '이 사주'))),
    sky(view),
  ];
}
