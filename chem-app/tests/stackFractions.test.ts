import { describe, expect, it } from 'vitest';
import { stackFractions } from '../src/utils/stackFractions';

const flat = (t: string) =>
  stackFractions(t)
    .replace(/<span class="border-b[^>]*>/g, '{')
    .replace(/<\/span><span class="leading-none pt[^>]*>/g, '|')
    .replace(/<\/span><\/span>/g, '}')
    .replace(/<span[^>]*>/g, '');

describe('stackFractions', () => {
  it('数や式の割り算は横線の分数にする', () => {
    expect(flat('C = 8.8×12/44')).toBe('C = {8.8×12|44}');
    expect(flat('(5.00 × 3860) / (9.65×10⁴)')).toBe('{5.00 × 3860|9.65×10⁴}');
    expect(flat('d = PM/(RT)')).toBe('d = {PM|RT}');
    expect(flat('CaSO₄・1/2H₂O')).toBe('CaSO₄・{1|2}H₂O');
    expect(flat('CaSO₄·1/2H₂O')).toBe('CaSO₄·{1|2}H₂O');
    expect(flat('N / N₀')).toBe('{N|N₀}');
    expect(flat('$(3/4)^3$')).toBe('$(\\frac{3}{4})^3$');
  });
  it('単位や区切りの「/」は変えない', () => {
    for (const t of ['mol/L', 'g/cm³', 'L/(mol·s)', 'm/z=117', 'II/III', 'α/β', '再結晶/蒸留', '/chemistry/figures/a.svg']) {
      expect(stackFractions(t)).toBe(t);
    }
  });
});
