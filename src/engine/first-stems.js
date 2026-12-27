// 월주와 시주의 천간은 외우는 표가 아니라 규칙으로 정해진다.
import { ganjiFrom } from './constants.js';

/** 월주: 연간이 첫 달(인월)의 천간을 정하고, 달마다 한 칸씩 간다. month는 인월이 0. */
export const monthGanji = (yearStem, month) => ganjiFrom((yearStem * 2 + 2 + month) % 10, (month + 2) % 12);

/** 시주: 일간이 자시의 천간을 정하고, 시마다 한 칸씩 간다. hour는 자시가 0. */
export const hourGanji = (dayStem, hour) => ganjiFrom((dayStem * 2 + hour) % 10, hour);
