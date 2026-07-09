import { getPersonalBest } from "../engine/storage";
import { CATEGORIES, type StoredResult } from "../engine/types";
import { gameById } from "../games/registry";

interface Props {
  results: StoredResult[];
  onDone(): void;
}

export function SessionSummary({ results, onDone }: Props) {
  const total = results.reduce((a, r) => a + r.score, 0);
  return (
    <div className="dash">
      <header className="dash-head">
        <div>
          <h1 className="app-name">Session complete</h1>
          <p className="muted">
            {results.length} games - {total.toLocaleString()} total points
          </p>
        </div>
      </header>
      <section className="card">
        <div className="summary-list">
          {results.map((r) => {
            const g = gameById(r.gameId);
            if (!g) return null;
            const best = getPersonalBest(g.id);
            const isBest = best !== null && r.score >= best;
            return (
              <div key={r.id} className="summary-row">
                <span
                  className="cat-dot"
                  style={{ background: CATEGORIES[g.category].color }}
                />
                <div className="summary-name">
                  <strong>{g.name}</strong>
                  <span className="muted">{CATEGORIES[g.category].label}</span>
                </div>
                <div className="summary-score">
                  <strong>{r.score.toLocaleString()}</strong>
                  <span className="muted">
                    {isBest ? "Personal best!" : "tier " + r.maxTier}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <button className="btn btn-primary" onClick={onDone}>
          Back to dashboard
        </button>
      </section>
    </div>
  );
}
