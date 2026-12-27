// 전수 집계: 가능한 사주를 하나도 빼지 않고 세어, 풀이 문장마다 몇 개의 사주가 듣는지 답한다.
import { BRANCH_MAIN_STEM, ELEMENTS, STEMS, branchOf, stemOf } from './constants.js';
import { chartCount, eachChart } from './enumerate.js';
import { LABELS, labelsInScope } from './labels.js';
import { elementCount, elementTable, godTable, highMask, labelTable, lowMask, memoize, popcount, strengthTable, verdictsOf } from './masks.js';
import { THEMES } from './meanings/themes.js';
import { TEN_GODS, tenGodIndex } from './ten-gods.js';

export const MANY = 3;
const VERDICTS = [-1, 0, 1];

const countLabels = memoize((hasHour, options) => {
  const { low, high } = labelTable(hasHour, options);
  const counts = new Array(LABELS.length).fill(0);
  for (let i = 0; i < low.length; i += 1) {
    for (let bits = low[i]; bits !== 0; bits &= bits - 1) counts[31 - Math.clz32(bits & -bits)] += 1;
    if (high[i]) counts[32] += 1;
  }
  return LABELS.map((item, i) => [`label:${item.name}`, counts[i]]);
});

const countThemes = memoize((hasHour, options) => {
  const { low, high } = labelTable(hasHour, options);
  return THEMES.map((theme) => {
    const [lowBits, highBits] = [lowMask(theme.labels), highMask(theme.labels)];
    let count = 0;
    for (let i = 0; i < low.length; i += 1) if ((low[i] & lowBits) !== 0 || (high[i] & highBits) !== 0) count += 1;
    return { ...theme, count };
  });
});

const countMixture = memoize((hasHour, options, scope) => {
  const { low } = labelTable(hasHour, options);
  const namesOf = (tone) => labelsInScope(scope).filter((item) => item.tone === tone).map((item) => item.name);
  const [goodNames, badNames] = [namesOf('good'), namesOf('bad')];
  const [goodBits, badBits] = [lowMask(goodNames), lowMask(badNames)];
  const good = new Array(goodNames.length + 1).fill(0);
  const bad = new Array(badNames.length + 1).fill(0);
  const kinds = [0, 0, 0, 0];
  for (let i = 0; i < low.length; i += 1) {
    const [g, b] = [popcount(low[i] & goodBits), popcount(low[i] & badBits)];
    good[g] += 1;
    bad[b] += 1;
    kinds[(g > 0 ? 0 : 2) + (b > 0 ? 0 : 1)] += 1;
  }
  return { good, bad, mixture: { both: kinds[0], goodOnly: kinds[1], badOnly: kinds[2], neither: kinds[3] } };
});

const countStems = memoize((hasHour) => {
  const stems = new Array(10).fill(0);
  const monthGods = new Array(10).fill(0);
  eachChart(hasHour, (_, year, month, day) => {
    stems[stemOf(day)] += 1;
    monthGods[tenGodIndex(stemOf(day), BRANCH_MAIN_STEM[branchOf(month)])] += 1;
  });
  return [...STEMS.map((_, i) => [`stem:${i}`, stems[i]]), ...TEN_GODS.map((name, i) => [`monthGod:${name}`, monthGods[i]])];
});

const countGods = memoize((hasHour) => {
  const counts = new Array(10).fill(0);
  godTable(hasHour).forEach((mask) => { for (let i = 0; i < 10; i += 1) counts[i] += (mask >> i) & 1; });
  return TEN_GODS.map((name, i) => [`god:${name}`, counts[i]]);
});

const countElements = memoize((hasHour) => {
  const none = [0, 0, 0, 0, 0];
  const many = [0, 0, 0, 0, 0];
  let complete = 0;
  elementTable(hasHour).forEach((code) => {
    let kinds = 0;
    for (let e = 0; e < 5; e += 1) {
      const count = elementCount(code, e);
      if (count === 0) none[e] += 1;
      else kinds += 1;
      if (count >= MANY) many[e] += 1;
    }
    if (kinds === 5) complete += 1;
  });
  return [...ELEMENTS.flatMap((_, e) => [[`elements:none:${e}`, none[e]], [`elements:many:${e}`, many[e]]]), ['elements:complete', complete]];
});

const countStrength = memoize(() => {
  const histogram = new Array(27).fill(0);
  strengthTable().forEach((code) => { histogram[code] += 1; });
  const sumWhere = (test) => histogram.reduce((sum, count, code) => (test(verdictsOf(code)) ? sum + count : sum), 0);
  return {
    split: sumWhere((v) => v.some((x) => x !== v[0])),
    opposite: sumWhere((v) => v.includes(1) && v.includes(-1)),
    entries: VERDICTS.map((verdict) => [`strength:${verdict}`, sumWhere((v) => v.includes(verdict))]),
  };
});

/** 전수 집계 결과. count/share는 풀이 문장의 열쇠로 사주 수와 비율을 답한다. */
export function runCensus({ hasHour, criteria }) {
  const options = { pairs: criteria.pairs, base: criteria.base };
  const total = chartCount(hasHour);
  const strength = hasHour ? countStrength() : null;
  const counts = new Map([
    ...countLabels(hasHour, options), ...countStems(hasHour), ...countGods(hasHour), ...countElements(hasHour), ...(strength?.entries ?? []),
  ]);
  const count = (key) => {
    if (!counts.has(key)) throw new RangeError(`세지 않은 항목: ${key}`);
    return counts.get(key);
  };
  return { total, ...countMixture(hasHour, options, criteria.scope), themes: countThemes(hasHour, options), strength, count, share: (key) => count(key) / total };
}
