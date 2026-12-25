/**
 * Turns "which one would you take?" answers into a ranking. Players are numbers here: their
 * place in our board's order when the game started, from 0.
 *
 * The ranking starts as our order and every answer moves the two players. A pair is only asked
 * when earlier answers don't settle it already, so answers can never contradict each other and
 * the ranking always agrees with every one of them.
 */

/** Winner first. */
export type Answer = [number, number];

/** How far one place on our board is trusted, against one answer. */
const PLACE = 0.16;
const TRUST = 0.5;
const ROUNDS = 40;

/** For each player, everyone they are ahead of by an answer, or by a chain of answers. */
function aheadOf(count: number, answers: Answer[]): Set<number>[] {
  const direct = Array.from({ length: count }, () => [] as number[]);
  answers.forEach(([winner, loser]) => direct[winner].push(loser));
  return direct.map((_, player) => {
    const found = new Set<number>();
    const todo = [player];
    while (todo.length) for (const next of direct[todo.pop()!]) if (!found.has(next)) { found.add(next); todo.push(next); }
    return found;
  });
}

/** A strength per player: our order, moved by the answers (a Bradley-Terry fit with a prior). */
function strengths(count: number, answers: Answer[]): number[] {
  const start = Array.from({ length: count }, (_, i) => -i * PLACE);
  const now = [...start];
  for (let round = 0; round < ROUNDS; round++) {
    const slope = now.map((value, i) => (start[i] - value) * TRUST);
    const curve = now.map(() => TRUST);
    for (const [winner, loser] of answers) {
      const upset = 1 / (1 + Math.exp(now[winner] - now[loser]));
      slope[winner] += upset;
      slope[loser] -= upset;
      curve[winner] += upset * (1 - upset);
      curve[loser] += upset * (1 - upset);
    }
    now.forEach((_, i) => { now[i] += (0.6 * slope[i]) / curve[i]; });
  }
  return now;
}

/** Everyone from best to worst. */
export function rankPlayers(count: number, answers: Answer[]): number[] {
  const strength = strengths(count, answers);
  const ahead = aheadOf(count, answers);
  const left = new Set(Array.from({ length: count }, (_, i) => i));
  const order: number[] = [];
  while (left.size) {
    const free = [...left].filter((p) => ![...left].some((other) => ahead[other].has(p)));
    const best = free.reduce((a, b) => (strength[b] > strength[a] ? b : a));
    order.push(best);
    left.delete(best);
  }
  return order;
}

const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/**
 * The next two players to ask about, or null when the whole order is settled. Prefers players
 * who are close together, near the top, and have not come up much.
 */
export function nextPair(count: number, answers: Answer[], skipped: [number, number][] = [], random = Math.random): [number, number] | null {
  const order = rankPlayers(count, answers);
  const ahead = aheadOf(count, answers);
  const asked = [...answers, ...skipped];
  const seen = Array.from({ length: count }, () => 0);
  asked.forEach((pair) => pair.forEach((p) => { seen[p]++; }));
  const recent = new Set(asked.length ? [...(answers.at(-1) ?? []), ...(skipped.at(-1) ?? [])] : []);
  const passed = new Set(skipped.map(([a, b]) => pairKey(a, b)));

  const options: { pair: [number, number]; score: number }[] = [];
  order.forEach((a, i) => order.slice(i + 1).forEach((b, j) => {
    if (ahead[a].has(b) || ahead[b].has(a) || passed.has(pairKey(a, b))) return;
    const near = Math.exp(-j / 5);
    const top = 1 / (1 + i / count);
    const fresh = 1 / ((1 + seen[a]) * (1 + seen[b]));
    const repeat = recent.has(a) || recent.has(b) ? 0.1 : 1;
    options.push({ pair: [a, b], score: near * top * fresh * repeat * (0.4 + 0.6 * random()) });
  }));
  if (!options.length) return null;
  const { pair: [a, b] } = options.reduce((x, y) => (y.score > x.score ? y : x));
  // The side says nothing about who is ranked higher.
  return random() < 0.5 ? [a, b] : [b, a];
}
