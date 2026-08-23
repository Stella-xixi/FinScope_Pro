import { describe, expect, it, vi } from 'vitest';
import { terminatePreviewProcessTree, terminateProjectProcessTrees } from './preview-process-tree';

describe('preview process tree termination', () => {
  it('terminates the complete Windows descendant tree', async () => {
    const taskkill = vi.fn(async () => undefined);
    const child = { pid: 43210, kill: vi.fn(() => true) };
    await terminatePreviewProcessTree(child, { platform: 'win32', taskkill });
    expect(taskkill).toHaveBeenCalledWith(43210);
    expect(child.kill).not.toHaveBeenCalled();
  });

  it('falls back to the child handle if taskkill fails', async () => {
    const child = { pid: 43210, kill: vi.fn(() => true) };
    await terminatePreviewProcessTree(child, {
      platform: 'win32',
      taskkill: async () => { throw new Error('taskkill failed'); },
    });
    expect(child.kill).toHaveBeenCalledWith('SIGTERM');
  });

  it('signals the complete POSIX process group', async () => {
    const killGroup = vi.fn(() => true) as typeof process.kill;
    const child = { pid: 43210, kill: vi.fn(() => true) };
    await terminatePreviewProcessTree(child, { platform: 'linux', killGroup });
    expect(killGroup).toHaveBeenCalledWith(-43210, 'SIGTERM');
    expect(child.kill).not.toHaveBeenCalled();
  });
});

describe('orphaned project process termination', () => {
  it('terminates every Windows process whose command line belongs to the project', async () => {
    const findPids = vi.fn()
      .mockResolvedValueOnce([684, 37228])
      .mockResolvedValueOnce([]);
    const taskkill = vi.fn(async () => undefined);

    await terminateProjectProcessTrees('D:\\workspace\\benchmark-case-run', {
      platform: 'win32',
      findPids,
      taskkill,
    });

    expect(taskkill).toHaveBeenCalledTimes(2);
    expect(taskkill).toHaveBeenCalledWith(684);
    expect(taskkill).toHaveBeenCalledWith(37228);
  });

  it('does not enumerate project processes on non-Windows platforms', async () => {
    const findPids = vi.fn(async () => [684]);
    await terminateProjectProcessTrees('/workspace/benchmark-case-run', {
      platform: 'linux',
      findPids,
    });
    expect(findPids).not.toHaveBeenCalled();
  });
});
