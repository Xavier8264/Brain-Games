// Every playable game, in one place. The dashboard, session planner, and
// storage layer only ever see this list - adding a game is one import plus
// one array entry.

import type { GameDefinition } from "../engine/types";
import { echoGrid } from "./echoGrid";
import { pairCache } from "./pairCache";
import { focusSweep } from "./focusSweep";
import { signalWatch } from "./signalWatch";
import { tapPulse } from "./tapPulse";
import { swiftSort } from "./swiftSort";
import { ruleWeaver } from "./ruleWeaver";
import { wordRungs } from "./wordRungs";
import { switchTrack } from "./switchTrack";
import { spinMatch } from "./spinMatch";

export const GAMES: GameDefinition[] = [
  echoGrid,
  pairCache,
  focusSweep,
  signalWatch,
  tapPulse,
  swiftSort,
  ruleWeaver,
  wordRungs,
  switchTrack,
  spinMatch,
];

export function gameById(id: string): GameDefinition | undefined {
  return GAMES.find((g) => g.id === id);
}
