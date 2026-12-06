import { describe, expect, it } from 'vitest';
import { comparePagingAlgorithms, runBeladyDemo, simulatePaging } from '../algorithms';

describe('Page Replacement Core', () => {
  const classicRef = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];

  it('matches Silberschatz Classic faults: FIFO=15, LRU=12, Optimal=9', () => {
    expect(simulatePaging(classicRef, 3, 'fifo').pageFaults).toBe(15);
    expect(simulatePaging(classicRef, 3, 'lru').pageFaults).toBe(12);
    expect(simulatePaging(classicRef, 3, 'optimal').pageFaults).toBe(9);
  });

  it("reproduces Belady's anomaly: FIFO 3 frames = 9 faults vs 4 frames = 10 faults", () => {
    const belady = runBeladyDemo();
    expect(belady.frames3.pageFaults).toBe(9);
    expect(belady.frames4.pageFaults).toBe(10);
    expect(belady.frames4.pageFaults).toBeGreaterThan(belady.frames3.pageFaults);
  });

  it('handles empty reference string and frames > distinct pages', () => {
    const empty = simulatePaging([], 3, 'lru');
    expect(empty.pageFaults).toBe(0);
    expect(empty.pageHits).toBe(0);

    const coldOnly = simulatePaging([1, 2, 3, 1, 2, 3], 5, 'optimal');
    expect(coldOnly.pageFaults).toBe(3);
    expect(coldOnly.pageHits).toBe(3);

    const cmp = comparePagingAlgorithms(classicRef, 3);
    expect(cmp.map((r) => r.pageFaults)).toEqual([15, 12, 9]);
  });
});
