import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  Circle,
  Eye,
  Filter,
  FileText,
  Loader2,
  Play,
  RefreshCcw,
  Scale,
  Search,
  Square,
  SquareStop,
  TriangleAlert,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCompactDate as formatDate } from '@/components/quant/console-primitives';
import { getEvalEvaluatorOption } from '@/components/quant/eval-evaluator-view';
import { EvalPagination, formatDuration } from '@/components/quant/eval-console-primitives';
import type { EvalSet } from '@/components/quant/eval-console-primitives';
import type { QuantEvalQueueItem, QuantEvalRun } from '@/lib/eval';
import { cn } from '@/lib/utils';

type QueueStatusFilter = 'all' | 'active' | 'completed' | 'cancelled';

type EvalQueueViewProps = {
  queue: QuantEvalQueueItem[];
  runs: QuantEvalRun[];
  evalSets: EvalSet[];
  totalCaseCount: number;
  onCancelBenchmark: (queueId: string) => void;
  onRefresh: () => Promise<void> | void;
  onCreateRun: () => void;
};

function MetricCard({
  icon,
  label,
  value,
  description,
  tone = 'blue',
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  description: string;
  tone?: 'blue' | 'emerald' | 'amber' | 'slate';
}) {
  const toneClass = {
    blue: 'border-blue-200/70 bg-blue-50/80 text-blue-600',
    emerald: 'border-cyan-200/70 bg-cyan-50/80 text-cyan-700',
    amber: 'border-amber-200/80 bg-amber-50/80 text-amber-700',
    slate: 'border-slate-200/80 bg-slate-50/80 text-slate-600',
  }[tone];

  return (
    <div className={cn('rounded-lg border px-4 py-4 sm:px-5', toneClass)}>
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/75 shadow-sm">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-700">{label}</div>
          <div className="mt-0.5 text-2xl font-bold leading-none tabular-nums text-slate-900">{value}</div>
          <div className="mt-1.5 truncate text-[11px] text-slate-500">{description}</div>
        </div>
      </div>
    </div>
  );
}

function statusBadge(status: QuantEvalQueueItem['status']) {
  const config: Record<QuantEvalQueueItem['status'], { label: string; className: string; icon: ReactNode }> = {
    queued: {
      label: '排队中',
      className: 'border-blue-500/30 bg-blue-500/10 text-blue-500',
      icon: <Circle className="h-3 w-3" />,
    },
    running: {
      label: '运行中',
      className: 'border-amber-500/30 bg-amber-500/10 text-amber-500',
      icon: <Loader2 className="h-3 w-3 animate-spin" />,
    },
    passed: {
      label: '已完成',
      className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500',
      icon: <CheckCircle2 className="h-3 w-3" />,
    },
    failed: {
      label: '已失败',
      className: 'border-red-500/30 bg-red-500/10 text-red-500',
      icon: <SquareStop className="h-3 w-3" />,
    },
    cancelled: {
      label: '已终止',
      className: 'border-slate-500/30 bg-slate-500/10 text-slate-500',
      icon: <Square className="h-3 w-3" />,
    },
  };
  const item = config[status];
  return (
    <Badge className={cn('inline-flex whitespace-nowrap hover:bg-inherit', item.className)}>
      {item.icon}
      <span className="ml-1">{item.label}</span>
    </Badge>
  );
}

function statusMatches(item: QuantEvalQueueItem, filter: QueueStatusFilter) {
  if (filter === 'all') return true;
  if (filter === 'active') return item.status === 'queued' || item.status === 'running';
  if (filter === 'completed') return item.status === 'passed' || item.status === 'failed';
  return item.status === 'cancelled';
}

function isToday(value: string | null) {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return date.toDateString() === new Date().toDateString();
}

function elapsedMs(item: QuantEvalQueueItem) {
  const start = item.startedAt ?? item.createdAt;
  const startMs = new Date(start).getTime();
  if (Number.isNaN(startMs)) return 0;
  const endMs = item.finishedAt ? new Date(item.finishedAt).getTime() : Date.now();
  if (Number.isNaN(endMs) || endMs < startMs) return 0;
  return endMs - startMs;
}

function selectedCaseTarget(item: QuantEvalQueueItem, totalCaseCount: number) {
  if (item.selectedCases.length) return item.selectedCases.length;
  if (item.limit) return item.limit;
  return totalCaseCount;
}

function itemType(item: QuantEvalQueueItem) {
  if (item.selectedCases.length === 1) return '单用例执行';
  if (item.selectedCases.length > 1) return '自定义执行';
  return '评测集执行';
}

function sameCaseSet(left: string[], right: string[]) {
  if (!left.length || left.length !== right.length) return false;
  const rightSet = new Set(right);
  return left.every((caseId) => rightSet.has(caseId));
}

function associatedEvalSet(item: QuantEvalQueueItem, evalSets: EvalSet[]) {
  if (!item.selectedCases.length) return evalSets.find((evalSet) => evalSet.id === 'all')?.name ?? '全部用例';
  const matched = evalSets.find((evalSet) => evalSet.id !== 'all' && sameCaseSet(item.selectedCases, evalSet.caseIds));
  if (matched) return matched.name;
  if (item.selectedCases.length === 1) return item.selectedCases[0];
  return `自定义 ${item.selectedCases.length} 个用例`;
}

function passRateClass(rate: number | null) {
  if (rate === null) return 'text-muted-foreground';
  if (rate >= 80) return 'text-emerald-500';
  if (rate >= 50) return 'text-amber-500';
  return 'text-red-500';
}

function progressTone(item: QuantEvalQueueItem, run?: QuantEvalRun) {
  if (item.status === 'running' || item.status === 'queued') return 'bg-blue-500';
  if (item.status === 'cancelled') return 'bg-slate-400';
  if (run && run.passRate >= 80) return 'bg-emerald-500';
  if (run && run.passRate >= 50) return 'bg-amber-500';
  return 'bg-red-500';
}

export function EvalQueueView({
  queue,
  runs,
  evalSets,
  totalCaseCount,
  onCancelBenchmark,
  onRefresh,
  onCreateRun,
}: EvalQueueViewProps) {
  const [keyword, setKeyword] = useState('');
  const [todayOnly, setTodayOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState<QueueStatusFilter>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedRunIds, setSelectedRunIds] = useState<string[]>([]);

  const runById = useMemo(() => new Map(runs.map((run) => [run.id, run])), [runs]);
  const activeCount = queue.filter((item) => item.status === 'queued' || item.status === 'running').length;
  const completedCount = queue.filter((item) => item.status === 'passed' || item.status === 'failed').length;
  const cancelledCount = queue.filter((item) => item.status === 'cancelled').length;

  const runRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  }, [onRefresh]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      void runRefresh();
    }, 5000);
    return () => clearInterval(timer);
  }, [autoRefresh, runRefresh]);

  const filteredQueue = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    return queue.filter((item) => {
      if (todayOnly && !isToday(item.startedAt ?? item.createdAt)) return false;
      if (!statusMatches(item, statusFilter)) return false;
      if (!normalizedKeyword) return true;
      const haystack = [
        item.id,
        itemType(item),
        item.mode,
        item.status,
        getEvalEvaluatorOption(item.evaluatorId).name,
        `并发 ${item.concurrency}`,
        `重复 ${item.repeat}`,
        associatedEvalSet(item, evalSets),
        ...item.selectedCases,
      ].join(' ').toLowerCase();
      return haystack.includes(normalizedKeyword);
    });
  }, [evalSets, keyword, queue, statusFilter, todayOnly]);

  const pageCount = Math.max(1, Math.ceil(filteredQueue.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pagedQueue = filteredQueue.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [keyword, todayOnly, statusFilter]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  useEffect(() => {
    const availableIds = new Set(queue.map((item) => item.id));
    setSelectedRunIds((current) => current.filter((id) => availableIds.has(id)));
  }, [queue]);

  const toggleRunSelection = (runId: string) => {
    setSelectedRunIds((current) => {
      if (current.includes(runId)) return current.filter((id) => id !== runId);
      if (current.length >= 2) return current;
      return [...current, runId];
    });
  };

  const togglePageSelection = () => {
    const visibleIds = pagedQueue.map((item) => item.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedRunIds.includes(id));
    setSelectedRunIds(allSelected ? [] : visibleIds.slice(0, 2));
  };

  const statusOptions: Array<{ id: QueueStatusFilter; label: string }> = [
    { id: 'all', label: '全部' },
    { id: 'active', label: '运行中' },
    { id: 'completed', label: '已完成' },
    { id: 'cancelled', label: '已终止' },
  ];

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_10px_30px_-24px_rgba(15,23,42,.35)] sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold text-slate-900">执行中心</h2>
              <span className="text-xs text-slate-600">{queue.length} 条记录</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">实时跟踪评测任务，并从完成记录进入逐用例报告。</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={autoRefresh} onChange={(event) => setAutoRefresh(event.target.checked)} className="h-4 w-4 rounded border-amber-300 accent-amber-500" />
              自动刷新（5 秒）
            </label>
            <Button variant="outline" size="sm" onClick={() => void runRefresh()} disabled={isRefreshing} className="h-9 gap-1.5 rounded-lg border-slate-200 bg-white text-xs text-slate-700">
              <RefreshCcw className={cn('h-3.5 w-3.5', isRefreshing && 'animate-spin')} />刷新
            </Button>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <MetricCard icon={<FileText className="h-5 w-5" />} label="总计" value={queue.length} description="全部执行记录" tone="amber" />
          <MetricCard icon={<Activity className="h-5 w-5" />} label="执行中" value={activeCount} description="任务正在运行中" />
          <MetricCard icon={<CheckCircle2 className="h-5 w-5" />} label="已完成" value={completedCount} description="任务已成功完成" tone="emerald" />
          <MetricCard icon={<Square className="h-5 w-5" />} label="已终止" value={cancelledCount} description="任务已被终止" tone="slate" />
        </div>
      </section>

      <div className="flex flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col items-stretch gap-3 lg:flex-row lg:items-center">
              <div className="relative min-w-0 lg:w-[340px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="搜索执行记录ID或评测集名称..."
                  aria-label="搜索评测执行记录"
                  className="h-10 rounded-lg border-slate-200 bg-white pl-9 text-sm shadow-none"
                />
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTodayOnly((value) => !value)}
                  className={cn(
                    'inline-flex h-10 shrink-0 items-center rounded-lg border px-4 text-xs font-medium transition-colors',
                    todayOnly
                      ? 'border-amber-300 bg-amber-50 text-amber-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900',
                  )}
                >
                  今天
                </button>
                {statusOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setStatusFilter(option.id)}
                    className={cn(
                      'inline-flex h-10 shrink-0 items-center rounded-lg border px-4 text-xs font-medium transition-colors',
                      statusFilter === option.id
                        ? 'border-slate-700 bg-slate-700 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900',
                    )}
                  >
                    {option.label}
                  </button>
                ))}
          </div>
        </div>
        <Button variant="outline" className="h-10 justify-between gap-3 rounded-lg border-slate-200 bg-white px-4 text-xs text-slate-700">
          <span className="inline-flex items-center gap-2"><Filter className="h-4 w-4" />更多筛选</span><ChevronDown className="h-3.5 w-3.5" />
        </Button>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_18px_42px_-34px_rgba(15,23,42,.45)]">
        <div className="flex min-h-11 items-center justify-between gap-3 border-b border-slate-200 px-4 py-2">
          <div className="flex items-center gap-4">
            <p className="text-xs text-amber-700">
              已选择 <span className="font-bold tabular-nums">{selectedRunIds.length}</span> 项
              <span className="ml-2 text-slate-400">（最多可选择 2 项）</span>
            </p>
            <Button type="button" size="sm" disabled={selectedRunIds.length !== 2} className="h-8 gap-1.5 rounded-md bg-slate-700 px-4 text-xs text-white shadow-sm hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400">
              <Scale className="h-3.5 w-3.5" />对比评测
            </Button>
          </div>
          <button type="button" onClick={() => setSelectedRunIds([])} disabled={!selectedRunIds.length} className="inline-flex items-center gap-2 text-xs text-slate-500 transition-colors hover:text-slate-900 disabled:cursor-default disabled:opacity-40">
            清空选择<X className="h-4 w-4" />
          </button>
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1320px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-xs font-semibold text-slate-600">
                <th className="w-12 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={pagedQueue.length > 0 && pagedQueue.slice(0, 2).every((item) => selectedRunIds.includes(item.id))}
                    onChange={togglePageSelection}
                    aria-label="选择当前页运行记录"
                    className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                  />
                </th>
                <th className="px-4 py-3">执行 ID</th>
                <th className="px-4 py-3">执行类型</th>
                <th className="px-4 py-3">执行状态</th>
                <th className="px-4 py-3 text-center">进度</th>
                <th className="px-4 py-3">通过率</th>
                <th className="px-4 py-3">耗时</th>
                <th className="px-4 py-3">评测器</th>
                <th className="px-4 py-3">关联评测集</th>
                <th className="px-4 py-3">开始时间</th>
                <th className="px-4 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {pagedQueue.map((item) => {
                const run = item.reportId ? runById.get(item.reportId) : undefined;
                const target = run?.total ?? selectedCaseTarget(item, totalCaseCount);
                const completed = run?.total ?? (item.status === 'passed' || item.status === 'failed' ? target : 0);
                const progressPercent = target > 0 ? Math.min(100, Math.round((completed / target) * 100)) : 0;
                const passRate = run ? run.passRate : null;
                const evalSetName = associatedEvalSet(item, evalSets);
                const evaluator = getEvalEvaluatorOption(item.evaluatorId);
                const canCancel = item.status === 'running' || item.status === 'queued';

                return (
                  <tr key={item.id} className={cn('border-b border-slate-100 transition-colors last:border-b-0 hover:bg-blue-50/40', selectedRunIds.includes(item.id) && 'bg-blue-50/55')}>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedRunIds.includes(item.id)}
                        onChange={() => toggleRunSelection(item.id)}
                        disabled={!selectedRunIds.includes(item.id) && selectedRunIds.length >= 2}
                        aria-label={`选择运行记录 ${item.id}`}
                        className="h-4 w-4 rounded border-slate-300 accent-blue-600 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <span className="whitespace-nowrap font-mono text-xs font-semibold text-blue-700">{item.id.replace(/^eval-run-/, 'RUN-')}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="border-blue-500/20 bg-blue-500/5 text-primary">
                        {itemType(item)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {statusBadge(item.status)}
                      {item.error && (
                        <details className="mt-1.5 max-w-[260px] text-xs">
                          <summary className="cursor-pointer list-none text-red-500 hover:underline">查看错误原因</summary>
                          <p className="mt-1 whitespace-pre-wrap break-words rounded-md border border-red-500/20 bg-red-500/5 p-2 leading-5 text-red-600 dark:text-red-400">
                            {item.error}
                          </p>
                        </details>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="mx-auto w-[120px] space-y-1.5">
                        <div className="text-center font-mono text-xs text-foreground">
                          {completed} / {target}
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div className={cn('h-full rounded-full', progressTone(item, run))} style={{ width: `${progressPercent}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className={cn('px-4 py-3 font-mono text-xs font-semibold', passRateClass(passRate))}>
                      {passRate === null ? '-' : `${passRate.toFixed(1)}%`}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-foreground">
                      {formatDuration(run?.durationMs && run.durationMs > 0 ? run.durationMs : elapsedMs(item))}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-foreground">{evaluator.name}</div>
                      <div className="mt-0.5 max-w-[180px] truncate text-[11px] text-muted-foreground">{item.mode === 'e2e' ? 'DeepSeek E2E' : '确定性契约'} · 并发 {item.concurrency} · 重复 {item.repeat}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex max-w-[280px] items-center gap-1.5 text-primary">
                        <FileText className="h-3.5 w-3.5 shrink-0" />
                        <span className="max-w-[220px] truncate text-xs font-medium">{evalSetName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-foreground">{formatDate(item.startedAt ?? item.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        {canCancel && (
                          <Button variant="ghost" size="icon" onClick={() => onCancelBenchmark(item.id)} className="h-8 w-8 text-muted-foreground hover:text-foreground" aria-label="终止运行">
                            <Square className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {item.reportId && (
                          <Button variant="ghost" size="icon" asChild className="h-8 w-8 text-muted-foreground hover:text-foreground" aria-label="查看报告">
                            <Link href={`/eval-platform/runs/${item.reportId}`}>
                              <Eye className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        )}
                        {!canCancel && !item.reportId && (
                          <Button variant="ghost" size="icon" disabled className="h-8 w-8 text-muted-foreground" aria-label="暂无操作">
                            <Play className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!pagedQueue.length && (
                <tr>
                  <td colSpan={11} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    暂无匹配的运行历史。
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="divide-y divide-border/40 md:hidden">
          {pagedQueue.map((item) => {
            const run = item.reportId ? runById.get(item.reportId) : undefined;
            const target = run?.total ?? selectedCaseTarget(item, totalCaseCount);
            const completed = run?.total ?? (item.status === 'passed' || item.status === 'failed' ? target : 0);
            const progressPercent = target > 0 ? Math.min(100, Math.round((completed / target) * 100)) : 0;
            const evaluator = getEvalEvaluatorOption(item.evaluatorId);
            const canCancel = item.status === 'running' || item.status === 'queued';
            return (
              <article key={item.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-primary">#{item.id.replace(/^eval-run-/, '').slice(0, 8)}</p>
                    <h3 className="mt-1 truncate text-sm font-semibold text-foreground">{associatedEvalSet(item, evalSets)}</h3>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{itemType(item)} · {item.mode === 'e2e' ? 'DeepSeek E2E' : '确定性契约'} · {evaluator.name} · 重复 {item.repeat}</p>
                  </div>
                  {statusBadge(item.status)}
                </div>
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]"><span className="text-muted-foreground">执行进度</span><span className="font-mono text-foreground">{completed} / {target}</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className={cn('h-full rounded-full', progressTone(item, run))} style={{ width: `${progressPercent}%` }} /></div>
                </div>
                {item.error && (
                  <div className="mt-3 flex gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-2.5 text-xs leading-5 text-red-600 dark:text-red-400">
                    <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span className="break-all">{item.error}</span>
                  </div>
                )}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-muted/35 p-2.5 text-center">
                  <div><p className={cn('text-xs font-bold tabular-nums', passRateClass(run?.passRate ?? null))}>{run ? `${run.passRate.toFixed(1)}%` : '—'}</p><p className="mt-0.5 text-[10px] text-muted-foreground">通过率</p></div>
                  <div><p className="text-xs font-bold text-foreground">{formatDuration(run?.durationMs && run.durationMs > 0 ? run.durationMs : elapsedMs(item))}</p><p className="mt-0.5 text-[10px] text-muted-foreground">耗时</p></div>
                  <div><p className="text-xs font-bold tabular-nums text-foreground">{item.concurrency} × {item.repeat}</p><p className="mt-0.5 text-[10px] text-muted-foreground">并发 × 重复</p></div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border/30 pt-3">
                  <span className="font-mono text-[10px] text-muted-foreground">{formatDate(item.startedAt ?? item.createdAt)}</span>
                  <div className="flex gap-1">
                    {canCancel && <Button variant="ghost" size="sm" onClick={() => onCancelBenchmark(item.id)} className="h-8 px-2 text-xs"><Square className="mr-1 h-3 w-3" />终止</Button>}
                    {item.reportId && <Button variant="outline" size="sm" asChild className="h-8 gap-1 px-2.5 text-xs"><Link href={`/eval-platform/runs/${item.reportId}`}><Eye className="h-3 w-3" />查看报告</Link></Button>}
                  </div>
                </div>
              </article>
            );
          })}
          {!pagedQueue.length && (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"><Activity className="h-5 w-5" /></span>
              <p className="mt-4 text-sm font-semibold text-foreground">{queue.length ? '没有匹配的运行记录' : '还没有评测运行'}</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">{queue.length ? '调整搜索词或状态筛选后重试。' : '配置评测范围与策略，完成首次运行后可在这里查看进度和报告。'}</p>
              {!queue.length && <Button size="sm" onClick={onCreateRun} className="mt-4 gap-1.5"><Play className="h-3.5 w-3.5" />发起首次评测</Button>}
            </div>
          )}
        </div>

        <EvalPagination
          page={currentPage}
          pageSize={pageSize}
          totalItems={filteredQueue.length}
          onPageChange={setPage}
          onPageSizeChange={(nextPageSize) => {
            setPageSize(nextPageSize);
            setPage(1);
          }}
        />
      </section>
    </div>
  );
}
