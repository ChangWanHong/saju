// 과정 화면: 여덟 글자, 글자와 풀이의 연결, 십성과 오행, 신살과 합·충, 강약
import { byId, holdStill, swap } from './dom.js';
import { isWide, loomView } from './loom.js';
import { createLoomControl } from './loom-control.js';
import { RULE_BESIDE, labelToShow, labelsView, paintLabel } from './step-labels.js';
import { pillarsView } from './step-pillars.js';
import { relationsView } from './step-relations.js';
import { strengthView } from './step-strength.js';

const SECTIONS = Object.freeze({
  'pillars-body': pillarsView, 'loom-body': loomView, 'relations-body': relationsView, 'labels-body': labelsView, 'strength-body': strengthView,
});

/** goToReading은 풀이 화면의 그 풀이로 가는 일. */
export function createProcess({ goToReading }) {
  const loom = createLoomControl();
  let view = null;
  let chosenLabel = null;

  const paintChosenLabel = () => paintLabel(labelToShow(chosenLabel, view), view);
  matchMedia(RULE_BESIDE).addEventListener('change', () => { if (view) paintChosenLabel(); });

  function draw(next) {
    view = next;
    Object.entries(SECTIONS).forEach(([id, section]) => swap(byId(id), section(view)));
    loom.draw(view);
    paintChosenLabel();
  }

  /** 누른 단추에 적힌 글자, 풀이, 신살을 고른다. 좁은 화면에는 근거를 놓을 자리가 없어 풀이는 풀이 화면에서 본다. */
  function press(pressed) {
    const { char, fact, label } = pressed.dataset;
    if (char) loom.pickChar(char, pressed);
    if (fact && isWide()) loom.pickFact(fact, pressed);
    if (fact && !isWide()) goToReading(fact);
    if (label) {
      chosenLabel = label;
      holdStill(pressed.id, paintChosenLabel);
    }
  }

  function forget() {
    chosenLabel = null;
    loom.forget();
  }

  return { draw, press, forget, close: loom.close };
}
