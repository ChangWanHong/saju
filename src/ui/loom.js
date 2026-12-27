// 글자와 풀이의 연결. 여덟 글자, 거기서 뻗은 실, 풀이의 이름, 고른 것의 근거
import { byCommonness, linksOf } from '../app/selection.js';
import { detailView } from './detail.js';
import { byId, h, svg } from './dom.js';
import { lettersView } from './letters.js';
import { drawThreads, redrawThreads } from './threads.js';

/** 근거를 목록 옆에 놓을 만큼 넓은 화면. */
export const SIDE_BY_SIDE = '(min-width: 860px)';
export const isWide = () => matchMedia(SIDE_BY_SIDE).matches;

const sayButton = (fact) => h('li', {}, h('button', {
  type: 'button', class: 'say', id: `say-${fact.key}`, 'data-fact': fact.key, 'aria-pressed': 'false', 'aria-controls': 'detail',
}, h('span', {}, fact.title)));

export const loomView = (view) => h('div', { class: 'loom', id: 'loom' },
  h('div', { class: 'letters', id: 'letters' }, lettersView(view)),
  h('div', { class: 'under-slot', id: 'under-slot' }),
  h('ul', { class: 'says', id: 'says' }, byCommonness(view.reading, view.census).map(sayButton)),
  h('div', { class: 'side-slot', id: 'side-slot' }),
  svg('svg', { id: 'threads', 'aria-hidden': 'true' }));

/** 근거를 놓을 곳. 넓으면 풀이 목록 옆에, 좁으면 목록을 빼고 글자 바로 아래에. */
const slot = () => byId(isWide() ? 'side-slot' : 'under-slot');

/** 화면 크기가 바뀌었을 때. 근거를 놓을 곳이 달라졌으면 옮기고, 아니면 실만 다시 긋는다. */
export function refit(selection, view) {
  const shown = byId('detail');
  if (!shown) return;
  if (shown.parentElement !== slot()) paintSelection(selection, view);
  else redrawThreads(byId('threads'), view, selection);
}

/** 고른 것에 맞춰 글자, 풀이, 실, 근거를 다시 칠한다. */
export function paintSelection(selection, view) {
  const links = linksOf(selection, view.facts);
  const [chars, keys] = [new Set(links.map((link) => link.char)), new Set(links.map((link) => link.key))];
  const loom = byId('loom');
  loom.querySelectorAll('[data-char]').forEach((element) => {
    element.classList.toggle('lit', chars.has(element.dataset.char));
    element.setAttribute('aria-pressed', String(selection?.type === 'char' && selection.id === element.dataset.char));
  });
  loom.querySelectorAll('.say').forEach((element) => {
    element.classList.toggle('lit', keys.has(element.dataset.fact));
    element.setAttribute('aria-pressed', String(selection?.type === 'fact' && selection.id === element.dataset.fact));
  });
  byId('detail')?.remove();
  const place = slot();
  place.append(h('div', { class: 'detail', id: 'detail', role: 'region', 'aria-label': '고른 것의 근거' }, detailView(selection, view)));
  place.scrollTop = 0;
  drawThreads(byId('threads'), view, selection);
}
