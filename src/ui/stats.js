// 통계 화면: 내 사주의 자리와 비교, 풀이마다 얼마나 흔한지, 좋은 말과 안 좋은 말, 모두가 듣는 말
import { averageOverlap } from '../engine/reading.js';
import { amountsView } from './amounts.js';
import { createCloth } from './cloth.js';
import { commonView } from './common.js';
import { byId, setText, swap } from './dom.js';
import { mixtureView } from './mixture.js';
import { themesView } from './themes.js';

const SECTIONS = Object.freeze({ 'common-body': commonView, 'mixture-body': mixtureView, 'amounts-body': amountsView, 'themes-body': themesView });

/** onPick은 지도에서 사주 하나를 골랐을 때 하는 일. */
export function createStats({ onPick }) {
  let cloth = null;

  function draw(view) {
    const { reading, census } = view;
    cloth = cloth ?? createCloth(byId('cloth'), onPick);
    setText(byId('overlap-title'), `아무 사주나 골라도 풀이 ${reading.length}개 중 평균 ${averageOverlap(reading, census).toFixed(1)}개가 같다`);
    cloth.show(view);
    Object.entries(SECTIONS).forEach(([id, section]) => swap(byId(id), section(view)));
  }

  return { draw };
}
