import type { PagingPreset } from './types';

export const PAGING_PRESETS: PagingPreset[] = [
  {
    id: 'silberschatz-classic',
    name: 'Silberschatz Classic (20 References)',
    description: 'Standard textbook string (3 frames → FIFO: 15 faults, LRU: 12, Optimal: 9).',
    frameCount: 3,
    referenceString: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1],
  },
  {
    id: 'belady-anomaly',
    name: "Belady's Anomaly (FIFO 3 vs 4 Frames)",
    description: 'FIFO exhibits 9 faults with 3 frames and 10 faults when expanded to 4 frames.',
    frameCount: 3,
    referenceString: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5],
  },
  {
    id: 'frames-gt-distinct',
    name: 'Frames > Distinct Pages (Cold Start Only)',
    description: '5 frames with only 3 distinct pages: only 3 compulsory faults occur.',
    frameCount: 5,
    referenceString: [1, 2, 3, 1, 2, 3, 1, 2, 3],
  },
];
