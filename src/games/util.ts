// Small random helpers shared by game modules.

// True on touch-first devices (phones, tablets); games use it to swap
// keyboard-centric copy for tap copy. Evaluated once at module load --
// a hybrid laptop with a mouse attached reads false, which is fine.
export const coarsePointer =
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(pointer: coarse)").matches;

export function randInt(maxExclusive: number): number {
  return Math.floor(Math.random() * maxExclusive);
}

export function choice<T>(items: readonly T[]): T {
  return items[randInt(items.length)];
}

export function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Linear interpolation of a tier (1..10) onto a numeric range.
export function tierLerp(tier: number, atTier1: number, atTier10: number): number {
  const t = (Math.min(10, Math.max(1, tier)) - 1) / 9;
  return atTier1 + (atTier10 - atTier1) * t;
}
