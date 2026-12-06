import type {
  BeladyComparisonResult,
  PagingAlgorithm,
  PagingComparisonRow,
  PagingSimulationResult,
  PagingStep,
} from './types';

export const PAGING_ALGORITHM_LABELS: Record<PagingAlgorithm, string> = {
  fifo: 'FIFO (First-In, First-Out)',
  lru: 'LRU (Least Recently Used)',
  optimal: 'Optimal Page Replacement',
};

export function parseReferenceString(input: string): { pages: number[]; error: string | null } {
  const trimmed = input.trim();
  if (!trimmed) {
    return { pages: [], error: null };
  }
  const tokens = trimmed.split(/[\s,;]+/).filter(Boolean);
  const pages: number[] = [];
  for (const tok of tokens) {
    if (!/^\d+$/.test(tok)) {
      return {
        pages: [],
        error: `Invalid page number "${tok}". Enter non-negative integers separated by spaces or commas.`,
      };
    }
    pages.push(Number(tok));
  }
  return { pages, error: null };
}

export function validatePagingInputs(
  referenceString: number[],
  frameCount: number
): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(frameCount) || frameCount < 1 || frameCount > 16) {
    errors.push('Frame count must be an integer between 1 and 16.');
  }
  for (let i = 0; i < referenceString.length; i++) {
    if (!Number.isInteger(referenceString[i]) || referenceString[i] < 0) {
      errors.push(`Reference at index ${i} (${referenceString[i]}) must be a non-negative integer.`);
      break;
    }
  }
  return errors;
}

export function simulatePaging(
  referenceString: number[],
  frameCount: number,
  algorithm: PagingAlgorithm
): PagingSimulationResult {
  const errors = validatePagingInputs(referenceString, frameCount);
  if (errors.length > 0) {
    throw new Error(errors[0]);
  }

  if (referenceString.length === 0) {
    return {
      algorithm,
      frameCount,
      referenceString: [],
      pageFaults: 0,
      pageHits: 0,
      faultRate: 0,
      hitRatio: 0,
      steps: [
        {
          stepIndex: 0,
          page: null,
          frames: Array(frameCount).fill(null),
          isFault: false,
          hitSlot: null,
          victim: null,
          replacedSlot: null,
          lruOrder: [],
          optimalNextUse: {},
          reason: 'Reference string is empty — 0 page faults and 0 hits.',
        },
      ],
    };
  }

  const frames: (number | null)[] = Array(frameCount).fill(null);
  const arrivalIndexBySlot: number[] = Array(frameCount).fill(-1);
  const lastUsedIndexBySlot: number[] = Array(frameCount).fill(-1);
  let fifoQueueSlots: number[] = [];

  let pageFaults = 0;
  let pageHits = 0;
  const steps: PagingStep[] = [];

  for (let idx = 0; idx < referenceString.length; idx++) {
    const page = referenceString[idx];
    const existingSlot = frames.indexOf(page);

    // Pre-compute Optimal next-use map for pages currently in frames (before replacement)
    const preOptimalNextUse: Record<number, number | null> = {};
    for (const fPage of frames) {
      if (fPage !== null) {
        const nextIdx = referenceString.indexOf(fPage, idx + 1);
        preOptimalNextUse[fPage] = nextIdx === -1 ? null : nextIdx;
      }
    }

    if (existingSlot !== -1) {
      pageHits += 1;
      lastUsedIndexBySlot[existingSlot] = idx;

      const lruOrder = computeLruOrder(frames, lastUsedIndexBySlot);
      steps.push({
        stepIndex: idx,
        page,
        frames: [...frames],
        isFault: false,
        hitSlot: existingSlot,
        victim: null,
        replacedSlot: null,
        lruOrder,
        optimalNextUse: preOptimalNextUse,
        reason: `Step ${idx + 1}: Page ${page} is already in Frame F${existingSlot} — PAGE HIT.`,
      });
      continue;
    }

    // Page Fault
    pageFaults += 1;
    const emptySlot = frames.indexOf(null);
    let targetSlot: number;
    let victim: number | null = null;
    let reason = '';

    if (emptySlot !== -1) {
      targetSlot = emptySlot;
      frames[targetSlot] = page;
      arrivalIndexBySlot[targetSlot] = idx;
      lastUsedIndexBySlot[targetSlot] = idx;
      fifoQueueSlots.push(targetSlot);
      reason = `Step ${idx + 1}: Page ${page} not in memory — PAGE FAULT. Loaded into free Frame F${targetSlot}.`;
    } else {
      if (algorithm === 'fifo') {
        targetSlot = fifoQueueSlots.shift()!;
        victim = frames[targetSlot];
        frames[targetSlot] = page;
        arrivalIndexBySlot[targetSlot] = idx;
        lastUsedIndexBySlot[targetSlot] = idx;
        fifoQueueSlots.push(targetSlot);
        reason = `Step ${idx + 1}: Page ${page} — PAGE FAULT. FIFO evicts oldest loaded page ${victim} from Frame F${targetSlot}.`;
      } else if (algorithm === 'lru') {
        let minLastUsed = Infinity;
        targetSlot = 0;
        for (let s = 0; s < frameCount; s++) {
          if (lastUsedIndexBySlot[s] < minLastUsed) {
            minLastUsed = lastUsedIndexBySlot[s];
            targetSlot = s;
          }
        }
        victim = frames[targetSlot];
        frames[targetSlot] = page;
        arrivalIndexBySlot[targetSlot] = idx;
        lastUsedIndexBySlot[targetSlot] = idx;
        reason = `Step ${idx + 1}: Page ${page} — PAGE FAULT. LRU evicts page ${victim} (Frame F${targetSlot}), last used at step ${minLastUsed + 1}.`;
      } else {
        // Optimal: evict page whose next reference is furthest in the future (or never)
        // Tie-break among pages that never reappear (or equal distance): earliest arrival (FIFO)
        let bestSlot = 0;
        let furthestDist = -1;
        let earliestArrival = Infinity;
        for (let s = 0; s < frameCount; s++) {
          const candPage = frames[s]!;
          const nextIdx = referenceString.indexOf(candPage, idx + 1);
          const dist = nextIdx === -1 ? Infinity : nextIdx;
          if (
            dist > furthestDist ||
            (dist === furthestDist && arrivalIndexBySlot[s] < earliestArrival)
          ) {
            furthestDist = dist;
            earliestArrival = arrivalIndexBySlot[s];
            bestSlot = s;
          }
        }
        targetSlot = bestSlot;
        victim = frames[targetSlot];
        frames[targetSlot] = page;
        arrivalIndexBySlot[targetSlot] = idx;
        lastUsedIndexBySlot[targetSlot] = idx;

        const nextLabel =
          furthestDist === Infinity
            ? 'not referenced again'
            : `next referenced furthest at step ${furthestDist + 1}`;
        reason = `Step ${idx + 1}: Page ${page} — PAGE FAULT. Optimal evicts page ${victim} from Frame F${targetSlot} (${nextLabel}).`;
      }
    }

    const lruOrder = computeLruOrder(frames, lastUsedIndexBySlot);
    const postOptimalNextUse: Record<number, number | null> = {};
    for (const fPage of frames) {
      if (fPage !== null) {
        const nextIdx = referenceString.indexOf(fPage, idx + 1);
        postOptimalNextUse[fPage] = nextIdx === -1 ? null : nextIdx;
      }
    }

    steps.push({
      stepIndex: idx,
      page,
      frames: [...frames],
      isFault: true,
      hitSlot: null,
      victim,
      replacedSlot: targetSlot,
      lruOrder,
      optimalNextUse: algorithm === 'optimal' ? preOptimalNextUse : postOptimalNextUse,
      reason,
    });
  }

  const total = referenceString.length;
  return {
    algorithm,
    frameCount,
    referenceString: [...referenceString],
    pageFaults,
    pageHits,
    faultRate: total > 0 ? (pageFaults / total) * 100 : 0,
    hitRatio: total > 0 ? (pageHits / total) * 100 : 0,
    steps,
  };
}

function computeLruOrder(
  frames: (number | null)[],
  lastUsedIndexBySlot: number[]
): number[] {
  const active: { page: number; lastUsed: number }[] = [];
  for (let s = 0; s < frames.length; s++) {
    if (frames[s] !== null) {
      active.push({ page: frames[s]!, lastUsed: lastUsedIndexBySlot[s] });
    }
  }
  active.sort((a, b) => b.lastUsed - a.lastUsed);
  return active.map((item) => item.page);
}

export function comparePagingAlgorithms(
  referenceString: number[],
  frameCount: number
): PagingComparisonRow[] {
  const algos: PagingAlgorithm[] = ['fifo', 'lru', 'optimal'];
  return algos.map((algorithm) => {
    const res = simulatePaging(referenceString, frameCount, algorithm);
    return {
      algorithm,
      label: PAGING_ALGORITHM_LABELS[algorithm],
      pageFaults: res.pageFaults,
      pageHits: res.pageHits,
      faultRate: res.faultRate,
      hitRatio: res.hitRatio,
    };
  });
}

export const BELADY_REFERENCE_STRING = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];

export function runBeladyDemo(): BeladyComparisonResult {
  return {
    referenceString: [...BELADY_REFERENCE_STRING],
    frames3: simulatePaging(BELADY_REFERENCE_STRING, 3, 'fifo'),
    frames4: simulatePaging(BELADY_REFERENCE_STRING, 4, 'fifo'),
  };
}
