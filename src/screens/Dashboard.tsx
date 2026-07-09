import { useMemo, useState } from "react";
import { CategoryChart } from "../components/CategoryChart";
import { Leaderboard } from "../components/Leaderboard";
import { categoryHistory, currentScores } from "../engine/scoring";
import { getOrCreateTodaySession } from "../engine/sessionPlan";
import {
  getLeaderboard,
  getPersonalBest,
  getResults,
  getStreak,
  resetProfile,
} from "../engine/storage";
import { CATEGORIES, CATEGORY_IDS, type GameDefinition } from "../engine/types";
import { GAMES, gameById } from "../games/registry";

interface Props {
  onStartSession(gameIds: string[]): void;
  onPlaySolo(gameId: string): void;
}

export function Dashboard({ onStartSession, onPlaySolo }: Props) {
  const [, bump] = useState(0);
  const [openBoard, setOpenBoard] = useState<string | null>(null);

  const results = useMemo(() => getResults(), []);
  const scores = useMemo(() => currentScores(results, GAMES), [results]);
  const history = useMemo(() => categoryHistory(results, GAMES), [results]);
  const streak = getStreak();
  const session = getOrCreateTodaySession(GAMES);
  const remaining = session.gameIds.filter((id) => !session.completed.includes(id));
  const sessionDone = remaining.length === 0;

  function handleReset() {
    if (
      window.confirm(
        "Reset profile? This wipes all history, streaks, difficulty levels, and leaderboards."
      )
    ) {
      resetProfile();
      bump((n) => n + 1);
      window.location.reload();
    }
  }

  return (
    <div className="dash">
      <header className="dash-head">
        <div>
          <h1 className="app-name">Neuro Arcade</h1>
          <p className="muted">Daily brain training, entirely on your machine.</p>
        </div>
        <div className="dash-stats">
          <div className="stat-tile">
            <span className="stat-value">
              {scores.overall === null ? "--" : scores.overall}
            </span>
            <span className="stat-label">Arcade Index</span>
          </div>
          <div className="stat-tile">
            <span className="stat-value">{streak.count}</span>
            <span className="stat-label">Day streak</span>
          </div>
        </div>
      </header>

      <section className="card session-card">
        <div className="card-head">
          <h2>Today's session</h2>
          {!sessionDone && (
            <button
              className="btn btn-primary"
              onClick={() => onStartSession(remaining)}
            >
              {session.completed.length ? "Resume session" : "Start session"}
            </button>
          )}
        </div>
        {sessionDone ? (
          <p className="session-done">
            [OK] Session complete - come back tomorrow, or replay any game below.
          </p>
        ) : (
          <p className="muted">
            {session.gameIds.length} games picked for you, weighted toward your
            weaker categories.
          </p>
        )}
        <ol className="session-list">
          {session.gameIds.map((id) => {
            const g = gameById(id);
            if (!g) return null;
            const done = session.completed.includes(id);
            return (
              <li key={id} className={"session-item" + (done ? " done" : "")}>
                <span
                  className="cat-dot"
                  style={{ background: CATEGORIES[g.category].color }}
                />
                <span className="session-game">{g.name}</span>
                <span className="muted">{CATEGORIES[g.category].label}</span>
                <span className="session-mark">{done ? "[OK]" : ""}</span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Progress over time</h2>
        </div>
        {history.length === 0 ? (
          <p className="muted">
            Your category scores will chart here once you have played some games.
          </p>
        ) : history.length === 1 ? (
          <>
            <p className="muted">
              First day of data logged. Come back tomorrow and this becomes a
              trend line.
            </p>
            <CategoryChart points={history} />
          </>
        ) : (
          <CategoryChart points={history} />
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Category scores</h2>
        </div>
        {results.length === 0 ? (
          <p className="muted">
            No games played yet. Finish your first session and your scores will
            show up here.
          </p>
        ) : (
          <div className="cat-bars">
            {CATEGORY_IDS.map((cat) => {
              const score = scores.byCategory[cat];
              return (
                <div key={cat} className="cat-bar-row">
                  <span className="cat-bar-label">{CATEGORIES[cat].label}</span>
                  <div className="cat-bar-track">
                    <div
                      className="cat-bar-fill"
                      style={{
                        width: (score === undefined ? 0 : score / 10) + "%",
                        background: CATEGORIES[cat].color,
                      }}
                    />
                  </div>
                  <span className="cat-bar-value">
                    {score === undefined ? "--" : score}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>All games</h2>
        </div>
        <div className="game-grid">
          {GAMES.map((g: GameDefinition) => {
            const best = getPersonalBest(g.id);
            const open = openBoard === g.id;
            return (
              <div key={g.id} className="game-card">
                <div className="game-card-top">
                  <span
                    className="cat-chip"
                    style={{ background: CATEGORIES[g.category].color }}
                  >
                    {CATEGORIES[g.category].label}
                  </span>
                  <h3>{g.name}</h3>
                  <p className="muted">{g.tagline}</p>
                </div>
                <div className="game-card-meta">
                  <span className="muted">
                    Best: {best === null ? "--" : best.toLocaleString()}
                  </span>
                  <div className="game-card-actions">
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setOpenBoard(open ? null : g.id)}
                    >
                      {open ? "Hide top 5" : "Top 5"}
                    </button>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => onPlaySolo(g.id)}
                    >
                      Play
                    </button>
                  </div>
                </div>
                {open && <Leaderboard entries={getLeaderboard(g.id)} />}
              </div>
            );
          })}
        </div>
      </section>

      <footer className="dash-foot">
        <button className="btn btn-danger-ghost" onClick={handleReset}>
          Reset profile
        </button>
      </footer>
    </div>
  );
}
