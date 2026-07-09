// Core contracts shared by the engine, storage layer, and all game modules.
// Adding game #11 means: implement GameComponent, export a GameDefinition,
// and add it to the registry. Nothing else changes.

import type { ComponentType } from "react";

export type CategoryId =
  | "memory"
  | "attention"
  | "speed"
  | "problem"
  | "flexibility";

export const CATEGORIES: Record<CategoryId, { label: string; color: string }> = {
  memory: { label: "Memory", color: "#7c5cff" },
  attention: { label: "Attention", color: "#b8791c" },
  speed: { label: "Speed", color: "#e05c6e" },
  problem: { label: "Problem Solving", color: "#2aa198" },
  flexibility: { label: "Flexibility", color: "#4c8dd6" },
};

export const CATEGORY_IDS = Object.keys(CATEGORIES) as CategoryId[];

export const MIN_TIER = 1;
export const MAX_TIER = 10;

// The engine (GameShell) owns the clock, the staircase difficulty, the score
// accumulator, and result logging. A game module only renders stimuli and
// reports answers through this api.
export interface GameApi {
  // Current difficulty tier (1..10). May change mid-game via the staircase.
  difficulty: number;
  // Milliseconds left on the game clock.
  timeLeftMs: number;
  // Running score.
  score: number;
  // Report one answered trial. Feeds the score and the staircase.
  recordAnswer(correct: boolean, points: number): void;
  // Add points outside a right/wrong trial (e.g. completion bonus).
  addBonus(points: number): void;
  // Game finished before the clock (e.g. solved the whole puzzle).
  endEarly(): void;
}

export interface GameComponentProps {
  api: GameApi;
}

export interface GameDefinition {
  id: string;
  name: string;
  category: CategoryId;
  tagline: string;
  howTo: string[];
  durationMs: number;
  // A strong-but-reachable raw score, used to normalize scores to 0..1000.
  refScore: number;
  component: ComponentType<GameComponentProps>;
}

// One completed play, as persisted.
export interface StoredResult {
  id: string;
  gameId: string;
  ts: number;
  day: string; // local YYYY-MM-DD
  startTier: number;
  endTier: number;
  maxTier: number;
  score: number;
  normalized: number; // 0..1000 vs the game's refScore
  correct: number;
  wrong: number;
  durationMs: number;
}

export interface LeaderboardEntry {
  name: string;
  score: number;
  tier: number;
  ts: number;
}

export const LEADERBOARD_SIZE = 5;
