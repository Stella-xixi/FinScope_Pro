"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Braces,
  Clock3,
  GitBranch,
  ListChecks,
  Play,
  Search,
  TerminalSquare,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatCompactDate as formatDate } from "@/components/quant/console-primitives";
import {
  traceStageIcon,
  traceStatusLabel,
} from "@/components/quant/workspace-console-primitives";
import { cn } from "@/lib/utils";
import type {
  GenerationObservabilityDashboard,
  GenerationStageId,
  GenerationTimelineEvent,
  GenerationTraceProject,
  GenerationTraceStatus,
} from "@/lib/quant/generation-observability";
import { OpsMetricCard } from "./OpsConsolePrimitives";

type TraceFilter = GenerationTraceStatus | "all";
const PAGE_SIZE = 10;

function traceStatusClass(status: GenerationTraceStatus) {
  if (status === "success") return "border-cyan-400/30 bg-cyan-400/10 text-cyan-300";
  if (status === "warning") return "border-amber-500/25 bg-amber-500/10 text-amber-500";
  if (status === "error") return "border-violet-400/30 bg-violet-400/10 text-violet-300";
  if (status === "pending") return "border-blue-500/25 bg-blue-500/10 text-blue-500";
  return "border-border bg-muted text-muted-foreground";
}

function TraceCard({ project, onOpen }: { project: GenerationTraceProject; onOpen: () => void }) {
  const visibleStages = project.stages.filter((stage) => stage.id !== "system");
  const completedStages = visibleStages.filter((stage) => stage.status === "success").length;
  const accent = project.trace.status === "error" ? "bg-violet-400" : project.trace.status === "warning" ? "bg-amber-400" : project.trace.status === "success" ? "bg-cyan-300" : "bg-blue-400";
  return (
    <button type="button" onClick={onOpen} className="group relative flex min-h-[286px] w-full flex-col overflow-hidden rounded-xl border border-[#3a4a53] bg-[linear-gradient(145deg,#202d33,#172329)] p-5 text-left shadow-[0_16px_38px_-32px_rgba(0,0,0,.8)] transition-all hover:-translate-y-0.5 hover:border-[#b88942]/70">
      <span className={cn("absolute inset-x-0 top-0 h-1", accent)} />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#765a38]/60 bg-[#b88942]/10 text-[#d6a85f]"><GitBranch className="h-5 w-5" /></span><div className="min-w-0"><h3 className="line-clamp-2 text-base font-bold leading-6 text-slate-100 group-hover:text-[#edc47f]">{project.name}</h3><p className="mt-1 truncate font-mono text-[10px] text-slate-500">{project.id}</p></div></div>
        <Badge className={cn("shrink-0 hover:bg-inherit", traceStatusClass(project.trace.status))}>{traceStatusLabel[project.trace.status]}</Badge>
      </div>

      <p className="mt-4 line-clamp-2 text-xs leading-5 text-slate-400">{project.trace.summary}</p>
      <div className="mt-4 flex items-end justify-between gap-4 border-y border-[#35454e] py-3">
        <div><p className="text-[10px] tracking-[.12em] text-slate-500">STAGE PROGRESS</p><p className="mt-1 text-sm font-semibold text-slate-200">{completedStages}/{visibleStages.length} 阶段完成</p></div>
        <div className="text-right"><p className="text-[10px] text-slate-500">最后事件</p><p className="mt-1 text-xs text-slate-300">{formatDate(project.trace.lastEventAt)}</p></div>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {visibleStages.map((stage) => <div key={stage.id} className="rounded-md border border-[#35454e] bg-[#131e23] px-2 py-2"><div className="flex items-center justify-between gap-1"><span className="truncate text-[9px] text-slate-400">{stage.label}</span><span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", opsTraceDotClass(stage.status))} /></div></div>)}
      </div>
      <div className="mt-auto flex items-center justify-between pt-4 text-[11px] text-slate-500"><span>{project.trace.eventCount} 事件 · {project.trace.toolCallCount} 工具调用</span><span className="inline-flex items-center gap-1 font-semibold text-cyan-300">展开链路 <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span></div>
    </button>
  );
}

function opsTraceDotClass(status: GenerationTraceStatus) {
  if (status === "success") return "bg-cyan-300";
  if (status === "warning") return "bg-amber-400";
  if (status === "error") return "bg-violet-400";
  if (status === "pending") return "bg-blue-400";
  return "bg-slate-500";
}

function OpsTimelineItem({ event }: { event: GenerationTimelineEvent }) {
  return (
    <div className="relative pl-8">
      <span className={cn("absolute left-0 top-4 h-3 w-3 rounded-full ring-4 ring-[#172329]", opsTraceDotClass(event.status))} />
      <span className="absolute bottom-[-14px] left-[5px] top-7 w-px bg-[#3a4a53]" />
      <div className="rounded-lg border border-[#3a4a53] bg-[#202d33] px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="flex items-center gap-1.5 text-sm font-semibold text-slate-100">{traceStageIcon(event.stage)}{event.title}</span><Badge className={cn("hover:bg-inherit", traceStatusClass(event.status))}>{traceStatusLabel[event.status]}</Badge><Badge variant="outline" className="border-[#4a5961] bg-[#131e23] text-[10px] text-slate-400">{event.source}</Badge></div><p className="mt-2 break-words text-xs leading-5 text-slate-400">{event.summary}</p></div><span className="shrink-0 text-[10px] text-slate-500">{formatDate(event.timestamp)}</span></div>
      </div>
    </div>
  );
}

function TraceDetail({ project, open, onOpenChange }: { project: GenerationTraceProject | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [stage, setStage] = useState<GenerationStageId | "all">("all");
  if (!project) return null;
  const timeline = project.timeline.filter((event) => stage === "all" || event.stage === stage);
  return (
    <Sheet open={open} onOpenChange={(value) => { onOpenChange(value); if (!value) setStage("all"); }}>
      <SheetContent side="right" className="flex w-[min(780px,calc(100vw-16px))] max-w-none flex-col gap-0 overflow-hidden border-l border-border bg-background p-0 sm:max-w-none">
        <SheetHeader className="border-b border-border/50 bg-card/80 px-5 py-5 text-left">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><SheetTitle className="text-lg">{project.name}</SheetTitle><Badge className={cn("hover:bg-inherit", traceStatusClass(project.trace.status))}>{traceStatusLabel[project.trace.status]}</Badge></div>
              <SheetDescription className="mt-1 leading-5">{project.trace.summary} · {formatDate(project.trace.lastEventAt)}</SheetDescription>
            </div>
          </div>
        </SheetHeader>
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["链路事件", project.trace.eventCount],
              ["用户请求", project.trace.requestCount],
              ["工具调用", project.trace.toolCallCount],
              ["错误 / 警告", `${project.trace.errorCount} / ${project.trace.warningCount}`],
            ].map(([label, value]) => <div key={label} className="rounded-lg border border-border/60 bg-card p-3 text-center"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-lg font-bold text-foreground">{value}</p></div>)}
          </div>

          {project.nextActions.length > 0 && (
            <section className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-500"><TriangleAlert className="h-4 w-4" />下一步动作</h3>
              <div className="mt-2 space-y-1.5">{project.nextActions.map((action) => <p key={action} className="text-xs leading-5 text-foreground">• {action}</p>)}</div>
            </section>
          )}

          <section>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><Activity className="h-4 w-4 text-primary" />生成阶段</h3>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {project.stages.map((item) => (
                <button key={item.id} type="button" onClick={() => setStage(stage === item.id ? "all" : item.id)} className={cn("rounded-lg border p-3 text-left transition-colors", stage === item.id ? "border-primary/35 bg-primary/10" : "border-border/60 bg-card hover:border-primary/25")}>
                  <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-1 text-xs font-semibold text-foreground">{traceStageIcon(item.id)}{item.label}</span><span className={cn("h-2 w-2 rounded-full", opsTraceDotClass(item.status))} /></div>
                  <p className="mt-1 text-[10px] text-muted-foreground">{item.eventCount} 事件</p>
                </button>
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between gap-3"><h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><GitBranch className="h-4 w-4 text-primary" />链路时间线</h3>{stage !== "all" && <Button variant="ghost" size="sm" onClick={() => setStage("all")}>清除筛选</Button>}</div>
            {timeline.length ? <div className="mt-3 space-y-3 rounded-xl border border-[#3a4a53] bg-[#131e23] p-3">{timeline.map((event) => <OpsTimelineItem key={event.id} event={event} />)}</div> : <EmptyState title="当前阶段没有事件" description="选择其他阶段查看链路事实。" className="mt-3 rounded-xl border border-border/60 bg-card py-10" />}
          </section>

          <section>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><ListChecks className="h-4 w-4 text-primary" />运行事实</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border/60 bg-card p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Play className="h-3.5 w-3.5" />队列状态</p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center"><div><p className="text-lg font-bold text-blue-400">{project.generationQueue.running}</p><p className="text-[10px] text-muted-foreground">运行中</p></div><div><p className="text-lg font-bold text-foreground">{project.generationQueue.queued}</p><p className="text-[10px] text-muted-foreground">排队</p></div><div><p className="text-lg font-bold text-violet-300">{project.generationQueue.failed}</p><p className="text-[10px] text-muted-foreground">失败</p></div></div>
              </div>
              <div className="rounded-xl border border-border/60 bg-card p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Braces className="h-3.5 w-3.5" />状态机</p>
                <p className="mt-3 text-sm font-semibold text-foreground">{project.generationState?.activeStep ?? "暂无活动步骤"}</p>
                <p className="mt-1 text-xs text-muted-foreground">{project.generationState?.status ?? "未生成"} · 修复 {project.generationState?.repairAttemptCount ?? 0}/{project.generationState?.maxRepairAttempts ?? 0}</p>
              </div>
              <div className="rounded-xl border border-border/60 bg-card p-4">
                <p className="text-xs font-semibold text-muted-foreground">交付验证</p>
                <p className="mt-3 text-sm font-semibold text-foreground">契约 {traceStatusLabel[project.artifactContracts.status]} · 视觉 {traceStatusLabel[project.visualValidation.status]}</p>
                <p className="mt-1 text-xs text-muted-foreground">验证失败 {project.validation.failedChecks} · 警告 {project.validation.warningChecks}</p>
              </div>
              <div className="rounded-xl border border-border/60 bg-card p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><TerminalSquare className="h-3.5 w-3.5" />工具画像</p>
                <div className="mt-3 space-y-1.5">{project.topTools.slice(0, 4).map((tool) => <div key={tool.name} className="flex justify-between gap-3 text-xs"><span className="truncate text-muted-foreground">{tool.name}</span><span className="font-semibold text-foreground">×{tool.count}</span></div>)}{project.topTools.length === 0 && <p className="text-xs text-muted-foreground">暂无工具调用</p>}</div>
              </div>
            </div>
          </section>
        </div>
        <div className="border-t border-border/50 bg-card/80 p-4"><Button asChild className="w-full sm:w-auto"><Link href={`/${project.id}/chat`}>打开项目会话 <ArrowRight className="h-4 w-4" /></Link></Button></div>
      </SheetContent>
    </Sheet>
  );
}

export function OpsTraceView({ data }: { data: GenerationObservabilityDashboard }) {
  const [keyword, setKeyword] = useState("");
  const [filter, setFilter] = useState<TraceFilter>("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<GenerationTraceProject | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const filtered = useMemo(() => {
    const lower = keyword.trim().toLowerCase();
    return data.projects.filter((project) => {
      if (filter !== "all" && project.trace.status !== filter) return false;
      if (!lower) return true;
      return [project.id, project.name, project.description, project.selectedModel, project.preferredCli, project.latestRequest?.instruction, ...project.runPlan.symbols].filter(Boolean).join(" ").toLowerCase().includes(lower);
    });
  }, [data.projects, filter, keyword]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const projects = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const filters: Array<{ id: TraceFilter; label: string }> = [{ id: "all", label: "全部" }, { id: "error", label: "阻断" }, { id: "warning", label: "风险" }, { id: "pending", label: "运行中" }, { id: "success", label: "正常" }, { id: "unknown", label: "未知" }];
  const completionRate = data.summary.total ? Math.round((data.summary.healthy / data.summary.total) * 100) : 0;
  const pipeline = [
    { label: "请求", icon: Braces },
    { label: "规划", icon: ListChecks },
    { label: "数据", icon: Activity },
    { label: "工具", icon: TerminalSquare },
    { label: "验证", icon: Play },
    { label: "完成", icon: GitBranch },
  ];
  return (
    <div className="space-y-7 rounded-2xl border border-[#8f6a3d]/60 bg-[linear-gradient(145deg,#101a1f,#0b1419_58%,#171a15)] p-4 text-[#edf0f2] shadow-[inset_0_1px_0_rgba(226,180,95,.08),0_28px_80px_-40px_rgba(0,0,0,.9)] sm:p-6">
      <section className="overflow-hidden rounded-xl border border-[#3a4a53] bg-[#172329]">
        <div className="grid lg:grid-cols-[minmax(280px,.72fr)_minmax(0,1.28fr)]">
          <div className="relative border-b border-[#35454e] p-6 lg:border-b-0 lg:border-r"><span className="absolute left-0 top-8 h-14 w-1 rounded-r-full bg-[#b88942]" /><p className="text-[10px] font-bold tracking-[.18em] text-[#d6a85f]">GENERATION CONTROL</p><h2 className="mt-3 text-2xl font-semibold text-slate-100">生成链路控制台</h2><p className="mt-3 text-sm leading-6 text-slate-400">把请求、执行与验证串成可追踪的事实链，先看阶段，再定位异常项目。</p><div className="mt-5 flex items-end gap-3"><strong className="text-4xl font-semibold text-cyan-300">{completionRate}%</strong><span className="pb-1 text-xs text-slate-500">健康完成率</span></div></div>
          <div className="flex flex-col justify-center p-5 sm:p-6"><div className="relative grid grid-cols-3 gap-3 sm:grid-cols-6"><span className="absolute left-[8%] right-[8%] top-5 hidden h-px bg-[linear-gradient(90deg,#8f6a3d,#67e8f9,#8f6a3d)] opacity-55 sm:block" />{pipeline.map((stage, index) => <div key={stage.label} className="relative z-10 flex flex-col items-center text-center"><span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#8f6a3d] bg-[#202d33] text-[#d6a85f]"><stage.icon className="h-4 w-4" /></span><span className="mt-2 text-xs font-medium text-slate-200">{stage.label}</span><span className="mt-0.5 text-[9px] text-slate-600">0{index + 1}</span></div>)}</div></div>
        </div>
      </section>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <OpsMetricCard icon={<GitBranch className="h-4 w-4" />} label="纳入观测" value={data.summary.total} helper={`${data.summary.requests} 个请求 · ${data.summary.toolCalls} 次工具调用`} tone="primary" />
        <OpsMetricCard icon={<Play className="h-4 w-4" />} label="运行中" value={data.summary.running} helper="仍有 pending 阶段的项目" tone="blue" />
        <OpsMetricCard icon={<XCircle className="h-4 w-4" />} label="阻断 / 风险" value={`${data.summary.failed} / ${data.summary.warning}`} helper="优先检查最近失败链路" tone={data.summary.failed ? "red" : "amber"} />
        <OpsMetricCard icon={<Clock3 className="h-4 w-4" />} label="24 小时事件" value={data.summary.eventsLast24h} helper="最近生成链路动作" tone="emerald" />
      </section>
      <section className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#d8b276]" /><Input value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1); }} placeholder="搜索项目、标的、模型或请求内容" className="h-10 border-[#6f5736]/55 bg-[#111a1f] pl-9 text-slate-100 placeholder:text-slate-500" aria-label="搜索生成链路" /></div>
          <div className="flex flex-wrap gap-1.5">{filters.map((item) => <button key={item.id} type="button" onClick={() => { setFilter(item.id); setPage(1); }} className={cn("rounded-lg border px-3 py-2 text-xs font-semibold", filter === item.id ? "border-[#c99a58]/45 bg-[#c99a58]/10 text-[#edc47f]" : "border-[#3a4a53] bg-[#172329] text-slate-400")}>{item.label}</button>)}</div>
        </div>
        <p className="text-right text-xs text-muted-foreground">显示 {filtered.length}/{data.projects.length} 个项目</p>
      </section>
      {projects.length ? <div className="grid gap-4 lg:grid-cols-2">{projects.map((project) => <TraceCard key={project.id} project={project} onOpen={() => { setSelected(project); setDetailOpen(true); }} />)}</div> : <EmptyState icon={<GitBranch className="h-5 w-5" />} title="没有匹配的链路" description="调整关键词或状态筛选后再试。" className="rounded-xl border border-border/60 bg-card py-16" />}
      {pageCount > 1 && <div className="flex items-center justify-between rounded-xl border border-border/60 bg-card px-4 py-3 text-sm text-muted-foreground"><span>第 {safePage}/{pageCount} 页</span><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={safePage === 1}>上一页</Button><Button variant="outline" size="sm" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={safePage === pageCount}>下一页</Button></div></div>}
      <TraceDetail project={selected} open={detailOpen} onOpenChange={setDetailOpen} />
    </div>
  );
}
