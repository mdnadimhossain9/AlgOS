import type { BankerPreset } from './types';

export const BANKER_PRESETS: BankerPreset[] = [
  {
    id: 'silberschatz-classic',
    name: 'Silberschatz Classic (5 Processes, Safe)',
    description: 'Textbook 5-process, 3-resource safe state yielding P1 -> P3 -> P0 -> P2 -> P4.',
    state: {
      processNames: ['P0', 'P1', 'P2', 'P3', 'P4'],
      resourceNames: ['A', 'B', 'C'],
      allocation: [
        [0, 1, 0],
        [2, 0, 0],
        [3, 0, 2],
        [2, 1, 1],
        [0, 0, 2],
      ],
      max: [
        [7, 5, 3],
        [3, 2, 2],
        [9, 0, 2],
        [2, 2, 2],
        [4, 3, 3],
      ],
      available: [3, 3, 2],
    },
    sampleRequests: [
      { label: 'Safe: P1 [1,0,2]', processIndex: 1, request: [1, 0, 2] },
      { label: 'Unsafe: P4 [3,3,0]', processIndex: 4, request: [3, 3, 0] },
      { label: 'Exceeds Need: P1 [2,0,0]', processIndex: 1, request: [2, 0, 0] },
      { label: 'Exceeds Avail: P0 [4,0,0]', processIndex: 0, request: [4, 0, 0] },
    ],
  },
  {
    id: 'unsafe-state',
    name: 'Unsafe / Deadlock-Risk State',
    description: 'State where Available [1, 1, 0] cannot unblock P0, P2, or P3 after P1 finishes.',
    state: {
      processNames: ['P0', 'P1', 'P2', 'P3'],
      resourceNames: ['A', 'B', 'C'],
      allocation: [
        [2, 1, 1],
        [1, 0, 1],
        [2, 2, 0],
        [0, 1, 2],
      ],
      max: [
        [5, 3, 2],
        [2, 1, 1],
        [4, 4, 2],
        [2, 3, 4],
      ],
      available: [1, 1, 0],
    },
    sampleRequests: [{ label: 'Test P1 [1,1,0]', processIndex: 1, request: [1, 1, 0] }],
  },
  {
    id: 'compact-3proc',
    name: 'Compact 3-Process Classroom Example',
    description: 'Minimal 3-process, 2-resource example for fast step-by-step walkthroughs.',
    state: {
      processNames: ['P0', 'P1', 'P2'],
      resourceNames: ['R0', 'R1'],
      allocation: [
        [1, 0],
        [1, 1],
        [0, 2],
      ],
      max: [
        [3, 2],
        [2, 3],
        [2, 3],
      ],
      available: [1, 2],
    },
    sampleRequests: [
      { label: 'Safe: P1 [1,1]', processIndex: 1, request: [1, 1] },
      { label: 'Unsafe: P0 [1,2]', processIndex: 0, request: [1, 2] },
    ],
  },
];
