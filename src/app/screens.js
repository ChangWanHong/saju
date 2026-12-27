// 화면 네 개 가운데 하나만 보여준다. 어느 것인지는 주소의 #이름이 정해서, 뒤로 가기가 그대로 통한다.
import { byId } from '../ui/dom.js';

export const SCREENS = Object.freeze(['start', 'reading', 'process', 'stats']);

/** 주소가 가리키는 화면. 보여줄 결과가 없거나 모르는 이름이면 첫 화면이다. */
export function screenFor(hash, hasResult) {
  const name = hash.slice(1);
  return hasResult && SCREENS.includes(name) ? name : 'start';
}

const viewOf = (name) => byId(`view-${name}`);
const scrollToTop = (top) => scrollTo({ top, behavior: 'instant' });

function reveal(name) {
  SCREENS.forEach((one) => { viewOf(one).hidden = one !== name; });
  byId('bar').hidden = name === 'start';
  byId('bar').querySelectorAll('nav a').forEach((link) => {
    if (link.hash === `#${name}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

/** 전에 누르던 단추가 있으면 거기에, 없으면 제목에 초점을 둔다. 그리다 실패한 화면에는 제목이 없다. */
function focusIn(view, id) {
  const held = id ? byId(id) : null;
  (view.contains(held) ? held : view.querySelector('h1'))?.focus({ preventScroll: true });
}

/** hasResult는 결과가 있는지, draw는 화면이 보인 뒤에 그 안을 그리는 일. */
export function createScreens({ hasResult, draw }) {
  /** 화면마다 보던 자리와 초점. 첫 화면은 뺀다. 입력칸에 초점이 가면 휴대폰 자판이 튀어나온다. */
  const places = new Map();
  let shown = 'start';

  /** 화면을 바꾼다. 전에 보던 화면이면 보던 자리에서 잇는다. */
  function show(name) {
    if (name === shown) return;
    if (shown !== 'start') places.set(shown, { top: scrollY, id: document.activeElement?.id });
    reveal(name);
    shown = name;
    draw(name);
    const { top = 0, id = '' } = places.get(name) ?? {};
    scrollToTop(top);
    focusIn(viewOf(name), id);
  }

  /** 주소를 따라간다. 결과가 없어 못 보여주는 이름이면 주소도 첫 화면으로 고쳐, 풀이를 본 뒤 뒤로 가기가 입력으로 돌아온다. */
  function follow() {
    const name = screenFor(location.hash, hasResult());
    if (name === 'start' && SCREENS.includes(location.hash.slice(1)) && location.hash !== '#start') location.replace('#start');
    show(name);
  }

  /** 이름으로 간다. 주소가 이미 그 이름이면 브라우저가 알려 주지 않으므로 바로 바꾼다. */
  function go(name) {
    if (location.hash !== `#${name}`) location.hash = name;
    follow();
  }

  history.scrollRestoration = 'manual';
  addEventListener('hashchange', follow);
  return { follow, go, forgetPlaces: () => places.clear(), current: () => shown };
}
