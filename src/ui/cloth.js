// 가능한 사주를 모두 펼친 천. 짙은 점일수록 이 사주와 풀이가 많이 겹친다.
import { SIDE, indexAt, overlapField, pillarsAt, placeOf, toneRange } from '../engine/field.js';
import { namesOf } from '../engine/wording.js';
import { createCaption } from './cloth-caption.js';
import { h, setText } from './dom.js';
import { createLoupe } from './loupe.js';
import { clothColors, cssColor, paintField, rgbText } from './paint.js';
import { number, spotOf } from './parts.js';

const ARROWS = Object.freeze({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] });
/** 시프트를 누르면 가로로 한 해, 세로로 하루씩. 시각을 모르면 세로는 늘 하루씩이다. */
const LONG_STEP = 12;

const inside = (value) => Math.min(SIDE - 1, Math.max(0, value));

/** 가리킨 곳의 점. 천을 벗어나면 가장자리로. */
function spotUnder(event, element) {
  const box = element.getBoundingClientRect();
  const at = (value, start, size) => inside(Math.floor(((value - start) / size) * SIDE));
  return { x: at(event.clientX, box.left, box.width), y: at(event.clientY, box.top, box.height) };
}

function stepFrom({ x, y }, [right, down], isLong, hasHour) {
  return { x: inside(x + right * (isLong ? LONG_STEP : 1)), y: inside(y + down * (isLong || !hasHour ? LONG_STEP : 1)) };
}

/** 뒤로 가기(Alt+←)처럼 브라우저가 쓰는 단축키. */
const isShortcut = ({ altKey, ctrlKey, metaKey }) => altKey || ctrlKey || metaKey;

/** 천을 가리키고, 누르고, 화살표로 옮기는 동작을 잇는다. */
function listen(weave, { point, pick, step, rest }) {
  weave.addEventListener('pointermove', (event) => { if (event.pointerType !== 'touch') point(spotUnder(event, weave)); });
  weave.addEventListener('pointerleave', rest);
  weave.addEventListener('blur', rest);
  weave.addEventListener('click', (event) => pick(spotUnder(event, weave)));
  weave.addEventListener('keydown', (event) => {
    if (isShortcut(event) || (event.key !== 'Enter' && !(event.key in ARROWS))) return;
    event.preventDefault();
    if (event.key === 'Enter') pick();
    else step(ARROWS[event.key], event.shiftKey);
  });
}

/** 같은 자리에 겹친 두 장. 번갈아 칠해서 새 무늬가 옛 무늬 위로 스며들게 한다. */
function createLayers() {
  const elements = [0, 1].map(() => h('canvas', { width: SIDE, height: SIDE, 'aria-hidden': 'true' }));
  let front = 0;
  return {
    elements,
    shown: () => elements[front],
    paint({ field, hasHour }, colors) {
      paintField(elements[1 - front], field, colors, hasHour);
      front = 1 - front;
      elements.forEach((element, i) => element.classList.toggle('front', i === front));
    },
  };
}

const weaveView = (layers, loupe) => h('div', { class: 'weave', id: 'weave', role: 'application', tabindex: 0 },
  layers.elements, h('i', { class: 'dot', 'aria-hidden': 'true' }), loupe.elements);

/** 천에 그릴 것. field는 점마다 이 사주와 같은 풀이의 수, me는 이 사주의 자리다. */
const sceneOf = ({ chart, criteria, hasHour, reading, census, compared }) => ({
  hasHour,
  field: overlapField(reading.map((fact) => fact.key), { hasHour, criteria }),
  me: placeOf(chart.pillars),
  size: reading.length,
  count: census.total,
  compared: compared && placeOf(compared.pillars),
  meColor: rgbText(cssColor('--dot')),
});

/** 그 점에 있는 사주의 이름과, 이 사주와 풀이가 몇 개나 같은지. */
function describe({ field, me, hasHour, size }, { x, y }) {
  const at = indexAt(x, y, hasHour);
  const isMe = at === indexAt(me.x, me.y, hasHour);
  return { isMe, title: namesOf(pillarsAt(x, y, hasHour)), note: isMe ? '이 사주' : `${size}개 중 ${field[at]}개 같음` };
}

/** root에 천을 깔고, 새 풀이가 나올 때마다 부를 show(view)를 준다. */
export function createCloth(root, onPick) {
  const [layers, loupe, caption] = [createLayers(), createLoupe(), createCaption()];
  const weave = weaveView(layers, loupe);
  // 확대경은 눈으로만 보인다. 화살표로 옮긴 자리와 비교하는 사주는 낭독기에 따로 읽어 준다
  const voice = h('p', { class: 'hidden', id: 'cloth-voice', role: 'status' });
  root.replaceChildren(weave, voice, caption.root);
  let scene = null;
  let looking = null;

  /** spot에 확대경을 놓고, 그 자리의 사주를 한 줄로 돌려준다. */
  function look(spot) {
    const { isMe, title, note } = describe(scene, spot);
    looking = isMe ? scene.me : spot;
    loupe.place({ source: layers.shown(), spot: looking, me: scene.me, hasHour: scene.hasHour, meColor: scene.meColor, title, note });
    return `${title}, ${note}`;
  }

  /** 손이 가리키는 곳을 확대경이 바로 따라간다. */
  function follow(spot) {
    weave.classList.add('following');
    return look(spot);
  }

  function rest() {
    weave.classList.remove('following');
    if (!scene) return;
    const text = look(scene.compared ?? scene.me);
    setText(voice, scene.compared ? text : '');
  }

  function show(view) {
    scene = sceneOf(view);
    const { field, me, size, count, compared } = scene;
    const colors = clothColors(toneRange(field), size);
    layers.paint(scene, colors);
    caption.show({ colors, size, count, isComparing: compared !== null });
    ['x', 'y'].forEach((axis) => weave.style.setProperty(`--me-${axis}`, spotOf(me[axis])));
    weave.setAttribute('aria-label', `가능한 사주 ${number(count)}개의 지도. 이 사주와 풀이가 많이 겹칠수록 진함. 화살표로 이동, 엔터로 비교`);
    rest();
  }

  listen(weave, {
    rest,
    point: (spot) => { if (scene) follow(spot); },
    pick: (spot = looking) => { if (scene) onPick(pillarsAt(spot.x, spot.y, scene.hasHour)); },
    step: (arrow, isLong) => { if (scene) setText(voice, follow(stepFrom(looking, arrow, isLong, scene.hasHour))); },
  });
  return { show };
}
