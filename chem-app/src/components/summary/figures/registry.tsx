import type { ComponentType } from 'react';
import * as atoms from './atoms';
import * as charts from './charts';
import * as ions from './ions';
import * as lab from './lab';
import * as maps from './maps';
import * as misc from './misc';
import * as plant from './plant';
import * as tables from './tables';
import { Arrow, Card, Svg } from './kit';

const DownArrow = () => (
  <Card plain>
    <Svg h={30} title="下向きの矢印"><Arrow x1={170} y1={0} x2={170} y2={28} w={8} head={14} color="#CE9191" /></Svg>
  </Card>
);

const all = { ...atoms, ...charts, ...ions, ...lab, ...misc, ...maps, ...plant, ...tables, DownArrow } as unknown as Record<string, ComponentType>;

export function Figure({ id }: { id: string }) {
  const Body = all[id];
  return Body ? (
    <div data-chem-fig={id} style={{ minWidth: 0 }}>
      <Body />
    </div>
  ) : null;
}
