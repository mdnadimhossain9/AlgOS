import { describe, expect, it } from 'vitest';
import { compareDiskAlgorithms, simulateDisk } from '../algorithms';

const classicQueue = [98, 183, 37, 122, 14, 124, 65, 67];

describe('Disk Scheduling Core', () => {
  it('matches Silberschatz Classic total head movements', () => {
    expect(
      simulateDisk(classicQueue, 'fcfs', { initialHead: 53, maxCylinder: 199 }).totalHeadMovement
    ).toBe(640);

    expect(
      simulateDisk(classicQueue, 'sstf', { initialHead: 53, maxCylinder: 199 }).totalHeadMovement
    ).toBe(236);

    expect(
      simulateDisk(classicQueue, 'scan', {
        initialHead: 53,
        maxCylinder: 199,
        direction: 'down',
      }).totalHeadMovement
    ).toBe(236);

    expect(
      simulateDisk(classicQueue, 'c-scan', {
        initialHead: 53,
        maxCylinder: 199,
        direction: 'up',
        countReturnSweep: true,
      }).totalHeadMovement
    ).toBe(382);

    expect(
      simulateDisk(classicQueue, 'c-scan', {
        initialHead: 53,
        maxCylinder: 199,
        direction: 'up',
        countReturnSweep: false,
      }).totalHeadMovement
    ).toBe(183);

    expect(
      simulateDisk(classicQueue, 'look', {
        initialHead: 53,
        maxCylinder: 199,
        direction: 'down',
      }).totalHeadMovement
    ).toBe(208);

    expect(
      simulateDisk(classicQueue, 'c-look', {
        initialHead: 53,
        maxCylinder: 199,
        direction: 'up',
        countReturnSweep: true,
      }).totalHeadMovement
    ).toBe(322);

    expect(
      simulateDisk(classicQueue, 'c-look', {
        initialHead: 53,
        maxCylinder: 199,
        direction: 'up',
        countReturnSweep: false,
      }).totalHeadMovement
    ).toBe(153);
  });

  it('handles head at cylinder 0/max and duplicate requests', () => {
    const res = simulateDisk([0, 45, 45, 199], 'scan', {
      initialHead: 0,
      maxCylinder: 199,
      direction: 'up',
    });
    expect(res.serveSequence).toEqual([0, 45, 45, 199]);
    expect(res.totalHeadMovement).toBe(199);

    const cmp = compareDiskAlgorithms(classicQueue, {
      initialHead: 53,
      maxCylinder: 199,
      direction: 'down',
    });
    expect(cmp).toHaveLength(6);
  });
});
