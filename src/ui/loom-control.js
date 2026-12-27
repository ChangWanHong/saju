// 연결 그림을 만지는 일. 무엇을 골랐는지 들고 있고, 닫거나 화면이 돌아가도 초점과 자리를 지킨다.
import { byCommonness, keepIfPresent, toggle } from '../app/selection.js';
import { byId, holdStill } from './dom.js';
import { SIDE_BY_SIDE, isWide, paintSelection, refit } from './loom.js';

/** 화면 위에 붙어 있는 막대에 가리는 높이. */
const BAR_HEIGHT = 72;

/** 단추로 초점을 옮긴다. 화면 밖에 있으면 보이는 곳까지 간다. */
function goTo(button) {
  const { top, bottom } = button.getBoundingClientRect();
  if (top < BAR_HEIGHT || bottom > innerHeight) button.scrollIntoView({ block: 'center' });
  button.focus({ preventScroll: true });
}

function isInSight(element) {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom >= BAR_HEIGHT && top <= innerHeight;
}

const mostCommon = ({ reading, census }) => ({ type: 'fact', id: byCommonness(reading, census)[0].key });

/** 고른 것을 다시 누를 수 있는 단추. 좁은 화면에는 풀이 목록이 없어 첫 근거 글자가 대신한다. */
function openerOf({ type, id }, { facts }) {
  if (type === 'char') return byId(`letter-${id}`);
  return byId(isWide() ? `say-${id}` : `letter-${facts.get(id).chars[0]}`);
}

/** 초점을 쥔 단추의 id를 답하는 함수를 준다. 너비가 바뀌어 숨는 바람에 초점을 잃은 단추도 기억한다. */
function rememberFocus(body) {
  let heldId = null;
  body.addEventListener('focusin', ({ target }) => { heldId = target.id; });
  body.addEventListener('focusout', ({ target, relatedTarget }) => { if (relatedTarget || target.offsetParent) heldId = null; });
  return () => heldId;
}

/** 너비가 바뀌며 다시 그려지거나 숨은 단추에 초점을 돌려준다. */
function giveFocusBack(id, view) {
  const button = byId(id);
  if (button) (button.offsetParent ? button : openerOf({ type: 'fact', id: button.dataset.fact }, view)).focus({ preventScroll: true });
}

/** 넓이가 바뀔 때마다 refresh를, 근거를 놓을 곳이 바뀌는 너비를 넘을 때 turn을 부른다. */
function watchWidth(body, { refresh, turn }) {
  // 크기를 알리는 도중에 크기를 바꾸면 브라우저가 오류로 여긴다. 다음 장면에서 옮긴다
  new ResizeObserver(() => requestAnimationFrame(refresh)).observe(body);
  matchMedia(SIDE_BY_SIDE).addEventListener('change', turn);
}

export function createLoomControl() {
  let view = null;
  let chosen; // 사용자가 고른 것. 아직 고른 적이 없으면 undefined, 고른 것을 풀었으면 null이다
  let selection = null; // 지금 골라 둔 것
  const body = byId('loom-body');
  const heldId = rememberFocus(body);

  /** 고른 적이 없으면 가장 흔한 풀이를 보기로 골라 둔다. 풀어 두었으면 그대로 둔다. */
  const whatToSelect = () => (chosen === null ? null : keepIfPresent(chosen, view.facts, view.chart.pillars) ?? mostCommon(view));

  function select(next, pressedId) {
    chosen = next;
    selection = next;
    holdStill(pressedId, () => paintSelection(selection, view));
  }

  /** 풀이를 고른다. 글자의 근거 안에서 골랐으면 누른 단추가 사라지므로 초점을 풀이 줄로 옮긴다. */
  function pickFact(key, pressed) {
    select(toggle(selection, { type: 'fact', id: key }), pressed.id);
    if (!pressed.isConnected) goTo(byId(`say-${key}`));
  }

  /** Esc로 근거를 닫는다. 안 보이는 근거를 닫아 읽던 곳이 밀리지 않게, 근거가 보일 때만 닫는다. */
  function close() {
    if (!selection || !isInSight(byId('detail'))) return;
    const opener = openerOf(selection, view);
    const hadFocus = byId('detail').contains(document.activeElement);
    select(null, opener.id);
    if (hadFocus) goTo(opener);
  }

  const refresh = () => { if (view) refit(selection, view); };

  function turn() {
    if (!view) return;
    const id = heldId();
    refresh();
    giveFocusBack(id, view);
  }

  watchWidth(body, { refresh, turn });
  return {
    draw(next) { view = next; selection = whatToSelect(); paintSelection(selection, view); },
    pickChar: (char, pressed) => select(toggle(selection, { type: 'char', id: char }), pressed.id),
    pickFact,
    close,
    forget() { chosen = undefined; },
  };
}
