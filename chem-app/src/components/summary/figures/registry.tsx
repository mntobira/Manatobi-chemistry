import type { ComponentType } from 'react';
import * as aromatic from './aromatic';
import * as atoms from './atoms';
import * as biomol from './biomol';
import * as charts from './charts';
import * as ions from './ions';
import * as lab from './lab';
import * as maps from './maps';
import * as misc from './misc';
import * as organic from './organic';
import * as oxygen from './oxygen';
import * as plant from './plant';
import * as polymer from './polymer';
import * as tables from './tables';
import * as theoryChange from './theoryChange';
import * as theoryMatter from './theoryMatter';
import { Arrow, Card, Svg } from './kit';

const DownArrow = () => (
  <Card plain>
    <Svg h={30} title="下向きの矢印"><Arrow x1={170} y1={0} x2={170} y2={28} w={8} head={14} color="#CE9191" /></Svg>
  </Card>
);

const modules = [atoms, charts, ions, lab, misc, maps, plant, tables, aromatic, biomol, organic, oxygen, polymer, theoryMatter, theoryChange];
const all = Object.assign({ DownArrow }, ...modules) as Record<string, ComponentType>;

/** テスト用：画面に出せる図の名前 */
export const FIGURE_IDS: ReadonlySet<string> = new Set(Object.keys(all));

export function Figure({ id }: { id: string }) {
  const Body = all[id];
  return Body ? (
    <div data-chem-fig={id} style={{ minWidth: 0 }}>
      <Body />
    </div>
  ) : null;
}
