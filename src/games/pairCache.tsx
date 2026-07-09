// Pair Cache (Memory): flip cards two at a time and clear the board by
// finding pairs. Bigger boards as the tier climbs. Only mismatches that
// involve a card you have already seen count against the staircase -
// blind first flips are not memory errors.

import { useEffect, useRef, useState } from "react";
import type { GameComponentProps, GameDefinition } from "../engine/types";
import { shuffle } from "./util";

const SYMBOLS = [
  { glyph: "A", color: "#e05c6e" },
  { glyph: "B", color: "#4c8dd6" },
  { glyph: "C", color: "#2f9e63" },
  { glyph: "D", color: "#e8a13c" },
  { glyph: "E", color: "#7c5cff" },
  { glyph: "F", color: "#d64550" },
  { glyph: "G", color: "#2aa198" },
  { glyph: "H", color: "#b0568d" },
  { glyph: "J", color: "#5c7a29" },
  { glyph: "K", color: "#8a6d3b" },
  { glyph: "L", color: "#3b6ea5" },
  { glyph: "M", color: "#c2571a" },
];

function pairCount(tier: number): number {
  if (tier <= 2) return 4;
  if (tier <= 4) return 6;
  if (tier <= 6) return 8;
  if (tier <= 8) return 10;
  return 12;
}

interface Card {
  id: number;
  symbol: number;
  state: "down" | "up" | "gone";
}

function makeBoard(tier: number): Card[] {
  const n = pairCount(tier);
  const symbols = shuffle(SYMBOLS.map((_, i) => i)).slice(0, n);
  const deck = shuffle([...symbols, ...symbols]);
  return deck.map((symbol, id) => ({ id, symbol, state: "down" as const }));
}

function PairCache({ api }: GameComponentProps) {
  const [boardNum, setBoardNum] = useState(0);
  const [cards, setCards] = useState<Card[]>(() => makeBoard(api.difficulty));
  const [locked, setLocked] = useState(false);
  const upRef = useRef<number[]>([]);
  const seenRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (boardNum === 0) return;
    setCards(makeBoard(api.difficulty));
    upRef.current = [];
    seenRef.current = new Set();
    setLocked(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardNum]);

  function flip(id: number) {
    if (locked) return;
    const card = cards.find((c) => c.id === id);
    if (!card || card.state !== "down") return;
    const up = upRef.current;
    const next = cards.map((c) => (c.id === id ? { ...c, state: "up" as const } : c));
    up.push(id);
    setCards(next);

    if (up.length === 2) {
      const [a, b] = up.map((cid) => next.find((c) => c.id === cid)!);
      const bothSeen = seenRef.current.has(a.id) || seenRef.current.has(b.id);
      seenRef.current.add(a.id);
      seenRef.current.add(b.id);
      upRef.current = [];
      if (a.symbol === b.symbol) {
        api.recordAnswer(true, 20);
        const after = next.map((c) =>
          c.id === a.id || c.id === b.id ? { ...c, state: "gone" as const } : c
        );
        setCards(after);
        if (after.every((c) => c.state === "gone")) {
          api.addBonus(60);
          setBoardNum((n) => n + 1);
        }
      } else {
        // A mismatch only hits the staircase if you had information.
        if (bothSeen) api.recordAnswer(false, -5);
        setLocked(true);
        setTimeout(() => {
          setCards((cur) =>
            cur.map((c) =>
              c.id === a.id || c.id === b.id ? { ...c, state: "down" as const } : c
            )
          );
          setLocked(false);
        }, 650);
      }
    } else {
      seenRef.current.add(id);
    }
  }

  const cols = cards.length <= 8 ? 4 : cards.length <= 16 ? 4 : cards.length <= 20 ? 5 : 6;

  return (
    <div className="game-center">
      <p className="stage-hint">Find all the pairs</p>
      <div
        className="pair-grid"
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
      >
        {cards.map((c) => (
          <button
            key={c.id}
            className={
              "pair-card" +
              (c.state === "up" ? " pair-up" : "") +
              (c.state === "gone" ? " pair-gone" : "")
            }
            onClick={() => flip(c.id)}
            disabled={c.state !== "down"}
          >
            {c.state === "up" ? (
              <span style={{ color: SYMBOLS[c.symbol].color }}>
                {SYMBOLS[c.symbol].glyph}
              </span>
            ) : (
              ""
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export const pairCache: GameDefinition = {
  id: "pair-cache",
  name: "Pair Cache",
  category: "memory",
  tagline: "Flip cards and clear the board by remembering where pairs hide.",
  howTo: [
    "Click a card to flip it, then find its twin.",
    "Pairs vanish; mismatches flip back - remember what you saw.",
    "Clear the board for a bonus and a bigger board.",
  ],
  durationMs: 60000,
  refScore: 500,
  component: PairCache,
};
