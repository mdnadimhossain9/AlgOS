import type {
  CpuAlgorithm,
  CpuComparisonRow,
  CpuProcessInput,
  CpuProcessResult,
  CpuSimulationResult,
  CpuStep,
  GanttSegment,
  PriorityOrder,
  ProcessState,
} from './types';

export const CPU_ALGORITHM_LABELS: Record<CpuAlgorithm, string> = {
  fcfs: 'First Come, First Served (FCFS)',
  sjf: 'Shortest Job First (SJF — Non-Preemptive)',
  srtf: 'Shortest Remaining Time First (SRTF)',
  'priority-np': 'Priority (Non-Preemptive)',
  'priority-p': 'Priority (Preemptive)',
  rr: 'Round Robin (RR)',
};

export const CPU_SHORT_LABELS: Record<CpuAlgorithm, string> = {
  fcfs: 'FCFS',
  sjf: 'SJF',
  srtf: 'SRTF',
  'priority-np': 'Priority (NP)',
  'priority-p': 'Priority (P)',
  rr: 'Round Robin',
};

export function compareProcessIds(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

export function validateCpuInputs(
  processes: CpuProcessInput[],
  quantum: number,
  algorithm: CpuAlgorithm
): string[] {
  const errors: string[] = [];
  if (processes.length === 0) {
    errors.push('Add at least one process to run the simulation.');
    return errors;
  }

  const seenIds = new Set<string>();
  for (let i = 0; i < processes.length; i++) {
    const p = processes[i];
    const trimmed = p.id.trim();
    if (!trimmed) {
      errors.push(`Row ${i + 1}: Process ID cannot be empty.`);
    } else if (seenIds.has(trimmed.toUpperCase())) {
      errors.push(`Duplicate Process ID "${trimmed}". Process IDs must be unique.`);
    } else {
      seenIds.add(trimmed.toUpperCase());
    }

    if (!Number.isInteger(p.arrivalTime) || p.arrivalTime < 0) {
      errors.push(`${trimmed || `Row ${i + 1}`}: Arrival time must be an integer >= 0.`);
    }
    if (!Number.isInteger(p.burstTime) || p.burstTime < 1) {
      errors.push(`${trimmed || `Row ${i + 1}`}: Burst time must be an integer >= 1.`);
    }
    if (!Number.isInteger(p.priority) || p.priority < 0) {
      errors.push(`${trimmed || `Row ${i + 1}`}: Priority must be an integer >= 0.`);
    }
  }

  if (algorithm === 'rr' && (!Number.isInteger(quantum) || quantum < 1)) {
    errors.push('Time quantum for Round Robin must be an integer >= 1.');
  }

  return errors;
}

interface InternalProcess {
  id: string;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  remaining: number;
  firstStart: number | null;
  completionTime: number | null;
}

function comparePriority(
  a: InternalProcess,
  b: InternalProcess,
  order: PriorityOrder
): number {
  const diff =
    order === 'lower-is-higher' ? a.priority - b.priority : b.priority - a.priority;
  if (diff !== 0) return diff;
  if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
  return compareProcessIds(a.id, b.id);
}

function pickCandidate(
  ready: InternalProcess[],
  algorithm: CpuAlgorithm,
  priorityOrder: PriorityOrder
): InternalProcess {
  const sorted = [...ready].sort((a, b) => {
    switch (algorithm) {
      case 'fcfs': {
        if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
        return compareProcessIds(a.id, b.id);
      }
      case 'sjf': {
        if (a.burstTime !== b.burstTime) return a.burstTime - b.burstTime;
        if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
        return compareProcessIds(a.id, b.id);
      }
      case 'srtf': {
        if (a.remaining !== b.remaining) return a.remaining - b.remaining;
        if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
        return compareProcessIds(a.id, b.id);
      }
      case 'priority-np':
      case 'priority-p':
        return comparePriority(a, b, priorityOrder);
      case 'rr':
        return 0;
    }
  });
  return sorted[0];
}

function appendGantt(segments: GanttSegment[], pid: string | 'IDLE', time: number): GanttSegment[] {
  const next = segments.map((s) => ({ ...s }));
  const last = next[next.length - 1];
  if (last && last.pid === pid && last.end === time) {
    last.end = time + 1;
  } else {
    next.push({ pid, start: time, end: time + 1 });
  }
  return next;
}

export function simulateCpu(
  rawProcesses: CpuProcessInput[],
  algorithm: CpuAlgorithm,
  options?: { quantum?: number; priorityOrder?: PriorityOrder }
): CpuSimulationResult {
  const quantum = options?.quantum ?? 4;
  const priorityOrder: PriorityOrder = options?.priorityOrder ?? 'lower-is-higher';

  const validation = validateCpuInputs(rawProcesses, quantum, algorithm);
  if (validation.length > 0) {
    throw new Error(validation[0]);
  }

  const procs: InternalProcess[] = rawProcesses
    .map((p) => ({
      id: p.id.trim(),
      arrivalTime: p.arrivalTime,
      burstTime: p.burstTime,
      priority: p.priority,
      remaining: p.burstTime,
      firstStart: null,
      completionTime: null,
    }))
    .sort((a, b) => {
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return compareProcessIds(a.id, b.id);
    });

  const procMap = new Map(procs.map((p) => [p.id, p]));
  const totalCount = procs.length;
  let completedCount = 0;
  let time = 0;
  let busyTime = 0;
  let contextSwitches = 0;

  let currentId: string | null = null;
  let lastTickRunningId: string | null = null;
  let rrQueue: string[] = [];
  let rrSliceUsed = 0;
  let gantt: GanttSegment[] = [];
  const steps: CpuStep[] = [];

  const isPreemptive = algorithm === 'srtf' || algorithm === 'priority-p';

  while (completedCount < totalCount) {
    // 1. Handle arrivals at `time`
    const arrivedNow = procs
      .filter((p) => p.arrivalTime === time)
      .sort((a, b) => compareProcessIds(a.id, b.id));

    if (algorithm === 'rr') {
      for (const p of arrivedNow) {
        rrQueue.push(p.id);
      }
    }

    // 2. Check if previous running process finished or expired quantum
    const finishedAtTime: string[] = [];
    if (currentId) {
      const cur = procMap.get(currentId)!;
      if (cur.remaining === 0) {
        finishedAtTime.push(cur.id);
        currentId = null;
        rrSliceUsed = 0;
      } else if (algorithm === 'rr' && rrSliceUsed >= quantum) {
        rrQueue.push(cur.id);
        currentId = null;
        rrSliceUsed = 0;
      }
    }

    // 3. Gather ready processes (arrived <= time and remaining > 0)
    const activeUnfinished = procs.filter(
      (p) => p.arrivalTime <= time && p.remaining > 0
    );

    let chosen: InternalProcess | null = null;
    let decisionReason = '';

    if (activeUnfinished.length === 0) {
      currentId = null;
      const nextArrival = procs.find((p) => p.remaining > 0 && p.arrivalTime > time);
      decisionReason = nextArrival
        ? `At t=${time}, no process is ready; CPU is IDLE (next arrival: ${nextArrival.id} at t=${nextArrival.arrivalTime}).`
        : `At t=${time}, CPU is IDLE.`;
    } else if (algorithm === 'rr') {
      if (currentId !== null) {
        chosen = procMap.get(currentId)!;
        decisionReason = `At t=${time}, ${chosen.id} continues Round Robin slice (${rrSliceUsed}/${quantum} used, rem=${chosen.remaining}).`;
      } else {
        const nextId = rrQueue.shift()!;
        chosen = procMap.get(nextId)!;
        currentId = chosen.id;
        rrSliceUsed = 0;
        const arrivedNote =
          arrivedNow.length > 0
            ? ` Arrivals [${arrivedNow.map((p) => p.id).join(', ')}] queued.`
            : '';
        decisionReason = `At t=${time}, ${chosen.id} is dequeued for Round Robin (quantum=${quantum}, rem=${chosen.remaining}).${arrivedNote}`;
      }
    } else if (!isPreemptive && currentId !== null) {
      chosen = procMap.get(currentId)!;
      decisionReason = `At t=${time}, ${chosen.id} continues non-preemptively (rem=${chosen.remaining}).`;
    } else {
      const prevId = currentId;
      chosen = pickCandidate(activeUnfinished, algorithm, priorityOrder);
      currentId = chosen.id;

      if (prevId && prevId !== chosen.id) {
        const prevProc = procMap.get(prevId)!;
        if (algorithm === 'srtf') {
          decisionReason = `At t=${time}, ${chosen.id} (rem=${chosen.remaining}) preempts ${prevProc.id} (rem=${prevProc.remaining}) by shortest remaining time.`;
        } else {
          decisionReason = `At t=${time}, ${chosen.id} (prio=${chosen.priority}) preempts ${prevProc.id} (prio=${prevProc.priority}).`;
        }
      } else if (prevId === chosen.id) {
        if (algorithm === 'srtf') {
          decisionReason = `At t=${time}, ${chosen.id} retains CPU with shortest remaining time (rem=${chosen.remaining}).`;
        } else {
          decisionReason = `At t=${time}, ${chosen.id} retains CPU with highest priority (prio=${chosen.priority}).`;
        }
      } else {
        switch (algorithm) {
          case 'fcfs':
            decisionReason = `At t=${time}, ${chosen.id} is chosen by FCFS (arrival=${chosen.arrivalTime}, burst=${chosen.burstTime}).`;
            break;
          case 'sjf':
            decisionReason = `At t=${time}, ${chosen.id} is chosen by SJF (shortest burst=${chosen.burstTime}).`;
            break;
          case 'srtf':
            decisionReason = `At t=${time}, ${chosen.id} is chosen by SRTF (shortest remaining=${chosen.remaining}).`;
            break;
          case 'priority-np':
          case 'priority-p':
            decisionReason = `At t=${time}, ${chosen.id} is chosen by Priority (prio=${chosen.priority}, ${
              priorityOrder === 'lower-is-higher' ? 'lower # = higher' : 'higher # = higher'
            }).`;
            break;
        }
      }
    }

    if (finishedAtTime.length > 0) {
      decisionReason = `${finishedAtTime.join(', ')} completed at t=${time}. ${decisionReason}`;
    }

    // Track context switches (direct non-idle process switch)
    const currentRunningPid = chosen ? chosen.id : null;
    if (
      lastTickRunningId !== null &&
      currentRunningPid !== null &&
      lastTickRunningId !== currentRunningPid
    ) {
      contextSwitches += 1;
    }

    // Compute visible ready queue and process states for this tick
    let readyQueueDisplay: string[];
    if (algorithm === 'rr') {
      readyQueueDisplay = [...rrQueue];
    } else {
      const readyCandidates = activeUnfinished.filter((p) => p.id !== currentRunningPid);
      readyCandidates.sort((a, b) => {
        if (algorithm === 'fcfs') {
          if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
          return compareProcessIds(a.id, b.id);
        }
        if (algorithm === 'sjf') {
          if (a.burstTime !== b.burstTime) return a.burstTime - b.burstTime;
          if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
          return compareProcessIds(a.id, b.id);
        }
        if (algorithm === 'srtf') {
          if (a.remaining !== b.remaining) return a.remaining - b.remaining;
          if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
          return compareProcessIds(a.id, b.id);
        }
        return comparePriority(a, b, priorityOrder);
      });
      readyQueueDisplay = readyCandidates.map((p) => p.id);
    }

    const processStates: Record<string, ProcessState> = {};
    const remainingByPid: Record<string, number> = {};
    for (const p of procs) {
      remainingByPid[p.id] = p.remaining;
      if (p.remaining === 0) {
        processStates[p.id] = 'Terminated';
      } else if (p.id === currentRunningPid) {
        processStates[p.id] = 'Running';
      } else if (p.arrivalTime > time) {
        processStates[p.id] = 'New';
      } else {
        processStates[p.id] = 'Ready';
      }
    }

    // Execute 1 time unit
    if (chosen) {
      if (chosen.firstStart === null) {
        chosen.firstStart = time;
      }
      gantt = appendGantt(gantt, chosen.id, time);
      chosen.remaining -= 1;
      busyTime += 1;
      if (algorithm === 'rr') {
        rrSliceUsed += 1;
      }
      if (chosen.remaining === 0) {
        chosen.completionTime = time + 1;
        completedCount += 1;
      }
    } else {
      gantt = appendGantt(gantt, 'IDLE', time);
    }

    steps.push({
      time,
      running: currentRunningPid,
      readyQueue: readyQueueDisplay,
      processStates,
      remainingByPid,
      ganttSoFar: gantt.map((s) => ({ ...s })),
      reason: decisionReason,
    });

    lastTickRunningId = currentRunningPid;
    time += 1;
  }

  // Final completion snapshot at t = makespan
  const finalStates: Record<string, ProcessState> = {};
  const finalRemaining: Record<string, number> = {};
  for (const p of procs) {
    finalStates[p.id] = 'Terminated';
    finalRemaining[p.id] = 0;
  }
  steps.push({
    time,
    running: null,
    readyQueue: [],
    processStates: finalStates,
    remainingByPid: finalRemaining,
    ganttSoFar: gantt.map((s) => ({ ...s })),
    reason: `Simulation complete at t=${time}. All ${totalCount} processes terminated.`,
  });

  const makespan = time;
  const processResults: CpuProcessResult[] = [...procs]
    .sort((a, b) => compareProcessIds(a.id, b.id))
    .map((p) => {
      const completionTime = p.completionTime ?? makespan;
      const firstStartTime = p.firstStart ?? 0;
      const turnaroundTime = completionTime - p.arrivalTime;
      const waitingTime = turnaroundTime - p.burstTime;
      const responseTime = firstStartTime - p.arrivalTime;
      return {
        id: p.id,
        arrivalTime: p.arrivalTime,
        burstTime: p.burstTime,
        priority: p.priority,
        firstStartTime,
        completionTime,
        turnaroundTime,
        waitingTime,
        responseTime,
      };
    });

  const sumWT = processResults.reduce((acc, r) => acc + r.waitingTime, 0);
  const sumTAT = processResults.reduce((acc, r) => acc + r.turnaroundTime, 0);
  const sumRT = processResults.reduce((acc, r) => acc + r.responseTime, 0);

  return {
    algorithm,
    priorityOrder,
    quantum,
    makespan,
    busyTime,
    contextSwitches,
    cpuUtilization: makespan > 0 ? (busyTime / makespan) * 100 : 0,
    throughput: makespan > 0 ? totalCount / makespan : 0,
    avgWaitingTime: sumWT / totalCount,
    avgTurnaroundTime: sumTAT / totalCount,
    avgResponseTime: sumRT / totalCount,
    gantt,
    processResults,
    steps,
  };
}

export function compareCpuAlgorithms(
  processes: CpuProcessInput[],
  quantum: number,
  priorityOrder: PriorityOrder
): CpuComparisonRow[] {
  const algos: CpuAlgorithm[] = ['fcfs', 'sjf', 'srtf', 'priority-np', 'priority-p', 'rr'];
  return algos.map((algorithm) => {
    const res = simulateCpu(processes, algorithm, { quantum, priorityOrder });
    return {
      algorithm,
      label: CPU_SHORT_LABELS[algorithm],
      avgWaitingTime: res.avgWaitingTime,
      avgTurnaroundTime: res.avgTurnaroundTime,
      avgResponseTime: res.avgResponseTime,
      contextSwitches: res.contextSwitches,
      cpuUtilization: res.cpuUtilization,
      throughput: res.throughput,
      makespan: res.makespan,
    };
  });
}
