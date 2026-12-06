import { describe, expect, it } from 'vitest';
import { compareCpuAlgorithms, simulateCpu } from '../algorithms';
import type { CpuProcessInput } from '../types';

const silberschatzSrtf: CpuProcessInput[] = [
  { id: 'P1', arrivalTime: 0, burstTime: 8, priority: 2 },
  { id: 'P2', arrivalTime: 1, burstTime: 4, priority: 1 },
  { id: 'P3', arrivalTime: 2, burstTime: 9, priority: 3 },
  { id: 'P4', arrivalTime: 3, burstTime: 5, priority: 2 },
];

describe('CPU Scheduling Core', () => {
  it('computes Silberschatz SRTF exact waiting time (6.5) and FCFS (8.75)', () => {
    const srtf = simulateCpu(silberschatzSrtf, 'srtf');
    expect(srtf.avgWaitingTime).toBeCloseTo(6.5, 4);
    expect(srtf.makespan).toBe(26);
    expect(srtf.cpuUtilization).toBeCloseTo(100, 4);

    const fcfs = simulateCpu(silberschatzSrtf, 'fcfs');
    expect(fcfs.avgWaitingTime).toBeCloseTo(8.75, 4);

    const sjf = simulateCpu(silberschatzSrtf, 'sjf');
    expect(sjf.avgWaitingTime).toBeCloseTo(7.75, 4);
  });

  it('computes Silberschatz Round Robin (q=4) exact average waiting time (5.67)', () => {
    const rrProcs: CpuProcessInput[] = [
      { id: 'P1', arrivalTime: 0, burstTime: 24, priority: 1 },
      { id: 'P2', arrivalTime: 0, burstTime: 3, priority: 1 },
      { id: 'P3', arrivalTime: 0, burstTime: 3, priority: 1 },
    ];
    const rr = simulateCpu(rrProcs, 'rr', { quantum: 4 });
    expect(rr.avgWaitingTime).toBeCloseTo(17 / 3, 4);
    expect(rr.gantt).toEqual([
      { pid: 'P1', start: 0, end: 4 },
      { pid: 'P2', start: 4, end: 7 },
      { pid: 'P3', start: 7, end: 10 },
      { pid: 'P1', start: 10, end: 30 },
    ]);
  });

  it('handles RR when quantum is larger than every burst time (matches FCFS)', () => {
    const rr = simulateCpu(silberschatzSrtf, 'rr', { quantum: 100 });
    const fcfs = simulateCpu(silberschatzSrtf, 'fcfs');
    expect(rr.avgWaitingTime).toBeCloseTo(fcfs.avgWaitingTime, 4);
    expect(rr.gantt).toEqual(fcfs.gantt);
  });

  it('handles CPU idle gaps when no process has arrived yet', () => {
    const procs: CpuProcessInput[] = [
      { id: 'P1', arrivalTime: 2, burstTime: 3, priority: 2 },
      { id: 'P2', arrivalTime: 2, burstTime: 3, priority: 1 },
      { id: 'P3', arrivalTime: 10, burstTime: 4, priority: 1 },
    ];
    const res = simulateCpu(procs, 'fcfs');
    expect(res.gantt[0]).toEqual({ pid: 'IDLE', start: 0, end: 2 });
    expect(res.gantt[3]).toEqual({ pid: 'IDLE', start: 8, end: 10 });
    expect(res.makespan).toBe(14);
    expect(res.busyTime).toBe(10);
    expect(res.cpuUtilization).toBeCloseTo((10 / 14) * 100, 3);
  });

  it('gives different results for preemptive vs non-preemptive priority and respects direction', () => {
    const procs: CpuProcessInput[] = [
      { id: 'P1', arrivalTime: 0, burstTime: 7, priority: 4 },
      { id: 'P2', arrivalTime: 2, burstTime: 4, priority: 1 },
      { id: 'P3', arrivalTime: 4, burstTime: 3, priority: 2 },
    ];
    const np = simulateCpu(procs, 'priority-np', { priorityOrder: 'lower-is-higher' });
    const p = simulateCpu(procs, 'priority-p', { priorityOrder: 'lower-is-higher' });
    expect(p.avgWaitingTime).toBeLessThan(np.avgWaitingTime);
    expect(p.contextSwitches).toBeGreaterThan(np.contextSwitches);

    const higherFirst = simulateCpu(procs, 'priority-p', {
      priorityOrder: 'higher-is-higher',
    });
    expect(higherFirst.gantt[0]).toEqual({ pid: 'P1', start: 0, end: 7 });
  });

  it('compares all 6 variants cleanly', () => {
    const rows = compareCpuAlgorithms(silberschatzSrtf, 4, 'lower-is-higher');
    expect(rows).toHaveLength(6);
  });
});
