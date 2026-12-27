// 여덟 글자를 구하는 풀이 과정을 짧은 글과 식으로 옮긴다. 숫자는 모두 pillars.js가 실제로 쓴 값이다.
import { DAY, HOUR, MONTH, YEAR, branchOf, ganjiName, stemOf } from './constants.js';
import { DAY_BASE } from './pillars.js';
import { utcToWall } from './korean-time.js';
import { branchText, clockText, josa, joinWords, stemText } from './wording.js';

const MINUTE = 60_000;
const MINUS = '−';
const number = (value) => value.toLocaleString('ko-KR');
const wallMinutes = ({ hour, minute }) => hour * 60 + minute;
const dateText = ({ year, month, day }) => `${year}년 ${month}월 ${day}일`;

/** '2월 4일 15:13쯤' */
function termText(term) {
  const wall = utcToWall(term.time);
  return `${wall.month}월 ${wall.day}일 ${clockText(wallMinutes(wall))}쯤`;
}

const stepsFrom = (start, steps) => (steps === 0 ? '나머지가 0이면 갑자' : `갑자에서 ${steps}칸 뒤, ${ganjiName(start)}`);

const CLOCK_TEXTS = {
  0: '당시 표준시는 해와 맞아 뺄 것이 없다',
  30: '한국 시계는 해보다 30분쯤 빠르다',
  60: '서머타임 1시간을 뺀다',
  90: '서머타임 1시간과 해와의 차이 30분을 뺀다',
};
const CLOCK_PARTS = { 0: [], 30: ['30분'], 60: ['1시간'], 90: ['1시간', '30분'] };
const IRREGULAR_TEXTS = {
  skipped: '. 시계를 앞당기며 없던 시각이라 앞당기기 전 시계로 계산',
  repeated: '. 시계를 되돌려 두 번 지나간 시각이라 먼저 지나간 쪽으로 계산',
};

function clockWorking({ clock }) {
  const parts = CLOCK_PARTS[clock.correction];
  const [face, solar] = [clockText(wallMinutes(clock.wall)), clockText(wallMinutes(clock.solar))];
  return {
    id: 'clock', title: '시계 맞추기', ganji: null, result: null,
    text: CLOCK_TEXTS[clock.correction] + (IRREGULAR_TEXTS[clock.irregular] ?? ''),
    formula: parts.length === 0 ? null : `${[face, ...parts].join(` ${MINUS} `)} = ${solar}`,
  };
}

function yearWorking({ year }) {
  return {
    id: 'year', title: '연주', ganji: year.ganji,
    text: `새해는 설날이 아니라 입춘. ${year.calendarYear}년 입춘(${termText({ time: year.spring })}) ${year.beforeSpring ? '전이라' : '뒤라'} ${year.sajuYear}년. 서기 4년이 갑자년이라 4를 뺀다.`,
    formula: `(${year.sajuYear} ${MINUS} 4) ÷ 60 = ${year.quotient} … ${year.remainder}`,
    result: stepsFrom(year.ganji, year.remainder),
  };
}

function monthWorking({ year, month }) {
  const [start, end] = [month.start, month.end].map((term) => `${term.name}(${termText(term)})`);
  return {
    id: 'month', title: '월주', ganji: month.ganji, result: null,
    text: `달은 절기로 나눈다. ${start}부터 ${end} 전까지 ${branchText(branchOf(month.ganji))}월. ${stemText(stemOf(year.ganji))}년의 첫 달은 ${ganjiName(month.firstGanji)}.`,
    formula: month.index === 0 ? `첫 달이라 그대로 ${ganjiName(month.ganji)}` : `${ganjiName(month.firstGanji)}에서 ${month.index}칸 뒤, ${ganjiName(month.ganji)}`,
  };
}

const SHIFT_TEXTS = { '-1': ' 해 시각으로는 전날 밤이라 전날로 센다.', 0: '', 1: ' 해 시각 23:00부터는 자시라 다음 날로 센다.' };

function dayWorking({ day }) {
  return {
    id: 'day', title: '일주', ganji: day.ganji,
    text: `하루에 한 칸. 갑자일인 ${dateText(DAY_BASE)}부터 ${dateText(day.date)}까지 ${number(day.daysSinceBase)}일.${SHIFT_TEXTS[day.dayShift]}`,
    formula: `${number(day.daysSinceBase)} ÷ 60 = ${day.quotient} … ${day.remainder}`,
    result: stepsFrom(day.ganji, day.remainder),
  };
}

function hourWorking({ clock, day, hour }) {
  return {
    id: 'hour', title: '시주', ganji: hour.ganji, result: null,
    text: `해 시각 ${clockText(wallMinutes(clock.solar))}, ${branchText(branchOf(hour.ganji))}시. 시계로 ${clockText(hour.from)}~${clockText(hour.to)}. ${stemText(stemOf(day.ganji))}일의 첫 시는 ${ganjiName(hour.firstGanji)}.`,
    formula: hour.index === 0 ? `첫 시라 그대로 ${ganjiName(hour.ganji)}` : `${ganjiName(hour.firstGanji)}에서 ${hour.index}칸 뒤, ${ganjiName(hour.ganji)}`,
  };
}

const pad = (value) => String(value).padStart(2, '0');
const dotted = ({ year, month, day }) => `${year}.${pad(month)}.${pad(day)}`;

/** 음력 생일을 양력으로. 아래 계산은 모두 양력 날짜로 한다. */
const calendarWorking = (birth) => ({
  id: 'calendar', title: '양력으로 바꾸기', ganji: null, result: null,
  text: '달의 모양이 바뀌는 때로 음력 달을 나누고, 같은 날의 양력 날짜를 찾는다.',
  formula: `음력 ${dotted(birth.lunar)}${birth.lunar.leap ? ' 윤달' : ''} = 양력 ${dotted(birth)}`,
});

/** 풀이 순서대로: 양력으로 바꾸기, 시계 맞추기, 연주, 월주, 일주, 시주 */
export function pillarWorkings({ birth, steps }) {
  const dated = [yearWorking(steps), monthWorking(steps), dayWorking(steps)];
  const all = steps.hour ? [clockWorking(steps), ...dated, hourWorking(steps)] : dated;
  return birth.lunar ? [calendarWorking(birth), ...all] : all;
}

const PILLAR_NAMES = { [YEAR]: '연주', [MONTH]: '월주', [DAY]: '일주', [HOUR]: '시주' };

/** 달라지는 기둥만 '시주가 정미' 꼴로. */
function changedText(chart, pillars) {
  const changed = pillars.flatMap((ganji, i) => (ganji === chart.pillars[i] ? [] : [i]));
  return `${josa(joinWords(changed.map((i) => PILLAR_NAMES[i])), '이', '가')} ${changed.map((i) => ganjiName(pillars[i])).join(', ')}`;
}

function termAlternative(chart, { term, later, pillars }) {
  const { clock } = chart.steps;
  const answer = `${later ? '뒤에' : '전에'} 태어났다면 ${changedText(chart, pillars)}`;
  if (chart.birth.timeUnknown) return `이날 ${clockText(wallMinutes(utcToWall(term.time)))}쯤 ${term.name}. 그 ${answer}`;
  const minutes = Math.max(1, Math.round(Math.abs(term.time - clock.utc) / MINUTE));
  return `${josa(term.name, '과', '와')} ${minutes}분 차이. 그 ${answer}`;
}

const ALTERNATIVES = {
  term: termAlternative,
  hour: (chart, { minutes, later, pillars }) => `${minutes}분 ${later ? '늦게' : '일찍'} 태어났다면 ${changedText(chart, pillars)}`,
  clock: (chart, { pillars }) => `30분을 빼지 않는 만세력에서는 ${changedText(chart, pillars)}`,
  night: (chart, { pillars }) => `자정에 날을 바꾸는 유파에서는 ${changedText(chart, pillars)}`,
};

export const alternativeTexts = (chart) => chart.alternatives.map((item) => ALTERNATIVES[item.kind](chart, item));
