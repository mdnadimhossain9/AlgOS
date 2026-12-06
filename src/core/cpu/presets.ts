import type { CpuPreset } from './types';

export const CPU_PRESETS: CpuPreset[] = [
  {
    id: 'silberschatz-srtf',
    name: 'Silberschatz Classic (SRTF / SJF)',
    description: 'Standard textbook 4-process workload (SRTF Avg WT = 6.50, FCFS Avg WT = 8.75).',
    recommendedAlgorithm: 'srtf',
    quantum: 4,
    priorityOrder: 'lower-is-higher',
    processes: [
      { id: 'P1', arrivalTime: 0, burstTime: 8, priority: 2 },
      { id: 'P2', arrivalTime: 1, burstTime: 4, priority: 1 },
      { id: 'P3', arrivalTime: 2, burstTime: 9, priority: 3 },
      { id: 'P4', arrivalTime: 3, burstTime: 5, priority: 2 },
    ],
  },
  {
    id: 'silberschatz-rr',
    name: 'Silberschatz Round Robin (q = 4)',
    description: 'Classic Round Robin example showing time-slicing vs convoy effect (Avg WT = 5.67).',
    recommendedAlgorithm: 'rr',
    quantum: 4,
    priorityOrder: 'lower-is-higher',
    processes: [
      { id: 'P1', arrivalTime: 0, burstTime: 24, priority: 3 },
      { id: 'P2', arrivalTime: 0, burstTime: 3, priority: 1 },
      { id: 'P3', arrivalTime: 0, burstTime: 3, priority: 2 },
    ],
  },
  {
    id: 'priority-divergence',
    name: 'Priority Preemptive vs Non-Preemptive',
    description: 'Highlights how Priority Preemptive interrupts a lower-priority running job.',
    recommendedAlgorithm: 'priority-p',
    quantum: 3,
    priorityOrder: 'lower-is-higher',
    processes: [
      { id: 'P1', arrivalTime: 0, burstTime: 7, priority: 4 },
      { id: 'P2', arrivalTime: 2, burstTime: 4, priority: 1 },
      { id: 'P3', arrivalTime: 4, burstTime: 3, priority: 2 },
      { id: 'P4', arrivalTime: 6, burstTime: 2, priority: 3 },
    ],
  },
  {
    id: 'idle-gap-tiebreak',
    name: 'CPU Idle Gaps & Tie-Breaking',
    description: 'Starts with an initial idle gap (t=0..2), mid-run idle gap, and identical arrival ties.',
    recommendedAlgorithm: 'sjf',
    quantum: 3,
    priorityOrder: 'lower-is-higher',
    processes: [
      { id: 'P1', arrivalTime: 2, burstTime: 3, priority: 2 },
      { id: 'P2', arrivalTime: 2, burstTime: 3, priority: 1 },
      { id: 'P3', arrivalTime: 10, burstTime: 4, priority: 1 },
    ],
  },
];
