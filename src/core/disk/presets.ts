import type { DiskPreset } from './types';

export const DISK_PRESETS: DiskPreset[] = [
  {
    id: 'silberschatz-classic',
    name: 'Silberschatz Classic (Head = 53)',
    description:
      'Textbook queue (0–199): FCFS = 640, SSTF = 236, SCAN (down) = 236, LOOK (down) = 208.',
    initialHead: 53,
    maxCylinder: 199,
    direction: 'down',
    seekTimePerCylinder: 0.5,
    requests: [98, 183, 37, 122, 14, 124, 65, 67],
  },
  {
    id: 'cscan-upward',
    name: 'Silberschatz Upward Sweep (C-SCAN / C-LOOK)',
    description: 'Same textbook queue moving UP (C-SCAN = 382 with return, C-LOOK = 322).',
    initialHead: 53,
    maxCylinder: 199,
    direction: 'up',
    seekTimePerCylinder: 0.5,
    requests: [98, 183, 37, 122, 14, 124, 65, 67],
  },
  {
    id: 'boundary-duplicates',
    name: 'Head at 0 & Duplicate Requests',
    description: 'Edge case with head starting at cylinder 0 and duplicate cylinder requests.',
    initialHead: 0,
    maxCylinder: 199,
    direction: 'up',
    seekTimePerCylinder: 0.4,
    requests: [45, 45, 110, 15, 180, 110, 199],
  },
];
