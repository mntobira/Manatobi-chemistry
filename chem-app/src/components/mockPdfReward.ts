/** 通し模試PDFはガチャの景品（2026-12-23）。持っているかの判定と、ガチャ画面への案内をここにまとめる。 */
import { useGrowthProgress } from '../hooks/useGrowthProgress';
import { safeSetItem } from '../utils/storageGuard';

export function useOwnedPdfIds(): ReadonlySet<string> {
  const { progress } = useGrowthProgress();
  return new Set(progress?.owned ?? []);
}

/** その科目の模試PDFが出るガチャを選んでから、ガチャ画面を開く */
export function goToPdfGacha(examCategory: 'basic' | 'advanced' | undefined, open?: () => void): void {
  safeSetItem('mntb:gachaPool', examCategory === 'advanced' ? 'niji' : 'kyotsu');
  open?.();
}
