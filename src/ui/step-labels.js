// 과정: 신살과 합·충. 규칙을 모두 대 보고, 하나를 고르면 뜻과 조견표에서 본 줄을 보여준다
import { explainLabel } from '../engine/explain.js';
import { LABELS, attachedLabels, findMatches, labelsShown, rowsInUse, ruleTable } from '../engine/labels.js';
import { LABEL_MEANINGS } from '../engine/meanings/labels.js';
import { criteriaView } from './criteria.js';
import { byId, h } from './dom.js';
import { more } from './parts.js';

const keyOf = (item) => `label:${item.name}`;

/** 지금 기준에서 보는 신살을 흔한 것부터, 그리고 그중 이 사주에 든 것. */
function labelsOf({ chart, criteria, census }) {
  const shown = [...labelsShown(criteria.scope)].sort((a, b) => census.count(keyOf(b)) - census.count(keyOf(a)));
  return { shown, attached: attachedLabels(shown, chart.pillars, criteria) };
}

const labelButton = (isMine) => (item) => h('li', {}, h('button', {
  type: 'button', class: isMine ? 'label on' : 'label', id: `label-${item.name}`, 'data-label': item.name, 'aria-pressed': 'false', 'aria-controls': 'label-panel',
}, h('span', {}, item.name, isMine && h('span', { class: 'hidden' }, ', 이 사주에 있음'))));

/** 조견표 전체. 이 사주가 보는 줄만 진하다. */
function ruleList(item, { chart, criteria }) {
  const { title, rows } = ruleTable(item);
  const used = new Set(rowsInUse(item, chart.pillars, criteria));
  return [
    h('h4', {}, title),
    h('ul', { class: rows[0].then ? 'rules' : 'rules short' }, rows.map(({ when, then }, i) => h('li', { class: used.has(i) ? 'used' : null },
      h('b', {}, when), then && h('span', {}, then), used.has(i) && h('span', { class: 'hidden' }, ', 이 사주가 보는 줄')))),
  ];
}

function panel(item, view) {
  const matches = findMatches(item, view.chart.pillars, view.criteria);
  const found = matches.length > 0 ? explainLabel(item, view.chart.pillars, matches) : ['이 사주에는 없음'];
  return [
    h('h3', {}, item.name),
    h('p', { class: 'gist' }, LABEL_MEANINGS[item.name].text),
    found.map((text) => h('p', {}, text)),
    ruleList(item, view),
  ];
}

/** 사용자가 고른 신살. 고른 적이 없거나 지금 기준에서 빠졌으면 이 사주에 든 것 가운데 가장 흔한 것. */
export function labelToShow(name, view) {
  const { shown, attached } = labelsOf(view);
  return shown.some((item) => item.name === name) ? name : (attached[0] ?? shown[0]).name;
}

/** 규칙을 목록 옆에 놓을 만큼 넓은 화면. */
export const RULE_BESIDE = '(min-width: 1024px)';

/** 고른 신살의 규칙을 펼친다. 넓으면 옆에, 좁으면 목록 바로 아래에. */
export function paintLabel(name, view) {
  document.querySelectorAll('[data-label]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.label === name)));
  const opened = h('div', { class: 'label-panel', id: 'label-panel', role: 'region', 'aria-label': '고른 신살의 규칙' }, panel(LABELS.find((item) => item.name === name), view));
  byId('label-side').replaceChildren(opened);
}

export function labelsView(view) {
  const { shown, attached } = labelsOf(view);
  const others = shown.filter((item) => !attached.includes(item));
  return [
    h('div', { class: 'label-grid' },
      h('ul', { class: 'labels', 'aria-label': '신살과 합·충' }, attached.map(labelButton(true)), others.map(labelButton(false))),
      h('div', { id: 'label-side' })),
    more('more-labels', '유파마다 다른 기준', criteriaView(view.criteria)),
  ];
}
