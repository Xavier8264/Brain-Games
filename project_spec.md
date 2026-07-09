# Prompt for Claude Code

Copy everything below the line into Claude Code as your initial task prompt.

Recommended workflow: save this file as `PROJECT_SPEC.md` in your project
root and paste it in as context first. Then drive the actual work with
`/goal`, one phase at a time (see the bottom of this file for the exact
commands). Don't paste this whole doc in as a `/goal` condition itself,
`/goal` conditions need to be short and measurable, this doc is the
background spec, not the goal statement.

---

## Objective

Build a local, single-user brain-training web app in the spirit of Lumosity: a
dashboard, a daily training session of 3-4 short games drawn from a rotating
pool, per-game difficulty scaling, and a performance dashboard that tracks
scores over time across cognitive categories.

This is an original implementation inspired by the brain-training genre. Do
not copy Lumosity's name, logo, branding, exact UI, copy, or any of their
specific proprietary game designs. Invent original game names and mechanics
that fit the categories below. Genre conventions (timed reaction tests,
n-back style memory tasks, pattern-matching puzzles) are fine to use since
they are generic and predate Lumosity; a literal reskin of their app is not.

## Research phase (do this first, before scaffolding anything)

Do extensive online research into Lumosity before writing any code:
- Their game categories and how they group/label them
- Actual game mechanics for their most well-known games (structure, timing,
  scoring pattern, how difficulty ramps)
- Session structure (how many games per day, how they're selected)
- Their scoring/index system (how they aggregate a single performance
  number across categories) and how progress is visualized
- Onboarding flow and dashboard layout patterns

This research is for genre understanding only, to inform original mechanics
and an original scoring system, not to copy their names, art, copy, or exact
game designs. Keep the IP boundary from the Objective section in mind while
doing this: understand the pattern, don't clone the specifics.

## Constraints

- Runs entirely locally. No auth, no external accounts, no cloud dependency.
- Single user, but store data so a "profile reset" is possible without
  touching source code.
- Persist progress across sessions/restarts (local DB or file-based storage,
  your call).
- Offline-capable once dependencies are installed.
- You choose the stack. Optimize for: fast local dev loop, easy to run with
  one command, and something you can iterate on quickly across many small
  game modules. State your stack choice and a one-line reason before you
  start scaffolding.
- Code style: ASCII only in all code and comments. No Unicode arrows,
  checkmarks, or X marks (use ->, [OK], [X], [!] instead).

## Architecture guidance

- Separate "game engine" concerns (timer, scoring, difficulty curve, result
  logging) from individual game modules, so adding game #11 later doesn't
  require touching the dashboard or storage layer.
- Each game should expose a consistent interface: start(difficulty),
  onRoundComplete(score), end() -> result object. Pick your own naming, but
  keep this contract consistent across all games.
- Difficulty scaling: each game should get harder/easier based on recent
  performance (simple staircase adjustment is fine, e.g. 3 correct in a row
  -> increase difficulty tier, 2 wrong -> decrease). Don't over-engineer this
  into a real adaptive ML system, it's a training app, not a clinical tool.
- Data model needs, at minimum: per-session results (game id, timestamp,
  difficulty, score, duration), and a derived per-category score history for
  charting.

## Games to build (10 total, across 5 categories, 2 each)

Use original names and mechanics, not literal Lumosity clones. Suggested
mechanics below, feel free to adjust:

**Memory**
1. Sequence Recall - watch a growing sequence (positions/colors/numbers),
   reproduce it in order.
2. Grid Match - short-term memory grid, flip cards, find pairs, timed.

**Attention**
3. Focus Sweep - target/distractor stream, tap only the correct target as
   items flash by.
4. Filter Field - sustained attention task, respond to a rare target amid
   frequent non-targets (classic go/no-go style).

**Processing Speed**
5. Reaction Tap - simple/choice reaction time test with escalating pace.
6. Quick Sort - rapidly categorize incoming items into 2-3 buckets against
   a timer.

**Problem Solving**
7. Pattern Logic - inductive reasoning puzzle, find the rule that completes
   a sequence or grid (Raven's-matrices-adjacent but simpler, original
   puzzles).
8. Word Ladder - transform one word to another one letter/step at a time
   within a move budget.

**Cognitive Flexibility**
9. Rule Switch - task-switching game, sorting rule changes mid-session
   (e.g. sort by color, then suddenly by shape) and score responsiveness
   to the switch.
10. Spatial Rotation - identify whether a rotated shape matches a target
    shape, timed.

## Dashboard / UX requirements

- Landing/dashboard: today's suggested session (3-4 games pulled from the
  pool, weighted toward weaker categories), overall "training streak," and
  a summary chart of category scores over time.
- Post-game: immediate score feedback vs personal best for that game.
- Simple session flow: pick or auto-assign 3-4 games -> play them back to
  back -> summary screen with results across categories.
- Keep visual design clean and original. Don't try to replicate Lumosity's
  specific color scheme or layout, pick your own.

## High score system

Each game keeps its own local top 5 leaderboard (per-game, not one global
board across all 10 games).

- Arcade-style, not an account system: if a just-completed score qualifies
  for that game's top 5, prompt a free-text name/initials entry right on
  the post-game results screen.
- The name is just a label attached to that score entry. There is no
  identity behind it: no accounts, no login, no session tracking, no
  linking entries back to "who" typed them. Two entries named "JD" are
  unrelated as far as the app is concerned.
- If the score doesn't qualify for the top 5, skip the prompt entirely.
- Store the leaderboard alongside the rest of the local data (same storage
  layer as session history). Persist across restarts like everything else.
- Display: show the current top 5 for a game somewhere natural, e.g. the
  game's own summary screen after playing it, or the game selection
  screen.

## Suggested build order (don't try to do this all in one shot)

1. Do the research phase above and summarize findings before writing code.
2. Scaffold project, pick stack, set up storage layer and the game-engine
   interface with one placeholder game end-to-end, including its top 5
   leaderboard and name-entry prompt (this proves the architecture).
3. Build out the remaining 9 games against the same interface, each with
   its own leaderboard.
4. Build the dashboard: session assembly logic, results storage, charts.
5. Polish: difficulty tuning, streak logic, empty states (first-ever
   session with no history, no leaderboard entries yet).

Confirm the plan and stack choice with me after step 2 before continuing to
step 3, so I can sanity-check the architecture (including the leaderboard
mechanism) before it's replicated across 9 more games.

## Success criteria

- `npm run dev` (or equivalent single command) launches the app locally
  with no manual config.
- All 10 games are playable end to end and log results.
- Dashboard shows real historical data after a few sessions, not mocked
  placeholder data.
- Progress persists across a full restart of the dev server / app.

## Using this spec with /goal

After pasting this file in as context, run one `/goal` per phase rather
than one giant goal for the whole project. Each condition below is written
to be something Claude's own output can prove (a command that runs, a file
that exists), per how the evaluator works: it only reads what's already in
the transcript, it doesn't independently check files.

Phase 1 (research):
```
/goal a written summary of Lumosity's game categories, session structure,
and scoring/index system has been posted in the conversation, or stop
after 15 turns
```

Phase 2 (architecture + 1 game):
```
/goal one placeholder game runs end to end via the dev command, writes a
session result to storage, and has a working top 5 leaderboard with a
name-entry prompt on a qualifying score, and the plan has been summarized
back to me for review, or stop after 25 turns
```

Stop here and actually review before continuing, per the build order
above.

Phase 3 (remaining 9 games):
```
/goal all 10 games listed in PROJECT_SPEC.md are implemented, playable via
the dev command, and each logs results and has a working top 5
leaderboard, or stop after 60 turns
```

Phase 4 (dashboard):
```
/goal the dashboard shows a real category-score chart built from actual
stored session history (not mock data) and a working session-assembly
flow that picks 3-4 games weighted toward weaker categories, or stop after
30 turns
```

Phase 5 (polish):
```
/goal empty states are handled for first-ever use (no session history, no
leaderboard entries), difficulty scaling has been tuned per game, and the
app runs clean end to end after a full restart, or stop after 25 turns
```

Adjust the turn caps if a phase is going faster or slower than expected.
Run `/goal` with no argument any time to see turns/tokens spent and the
evaluator's last reasoning.
