export type PagingAlgorithm = 'fifo' | 'lru' | 'optimal';

export interface PagingStep {
  stepIndex: number;
  page: number | null;
  frames: (number | null)[];
  isFault: boolean;
  hitSlot: number | null;
  victim: number | null;
  replacedSlot: number | null;
  lruOrder: number[]; // Most recently used -> Least recently used
  optimalNextUse: Record<number, number | null>;
  reason: string;
}

export interface PagingSimulationResult {
  algorithm: PagingAlgorithm;
  frameCount: number;
  referenceString: number[];
  pageFaults: number;
  pageHits: number;
  faultRate: number;
  hitRatio: number;
  steps: PagingStep[];
}

export interface PagingComparisonRow {
  algorithm: PagingAlgorithm;
  label: string;
  pageFaults: number;
  pageHits: number;
  faultRate: number;
  hitRatio: number;
}

export interface BeladyComparisonResult {
  referenceString: number[];
  frames3: PagingSimulationResult;
  frames4: PagingSimulationResult;
}

export interface PagingPreset {
  id: string;
  name: string;
  description: string;
  frameCount: number;
  referenceString: number[];
}
