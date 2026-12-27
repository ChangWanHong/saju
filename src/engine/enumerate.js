// 가능한 사주 전부를 훑는다: 60년 x 12월 x 60일 x 12시 = 518,400개 (시각을 모르면 43,200개)
import { BRANCH_ELEMENT, CYCLE, DAY, HOUR, MONTH, STEM_ELEMENT, YEAR, branchOf, stemOf } from './constants.js';
import { hourGanji, monthGanji } from './first-stems.js';
import { LABELS } from './labels.js';
import { FORMULAS, pillarFacts } from './strength.js';
import { pillarGods } from './ten-gods.js';

const MONTHS = 12;
const HOURS = 12;
export const chartCount = (hasHour) => CYCLE * MONTHS * CYCLE * (hasHour ? HOURS : 1);

const MONTH_TABLE = Uint8Array.from({ length: CYCLE * MONTHS }, (_, i) => monthGanji(stemOf(Math.floor(i / MONTHS)), i % MONTHS));
const HOUR_TABLE = Uint8Array.from({ length: CYCLE * HOURS }, (_, i) => hourGanji(stemOf(Math.floor(i / HOURS)), i % HOURS));

/** 전수표의 i번째 사주. */
export function chartAt(index, hasHour) {
  const hours = hasHour ? HOURS : 1;
  const hour = index % hours;
  const day = Math.floor(index / hours) % CYCLE;
  const month = Math.floor(index / (hours * CYCLE)) % MONTHS;
  const year = Math.floor(index / (hours * CYCLE * MONTHS));
  return [year, MONTH_TABLE[year * MONTHS + month], day, hasHour ? HOUR_TABLE[day * HOURS + hour] : null];
}

export function eachChart(hasHour, visit) {
  const hours = hasHour ? HOURS : 1;
  let index = 0;
  for (let year = 0; year < CYCLE; year += 1) {
    for (let m = 0; m < MONTHS; m += 1) {
      const month = MONTH_TABLE[year * MONTHS + m];
      for (let day = 0; day < CYCLE; day += 1) {
        for (let h = 0; h < hours; h += 1, index += 1) visit(index, year, month, day, HOUR_TABLE[day * HOURS + h]);
      }
    }
  }
}

const allGanji = Array.from({ length: CYCLE }, (_, i) => i);
/** (앞 기둥 간지, 뒤 기둥 간지) 3,600칸짜리 표를 미리 채운다. */
const pairTable = (Type, fill) => Type.from(allGanji.flatMap((a) => allGanji.map((b) => fill(a, b))));

/** 두 기둥 사이에서 붙는 신살을 비트로. from번째부터 32개까지. */
function labelBits(first, second, options, from) {
  return LABELS.slice(from, from + 32).reduce((bits, item, i) => {
    const hit = item.match(first, second, options) || (first !== second && item.match(second, first, options));
    return hit ? bits | (1 << i) : bits;
  }, 0) >>> 0;
}

function labelTables(positions, options, from) {
  const slot = (position, ganji) => ({ position, stem: stemOf(ganji), branch: branchOf(ganji) });
  const between = (p, q) => pairTable(Uint32Array, (a, b) => labelBits(slot(p, a), slot(q, b), options, from));
  const alone = (p) => Uint32Array.from(allGanji, (g) => { const only = slot(p, g); return labelBits(only, only, options, from); });
  return {
    single: Object.fromEntries(positions.map((p) => [p, alone(p)])),
    pair: Object.fromEntries(positions.flatMap((p) => positions.filter((q) => q > p).map((q) => [`${p}${q}`, between(p, q)]))),
  };
}

function maskArray(hasHour, options, from) {
  const { single, pair } = labelTables(hasHour ? [YEAR, MONTH, DAY, HOUR] : [YEAR, MONTH, DAY], options, from);
  const masks = new Uint32Array(chartCount(hasHour));
  eachChart(hasHour, (i, year, month, day, hour) => {
    const three = single[YEAR][year] | single[MONTH][month] | single[DAY][day]
      | pair['01'][year * CYCLE + month] | pair['02'][year * CYCLE + day] | pair['12'][month * CYCLE + day];
    masks[i] = hasHour
      ? three | single[HOUR][hour] | pair['03'][year * CYCLE + hour] | pair['13'][month * CYCLE + hour] | pair['23'][day * CYCLE + hour]
      : three;
  });
  return masks;
}

/** 사주마다 붙는 신살 33개. low는 0~31번, high는 32번. */
export const labelMasks = (hasHour, options) => ({ low: maskArray(hasHour, options, 0), high: maskArray(hasHour, options, 32) });

/** 사주마다 목화토금수 개수를 4비트씩 묶은 수. */
export function elementCodes(hasHour) {
  const codeOf = (g) => (1 << (STEM_ELEMENT[stemOf(g)] * 4)) + (1 << (BRANCH_ELEMENT[branchOf(g)] * 4));
  const table = Uint32Array.from(allGanji, codeOf);
  const codes = new Uint32Array(chartCount(hasHour));
  eachChart(hasHour, (i, year, month, day, hour) => { codes[i] = table[year] + table[month] + table[day] + (hasHour ? table[hour] : 0); });
  return codes;
}

/** 사주마다 들어 있는 십성을 비트 10개로. */
export function godMasks(hasHour) {
  const tables = [YEAR, MONTH, DAY, HOUR].map((position) => pairTable(Uint16Array, (day, other) => pillarGods(stemOf(day), position, other).reduce((bits, god) => bits | (1 << god.index), 0)));
  const masks = new Uint16Array(chartCount(hasHour));
  eachChart(hasHour, (i, year, month, day, hour) => {
    const row = day * CYCLE;
    masks[i] = tables[YEAR][row + year] | tables[MONTH][row + month] | tables[DAY][row + day] | (hasHour ? tables[HOUR][row + hour] : 0);
  });
  return masks;
}

// 강약 사실을 한 정수에 겹치지 않게 담는다: 점수 8비트, 득세 4비트, 나머지 1비트씩
const pack = ({ points, crowd, season, ground, deepGround }) => points + (crowd << 8) + (season << 12) + (ground << 13) + (deepGround << 14);
const unpack = (code) => ({ points: code & 255, crowd: (code >> 8) & 15, season: (code >> 12) & 1, ground: (code >> 13) & 1, deepGround: (code >> 14) & 1 });

/** 사주마다 세 공식의 답을 0~26으로: (첫째+1)x9 + (둘째+1)x3 + (셋째+1) */
export function strengthCodes() {
  const tables = [YEAR, MONTH, DAY, HOUR].map((position) => pairTable(Uint16Array, (day, other) => pack(pillarFacts(stemOf(day), position, other))));
  const verdicts = Uint8Array.from({ length: 1 << 15 }, (_, code) => FORMULAS.reduce((sum, formula) => sum * 3 + formula.judge(unpack(code)) + 1, 0));
  const codes = new Uint8Array(chartCount(true));
  eachChart(true, (i, year, month, day, hour) => {
    const row = day * CYCLE;
    codes[i] = verdicts[tables[YEAR][row + year] + tables[MONTH][row + month] + tables[DAY][row + day] + tables[HOUR][row + hour]];
  });
  return codes;
}
