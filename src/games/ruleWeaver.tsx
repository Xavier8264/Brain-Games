// Rule Weaver (Problem Solving): four tiles follow a hidden rule across
// shape, color, and count. Work out the rule and pick the fifth tile.
// Higher tiers weave more attributes into the rule at once.

import { useMemo, useState } from "react";
import type { GameComponentProps, GameDefinition } from "../engine/types";
import { choice, randInt, shuffle } from "./util";

const SHAPES = ["circle", "square", "triangle", "diamond"] as const;
const COLORS = ["#e05c6e", "#4c8dd6", "#2f9e63", "#e8a13c", "#7c5cff"];

interface Tile {
  shape: number;
  color: number;
  count: number;
}

interface Puzzle {
  sequence: Tile[]; // 5 tiles; last one is the answer
  options: Tile[]; // 4 shuffled options
  answerIdx: number;
}

function tileKey(t: Tile): string {
  return t.shape + ":" + t.color + ":" + t.count;
}

// A rule is, per attribute, either constant or a stepping cycle.
function makePuzzle(tier: number): Puzzle {
  const active = tier <= 2 ? 1 : tier <= 5 ? 2 : tier <= 8 ? 2 : 3;
  const attrs = shuffle(["shape", "color", "count"] as const).slice(0, active);

  const shapeStart = randInt(SHAPES.length);
  const colorStart = randInt(COLORS.length);
  const countStart = 1 + randInt(3);
  const shapeStep = attrs.includes("shape") ? 1 + randInt(tier >= 6 ? 2 : 1) : 0;
  const colorStep = attrs.includes("color") ? 1 + randInt(tier >= 6 ? 2 : 1) : 0;
  const countStep = attrs.includes("count") ? (tier >= 6 ? choice([1, 2]) : 1) : 0;

  const sequence: Tile[] = [];
  for (let i = 0; i < 5; i++) {
    sequence.push({
      shape: (shapeStart + i * shapeStep) % SHAPES.length,
      color: (colorStart + i * colorStep) % COLORS.length,
      count: countStart + i * countStep,
    });
  }
  const answer = sequence[4];

  // Distractors: perturb one attribute of the true answer each.
  const seen = new Set([tileKey(answer)]);
  const options: Tile[] = [answer];
  let guard = 0;
  while (options.length < 4 && guard++ < 60) {
    const base = { ...answer };
    const which = choice(["shape", "color", "count"] as const);
    if (which === "shape") base.shape = (base.shape + 1 + randInt(SHAPES.length - 1)) % SHAPES.length;
    if (which === "color") base.color = (base.color + 1 + randInt(COLORS.length - 1)) % COLORS.length;
    if (which === "count") base.count = Math.max(1, base.count + choice([-2, -1, 1, 2]));
    if (!seen.has(tileKey(base))) {
      seen.add(tileKey(base));
      options.push(base);
    }
  }
  const shuffled = shuffle(options);
  return {
    sequence,
    options: shuffled,
    answerIdx: shuffled.findIndex((o) => tileKey(o) === tileKey(answer)),
  };
}

function ShapeGlyph({ shape, color, small }: { shape: number; color: number; small?: boolean }) {
  const size = small ? 14 : 20;
  const style: React.CSSProperties = {
    width: size,
    height: size,
    background: COLORS[color],
    display: "inline-block",
  };
  const name = SHAPES[shape];
  if (name === "circle") style.borderRadius = "50%";
  if (name === "triangle") style.clipPath = "polygon(50% 0, 100% 100%, 0 100%)";
  if (name === "diamond") style.clipPath = "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)";
  return <span style={style} />;
}

function TileView({ tile, small }: { tile: Tile; small?: boolean }) {
  return (
    <span className={"rw-tile" + (small ? " rw-tile-sm" : "")}>
      {Array.from({ length: tile.count }, (_, i) => (
        <ShapeGlyph key={i} shape={tile.shape} color={tile.color} small={small} />
      ))}
    </span>
  );
}

function RuleWeaver({ api }: GameComponentProps) {
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const puzzle = useMemo(() => makePuzzle(api.difficulty), [round]);

  function pick(idx: number) {
    if (picked !== null) return;
    setPicked(idx);
    if (idx === puzzle.answerIdx) {
      api.recordAnswer(true, 40 + api.difficulty * 2);
    } else {
      api.recordAnswer(false, 0);
    }
    setTimeout(() => {
      setPicked(null);
      setRound((r) => r + 1);
    }, 800);
  }

  return (
    <div className="game-center">
      <p className="stage-hint">What comes next?</p>
      <div className="rw-sequence">
        {puzzle.sequence.slice(0, 4).map((t, i) => (
          <TileView key={i} tile={t} />
        ))}
        <span className="rw-tile rw-unknown">?</span>
      </div>
      <div className="rw-options">
        {puzzle.options.map((t, i) => (
          <button
            key={i}
            className={
              "rw-option" +
              (picked !== null && i === puzzle.answerIdx ? " rw-right" : "") +
              (picked === i && i !== puzzle.answerIdx ? " rw-wrong" : "")
            }
            onClick={() => pick(i)}
          >
            <TileView tile={t} small />
          </button>
        ))}
      </div>
    </div>
  );
}

export const ruleWeaver: GameDefinition = {
  id: "rule-weaver",
  name: "Rule Weaver",
  category: "problem",
  tagline: "Spot the hidden rule in the sequence and pick what comes next.",
  howTo: [
    "Four tiles follow a pattern in shape, color, or count.",
    "Pick the tile that continues the pattern.",
    "Higher tiers weave several attributes together.",
  ],
  durationMs: 75000,
  refScore: 400,
  component: RuleWeaver,
};
