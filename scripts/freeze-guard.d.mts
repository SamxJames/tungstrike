export const FROZEN: string[]
export const CSS_FILE: string
export function findViolations(changedFiles: string[], cssDiff?: string): string[]
export function format(violations: string[]): string
