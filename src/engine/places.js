// 네 기둥이 맡는 관계와 때(궁위). 같은 말이라도 어느 기둥에 걸리느냐로 풀이가 달라진다.

/** 연주, 월주, 일주, 시주 순서 */
const PLACES = Object.freeze(['집안·초년', '직장·청년기', '배우자·중년', '자식·말년']);

/** 말이 걸린 글자들이 어느 관계와 때에 드러나는지. 네 기둥에 다 걸리면 평생이다. */
export function placesOf(chars) {
  const places = PLACES.filter((_, position) => chars.some((char) => Number(char[1]) === position));
  return places.length === PLACES.length ? ['평생'] : places;
}
