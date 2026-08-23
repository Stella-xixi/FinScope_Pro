import { describe, expect, it, vi } from 'vitest';
import { isCompletedEvalReportForQueueItem, isEvalProcessAlive } from './runtime-process';

describe('evaluation process liveness probe', () => {
  it('keeps a process alive when the probe succeeds', () => {
    expect(isEvalProcessAlive(123, vi.fn())).toBe(true);
  });

  it('treats Windows EPERM as an existing process', () => {
    expect(isEvalProcessAlive(123, () => {
      throw Object.assign(new Error('operation not permitted'), { code: 'EPERM' });
    })).toBe(true);
  });

  it('only treats ESRCH as a confirmed exited process', () => {
    expect(isEvalProcessAlive(123, () => {
      throw Object.assign(new Error('no such process'), { code: 'ESRCH' });
    })).toBe(false);
  });

  it('does not probe an item before its pid is persisted', () => {
    const probe = vi.fn();
    expect(isEvalProcessAlive(null, probe)).toBe(false);
    expect(probe).not.toHaveBeenCalled();
  });
});

describe('evaluation report completion identity', () => {
  const item = {
    startedAt: '2026-08-05T02:37:11.511Z',
    createdAt: '2026-08-05T02:37:11.439Z',
    cli: 'pi',
    model: 'local_qwen:qwen3.5-9b-q5km',
    evaluatorId: 'rule-strict',
    mode: 'contract' as const,
    selectedCases: ['stock-fundamental-maotai'],
  };
  const report = {
    mtimeMs: new Date('2026-08-05T02:42:01.773Z').getTime(),
    metadata: {
      trigger: 'eval-backend',
      evaluator: { id: 'rule-strict' },
      runtime: {
        cli: 'pi',
        model: null,
        configuredModel: 'local_qwen:qwen3.5-9b-q5km',
      },
      suite: { mode: 'contract' as const },
      selection: { selectedCases: ['stock-fundamental-maotai'] },
    },
  };

  it('accepts the final report belonging to the queue item', () => {
    expect(isCompletedEvalReportForQueueItem(report, item)).toBe(true);
  });

  it('rejects a concurrent report for a different case', () => {
    expect(isCompletedEvalReportForQueueItem({
      ...report,
      metadata: {
        ...report.metadata,
        selection: { selectedCases: ['index-technical-hs300'] },
      },
    }, item)).toBe(false);
  });

  it('rejects a stale report written before the queue item started', () => {
    expect(isCompletedEvalReportForQueueItem({ ...report, mtimeMs: 1 }, item)).toBe(false);
  });
});
