// Swift Sort (Speed): a stream of characters, each with a shrinking
// deadline. Throw each one into the right bucket before time runs out.
// Buckets change with tier: number/letter, then +symbol, then even/odd.

import { useEffect, useRef, useState } from "react";
import type { GameComponentProps, GameDefinition } from "../engine/types";
import { choice, coarsePointer, tierLerp } from "./util";

interface Bucket {
  label: string;
  key: string;
  test(item: string): boolean;
}

const DIGITS = "0123456789";
const LETTERS = "ABCDEFGHKMNPRSTUVWXYZ";
const SYMBOLS = "#%&*@+?";

function bucketsFor(tier: number): Bucket[] {
  if (tier <= 3) {
    return [
      { label: "Number", key: "ArrowLeft", test: (c) => DIGITS.includes(c) },
      { label: "Letter", key: "ArrowRight", test: (c) => LETTERS.includes(c) },
    ];
  }
  if (tier <= 6) {
    return [
      { label: "Number", key: "ArrowLeft", test: (c) => DIGITS.includes(c) },
      { label: "Symbol", key: "ArrowDown", test: (c) => SYMBOLS.includes(c) },
      { label: "Letter", key: "ArrowRight", test: (c) => LETTERS.includes(c) },
    ];
  }
  return [
    {
      label: "Even",
      key: "ArrowLeft",
      test: (c) => DIGITS.includes(c) && Number(c) % 2 === 0,
    },
    {
      label: "Odd",
      key: "ArrowDown",
      test: (c) => DIGITS.includes(c) && Number(c) % 2 === 1,
    },
    { label: "Letter", key: "ArrowRight", test: (c) => LETTERS.includes(c) },
  ];
}

function makeItem(buckets: Bucket[]): string {
  const pools =
    buckets.length === 2 ? [DIGITS, LETTERS] : buckets[0].label === "Even"
      ? [DIGITS, DIGITS, LETTERS]
      : [DIGITS, SYMBOLS, LETTERS];
  return choice([...choice(pools)]);
}

function SwiftSort({ api }: GameComponentProps) {
  const [round, setRound] = useState(0);
  const [item, setItem] = useState("");
  const [buckets, setBuckets] = useState<Bucket[]>(() => bucketsFor(api.difficulty));
  const [deadlineMs, setDeadlineMs] = useState(2200);
  const [flash, setFlash] = useState<"good" | "bad" | null>(null);
  const handledRef = useRef(false);
  const shownAtRef = useRef(0);
  const bucketsRef = useRef(buckets);
  bucketsRef.current = buckets;
  const itemRef = useRef(item);
  itemRef.current = item;

  useEffect(() => {
    const tier = api.difficulty;
    const bks = bucketsFor(tier);
    setBuckets(bks);
    const it = makeItem(bks);
    setItem(it);
    const deadline = tierLerp(tier, 2200, 950);
    setDeadlineMs(deadline);
    shownAtRef.current = Date.now();
    handledRef.current = false;

    const t = setTimeout(() => {
      if (!handledRef.current) {
        handledRef.current = true;
        api.recordAnswer(false, -8);
        blink("bad");
      }
    }, deadline);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  function blink(kind: "good" | "bad") {
    setFlash(kind);
    setTimeout(() => {
      setFlash(null);
      setRound((r) => r + 1);
    }, 180);
  }

  function pick(idx: number) {
    if (handledRef.current) return;
    const bks = bucketsRef.current;
    if (idx >= bks.length) return;
    handledRef.current = true;
    if (bks[idx].test(itemRef.current)) {
      const used = (Date.now() - shownAtRef.current) / deadlineMs;
      api.recordAnswer(true, 12 + Math.round(6 * Math.max(0, 1 - used)));
      blink("good");
    } else {
      api.recordAnswer(false, -8);
      blink("bad");
    }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const idx = bucketsRef.current.findIndex((b) => b.key === e.code);
      if (idx >= 0) {
        e.preventDefault();
        pick(idx);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const keyHint: Record<string, string> = {
    ArrowLeft: "left",
    ArrowDown: "down",
    ArrowRight: "right",
  };

  return (
    <div className="game-center">
      <p className="stage-hint">Sort it before it expires</p>
      <div
        className={
          "sort-item" +
          (flash === "good" ? " sort-good" : "") +
          (flash === "bad" ? " sort-bad" : "")
        }
      >
        {item}
      </div>
      <div className="sort-timer">
        <div
          key={round}
          className="sort-timer-fill"
          style={{ animationDuration: deadlineMs + "ms" }}
        />
      </div>
      <div className="sort-buckets">
        {buckets.map((b, i) => (
          <button
            key={b.label}
            className="btn btn-ghost sort-bucket"
            onPointerDown={() => pick(i)}
          >
            <strong>{b.label}</strong>
            <span className="muted key-hint">{keyHint[b.key]} arrow</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export const swiftSort: GameDefinition = {
  id: "swift-sort",
  name: "Swift Sort",
  category: "speed",
  tagline: "Categorize a stream of characters against a shrinking clock.",
  howTo: [
    "A character appears with a countdown bar.",
    coarsePointer
      ? "Tap the right bucket before it expires."
      : "Click the right bucket (or use arrow keys) before it expires.",
    "Tiers add a third bucket and trickier rules like even vs odd.",
  ],
  durationMs: 60000,
  refScore: 520,
  component: SwiftSort,
};
