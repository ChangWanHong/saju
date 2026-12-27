// 시작점: 상태를 들고, 입력을 받고, 지금 보이는 화면만 그린다.
import { createScreens } from './app/screens.js';
import { initialState, pickRandom, samePillars } from './app/state.js';
import { runCensus } from './engine/census.js';
import { buildReading } from './engine/reading.js';
import { alreadyTyped, createBirthForm } from './ui/birth-form.js';
import { byId, holdStill, keepFocus, setText } from './ui/dom.js';
import { loadFont } from './ui/font.js';
import { watchTheme } from './ui/paint.js';
import { createProcess } from './ui/process.js';
import { drawReading, setEvidence } from './ui/reading-view.js';
import { createStats } from './ui/stats.js';

/** 화면이 이 가운데 하나라도 바뀌면 다시 그려야 한다. */
const DRAWN_FROM = ['chart', 'criteria', 'compared', 'gender'];
/** 풀이를 보여준 뒤, 근거와 통계에 쓸 셈을 미리 해 둘 때까지 쉬는 시간. */
const PAUSE_BEFORE_COUNTING = 300;

let state = initialState(alreadyTyped());
let view = null;
/** 지금 상태로 이미 그려 둔 화면. */
let drawn = new Set();

function buildView({ chart, criteria, compared, gender }) {
  const hasHour = !chart.birth.timeUnknown;
  const reading = buildReading(chart.pillars, criteria);
  const picked = compared && { pillars: compared, keys: new Set(buildReading(compared, criteria).map((fact) => fact.key)) };
  return {
    chart, criteria, gender, hasHour, reading, compared: picked, facts: new Map(reading.map((fact) => [fact.key, fact])),
    /** 오래 걸리는 셈이라 처음 쓰일 때 한다. 한 번 센 것은 다시 세지 않는다. */
    get census() { return runCensus({ hasHour, criteria }); },
  };
}

const screens = createScreens({ hasResult: () => Boolean(state.chart), draw: tryDrawing });
const form = createBirthForm({ getState: () => state, setState, onSolved: showResult });
const process = createProcess({ goToReading });
const stats = createStats({ onPick: compareWith });

const countAhead = (shown) => setTimeout(() => shown.census, PAUSE_BEFORE_COUNTING);

const VIEWS = {
  reading() { drawReading(view); countAhead(view); },
  process() { process.draw(view); },
  stats() { stats.draw(view); },
};

/** 화면이 낡았으면 다시 그린다. 그리다 실패하면 빈 화면 대신 다음에 할 일을 말한다. */
function tryDrawing(name) {
  if (!(name in VIEWS) || drawn.has(name)) return;
  try {
    view = view ?? buildView(state);
    keepFocus(VIEWS[name]);
    drawn = new Set([...drawn, name]);
    setText(byId('trouble'), '');
  } catch (error) {
    console.error('화면을 그리지 못함', error);
    setText(byId('trouble'), '화면 표시 오류. 새로고침하거나 브라우저를 업데이트');
  }
}

function redraw() {
  drawn = new Set();
  tryDrawing(screens.current());
}

/** 새 사주는 새로 본다. 앞 사주에서 펼치거나 고른 것, 보던 자리를 넘겨주지 않는다. */
function startOver() {
  byId('view-reading').replaceChildren();
  process.forget();
  screens.forgetPlaces();
}

function setState(next) {
  const isStale = DRAWN_FROM.some((name) => next[name] !== state[name]);
  const isNewChart = next.chart !== state.chart;
  state = next;
  form.paint(state);
  if (!isStale) return;
  view = null;
  if (isNewChart) startOver();
  redraw();
}

function showResult() {
  screens.forgetPlaces();
  screens.go('reading');
}

/** 자세한 풀이로 간다. 제목부터 보이게 놓고, 초점은 그 풀이의 근거 단추에 둔다. */
function goToReading(key) {
  screens.go('reading');
  const button = byId(`why-${key}`);
  button.closest('.entry, .head').scrollIntoView({ behavior: 'instant' });
  button.focus({ preventScroll: true });
}

function compareWith(pillars) {
  setState({ ...state, compared: samePillars(pillars, state.chart.pillars) ? null : pillars });
}

const ACTIONS = {
  compare: () => setState({ ...state, compared: pickRandom(view.hasHour) }),
  home: () => setState({ ...state, compared: null }),
};

function onClick({ target }) {
  const pressed = target.closest('button');
  if (!pressed) return;
  const { why, go, action, char, fact, label } = pressed.dataset;
  if (why) setEvidence(why, view);
  else if (go) goToReading(go);
  else if (action) ACTIONS[action]();
  else if (char || fact || label) process.press(pressed);
}

function onChange({ target }) {
  const { criterion, choice } = target.dataset;
  if (criterion) holdStill(target.id, () => setState({ ...state, criteria: { ...state.criteria, [criterion]: target.value } }));
  if (choice) holdStill(target.id, () => setState({ ...state, [choice]: target.value }));
}

form.paint(state);
document.addEventListener('click', onClick);
document.addEventListener('change', onChange);
document.addEventListener('keydown', ({ key }) => { if (key === 'Escape' && screens.current() === 'process') process.close(); });
watchTheme(redraw);
document.querySelector('main').removeAttribute('aria-busy');
screens.follow();
loadFont();
