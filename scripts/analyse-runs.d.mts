/** Types for scripts/analyse-runs.mjs (so its test type-checks). */
export function analyse(text: string): string[]
export interface ReadoutRow {
  name: string
  device: string
  started: number
  won: number
  mostly: number
  sometimes: number
  rarely: number
  reached10: boolean
  startedAnother: boolean
  quitDarts: number
  lead: string
  offSettings: number
  aimedOk: boolean
}
export function readout(text: string, opts?: { frozen?: string }): { rows: ReadoutRow[]; lines: string[]; decisionDraft: string }
