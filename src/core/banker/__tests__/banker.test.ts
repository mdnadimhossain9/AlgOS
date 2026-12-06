import { describe, expect, it } from 'vitest';
import { evaluateResourceRequest, runSafetyCheck } from '../algorithms';
import { BANKER_PRESETS } from '../presets';

describe("Banker's Algorithm Core", () => {
  const classicState = BANKER_PRESETS[0].state;

  it('produces Silberschatz safe sequence P1 -> P3 -> P0 -> P2 -> P4', () => {
    const res = runSafetyCheck(classicState);
    expect(res.isSafe).toBe(true);
    expect(res.safeSequence).toEqual(['P1', 'P3', 'P0', 'P2', 'P4']);
    expect(res.finalWork).toEqual([10, 5, 7]);
    expect(res.stuckProcesses).toEqual([]);
  });

  it('grants safe request P1 [1,0,2] and denies Need/Available/Unsafe requests', () => {
    const safeReq = evaluateResourceRequest(classicState, 1, [1, 0, 2]);
    expect(safeReq.granted).toBe(true);
    expect(safeReq.safetyResult?.safeSequence).toEqual(['P1', 'P3', 'P0', 'P2', 'P4']);

    const exceedsNeed = evaluateResourceRequest(classicState, 1, [2, 0, 0]);
    expect(exceedsNeed.granted).toBe(false);
    expect(exceedsNeed.denialCode).toBe('EXCEEDS_NEED');

    const exceedsAvail = evaluateResourceRequest(classicState, 0, [4, 0, 0]);
    expect(exceedsAvail.granted).toBe(false);
    expect(exceedsAvail.denialCode).toBe('EXCEEDS_AVAILABLE');

    const unsafeReq = evaluateResourceRequest(classicState, 4, [3, 3, 0]);
    expect(unsafeReq.granted).toBe(false);
    expect(unsafeReq.denialCode).toBe('UNSAFE_STATE');
    expect(unsafeReq.safetyResult?.stuckProcesses.length).toBeGreaterThan(0);
  });

  it('identifies stuck processes in an initially unsafe state', () => {
    const unsafeState = BANKER_PRESETS[1].state;
    const res = runSafetyCheck(unsafeState);
    expect(res.isSafe).toBe(false);
    expect(res.stuckProcesses).toEqual(['P0', 'P2', 'P3']);
  });
});
