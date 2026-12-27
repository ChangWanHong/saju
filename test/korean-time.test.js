import test from 'node:test';
import assert from 'node:assert/strict';
import { utcToWall, wallToUtc } from '../src/engine/korean-time.js';

const SEOUL = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Seoul', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
});
const intlWall = (utc) => Object.fromEntries(SEOUL.formatToParts(utc).filter((p) => p.type !== 'literal').map((p) => [p.type, Number(p.value)]));

test('1912~2050년 한국 시계는 표준 시간대 자료와 같다', () => {
  for (let utc = Date.UTC(1912, 0, 1); utc < Date.UTC(2051, 0, 1); utc += 11 * 3_600_000) {
    const { year, month, day, hour, minute } = utcToWall(utc);
    assert.deepEqual({ year, month, day, hour, minute }, intlWall(utc), new Date(utc).toISOString());
  }
});

test('시계 시각을 세계시로 바꿨다가 되돌리면 같다', () => {
  for (let i = 0; i < 4000; i += 1) {
    const wall = utcToWall(Date.UTC(1912, 0, 2) + i * 12.7 * 86_400_000);
    assert.deepEqual(utcToWall(wallToUtc(wall).utc), wall);
  }
});

test('서머타임과 30분 늦은 표준시 기간', () => {
  const summer88 = wallToUtc({ year: 1988, month: 7, day: 15, hour: 14, minute: 0 });
  assert.deepEqual([summer88.offset, summer88.dst], [600, true]);
  const summer57 = wallToUtc({ year: 1957, month: 7, day: 15, hour: 14, minute: 0 });
  assert.deepEqual([summer57.offset, summer57.dst], [570, true]);
  const winter57 = wallToUtc({ year: 1957, month: 1, day: 15, hour: 14, minute: 0 });
  assert.deepEqual([winter57.offset, winter57.dst], [510, false]);
  const today = wallToUtc({ year: 2020, month: 7, day: 15, hour: 14, minute: 0 });
  assert.deepEqual([today.offset, today.dst, today.irregular], [540, false, null]);
});

test('시계를 돌린 날의 없는 시각과 두 번 지난 시각을 알린다', () => {
  assert.equal(wallToUtc({ year: 1988, month: 5, day: 8, hour: 2, minute: 30 }).irregular, 'skipped');
  assert.equal(wallToUtc({ year: 1988, month: 10, day: 9, hour: 2, minute: 30 }).irregular, 'repeated');
});
