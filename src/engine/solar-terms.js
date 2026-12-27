// 태양 황경으로 절기 시각을 구한다. Meeus(1979) 공식, 공표값과 4분 안쪽으로 맞는다.
import { mod } from './constants.js';

const DAY_MS = 86_400_000;
const UNIX_EPOCH_JD = 2440587.5;
const EPOCH_1900 = 2415020;
const DYNAMICAL_OFFSET_DAYS = 60 / 86400; // 지구 자전 보정(20~21세기 평균). 절기 판정에는 1분 안쪽 영향
const TERM_NAMES = ['입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설', '소한'];
const FIRST_LONGITUDE = 315;

const sin = (degrees) => Math.sin((degrees * Math.PI) / 180);
const cos = (degrees) => Math.cos((degrees * Math.PI) / 180);

/** 겉보기 태양 황경(도, 0 이상 360 미만). */
export function sunLongitude(utc) {
  const t = (utc / DAY_MS + UNIX_EPOCH_JD + DYNAMICAL_OFFSET_DAYS - EPOCH_1900) / 36525;
  const mean = 279.69668 + 36000.76892 * t + 0.0003025 * t * t;
  const anomaly = 358.47583 + 35999.04975 * t - 0.00015 * t * t - 0.0000033 * t ** 3;
  const center = (1.91946 - 0.004789 * t - 0.000014 * t * t) * sin(anomaly)
    + (0.020094 - 0.0001 * t) * sin(2 * anomaly) + 0.000293 * sin(3 * anomaly);
  const planets = 0.00134 * cos(153.23 + 22518.7541 * t) + 0.00154 * cos(216.57 + 45037.5082 * t)
    + 0.002 * cos(312.69 + 32964.3577 * t) + 0.00179 * sin(350.74 + 445267.1142 * t - 0.00144 * t * t)
    + 0.00178 * sin(231.19 + 20.2 * t);
  const apparent = -0.00569 - 0.00479 * sin(259.18 - 1934.142 * t);
  return mod(mean + center + planets + apparent, 360);
}

/** 그해에 태양 황경이 longitude가 되는 시각(UTC, 밀리초). */
export function termTime(year, longitude) {
  const guess = Date.UTC(year, 0, 1) + (mod(longitude - 280, 360) / 360) * 365.2422 * DAY_MS;
  let low = guess - 5 * DAY_MS;
  let high = guess + 5 * DAY_MS;
  while (high - low > 500) {
    const middle = (low + high) / 2;
    if (mod(sunLongitude(middle) - longitude + 180, 360) < 180) low = middle;
    else high = middle;
  }
  return Math.round(high);
}

const nearestTerm = (utc, index) => {
  const longitude = (FIRST_LONGITUDE + 30 * index) % 360;
  const year = new Date(utc).getUTCFullYear();
  const times = [year - 1, year, year + 1].map((y) => termTime(y, longitude));
  const time = times.reduce((best, t) => (Math.abs(t - utc) < Math.abs(best - utc) ? t : best));
  return { name: TERM_NAMES[index % 12], time };
};

/** 이 순간이 속한 절기 달. index는 인월(입춘~경칩)이 0. */
export function monthSpan(utc) {
  const index = Math.floor(mod(sunLongitude(utc) - FIRST_LONGITUDE, 360) / 30);
  return { index, start: nearestTerm(utc, index), end: nearestTerm(utc, (index + 1) % 12) };
}

export const springStart = (year) => termTime(year, FIRST_LONGITUDE);
