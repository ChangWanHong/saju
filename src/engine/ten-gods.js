// 일간을 '나'로 놓고 나머지 글자와의 관계(십성)를 정한다.
import { BRANCH_ELEMENT, BRANCH_MAIN_STEM, DAY, STEM_ELEMENT, branchOf, mod, stemOf } from './constants.js';

/** 나에게서 본 다섯 관계. 순서는 (상대 오행 - 내 오행)을 5로 나눈 나머지. */
export const GROUPS = Object.freeze([
  { name: '비겁', relation: '나와 같은 오행', same: '비견', other: '겁재' },
  { name: '식상', relation: '내가 낳는 오행', same: '식신', other: '상관' },
  { name: '재성', relation: '내가 이기는 오행', same: '편재', other: '정재' },
  { name: '관성', relation: '나를 이기는 오행', same: '편관', other: '정관' },
  { name: '인성', relation: '나를 낳는 오행', same: '편인', other: '정인' },
]);

/** 십성 열 개. 번호 = 관계 x 2 + (음양이 다르면 1) */
export const TEN_GODS = Object.freeze(GROUPS.flatMap((group) => [group.same, group.other]));

export const isYang = (stem) => stem % 2 === 0;
export const groupIndex = (dayStem, element) => mod(element - STEM_ELEMENT[dayStem], 5);
export const tenGodIndex = (dayStem, stem) => groupIndex(dayStem, STEM_ELEMENT[stem]) * 2 + (isYang(dayStem) === isYang(stem) ? 0 : 1);

/** 기둥 하나에서 나오는 십성 번호들. 일간 자신은 뺀다. */
export function pillarGods(dayStem, position, ganji) {
  const branchGod = { char: `b${position}`, element: BRANCH_ELEMENT[branchOf(ganji)], stem: BRANCH_MAIN_STEM[branchOf(ganji)] };
  const stemGod = { char: `s${position}`, element: STEM_ELEMENT[stemOf(ganji)], stem: stemOf(ganji) };
  return (position === DAY ? [branchGod] : [stemGod, branchGod]).map((item) => {
    const index = tenGodIndex(dayStem, item.stem);
    return { char: item.char, element: item.element, yang: isYang(item.stem), index, name: TEN_GODS[index], group: Math.floor(index / 2) };
  });
}

/** 일간을 뺀 글자마다의 십성. 시주가 없으면 다섯 개. */
export function tenGodsOf(pillars) {
  const dayStem = stemOf(pillars[DAY]);
  return pillars.flatMap((ganji, position) => (ganji === null ? [] : pillarGods(dayStem, position, ganji)));
}

/** 목화토금수 개수. */
export function elementCounts(pillars) {
  const elements = pillars.filter((ganji) => ganji !== null).flatMap((ganji) => [STEM_ELEMENT[stemOf(ganji)], BRANCH_ELEMENT[branchOf(ganji)]]);
  return [0, 1, 2, 3, 4].map((element) => elements.filter((e) => e === element).length);
}

/** 그 오행인 글자들의 자리. */
export function charsOfElement(pillars, element) {
  return pillars.flatMap((ganji, position) => (ganji === null ? [] : [
    ...(STEM_ELEMENT[stemOf(ganji)] === element ? [`s${position}`] : []),
    ...(BRANCH_ELEMENT[branchOf(ganji)] === element ? [`b${position}`] : []),
  ]));
}
