// 지도 아래의 범례와, 아무 사주나 골라 비교하는 단추
import { h, setText } from './dom.js';
import { rgbText } from './paint.js';
import { number } from './parts.js';

export function createCaption() {
  const [total, ramp, most] = [h('span'), h('i', { 'aria-hidden': 'true' }), h('span')];
  const compare = h('button', { type: 'button', class: 'soft', id: 'compare', 'data-action': 'compare' }, '아무 사주와 비교');
  const home = h('button', { type: 'button', class: 'soft', 'data-action': 'home', hidden: true }, '내 사주로');
  const root = h('figcaption', {},
    h('div', { class: 'legend' }, total, h('div', { class: 'ramp' }, h('span', {}, '같은 풀이 0개'), ramp, most)),
    h('div', { class: 'picker' }, compare, home));

  /** size는 이 사주의 풀이 수, count는 모든 사주의 수. */
  function show({ colors, size, count, isComparing }) {
    ramp.replaceChildren(...colors.map((color) => h('b', { vars: { tone: rgbText(color) } })));
    setText(total, `사주 ${number(count)}개`);
    setText(most, `${size}개`);
    if (!isComparing && document.activeElement === home) compare.focus({ preventScroll: true });
    home.hidden = !isComparing;
  }

  return { root, show };
}
