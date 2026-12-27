// 신살이 왜 붙었는지 말한다. 같은 규칙에 걸린 자리는 한 문장으로 묶는다.
import { BRANCHES_HANJA, DAY, MONTH, PILLARS, STEMS_HANJA, branchOf, ganjiHanja, ganjiName, mod, stemOf } from './constants.js';
import { DAY_STEM_TABLES, MONTH_TABLES, PILLAR_TABLES, TRINES, TWELVE_TABLES } from './label-tables.js';
import { branchText, charText, joinWords, josa, listChars, stemText } from './wording.js';

const COUNT_WORDS = { 4: '네', 7: '일곱' };
const POSITION_ORDER = ['s0', 'b0', 's1', 'b1', 's2', 'b2', 's3', 'b3'];

const unique = (values) => [...new Set(values)];
const inOrder = (chars) => unique(chars).sort((a, b) => POSITION_ORDER.indexOf(a) - POSITION_ORDER.indexOf(b));
const hanjaText = (hanja) => {
  const stem = STEMS_HANJA.indexOf(hanja);
  return stem >= 0 ? stemText(stem) : branchText(BRANCHES_HANJA.indexOf(hanja));
};
const targetsText = (cell) => josa([...cell].map(hanjaText).join('·'), '을', '를');

/** '신(申)은 월지와 시지, 해(亥)는 연지와 일지에 있다.' */
function whereText(pillars, chars, letters = unique(inOrder(chars).map((char) => charText(pillars, char)))) {
  const places = letters.map((letter) => `${josa(letter, '은', '는')} ${listChars(inOrder(chars).filter((char) => charText(pillars, char) === letter))}`);
  return `${places.join(', ')}에 있다.`;
}

function byDayStem(item, pillars, matches) {
  const stem = stemOf(pillars[DAY]);
  const rule = `일간이 ${josa(stemText(stem), '이면', '면')} ${targetsText(DAY_STEM_TABLES[item.name][stem])} 찾는다.`;
  return [`${rule} ${whereText(pillars, matches.map(({ chars }) => chars[1]))}`];
}

function byMonth(item, pillars, matches) {
  const branch = branchOf(pillars[MONTH]);
  const rule = `월지가 ${josa(branchText(branch), '이면', '면')} ${targetsText(MONTH_TABLES[item.name][branch])} 찾는다.`;
  return [`${rule} ${whereText(pillars, matches.map(({ chars }) => chars.at(-1)))}`];
}

function byTwelve(item, pillars, matches) {
  const bases = unique(matches.map(({ chars }) => charText(pillars, chars[0])));
  return bases.map((letter) => {
    const own = matches.filter(({ chars }) => charText(pillars, chars[0]) === letter);
    const group = branchOf(pillars[Number(own[0].chars[0][1])]) % 4;
    const members = [...TRINES[group]].map(hanjaText).join('·');
    const target = hanjaText(TWELVE_TABLES[item.name][group]);
    const [base, places] = [0, 1].map((i) => listChars(inOrder(own.map(({ chars }) => chars[i]))));
    return `${base} ${josa(letter, '은', '는')} ${members} 묶음이라 ${josa(target, '을', '를')} 찾는다. ${josa(target, '은', '는')} ${places}에 있다.`;
  });
}

/** 삼합·반합: 한 묶음의 세 지지가 다 걸리면 삼합, 둘이면 반합. */
function byTrine(pillars, matches) {
  const groupOf = ({ chars }) => branchOf(pillars[Number(chars[0][1])]) % 4;
  return unique(matches.map(groupOf)).map((group) => {
    const chars = matches.filter((match) => groupOf(match) === group).flatMap((match) => match.chars);
    const found = new Set(chars.map((char) => charText(pillars, char)));
    const letters = [...TRINES[group]].map(hanjaText).filter((letter) => found.has(letter));
    const what = letters.length === 3 ? `${josa(letters.join('·'), '이', '가')} 모두 있어 삼합이다.` : `${josa(joinWords(letters), '은', '는')} 반합이다.`;
    return `${what} ${whereText(pillars, chars, letters)}`;
  });
}

function byPair(item, pillars, matches) {
  if (item.name === '삼합·반합') return byTrine(pillars, matches);
  const pairOf = ({ chars }) => chars.map((char) => branchOf(pillars[Number(char[1])])).sort((a, b) => a - b).join('-');
  return unique(matches.map(pairOf)).map((key) => {
    const [a, b] = key.split('-').map(Number).map(branchText);
    const pair = a === b ? `${a}끼리는` : josa(joinWords([a, b]), '은', '는');
    const chars = matches.filter((match) => pairOf(match) === key).flatMap((match) => match.chars);
    return `${pair} ${josa(item.name, '이다', '다')}. ${whereText(pillars, chars, unique([a, b]))}`;
  });
}

function byVoid(_, pillars, matches) {
  const day = pillars[DAY];
  const start = day - stemOf(day);
  const empty = [10, 11].map((step) => branchText(mod(start + step, 12))).join('·');
  const rule = `${ganjiName(day)} 일주는 ${ganjiName(start)}부터 ${ganjiName(start + 9)}까지 열흘에 든다. 이 열흘에 없는 지지는 ${josa(empty, '이다', '다')}.`;
  return [`${rule} ${whereText(pillars, matches.map(({ chars }) => chars.at(-1)))}`];
}

function byPillar(item, pillars, matches) {
  const size = COUNT_WORDS[PILLAR_TABLES[item.name].length];
  const positions = matches.map(({ chars }) => Number(chars[0][1]));
  return unique(positions.map((p) => pillars[p])).map((ganji) => {
    const names = joinWords(positions.filter((p) => pillars[p] === ganji).map((p) => PILLARS[p]));
    return `${josa(`${ganjiName(ganji)}(${ganjiHanja(ganji)})`, '은', '는')} ${josa(item.name, '으로', '로')} 치는 ${size} 기둥 중 하나다. ${names}에 있다.`;
  });
}

const EXPLAINERS = { dayStem: byDayStem, month: byMonth, twelve: byTwelve, pair: byPair, void: byVoid, tiger: byPillar, dayPillar: byPillar };

/** 판정 결과(findMatches)를 설명 문장들로. 걸린 데가 없으면 빈 배열. */
export const explainLabel = (item, pillars, matches) => (matches.length === 0 ? [] : EXPLAINERS[item.kind](item, pillars, matches));
