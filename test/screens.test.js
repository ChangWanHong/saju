import test from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS, screenFor } from '../src/app/screens.js';

test('주소의 이름이 가리키는 화면을 고른다', () => {
  assert.deepEqual(SCREENS, ['start', 'reading', 'process', 'stats']);
  for (const name of SCREENS) assert.equal(screenFor(`#${name}`, true), name);
});

test('결과가 없거나 모르는 이름이면 첫 화면이다', () => {
  for (const hash of ['', '#', '#reading', '#stats']) assert.equal(screenFor(hash, false), 'start');
  for (const hash of ['', '#', '#top', '#constructor', '#Reading']) assert.equal(screenFor(hash, true), 'start');
});
