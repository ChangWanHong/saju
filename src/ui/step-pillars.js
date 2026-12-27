// 과정: 태어난 때 → 여덟 글자
import { CYCLE, PILLARS, STEMS, ganjiHanja, ganjiName } from '../engine/constants.js';
import { hourGanji, monthGanji } from '../engine/first-stems.js';
import { alternativeTexts, pillarWorkings } from '../engine/working.js';
import { h } from './dom.js';
import { more, row, table, terms } from './parts.js';

/** 60칸. 이 사주가 멈춘 칸에는 기둥 이름을 단다. */
function cycleGrid(pillars) {
  const stops = (ganji) => PILLARS.filter((_, position) => pillars[position] === ganji).map((name) => name[0]).join('·');
  return h('ol', { class: 'cycle', 'aria-label': '60칸의 순서와 이 사주가 멈춘 칸' }, Array.from({ length: CYCLE }, (_, i) => {
    const stop = stops(i);
    return h('li', { class: stop ? 'stop' : null }, ganjiName(i), stop && h('small', {}, stop));
  }));
}

/** 기둥을 세기 전에 먼저 하는 셈. 음력 생일은 연주 앞에서 양력으로 바꾸고, 시주 앞에서는 시계를 맞춘다. */
const FIRST = Object.freeze({ year: 'calendar', hour: 'clock' });

function pillar({ id, title, formula, result, ganji }, workings) {
  const first = workings.find((working) => working.id === FIRST[id]);
  return h('li', {},
    h('div', {}, h('h3', {}, title), h('p', { class: 'ganji' }, ganjiName(ganji), h('small', {}, ganjiHanja(ganji)))),
    h('div', { class: 'formula' }, [first?.formula, formula, result].filter(Boolean).map((line) => h('p', {}, line))));
}

/** 연간·일간 두 개씩이 같은 첫 글자를 쓴다. */
const firstRows = (first) => [0, 1, 2, 3, 4].map((i) => row(`${STEMS[i]}·${STEMS[i + 5]}`, ganjiName(first(i))));

const firstTables = () => h('div', { class: 'pair-tables' },
  table({}, ['태어난 해', '첫 달(인월)'], firstRows((stem) => monthGanji(stem, 0))),
  table({}, ['태어난 날', '첫 시(자시)'], firstRows((stem) => hourGanji(stem, 0))));

export function pillarsView({ chart }) {
  const workings = pillarWorkings(chart);
  const others = alternativeTexts(chart);
  return [
    h('ol', { class: 'pillars' }, workings.filter(({ ganji }) => ganji !== null).map((working) => pillar(working, workings))),
    cycleGrid(chart.pillars),
    more('more-pillars', '계산 자세히',
      terms([...workings.map(({ title, text }) => [title, text]), ...others.map((text) => ['다른 답', text])]),
      firstTables()),
  ];
}
