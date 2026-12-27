// 태어난 시각을 모를 때: 열두 시를 하나씩 다 넣어 보고 답이 어떻게 갈리는지 센다.
import { DAY, stemOf } from './constants.js';
import { hourGanji } from './first-stems.js';
import { FORMULAS, judgeStrength } from './strength.js';
import { elementCounts } from './ten-gods.js';

export const HOURS = 12;

/** 시주가 빈 사주에 열두 시를 하나씩 채운 사주 열두 개. */
export const fillHours = (pillars) => Array.from({ length: HOURS }, (_, hour) => [...pillars.slice(0, 3), hourGanji(stemOf(pillars[DAY]), hour)]);

/** 공식마다 신강, 중화, 신약이 몇 번씩 나오는지. */
export function strengthByHour(pillars) {
  const judged = fillHours(pillars).map(judgeStrength);
  return FORMULAS.map(({ id, name }, i) => {
    const count = (verdict) => judged.filter((results) => results[i].verdict === verdict).length;
    return { id, name, strong: count(1), balanced: count(0), weak: count(-1) };
  });
}

/** 여섯 글자에 없는 오행이 열두 번 가운데 몇 번 끝까지 없는지. */
export function missingByHour(pillars) {
  const filled = fillHours(pillars).map(elementCounts);
  return elementCounts(pillars).flatMap((count, element) => (count > 0 ? [] : [{ element, still: filled.filter((counts) => counts[element] === 0).length }]));
}
