// 지도를 캔버스에 찍는다. 색은 CSS 변수에서 읽어 밝은 화면과 어두운 화면을 따라간다.
import { SIDE, indexAt } from '../engine/field.js';

const OPAQUE = 255;
const CLOTH_STOPS = ['--cloth-0', '--cloth-1', '--cloth-2', '--cloth-3', '--cloth-4', '--cloth-5'];

/** CSS 변수의 색을 지금 테마로 풀어 [r, g, b]로. */
export function cssColor(name) {
  const probe = document.createElement('i');
  probe.style.color = `var(${name})`;
  // 고대비 모드가 색을 바꿔치기하지 않게. 지도의 색은 곧 숫자다
  probe.style.forcedColorAdjust = 'none';
  document.body.append(probe);
  const channels = getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).map(Number);
  probe.remove();
  return channels;
}

const blend = (from, to, t) => from.map((channel, i) => Math.round(channel + (to[i] - channel) * t));

function pickTone(stops, t) {
  const position = Math.min(1, Math.max(0, t)) * (stops.length - 1);
  const index = Math.min(stops.length - 2, Math.floor(position));
  return blend(stops[index], stops[index + 1], position - index);
}

/** 겹치는 말이 0개, 1개, … size개일 때의 천 색. low 이하와 high 이상은 끝 색이다. */
export function clothColors({ low, high }, size) {
  const stops = CLOTH_STOPS.map(cssColor);
  return Array.from({ length: size + 1 }, (_, count) => pickTone(stops, (count - low) / (high - low)));
}

export const rgbText = (color) => `rgb(${color.join(' ')})`;

/** 사주마다 field의 값에 맞는 색을 점 하나로 찍는다. */
export function paintField(canvas, field, colors, hasHour) {
  const context = canvas.getContext('2d');
  const image = context.createImageData(SIDE, SIDE);
  const pixels = new DataView(image.data.buffer);
  const packed = colors.map(([r, g, b]) => ((r << 24) | (g << 16) | (b << 8) | OPAQUE) >>> 0);
  for (let y = 0; y < SIDE; y += 1) {
    for (let x = 0; x < SIDE; x += 1) pixels.setUint32((y * SIDE + x) * 4, packed[field[indexAt(x, y, hasHour)]]);
  }
  context.putImageData(image, 0, 0);
}

/** 밝은 화면과 어두운 화면이 바뀔 때마다 부른다. 테마를 다시 적어도 색이 그대로면 부르지 않는다. */
export function watchTheme(callback) {
  const tone = () => cssColor('--page').join();
  let before = tone();
  const check = () => {
    const now = tone();
    if (now === before) return;
    before = now;
    callback();
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', check);
  new MutationObserver(check).observe(document.documentElement, { attributeFilter: ['data-theme'] });
}
