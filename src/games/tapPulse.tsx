// Tap Pulse (Speed): reaction-time trials. Low tiers are a pure "click
// when it appears" test; mid tiers add left/right choice; high tiers add
// no-go pulses you must let pass. Faster reactions score more.

import { useEffect, useRef, useState } from "react";
import type { GameComponentProps, GameDefinition } from "../engine/types";
import { coarsePointer, tierLerp } from "./util";

type Side = "center" | "left" | "right";

interface Trial {
  kind: "go" | "nogo";
  side: Side;
}

function makeTrial(tier: number): Trial {
  const side: Side =
    tier >= 4 ? (Math.random() < 0.5 ? "left" : "right") : "center";
  const kind: "go" | "nogo" = tier >= 7 && Math.random() < 0.3 ? "nogo" : "go";
  return { kind, side };
}

function rtPoints(rt: number): number {
  return Math.max(5, 35 - Math.floor(Math.max(0, rt - 220) / 25));
}

function TapPulse({ api }: GameComponentProps) {
  const [phase, setPhase] = useState<"wait" | "stim" | "note">("wait");
  const [trial, setTrial] = useState<Trial>({ kind: "go", side: "center" });
  const [note, setNote] = useState("");
  const [round, setRound] = useState(0);
  const shownAtRef = useRef(0);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const trialRef = useRef(trial);
  trialRef.current = trial;
  const timersRef = useRef(new Set<ReturnType<typeof setTimeout>>());

  function later(fn: () => void, ms: number) {
    const t = setTimeout(() => {
      timersRef.current.delete(t);
      fn();
    }, ms);
    timersRef.current.add(t);
  }

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  // Each round: random anticipation delay, then the pulse.
  useEffect(() => {
    setPhase("wait");
    const next = makeTrial(api.difficulty);
    later(() => {
      setTrial(next);
      shownAtRef.current = Date.now();
      setPhase("stim");
      const window = next.kind === "go" ? 1400 : tierLerp(api.difficulty, 900, 650);
      const thisRound = round;
      later(() => {
        if (phaseRef.current !== "stim" || thisRound !== roundRef.current) return;
        if (trialRef.current.kind === "nogo") {
          api.addBonus(6); // successfully withheld
          endTrial("Held back - nice.");
        } else {
          api.recordAnswer(false, 0);
          endTrial("Too slow!");
        }
      }, window);
    }, 800 + Math.random() * 1400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const roundRef = useRef(round);
  roundRef.current = round;

  function endTrial(message: string) {
    setNote(message);
    setPhase("note");
    later(() => setRound((r) => r + 1), 500);
  }

  function respond(side: Side | null) {
    if (phaseRef.current === "wait") {
      api.recordAnswer(false, -10);
      endTrial("Too early!");
      return;
    }
    if (phaseRef.current !== "stim") return;
    const t = trialRef.current;
    if (t.kind === "nogo") {
      api.recordAnswer(false, -12);
      endTrial("That one was red - let it pass.");
      return;
    }
    // Choice trials require the matching side; a click on the pulse itself
    // (side passed in) or the matching arrow key both count.
    if (t.side !== "center" && side !== null && side !== t.side) {
      api.recordAnswer(false, -8);
      endTrial("Wrong side!");
      return;
    }
    const rt = Date.now() - shownAtRef.current;
    api.recordAnswer(true, rtPoints(rt));
    endTrial(rt + " ms");
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === "Space") {
        e.preventDefault();
        // Space is a valid response only for center pulses (or as a
        // jump-start penalty while waiting); side pulses need a side.
        if (phaseRef.current === "wait" || trialRef.current.side === "center") {
          respond("center");
        }
      }
      if (e.code === "ArrowLeft") respond("left");
      if (e.code === "ArrowRight") respond("right");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tier = api.difficulty;

  return (
    <div className="game-center">
      <p className="stage-hint">
        {tier >= 7
          ? (coarsePointer
              ? "Tap green pulses fast - never tap red"
              : "Click green pulses fast - never click red")
          : tier >= 4
            ? (coarsePointer
                ? "Tap the pulse - left or right"
                : "Click the pulse (or arrow keys) - left or right")
            : (coarsePointer
                ? "Tap the instant the pulse appears"
                : "Click (or SPACE) the instant the pulse appears")}
      </p>
      <div
        className="pulse-stage"
        // pointerdown, not click: reaction games should score the press,
        // and on touch it avoids the press-to-release lag.
        onPointerDown={() => {
          // A stage press during the wait phase is a jump-start.
          if (phaseRef.current === "wait") respond(null);
        }}
      >
        {phase === "stim" && (
          <button
            className={
              "pulse-dot" +
              (trial.kind === "nogo" ? " pulse-nogo" : "") +
              " pulse-" + trial.side
            }
            onPointerDown={(e) => {
              e.stopPropagation();
              respond(trial.side);
            }}
            aria-label="pulse"
          />
        )}
        {phase === "note" && <span className="pulse-note">{note}</span>}
        {phase === "wait" && <span className="pulse-fix">+</span>}
      </div>
    </div>
  );
}

export const tapPulse: GameDefinition = {
  id: "tap-pulse",
  name: "Tap Pulse",
  category: "speed",
  tagline: "Pure reflex: hit the pulse the instant it lands.",
  howTo: coarsePointer
    ? [
        "Wait for the pulse, then tap it fast.",
        "Higher tiers: pulses land left or right - tap the pulse itself.",
        "Top tiers: red pulses are traps. Let them fade.",
      ]
    : [
        "Wait for the pulse, then click it (or press SPACE) fast.",
        "Higher tiers: pulses land left or right - arrow keys work too.",
        "Top tiers: red pulses are traps. Let them fade.",
      ],
  durationMs: 45000,
  refScore: 380,
  component: TapPulse,
};
