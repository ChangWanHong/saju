// 간지와 오행 기본표. 오행 순서: 목0 화1 토2 금3 수4

export const STEMS = Object.freeze([...'갑을병정무기경신임계']);
export const BRANCHES = Object.freeze([...'자축인묘진사오미신유술해']);
export const STEMS_HANJA = Object.freeze([...'甲乙丙丁戊己庚辛壬癸']);
export const BRANCHES_HANJA = Object.freeze([...'子丑寅卯辰巳午未申酉戌亥']);
export const ELEMENTS = Object.freeze(['목', '화', '토', '금', '수']);
export const PILLARS = Object.freeze(['연주', '월주', '일주', '시주']);

export const YEAR = 0;
export const MONTH = 1;
export const DAY = 2;
export const HOUR = 3;

export const STEM_ELEMENT = Object.freeze([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
export const BRANCH_ELEMENT = Object.freeze([4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4]);
// 지지의 본기(대표 천간): 자-계 축-기 인-갑 묘-을 진-무 사-병 오-정 미-기 신-경 유-신 술-무 해-임
export const BRANCH_MAIN_STEM = Object.freeze([9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]);

export const CYCLE = 60;

/** 0 이상의 나머지. */
export const mod = (value, size) => ((value % size) + size) % size;

export const stemOf = (ganji) => ganji % 10;
export const branchOf = (ganji) => ganji % 12;

/** 천간과 지지 번호로 60갑자 순번(0~59)을 찾는다. 둘의 홀짝이 같아야 한다. */
export function ganjiFrom(stem, branch) {
  if ((stem - branch) % 2 !== 0) throw new RangeError(`60갑자에 없는 짝: ${STEMS[stem]}${BRANCHES[branch]}`);
  return mod(6 * stem - 5 * branch, CYCLE);
}

export const ganjiName = (ganji) => STEMS[stemOf(ganji)] + BRANCHES[branchOf(ganji)];
export const ganjiHanja = (ganji) => STEMS_HANJA[stemOf(ganji)] + BRANCHES_HANJA[branchOf(ganji)];

/** '갑자' 같은 이름을 순번으로. */
export function ganjiIndex(name) {
  const stem = STEMS.indexOf(name[0]);
  const branch = BRANCHES.indexOf(name[1]);
  if (stem < 0 || branch < 0) throw new RangeError(`모르는 간지: ${name}`);
  return ganjiFrom(stem, branch);
}
