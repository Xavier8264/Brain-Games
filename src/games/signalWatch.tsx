// Signal Watch (Attention): classic go/no-go. A stream of shapes flashes
// in the center; respond (space or click) only when the rare signal
// appears. Staying quiet on decoys is rewarded with a trickle of bonus
// points, but only true hits advance the staircase.

import { useEffect, useRef, useState } from "react";
import type { GameComponentProps, GameDefinition } from "../engine/types";
import { coarsePointer, tierLerp } from "./util";

interface Stimulus {
  shape: "diamond" | "circle" | "square";
  color: string;
  isTarget: boolean;
}

const TARGET: Stimulus = { shape: "diamond", color: "#2aa198", isTarget: true };

function makeStimulus(tier: number): Stimulus {
  const targetRate = tierLerp(tier, 0.3, 0.2);
  if (Math.random() < targetRate) return TARGET;
  // Lookalikes (same shape or same color) appear from tier 4 up.
  if (tier >= 4 && Math.random() < 0.45) {
    return Math.random() < 0.5
      ? { shape: "diamond", color: "#4c8dd6", isTarget: false }
      : { shape: "circle", color: "#2aa198", isTarget: false };
  }
  const shapes = ["circle", "square"] as const;
  const colors = ["#e05c6e", "#e8a13c", "#7c5cff"];
  return {
    shape: shapes[Math.floor(Math.random() * shapes.length)],
    color: colors[Math.floor(Math.random() * colors.length)],
    isTarget: false,
  };
}

function SignalWatch({ api }: GameComponentProps) {
  const [stim, setStim] = useState<Stimulus | null>(null);
  const [flash, setFlash] = useState<"hit" | "bad" | null>(null);
  const currentRef = useRef<{ stim: Stimulus; shownAt: number; handled: boolean } | null>(
    null
  );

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

    function nextStimulus() {
      if (!alive) return;
      const tier = api.difficulty;
      const s = makeStimulus(tier);
      currentRef.current = { stim: s, shownAt: Date.now(), handled: false };
      setStim(s);
      const onMs = tierLerp(tier, 850, 550);
      const gapMs = tierLerp(tier, 550, 220);
      later(() => {
        // Stimulus off: settle the trial if the player never responded.
        const cur = currentRef.current;
        if (cur && !cur.handled) {
          cur.handled = true;
          if (cur.stim.isTarget) {
            api.recordAnswer(false, 0); // missed signal
          } else {
            api.addBonus(2); // correct rejection
          }
        }
        setStim(null);
        later(nextStimulus, gapMs);
      }, onMs);
    }

    nextStimulus();
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function respond() {
    const cur = currentRef.current;
    if (!cur || cur.handled) return;
    cur.handled = true;
    if (cur.stim.isTarget) {
      const rt = Date.now() - cur.shownAt;
      const bonus = Math.max(0, Math.round((600 - rt) / 60));
      api.recordAnswer(true, 20 + bonus);
      setFlash("hit");
    } else {
      api.recordAnswer(false, -15);
      setFlash("bad");
    }
    setTimeout(() => setFlash(null), 220);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === "Space") {
        e.preventDefault();
        respond();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="game-center">
      <p className="stage-hint">
        {coarsePointer ? "Tap the panel only for the " : "Press SPACE (or click) only for the "}
        <strong style={{ color: TARGET.color }}>teal diamond</strong>
      </p>
      <button
        className={
          "watch-stage" +
          (flash === "hit" ? " watch-hit" : "") +
          (flash === "bad" ? " watch-bad" : "")
        }
        onPointerDown={respond}
      >
        {stim && (
          <span
            className={"watch-stim fs-" + stim.shape}
            style={
              stim.shape === "diamond"
                ? { background: stim.color }
                : { background: stim.color }
            }
          />
        )}
      </button>
      <p className="muted">Decoys punish twitchy fingers.</p>
    </div>
  );
}

export const signalWatch: GameDefinition = {
  id: "signal-watch",
  name: "Signal Watch",
  category: "attention",
  tagline: "Respond to the rare signal, hold back on everything else.",
  howTo: [
    "Shapes flash one at a time in the center.",
    coarsePointer
      ? "Tap the panel when the teal diamond appears."
      : "Press SPACE or click when the teal diamond appears.",
    "Do nothing for decoys - reacting to them costs points.",
  ],
  durationMs: 45000,
  refScore: 340,
  component: SignalWatch,
};
