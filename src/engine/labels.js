// 신살 판정. 모든 규칙은 기둥 하나나 두 개만 보므로, 한 사람 풀이와 전수 집계가 같은 함수를 쓴다.
import {
  BRANCHES, BRANCHES_HANJA, DAY, MONTH, STEMS, STEMS_HANJA, YEAR, branchOf, ganjiIndex, mod, stemOf,
} from './constants.js';
import { DAY_STEM_TABLES, MONTH_TABLES, PAIR_TABLES, PILLAR_TABLES, TRINES, TWELVE_TABLES } from './label-tables.js';

const branchIndexes = (text) => [...text].map((c) => BRANCHES_HANJA.indexOf(c)).filter((i) => i >= 0);
const toHangul = (hanja) => STEMS[STEMS_HANJA.indexOf(hanja)] ?? BRANCHES[BRANCHES_HANJA.indexOf(hanja)];
const spread = (text) => [...text].map(toHangul).join('·');

// 아래 make 함수들은 (앞 기둥, 뒤 기둥, 기준) => 근거 글자 배열 또는 null 인 규칙을 만든다.
// 기둥은 {position, stem, branch}. 앞뒤가 같은 기둥일 때도 불린다.

function dayStemRule(table) {
  const targets = table.map(branchIndexes);
  return (from, to) => (from.position === DAY && targets[from.stem].includes(to.branch) ? [`s${DAY}`, `b${to.position}`] : null);
}

function monthRule(table) {
  const stems = table.map((c) => STEMS_HANJA.indexOf(c));
  const branches = table.map((c) => BRANCHES_HANJA.indexOf(c));
  return (from, to) => {
    if (from.position !== MONTH) return null;
    if (stems[from.branch] === to.stem) return [`b${MONTH}`, `s${to.position}`];
    if (branches[from.branch] !== to.branch) return null;
    return from.position === to.position ? [`b${MONTH}`] : [`b${MONTH}`, `b${to.position}`];
  };
}

function twelveRule(table) {
  const targets = table.map((c) => BRANCHES_HANJA.indexOf(c));
  return (from, to, { base }) => {
    const isBase = from.position === YEAR || (from.position === DAY && base === 'both');
    return isBase && from.position !== to.position && targets[from.branch % 4] === to.branch ? [`b${from.position}`, `b${to.position}`] : null;
  };
}

function pairRule(pairs) {
  const matrix = Array.from({ length: 12 }, (_, i) => Array.from({ length: 12 }, (_unused, j) => pairs.some((pair) => {
    const [a, b] = branchIndexes(pair);
    return (a === i && b === j) || (a === j && b === i);
  })));
  return (from, to, { pairs: range }) => {
    const distance = to.position - from.position;
    const inRange = range === 'adjacent' ? distance === 1 : distance > 0;
    return inRange && matrix[from.branch][to.branch] ? [`b${from.position}`, `b${to.position}`] : null;
  };
}

function pillarRule(names, isAllowed) {
  const ganjis = names.map((name) => ganjiIndex([...name].map(toHangul).join('')));
  return (from, to, options) => (from.position === to.position && isAllowed(from.position, options)
    && ganjis.some((g) => stemOf(g) === from.stem && branchOf(g) === from.branch) ? [`s${from.position}`, `b${from.position}`] : null);
}

/** 공망: 일주가 속한 열흘에서 짝을 못 얻은 두 지지가 다른 기둥에 있는가. */
function voidRule(from, to) {
  if (from.position !== DAY || to.position === DAY) return null;
  return mod(to.branch - (from.branch - from.stem), 12) >= 10 ? [`s${DAY}`, `b${DAY}`, `b${to.position}`] : null;
}

const KINDS = {
  dayStem: (name) => dayStemRule(DAY_STEM_TABLES[name]),
  month: (name) => monthRule(MONTH_TABLES[name]),
  twelve: (name) => twelveRule(TWELVE_TABLES[name]),
  pair: (name) => pairRule(PAIR_TABLES[name]),
  tiger: (name) => pillarRule(PILLAR_TABLES[name], (position, { base }) => base === 'both' || position === DAY),
  dayPillar: (name) => pillarRule(PILLAR_TABLES[name], (position) => position === DAY),
  void: () => voidRule,
};

const label = (name, tone, kind, famous = false) => Object.freeze({ name, tone, kind, famous, match: KINDS[kind](name) });

/** 순서를 바꾸면 전수표의 비트 위치가 달라진다. 0~12 좋은 말, 13~28 안 좋은 말, 29~32 양쪽. */
export const LABELS = Object.freeze([
  label('천을귀인', 'good', 'dayStem', true), label('문창귀인', 'good', 'dayStem', true), label('태극귀인', 'good', 'dayStem', true),
  label('천덕귀인', 'good', 'month', true), label('월덕귀인', 'good', 'month', true), label('육합', 'good', 'pair', true), label('삼합·반합', 'good', 'pair', true),
  label('학당귀인', 'good', 'dayStem'), label('건록', 'good', 'dayStem'), label('금여', 'good', 'dayStem'), label('암록', 'good', 'dayStem'),
  label('장성살', 'good', 'twelve'), label('반안살', 'good', 'twelve'),
  label('충', 'bad', 'pair', true), label('형', 'bad', 'pair', true), label('원진', 'bad', 'pair', true), label('공망', 'bad', 'void', true),
  label('백호살', 'bad', 'tiger', true), label('괴강살', 'bad', 'dayPillar', true), label('양인살', 'bad', 'dayStem', true),
  label('파', 'bad', 'pair'), label('해', 'bad', 'pair'), label('귀문', 'bad', 'pair'), label('겁살', 'bad', 'twelve'), label('재살', 'bad', 'twelve'),
  label('천살', 'bad', 'twelve'), label('월살', 'bad', 'twelve'), label('망신살', 'bad', 'twelve'), label('육해살', 'bad', 'twelve'),
  label('역마살', 'both', 'twelve', true), label('도화살', 'both', 'twelve', true), label('화개살', 'both', 'twelve', true), label('홍염살', 'both', 'dayStem'),
]);

/** 풀이에 나오는 신살. narrow면 유명한 것만. */
export const labelsShown = (scope) => LABELS.filter((item) => scope === 'broad' || item.famous);
/** 그중 좋은 말/안 좋은 말로 세는 신살. 양쪽으로 풀이하는 것은 세지 않는다. */
export const labelsInScope = (scope) => labelsShown(scope).filter((item) => item.tone !== 'both');

const slotsOf = (pillars) => pillars.flatMap((ganji, position) => (ganji === null ? [] : [{ position, stem: stemOf(ganji), branch: branchOf(ganji) }]));

/** 이 사주에서 신살이 붙은 자리들. [{chars: ['s2', 'b0']}, …] */
export function findMatches(item, pillars, options) {
  const slots = slotsOf(pillars);
  return slots.flatMap((from) => slots.map((to) => item.match(from, to, options)).filter(Boolean).map((chars) => ({ chars })));
}

/** 목록에서 이 사주에 붙은 신살만. */
export const attachedLabels = (labels, pillars, options) => labels.filter((item) => findMatches(item, pillars, options).length > 0);

const pillarTable = (name) => ({ title: '해당하는 간지', rows: PILLAR_TABLES[name].map((pair) => ({ when: [...pair].map(toHangul).join('') })) });

const TABLE_BUILDERS = Object.freeze({
  dayStem: (name) => ({ title: '일간마다 찾는 지지', rows: DAY_STEM_TABLES[name].map((cell, i) => ({ when: STEMS[i], then: cell === '-' ? '없음' : spread(cell) })) }),
  month: (name) => ({ title: '월지마다 찾는 글자', rows: MONTH_TABLES[name].map((cell, i) => ({ when: BRANCHES[i], then: `${toHangul(cell)}(${cell})` })) }),
  twelve: (name) => ({ title: '기준 지지마다 찾는 지지', rows: TWELVE_TABLES[name].map((cell, i) => ({ when: spread(TRINES[i]), then: toHangul(cell) })) }),
  pair: (name) => ({ title: '짝을 이루는 두 지지', rows: PAIR_TABLES[name].map((pair) => ({ when: spread(pair) })) }),
  tiger: pillarTable,
  dayPillar: pillarTable,
  void: () => ({
    title: '일주가 속한 열흘과 거기서 비는 지지',
    rows: [0, 10, 20, 30, 40, 50].map((start) => ({ when: `${STEMS[0]}${BRANCHES[start % 12]}~${STEMS[9]}${BRANCHES[(start + 9) % 12]}`, then: `${BRANCHES[(start + 10) % 12]}·${BRANCHES[(start + 11) % 12]}` })),
  }),
});

/** 화면에 그대로 보여줄 조견표. 짝이나 간지 하나로 끝나는 표는 then이 없다. */
export const ruleTable = (item) => TABLE_BUILDERS[item.kind](item.name);

/** 짝을 찾는 표에서 실제로 맞은 줄. 두 글자의 앞뒤는 따지지 않는다. */
function matchedRows(rows, item, pillars, options) {
  const written = findMatches(item, pillars, options).map(({ chars }) => chars.map((char) => {
    const ganji = pillars[Number(char[1])];
    return char[0] === 's' ? STEMS_HANJA[stemOf(ganji)] : BRANCHES_HANJA[branchOf(ganji)];
  }));
  return rows.flatMap((text, i) => (written.some(([a, b]) => text === a + b || text === b + a) ? [i] : []));
}

const pillarRows = (item, pillars, options) => matchedRows(PILLAR_TABLES[item.name], item, pillars, options);

const ROW_FINDERS = Object.freeze({
  dayStem: (_, pillars) => [stemOf(pillars[DAY])],
  month: (_, pillars) => [branchOf(pillars[MONTH])],
  twelve: (_, pillars, { base }) => (base === 'both' ? [YEAR, DAY] : [YEAR]).map((position) => branchOf(pillars[position]) % TRINES.length),
  void: (_, pillars) => [Math.floor(pillars[DAY] / STEMS.length)],
  pair: (item, pillars, options) => matchedRows(PAIR_TABLES[item.name], item, pillars, options),
  tiger: pillarRows,
  dayPillar: pillarRows,
});

/** 조견표에서 이 사주가 보게 되는 줄의 순번. 짝을 찾는 표는 맞은 줄만. */
export const rowsInUse = (item, pillars, options) => [...new Set(ROW_FINDERS[item.kind](item, pillars, options))].sort((a, b) => a - b);
