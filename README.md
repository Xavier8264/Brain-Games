# Neuro Arcade

A local, single-user brain-training web app: a daily session of 4 games
drawn from a 10-game pool across 5 cognitive categories, adaptive
difficulty, per-game top-5 leaderboards, and a dashboard that charts
category scores over time.

Runs entirely on your machine. No accounts, no cloud, offline once
dependencies are installed.

## Run it

```sh
npm install
npm run dev
```

Then open <http://localhost:5173>

## The games

| Category | Games |
| --- | --- |
| Memory | Echo Grid (sequence recall), Pair Cache (pair matching) |
| Attention | Focus Sweep (visual search), Signal Watch (go/no-go) |
| Speed | Tap Pulse (reaction time), Swift Sort (rapid categorization) |
| Problem Solving | Rule Weaver (pattern induction), Word Rungs (word ladders) |
| Flexibility | Switch Track (task switching), Spin Match (mental rotation) |

## How it works

- **Engine vs games**: `src/engine/` owns the clock, staircase difficulty
  (3 right in a row -> tier up, 2 wrong -> tier down, tiers 1-10), score
  accumulation, result logging, and leaderboards. Each game in `src/games/`
  only renders stimuli and reports answers through a small `GameApi`.
  Adding game #11 is one component, one `GameDefinition`, one registry entry.
- **Scoring**: raw scores normalize to a 0-1000 index per game against a
  reference score, recency-weighted; category scores average their games;
  the overall Arcade Index averages categories.
- **Sessions**: 4 games per day, weighted toward weaker categories,
  deterministic per calendar day.
- **Storage**: everything lives in one localStorage document
  (`neuro-arcade:v1`), so progress survives restarts and "Reset profile"
  is one click.
- **Leaderboards**: each game keeps its own local top 5; a qualifying
  score prompts an arcade-style name entry on the results screen. Names
  are labels only - no identity, no accounts.
