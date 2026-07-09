// Single-document localStorage persistence. Everything the app remembers
// lives under one key, so a profile reset is one removeItem call and the
// data survives dev-server restarts for free.

import {
  LEADERBOARD_SIZE,
  MIN_TIER,
  type LeaderboardEntry,
  type StoredResult,
} from "./types";

const KEY = "neuro-arcade:v1";

export interface SessionState {
  day: string;
  gameIds: string[];
  completed: string[];
}

interface StoreData {
  version: 1;
  createdAt: number;
  results: StoredResult[];
  leaderboards: Record<string, LeaderboardEntry[]>;
  startTiers: Record<string, number>;
  streak: { count: number; lastDay: string };
  session: SessionState | null;
}

function emptyStore(): StoreData {
  return {
    version: 1,
    createdAt: Date.now(),
    results: [],
    leaderboards: {},
    startTiers: {},
    streak: { count: 0, lastDay: "" },
    session: null,
  };
}

let cache: StoreData | null = null;

function load(): StoreData {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      cache = JSON.parse(raw) as StoreData;
      return cache;
    }
  } catch {
    // Corrupt data -> start fresh rather than crash the app.
  }
  cache = emptyStore();
  return cache;
}

function save(): void {
  if (cache) localStorage.setItem(KEY, JSON.stringify(cache));
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
}

function dayBefore(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  return todayKey(new Date(y, m - 1, d - 1));
}

export function getResults(): StoredResult[] {
  return [...load().results];
}

export function getResultsForGame(gameId: string): StoredResult[] {
  return load().results.filter((r) => r.gameId === gameId);
}

export function getPersonalBest(gameId: string): number | null {
  const scores = getResultsForGame(gameId).map((r) => r.score);
  return scores.length ? Math.max(...scores) : null;
}

export function getStartTier(gameId: string): number {
  return load().startTiers[gameId] ?? MIN_TIER;
}

export function getStreak(): { count: number; lastDay: string } {
  const s = load().streak;
  // A streak is only alive if the last play was today or yesterday.
  const today = todayKey();
  if (s.lastDay === today || s.lastDay === dayBefore(today)) return { ...s };
  return { count: 0, lastDay: s.lastDay };
}

export function getLeaderboard(gameId: string): LeaderboardEntry[] {
  return [...(load().leaderboards[gameId] ?? [])];
}

// A score qualifies if the board has room or it beats the current 5th place.
export function qualifiesForLeaderboard(gameId: string, score: number): boolean {
  if (score <= 0) return false;
  const board = getLeaderboard(gameId);
  if (board.length < LEADERBOARD_SIZE) return true;
  return score > board[board.length - 1].score;
}

export function addLeaderboardEntry(gameId: string, entry: LeaderboardEntry): LeaderboardEntry[] {
  const store = load();
  const board = [...(store.leaderboards[gameId] ?? []), entry];
  board.sort((a, b) => b.score - a.score || a.ts - b.ts);
  store.leaderboards[gameId] = board.slice(0, LEADERBOARD_SIZE);
  save();
  return [...store.leaderboards[gameId]];
}

export interface RecordOutcome {
  isPersonalBest: boolean;
  qualifiesLeaderboard: boolean;
  previousBest: number | null;
}

export function recordResult(result: StoredResult, nextStartTier: number): RecordOutcome {
  const store = load();
  const previousBest = getPersonalBest(result.gameId);
  const qualifies = qualifiesForLeaderboard(result.gameId, result.score);

  store.results.push(result);
  store.startTiers[result.gameId] = nextStartTier;

  // Streak: consecutive days with at least one completed game.
  const today = todayKey();
  if (store.streak.lastDay !== today) {
    store.streak.count =
      store.streak.lastDay === dayBefore(today) ? store.streak.count + 1 : 1;
    store.streak.lastDay = today;
  }

  save();
  return {
    isPersonalBest: previousBest === null || result.score > previousBest,
    qualifiesLeaderboard: qualifies,
    previousBest,
  };
}

export function getSessionState(): SessionState | null {
  const s = load().session;
  if (!s || s.day !== todayKey()) return null;
  return { day: s.day, gameIds: [...s.gameIds], completed: [...s.completed] };
}

export function setSessionState(state: SessionState): void {
  const store = load();
  store.session = state;
  save();
}

export function markSessionGameDone(gameId: string): SessionState | null {
  const store = load();
  const s = store.session;
  if (!s || s.day !== todayKey()) return null;
  if (s.gameIds.includes(gameId) && !s.completed.includes(gameId)) {
    s.completed.push(gameId);
    save();
  }
  return { day: s.day, gameIds: [...s.gameIds], completed: [...s.completed] };
}

export function resetProfile(): void {
  localStorage.removeItem(KEY);
  cache = null;
}
