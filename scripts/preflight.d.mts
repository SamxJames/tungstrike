/** Types for scripts/preflight.mjs (so its test type-checks). */
export interface PreflightResult { name: string; ok: boolean; reason: string }
export const DEFAULT_BASE: string
export function checkSettingsHash(hash: string): { ok: boolean; reason: string }
export function runPreflight(opts: {
  base: string
  hash: string
  fetchText: (url: string) => Promise<{ status: number; url?: string; text: string }>
  gate1Sha: string | null
}): Promise<PreflightResult[]>
export function format(results: PreflightResult[]): string
