export type MemoryAlgorithm = 'first-fit' | 'best-fit' | 'worst-fit';
export type MemoryMode = 'fixed' | 'dynamic';

export interface MemoryBlockInput {
  id: string;
  size: number;
}

export interface MemoryRequestInput {
  id: string;
  size: number;
}

export interface MemorySegment {
  key: string;
  blockId: string;
  startAddr: number;
  endAddr: number;
  size: number;
  allocatedTo: string | null;
  requestedSize: number;
  internalFragmentation: number;
}

export interface MemoryPlacement {
  requestId: string;
  requestSize: number;
  allocated: boolean;
  blockId: string | null;
  startAddr: number | null;
  endAddr: number | null;
  internalFragmentation: number;
  reason: string;
}

export interface MemoryStep {
  stepIndex: number;
  requestId: string | null;
  requestSize: number | null;
  allocated: boolean | null;
  chosenBlockId: string | null;
  segments: MemorySegment[];
  reason: string;
}

export interface MemorySimulationResult {
  algorithm: MemoryAlgorithm;
  mode: MemoryMode;
  totalMemory: number;
  allocatedMemory: number;
  internalFragmentation: number;
  externalFragmentation: number;
  totalFreeSpace: number;
  largestFreeHole: number;
  allocatedCount: number;
  failedCount: number;
  utilizationPercent: number;
  placements: MemoryPlacement[];
  finalSegments: MemorySegment[];
  steps: MemoryStep[];
}

export interface MemoryComparisonRow {
  algorithm: MemoryAlgorithm;
  label: string;
  allocatedCount: number;
  failedCount: number;
  allocatedMemory: number;
  internalFragmentation: number;
  externalFragmentation: number;
  totalFreeSpace: number;
  utilizationPercent: number;
}

export interface MemoryPreset {
  id: string;
  name: string;
  description: string;
  mode: MemoryMode;
  blocks: MemoryBlockInput[];
  requests: MemoryRequestInput[];
}
