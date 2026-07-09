// Switch Track (Flexibility): sort cards left or right. The catch: the
// sorting rule (by color vs by shape) flips every few cards, and the
// biggest points are for answering correctly right after a flip.

import { useEffect, useRef, useState } from "react";
import type { GameComponentProps, GameDefinition } from "../engine/types";
import { randInt, tierLerp } from "./util";

type Rule = "color" | "shape";

interface Card {
  color: 0 | 1; // 0 red, 1 blue
  shape: 0 | 1; // 0 circle, 1 square
}

const COLOR_NAMES = ["Red", "Blue"];
const COLOR_VALUES = ["#e05c6e", "#4c8dd6"];
const SHAPE_NAMES = ["Circle", "Square"];

function correctSide(card: Card, rule: Rule): 0 | 1 {
  return rule === "color" ? card.color : card.shape;
}

function SwitchTrack({ api }: GameComponentProps) {
  const [trial, setTrial] = useState(0);
  const [card, setCard] = useState<Card>({ color: 0, shape: 0 });
  const [rule, setRule] = useState<Rule>("color");
  const [justSwitched, setJustSwitched] = useState(false);
  const [flash, setFlash] = useState<"good" | "bad" | null>(null);
  const [deadlineMs, setDeadlineMs] = useState(2400);
  const untilSwitchRef = useRef(4 + randInt(3));
  const handledRef = useRef(false);
  const stateRef = useRef({ card, rule });
  stateRef.current = { card, rule };
  const switchedRef = useRef(false);

  useEffect(() => {
    const tier = api.difficulty;
    // Time to flip the rule?
    untilSwitchRef.current -= 1;
    let switched = false;
    let activeRule = stateRef.current.rule;
    if (trial > 0 && untilSwitchRef.current <= 0) {
      activeRule = activeRule === "color" ? "shape" : "color";
      setRule(activeRule);
      untilSwitchRef.current =
        (tier >= 6 ? 3 : 4) + randInt(tier >= 6 ? 3 : 4);
      switched = true;
    }
    switchedRef.current = switched;
    setJustSwitched(switched);

    const next: Card = { color: randInt(2) as 0 | 1, shape: randInt(2) as 0 | 1 };
    setCard(next);
    handledRef.current = false;
    const deadline = tierLerp(tier, 2400, 1100);
    setDeadlineMs(deadline);

    const t = setTimeout(() => {
      if (!handledRef.current) {
        handledRef.current = true;
        api.recordAnswer(false, -10);
        blink("bad");
      }
    }, deadline);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trial]);

  function blink(kind: "good" | "bad") {
    setFlash(kind);
    setTimeout(() => {
      setFlash(null);
      setTrial((n) => n + 1);
    }, 200);
  }

  function pick(side: 0 | 1) {
    if (handledRef.current) return;
    handledRef.current = true;
    const { card: c, rule: r } = stateRef.current;
    if (side === correctSide(c, r)) {
      api.recordAnswer(true, 14 + (switchedRef.current ? 10 : 0));
      blink("good");
    } else {
      api.recordAnswer(false, -10);
      blink("bad");
    }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === "ArrowLeft") {
        e.preventDefault();
        pick(0);
      }
      if (e.code === "ArrowRight") {
        e.preventDefault();
        pick(1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const leftLabel = rule === "color" ? COLOR_NAMES[0] : SHAPE_NAMES[0];
  const rightLabel = rule === "color" ? COLOR_NAMES[1] : SHAPE_NAMES[1];

  return (
    <div className="game-center">
      <div className={"track-rule" + (justSwitched ? " track-rule-new" : "")}>
        SORT BY {rule.toUpperCase()}
        {justSwitched ? " - RULE CHANGED!" : ""}
      </div>
      <div
        className={
          "track-card" +
          (flash === "good" ? " sort-good" : "") +
          (flash === "bad" ? " sort-bad" : "")
        }
      >
        <span
          className="track-shape"
          style={{
            background: COLOR_VALUES[card.color],
            borderRadius: card.shape === 0 ? "50%" : "8px",
          }}
        />
      </div>
      <div className="sort-timer">
        <div
          key={trial}
          className="sort-timer-fill"
          style={{ animationDuration: deadlineMs + "ms" }}
        />
      </div>
      <div className="sort-buckets">
        <button className="btn btn-ghost sort-bucket" onPointerDown={() => pick(0)}>
          <strong>{leftLabel}</strong>
          <span className="muted key-hint">left arrow</span>
        </button>
        <button className="btn btn-ghost sort-bucket" onPointerDown={() => pick(1)}>
          <strong>{rightLabel}</strong>
          <span className="muted key-hint">right arrow</span>
        </button>
      </div>
    </div>
  );
}

export const switchTrack: GameDefinition = {
  id: "switch-track",
  name: "Switch Track",
  category: "flexibility",
  tagline: "Sort fast - and re-sort your brain every time the rule flips.",
  howTo: [
    "Sort each card left or right by the current rule.",
    "The rule flips between COLOR and SHAPE every few cards.",
    "Nailing the first card after a flip earns bonus points.",
  ],
  durationMs: 60000,
  refScore: 460,
  component: SwitchTrack,
};
