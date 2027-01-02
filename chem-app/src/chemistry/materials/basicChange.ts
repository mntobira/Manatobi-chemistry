import type { ChemChapterSpec } from '../types';
import { BASIC_CHANGE_UNITS_1 } from './units/basicChange1';
import { BASIC_CHANGE_UNITS_2 } from './units/basicChange2';
import { BASIC_CHANGE_UNITS_3 } from './units/basicChange3';
import { BASIC_CHANGE_UNITS_4 } from './units/basicChange4';
import { BASIC_CHANGE_UNITS_5 } from './units/basicChange5';
import { BASIC_CHANGE_UNITS_6 } from './units/basicChange6';
import { BASIC_CHANGE_UNITS_7 } from './units/basicChange7';
import { WAVE2_BASIC_CHANGE_UNITS } from './units/commonTestWave2';
import { WAVE3_BASIC_CHANGE_UNITS } from './units/commonTestWave3';
import { WAVE4_BASIC_CHANGE_UNITS } from './units/commonTestWave4';
import { WAVE5_BASIC_CHANGE_UNITS } from './units/commonTestWave5';
import { WAVE6_BASIC_CHANGE_UNITS } from './units/commonTestWave6';
import { STEP_PROBLEMS } from './units/stepAll';
import { BASIC_SUPPLEMENT_PROBLEMS } from './units/basicSupplements';
import { MASTERY_UNIT_SUPPLEMENT_PROBLEMS } from './units/masteryUnitSupplements';
import { MULTI_SELECT_SUPPLEMENT_PROBLEMS } from './units/multiSelectSupplements';
import { KYOTSU_NEW_PROBLEMS } from './units/kyotsuNew';

const RAW_UNITS: readonly ChemChapterSpec[] = [
  ...BASIC_CHANGE_UNITS_1,
  ...BASIC_CHANGE_UNITS_2,
  ...BASIC_CHANGE_UNITS_3,
  ...BASIC_CHANGE_UNITS_4,
  ...BASIC_CHANGE_UNITS_5,
  ...BASIC_CHANGE_UNITS_6,
  ...BASIC_CHANGE_UNITS_7,
  ...WAVE2_BASIC_CHANGE_UNITS,
  ...WAVE3_BASIC_CHANGE_UNITS,
  ...WAVE4_BASIC_CHANGE_UNITS,
  ...WAVE5_BASIC_CHANGE_UNITS,
  ...WAVE6_BASIC_CHANGE_UNITS,
];

export const BASIC_CHANGE_CHAPTERS: readonly ChemChapterSpec[] = RAW_UNITS.map(unit => {
  const extra1 = BASIC_SUPPLEMENT_PROBLEMS[unit.id] ?? [];
  const extra2 = MASTERY_UNIT_SUPPLEMENT_PROBLEMS[unit.id] ?? [];
  const extra3 = MULTI_SELECT_SUPPLEMENT_PROBLEMS[unit.id] ?? [];
  const extra4 = KYOTSU_NEW_PROBLEMS[unit.id] ?? [];
  // 基本の段階問題は、難しい大問より先に解く
  const steps = STEP_PROBLEMS[unit.id] ?? [];
  return steps.length > 0 || extra1.length > 0 || extra2.length > 0 || extra3.length > 0 || extra4.length > 0
    ? { ...unit, problems: [...steps, ...unit.problems, ...extra1, ...extra2, ...extra3, ...extra4] }
    : unit;
});
