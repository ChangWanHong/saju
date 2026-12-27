// 풀이를 묶는 네 주제. 유파마다 표현은 달라도 공통으로 하는 말을 골라 적었다.

/** 화면에 놓는 순서대로. */
export const TOPICS = Object.freeze([
  { id: 'self', title: '성격' },
  { id: 'work', title: '일·돈·공부' },
  { id: 'people', title: '사람' },
  { id: 'care', title: '조심할 일' },
]);

/** 말 하나: 주제, 한 줄 풀이, 자세한 풀이 */
export const meaning = (topic, text, detail) => Object.freeze({ topic, text, detail });
