import type {
  MemoryAlgorithm,
  MemoryBlockInput,
  MemoryComparisonRow,
  MemoryMode,
  MemoryPlacement,
  MemoryRequestInput,
  MemorySegment,
  MemorySimulationResult,
  MemoryStep,
} from './types';

export const MEMORY_ALGORITHM_LABELS: Record<MemoryAlgorithm, string> = {
  'first-fit': 'First Fit',
  'best-fit': 'Best Fit',
  'worst-fit': 'Worst Fit',
};

export function formatHexAddr(addr: number): string {
  const hex = Math.max(0, Math.floor(addr)).toString(16).toUpperCase().padStart(4, '0');
  return `0x${hex}`;
}

export function validateMemoryInputs(
  blocks: MemoryBlockInput[],
  requests: MemoryRequestInput[]
): string[] {
  const errors: string[] = [];
  if (blocks.length === 0) {
    errors.push('Add at least one memory partition/hole.');
  }
  if (requests.length === 0) {
    errors.push('Add at least one process allocation request.');
  }

  const blockIds = new Set<string>();
  blocks.forEach((b, idx) => {
    const id = b.id.trim();
    if (!id) errors.push(`Block ${idx + 1}: ID cannot be empty.`);
    else if (blockIds.has(id.toUpperCase())) errors.push(`Duplicate block ID "${id}".`);
    else blockIds.add(id.toUpperCase());

    if (!Number.isInteger(b.size) || b.size < 1) {
      errors.push(`${id || `Block ${idx + 1}`}: Size must be an integer >= 1 KB.`);
    }
  });

  const reqIds = new Set<string>();
  requests.forEach((r, idx) => {
    const id = r.id.trim();
    if (!id) errors.push(`Request ${idx + 1}: Process ID cannot be empty.`);
    else if (reqIds.has(id.toUpperCase())) errors.push(`Duplicate process ID "${id}".`);
    else reqIds.add(id.toUpperCase());

    if (!Number.isInteger(r.size) || r.size < 1) {
      errors.push(`${id || `Request ${idx + 1}`}: Request size must be an integer >= 1 KB.`);
    }
  });

  return errors;
}

export function simulateMemory(
  rawBlocks: MemoryBlockInput[],
  rawRequests: MemoryRequestInput[],
  algorithm: MemoryAlgorithm,
  mode: MemoryMode
): MemorySimulationResult {
  const errors = validateMemoryInputs(rawBlocks, rawRequests);
  if (errors.length > 0) {
    throw new Error(errors[0]);
  }

  let cursor = 0;
  let segments: MemorySegment[] = rawBlocks.map((b, idx) => {
    const startAddr = cursor;
    const endAddr = cursor + b.size - 1;
    cursor += b.size;
    return {
      key: `seg-${idx}-${b.id.trim()}`,
      blockId: b.id.trim(),
      startAddr,
      endAddr,
      size: b.size,
      allocatedTo: null,
      requestedSize: 0,
      internalFragmentation: 0,
    };
  });

  const totalMemory = cursor;
  const steps: MemoryStep[] = [
    {
      stepIndex: 0,
      requestId: null,
      requestSize: null,
      allocated: null,
      chosenBlockId: null,
      segments: segments.map((s) => ({ ...s })),
      reason: `Initialized ${segments.length} free ${mode === 'fixed' ? 'partitions' : 'holes'} totaling ${totalMemory} KB (${formatHexAddr(0)}–${formatHexAddr(Math.max(0, totalMemory - 1))}).`,
    },
  ];

  const placements: MemoryPlacement[] = [];
  let splitCounter = 0;

  for (let i = 0; i < rawRequests.length; i++) {
    const req = { id: rawRequests[i].id.trim(), size: rawRequests[i].size };

    const freeCandidates = segments
      .map((seg, index) => ({ seg, index }))
      .filter(({ seg }) => seg.allocatedTo === null && seg.size >= req.size);

    let chosenIndex = -1;
    if (freeCandidates.length > 0) {
      if (algorithm === 'first-fit') {
        chosenIndex = freeCandidates[0].index;
      } else if (algorithm === 'best-fit') {
        let best = freeCandidates[0];
        for (const cand of freeCandidates) {
          if (cand.seg.size < best.seg.size) best = cand;
        }
        chosenIndex = best.index;
      } else {
        let worst = freeCandidates[0];
        for (const cand of freeCandidates) {
          if (cand.seg.size > worst.seg.size) worst = cand;
        }
        chosenIndex = worst.index;
      }
    }

    if (chosenIndex === -1) {
      const largestFree = segments
        .filter((s) => s.allocatedTo === null)
        .reduce((max, s) => Math.max(max, s.size), 0);
      const totalFree = segments
        .filter((s) => s.allocatedTo === null)
        .reduce((sum, s) => sum + s.size, 0);

      const reason =
        totalFree >= req.size
          ? `${req.id} (${req.size} KB) could not be placed: largest contiguous free hole is ${largestFree} KB despite ${totalFree} KB total free (external fragmentation).`
          : `${req.id} (${req.size} KB) could not be placed: exceeds largest free hole (${largestFree} KB) and total free space (${totalFree} KB).`;

      placements.push({
        requestId: req.id,
        requestSize: req.size,
        allocated: false,
        blockId: null,
        startAddr: null,
        endAddr: null,
        internalFragmentation: 0,
        reason,
      });

      steps.push({
        stepIndex: i + 1,
        requestId: req.id,
        requestSize: req.size,
        allocated: false,
        chosenBlockId: null,
        segments: segments.map((s) => ({ ...s })),
        reason,
      });
      continue;
    }

    const target = segments[chosenIndex];
    const leftover = target.size - req.size;
    const candidateSummary = freeCandidates
      .map((c) => `${c.seg.blockId}(${c.seg.size} KB)`)
      .join(', ');

    let strategyNote = '';
    if (algorithm === 'first-fit') {
      strategyNote = `First Fit picked ${target.blockId} (${target.size} KB) as the first eligible hole among [${candidateSummary}].`;
    } else if (algorithm === 'best-fit') {
      strategyNote = `Best Fit picked ${target.blockId} (${target.size} KB) with smallest leftover (${leftover} KB) among [${candidateSummary}].`;
    } else {
      strategyNote = `Worst Fit picked ${target.blockId} (${target.size} KB) with largest size among [${candidateSummary}].`;
    }

    let internalFrag = 0;
    let allocatedEndAddr = target.endAddr;

    if (mode === 'fixed') {
      internalFrag = leftover;
      segments = segments.map((s, idx) =>
        idx === chosenIndex
          ? {
              ...s,
              allocatedTo: req.id,
              requestedSize: req.size,
              internalFragmentation: internalFrag,
            }
          : { ...s }
      );
      strategyNote +=
        internalFrag > 0
          ? ` Fixed partition leaves ${internalFrag} KB internal fragmentation.`
          : ` Exact fit (0 KB internal fragmentation).`;
    } else {
      allocatedEndAddr = target.startAddr + req.size - 1;
      const allocSegment: MemorySegment = {
        key: `${target.key}-alloc-${req.id}`,
        blockId: target.blockId,
        startAddr: target.startAddr,
        endAddr: allocatedEndAddr,
        size: req.size,
        allocatedTo: req.id,
        requestedSize: req.size,
        internalFragmentation: 0,
      };
      const replacement: MemorySegment[] = [allocSegment];
      if (leftover > 0) {
        splitCounter += 1;
        replacement.push({
          key: `${target.key}-rem-${splitCounter}`,
          blockId: `${target.blockId}'`,
          startAddr: allocatedEndAddr + 1,
          endAddr: target.endAddr,
          size: leftover,
          allocatedTo: null,
          requestedSize: 0,
          internalFragmentation: 0,
        });
        strategyNote += ` Dynamic split leaves free hole ${target.blockId}' (${leftover} KB).`;
      } else {
        strategyNote += ` Exact fit consumes the entire hole cleanly.`;
      }
      segments = [
        ...segments.slice(0, chosenIndex),
        ...replacement,
        ...segments.slice(chosenIndex + 1),
      ];
    }

    placements.push({
      requestId: req.id,
      requestSize: req.size,
      allocated: true,
      blockId: target.blockId,
      startAddr: target.startAddr,
      endAddr: allocatedEndAddr,
      internalFragmentation: internalFrag,
      reason: strategyNote,
    });

    steps.push({
      stepIndex: i + 1,
      requestId: req.id,
      requestSize: req.size,
      allocated: true,
      chosenBlockId: target.blockId,
      segments: segments.map((s) => ({ ...s })),
      reason: strategyNote,
    });
  }

  const allocatedMemory = placements
    .filter((p) => p.allocated)
    .reduce((sum, p) => sum + p.requestSize, 0);
  const internalFragmentation = segments.reduce(
    (sum, s) => sum + s.internalFragmentation,
    0
  );
  const freeSegments = segments.filter((s) => s.allocatedTo === null);
  const totalFreeSpace = freeSegments.reduce((sum, s) => sum + s.size, 0);
  const largestFreeHole = freeSegments.reduce((max, s) => Math.max(max, s.size), 0);

  const hasBlockedFitByTotal = placements.some(
    (p) => !p.allocated && p.requestSize <= totalFreeSpace
  );
  const externalFragmentation = hasBlockedFitByTotal ? totalFreeSpace : 0;

  const allocatedCount = placements.filter((p) => p.allocated).length;
  const failedCount = placements.length - allocatedCount;

  return {
    algorithm,
    mode,
    totalMemory,
    allocatedMemory,
    internalFragmentation,
    externalFragmentation,
    totalFreeSpace,
    largestFreeHole,
    allocatedCount,
    failedCount,
    utilizationPercent: totalMemory > 0 ? (allocatedMemory / totalMemory) * 100 : 0,
    placements,
    finalSegments: segments,
    steps,
  };
}

export function compareMemoryAlgorithms(
  blocks: MemoryBlockInput[],
  requests: MemoryRequestInput[],
  mode: MemoryMode
): MemoryComparisonRow[] {
  const algos: MemoryAlgorithm[] = ['first-fit', 'best-fit', 'worst-fit'];
  return algos.map((algorithm) => {
    const res = simulateMemory(blocks, requests, algorithm, mode);
    return {
      algorithm,
      label: MEMORY_ALGORITHM_LABELS[algorithm],
      allocatedCount: res.allocatedCount,
      failedCount: res.failedCount,
      allocatedMemory: res.allocatedMemory,
      internalFragmentation: res.internalFragmentation,
      externalFragmentation: res.externalFragmentation,
      totalFreeSpace: res.totalFreeSpace,
      utilizationPercent: res.utilizationPercent,
    };
  });
}
