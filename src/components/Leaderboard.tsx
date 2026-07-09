import type { LeaderboardEntry } from "../engine/types";
import { LEADERBOARD_SIZE } from "../engine/types";

interface Props {
  entries: LeaderboardEntry[];
  highlightTs?: number;
}

export function Leaderboard({ entries, highlightTs }: Props) {
  if (!entries.length) {
    return (
      <div className="board-empty">
        No scores yet. Finish a game to claim the top spot.
      </div>
    );
  }
  return (
    <ol className="board">
      {entries.slice(0, LEADERBOARD_SIZE).map((e, i) => (
        <li
          key={e.ts + "-" + i}
          className={"board-row" + (e.ts === highlightTs ? " board-row-hl" : "")}
        >
          <span className="board-rank">{i + 1}</span>
          <span className="board-name">{e.name || "???"}</span>
          <span className="board-tier">T{e.tier}</span>
          <span className="board-score">{e.score.toLocaleString()}</span>
        </li>
      ))}
    </ol>
  );
}
