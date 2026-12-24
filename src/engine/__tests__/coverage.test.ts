// Fails if any rule ID in docs/EARNING_RULES.md has no test whose title names it.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const chart = readFileSync(join(here, '../../../docs/EARNING_RULES.md'), 'utf8');

/** Rules that are true but have nothing to compute — see chart §K "Informational rules". */
const INFORMATIONAL = ['MEM-03', 'FL-X-05', 'ST-02', 'ST-05', 'COM-BPC-04', 'COM-BPC-05'];

const chartIds = [...chart.matchAll(/^\| ([A-Z]+(?:-[A-Z0-9]+)+) \|/gm)].map((m) => m[1]);

const testSource = readdirSync(here)
  .filter((f) => f.endsWith('.test.ts') && f !== 'coverage.test.ts')
  .map((f) => readFileSync(join(here, f), 'utf8'))
  .join('\n');

/** A test/describe title string containing the ID as a whole token. */
function hasTestTitle(id: string): boolean {
  const esc = id.replace(/[-]/g, '\\-');
  return new RegExp(`(?:it|test|describe)(?:\\.each\\([\\s\\S]*?\\))?\\(\\s*['"\`][^'"\`]*\\b${esc}\\b`).test(testSource);
}

describe('Rule coverage', () => {
  it('the chart defines rule IDs', () => {
    expect(chartIds.length).toBeGreaterThan(100);
    expect(new Set(chartIds).size).toBe(chartIds.length); // no duplicates
  });

  it('every informational rule exists in the chart', () => {
    for (const id of INFORMATIONAL) expect(chartIds).toContain(id);
  });

  it('every computable rule has a test titled with its ID', () => {
    const missing = chartIds.filter((id) => !INFORMATIONAL.includes(id) && !hasTestTitle(id));
    expect(missing).toEqual([]);
  });
});
