// 연결 그림의 여덟 글자. 글자를 누르면 거기서 나온 풀이로 실이 이어진다.
import { PILLARS } from '../engine/constants.js';
import { charLabel, charName } from '../engine/wording.js';
import { h } from './dom.js';
import { letterOf } from './parts.js';

function letterButton(pillars, char) {
  const found = letterOf(pillars, char);
  if (!found) return h('button', { type: 'button', class: 'letter', disabled: true, 'aria-label': `${charName(char)}, 시각 모름` }, h('span', {}, charName(char)), h('b', {}));
  const { letter, element } = found;
  return h('button', {
    type: 'button', class: char === 's2' ? 'letter day' : 'letter', id: `letter-${char}`, 'data-char': char, 'aria-pressed': 'false',
    'aria-label': `${charLabel(pillars, char)}, 오행 ${element}${char === 's2' ? ', 나' : ''}`,
  }, h('span', {}, charName(char)), h('b', {}, letter));
}

export const lettersView = ({ chart }) => PILLARS.map((name, position) => h('div', { class: 'pillar', role: 'group', 'aria-label': name },
  ['s', 'b'].map((kind) => letterButton(chart.pillars, `${kind}${position}`))));
