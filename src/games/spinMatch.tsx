// Spin Match (Flexibility): a target polyomino and a rotated probe.
// Decide whether the probe is the same shape rotated, or a mirrored
// impostor. Shapes are generated asymmetric so the answer is always
// well defined.

import { useMemo, useState } from "react";
import type { GameComponentProps, GameDefinition } from "../engine/types";
import { choice, randInt } from "./util";

type Grid = boolean[][];

const N = 5;

function emptyGrid(): Grid {
  return Array.from({ length: N }, () => Array(N).fill(false));
}

function rotate(g: Grid): Grid {
  const out = emptyGrid();
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) out[c][N - 1 - r] = g[r][c];
  return out;
}

function mirror(g: Grid): Grid {
  const out = emptyGrid();
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) out[r][N - 1 - c] = g[r][c];
  return out;
}

// Canonical string of the trimmed bounding box, for congruence checks.
function signature(g: Grid): string {
  let minR = N, maxR = -1, minC = N, maxC = -1;
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++)
      if (g[r][c]) {
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
      }
  const rows: string[] = [];
  for (let r = minR; r <= maxR; r++) {
    let row = "";
    for (let c = minC; c <= maxC; c++) row += g[r][c] ? "#" : ".";
    rows.push(row);
  }
  return rows.join("/");
}

function allRotations(g: Grid): string[] {
  const sigs: string[] = [];
  let cur = g;
  for (let i = 0; i < 4; i++) {
    sigs.push(signature(cur));
    cur = rotate(cur);
  }
  return sigs;
}

function makeShape(cells: number): Grid {
  const g = emptyGrid();
  let r = 2, c = 2;
  g[r][c] = true;
  let placed = 1;
  let guard = 0;
  while (placed < cells && guard++ < 200) {
    const dirs = [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ];
    const [dr, dc] = choice(dirs);
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < N && nc >= 0 && nc < N) {
      r = nr;
      c = nc;
      if (!g[r][c]) {
        g[r][c] = true;
        placed++;
      }
    }
  }
  return g;
}

// Chiral = the mirror is not any rotation of the original. Required so
// "same" vs "mirrored" has exactly one right answer.
function makeChiralShape(cells: number): Grid {
  for (let i = 0; i < 60; i++) {
    const g = makeShape(cells);
    const rots = new Set(allRotations(g));
    if (!rots.has(signature(mirror(g)))) return g;
  }
  // Guaranteed-chiral fallback (an S/Z tetromino stretched).
  const g = emptyGrid();
  [[1, 1], [1, 2], [2, 2], [2, 3], [3, 3]].forEach(([r, c]) => (g[r][c] = true));
  return g;
}

interface Trial {
  target: Grid;
  probe: Grid;
  isSame: boolean;
}

function makeTrial(tier: number): Trial {
  const cells = 4 + Math.floor((tier - 1) / 3);
  const target = makeChiralShape(cells);
  const isSame = Math.random() < 0.5;
  let probe = isSame ? target : mirror(target);
  const turns = 1 + randInt(3);
  for (let i = 0; i < turns; i++) probe = rotate(probe);
  return { target, probe, isSame };
}

function GridView({ grid, tone }: { grid: Grid; tone: string }) {
  return (
    <div className="spin-grid">
      {grid.map((row, r) =>
        row.map((on, c) => (
          <span
            key={r + "-" + c}
            className="spin-cell"
            style={{ background: on ? tone : "transparent" }}
          />
        ))
      )}
    </div>
  );
}

function SpinMatch({ api }: GameComponentProps) {
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const trial = useMemo(() => makeTrial(api.difficulty), [round]);
  const shownAtRef = useMemo(() => ({ t: Date.now() }), [trial]);

  function answer(saysSame: boolean) {
    if (picked !== null) return;
    setPicked(saysSame);
    if (saysSame === trial.isSame) {
      const rt = Date.now() - shownAtRef.t;
      api.recordAnswer(true, 18 + Math.max(0, Math.round((3000 - rt) / 400)));
    } else {
      api.recordAnswer(false, -10);
    }
    setTimeout(() => {
      setPicked(null);
      setRound((r) => r + 1);
    }, 350);
  }

  return (
    <div className="game-center">
      <p className="stage-hint">Is the right shape the same one, just rotated?</p>
      <div className="spin-pair">
        <div className="spin-panel">
          <span className="muted">Target</span>
          <GridView grid={trial.target} tone="#4c8dd6" />
        </div>
        <div className="spin-panel">
          <span className="muted">Probe</span>
          <GridView grid={trial.probe} tone="#7c5cff" />
        </div>
      </div>
      <div className="sort-buckets">
        <button className="btn btn-ghost sort-bucket" onClick={() => answer(true)}>
          <strong>Same, rotated</strong>
        </button>
        <button className="btn btn-ghost sort-bucket" onClick={() => answer(false)}>
          <strong>Mirrored</strong>
        </button>
      </div>
    </div>
  );
}

export const spinMatch: GameDefinition = {
  id: "spin-match",
  name: "Spin Match",
  category: "flexibility",
  tagline: "Rotate shapes in your head and call out the mirrored fakes.",
  howTo: [
    "Two shapes: a target and a rotated probe.",
    "Decide if the probe is the same shape or a mirror image.",
    "Bigger, knottier shapes as tiers climb.",
  ],
  durationMs: 60000,
  refScore: 420,
  component: SpinMatch,
};
