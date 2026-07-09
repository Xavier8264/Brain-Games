// Echo Grid (Memory): watch a sequence of tiles light up, then reproduce
// it in order. Sequences get longer and the grid gets bigger as the tier
// rises.

import { useEffect, useRef, useState } from "react";
import type { GameComponentProps, GameDefinition } from "../engine/types";

function gridSize(tier: number): number {
  if (tier <= 3) return 3;
  if (tier <= 7) return 4;
  return 5;
}

function seqLength(tier: number): number {
  return tier + 2;
}

function flashMs(tier: number): number {
  return Math.max(280, 620 - tier * 30);
}

function makeSequence(cells: number, len: number): number[] {
  const seq: number[] = [];
  for (let i = 0; i < len; i++) {
    let next = Math.floor(Math.random() * cells);
    // Avoid immediate repeats; they are hard to perceive as two flashes.
    while (seq.length && next === seq[seq.length - 1]) {
      next = Math.floor(Math.random() * cells);
    }
    seq.push(next);
  }
  return seq;
}

type RoundPhase = "show" | "input" | "good" | "bad";

function EchoGrid({ api }: GameComponentProps) {
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<RoundPhase>("show");
  const [lit, setLit] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const seqRef = useRef<number[]>([]);
  const sizeRef = useRef(gridSize(api.difficulty));

  // Set up and play back the sequence at the start of each round.
  useEffect(() => {
    const tier = api.difficulty;
    const size = gridSize(tier);
    sizeRef.current = size;
    const seq = makeSequence(size * size, seqLength(tier));
    seqRef.current = seq;
    setProgress(0);
    setPhase("show");

    const speed = flashMs(tier);
    const timers: ReturnType<typeof setTimeout>[] = [];
    seq.forEach((cell, i) => {
      timers.push(setTimeout(() => setLit(cell), 400 + i * (speed + 120)));
      timers.push(setTimeout(() => setLit(null), 400 + i * (speed + 120) + speed));
    });
    timers.push(
      setTimeout(() => setPhase("input"), 400 + seq.length * (speed + 120) + 150)
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  function clickCell(idx: number) {
    if (phase !== "input") return;
    const seq = seqRef.current;
    if (idx === seq[progress]) {
      const next = progress + 1;
      setProgress(next);
      if (next === seq.length) {
        api.recordAnswer(true, seq.length * 15);
        setPhase("good");
        setTimeout(() => setRound((r) => r + 1), 550);
      }
    } else {
      api.recordAnswer(false, 0);
      setPhase("bad");
      setTimeout(() => setRound((r) => r + 1), 700);
    }
  }

  const size = sizeRef.current;
  const cells = Array.from({ length: size * size }, (_, i) => i);

  return (
    <div className="game-center">
      <p className="stage-hint">
        {phase === "show" && "Watch the pattern..."}
        {phase === "input" && `Repeat it (${progress}/${seqRef.current.length})`}
        {phase === "good" && "Correct!"}
        {phase === "bad" && "Wrong tile - new pattern"}
      </p>
      <div
        className={"echo-grid" + (phase === "bad" ? " shake" : "")}
        style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
      >
        {cells.map((i) => (
          <button
            key={i}
            className={
              "echo-cell" +
              (lit === i ? " echo-lit" : "") +
              (phase === "good" ? " echo-good" : "")
            }
            onClick={() => clickCell(i)}
            disabled={phase !== "input"}
            aria-label={"tile " + i}
          />
        ))}
      </div>
    </div>
  );
}

export const echoGrid: GameDefinition = {
  id: "echo-grid",
  name: "Echo Grid",
  category: "memory",
  tagline: "Watch the tiles light up, then replay the pattern from memory.",
  howTo: [
    "Tiles flash one at a time - memorize the order.",
    "When the grid unlocks, click the tiles in the same order.",
    "Longer patterns and bigger grids as you climb tiers.",
  ],
  durationMs: 60000,
  refScore: 700,
  component: EchoGrid,
};
