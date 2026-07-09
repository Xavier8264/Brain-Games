// Hosts one play of one game: intro -> countdown -> playing -> results.
// Owns everything game modules should not: the clock, the staircase
// difficulty, score accumulation, result persistence, personal-best
// comparison, and the top-5 leaderboard with arcade-style name entry.

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addLeaderboardEntry,
  getLeaderboard,
  getStartTier,
  recordResult,
  todayKey,
  type RecordOutcome,
} from "../engine/storage";
import { normalizeScore } from "../engine/scoring";
import {
  CATEGORIES,
  MAX_TIER,
  MIN_TIER,
  type GameApi,
  type GameDefinition,
  type LeaderboardEntry,
  type StoredResult,
} from "../engine/types";
import { Leaderboard } from "./Leaderboard";

// Staircase: 3 correct in a row -> tier up, 2 wrong in a row -> tier down.
const UP_AFTER = 3;
const DOWN_AFTER = 2;

type Phase = "intro" | "countdown" | "playing" | "results";

interface Props {
  game: GameDefinition;
  continueLabel: string;
  onDone(result: StoredResult): void;
  onQuit(): void;
}

interface LiveStats {
  score: number;
  tier: number;
  maxTier: number;
  correct: number;
  wrong: number;
}

export function GameShell({ game, continueLabel, onDone, onQuit }: Props) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [countdown, setCountdown] = useState(3);
  const [timeLeftMs, setTimeLeftMs] = useState(game.durationMs);
  const [stats, setStats] = useState<LiveStats>(() => ({
    score: 0,
    tier: getStartTier(game.id),
    maxTier: getStartTier(game.id),
    correct: 0,
    wrong: 0,
  }));
  const [result, setResult] = useState<StoredResult | null>(null);
  const [outcome, setOutcome] = useState<RecordOutcome | null>(null);
  const [board, setBoard] = useState<LeaderboardEntry[]>([]);
  const [savedTs, setSavedTs] = useState<number | undefined>(undefined);
  const [nameDraft, setNameDraft] = useState("");
  const [nameDone, setNameDone] = useState(false);

  const startTierRef = useRef(getStartTier(game.id));
  const streakRef = useRef({ up: 0, down: 0 });
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const startedAtRef = useRef(0);
  const endedRef = useRef(false);

  // Countdown ticker.
  useEffect(() => {
    if (phase !== "countdown") return;
    if (countdown === 0) {
      startedAtRef.current = Date.now();
      setPhase("playing");
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 800);
    return () => clearTimeout(t);
  }, [phase, countdown]);

  // Game clock.
  useEffect(() => {
    if (phase !== "playing") return;
    const iv = setInterval(() => {
      const left = game.durationMs - (Date.now() - startedAtRef.current);
      if (left <= 0) {
        setTimeLeftMs(0);
        finish();
      } else {
        setTimeLeftMs(left);
      }
    }, 100);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  function finish() {
    if (endedRef.current) return;
    endedRef.current = true;
    const s = statsRef.current;
    const played = Math.min(game.durationMs, Date.now() - startedAtRef.current);
    const res: StoredResult = {
      id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      gameId: game.id,
      ts: Date.now(),
      day: todayKey(),
      startTier: startTierRef.current,
      endTier: s.tier,
      maxTier: s.maxTier,
      score: s.score,
      normalized: normalizeScore(s.score, game.refScore),
      correct: s.correct,
      wrong: s.wrong,
      durationMs: played,
    };
    // Carry the finishing tier into the next play, but step back down if
    // this run was a struggle so the next start is not demoralizing.
    const answered = s.correct + s.wrong;
    const nextTier =
      answered >= 4 && s.correct / answered < 0.4
        ? Math.max(MIN_TIER, s.tier - 1)
        : s.tier;
    const rec = recordResult(res, nextTier);
    setResult(res);
    setOutcome(rec);
    setBoard(getLeaderboard(game.id));
    setNameDone(!rec.qualifiesLeaderboard);
    setPhase("results");
  }

  const api: GameApi = useMemo(
    () => ({
      get difficulty() {
        return statsRef.current.tier;
      },
      get timeLeftMs() {
        return game.durationMs - (Date.now() - startedAtRef.current);
      },
      get score() {
        return statsRef.current.score;
      },
      recordAnswer(correct: boolean, points: number) {
        if (phaseRef.current !== "playing") return;
        const streak = streakRef.current;
        setStats((prev) => {
          let tier = prev.tier;
          if (correct) {
            streak.up += 1;
            streak.down = 0;
            if (streak.up >= UP_AFTER) {
              tier = Math.min(MAX_TIER, tier + 1);
              streak.up = 0;
            }
          } else {
            streak.down += 1;
            streak.up = 0;
            if (streak.down >= DOWN_AFTER) {
              tier = Math.max(MIN_TIER, tier - 1);
              streak.down = 0;
            }
          }
          return {
            score: Math.max(0, prev.score + points),
            tier,
            maxTier: Math.max(prev.maxTier, tier),
            correct: prev.correct + (correct ? 1 : 0),
            wrong: prev.wrong + (correct ? 0 : 1),
          };
        });
      },
      addBonus(points: number) {
        if (phaseRef.current !== "playing") return;
        setStats((prev) => ({ ...prev, score: Math.max(0, prev.score + points) }));
      },
      endEarly() {
        if (phaseRef.current === "playing") finish();
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [game.id]
  );

  function saveName() {
    if (!result) return;
    const name = nameDraft.trim().slice(0, 12) || "???";
    const entry: LeaderboardEntry = {
      name,
      score: result.score,
      tier: result.maxTier,
      ts: result.ts,
    };
    setBoard(addLeaderboardEntry(game.id, entry));
    setSavedTs(result.ts);
    setNameDone(true);
  }

  const cat = CATEGORIES[game.category];
  const GameComponent = game.component;

  return (
    <div className="shell">
      <header className="shell-head">
        <div>
          <span className="cat-chip" style={{ background: cat.color }}>
            {cat.label}
          </span>
          <h2 className="shell-title">{game.name}</h2>
        </div>
        {phase === "playing" ? (
          <div className="shell-hud">
            <div className="hud-item">
              <span className="hud-label">Score</span>
              <span className="hud-value">{stats.score.toLocaleString()}</span>
            </div>
            <div className="hud-item">
              <span className="hud-label">Tier</span>
              <span className="hud-value">{stats.tier}</span>
            </div>
            <div className="hud-item">
              <span className="hud-label">Time</span>
              <span className="hud-value">{Math.ceil(timeLeftMs / 1000)}s</span>
            </div>
          </div>
        ) : (
          <button className="btn btn-ghost" onClick={onQuit}>
            Quit
          </button>
        )}
      </header>

      {phase === "intro" && (
        <div className="shell-card">
          <p className="tagline">{game.tagline}</p>
          <ul className="howto">
            {game.howTo.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          <p className="muted">
            Starting at tier {startTierRef.current} - {Math.round(game.durationMs / 1000)}s round
          </p>
          <button className="btn btn-primary" onClick={() => setPhase("countdown")}>
            Start
          </button>
        </div>
      )}

      {phase === "countdown" && (
        <div className="shell-card countdown">
          <div className="countdown-num">{countdown === 0 ? "Go" : countdown}</div>
        </div>
      )}

      {phase === "playing" && (
        <div className="shell-stage">
          <GameComponent api={api} />
        </div>
      )}

      {phase === "results" && result && outcome && (
        <div className="shell-card results">
          <p className="muted">Final score</p>
          <div className="result-score">{result.score.toLocaleString()}</div>
          {outcome.isPersonalBest ? (
            <div className="pb-badge">New personal best!</div>
          ) : (
            <p className="muted">
              Personal best: {outcome.previousBest?.toLocaleString()}
            </p>
          )}
          <div className="result-stats">
            <span>Correct: {result.correct}</span>
            <span>Missed: {result.wrong}</span>
            <span>Top tier: {result.maxTier}</span>
          </div>

          <h3 className="board-title">Top 5 - {game.name}</h3>
          {outcome.qualifiesLeaderboard && !nameDone && (
            <div className="name-entry">
              <p>You made the top 5! Enter a name for this score:</p>
              <div className="name-row">
                <input
                  autoFocus
                  className="name-input"
                  maxLength={12}
                  placeholder="AAA"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveName();
                  }}
                />
                <button className="btn btn-primary" onClick={saveName}>
                  Save
                </button>
                <button className="btn btn-ghost" onClick={() => setNameDone(true)}>
                  Skip
                </button>
              </div>
            </div>
          )}
          <Leaderboard entries={board} highlightTs={savedTs} />

          {nameDone && (
            <button className="btn btn-primary" onClick={() => onDone(result)}>
              {continueLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
