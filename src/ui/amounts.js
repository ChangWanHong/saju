// 좋은 말과 안 좋은 말을 몇 개씩 듣는지의 분포
import { percentText } from '../engine/wording.js';
import { h } from './dom.js';
import { more, number, row, table } from './parts.js';

/** 이보다 드문 개수는 막대로 그려도 보이지 않아 숫자를 적지 않는다. */
const WORTH_DRAWING = 0.0005;

const averageOf = (histogram, total) => histogram.reduce((sum, count, i) => sum + count * i, 0) / total;
const countMine = (reading, tone) => reading.filter((fact) => fact.source === '신살' && fact.tone === tone).length;
const columnKind = (isMine, isPeak) => [isMine && 'mine', isPeak && 'peak'].filter(Boolean).join(' ') || null;

/** 개수마다 기둥 하나. 이 사주가 든 기둥만 붉다. highest는 두 그림을 통틀어 가장 높은 비율. */
function histogram(title, counts, mine, { total, last, highest }) {
  const most = counts.indexOf(Math.max(...counts));
  const columns = Array.from({ length: last + 1 }, (_, i) => {
    const share = (counts[i] ?? 0) / total;
    return h('li', { class: columnKind(i === mine, i === most), vars: { height: share / highest } },
      h('small', {}, share > WORTH_DRAWING || i === mine ? percentText(share) : ''), share > 0 && h('b'), h('span', {}, String(i)));
  });
  return h('figure', { class: 'histogram' },
    h('figcaption', {}, title, h('span', {}, `이 사주는 ${mine}개`)),
    h('ol', { role: 'img', 'aria-label': `${title}의 개수 분포. ${most}개인 사주가 가장 많고, 이 사주는 ${mine}개` }, columns));
}

function amountTable({ good, bad, total }) {
  const cell = (count) => (count === undefined ? '' : `${number(count)}개 (${percentText(count / total)})`);
  return h('div', { class: 'scroll' }, table({}, ['개수', '좋은 말', '안 좋은 말'],
    Array.from({ length: Math.max(good.length, bad.length) }, (_, i) => row(`${i}개`, cell(good[i]), cell(bad[i])))));
}

export function amountsView({ census, reading }) {
  const { good, bad, total } = census;
  const mine = { good: countMine(reading, 'good'), bad: countMine(reading, 'bad') };
  const [goodMean, badMean] = [good, bad].map((counts) => averageOf(counts, total).toFixed(1));
  const seen = (counts) => Math.max(...counts.map((count, i) => (count / total > WORTH_DRAWING ? i : 0)));
  const frame = { total, last: Math.max(seen(good), seen(bad), mine.good, mine.bad), highest: Math.max(...good, ...bad) / total };
  return [
    h('h2', { id: 'amounts-title' }, `좋은 말 평균 ${goodMean}개, 안 좋은 말 평균 ${badMean}개`),
    h('div', { class: 'histograms' }, histogram('좋은 말', good, mine.good, frame), histogram('안 좋은 말', bad, mine.bad, frame)),
    more('more-amounts', '개수별 사주 수', amountTable(census)),
  ];
}
