// 1912~2050년 음력 표를 천문 계산으로 만든다. 실행: node tools/build-lunar-table.mjs
// 규칙: 합삭이 든 날이 초하루, 동지가 든 달이 11월, 동지 사이가 13달이면 중기 없는 첫 달이 윤달. 날짜는 한국 표준시(+9) 기준.
import { writeFileSync } from 'node:fs';
import { mod } from '../src/engine/constants.js';
import { julianDay } from '../src/engine/gregorian.js';
import { termTime } from '../src/engine/solar-terms.js';

const FIRST = 1912;
const LAST = 2050;
const DAY_MS = 86_400_000;
const sin = (degrees) => Math.sin((degrees * Math.PI) / 180);
const koreanDay = (utc) => Math.floor((utc + 9 * 3_600_000) / DAY_MS) + 2440588;

/** 합삭 근점 보정항 (Meeus 49장): [계수, 이심률 거듭제곱, 태양, 달, 위도 인수, 교점] */
const TERMS = [
  [-0.4072, 0, 0, 1, 0, 0], [0.17241, 1, 1, 0, 0, 0], [0.01608, 0, 0, 2, 0, 0], [0.01039, 0, 0, 0, 2, 0], [0.00739, 1, -1, 1, 0, 0],
  [-0.00514, 1, 1, 1, 0, 0], [0.00208, 2, 2, 0, 0, 0], [-0.00111, 0, 0, 1, -2, 0], [-0.00057, 0, 0, 1, 2, 0], [0.00056, 1, 1, 2, 0, 0],
  [-0.00042, 0, 0, 3, 0, 0], [0.00042, 1, 1, 0, 2, 0], [0.00038, 1, 1, 0, -2, 0], [-0.00024, 1, -1, 2, 0, 0], [-0.00017, 0, 0, 0, 0, 1],
  [-0.00007, 0, 2, 1, 0, 0], [0.00004, 0, 0, 2, -2, 0], [0.00004, 0, 3, 0, 0, 0], [0.00003, 0, 1, 1, -2, 0], [0.00003, 0, 0, 2, 2, 0],
  [-0.00003, 0, 1, 1, 2, 0], [0.00003, 0, -1, 1, 2, 0], [-0.00002, 0, -1, 1, -2, 0], [-0.00002, 0, 1, 3, 0, 0], [0.00002, 0, 0, 4, 0, 0],
];
const PLANETS = [
  [299.77, 0.107408, 325], [251.88, 0.016321, 165], [251.83, 26.651886, 164], [349.42, 36.412478, 126], [84.66, 18.206239, 110],
  [141.74, 53.303771, 62], [207.14, 2.453732, 60], [154.84, 7.30686, 56], [34.52, 27.261239, 47], [207.19, 0.121824, 42],
  [291.34, 1.844379, 40], [161.72, 24.198154, 37], [239.56, 25.513099, 35], [331.55, 3.592518, 23],
];
const deltaTSeconds = (year) => (year < 1986 ? 25 + Math.max(0, year - 1950) * 0.85 : 55 + (year - 1986) * 0.45);

function newMoon(k) {
  const t = k / 1236.85;
  const e = 1 - 0.002516 * t - 0.0000074 * t * t;
  const sun = 2.5534 + 29.1053567 * k - 0.0000014 * t * t;
  const moon = 201.5643 + 385.81693528 * k + 0.0107582 * t * t;
  const latitude = 160.7108 + 390.67050284 * k - 0.0016118 * t * t;
  const node = 124.7746 - 1.56375588 * k + 0.0020672 * t * t;
  const periodic = TERMS.reduce((sum, [c, power, s, m, f, o]) => sum + c * e ** power * sin(s * sun + m * moon + f * latitude + o * node), 0);
  const planetary = PLANETS.reduce((sum, [a, b, c]) => sum + c * 1e-6 * sin(a + b * k), 0);
  const jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * t * t + periodic + planetary;
  return (jde - 2440587.5) * DAY_MS - deltaTSeconds(2000 + k / 12.3685) * 1000;
}

/** 동지에서 다음 동지까지의 달들: {start, year, month, leap} */
function monthsFromSolstice(year, moons) {
  const first = moons.findLastIndex((day) => day <= koreanDay(termTime(year, 270)));
  const last = moons.findLastIndex((day) => day <= koreanDay(termTime(year + 1, 270)));
  const middles = Array.from({ length: 13 }, (_, i) => koreanDay(termTime(i === 0 ? year : year + 1, (270 + 30 * i) % 360)));
  const spans = moons.slice(first, last).map((start, i) => ({ start, end: moons[first + i + 1] }));
  const leapAt = spans.length === 13 ? spans.findIndex((s, i) => i > 0 && !middles.some((day) => day >= s.start && day < s.end)) : -1;
  return spans.map((span, i) => {
    const order = 11 + i - (leapAt >= 0 && i >= leapAt ? 1 : 0);
    return { start: span.start, days: span.end - span.start, year: order > 12 ? year + 1 : year, month: mod(order - 1, 12) + 1, leap: i === leapAt };
  });
}

const moons = Array.from({ length: 1800 }, (_, i) => koreanDay(newMoon(i - 1130)));
const months = Array.from({ length: LAST - FIRST + 2 }, (_, i) => monthsFromSolstice(FIRST - 1 + i, moons)).flat();
const rows = Array.from({ length: LAST - FIRST + 1 }, (_, i) => {
  const own = months.filter((m) => m.year === FIRST + i);
  const leap = own.find((m) => m.leap)?.month ?? 0;
  const bits = own.reduce((sum, m, k) => sum + (m.days === 30 ? 2 ** k : 0), 0);
  return (leap * 8192 + bits).toString(16).padStart(5, '0');
});
const firstDay = months.find((m) => m.year === FIRST && m.month === 1).start;
if (firstDay !== julianDay(1912, 2, 18)) throw new Error('1912년 설날이 2월 18일이 아니다');

const lines = Array.from({ length: Math.ceil(rows.length / 20) }, (_, i) => `  + '${rows.slice(i * 20, i * 20 + 20).join('')}'`);
writeFileSync(new URL('../src/engine/lunar-table.js', import.meta.url), `// tools/build-lunar-table.mjs가 만든 파일. 손으로 고치지 않는다.
// 한 해에 16진수 다섯 자리: 윤달 번호(0이면 없음) x 8192 + 달마다 큰달(30일)이면 1인 비트(첫 달이 가장 낮은 자리)
export const FIRST_LUNAR_YEAR = ${FIRST};
export const LAST_LUNAR_YEAR = ${LAST};
export const FIRST_NEW_YEAR_JD = ${firstDay};
export const LUNAR_YEARS = ''
${lines.join('\n')};
`);
process.stdout.write(`${rows.length}년치 음력 표를 만들었습니다.\n`);
