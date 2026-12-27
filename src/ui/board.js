// 여덟 글자 판. 첫 화면, 풀이 머리, 근거가 같은 판을 크기만 달리해 쓴다. 켜진 칸이 지금 말하는 글자다.
import { PILLARS } from '../engine/constants.js';
import { namesOf } from '../engine/wording.js';
import { h } from './dom.js';
import { letterOf } from './parts.js';

const HOUR_CHARS = ['s3', 'b3'];

/** 판을 소리로 읽을 말. '여덟 글자 을해 갑신 정해 무신' */
const boardName = (pillars) => (pillars ? `${pillars.includes(null) ? '여섯' : '여덟'} 글자 ${namesOf(pillars)}` : '여덟 글자');

const tile = (pillars, lit) => (char) => {
  const found = letterOf(pillars, char);
  const isOn = found !== null && (lit === null || lit.includes(char));
  return h('b', { class: ['tile', char === 's2' && 'day', isOn && 'on'].filter(Boolean).join(' ') }, found?.letter);
};

/** 판 하나. lit을 주면 작은 판에 그 글자만 켠다. */
export function boardView(pillars, { lit = null, name = boardName(pillars) } = {}) {
  return h('div', { class: lit ? 'board small' : 'board', role: 'img', 'aria-label': name }, PILLARS.map((pillar, position) => h('div', { class: 'pillar' },
    [`s${position}`, `b${position}`].map(tile(pillars, lit)), h('span', {}, pillar[0]))));
}

/** 그 칸에 지금 놓을 글자. 아직 모르는 칸에는 보기를 흐리게 두고, 시각을 모르면 시주는 비운다. */
function letterNow(char, { pillars, timeUnknown, example }) {
  const found = pillars && letterOf(pillars, char);
  if (found) return { letter: found.letter, isOn: true };
  return { letter: timeUnknown && HOUR_CHARS.includes(char) ? '' : letterOf(example, char).letter, isOn: false };
}

/** 적는 대로 첫 화면의 판을 채운다. 달라진 칸만 새로 놓아서 그 칸만 움직인다. */
export function paintBoard(root, now) {
  const changed = [...root.querySelectorAll('.tile')].map((old) => ({ old, ...letterNow(old.dataset.char, now) }))
    .filter(({ old, letter, isOn }) => old.textContent !== letter || old.classList.contains('on') !== isOn);
  changed.forEach(({ old, letter, isOn }, order) => {
    const fresh = old.cloneNode(false);
    fresh.textContent = letter;
    fresh.classList.toggle('on', isOn);
    fresh.style.setProperty('--order', order);
    old.replaceWith(fresh);
  });
  root.setAttribute('aria-label', boardName(now.pillars));
}
