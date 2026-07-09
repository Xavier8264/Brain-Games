import { useState } from "react";
import { GameShell } from "./components/GameShell";
import { Dashboard } from "./screens/Dashboard";
import { SessionSummary } from "./screens/SessionSummary";
import { markSessionGameDone } from "./engine/storage";
import { gameById } from "./games/registry";
import type { StoredResult } from "./engine/types";

type Screen =
  | { kind: "dashboard" }
  | { kind: "play"; queue: string[]; index: number; results: StoredResult[]; solo: boolean }
  | { kind: "summary"; results: StoredResult[] };

export function App() {
  const [screen, setScreen] = useState<Screen>({ kind: "dashboard" });

  function startQueue(gameIds: string[], solo: boolean) {
    if (gameIds.length) {
      setScreen({ kind: "play", queue: gameIds, index: 0, results: [], solo });
    }
  }

  if (screen.kind === "play") {
    const gameId = screen.queue[screen.index];
    const game = gameById(gameId);
    if (!game) {
      setScreen({ kind: "dashboard" });
      return null;
    }
    const isLast = screen.index === screen.queue.length - 1;
    return (
      <GameShell
        key={gameId + ":" + screen.index}
        game={game}
        continueLabel={
          screen.solo ? "Back to dashboard" : isLast ? "See session summary" : "Next game"
        }
        onQuit={() => setScreen({ kind: "dashboard" })}
        onDone={(result) => {
          if (!screen.solo) markSessionGameDone(gameId);
          const results = [...screen.results, result];
          if (screen.solo) {
            setScreen({ kind: "dashboard" });
          } else if (isLast) {
            setScreen({ kind: "summary", results });
          } else {
            setScreen({ ...screen, index: screen.index + 1, results });
          }
        }}
      />
    );
  }

  if (screen.kind === "summary") {
    return (
      <SessionSummary
        results={screen.results}
        onDone={() => setScreen({ kind: "dashboard" })}
      />
    );
  }

  return (
    <Dashboard
      onStartSession={(ids) => startQueue(ids, false)}
      onPlaySolo={(id) => startQueue([id], true)}
    />
  );
}
