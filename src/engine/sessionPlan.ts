// Assembles today's suggested session: 4 games, weighted toward the user's
// weaker categories, seeded by the date so the plan is stable across
// reloads within a day.

import { currentScores } from "./scoring";
import { getResults, getSessionState, setSessionState, todayKey } from "./storage";
import type { GameDefinition, CategoryId } from "./types";
import { CATEGORY_IDS } from "./types";

export const SESSION_SIZE = 4;

// Small deterministic PRNG (mulberry32) seeded from a string.
function seededRng(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted<T>(items: T[], weights: number[], rng: () => number): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function planSession(games: GameDefinition[]): string[] {
  const rng = seededRng("session:" + todayKey());
  const results = getResults();
  const { byCategory } = currentScores(results, games);

  // Category weight: unplayed categories weigh most; otherwise weaker
  // categories (lower index) weigh more.
  const catWeight = (cat: CategoryId): number => {
    const score = byCategory[cat];
    if (score === undefined) return 1200;
    return Math.max(100, 1100 - score);
  };

  // Within a category, prefer the game played less recently.
  const lastPlayed = new Map<string, number>();
  for (const r of results) {
    lastPlayed.set(r.gameId, Math.max(lastPlayed.get(r.gameId) ?? 0, r.ts));
  }

  const chosen: string[] = [];
  const usedCategories = new Map<CategoryId, number>();

  while (chosen.length < Math.min(SESSION_SIZE, games.length)) {
    const cats = CATEGORY_IDS.filter(
      (c) =>
        games.some((g) => g.category === c && !chosen.includes(g.id)) &&
        (usedCategories.get(c) ?? 0) < 2
    );
    const cat = pickWeighted(
      cats,
      cats.map((c) => catWeight(c) / ((usedCategories.get(c) ?? 0) + 1) ** 2),
      rng
    );
    const candidates = games.filter(
      (g) => g.category === cat && !chosen.includes(g.id)
    );
    candidates.sort(
      (a, b) => (lastPlayed.get(a.id) ?? 0) - (lastPlayed.get(b.id) ?? 0)
    );
    // Mostly take the least-recently played, occasionally the other.
    const pick =
      candidates.length > 1 && rng() < 0.25 ? candidates[1] : candidates[0];
    chosen.push(pick.id);
    usedCategories.set(cat, (usedCategories.get(cat) ?? 0) + 1);
  }
  return chosen;
}

export function getOrCreateTodaySession(games: GameDefinition[]) {
  const existing = getSessionState();
  if (existing) return existing;
  const state = {
    day: todayKey(),
    gameIds: planSession(games),
    completed: [],
  };
  setSessionState(state);
  return state;
}
