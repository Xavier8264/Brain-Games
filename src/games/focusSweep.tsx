// Focus Sweep (Attention): shapes pop up around the field and fade fast.
// Click only the target shape-color combo. Higher tiers spawn faster,
// vanish sooner, and use near-miss distractors.

import { useEffect, useRef, useState } from "react";
import type { GameComponentProps, GameDefinition } from "../engine/types";
import { choice, coarsePointer, randInt, tierLerp } from "./util";

const SHAPES = ["circle", "square", "triangle", "diamond"] as const;
const COLORS = [
  { name: "amber", value: "#e8a13c" },
  { name: "blue", value: "#4c8dd6" },
  { name: "green", value: "#2f9e63" },
  { name: "red", value: "#e05c6e" },
] as const;

type Shape = (typeof SHAPES)[number];

interface Item {
  id: number;
  x: number;
  y: number;
  shape: Shape;
  colorIdx: number;
  isTarget: boolean;
}

// One fixed target per play keeps the instruction simple: amber triangle.
const TARGET_SHAPE: Shape = "triangle";
const TARGET_COLOR = 0;

function makeItem(id: number, tier: number): Item {
  const isTarget = Math.random() < 0.35;
  let shape: Shape = TARGET_SHAPE;
  let colorIdx = TARGET_COLOR;
  if (!isTarget) {
    // Near-miss distractors (share shape or color) get more common with tier.
    const nearMiss = Math.random() < tierLerp(tier, 0.3, 0.75);
    if (nearMiss && Math.random() < 0.5) {
      colorIdx = 1 + randInt(COLORS.length - 1);
    } else if (nearMiss) {
      shape = choice(SHAPES.filter((s) => s !== TARGET_SHAPE));
    } else {
      shape = choice(SHAPES.filter((s) => s !== TARGET_SHAPE));
      colorIdx = 1 + randInt(COLORS.length - 1);
    }
  }
  return {
    id,
    x: 6 + randInt(84),
    y: 8 + randInt(78),
    shape,
    colorIdx,
    isTarget,
  };
}

function FocusSweep({ api }: GameComponentProps) {
  const [items, setItems] = useState<Item[]>([]);
  const nextId = useRef(1);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    let alive = true;
    const timers = new Set<ReturnType<typeof setTimeout>>();

    function later(fn: () => void, ms: number) {
      const t = setTimeout(() => {
        timers.delete(t);
        if (alive) fn();
      }, ms);
      timers.add(t);
    }

    function spawn() {
      if (!alive) return;
      const tier = api.difficulty;
      const item = makeItem(nextId.current++, tier);
      setItems((cur) => [...cur, item]);
      later(() => {
        // Expired unclicked: a missed target hits the staircase.
        const still = itemsRef.current.some((i) => i.id === item.id);
        if (still) {
          setItems((cur) => cur.filter((i) => i.id !== item.id));
          if (item.isTarget) api.recordAnswer(false, 0);
        }
      }, tierLerp(tier, 1600, 850));
      later(spawn, tierLerp(tier, 900, 430));
    }

    spawn();
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clickItem(item: Item) {
    setItems((cur) => cur.filter((i) => i.id !== item.id));
    if (item.isTarget) {
      api.recordAnswer(true, 15);
    } else {
      api.recordAnswer(false, -10);
    }
  }

  return (
    <div className="game-center">
      <p className="stage-hint">
        {coarsePointer ? "Tap" : "Click"} only the{" "}
        <strong style={{ color: COLORS[0].value }}>amber triangles</strong>
      </p>
      <div className="sweep-field">
        {items.map((item) => (
          <button
            key={item.id}
            className={"sweep-item fs-" + item.shape}
            style={
              item.shape === "triangle"
                ? ({
                    left: item.x + "%",
                    top: item.y + "%",
                    borderBottomColor: COLORS[item.colorIdx].value,
                  } as React.CSSProperties)
                : {
                    left: item.x + "%",
                    top: item.y + "%",
                    background: COLORS[item.colorIdx].value,
                  }
            }
            onPointerDown={() => clickItem(item)}
            aria-label={COLORS[item.colorIdx].name + " " + item.shape}
          />
        ))}
      </div>
    </div>
  );
}

export const focusSweep: GameDefinition = {
  id: "focus-sweep",
  name: "Focus Sweep",
  category: "attention",
  tagline: "Shapes flash across the field - pick out only the true targets.",
  howTo: [
    "Shapes appear briefly all over the field.",
    (coarsePointer ? "Tap" : "Click") +
      " amber triangles only - everything else is a decoy.",
    "Letting a target slip away counts against you.",
  ],
  durationMs: 45000,
  refScore: 400,
  component: FocusSweep,
};
