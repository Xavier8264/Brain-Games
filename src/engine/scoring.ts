// Derived scores. Raw game scores are normalized against each game's
// refScore to a 0..1000 "index" (recency-weighted, like a simplified
// performance index), then rolled up per category and overall.

import type { CategoryId, GameDefinition, StoredResult } from "./types";
import { CATEGORY_IDS } from "./types";

export function normalizeScore(score: number, refScore: number): number {
  return Math.max(0, Math.min(1000, Math.round((score / refScore) * 1000)));
}

// Recency-weighted average of a game's normalized scores (newest last).
const EMA_ALPHA = 0.35;

export function gameIndex(results: StoredResult[]): number | null {
  if (!results.length) return null;
  let ema = results[0].normalized;
  for (let i = 1; i < results.length; i++) {
    ema = ema + EMA_ALPHA * (results[i].normalized - ema);
  }
  return Math.round(ema);
}

export interface CategoryScores {
  byCategory: Partial<Record<CategoryId, number>>;
  overall: number | null;
}

export function currentScores(
  results: StoredResult[],
  games: GameDefinition[]
): CategoryScores {
  const byCategory: Partial<Record<CategoryId, number>> = {};
  for (const cat of CATEGORY_IDS) {
    const indices: number[] = [];
    for (const game of games.filter((g) => g.category === cat)) {
      const idx = gameIndex(
        results.filter((r) => r.gameId === game.id).sort((a, b) => a.ts - b.ts)
      );
      if (idx !== null) indices.push(idx);
    }
    if (indices.length) {
      byCategory[cat] = Math.round(
        indices.reduce((a, b) => a + b, 0) / indices.length
      );
    }
  }
  const vals = Object.values(byCategory) as number[];
  return {
    byCategory,
    overall: vals.length
      ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
      : null,
  };
}

// Day-by-day category history for the dashboard chart. For each day with
// any plays, a category's point is the mean normalized score of that day's
// plays in the category, carried forward so lines stay continuous.
export interface HistoryPoint {
  day: string;
  byCategory: Partial<Record<CategoryId, number>>;
}

export function categoryHistory(
  results: StoredResult[],
  games: GameDefinition[]
): HistoryPoint[] {
  const gameCat = new Map(games.map((g) => [g.id, g.category]));
  const days = [...new Set(results.map((r) => r.day))].sort();
  const points: HistoryPoint[] = [];
  const carried: Partial<Record<CategoryId, number>> = {};

  for (const day of days) {
    const todays = results.filter((r) => r.day === day);
    for (const cat of CATEGORY_IDS) {
      const scores = todays
        .filter((r) => gameCat.get(r.gameId) === cat)
        .map((r) => r.normalized);
      if (scores.length) {
        carried[cat] = Math.round(
          scores.reduce((a, b) => a + b, 0) / scores.length
        );
      }
    }
    points.push({ day, byCategory: { ...carried } });
  }
  return points;
}
