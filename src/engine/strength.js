// 신강/신약 판정. 공개된 서로 다른 세 공식을 그대로 옮겨 나란히 돌린다. 답: 1 신강, 0 중화, -1 신약
import {
  BRANCH_ELEMENT, DAY, ELEMENTS, MONTH, STEM_ELEMENT, branchOf, stemOf,
} from './constants.js';
import { groupIndex } from './ten-gods.js';

const STEM_POINTS = 10;
const BRANCH_POINTS = [10, 30, 15, 15];
export const FULL_SCORE = 110;
const CROWD_NEEDED = 3;
/** 지장간에 든 오행 (자~해) */
export const HIDDEN_ELEMENTS = Object.freeze(['수', '수금토', '토화목', '목', '목수토', '토금화', '화토', '화목토', '토수금', '금', '금화토', '토목수']);

/** 내 편: 나와 같은 오행(비겁)이거나 나를 낳는 오행(인성). */
const isAlly = (dayStem, element) => [0, 4].includes(groupIndex(dayStem, element));

/** 기둥 하나가 판정에 보태는 사실. 기둥끼리 더하기만 하면 전체 사실이 된다. */
export function pillarFacts(dayStem, position, ganji) {
  const stemAlly = isAlly(dayStem, STEM_ELEMENT[stemOf(ganji)]);
  const branchAlly = isAlly(dayStem, BRANCH_ELEMENT[branchOf(ganji)]);
  const rooted = HIDDEN_ELEMENTS[branchOf(ganji)].includes(ELEMENTS[STEM_ELEMENT[dayStem]]);
  const isDay = position === DAY;
  const isMonth = position === MONTH;
  return {
    points: (stemAlly ? STEM_POINTS : 0) + (branchAlly ? BRANCH_POINTS[position] : 0),
    crowd: (stemAlly && !isDay ? 1 : 0) + (branchAlly && !isDay && !isMonth ? 1 : 0),
    season: isMonth && branchAlly ? 1 : 0,
    ground: isDay && branchAlly ? 1 : 0,
    deepGround: isDay && (branchAlly || rooted) ? 1 : 0,
  };
}

const FACT_NAMES = ['points', 'crowd', 'season', 'ground', 'deepGround'];
const addFacts = (list) => Object.fromEntries(FACT_NAMES.map((name) => [name, list.reduce((sum, facts) => sum + facts[name], 0)]));

const byScore = ({ points, season }) => (points * 2 === FULL_SCORE ? (season ? 1 : -1) : Math.sign(points * 2 - FULL_SCORE));
const byTwo = ({ season, deepGround, crowd }) => (season + deepGround + (crowd >= CROWD_NEEDED ? 1 : 0) >= 2 ? 1 : -1);
const bySteps = ({ season, ground, crowd }) => {
  const helpers = ground + (crowd >= CROWD_NEEDED ? 1 : 0);
  if (season) return helpers >= 1 ? 1 : 0;
  return helpers === 2 ? 0 : -1;
};

const scoreLines = (pillars, dayStem) => [0, 1, 2, 3].flatMap((position) => {
  const ganji = pillars[position];
  return [
    { char: `s${position}`, points: STEM_POINTS, met: isAlly(dayStem, STEM_ELEMENT[stemOf(ganji)]) },
    { char: `b${position}`, points: BRANCH_POINTS[position], met: isAlly(dayStem, BRANCH_ELEMENT[branchOf(ganji)]) },
  ];
});

const CROWD_CHARS = ['s0', 'b0', 's1', 's3', 'b3'];
const threeLines = (facts, pillars, dayStem, groundName) => {
  const allies = scoreLines(pillars, dayStem).filter((line) => line.met && CROWD_CHARS.includes(line.char)).map((line) => line.char);
  return [
    { id: 'season', chars: [`b${MONTH}`], met: facts.season === 1 },
    { id: groundName, chars: [`b${DAY}`], met: facts[groundName] === 1 },
    { id: 'crowd', chars: allies, count: facts.crowd, met: facts.crowd >= CROWD_NEEDED },
  ];
};

/** 공개된 강약 공식 셋. 출처는 통계 화면의 '참고'에 적혀 있다(index.html). */
export const FORMULAS = Object.freeze([
  { id: 'score', name: '점수제', judge: byScore, lines: (_, pillars, dayStem) => scoreLines(pillars, dayStem) },
  { id: 'two', name: '셋 중 둘', judge: byTwo, lines: (facts, pillars, dayStem) => threeLines(facts, pillars, dayStem, 'deepGround') },
  { id: 'steps', name: '3단계 표', judge: bySteps, lines: (facts, pillars, dayStem) => threeLines(facts, pillars, dayStem, 'ground') },
]);

/** 세 공식의 채점 내역과 답. 시각을 모르면 공식이 요구하는 글자가 없어 null. */
export function judgeStrength(pillars) {
  if (pillars.includes(null)) return null;
  const dayStem = stemOf(pillars[DAY]);
  const facts = addFacts(pillars.map((ganji, position) => pillarFacts(dayStem, position, ganji)));
  return FORMULAS.map(({ id, name, judge, lines }) => ({
    id, name, verdict: judge(facts), total: facts.points, facts, lines: lines(facts, pillars, dayStem),
  }));
}
