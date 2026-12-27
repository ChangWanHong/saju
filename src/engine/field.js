// 가능한 사주를 한 장에 펼친 지도. 점 하나가 사주 하나다.
// 가로 720 = 60년 x 12달, 세로 720 = 60일 x 12시. 시각을 모르면 하루가 세로 열두 점을 차지한다.
import { BRANCH_MAIN_STEM, CYCLE, DAY, HOUR, MONTH, YEAR, branchOf, mod, stemOf } from './constants.js';
import { MANY } from './census.js';
import { chartAt } from './enumerate.js';
import { labelsInScope } from './labels.js';
import { elementCount, elementTable, godTable, highMask, labelTable, lowMask, memoize, popcount, strengthTable, verdictsOf } from './masks.js';
import { TEN_GODS, tenGodIndex } from './ten-gods.js';

export const SIDE = 720;
const MONTHS = 12;
const HOURS = 12;
/** 첫 달은 인월, 인은 지지의 셋째다. */
const FIRST_MONTH_BRANCH = 2;
const ELEMENT_INDEXES = [0, 1, 2, 3, 4];

/** 지도의 (x, y)에 놓인 사주의 전수표 순번. */
export const indexAt = (x, y, hasHour) => (hasHour ? x * SIDE + y : x * CYCLE + Math.floor(y / HOURS));
export const pillarsAt = (x, y, hasHour) => chartAt(indexAt(x, y, hasHour), hasHour);

/** 사주가 지도에서 놓이는 자리. */
export function placeOf(pillars) {
  const month = mod(branchOf(pillars[MONTH]) - FIRST_MONTH_BRANCH, MONTHS);
  const hour = pillars[HOUR] === null ? HOURS / 2 : branchOf(pillars[HOUR]);
  return { x: pillars[YEAR] * MONTHS + month, y: pillars[DAY] * HOURS + hour };
}

/** 열쇠를 종류별로 나눈다. 'elements:none:3' → elements: ['none:3'] */
function sortKeys(keys) {
  const kinds = { label: [], god: [], stem: [], monthGod: [], elements: [], strength: [] };
  return keys.reduce((sorted, key) => {
    const [kind] = key.split(':', 1);
    if (!(kind in sorted)) throw new RangeError(`지도에 그릴 수 없는 항목: ${key}`);
    return { ...sorted, [kind]: [...sorted[kind], key.slice(kind.length + 1)] };
  }, kinds);
}

function labelLayer(names, hasHour, options) {
  const { low, high } = labelTable(hasHour, options);
  const [lowBits, highBits] = [lowMask(names), highMask(names)];
  return (i) => popcount(low[i] & lowBits) + popcount(high[i] & highBits);
}

function godLayer(names, hasHour) {
  const table = godTable(hasHour);
  const bits = names.reduce((sum, name) => sum | (1 << TEN_GODS.indexOf(name)), 0);
  return (i) => popcount(table[i] & bits);
}

function elementLayer(rules, hasHour) {
  const table = elementTable(hasHour);
  const scoreOf = (element) => Array.from({ length: 9 }, (_, count) => Number(count === 0 && rules.includes(`none:${element}`)) + Number(count >= MANY && rules.includes(`many:${element}`)));
  const scores = ELEMENT_INDEXES.map(scoreOf);
  const complete = Number(rules.includes('complete'));
  return (i) => {
    const code = table[i];
    let [score, kinds] = [0, 0];
    for (let element = 0; element < 5; element += 1) {
      const count = elementCount(code, element);
      score += scores[element][count];
      if (count > 0) kinds += 1;
    }
    return kinds === 5 ? score + complete : score;
  };
}

function strengthLayer(verdicts) {
  const table = strengthTable();
  const scores = Uint8Array.from({ length: 27 }, (_, code) => verdicts.filter((verdict) => verdictsOf(code).includes(Number(verdict))).length);
  return (i) => scores[table[i]];
}

/** 일간과 월지만으로 정해지는 말. 달마다, 날마다 같은 값이라 표 하나로 끝난다. */
function dayMonthLayer(stems, gods, hasHour) {
  const hours = hasHour ? HOURS : 1;
  const scoreOf = (month, day) => {
    const branch = mod(month + FIRST_MONTH_BRANCH, MONTHS);
    return Number(stems.includes(String(stemOf(day)))) + Number(gods.includes(TEN_GODS[tenGodIndex(stemOf(day), BRANCH_MAIN_STEM[branch])]));
  };
  const scores = Uint8Array.from({ length: MONTHS * CYCLE }, (_, i) => scoreOf(Math.floor(i / CYCLE), i % CYCLE));
  return (i) => scores[Math.floor(i / hours) % scores.length];
}

function layersFor(keys, hasHour, options) {
  const { label, god, stem, monthGod, elements, strength } = sortKeys(keys);
  return [
    label.length > 0 && labelLayer(label, hasHour, options),
    god.length > 0 && godLayer(god, hasHour),
    elements.length > 0 && elementLayer(elements, hasHour),
    strength.length > 0 && strengthLayer(strength),
    stem.length + monthGod.length > 0 && dayMonthLayer(stem, monthGod, hasHour),
  ].filter(Boolean);
}

/** 사주마다 이 말들 가운데 몇 개를 듣는지. 말이 하나면 듣는 사주가 1, 아니면 0. */
export function overlapField(keys, { hasHour, criteria }) {
  const layers = layersFor(keys, hasHour, { pairs: criteria.pairs, base: criteria.base });
  const field = new Uint8Array(hasHour ? SIDE * SIDE : SIDE * CYCLE);
  layers.forEach((layer) => { for (let i = 0; i < field.length; i += 1) field[i] += layer(i); });
  return field;
}

/** 사주마다 0 좋은 말과 안 좋은 말을 다 들음, 1 좋은 말만, 2 안 좋은 말만, 3 아무것도 없음. */
export const mixtureField = memoize(({ hasHour, criteria }) => {
  const { low } = labelTable(hasHour, { pairs: criteria.pairs, base: criteria.base });
  const [good, bad] = ['good', 'bad'].map((tone) => lowMask(labelsInScope(criteria.scope).filter((item) => item.tone === tone).map((item) => item.name)));
  return Uint8Array.from(low, (bits) => ((bits & good) !== 0 ? 0 : 2) + ((bits & bad) !== 0 ? 0 : 1));
});

const RARE = 0.005;

/** 색의 양 끝으로 삼을 값. 양쪽 0.5%씩의 드문 값은 끝 색으로 몰아넣는다. */
export function toneRange(field) {
  const counts = new Array(256).fill(0);
  field.forEach((value) => { counts[value] += 1; });
  const rare = field.length * RARE;
  const edge = (values) => {
    let seen = 0;
    return values.find((value) => { seen += counts[value]; return seen > rare; });
  };
  const values = counts.map((_, value) => value);
  const low = edge(values);
  return { low, high: Math.max(edge([...values].reverse()), low + 1) };
}
