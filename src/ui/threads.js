// 글자와 말을 잇는 실. 넓은 화면에서만 보인다.
import { linksOf } from '../app/selection.js';
import { svg } from './dom.js';

const EVEN = 0.5;

function anchor(element, frame, side) {
  const box = element.getBoundingClientRect();
  return { x: (side === 'right' ? box.right : box.left) - frame.left, y: box.top + box.height * EVEN - frame.top };
}

function threadPath(frame, { char, key }) {
  const from = anchor(document.querySelector(`#letter-${char} b`), frame, 'right');
  const to = anchor(document.getElementById(`say-${key}`), frame, 'left');
  const bend = (to.x - from.x) * EVEN;
  return `M${from.x} ${from.y}C${from.x + bend} ${from.y} ${to.x - bend} ${to.y} ${to.x} ${to.y}`;
}

const draw = (frame, links) => links.map((link) => svg('path', { d: threadPath(frame, link), class: link.char === 's2' ? 'day' : null, pathLength: 1 }));
const sizeOf = ({ width, height }) => `${width}x${height}`;

/** 실을 모두 잇고, 고른 것의 실만 위에 진하게 겹친다. still이면 당겨지는 움직임 없이 놓는다. */
export function drawThreads(root, { facts }, selection, { still = false } = {}) {
  const frame = root.getBoundingClientRect();
  root.dataset.size = sizeOf(frame);
  if (frame.width === 0) return;
  root.classList.toggle('still', still);
  const all = [...facts.values()].flatMap((fact) => fact.chars.map((char) => ({ char, key: fact.key })));
  root.replaceChildren(svg('g', { class: 'idle' }, draw(frame, all)), svg('g', { class: 'lit' }, draw(frame, linksOf(selection, facts))));
}

/** 크기가 달라졌을 때만 다시 긋는다. */
export function redrawThreads(root, view, selection) {
  if (root.dataset.size !== sizeOf(root.getBoundingClientRect())) drawThreads(root, view, selection, { still: true });
}
