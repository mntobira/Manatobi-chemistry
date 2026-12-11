import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/components/study-catalog.css', import.meta.url), 'utf8');

function spanThreeRules() {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selector, body]) => selector?.includes('.sc-eiken-list') && body?.includes('grid-column: span 3'))
    .map(([, selector]) => selector ?? '');
}

describe('教材カタログの化学カードレイアウト', () => {
  it('過去問分析カードをPC・スマホ両方で他の下段カードと同じ幅にする', () => {
    const rules = spanThreeRules();
    const analysisRules = rules.filter(selector => selector.includes('[data-content-kind="pastAnalysis"]'));

    expect(analysisRules).toHaveLength(2);
    expect(analysisRules.every(selector => selector.includes('[data-content-kind="mock"]'))).toBe(true);
  });
});
