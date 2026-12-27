// 신살을 세는 기준. 유파마다 다른 세 가지를 바꿔 볼 수 있다.
import { h } from './dom.js';

const GROUPS = [
  { name: 'scope', title: '신살 범위', options: [['broad', '전체'], ['narrow', '유명한 것만']] },
  { name: 'pairs', title: '합·충 범위', options: [['all', '모든 기둥'], ['adjacent', '옆 기둥만']] },
  { name: 'base', title: '살 기준', options: [['both', '연지·일지'], ['year', '연지만']] },
];

const option = (group, criteria) => ([value, text]) => {
  const id = `labels-${group.name}-${value}`;
  return h('label', { for: id },
    h('input', { type: 'radio', id, name: `labels-${group.name}`, value, 'data-criterion': group.name, checked: criteria[group.name] === value }),
    h('span', {}, text));
};

export const criteriaView = (criteria) => h('div', { class: 'criteria' },
  GROUPS.map((group) => h('fieldset', {}, h('legend', {}, group.title), h('div', { class: 'segments' }, group.options.map(option(group, criteria))))));
