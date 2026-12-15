import type { ChemChapterSpec } from '../types';
import { INORGANIC_UNITS_1 } from './units/inorganic1';
import { INORGANIC_UNITS_2 } from './units/inorganic2';
import { INORGANIC_UNITS_3 } from './units/inorganic3';
import { INORGANIC_UNITS_4 } from './units/inorganic4';
import { INORGANIC_UNITS_5 } from './units/inorganic5';
import { INORGANIC_UNITS_6 } from './units/inorganic6';
import { WAVE2_INORGANIC_UNITS } from './units/commonTestWave2';
import { WAVE3_INORGANIC_UNITS } from './units/commonTestWave3';
import { WAVE4_INORGANIC_UNITS } from './units/commonTestWave4';
import { WAVE5_INORGANIC_UNITS } from './units/commonTestWave5';
import { WAVE6_INORGANIC_UNITS } from './units/commonTestWave6';
import { THEORY_INORGANIC_SUPPLEMENT_PROBLEMS } from './units/theoryInorganicSupplements';
import { MASTERY_UNIT_SUPPLEMENT_PROBLEMS } from './units/masteryUnitSupplements';
import { MULTI_SELECT_SUPPLEMENT_PROBLEMS } from './units/multiSelectSupplements';
import { KYOTSU_NEW_PROBLEMS } from './units/kyotsuNew';

const RAW_UNITS: readonly ChemChapterSpec[] = [
  ...INORGANIC_UNITS_1,
  ...INORGANIC_UNITS_2,
  ...INORGANIC_UNITS_3,
  ...INORGANIC_UNITS_4,
  ...INORGANIC_UNITS_5,
  ...INORGANIC_UNITS_6,
  ...WAVE2_INORGANIC_UNITS,
  ...WAVE3_INORGANIC_UNITS,
  ...WAVE4_INORGANIC_UNITS,
  ...WAVE5_INORGANIC_UNITS,
  ...WAVE6_INORGANIC_UNITS,
];

export const INORGANIC_CHAPTERS: readonly ChemChapterSpec[] = RAW_UNITS.map(unit => {
  const extra1 = THEORY_INORGANIC_SUPPLEMENT_PROBLEMS[unit.id] ?? [];
  const extra2 = MASTERY_UNIT_SUPPLEMENT_PROBLEMS[unit.id] ?? [];
  const extra3 = MULTI_SELECT_SUPPLEMENT_PROBLEMS[unit.id] ?? [];
  const extra4 = KYOTSU_NEW_PROBLEMS[unit.id] ?? [];
  return extra1.length > 0 || extra2.length > 0 || extra3.length > 0 || extra4.length > 0
    ? { ...unit, problems: [...unit.problems, ...extra1, ...extra2, ...extra3, ...extra4] }
    : unit;
});
