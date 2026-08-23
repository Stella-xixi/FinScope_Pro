type ProcessProbe = (pid: number, signal: 0) => unknown;

interface EvalQueueIdentity {
  startedAt: string | null;
  createdAt: string;
  cli: string;
  model: string;
  evaluatorId: string;
  mode: 'contract' | 'e2e';
  selectedCases: string[];
}

interface EvalReportIdentity {
  mtimeMs: number;
  metadata: {
    trigger: string | null;
    evaluator: { id: string | null };
    runtime: { cli: string | null; model: string | null; configuredModel?: string | null };
    suite?: { mode: 'contract' | 'e2e' };
    selection: { selectedCases: string[] };
  };
}

export function isCompletedEvalReportForQueueItem(
  report: EvalReportIdentity,
  item: EvalQueueIdentity,
): boolean {
  const startedAtMs = new Date(item.startedAt ?? item.createdAt).getTime();
  const expectedCases = [...item.selectedCases].sort();
  const reportedCases = [...report.metadata.selection.selectedCases].sort();
  const reportedModel = report.metadata.runtime.configuredModel ?? report.metadata.runtime.model;

  return report.metadata.trigger === 'eval-backend'
    && report.mtimeMs >= startedAtMs - 1_000
    && report.metadata.suite?.mode === item.mode
    && report.metadata.evaluator.id === item.evaluatorId
    && report.metadata.runtime.cli === item.cli
    && reportedModel === item.model
    && expectedCases.length === reportedCases.length
    && expectedCases.every((caseId, index) => caseId === reportedCases[index]);
}

/**
 * Probe a child process without sending a signal. Windows can return EPERM for
 * an existing process, so only ESRCH is definitive evidence that it exited.
 */
export function isEvalProcessAlive(
  pid: number | null,
  probe: ProcessProbe = (targetPid, signal) => process.kill(targetPid, signal),
): boolean {
  if (!pid) return false;
  try {
    probe(pid, 0);
    return true;
  } catch (error) {
    return !(error && typeof error === 'object' && 'code' in error && error.code === 'ESRCH');
  }
}
