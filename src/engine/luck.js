// 대운: 월주에서 10년마다 한 칸씩. 방향은 성별과 연간의 음양으로 정해진다.
import { CYCLE, YEAR, MONTH, ganjiName, mod, stemOf } from './constants.js';
import { isYang } from './ten-gods.js';
import { cutText, josa } from './wording.js';

const DAY_MS = 86_400_000;
const DAYS_PER_YEAR = 3;
const DECADES = 8;
const GENDER_NAMES = Object.freeze({ male: '남자', female: '여자' });

function cycle(chart, step) {
  const { clock, month } = chart.steps;
  const term = step > 0 ? month.end : month.start;
  const days = Math.abs(term.time - clock.utc) / DAY_MS;
  const startAge = Math.max(1, Math.round(days / DAYS_PER_YEAR));
  const decades = Array.from({ length: DECADES }, (_, i) => ({ age: startAge + 10 * i, ganji: mod(chart.pillars[MONTH] + step * (i + 1), CYCLE) }));
  return { term, days, startAge, decades };
}

/** 앞으로 가는 순서와 거꾸로 가는 순서, 그리고 남녀가 각각 어느 쪽인지. */
export function luckCycles(chart) {
  const yang = isYang(stemOf(chart.pillars[YEAR]));
  return { yang, male: yang ? 'forward' : 'backward', female: yang ? 'backward' : 'forward', forward: cycle(chart, 1), backward: cycle(chart, -1) };
}

/** 10년 운이 왜 그 방향과 그 나이인지. gender는 'male' 또는 'female'. */
export function luckRule(chart, gender) {
  const luck = luckCycles(chart);
  const { term, days, startAge } = luck[luck[gender]];
  const isForward = luck[gender] === 'forward';
  const [year, month] = [YEAR, MONTH].map((position) => ganjiName(chart.pillars[position]));
  const distance = isForward ? `다음 절기 ${term.name}까지` : `앞 절기 ${josa(term.name, '으로부터', '로부터')}`;
  return [
    `${josa(`${year}년`, '은', '는')} ${luck.yang ? '양' : '음'}의 해라 ${GENDER_NAMES[gender]}는 월주 ${month}에서 ${isForward ? '앞으로' : '거꾸로'} 간다.`,
    `${distance} ${cutText(days)}일. 사흘을 1년으로 쳐서 ${startAge}세부터 10년마다 바뀐다.`,
    ...(chart.birth.timeUnknown ? ['시각을 몰라 낮 12시로 셈했다. 한 살쯤 다를 수 있다.'] : []),
  ].join(' ');
}
