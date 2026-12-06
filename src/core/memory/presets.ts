import type { MemoryPreset } from './types';

export const MEMORY_PRESETS: MemoryPreset[] = [
  {
    id: 'silberschatz-classic',
    name: 'Silberschatz Classic (5 Partitions)',
    description:
      'Textbook example: Best Fit places all 4 processes (426 KB fails in First Fit, succeeds in Best/Worst).',
    mode: 'fixed',
    blocks: [
      { id: 'B1', size: 100 },
      { id: 'B2', size: 500 },
      { id: 'B3', size: 200 },
      { id: 'B4', size: 300 },
      { id: 'B5', size: 600 },
    ],
    requests: [
      { id: 'P1', size: 212 },
      { id: 'P2', size: 417 },
      { id: 'P3', size: 112 },
      { id: 'P4', size: 426 },
    ],
  },
  {
    id: 'exact-fit-dynamic',
    name: 'Dynamic Splitting & Exact Fit',
    description: 'Demonstrates hole splitting, exact-fit hole removal, and external fragmentation.',
    mode: 'dynamic',
    blocks: [
      { id: 'H1', size: 256 },
      { id: 'H2', size: 512 },
      { id: 'H3', size: 320 },
    ],
    requests: [
      { id: 'P1', size: 256 },
      { id: 'P2', size: 180 },
      { id: 'P3', size: 300 },
      { id: 'P4', size: 332 },
    ],
  },
  {
    id: 'oversized-request',
    name: 'Request Larger Than Any Hole',
    description: 'Edge case where a process request exceeds every available partition.',
    mode: 'dynamic',
    blocks: [
      { id: 'H1', size: 128 },
      { id: 'H2', size: 256 },
      { id: 'H3', size: 192 },
    ],
    requests: [
      { id: 'P1', size: 100 },
      { id: 'P2', size: 400 },
      { id: 'P3', size: 150 },
    ],
  },
];
