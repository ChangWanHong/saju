// 한국 시계의 역사. 시간대 데이터베이스(tz) 'Asia/Seoul'과 같은 내용을 표로 옮겼다.

const MINUTE = 60_000;
const KST = 540;
const OLD_KST = 510;
/** 한국 한가운데를 지나는 동경 127.5도의 시각. 사주의 시(時)는 이 시각으로 나눈다. */
export const SOLAR_OFFSET = 510;

// [시작 연, 월, 일, 시, 분] [끝 …] 서머타임이 켜져 있던 구간(세계시)
const SUMMER_TIMES = [
  [[1948, 5, 31, 15, 0], [1948, 9, 12, 14, 0]], [[1949, 4, 2, 15, 0], [1949, 9, 10, 14, 0]],
  [[1950, 3, 31, 15, 0], [1950, 9, 9, 14, 0]], [[1951, 5, 5, 15, 0], [1951, 9, 8, 14, 0]],
  [[1955, 5, 4, 15, 30], [1955, 9, 8, 14, 30]], [[1956, 5, 19, 15, 30], [1956, 9, 29, 14, 30]],
  [[1957, 5, 4, 15, 30], [1957, 9, 21, 14, 30]], [[1958, 5, 3, 15, 30], [1958, 9, 20, 14, 30]],
  [[1959, 5, 2, 15, 30], [1959, 9, 19, 14, 30]], [[1960, 4, 30, 15, 30], [1960, 9, 17, 14, 30]],
  [[1987, 5, 9, 17, 0], [1987, 10, 10, 17, 0]], [[1988, 5, 7, 17, 0], [1988, 10, 8, 17, 0]],
];
// 표준시가 바뀐 때(세계시)와 그때부터의 표준시(분)
const STANDARD_TIMES = [
  [[1908, 3, 31, 15, 33], OLD_KST], [[1911, 12, 31, 15, 30], KST], [[1954, 3, 20, 15, 0], OLD_KST], [[1961, 8, 9, 15, 30], KST],
];

const utcOf = ([year, month, day, hour, minute]) => Date.UTC(year, month - 1, day, hour, minute);
const standardAt = (utc) => STANDARD_TIMES.findLast(([from]) => utcOf(from) <= utc)[1];

const PERIODS = [
  ...STANDARD_TIMES.map(([from, offset]) => ({ from: utcOf(from), offset, dst: false })),
  ...SUMMER_TIMES.flatMap(([start, end]) => [
    { from: utcOf(start), offset: standardAt(utcOf(start)) + 60, dst: true },
    { from: utcOf(end), offset: standardAt(utcOf(end)), dst: false },
  ]),
].sort((a, b) => a.from - b.from).map((period, i, all) => ({ ...period, until: all[i + 1]?.from ?? Infinity }));

const toParts = (shifted) => {
  const date = new Date(shifted);
  return {
    year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate(), hour: date.getUTCHours(), minute: date.getUTCMinutes(),
  };
};

const periodAt = (utc) => PERIODS.findLast((period) => period.from <= utc) ?? PERIODS[0];

/** 그 순간 한국 벽시계가 가리킨 시각. */
export const utcToWall = (utc) => toParts(utc + periodAt(utc).offset * MINUTE);

/** 그 순간 동경 127.5도의 해 시각. */

/**
 * 벽시계 시각을 세계시로 바꾼다.
 * irregular: 시계를 돌리느라 없던 시각이면 'skipped', 두 번 지난 시각이면 'repeated'(먼저 지난 쪽으로 계산).
 */
export function wallToUtc({ year, month, day, hour, minute }) {
  const face = Date.UTC(year, month - 1, day, hour, minute);
  const utcIn = (period) => face - period.offset * MINUTE;
  const fits = PERIODS.filter((period) => utcIn(period) >= period.from && utcIn(period) < period.until);
  const period = fits[0] ?? PERIODS.findLast((p) => utcIn(p) >= p.from) ?? PERIODS[0];
  const irregular = [null, null, 'repeated'][fits.length] ?? null;
  return { utc: utcIn(period), offset: period.offset, dst: period.dst, irregular: fits.length === 0 ? 'skipped' : irregular };
}
