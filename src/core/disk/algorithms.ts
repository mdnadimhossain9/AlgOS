import type {
  DiskAlgorithm,
  DiskComparisonRow,
  DiskDirection,
  DiskMoveStep,
  DiskSimulationResult,
} from './types';

export const DISK_ALGORITHM_LABELS: Record<DiskAlgorithm, string> = {
  fcfs: 'FCFS',
  sstf: 'SSTF (Shortest Seek Time First)',
  scan: 'SCAN (Elevator)',
  'c-scan': 'C-SCAN (Circular SCAN)',
  look: 'LOOK',
  'c-look': 'C-LOOK',
};

export function parseDiskRequests(input: string): { requests: number[]; error: string | null } {
  const trimmed = input.trim();
  if (!trimmed) {
    return { requests: [], error: 'Enter at least one cylinder request.' };
  }
  const tokens = trimmed.split(/[\s,;]+/).filter(Boolean);
  const requests: number[] = [];
  for (const tok of tokens) {
    if (!/^\d+$/.test(tok)) {
      return {
        requests: [],
        error: `Invalid cylinder "${tok}". Enter non-negative integers separated by spaces or commas.`,
      };
    }
    requests.push(Number(tok));
  }
  return { requests, error: null };
}

export function validateDiskInputs(
  requests: number[],
  initialHead: number,
  maxCylinder: number,
  seekTimePerCylinder: number
): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(maxCylinder) || maxCylinder < 1) {
    errors.push('Max cylinder must be an integer >= 1.');
  }
  if (!Number.isInteger(initialHead) || initialHead < 0 || initialHead > maxCylinder) {
    errors.push(`Initial head position must be an integer between 0 and ${maxCylinder}.`);
  }
  if (requests.length === 0) {
    errors.push('Add at least one cylinder request.');
  }
  for (const r of requests) {
    if (!Number.isInteger(r) || r < 0 || r > maxCylinder) {
      errors.push(`Request cylinder ${r} is out of valid range [0, ${maxCylinder}].`);
      break;
    }
  }
  if (Number.isNaN(seekTimePerCylinder) || seekTimePerCylinder <= 0) {
    errors.push('Seek time per cylinder must be a positive number.');
  }
  return errors;
}

interface RawHop {
  to: number;
  isBoundary: boolean;
  isReturnSweep: boolean;
  servedRequest: number | null;
  reasonBuilder: (from: number, dist: number) => string;
}

export function simulateDisk(
  requests: number[],
  algorithm: DiskAlgorithm,
  options: {
    initialHead: number;
    maxCylinder: number;
    direction?: DiskDirection;
    seekTimePerCylinder?: number;
    countReturnSweep?: boolean;
  }
): DiskSimulationResult {
  const initialHead = options.initialHead;
  const maxCylinder = options.maxCylinder;
  const direction: DiskDirection = options.direction ?? 'up';
  const seekTimePerCylinder = options.seekTimePerCylinder ?? 0.5;
  const countReturnSweep = options.countReturnSweep ?? true;

  const errors = validateDiskInputs(requests, initialHead, maxCylinder, seekTimePerCylinder);
  if (errors.length > 0) {
    throw new Error(errors[0]);
  }

  const hops: RawHop[] = [];
  const remaining = [...requests];

  if (algorithm === 'fcfs') {
    for (const req of requests) {
      hops.push({
        to: req,
        isBoundary: false,
        isReturnSweep: false,
        servedRequest: req,
        reasonBuilder: (from, dist) =>
          `FCFS serves next queued request at cylinder ${req} from ${from} (move = ${dist}).`,
      });
    }
  } else if (algorithm === 'sstf') {
    let head = initialHead;
    const pool = [...requests];
    while (pool.length > 0) {
      let bestIdx = 0;
      let bestDist = Math.abs(pool[0] - head);
      for (let i = 1; i < pool.length; i++) {
        const d = Math.abs(pool[i] - head);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        } else if (d === bestDist) {
          const preferUp = direction === 'up' && pool[i] >= head && pool[bestIdx] < head;
          const preferDown = direction === 'down' && pool[i] <= head && pool[bestIdx] > head;
          if (preferUp || preferDown) {
            bestIdx = i;
          }
        }
      }
      const next = pool.splice(bestIdx, 1)[0];
      hops.push({
        to: next,
        isBoundary: false,
        isReturnSweep: false,
        servedRequest: next,
        reasonBuilder: (from, dist) =>
          `SSTF chooses closest pending cylinder ${next} from ${from} (seek = ${dist}).`,
      });
      head = next;
    }
  } else {
    // SCAN, C-SCAN, LOOK, C-LOOK
    // Partition requests relative to initialHead
    const upSide = requests.filter((r) => r >= initialHead).sort((a, b) => a - b);
    const downSide = requests.filter((r) => r < initialHead).sort((a, b) => b - a);

    // If moving down initially, requests equal to initialHead belong to the initial sweep too
    const downFirst = requests.filter((r) => r <= initialHead).sort((a, b) => b - a);
    const upAfterDown = requests.filter((r) => r > initialHead).sort((a, b) => a - b);

    const primary = direction === 'up' ? upSide : downFirst;
    const secondary = direction === 'up' ? downSide : upAfterDown;

    for (const req of primary) {
      hops.push({
        to: req,
        isBoundary: false,
        isReturnSweep: false,
        servedRequest: req,
        reasonBuilder: (from, dist) =>
          `${DISK_ALGORITHM_LABELS[algorithm]} sweeps ${direction} to serve ${req} from ${from} (move = ${dist}).`,
      });
    }

    if (secondary.length > 0) {
      const endBoundary = direction === 'up' ? maxCylinder : 0;
      const startBoundary = direction === 'up' ? 0 : maxCylinder;
      const lastPos = primary.length > 0 ? primary[primary.length - 1] : initialHead;

      if (algorithm === 'scan') {
        if (lastPos !== endBoundary) {
          hops.push({
            to: endBoundary,
            isBoundary: true,
            isReturnSweep: false,
            servedRequest: null,
            reasonBuilder: (from, dist) =>
              `SCAN reaches disk boundary ${endBoundary} from ${from} (move = ${dist}) before reversing.`,
          });
        }
        // Secondary is already ordered from turnaround boundary inward
        for (const req of secondary) {
          hops.push({
            to: req,
            isBoundary: false,
            isReturnSweep: false,
            servedRequest: req,
            reasonBuilder: (from, dist) =>
              `SCAN reverses direction to serve ${req} from ${from} (move = ${dist}).`,
          });
        }
      } else if (algorithm === 'c-scan') {
        if (lastPos !== endBoundary) {
          hops.push({
            to: endBoundary,
            isBoundary: true,
            isReturnSweep: false,
            servedRequest: null,
            reasonBuilder: (from, dist) =>
              `C-SCAN reaches disk boundary ${endBoundary} from ${from} (move = ${dist}).`,
          });
        }
        hops.push({
          to: startBoundary,
          isBoundary: true,
          isReturnSweep: true,
          servedRequest: null,
          reasonBuilder: (from, dist) =>
            `C-SCAN circular return sweep wraps from ${from} to ${startBoundary} (${
              countReturnSweep ? `counted: ${dist}` : `not counted in seek total`
            }).`,
        });
        // Continue in same direction from startBoundary
        const orderedFromStart =
          direction === 'up'
            ? [...secondary].sort((a, b) => a - b)
            : [...secondary].sort((a, b) => b - a);
        for (const req of orderedFromStart) {
          hops.push({
            to: req,
            isBoundary: false,
            isReturnSweep: false,
            servedRequest: req,
            reasonBuilder: (from, dist) =>
              `C-SCAN sweeps ${direction} to serve ${req} from ${from} (move = ${dist}).`,
          });
        }
      } else if (algorithm === 'look') {
        for (const req of secondary) {
          hops.push({
            to: req,
            isBoundary: false,
            isReturnSweep: false,
            servedRequest: req,
            reasonBuilder: (from, dist) =>
              `LOOK reverses at furthest request without touching boundary, serving ${req} from ${from} (move = ${dist}).`,
          });
        }
      } else if (algorithm === 'c-look') {
        const orderedFromStart =
          direction === 'up'
            ? [...secondary].sort((a, b) => a - b)
            : [...secondary].sort((a, b) => b - a);
        const firstWrapTarget = orderedFromStart[0];
        hops.push({
          to: firstWrapTarget,
          isBoundary: false,
          isReturnSweep: true,
          servedRequest: firstWrapTarget,
          reasonBuilder: (from, dist) =>
            `C-LOOK jumps directly to furthest opposite request ${firstWrapTarget} from ${from} (${
              countReturnSweep ? `counted: ${dist}` : `return jump excluded from seek total`
            }).`,
        });
        for (let k = 1; k < orderedFromStart.length; k++) {
          const req = orderedFromStart[k];
          hops.push({
            to: req,
            isBoundary: false,
            isReturnSweep: false,
            servedRequest: req,
            reasonBuilder: (from, dist) =>
              `C-LOOK sweeps ${direction} to serve ${req} from ${from} (move = ${dist}).`,
          });
        }
      }
    }
  }

  let cursor = initialHead;
  let cumulative = 0;
  const pendingPool = [...remaining];
  const serveSequence: number[] = [];

  const steps: DiskMoveStep[] = [
    {
      stepIndex: 0,
      from: initialHead,
      to: initialHead,
      distance: 0,
      isBoundary: false,
      isReturnSweep: false,
      servedRequest: null,
      remainingRequests: [...pendingPool],
      cumulativeMovement: 0,
      reason: `Disk head starts at cylinder ${initialHead} (range 0–${maxCylinder}, direction: ${direction}).`,
    },
  ];

  for (let i = 0; i < hops.length; i++) {
    const hop = hops[i];
    const dist = Math.abs(hop.to - cursor);
    const countedDist = hop.isReturnSweep && !countReturnSweep ? 0 : dist;
    cumulative += countedDist;

    if (hop.servedRequest !== null) {
      serveSequence.push(hop.servedRequest);
      const rmIdx = pendingPool.indexOf(hop.servedRequest);
      if (rmIdx !== -1) pendingPool.splice(rmIdx, 1);
    }

    steps.push({
      stepIndex: i + 1,
      from: cursor,
      to: hop.to,
      distance: dist,
      isBoundary: hop.isBoundary,
      isReturnSweep: hop.isReturnSweep,
      servedRequest: hop.servedRequest,
      remainingRequests: [...pendingPool],
      cumulativeMovement: cumulative,
      reason: hop.reasonBuilder(cursor, dist),
    });

    cursor = hop.to;
  }

  return {
    algorithm,
    initialHead,
    maxCylinder,
    direction,
    seekTimePerCylinder,
    countReturnSweep,
    requests: [...requests],
    serveSequence,
    totalHeadMovement: cumulative,
    estimatedSeekTimeMs: cumulative * seekTimePerCylinder,
    steps,
  };
}

export function compareDiskAlgorithms(
  requests: number[],
  options: {
    initialHead: number;
    maxCylinder: number;
    direction?: DiskDirection;
    seekTimePerCylinder?: number;
    countReturnSweep?: boolean;
  }
): DiskComparisonRow[] {
  const algos: DiskAlgorithm[] = ['fcfs', 'sstf', 'scan', 'c-scan', 'look', 'c-look'];
  return algos.map((algorithm) => {
    const res = simulateDisk(requests, algorithm, options);
    return {
      algorithm,
      label: algorithm.toUpperCase(),
      totalHeadMovement: res.totalHeadMovement,
      estimatedSeekTimeMs: res.estimatedSeekTimeMs,
      stepCount: res.steps.length - 1,
    };
  });
}
