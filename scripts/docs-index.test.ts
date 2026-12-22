import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

describe('docs index', () => {
  it('links every file under docs/', () => {
    const index = readFileSync('docs/README.md', 'utf8');
    const missing = walk('docs')
      .map((f) => relative('docs', f).split('\\').join('/'))
      .filter((f) => f !== 'README.md' && !index.includes(`](${f})`));
    expect(missing).toEqual([]);
  });

  it('keeps handover under 150 lines', () => {
    expect(readFileSync('docs/handover.md', 'utf8').split('\n').length).toBeLessThan(150);
  });
});
