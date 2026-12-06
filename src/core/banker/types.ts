export interface BankerState {
  processNames: string[];
  resourceNames: string[];
  allocation: number[][];
  max: number[][];
  available: number[];
}

export interface BankerStep {
  stepIndex: number;
  checkedProcessIndex: number | null;
  checkedProcessName: string | null;
  passed: boolean | null;
  shortfall: number[] | null;
  workBefore: number[];
  workAfter: number[];
  finish: boolean[];
  safeSequenceSoFar: string[];
  reason: string;
}

export interface SafetyCheckResult {
  isSafe: boolean;
  safeSequence: string[];
  stuckProcesses: string[];
  need: number[][];
  finalWork: number[];
  steps: BankerStep[];
}

export type RequestDenialCode = 'EXCEEDS_NEED' | 'EXCEEDS_AVAILABLE' | 'UNSAFE_STATE';

export interface ResourceRequestResult {
  granted: boolean;
  denialCode: RequestDenialCode | null;
  processName: string;
  request: number[];
  reason: string;
  safetyResult: SafetyCheckResult | null;
  nextState: BankerState | null;
}

export interface BankerPreset {
  id: string;
  name: string;
  description: string;
  state: BankerState;
  sampleRequests: {
    label: string;
    processIndex: number;
    request: number[];
  }[];
}
