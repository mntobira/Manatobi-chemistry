import type { ChemChapterSpec } from '../types';
import { ORGANIC_UNITS_1 } from './units/organic1';
import { ORGANIC_UNITS_2 } from './units/organic2';
import { ORGANIC_UNITS_3 } from './units/organic3';
import { ORGANIC_UNITS_4 } from './units/organic4';
import { ORGANIC_UNITS_5 } from './units/organic5';
import { ORGANIC_UNITS_6 } from './units/organic6';
import { WAVE2_ORGANIC_UNITS } from './units/commonTestWave2';
import { WAVE3_ORGANIC_UNITS } from './units/commonTestWave3';
import { WAVE4_ORGANIC_UNITS } from './units/commonTestWave4';
import { WAVE5_ORGANIC_UNITS } from './units/commonTestWave5';
import { WAVE6_ORGANIC_UNITS } from './units/commonTestWave6';
import { ORGANIC_POLYMER_SUPPLEMENT_PROBLEMS } from './units/organicPolymerSupplements';
import { MASTERY_UNIT_SUPPLEMENT_PROBLEMS } from './units/masteryUnitSupplements';
import { MULTI_SELECT_SUPPLEMENT_PROBLEMS } from './units/multiSelectSupplements';
import { KYOTSU_NEW_PROBLEMS } from './units/kyotsuNew';

const RAW_UNITS: readonly ChemChapterSpec[] = [
  ...ORGANIC_UNITS_1,
  ...ORGANIC_UNITS_2,
  ...ORGANIC_UNITS_3,
  ...ORGANIC_UNITS_4,
  ...ORGANIC_UNITS_5,
  ...ORGANIC_UNITS_6,
  ...WAVE2_ORGANIC_UNITS,
  ...WAVE3_ORGANIC_UNITS,
  ...WAVE4_ORGANIC_UNITS,
  ...WAVE5_ORGANIC_UNITS,
  ...WAVE6_ORGANIC_UNITS,
];

export const ORGANIC_CHAPTERS: readonly ChemChapterSpec[] = RAW_UNITS.map(unit => {
  const extra1 = ORGANIC_POLYMER_SUPPLEMENT_PROBLEMS[unit.id] ?? [];
  const extra2 = MASTERY_UNIT_SUPPLEMENT_PROBLEMS[unit.id] ?? [];
  const extra3 = MULTI_SELECT_SUPPLEMENT_PROBLEMS[unit.id] ?? [];
  const extra4 = KYOTSU_NEW_PROBLEMS[unit.id] ?? [];
  return extra1.length > 0 || extra2.length > 0 || extra3.length > 0 || extra4.length > 0
    ? { ...unit, problems: [...unit.problems, ...extra1, ...extra2, ...extra3, ...extra4] }
    : unit;
});
