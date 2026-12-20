/**
 * When and from how far a battle's pin is seen on the globe.
 *
 * In TIME a pin shows from the battle's year for BATTLE_VISIBLE_YEARS after
 * it (battles are moments). In SPACE the pin shows at every zoom and its name
 * from BATTLE_LABEL_MAX_M inwards, so it is findable from a whole-continent
 * view down to the field. A battle whose on-map reconstruction is staged hides
 * its own pin inside STAGED_PIN_HIDE_M, where it would stand over the troops.
 */
import type { Battle } from './types';

/** Kept in sync with the timeline's red pin flare and the red war borders. */
export const BATTLE_VISIBLE_YEARS = 3;
/** A battle's name shows from this camera distance inwards (metres). */
export const BATTLE_LABEL_MAX_M = 6_000_000;
/** Inside a staged reconstruction its own pin steps aside within this range (metres). */
export const STAGED_PIN_HIDE_M = 9_000;

export function battlePinShown(battle: Pick<Battle, 'year'>, year: number, showBattles: boolean): boolean {
  return showBattles && year >= battle.year && year <= battle.year + BATTLE_VISIBLE_YEARS;
}

/** The [near, far] camera distances at which the pin itself is drawn. */
export function battlePinRange(battleId: string, stagedSceneBattleId?: string): [number, number] {
  return [battleId === stagedSceneBattleId ? STAGED_PIN_HIDE_M : 0, Number.MAX_VALUE];
}
