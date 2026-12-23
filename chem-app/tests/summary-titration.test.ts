import { describe, expect, it } from 'vitest';
import { phAt, phTwoStage } from '../src/components/summary/figures/charts';

// 滴定曲線の図は計算で描いているので、教科書の値（中和点の位置と pH）からずれないことを確かめる
describe('滴定曲線の図', () => {
  it('強酸に強塩基：10 mL で中和点 pH 7', () => {
    expect(phAt(0, false, false)).toBeCloseTo(1, 1);
    expect(phAt(10, false, false)).toBeCloseTo(7, 1);
    expect(phAt(9, false, false)).toBeLessThan(3);
    expect(phAt(11, false, false)).toBeGreaterThan(11);
  });

  it('弱酸に強塩基は塩基性、弱塩基に強酸は酸性の側に中和点がある', () => {
    expect(phAt(10, true, false)).toBeCloseTo(8.7, 1);
    expect(phAt(10, false, true, false)).toBeCloseTo(5.3, 1);
    expect(phAt(0, false, true, false)).toBeGreaterThan(10.5);
  });

  it('弱塩基に弱酸を滴下すると、pH は下がっていき中和点はほぼ 7', () => {
    const ph = [0, 5, 10, 15, 20].map(v => phAt(v, true, true, false));
    expect([...ph].sort((a, b) => b - a)).toEqual(ph);
    expect(ph[2]).toBeCloseTo(7, 1);
  });

  it('二段階滴定：第1中和点は pH 8.3 付近、第2中和点は pH 4 付近', () => {
    expect(phTwoStage(0)).toBeGreaterThan(12.5);
    expect(phTwoStage(20)).toBeCloseTo(8.3, 1);
    expect(phTwoStage(30)).toBeCloseTo(4, 1);
  });
});
