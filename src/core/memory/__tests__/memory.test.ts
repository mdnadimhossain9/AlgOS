import { describe, expect, it } from 'vitest';
import { compareMemoryAlgorithms, formatHexAddr, simulateMemory } from '../algorithms';
import type { MemoryBlockInput, MemoryRequestInput } from '../types';

const blocks: MemoryBlockInput[] = [
  { id: 'B1', size: 100 },
  { id: 'B2', size: 500 },
  { id: 'B3', size: 200 },
  { id: 'B4', size: 300 },
  { id: 'B5', size: 600 },
];

const requests: MemoryRequestInput[] = [
  { id: 'P1', size: 212 },
  { id: 'P2', size: 417 },
  { id: 'P3', size: 112 },
  { id: 'P4', size: 426 },
];

describe('Contiguous Memory Allocation Core', () => {
  it('matches Silberschatz First Fit, Best Fit, and Worst Fit in fixed partitions', () => {
    const ff = simulateMemory(blocks, requests, 'first-fit', 'fixed');
    expect(ff.placements.map((p) => p.blockId)).toEqual(['B2', 'B5', 'B3', null]);
    expect(ff.failedCount).toBe(1);
    expect(ff.totalFreeSpace).toBe(400);
    expect(ff.externalFragmentation).toBe(0); // P4 (426 KB) > total free space (400 KB)

    const bf = simulateMemory(blocks, requests, 'best-fit', 'fixed');
    expect(bf.placements.map((p) => p.blockId)).toEqual(['B4', 'B2', 'B3', 'B5']);
    expect(bf.failedCount).toBe(0);

    const wf = simulateMemory(blocks, requests, 'worst-fit', 'fixed');
    expect(wf.placements.map((p) => p.blockId)).toEqual(['B5', 'B2', 'B4', null]);
  });

  it('splits holes in dynamic mode and handles exact fit cleanly', () => {
    const dynBlocks: MemoryBlockInput[] = [
      { id: 'H1', size: 256 },
      { id: 'H2', size: 512 },
    ];
    const dynReqs: MemoryRequestInput[] = [
      { id: 'P1', size: 256 },
      { id: 'P2', size: 100 },
    ];
    const res = simulateMemory(dynBlocks, dynReqs, 'first-fit', 'dynamic');
    expect(res.internalFragmentation).toBe(0);
    expect(res.finalSegments).toHaveLength(3);
    expect(res.finalSegments[0].startAddr).toBe(0);
    expect(res.finalSegments[0].endAddr).toBe(255);
    expect(formatHexAddr(res.finalSegments[1].startAddr)).toBe('0x0100');
    expect(res.finalSegments[2].allocatedTo).toBeNull();
    expect(res.finalSegments[2].size).toBe(412);
  });

  it('detects external fragmentation when total free >= blocked request, and handles oversized requests', () => {
    const fragBlocks: MemoryBlockInput[] = [
      { id: 'H1', size: 150 },
      { id: 'H2', size: 150 },
    ];
    const reqs: MemoryRequestInput[] = [{ id: 'P1', size: 250 }];
    const res = simulateMemory(fragBlocks, reqs, 'first-fit', 'dynamic');
    expect(res.allocatedCount).toBe(0);
    expect(res.totalFreeSpace).toBe(300);
    expect(res.externalFragmentation).toBe(300);

    const cmp = compareMemoryAlgorithms(blocks, requests, 'dynamic');
    expect(cmp).toHaveLength(3);
  });
});
