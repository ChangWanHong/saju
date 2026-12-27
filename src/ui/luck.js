// 10년 운(대운). 방향이 성별로 갈려서, 남자인지 여자인지 고른 뒤에 그 순서만 보여준다.
import { DAY, MONTH, ganjiName, stemOf } from '../engine/constants.js';
import { luckCycles, luckRule } from '../engine/luck.js';
import { LUCK_MEANINGS } from '../engine/meanings/gods.js';
import { TEN_GODS, tenGodIndex } from '../engine/ten-gods.js';
import { h } from './dom.js';

const GENDERS = [['male', '남자'], ['female', '여자']];

const genderChoice = (chosen) => h('fieldset', { class: 'segments', 'aria-label': '성별' },
  GENDERS.map(([value, name]) => h('label', {},
    h('input', { type: 'radio', name: 'gender', id: `gender-${value}`, value, 'data-choice': 'gender', checked: chosen === value }), h('span', {}, name))));

/** 10년 한 칸: 시작하는 나이와 간지, 그 천간이 나에게 어떤 십성인지로 하는 말 */
const decadeView = (me) => ({ age, ganji }) => {
  const god = TEN_GODS[tenGodIndex(me, stemOf(ganji))];
  const { theme, detail } = LUCK_MEANINGS[god];
  return h('li', {}, h('p', { class: 'when' }, h('b', {}, `${age}세`), h('span', {}, `${ganjiName(ganji)} ${god}`)), h('div', {}, h('h3', {}, theme), h('p', {}, detail)));
};

/** 근거로 펼칠 것. 풀이와 같은 모양이다. */
export const luckFact = ({ chart, gender }) => ({
  key: 'luck', title: `월주 ${ganjiName(chart.pillars[MONTH])}`, chars: ['s0', `s${MONTH}`, `b${MONTH}`], rule: luckRule(chart, gender), places: [],
});

/** source는 근거 단추를 만드는 함수. */
export function luckView(view, source) {
  const { chart, gender } = view;
  const luck = luckCycles(chart);
  return h('section', { class: 'topic wrap', 'aria-labelledby': 'topic-luck' },
    h('h2', { id: 'topic-luck' }, '10년 운'),
    h('div', { class: 'luck' },
      genderChoice(gender),
      gender && h('ol', { class: 'decades' }, luck[luck[gender]].decades.map(decadeView(stemOf(chart.pillars[DAY])))),
      gender && source(luckFact(view))));
}
