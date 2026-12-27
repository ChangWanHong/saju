// 화면에서 고른 것. {type: 'fact', id: 말의 열쇠}, {type: 'char', id: 's2'} 또는 null

/** 같은 것을 다시 누르면 푼다. */
export const toggle = (current, next) => (current?.type === next.type && current.id === next.id ? null : next);

/** 다시 계산해 사라진 말이나 빈칸이 된 글자는 고른 것에서 뺀다. */
export function keepIfPresent(selection, facts, pillars) {
  if (selection?.type === 'fact') return facts.has(selection.id) ? selection : null;
  if (selection?.type === 'char') return pillars[Number(selection.id[1])] === null ? null : selection;
  return null;
}

/** 고른 것에서 뻗는 글자와 말의 이음. */
export function linksOf(selection, facts) {
  if (!selection) return [];
  if (selection.type === 'fact') return facts.get(selection.id).chars.map((char) => ({ char, key: selection.id }));
  return [...facts.values()].filter((fact) => fact.chars.includes(selection.id)).map((fact) => ({ char: selection.id, key: fact.key }));
}

/** 많은 사주가 듣는 말부터. */
export const byCommonness = (reading, census) => [...reading].sort((a, b) => census.count(b.key) - census.count(a.key));
