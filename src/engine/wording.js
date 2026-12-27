// 글자, 자리, 비율을 한국어 문장에 넣을 모양으로 바꾼다.
import { BRANCHES, BRANCHES_HANJA, STEMS, STEMS_HANJA, branchOf, ganjiName, mod, stemOf } from './constants.js';

const HANGUL_FIRST = 0xac00;
const HANGUL_LAST = 0xd7a3;
const RIEUL = 8;
const CHAR_NAMES = Object.freeze({
  s0: '연간', b0: '연지', s1: '월간', b1: '월지', s2: '일간', b2: '일지', s3: '시주 천간', b3: '시지',
});

const finalConsonant = (word) => {
  const last = [...word.replace(/\([^)]*\)$/, '')].findLast((c) => c.charCodeAt(0) >= HANGUL_FIRST && c.charCodeAt(0) <= HANGUL_LAST);
  return last ? (last.charCodeAt(0) - HANGUL_FIRST) % 28 : 0;
};

/** 받침에 맞는 조사를 붙인다. josa('신(辛)', '이', '가') → '신(辛)이' */
export function josa(word, withFinal, withoutFinal) {
  const final = finalConsonant(word);
  const useFinal = final !== 0 && !(withFinal.startsWith('으로') && final === RIEUL);
  return word + (useFinal ? withFinal : withoutFinal);
}

export const stemText = (stem) => `${STEMS[stem]}(${STEMS_HANJA[stem]})`;
export const branchText = (branch) => `${BRANCHES[branch]}(${BRANCHES_HANJA[branch]})`;

/** 's2' → '일간' */
export const charName = (char) => CHAR_NAMES[char];

/** 그 자리의 글자. '정(丁)' */
export function charText(pillars, char) {
  const ganji = pillars[Number(char[1])];
  return char[0] === 's' ? stemText(stemOf(ganji)) : branchText(branchOf(ganji));
}

export const charLabel = (pillars, char) => `${charName(char)} ${charText(pillars, char)}`;

/** 낱말을 '가, 나와 다'로 잇는다. */
export function joinWords(words) {
  if (words.length < 2) return words.join('');
  const front = words.slice(0, -1).join(', ');
  return `${josa(front, '과', '와')} ${words.at(-1)}`;
}

export const listChars = (chars) => joinWords(chars.map(charName));

/** '을해 갑신 정해 무신'. 모르는 기둥은 뺀다. */
export const namesOf = (pillars) => pillars.filter((ganji) => ganji !== null).map(ganjiName).join(' ');

/** 0~1 비율을 읽기 좋은 백분율로. */
export function percentText(share) {
  const percent = share * 100;
  if (percent === 0 || percent === 100) return `${percent}%`;
  const digits = percent < 0.1 || percent > 99.9 ? 2 : 1;
  return `${percent.toFixed(digits)}%`;
}

/** 비율을 사람 수로. '100명 중 46명' */
export function peopleText(share) {
  const inHundred = Math.round(share * 100);
  return inHundred > 0 ? `100명 중 ${inHundred}명` : `1,000명 중 ${Math.max(1, Math.round(share * 1000))}명`;
}

/** 소수 둘째 자리 아래는 버린다. 반올림하면 '5.50'이라 적고 5라고 답하는 일이 생긴다. */
export const cutText = (value) => (Math.floor(value * 100 + 1e-9) / 100).toFixed(2);

const twoDigits = (value) => String(value).padStart(2, '0');

/** 자정부터 지난 분을 '01:30'으로. */
export function clockText(minutes) {
  const inDay = mod(minutes, 1440);
  return `${twoDigits(Math.floor(inDay / 60))}:${twoDigits(inDay % 60)}`;
}
