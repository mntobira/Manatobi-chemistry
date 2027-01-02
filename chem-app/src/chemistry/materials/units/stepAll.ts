/* 単元ごとの基本の段階問題をまとめる */
import type { ChemProblemSpec } from '../../types';
import { GAS_STEPS } from './stepGas';
import { SOLUTION_STEPS } from './stepSolution';
import { THERMO_STEPS } from './stepThermo';
import { EQUIL_STEPS } from './stepEquil';
import { ELECTRO_STEPS } from './stepElectro';
import { BASIC_STEPS_1 } from './stepBasic1';
import { BASIC_STEPS_2 } from './stepBasic2';

export const STEP_PROBLEMS: Record<string, ChemProblemSpec[]> = { ...GAS_STEPS, ...SOLUTION_STEPS, ...THERMO_STEPS, ...EQUIL_STEPS, ...ELECTRO_STEPS, ...BASIC_STEPS_1, ...BASIC_STEPS_2 };
