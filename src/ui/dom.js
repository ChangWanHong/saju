// DOM 만들기. 글자는 언제나 텍스트로만 넣는다(마크업으로 해석하지 않는다).

const isNothing = (value) => value === null || value === undefined || value === false;

function setProp(element, name, value) {
  if (isNothing(value)) return;
  if (name === 'vars') Object.entries(value).forEach(([key, v]) => element.style.setProperty(`--${key}`, v));
  else element.setAttribute(name, value === true ? '' : value);
}

/** '신(申)은', '14.0%에서는', '%는'처럼 기호가 낀 낱말. 브라우저가 기호 앞뒤에서 줄을 끊지 못하게 묶는다. */
const WITH_SIGN = /([가-힣]+\([^)]{1,2}\)[가-힣]*|[\d.]*%[가-힣]+)/;
/** '안'만 줄 끝에 남으면 '안 좋은 말'이 '좋은 말'로 읽힌다. */
const glueNegation = (text) => text.replaceAll('안 좋은', '안\u00a0좋은');

function toNodes(child) {
  if (child instanceof Node) return [child];
  return glueNegation(String(child)).split(WITH_SIGN).filter(Boolean).map((piece) => {
    if (!WITH_SIGN.test(piece)) return document.createTextNode(piece);
    const word = document.createElement('span');
    word.className = 'word';
    word.textContent = piece;
    return word;
  });
}

/** h('p', {class: 'big'}, '글', h('b', {}, '굵게')) */
export function h(tag, props, ...children) {
  const element = document.createElement(tag);
  Object.entries(props ?? {}).forEach(([name, value]) => setProp(element, name, value));
  element.append(...children.flat(Infinity).filter((child) => !isNothing(child)).flatMap(toNodes));
  return element;
}

const SVG = 'http://www.w3.org/2000/svg';

export function svg(tag, props, ...children) {
  const element = document.createElementNS(SVG, tag);
  Object.entries(props ?? {}).forEach(([name, value]) => setProp(element, name, value));
  element.append(...children.flat(Infinity));
  return element;
}

/** 안을 새로 채우되, 열어 둔 상세는 열린 채로 둔다. */
export function swap(root, ...children) {
  const opened = [...root.querySelectorAll('details[open][id]')].map((details) => details.id);
  root.replaceChildren(...children.flat(Infinity).filter((child) => !isNothing(child)).flatMap(toNodes));
  opened.forEach((id) => { const details = document.getElementById(id); if (details) details.open = true; });
}

/** 다시 그리는 동안 사라진 키보드 초점을, 같은 id로 새로 그린 단추에 돌려준다. */
export function keepFocus(paint) {
  const { id } = document.activeElement;
  paint();
  if (id && document.activeElement === document.body) document.getElementById(id)?.focus({ preventScroll: true });
}

/** 다시 그리는 동안 누른 자리가 화면에서 움직이지 않게 한다. 새로 그린 단추는 id로 찾는다. */
export function holdStill(id, paint) {
  const topOf = () => document.getElementById(id)?.getBoundingClientRect().top;
  const before = topOf();
  paint();
  const after = topOf();
  if (before !== undefined && after !== undefined) scrollBy({ top: after - before, behavior: 'instant' });
}

export const setText = (element, text) => { if (element.textContent !== text) element.textContent = text; };

export const byId = (id) => document.getElementById(id);
