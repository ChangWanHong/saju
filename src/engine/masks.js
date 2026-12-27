// 전수표를 한 번만 만들어 두고 나눠 쓰는 곳. 비율을 세는 집계와 그림을 그리는 지도가 같은 표를 본다.
import { elementCodes, godMasks, labelMasks, strengthCodes } from './enumerate.js';
import { LABELS } from './labels.js';

const LOW_BITS = 32;

export function memoize(compute) {
  const saved = new Map();
  return (...args) => {
    const key = JSON.stringify(args);
    if (!saved.has(key)) saved.set(key, compute(...args));
    return saved.get(key);
  };
}

/** 사주마다 붙는 신살. {low: 0~31번, high: 32번} */
export const labelTable = memoize((hasHour, options) => labelMasks(hasHour, options));
/** 사주마다 들어 있는 십성 비트. */
export const godTable = memoize((hasHour) => godMasks(hasHour));
/** 사주마다 오행 개수를 4비트씩. */
export const elementTable = memoize((hasHour) => elementCodes(hasHour));
/** 사주마다 세 강약 공식의 답을 0~26으로. */
export const strengthTable = memoize(() => strengthCodes());

export const verdictsOf = (code) => [Math.floor(code / 9) - 1, (Math.floor(code / 3) % 3) - 1, (code % 3) - 1];

function bitOf(name) {
  const index = LABELS.findIndex((item) => item.name === name);
  if (index < 0) throw new RangeError(`모르는 신살: ${name}`);
  return index;
}

const gather = (names, from) => names.map(bitOf).filter((i) => i >= from && i < from + LOW_BITS).reduce((bits, i) => bits | (1 << (i - from)), 0);
export const lowMask = (names) => gather(names, 0);
export const highMask = (names) => gather(names, LOW_BITS);

/** 켜진 비트의 수. */
export function popcount(value) {
  const pairs = value - ((value >>> 1) & 0x55555555);
  const nibbles = (pairs & 0x33333333) + ((pairs >>> 2) & 0x33333333);
  return Math.imul((nibbles + (nibbles >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

export const elementCount = (code, element) => (code >> (element * 4)) & 15;
