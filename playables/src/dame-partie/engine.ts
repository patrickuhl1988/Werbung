// Einstieg für die spielbare Anzeige „Dame Meister · Partie“: bündelt die Original-Regeln und die
// Original-KI der App (lib/game/rules.ts, lib/game/ai.ts). `@app` zeigt beim Bauen auf das App-Projekt.
import { createGame, generateMoves, applyMove, countPieces } from '@app/lib/game/rules';
import { AI_SETTINGS, findBestMoveWithSettings } from '@app/lib/game/ai';
import type { GameState, Move } from '@app/lib/game/types';

/** Gegner der Anzeige: genau die App-Stufe „Mittel“ (AI_SETTINGS.medium). */
export const COMPUTER = AI_SETTINGS.medium;
/** Tipp für den Spieler: fehlerfrei, aber flach genug für schwache Geräte. */
export const HINT = { maxDepth: 4, timeBudgetMs: 220, blunderChance: 0, noise: 0 };

export function newGame(): GameState { return createGame({ mandatoryCapture: true }); }
export function computerMove(state: GameState, rng?: () => number): Move | null {
  return findBestMoveWithSettings(state, COMPUTER, rng).move;
}
export function hintMove(state: GameState): Move | null {
  return findBestMoveWithSettings(state, HINT as any, () => 0.5).move;
}
export { generateMoves, applyMove, countPieces };
