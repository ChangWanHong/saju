// 태어난 때를 넣는 칸. 적는 대로 여덟 글자가 채워지고, 틀리면 까닭을 짧게 적는다.
import { askForResult, changeForm, initialState, missingDigits, problemOf, tidyForm } from '../app/state.js';
import { paintBoard } from './board.js';
import { byId, setText } from './dom.js';

const INPUTS = Object.freeze({ date: 'birth-date', time: 'birth-time', leap: 'leap' });

/** 계산 코드가 늦게 오는 동안 이미 적거나 고른 것. 비우지 않으려고 먼저 읽는다. */
export function alreadyTyped() {
  const [date, time] = [INPUTS.date, INPUTS.time].map((id) => byId(id).value);
  return {
    ...(date && { date }),
    ...(time && { time }),
    ...(byId('calendar-lunar').checked && { calendar: 'lunar' }),
    ...(byId('time-unknown').checked && { timeUnknown: true }),
  };
}

/** 틀린 칸에만 붉은 테두리를 치고 까닭을 딸려 둔다. */
function markWrong(input, isWrong) {
  input.setAttribute('aria-invalid', String(isWrong));
  if (isWrong) input.setAttribute('aria-describedby', 'form-note');
  else input.removeAttribute('aria-describedby');
}

function paintProblem(state) {
  const problem = problemOf(state);
  const wrong = problem ? state.error.field : null;
  markWrong(byId(INPUTS.date), wrong === 'date' || wrong === 'leap');
  markWrong(byId(INPUTS.time), wrong === 'time');
  setText(byId('form-note'), problem);
}

/** 칸에 들어오면 적힌 것을 모두 고른다. 사파리는 초점이 온 뒤에 커서를 다시 놓으므로 한 박자 늦춘다. */
function selectAll(input) {
  const before = input.value;
  setTimeout(() => { if (input.value === before && document.activeElement === input) input.select(); }, 0);
}

function bindTyping(name, getState, setState) {
  const input = byId(INPUTS[name]);
  input.addEventListener('input', (event) => {
    const next = changeForm(getState(), { [name]: event.target.value });
    setState(event.inputType === 'insertFromPaste' ? tidyForm(next) : next);
  });
  // 덜 적은 칸은 그대로 둔다. 다른 창에 다녀와 이어 적을 때 앞의 숫자가 지워지지 않게
  input.addEventListener('focus', () => { if (missingDigits(getState().form, name) === 0) selectAll(input); });
  input.addEventListener('change', () => setState(tidyForm(getState())));
}

/** '음력 2023.02.10 윤달 12:00' */
const birthText = ({ calendar, leap, date, time, timeUnknown }) => [calendar === 'lunar' && '음력', date, leap && '윤달', timeUnknown ? '시각 모름' : time].filter(Boolean).join(' ');

/** 결과 화면 위에 적는 생일. 누르면 입력으로 돌아간다. */
function paintBirth({ form }) {
  const text = birthText(form);
  setText(byId('birth-text'), text);
  byId('birth').setAttribute('aria-label', `생년월일 바꾸기, ${text}`);
}

/** 입력칸을 상태와 잇는다. getState로 읽고 setState로 쓰며, 다 적고 단추를 누르면 onSolved를 부른다. */
export function createBirthForm({ getState, setState, onSolved }) {
  const change = (changes) => setState(changeForm(getState(), changes));
  // 빈 판에 흐리게 둘 글자는 입력칸의 흐린 보기를 그대로 푼 것이다
  const example = initialState({ date: byId(INPUTS.date).placeholder, time: byId(INPUTS.time).placeholder }).pillars;

  /** 상태를 입력칸에 옮겨 적는다. 지금 적고 있는 칸의 글자는 건드리지 않는다. */
  function paint(state) {
    const { form, canLeap, pillars } = state;
    const [date, time] = [byId(INPUTS.date), byId(INPUTS.time)];
    if (date.value !== form.date) date.value = form.date;
    if (time.value !== form.time) time.value = form.time;
    time.disabled = form.timeUnknown;
    byId(`calendar-${form.calendar}`).checked = true;
    byId('leap-field').hidden = !canLeap;
    byId('leap').checked = form.leap;
    byId('time-unknown').checked = form.timeUnknown;
    paintProblem(state);
    paintBoard(byId('board'), { pillars, timeUnknown: form.timeUnknown, example });
    paintBirth(state);
  }

  bindTyping('date', getState, setState);
  bindTyping('time', getState, setState);
  byId('birth-form').addEventListener('change', ({ target }) => {
    if (target.name === 'calendar') change({ calendar: target.value, leap: false });
    if (target.id === 'leap') change({ leap: target.checked });
    if (target.id === 'time-unknown') change({ timeUnknown: target.checked });
  });
  // 양식을 보내지 못하게 막은 틀 안에서는 submit 이벤트가 오지 않는다. 엔터를 쳐도 브라우저가 이 단추를 누른다
  byId('go').addEventListener('click', (event) => {
    event.preventDefault();
    setState(askForResult(tidyForm(getState())));
    const { error } = getState();
    if (error) byId(INPUTS[error.field]).focus();
    else onSolved();
  });
  return { paint };
}
