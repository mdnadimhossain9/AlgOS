import type {
  BankerState,
  BankerStep,
  ResourceRequestResult,
  SafetyCheckResult,
} from './types';

export function computeNeed(max: number[][], allocation: number[][]): number[][] {
  return max.map((row, i) => row.map((val, j) => val - (allocation[i]?.[j] ?? 0)));
}

export function validateBankerState(state: BankerState): string[] {
  const errors: string[] = [];
  const n = state.allocation.length;
  const m = state.available.length;

  if (n === 0) errors.push('At least 1 process is required.');
  if (m === 0) errors.push('At least 1 resource type is required.');
  if (state.max.length !== n) errors.push('Allocation and Max matrices must have the same number of rows.');

  for (let j = 0; j < m; j++) {
    if (!Number.isInteger(state.available[j]) || state.available[j] < 0) {
      errors.push(
        `Available[${state.resourceNames[j] ?? `R${j}`}] must be a non-negative integer.`
      );
    }
  }

  for (let i = 0; i < n; i++) {
    const pName = state.processNames[i] ?? `P${i}`;
    if (state.allocation[i]?.length !== m || state.max[i]?.length !== m) {
      errors.push(`${pName}: Row length must match ${m} resource types.`);
      continue;
    }
    for (let j = 0; j < m; j++) {
      const rName = state.resourceNames[j] ?? `R${j}`;
      const alloc = state.allocation[i][j];
      const maxVal = state.max[i][j];
      if (!Number.isInteger(alloc) || alloc < 0) {
        errors.push(`${pName} Allocation[${rName}] must be an integer >= 0.`);
      }
      if (!Number.isInteger(maxVal) || maxVal < 0) {
        errors.push(`${pName} Max[${rName}] must be an integer >= 0.`);
      }
      if (alloc > maxVal) {
        errors.push(
          `${pName} [${rName}]: Allocation (${alloc}) cannot exceed Max (${maxVal}).`
        );
      }
    }
  }

  return errors;
}

function formatVec(vec: number[]): string {
  return `[${vec.join(', ')}]`;
}

export function runSafetyCheck(state: BankerState): SafetyCheckResult {
  const errors = validateBankerState(state);
  if (errors.length > 0) {
    throw new Error(errors[0]);
  }

  const n = state.allocation.length;
  const m = state.available.length;
  const need = computeNeed(state.max, state.allocation);
  const work = [...state.available];
  const finish = Array(n).fill(false);
  const safeSequence: string[] = [];

  const steps: BankerStep[] = [
    {
      stepIndex: 0,
      checkedProcessIndex: null,
      checkedProcessName: null,
      passed: null,
      shortfall: null,
      workBefore: [...work],
      workAfter: [...work],
      finish: [...finish],
      safeSequenceSoFar: [],
      reason: `Initialize Work = Available = ${formatVec(work)}; all Finish[i] = false.`,
    },
  ];

  let stepCounter = 1;
  let progressed = true;

  while (safeSequence.length < n && progressed) {
    progressed = false;

    for (let i = 0; i < n; i++) {
      if (finish[i]) continue;

      const pName = state.processNames[i] ?? `P${i}`;
      const pNeed = need[i];
      const shortfall = pNeed.map((val, j) => Math.max(0, val - work[j]));
      const canFinish = shortfall.every((s) => s === 0);

      if (canFinish) {
        const workBefore = [...work];
        for (let j = 0; j < m; j++) {
          work[j] += state.allocation[i][j];
        }
        finish[i] = true;
        safeSequence.push(pName);
        progressed = true;

        steps.push({
          stepIndex: stepCounter++,
          checkedProcessIndex: i,
          checkedProcessName: pName,
          passed: true,
          shortfall: null,
          workBefore,
          workAfter: [...work],
          finish: [...finish],
          safeSequenceSoFar: [...safeSequence],
          reason: `${pName}: Need ${formatVec(pNeed)} <= Work ${formatVec(workBefore)}. Executes and releases Allocation ${formatVec(state.allocation[i])} -> Work = ${formatVec(work)}.`,
        });

        // Restart scan from index 0 after each process finishes (Silberschatz convention)
        break;
      } else {
        steps.push({
          stepIndex: stepCounter++,
          checkedProcessIndex: i,
          checkedProcessName: pName,
          passed: false,
          shortfall,
          workBefore: [...work],
          workAfter: [...work],
          finish: [...finish],
          safeSequenceSoFar: [...safeSequence],
          reason: `${pName}: Need ${formatVec(pNeed)} > Work ${formatVec(work)} (short by ${formatVec(shortfall)}) — skipped for now.`,
        });
      }
    }
  }

  const stuckProcesses = finish
    .map((done, idx) => (done ? null : state.processNames[idx] ?? `P${idx}`))
    .filter((name): name is string => name !== null);

  const isSafe = stuckProcesses.length === 0;

  if (!isSafe) {
    steps.push({
      stepIndex: stepCounter,
      checkedProcessIndex: null,
      checkedProcessName: null,
      passed: false,
      shortfall: null,
      workBefore: [...work],
      workAfter: [...work],
      finish: [...finish],
      safeSequenceSoFar: [...safeSequence],
      reason: `UNSAFE STATE: No remaining process can satisfy Need <= Work ${formatVec(work)}. Stuck processes: ${stuckProcesses.join(', ')}.`,
    });
  } else {
    steps.push({
      stepIndex: stepCounter,
      checkedProcessIndex: null,
      checkedProcessName: null,
      passed: true,
      shortfall: null,
      workBefore: [...work],
      workAfter: [...work],
      finish: [...finish],
      safeSequenceSoFar: [...safeSequence],
      reason: `SAFE STATE confirmed! Safe sequence: ${safeSequence.join(' -> ')}.`,
    });
  }

  return {
    isSafe,
    safeSequence,
    stuckProcesses,
    need,
    finalWork: [...work],
    steps,
  };
}

export function evaluateResourceRequest(
  state: BankerState,
  processIndex: number,
  request: number[]
): ResourceRequestResult {
  const errors = validateBankerState(state);
  if (errors.length > 0) {
    throw new Error(errors[0]);
  }
  const n = state.allocation.length;
  const m = state.available.length;
  if (processIndex < 0 || processIndex >= n) {
    throw new Error('Invalid process index for resource request.');
  }
  if (request.length !== m || request.some((v) => !Number.isInteger(v) || v < 0)) {
    throw new Error('Request vector must contain non-negative integers for every resource type.');
  }

  const processName = state.processNames[processIndex] ?? `P${processIndex}`;
  const need = computeNeed(state.max, state.allocation);
  const procNeed = need[processIndex];

  // Step 1: Request <= Need
  for (let j = 0; j < m; j++) {
    if (request[j] > procNeed[j]) {
      const rName = state.resourceNames[j] ?? `R${j}`;
      return {
        granted: false,
        denialCode: 'EXCEEDS_NEED',
        processName,
        request: [...request],
        reason: `DENIED (Exceeds Need): ${processName} requested ${formatVec(request)}, but its Need for ${rName} is ${procNeed[j]} (Need = ${formatVec(procNeed)}).`,
        safetyResult: null,
        nextState: null,
      };
    }
  }

  // Step 2: Request <= Available
  for (let j = 0; j < m; j++) {
    if (request[j] > state.available[j]) {
      const rName = state.resourceNames[j] ?? `R${j}`;
      return {
        granted: false,
        denialCode: 'EXCEEDS_AVAILABLE',
        processName,
        request: [...request],
        reason: `DENIED (Must Wait — Exceeds Available): ${processName} requested ${formatVec(request)}, but Available ${rName} is only ${state.available[j]} (Available = ${formatVec(state.available)}).`,
        safetyResult: null,
        nextState: null,
      };
    }
  }

  // Step 3: Pretend to allocate & run Safety Check
  const tentativeState: BankerState = {
    processNames: [...state.processNames],
    resourceNames: [...state.resourceNames],
    available: state.available.map((val, j) => val - request[j]),
    allocation: state.allocation.map((row, i) =>
      i === processIndex ? row.map((val, j) => val + request[j]) : [...row]
    ),
    max: state.max.map((row) => [...row]),
  };

  const safetyResult = runSafetyCheck(tentativeState);
  if (safetyResult.isSafe) {
    return {
      granted: true,
      denialCode: null,
      processName,
      request: [...request],
      reason: `GRANTED: Tentative state after allocating ${formatVec(request)} to ${processName} is SAFE (${safetyResult.safeSequence.join(' -> ')}).`,
      safetyResult,
      nextState: tentativeState,
    };
  }

  return {
    granted: false,
    denialCode: 'UNSAFE_STATE',
    processName,
    request: [...request],
    reason: `DENIED (Unsafe State — Rolled Back): Granting ${formatVec(request)} to ${processName} leaves Available = ${formatVec(tentativeState.available)} and strands [${safetyResult.stuckProcesses.join(', ')}].`,
    safetyResult,
    nextState: null,
  };
}
