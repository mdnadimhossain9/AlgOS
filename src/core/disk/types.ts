export type DiskAlgorithm = 'fcfs' | 'sstf' | 'scan' | 'c-scan' | 'look' | 'c-look';
export type DiskDirection = 'up' | 'down';

export interface DiskMoveStep {
  stepIndex: number;
  from: number;
  to: number;
  distance: number;
  isBoundary: boolean;
  isReturnSweep: boolean;
  servedRequest: number | null;
  remainingRequests: number[];
  cumulativeMovement: number;
  reason: string;
}

export interface DiskSimulationResult {
  algorithm: DiskAlgorithm;
  initialHead: number;
  maxCylinder: number;
  direction: DiskDirection;
  seekTimePerCylinder: number;
  countReturnSweep: boolean;
  requests: number[];
  serveSequence: number[];
  totalHeadMovement: number;
  estimatedSeekTimeMs: number;
  steps: DiskMoveStep[];
}

export interface DiskComparisonRow {
  algorithm: DiskAlgorithm;
  label: string;
  totalHeadMovement: number;
  estimatedSeekTimeMs: number;
  stepCount: number;
}

export interface DiskPreset {
  id: string;
  name: string;
  description: string;
  initialHead: number;
  maxCylinder: number;
  direction: DiskDirection;
  seekTimePerCylinder: number;
  requests: number[];
}
