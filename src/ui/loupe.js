// 천 위의 확대경. 사주 열세 개 너비를 크게 비추고, 가운데 사주의 이름을 읽어 준다.
import { SIDE } from '../engine/field.js';
import { h, swap } from './dom.js';
import { spotOf } from './parts.js';

const CELLS = 13;
const HALF = (CELLS - 1) / 2;
/** 시각을 모르면 사주 하나가 세로 열두 점이고, 자리는 그 가운데로 잡혀 있다. */
const DAY_HEIGHT = 12;

export function createLoupe() {
  const glass = h('canvas', { width: CELLS, height: CELLS });
  const lens = h('div', { class: 'loupe', 'aria-hidden': 'true' }, glass);
  const tag = h('p', { class: 'tag', 'aria-hidden': 'true' });

  function magnify(source, { x, y }, me, hasHour, meColor) {
    const context = glass.getContext('2d');
    context.clearRect(0, 0, CELLS, CELLS);
    context.drawImage(source, x - HALF, y - HALF, CELLS, CELLS, 0, 0, CELLS, CELLS);
    context.fillStyle = meColor;
    const top = hasHour ? me.y : me.y - DAY_HEIGHT / 2;
    context.fillRect(me.x - x + HALF, top - y + HALF, 1, hasHour ? 1 : DAY_HEIGHT);
  }

  /** 확대경을 spot에 놓는다. source는 확대할 천, me는 내 자리. */
  function place({ source, spot, me, hasHour, meColor, title, note }) {
    magnify(source, spot, me, hasHour, meColor);
    for (const element of [lens, tag]) {
      element.style.setProperty('--x', spotOf(spot.x));
      element.style.setProperty('--y', spotOf(spot.y));
    }
    lens.classList.toggle('tall', !hasHour);
    tag.classList.toggle('above', spot.y > SIDE * 0.7);
    swap(tag, h('b', {}, title), h('span', {}, note));
  }

  return { elements: [lens, tag], place };
}
