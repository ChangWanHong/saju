// 풀이 화면: 맨 위에 여덟 글자와 나, 그 아래 주제마다 풀이. 근거는 이름만 두고, 누르면 그 자리에서 펼친다.
import { TOPICS } from '../engine/meanings/topics.js';
import { boardView } from './board.js';
import { byId, h, swap } from './dom.js';
import { evidenceView } from './evidence.js';
import { luckFact, luckView } from './luck.js';

const whyId = (key) => `why-${key}`;
const slotId = (key) => `evidence-${key}`;

/** 근거의 이름이 적힌 단추와, 근거가 펼쳐질 자리. */
const source = ({ key, title }) => [
  h('button', { type: 'button', class: 'why', id: whyId(key), 'data-why': key, 'aria-expanded': 'false', 'aria-controls': slotId(key), 'aria-label': `${title} 근거` }, h('span', {}, title)),
  h('div', { class: 'slot', id: slotId(key) }),
];

const headView = (me, { chart }) => h('div', { class: 'head wrap' },
  boardView(chart.pillars),
  h('div', {}, h('h1', { id: 'reading-title', tabindex: -1 }, me.text), h('p', {}, me.detail), source(me)));

const entry = (fact) => h('li', { class: 'entry' }, h('h3', {}, fact.text), h('p', {}, fact.detail), source(fact));

const topicView = ({ id, title, facts }) => h('section', { class: 'topic wrap', 'aria-labelledby': `topic-${id}` },
  h('h2', { id: `topic-${id}` }, title), h('ul', { class: 'entries' }, facts.map(entry)));

const isOpen = (key) => byId(whyId(key)).getAttribute('aria-expanded') === 'true';
const factOf = (key, view) => (key === 'luck' ? luckFact(view) : view.facts.get(key));

/** 근거를 펼치거나 접는다. */
export function setEvidence(key, view, open = !isOpen(key)) {
  byId(whyId(key)).setAttribute('aria-expanded', String(open));
  swap(byId(slotId(key)), open ? evidenceView(factOf(key, view), view) : []);
}

/** 다시 그려도 펼쳐 둔 근거는 펼친 채로 둔다. */
export function drawReading(view) {
  const opened = [...document.querySelectorAll('.why[aria-expanded="true"]')].map((button) => button.dataset.why);
  const [me, ...rest] = view.reading;
  const topics = TOPICS.map((topic) => ({ ...topic, facts: rest.filter((fact) => fact.topic === topic.id) })).filter(({ facts }) => facts.length > 0);
  swap(byId('view-reading'), headView(me, view), topics.map(topicView), luckView(view, source));
  opened.filter((key) => byId(whyId(key))).forEach((key) => setEvidence(key, view, true));
}
