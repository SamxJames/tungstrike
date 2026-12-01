/** Types for scripts/perf-budget.mjs (so its test type-checks). */
export function measureJs(distDir: string): { files: { file: string; gzip: number }[]; total: number }
export function checkBudget(total: number, baseline: number, allowancePct: number): { ok: boolean; total: number; baseline: number; limit: number; overBy: number }
export function format(r: ReturnType<typeof checkBudget>): string
