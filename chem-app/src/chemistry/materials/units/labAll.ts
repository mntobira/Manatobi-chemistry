import type { ChemProblemSpec } from '../../types';
import { LAB_BASIC } from './labBasic';
import { LAB_CHANGE } from './labChange';
import { LAB_THEORY } from './labTheory';
import { LAB_INORGANIC } from './labInorganic';
import { LAB_ORGANIC } from './labOrganic';
import { LAB_POLYMER } from './labPolymer';

export const ALL_LABS = [
  ...LAB_BASIC, ...LAB_CHANGE, ...LAB_THEORY, ...LAB_INORGANIC, ...LAB_ORGANIC, ...LAB_POLYMER,
];

export function labProblemsOf(chapterId: string): ChemProblemSpec[] {
  return ALL_LABS.filter(lab => lab.chapter === chapterId).map(lab => lab.problem);
}
