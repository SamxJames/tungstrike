// Pins WCAG text contrast for the UI colour pairs in styles.css (outside the throw stage canvas).
// Colours are read from the CSS itself, so a bad edit there fails this test.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');

function rule(selector: string): string {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(?:^|\\n|\\})\\s*${esc}\\s*\\{([^}]*)\\}`).exec(css);
  if (!m) throw new Error(`selector not found in styles.css: ${selector}`);
  return m[1];
}

function resolve(value: string): string {
  const v = /^var\((--[\w-]+)\)$/.exec(value.trim());
  if (!v) return value.trim();
  const m = new RegExp(`${v[1]}:\\s*([^;]+);`).exec(rule(':root'));
  if (!m) throw new Error(`css variable not found: ${v[1]}`);
  return m[1].trim();
}

function prop(selector: string, name: string): string {
  const m = new RegExp(`(?:^|;|\\s)${name}:\\s*([^;]+)`).exec(rule(selector));
  if (!m) throw new Error(`${name} not set on ${selector}`);
  return resolve(m[1]);
}

function rgb(hex: string): [number, number, number] {
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(hex);
  const m = /^#([0-9a-f]{6})$/i.exec(short ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}` : hex);
  if (!m) throw new Error(`not a #rgb or #rrggbb colour: ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const BLACK = '#000000'; // .overlay is rgba(0,0,0,0.97): treated as black.

// [label, text colour, background colour, minimum ratio]. 4.5 for body text, 3 for large text.
const pairs: [string, string, string, number][] = [
  ['body text on page', prop(':root', '--text'), prop(':root', '--bg'), 4.5],
  ['body text on panel', prop(':root', '--text'), prop(':root', '--panel'), 4.5],
  ['muted text on page', prop(':root', '--muted'), prop(':root', '--bg'), 4.5],
  ['muted text on panel', prop(':root', '--muted'), prop(':root', '--panel'), 4.5],
  ['accent text on page', prop(':root', '--accent'), prop(':root', '--bg'), 4.5],
  ['accent text on panel', prop(':root', '--accent'), prop(':root', '--panel'), 4.5],
  ['body text on overlay', prop(':root', '--text'), BLACK, 4.5],
  ['muted text on overlay', prop(':root', '--muted'), BLACK, 4.5],
  ['primary button', prop('.btn.primary', 'color'), prop('.btn.primary', 'background'), 4.5],
  ['pad label', prop(':root', '--text'), prop('.pad', 'background'), 3],
  ['pad label pressed', prop(':root', '--text'), prop('.pad:active', 'background'), 3],
  ['link banner', prop('.link-banner', 'color'), prop('.link-banner', 'background'), 4.5],
];

describe('UI text contrast (WCAG)', () => {
  it('computes known ratios', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });

  it.each(pairs)('%s', (label, fg, bg, min) => {
    expect(contrast(fg, bg), `${label}: ${fg} on ${bg}`).toBeGreaterThanOrEqual(min);
  });
});
