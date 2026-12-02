import { loadJson, saveJson } from './store.ts'

const HINT_KEY = 'ts.hint.v1'

/** True once the player has dismissed the first-leg how-to-play hint on this phone. */
export function hintDismissed(storage?: Storage): boolean {
  return loadJson<unknown>(HINT_KEY, false, storage) === true
}

export function dismissHint(storage?: Storage): void {
  saveJson(HINT_KEY, true, storage)
}
