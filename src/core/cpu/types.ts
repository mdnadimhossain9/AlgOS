export type CpuAlgorithm =
  | 'fcfs'
  | 'sjf'
  | 'srtf'
  | 'priority-np'
  | 'priority-p'
  | 'rr';

export type PriorityOrder = 'lower-is-higher' | 'higher-is-higher';

export type ProcessState = 'New' | 'Ready' | 'Running' | 'Waiting' | 'Terminated';

export interface CpuProcessInput {
  id: string;
  arrivalTime: number;
  burstTime: number;
  priority: number;
}

export interface GanttSegment {
  pid: string | 'IDLE';
  start: number;
  end: number;
}

export interface CpuStep {
  time: number;
  running: string | null;
  readyQueue: string[];
  processStates: Record<string, ProcessState>;
  remainingByPid: Record<string, number>;
  ganttSoFar: GanttSegment[];
  reason: string;
}

export interface CpuProcessResult {
  id: string;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  firstStartTime: number;
  completionTime: number;
  turnaroundTime: number;
  waitingTime: number;
  responseTime: number;
}

export interface CpuSimulationResult {
  algorithm: CpuAlgorithm;
  priorityOrder: PriorityOrder;
  quantum: number;
  makespan: number;
  busyTime: number;
  contextSwitches: number;
  cpuUtilization: number;
  throughput: number;
  avgWaitingTime: number;
  avgTurnaroundTime: number;
  avgResponseTime: number;
  gantt: GanttSegment[];
  processResults: CpuProcessResult[];
  steps: CpuStep[];
}

export interface CpuComparisonRow {
  algorithm: CpuAlgorithm;
  label: string;
  avgWaitingTime: number;
  avgTurnaroundTime: number;
  avgResponseTime: number;
  contextSwitches: number;
  cpuUtilization: number;
  throughput: number;
  makespan: number;
}

export interface CpuPreset {
  id: string;
  name: string;
  description: string;
  recommendedAlgorithm: CpuAlgorithm;
  quantum: number;
  priorityOrder: PriorityOrder;
  processes: CpuProcessInput[];
}
