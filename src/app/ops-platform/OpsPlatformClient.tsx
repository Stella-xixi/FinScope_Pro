"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Boxes,
  CheckCircle2,
  CircleAlert,
  CloudCog,
  Code2,
  Command,
  Database,
  ExternalLink,
  Gauge,
  GitBranch,
  HardDrive,
  Network,
  RefreshCcw,
  ScrollText,
  Search,
  ServerCog,
  Sparkles,
  Wrench,
} from "lucide-react";
import { subNavPanelId, subNavTabId, type SubNavItem } from "@/components/layout/SubNav";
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
import { cn } from "@/lib/utils";
import type { WorkspaceHealthDashboard, WorkspaceHealthItem } from "@/lib/quant/workspace-health";
import type { GenerationObservabilityDashboard } from "@/lib/quant/generation-observability";
import type { OpsCheck, OpsCheckStatus, OpsPlatformDashboard } from "@/lib/ops/ops-platform";
import type { ResolvedServiceCatalogEntry } from "@/lib/platform/service-catalog";
import {
  OPS_STATUS_LABEL,
  OpsMetricCard,
  OpsProgress,
  OpsSectionHeader,
  OpsStatusBadge,
  OpsStatusIcon,
} from "./OpsConsolePrimitives";
import { OpsWorkspacesView } from "./OpsWorkspacesView";
import { OpsTraceView } from "./OpsTraceView";
import { OpsLogsView } from "./OpsLogsView";
import { OpsWorkerRuntime } from "./OpsWorkerRuntime";

export type OpsView = "overview" | "services" | "workspaces" | "trace" | "logs";

type Props = {
  initialData: WorkspaceHealthDashboard;
  initialTraceData: GenerationObservabilityDashboard | null;
  initialOpsData: OpsPlatformDashboard;
  initialView?: OpsView;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

const EMPTY_TRACE_DATA: GenerationObservabilityDashboard = {
  generatedAt: "1970-01-01T00:00:00.000Z",
  projectsDir: "",
  summary: {
    total: 0,
    healthy: 0,
    warning: 0,
    failed: 0,
    running: 0,
    unknown: 0,
    eventsLast24h: 0,
    toolCalls: 0,
    requests: 0,
  },
  projects: [],
};

const VIEW_ITEMS: SubNavItem[] = [
  { id: "overview", label: "运行总览", icon: <Gauge className="h-4 w-4" /> },
  { id: "services", label: "服务治理", icon: <Network className="h-4 w-4" /> },
  { id: "workspaces", label: "工作空间", icon: <Boxes className="h-4 w-4" /> },
  { id: "trace", label: "生成链路", icon: <GitBranch className="h-4 w-4" /> },
  { id: "logs", label: "运行日志", icon: <ScrollText className="h-4 w-4" /> },
];

const OPS_VIEW_META: Record<OpsView, { english: string; description: string }> = {
  overview: { english: "OPERATIONS OVERVIEW", description: "汇总核心服务、执行池、工作空间与生成链路，快速识别真正影响运行的风险。" },
  services: { english: "SERVICE GOVERNANCE", description: "管理服务目录、依赖关系、运行底座与基础环境巡检。" },
  workspaces: { english: "WORKSPACE FLEET", description: "按交付质量和健康状态治理工作空间，聚焦当前活跃项目。" },
  trace: { english: "GENERATION TRACE", description: "从请求到产物追踪完整生成链路，定位失败阶段与修复动作。" },
  logs: { english: "RUNTIME LOGS", description: "聚合运行日志与故障现场，统一筛选时间、级别与组件来源。" },
};

const OPS_THEME = {
  "--background": "198 27% 9%",
  "--foreground": "200 14% 94%",
  "--card": "198 23% 14%",
  "--card-foreground": "200 14% 95%",
  "--popover": "198 24% 12%",
  "--popover-foreground": "200 14% 95%",
  "--primary": "37 58% 59%",
  "--primary-foreground": "34 30% 10%",
  "--secondary": "198 16% 20%",
  "--secondary-foreground": "200 14% 94%",
  "--muted": "198 14% 20%",
  "--muted-foreground": "200 9% 68%",
  "--accent": "190 58% 42%",
  "--accent-foreground": "190 50% 94%",
  "--border": "36 25% 36%",
  "--input": "36 22% 32%",
  "--ring": "37 58% 59%",
  "--shadow-color": "200 42% 3%",
} as CSSProperties;

function isOpsView(value: string | null): value is OpsView {
  return VIEW_ITEMS.some((item) => item.id === value);
}

function configurationStatus(service: ResolvedServiceCatalogEntry): OpsCheckStatus {
  if (!service.enabled || service.configurationStatus === "disabled") return "unknown";
  return service.configurationStatus;
}

function requirementLabel(service: ResolvedServiceCatalogEntry) {
  if (!service.enabled) return "已停用";
  return service.required ? "核心依赖" : "可降级";
}

function profileIcon(id: string) {
  if (id === "project") return <Boxes className="h-5 w-5" />;
  if (id === "strategy") return <Sparkles className="h-5 w-5" />;
  return <CloudCog className="h-5 w-5" />;
}

function RiskItem({ check }: { check: OpsCheck }) {
  return (
    <article className="rounded-xl border border-[#3a4a53] bg-[#202d33] p-4 transition-colors hover:border-[#8f6a3d]">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted"><OpsStatusIcon status={check.status} /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-bold text-foreground">{check.label}</h3><OpsStatusBadge status={check.status} /></div>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{check.summary}</p>
          {check.detail && <p className="mt-1 break-words text-xs leading-5 text-muted-foreground">{check.detail}</p>}
          {check.actions?.length ? <div className="mt-3 space-y-1.5">{check.actions.map((action) => <p key={action} className="flex items-start gap-2 text-xs text-foreground"><Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />{action}</p>)}</div> : null}
        </div>
      </div>
    </article>
  );
}

function ProfileCard({ profile }: { profile: OpsPlatformDashboard["healthProfiles"][number] }) {
  return (
    <article className="rounded-xl border border-[#3a4a53] bg-[#202d33] p-5 shadow-[0_18px_42px_-34px_rgba(0,0,0,.75)]">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{profileIcon(profile.id)}</span>
          <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-bold text-foreground">{profile.label}</h3><OpsStatusBadge status={profile.status} /></div><p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">{profile.summary}</p></div>
        </div>
        <p className="text-2xl font-black tabular-nums text-foreground">{profile.score}</p>
      </div>
      <div className="mt-5 space-y-4">
        {profile.factors.map((factor) => (
          <div key={factor.id}>
            <div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="truncate font-medium text-foreground">{factor.label} <span className="text-muted-foreground">· {factor.weight}%</span></span><span className="font-mono font-bold text-foreground">{factor.score}</span></div>
            <OpsProgress value={factor.score} status={factor.status} />
            <p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-muted-foreground">{factor.summary}</p>
          </div>
        ))}
      </div>
    </article>
  );
}

function WorkspaceSignal({ project, onOpenWorkspaces }: { project: WorkspaceHealthItem; onOpenWorkspaces: () => void }) {
  return (
    <button type="button" onClick={onOpenWorkspaces} className="group flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-muted/50">
      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-4 border-muted text-xs font-black tabular-nums", project.health.score >= 80 ? "text-cyan-300" : project.health.score >= 60 ? "text-amber-400" : "text-violet-300")}>{project.health.score}</span>
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-foreground">{project.name}</p><p className="mt-0.5 truncate text-xs text-muted-foreground">{project.deliverySegment.label} · {project.health.summary}</p></div>
      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
    </button>
  );
}

function OverviewView({
  ops,
  health,
  trace,
  onViewChange,
}: {
  ops: OpsPlatformDashboard;
  health: WorkspaceHealthDashboard;
  trace: GenerationObservabilityDashboard;
  onViewChange: (view: OpsView) => void;
}) {
  const delivery = health.delivery ?? { showcase: health.summary.healthy, atRisk: health.summary.warning + health.summary.unknown, needsRepair: health.summary.failed, archiveCandidates: 0, activeTotal: health.summary.total, activeAverageScore: health.summary.averageScore };
  const checks = [...ops.systemChecks, ...ops.capabilityChecks];
  const attention = checks.filter((check) => check.status === "failed" || check.status === "warning");
  const blocking = attention.filter((check) => check.status === "failed").length;
  const readableLogs = ops.logSources.filter((source) => source.exists).length;
  const activeEdges = ops.serviceDependencyEdges.filter((edge) => edge.active).length;
  const workspaceSignals = [...health.projects].filter((project) => project.deliverySegment.id !== "archive_candidate").sort((a, b) => a.health.score - b.health.score).slice(0, 4);
  const posture = blocking > 0 ? "存在阻断" : attention.length > 0 ? "可运行，需关注" : "运行稳定";

  return (
    <div className="space-y-8 text-[#edf0f2]">
      <section className="overflow-hidden rounded-[24px] border border-[#35454e] bg-[#172329] shadow-[0_24px_60px_-46px_rgba(0,0,0,.75)]">
        <div className="grid xl:grid-cols-[250px_minmax(0,.9fr)_minmax(420px,1.1fr)]">
          <div className="flex flex-col items-center justify-center border-b border-[#35454e] bg-[#131e23] p-7 xl:border-b-0 xl:border-r">
            <div className="relative flex h-36 w-36 items-center justify-center rounded-full" style={{ background: `conic-gradient(#67e8f9 ${ops.summary.score * 3.6}deg,#303d44 0deg)` }}>
              <div className="flex h-[116px] w-[116px] flex-col items-center justify-center rounded-full border border-[#3a4a53] bg-[#172329]"><strong className="text-4xl font-semibold tabular-nums text-cyan-300">{ops.summary.score}</strong><span className="mt-1 text-[10px] tracking-[.16em] text-slate-500">HEALTH SCORE</span></div>
            </div>
            <div className="mt-5"><OpsStatusBadge status={ops.summary.status} label={posture} /></div>
            <p className="mt-3 text-center text-xs leading-5 text-slate-400">{ops.summary.ok} 项正常 · {attention.length} 项待处理</p>
          </div>

          <div className="relative border-b border-[#35454e] p-6 sm:p-8 xl:border-b-0 xl:border-r">
            <span className="absolute left-0 top-9 h-16 w-1 rounded-r-full bg-[#b88942]" />
            <p className="text-[10px] font-bold tracking-[.18em] text-[#d6a85f]">OPERATIONS COMMAND</p>
            <h2 className="mt-4 text-2xl font-semibold leading-tight text-[#f4f6f7] sm:text-3xl">运行态势，一屏完成判断</h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-400">核心服务、交付质量、生成链路和日志现场统一归并。当前优先处理 {blocking} 个阻断项，再跟进 {attention.length - blocking} 个关注项。</p>
            <div className="mt-6 flex flex-wrap gap-2"><Button onClick={() => onViewChange(attention.length ? "services" : "workspaces")} className="bg-[#d39a45] text-[#21180d] hover:bg-[#e0aa59]">{attention.length ? "进入风险队列" : "查看工作空间"}<ArrowRight className="h-4 w-4" /></Button><Button variant="outline" onClick={() => onViewChange("trace")} className="border-[#5a646a] bg-[#30383d] text-slate-100 hover:bg-[#3a444a]">追踪生成链路</Button></div>
          </div>

          <div className="grid grid-cols-2 gap-px bg-[#35454e]">
            {[
              { label: "启用服务", value: `${ops.serviceCatalogValidation.enabledCount}/${ops.serviceCatalogValidation.serviceCount}`, helper: `${activeEdges} 条活动依赖`, icon: ServerCog, tone: "text-cyan-300" },
              { label: "待处理空间", value: delivery.atRisk + delivery.needsRepair, helper: `${delivery.showcase} 个可直接演示`, icon: Boxes, tone: "text-amber-300" },
              { label: "链路阻断", value: trace.summary.failed, helper: `${trace.summary.running} 个运行中`, icon: GitBranch, tone: "text-violet-300" },
              { label: "可读日志源", value: `${readableLogs}/${ops.logSources.length}`, helper: "自动降级到本地文件", icon: ScrollText, tone: "text-blue-300" },
            ].map((item, index) => <button key={item.label} type="button" onClick={() => onViewChange(index === 0 ? "services" : index === 1 ? "workspaces" : index === 2 ? "trace" : "logs")} className="group bg-[#202d33] p-5 text-left transition-colors hover:bg-[#26363d] sm:p-6"><div className="flex items-center justify-between"><span className="text-xs text-slate-400">0{index + 1} · {item.label}</span><item.icon className={cn("h-4 w-4", item.tone)} /></div><strong className={cn("mt-4 block text-3xl font-semibold tabular-nums", item.tone)}>{item.value}</strong><span className="mt-2 block text-[11px] text-slate-500">{item.helper}</span></button>)}
          </div>
        </div>

        <div className="grid border-t border-[#35454e] bg-[#131e23] sm:grid-cols-4">
          {[
            { view: "services" as const, label: "服务治理", helper: "目录与依赖", icon: Network },
            { view: "workspaces" as const, label: "工作空间", helper: "交付与验证", icon: Boxes },
            { view: "trace" as const, label: "生成链路", helper: "阶段与修复", icon: GitBranch },
            { view: "logs" as const, label: "运行日志", helper: "现场与来源", icon: ScrollText },
          ].map((item) => <button key={item.view} type="button" onClick={() => onViewChange(item.view)} className="flex items-center justify-between gap-3 border-b border-[#35454e] px-5 py-4 text-left transition-colors hover:bg-white/[.05] sm:border-b-0 sm:border-r last:sm:border-r-0"><span><span className="block text-sm font-semibold text-slate-100">{item.label}</span><span className="mt-1 block text-[10px] text-slate-500">{item.helper}</span></span><item.icon className="h-4 w-4 text-[#d6a85f]" /></button>)}
        </div>
      </section>

      <OpsWorkerRuntime data={ops.agentWorkers} />

      <section className="space-y-4">
        <OpsSectionHeader eyebrow="HEALTH MODEL" title="三层健康模型" description="项目交付、运行底座和策略研究分别计分，避免某一层的历史问题把整个系统误判为不可用。" />
        <div className="grid gap-4 xl:grid-cols-3">{ops.healthProfiles.map((profile) => <ProfileCard key={profile.id} profile={profile} />)}</div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
        <div className="space-y-4">
          <OpsSectionHeader eyebrow="ATTENTION QUEUE" title="需要关注的运行项" description="仅展示 warning 与 failed，并直接给出下一步动作。" action={<Button variant="outline" size="sm" onClick={() => onViewChange("services")}>完整巡检 <ArrowRight className="h-3.5 w-3.5" /></Button>} />
          {attention.length ? <div className="grid gap-3 md:grid-cols-2">{attention.slice(0, 6).map((check) => <RiskItem key={check.id} check={check} />)}</div> : <div className="rounded-xl border border-cyan-400/25 bg-cyan-400/10 p-6"><div className="flex items-start gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 text-cyan-300" /><div><h3 className="font-bold text-foreground">没有待处理的运行项</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">所有核心巡检均正常，可继续关注工作空间交付和生成链路。</p></div></div></div>}
        </div>
        <div className="space-y-4">
          <OpsSectionHeader eyebrow="DELIVERY SIGNALS" title="工作空间信号" description="优先展示活跃工作空间中评分最低的项目。" />
          <div className="overflow-hidden rounded-xl border border-border/60 bg-card p-2 shadow-[0_18px_42px_-34px_hsl(var(--shadow-color)/0.55)]">
            {workspaceSignals.length ? workspaceSignals.map((project) => <WorkspaceSignal key={project.id} project={project} onOpenWorkspaces={() => onViewChange("workspaces")} />) : <EmptyState title="暂无活跃工作空间" description="从首页创建任务后，这里会显示交付信号。" className="border-0 py-12" />}
          </div>
        </div>
      </section>
    </div>
  );
}

function ServiceCard({ service, onOpen }: { service: ResolvedServiceCatalogEntry; onOpen: () => void }) {
  const status = configurationStatus(service);
  return (
    <button type="button" onClick={onOpen} className="group flex min-h-[250px] flex-col rounded-xl border border-[#3a4a53] bg-[linear-gradient(145deg,#202d33,#172329)] p-5 text-left shadow-[0_18px_42px_-34px_rgba(0,0,0,.75)] transition-all hover:-translate-y-0.5 hover:border-[#b88942]/70">
      <div className="flex items-start justify-between gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">{service.kind === "database" || service.kind === "analytics" ? <Database className="h-5 w-5" /> : service.kind === "observability" ? <Activity className="h-5 w-5" /> : <ServerCog className="h-5 w-5" />}</span><OpsStatusBadge status={status} label={!service.enabled ? "已停用" : status === "ok" ? "配置正常" : OPS_STATUS_LABEL[status]} /></div>
      <div className="mt-4 flex flex-wrap items-center gap-2"><h3 className="text-base font-bold text-foreground group-hover:text-primary">{service.name}</h3><Badge variant="outline" className="text-[10px] text-muted-foreground">{requirementLabel(service)}</Badge></div>
      <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{service.summary}</p>
      <div className="mt-4 flex flex-wrap gap-1.5"><Badge variant="outline" className="bg-background/60 text-[10px] text-muted-foreground">{service.runtime}</Badge><Badge variant="outline" className="bg-background/60 text-[10px] text-muted-foreground">{service.domain}</Badge><Badge variant="outline" className="bg-background/60 text-[10px] text-muted-foreground">{service.owner}</Badge></div>
      <div className="mt-auto border-t border-border/40 pt-4"><p className="truncate font-mono text-[11px] text-muted-foreground">{service.endpoint ?? "endpoint 未配置"}</p><div className="mt-2 flex items-center justify-between text-xs text-muted-foreground"><span>{service.dependencies.length} 个上游依赖</span><span className="inline-flex items-center gap-1 font-semibold text-primary">查看契约 <ArrowRight className="h-3.5 w-3.5" /></span></div></div>
    </button>
  );
}

function ServiceDetail({ service, open, onOpenChange }: { service: ResolvedServiceCatalogEntry | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  if (!service) return null;
  const status = configurationStatus(service);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-[min(680px,calc(100vw-16px))] max-w-none flex-col gap-0 overflow-hidden border-l border-border bg-background p-0 sm:max-w-none">
        <SheetHeader className="border-b border-border/50 bg-card/80 px-5 py-5 text-left"><div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ServerCog className="h-5 w-5" /></span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><SheetTitle className="text-lg">{service.name}</SheetTitle><OpsStatusBadge status={status} label={status === "ok" ? "配置正常" : OPS_STATUS_LABEL[status]} /></div><SheetDescription className="mt-1 leading-5">{service.summary}</SheetDescription></div></div></SheetHeader>
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["运行时", service.runtime], ["类型", service.kind], ["生命周期", service.lifecycle], ["依赖级别", requirementLabel(service)]].map(([label, value]) => <div key={label} className="rounded-lg border border-border/60 bg-card p-3"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 truncate text-sm font-semibold text-foreground">{value}</p></div>)}</section>
          <section><h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><Network className="h-4 w-4 text-primary" />连接与依赖</h3><div className="mt-3 space-y-2 rounded-xl border border-border/60 bg-card p-4"><div><p className="text-[10px] text-muted-foreground">Endpoint</p><p className="mt-1 break-all font-mono text-xs text-foreground">{service.endpoint ?? "未配置"}</p></div><div><p className="text-[10px] text-muted-foreground">Health URL</p><p className="mt-1 break-all font-mono text-xs text-foreground">{service.healthUrl ?? "未登记"}</p></div><div><p className="text-[10px] text-muted-foreground">上游依赖</p><div className="mt-2 flex flex-wrap gap-1.5">{service.dependencies.length ? service.dependencies.map((dependency) => <Badge key={dependency} variant="outline">{dependency}</Badge>) : <span className="text-xs text-muted-foreground">无</span>}</div></div></div></section>
          <section><h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><Command className="h-4 w-4 text-primary" />运维命令</h3><div className="mt-3 space-y-2">{Object.entries(service.commands).map(([name, command]) => <div key={name} className="rounded-lg border border-border/60 bg-card px-3 py-3"><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{name}</p><code className="mt-1 block break-all text-xs text-foreground">{command}</code></div>)}</div></section>
          <section><h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><Code2 className="h-4 w-4 text-primary" />能力与归属</h3><div className="mt-3 rounded-xl border border-border/60 bg-card p-4"><p className="text-xs text-muted-foreground">{service.owner} · {service.domain}</p><div className="mt-3 flex flex-wrap gap-1.5">{service.capabilities.map((capability) => <Badge key={capability} variant="outline">{capability}</Badge>)}</div></div></section>
          {service.issues.length > 0 && <section className="rounded-xl border border-violet-400/30 bg-violet-400/10 p-4"><h3 className="flex items-center gap-2 text-sm font-semibold text-violet-300"><CircleAlert className="h-4 w-4" />配置问题</h3><div className="mt-2 space-y-1">{service.issues.map((issue) => <p key={issue} className="text-xs leading-5 text-foreground">• {issue}</p>)}</div></section>}
        </div>
        {service.endpointProtocol === "http" && service.endpoint && <div className="border-t border-border/50 bg-card/80 p-4"><Button variant="outline" asChild><a href={service.endpoint} target="_blank" rel="noreferrer">打开服务地址 <ExternalLink className="h-4 w-4" /></a></Button></div>}
      </SheetContent>
    </Sheet>
  );
}

function CheckGroup({ title, description, checks }: { title: string; description: string; checks: OpsCheck[] }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#3a4a53] bg-[#172329] shadow-[0_18px_42px_-34px_rgba(0,0,0,.75)]">
      <div className="border-b border-border/50 px-4 py-4"><h3 className="text-sm font-bold text-foreground">{title}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p></div>
      <div className="divide-y divide-border/40">{checks.map((check) => <div key={check.id} className="px-4 py-4"><div className="flex flex-wrap items-center gap-2"><OpsStatusIcon status={check.status} /><p className="text-sm font-semibold text-foreground">{check.label}</p><OpsStatusBadge status={check.status} /></div><p className="mt-2 text-sm leading-6 text-muted-foreground">{check.summary}</p>{check.detail && <p className="mt-1 break-words text-xs leading-5 text-muted-foreground">{check.detail}</p>}{check.actions?.map((action) => <p key={action} className="mt-2 flex items-start gap-2 text-xs text-primary"><Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0" />{action}</p>)}</div>)}</div>
    </section>
  );
}

function ServicesView({ data }: { data: OpsPlatformDashboard }) {
  const [keyword, setKeyword] = useState("");
  const [runtime, setRuntime] = useState("all");
  const [selected, setSelected] = useState<ResolvedServiceCatalogEntry | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const runtimes = ["all", ...Array.from(new Set(data.serviceCatalog.map((service) => service.runtime)))];
  const filtered = useMemo(() => {
    const lower = keyword.trim().toLowerCase();
    return data.serviceCatalog.filter((service) => {
      if (runtime !== "all" && service.runtime !== runtime) return false;
      if (!lower) return true;
      return [service.id, service.name, service.summary, service.runtime, service.kind, service.domain, service.owner, service.endpoint, ...service.capabilities].filter(Boolean).join(" ").toLowerCase().includes(lower);
    });
  }, [data.serviceCatalog, keyword, runtime]);
  const infrastructure = data.infrastructure;
  return (
    <div className="space-y-8 rounded-2xl border border-[#8f6a3d]/60 bg-[linear-gradient(145deg,#101a1f,#0b1419_58%,#171a15)] p-4 text-[#edf0f2] shadow-[inset_0_1px_0_rgba(226,180,95,.08),0_28px_80px_-40px_rgba(0,0,0,.9)] sm:p-6">
      <OpsSectionHeader eyebrow="SERVICE GOVERNANCE" title="服务目录与运行底座" description="统一维护服务边界、依赖级别、端点、启动命令与降级契约；配置状态和真实运行探测分开表达。" />
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <OpsMetricCard icon={<Network className="h-4 w-4" />} label="服务目录" value={`${data.serviceCatalogValidation.enabledCount}/${data.serviceCatalogValidation.serviceCount}`} helper={`${data.serviceCatalogValidation.requiredCount} 个核心依赖`} tone={data.serviceCatalogValidation.ok ? "emerald" : "red"} />
        <OpsMetricCard icon={<Database className="h-4 w-4" />} label="事实数据库" value={infrastructure.connected ? "已连接" : "未连接"} helper={infrastructure.timescale.enabled ? `TimescaleDB ${infrastructure.timescale.version}` : "TimescaleDB 未启用"} tone={infrastructure.connected ? "emerald" : "red"} />
        <OpsMetricCard icon={<HardDrive className="h-4 w-4" />} label="量化表" value={infrastructure.quantSchema.tables.length} helper="quant schema 可用表" tone={infrastructure.quantSchema.tables.length >= 4 ? "blue" : "amber"} />
        <OpsMetricCard icon={<ServerCog className="h-4 w-4" />} label="数据库容器" value={infrastructure.docker.running ? "运行中" : "未运行"} helper={infrastructure.docker.service?.status ?? infrastructure.docker.error ?? "未发现容器"} tone={infrastructure.docker.running ? "emerald" : "amber"} />
      </section>

      {data.infrastructureError && <div role="alert" className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-500">{data.infrastructureError}</div>}

      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center"><div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#d8b276]" /><Input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索服务、运行时、能力或端点" className="h-10 border-[#6f5736]/55 bg-[#111a1f] pl-9 text-slate-100 placeholder:text-slate-500" aria-label="搜索服务" /></div><div className="flex flex-wrap gap-1.5">{runtimes.map((item) => <button key={item} type="button" onClick={() => setRuntime(item)} className={cn("rounded-lg border px-3 py-2 text-xs font-semibold", runtime === item ? "border-[#c99a58]/45 bg-[#c99a58]/10 text-[#edc47f]" : "border-[#3a4a53] bg-[#172329] text-slate-400")}>{item === "all" ? "全部运行时" : item}</button>)}</div></div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{filtered.map((service) => <ServiceCard key={service.id} service={service} onOpen={() => { setSelected(service); setDetailOpen(true); }} />)}</div>
        {!filtered.length && <EmptyState title="没有匹配的服务" description="调整搜索关键词或运行时筛选。" className="rounded-xl border border-border/60 bg-card py-14" />}
      </section>

      <section className="space-y-4">
        <OpsSectionHeader eyebrow="DEPENDENCY GRAPH" title="活动依赖关系" description="展示当前启用服务之间的真实依赖，停用服务的边不会被计入运行风险。" action={<OpsStatusBadge status={data.serviceCatalogValidation.ok ? "ok" : "failed"} label={`${data.serviceDependencyEdges.filter((edge) => edge.active).length}/${data.serviceDependencyEdges.length} 条活动依赖`} />} />
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">{data.serviceDependencyEdges.map((edge) => <div key={`${edge.from}-${edge.to}`} className={cn("flex items-center gap-3 rounded-xl border px-4 py-3", edge.active ? "border-[#3a4a53] bg-[#172329]" : "border-[#35454e] bg-[#131e23] opacity-60")}><span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">{edge.fromName}</span><ArrowRight className="h-4 w-4 shrink-0 text-cyan-300" /><span className="min-w-0 flex-1 truncate text-right text-sm font-semibold text-foreground">{edge.toName}</span></div>)}</div>
      </section>

      <section className="grid gap-5 xl:grid-cols-2"><CheckGroup title="基础环境巡检" description="运行时、工具链、存储、数据库与外部服务探测。" checks={data.systemChecks} /><CheckGroup title="平台能力巡检" description="能力目录、Skills、数据源、量化表与日志入口。" checks={data.capabilityChecks} /></section>

      <section className="rounded-xl border border-[#8f6a3d]/60 bg-[#172329] p-5"><h3 className="flex items-center gap-2 text-sm font-bold text-foreground"><Command className="h-4 w-4 text-[#d6a85f]" />数据库常用命令</h3><div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{Object.entries(infrastructure.commands).map(([name, command]) => <div key={name} className="rounded-lg border border-[#3a4a53] bg-[#131e23] px-3 py-3"><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{name}</p><code className="mt-1 block break-all text-xs text-foreground">{command}</code></div>)}</div></section>
      <ServiceDetail service={selected} open={detailOpen} onOpenChange={setDetailOpen} />
    </div>
  );
}

export default function OpsPlatformClient({ initialData, initialTraceData, initialOpsData, initialView = "overview" }: Props) {
  const [view, setView] = useState<OpsView>(initialView);
  const [healthData, setHealthData] = useState(initialData);
  const [traceData, setTraceData] = useState(initialTraceData ?? EMPTY_TRACE_DATA);
  const [opsData, setOpsData] = useState(initialOpsData);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingTrace, setIsLoadingTrace] = useState(false);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [traceSummaryLoaded, setTraceSummaryLoaded] = useState(Boolean(initialTraceData));
  const [traceDetailLoaded, setTraceDetailLoaded] = useState(initialView === "trace" && Boolean(initialTraceData));
  const [logsLoaded, setLogsLoaded] = useState(initialView === "logs");
  const [validatingId, setValidatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const updateUrl = useCallback((nextView: OpsView) => {
    const url = new URL(window.location.href);
    if (nextView === "overview") url.searchParams.delete("view");
    else url.searchParams.set("view", nextView);
    window.history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  const changeView = useCallback((nextView: OpsView) => {
    setView(nextView);
    updateUrl(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [updateUrl]);

  useEffect(() => {
    const applyLocation = () => {
      const requested = new URL(window.location.href).searchParams.get("view");
      if (isOpsView(requested)) setView(requested);
      else if (requested === "health") setView("workspaces");
      else if (requested === "system" || requested === "docker") setView("services");
      else setView("overview");
    };
    applyLocation();
    window.addEventListener("popstate", applyLocation);
    return () => window.removeEventListener("popstate", applyLocation);
  }, []);

  useEffect(() => {
    const needsTraceDetails = view === "trace" && !traceDetailLoaded;
    const needsTraceSummary = view === "overview" && !traceSummaryLoaded;
    if (!needsTraceDetails && !needsTraceSummary) return;
    let cancelled = false;
    setIsLoadingTrace(true);
    fetch(`${API_BASE}/api/workspaces/trace${needsTraceDetails ? "?events=120" : "?summary=1"}`, { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error ?? "加载生成链路失败");
        if (cancelled) return;
        setTraceData(payload.data);
        setTraceSummaryLoaded(true);
        if (needsTraceDetails) setTraceDetailLoaded(true);
      })
      .catch((error) => {
        if (!cancelled) setFeedback({ type: "error", message: error instanceof Error ? error.message : String(error) });
      })
      .finally(() => {
        if (!cancelled) setIsLoadingTrace(false);
      });
    return () => { cancelled = true; };
  }, [traceDetailLoaded, traceSummaryLoaded, view]);

  useEffect(() => {
    if (view !== "logs" || logsLoaded) return;
    let cancelled = false;
    setIsLoadingLogs(true);
    fetch(`${API_BASE}/api/ops/platform?includeLogs=1`, { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error ?? "加载运行日志失败");
        if (cancelled) return;
        setOpsData(payload.data);
        setLogsLoaded(true);
      })
      .catch((error) => {
        if (!cancelled) setFeedback({ type: "error", message: error instanceof Error ? error.message : String(error) });
      })
      .finally(() => {
        if (!cancelled) setIsLoadingLogs(false);
      });
    return () => { cancelled = true; };
  }, [logsLoaded, view]);

  const refresh = async () => {
    setIsRefreshing(true);
    setFeedback(null);
    try {
      const [healthResponse, traceResponse, opsResponse] = await Promise.all([
        fetch(`${API_BASE}/api/workspaces/health`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/workspaces/trace${view === "trace" ? "?events=120" : "?summary=1"}`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/ops/platform${view === "logs" ? "?includeLogs=1" : ""}`, { cache: "no-store" }),
      ]);
      const [healthPayload, tracePayload, opsPayload] = await Promise.all([healthResponse.json(), traceResponse.json(), opsResponse.json()]);
      if (!healthResponse.ok || !healthPayload.success) throw new Error(healthPayload.error ?? "刷新工作空间失败");
      if (!traceResponse.ok || !tracePayload.success) throw new Error(tracePayload.error ?? "刷新生成链路失败");
      if (!opsResponse.ok || !opsPayload.success) throw new Error(opsPayload.error ?? "刷新运行状态失败");
      setHealthData(healthPayload.data);
      setTraceData(tracePayload.data);
      setOpsData(opsPayload.data);
      setTraceSummaryLoaded(true);
      setTraceDetailLoaded(view === "trace");
      setLogsLoaded(view === "logs");
      setFeedback({ type: "success", message: "运行状态已刷新" });
    } catch (error) {
      setFeedback({ type: "error", message: error instanceof Error ? error.message : String(error) });
    } finally {
      setIsRefreshing(false);
    }
  };

  const validateProject = async (projectId: string) => {
    setValidatingId(projectId);
    setFeedback(null);
    try {
      const response = await fetch(`${API_BASE}/api/projects/${projectId}/quant/validation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Validation must never mint a synthetic generation identity. The
        // server binds this audit to the current generation when one exists.
        body: JSON.stringify({}),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message ?? "验证失败");
      setFeedback({ type: payload.data?.passed ? "success" : "error", message: payload.data?.passed ? "工作空间验证通过" : "验证未通过，修复计划已更新" });
      await refresh();
    } catch (error) {
      setFeedback({ type: "error", message: error instanceof Error ? error.message : String(error) });
    } finally {
      setValidatingId(null);
    }
  };

  const generatedAt = view === "trace" && traceSummaryLoaded ? traceData.generatedAt : view === "workspaces" ? healthData.generatedAt : opsData.generatedAt;
  const activeItem = VIEW_ITEMS.find((item) => item.id === view) ?? VIEW_ITEMS[0];
  const viewMeta = OPS_VIEW_META[view];
  return (
    <div className="dark platform-shell min-h-dvh bg-[#080f13]" style={OPS_THEME}>
      <div className="flex min-h-dvh w-full bg-[#080f13] text-slate-100">
        <aside className="sticky top-0 hidden h-dvh w-[238px] shrink-0 self-start flex-col border-r border-[#a77c42]/65 bg-[linear-gradient(135deg,#624522_0%,#4a341f_55%,#352719_100%)] px-4 py-6 shadow-[16px_0_40px_-28px_rgba(219,162,79,.45)] lg:flex">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[115px] h-px bg-[#d2a45f]/70" />
          <div className="px-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#efd3a3]/45 bg-[#f0c985]/15 text-xl font-black text-[#ffe5b1]">F</span>
              <div><p className="text-lg font-semibold text-[#fff0cf]">FinScope Pro</p><p className="text-[11px] text-[#dbc39c]">运行治理中心</p></div>
            </div>
          </div>
          <p className="mb-3 mt-16 px-3 text-xs tracking-[.14em] text-[#d8ad6e]">平台运行</p>
          <nav aria-label="平台运行功能" className="space-y-2">
            {VIEW_ITEMS.slice(0, 2).map((item) => <button key={item.id} type="button" onClick={() => changeView(item.id as OpsView)} className={cn("flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition-all", view === item.id ? "border-[#d5a45d]/70 bg-[#b77b35]/20 text-[#ffe1a5] shadow-[inset_0_0_18px_rgba(239,185,100,.12)]" : "border-transparent text-[#ead7b7] hover:bg-white/[.04]")}><span className="[&>svg]:h-5 [&>svg]:w-5">{item.icon}</span><span className="font-medium">{item.label}</span></button>)}
          </nav>
          <p className="mb-3 mt-8 px-3 text-xs tracking-[.14em] text-[#d8ad6e]">交付与观测</p>
          <nav aria-label="交付与观测功能" className="space-y-2">
            {VIEW_ITEMS.slice(2).map((item) => <button key={item.id} type="button" onClick={() => changeView(item.id as OpsView)} className={cn("flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition-all", view === item.id ? "border-[#d5a45d]/70 bg-[#b77b35]/20 text-[#ffe1a5] shadow-[inset_0_0_18px_rgba(239,185,100,.12)]" : "border-transparent text-[#ead7b7] hover:bg-white/[.04]")}><span className="[&>svg]:h-5 [&>svg]:w-5">{item.icon}</span><span className="font-medium">{item.label}</span></button>)}
          </nav>
          <div className="mt-auto space-y-3 pt-6">
            <div className="rounded-xl border border-[#b78b4f]/35 bg-black/10 px-4 py-3 text-xs text-[#d8c3a1]"><span className="text-[#f1cf91]">{opsData.summary.score}</span> 综合健康 · {opsData.summary.ok} 项正常</div>
            <Link href="/" className="flex items-center justify-center gap-2 rounded-xl border border-[#d7aa64]/75 bg-[#8d602e]/45 px-4 py-3 text-sm font-medium text-[#fff0cf] transition-colors hover:bg-[#a87332]/60"><ArrowLeft className="h-4 w-4" />返回上级页面</Link>
          </div>
        </aside>

        <section className={cn("min-w-0 flex-1", view === "overview" ? "bg-[#111b20]" : "bg-[#272d31]")}>
          <header className="sticky top-0 z-20 border-b border-[#d2a45f]/70 bg-[linear-gradient(135deg,#624522_0%,#4a341f_55%,#352719_100%)] px-4 py-4 shadow-[0_12px_32px_-24px_rgba(218,165,86,.8)] backdrop-blur-xl sm:px-6 lg:h-[116px] lg:px-8">
            <div className="relative overflow-hidden rounded-xl border border-[#d3a65f]/75 bg-[linear-gradient(110deg,rgba(133,91,42,.72),rgba(86,61,34,.68))] px-5 py-3 shadow-[inset_0_1px_0_rgba(255,231,183,.12),0_14px_36px_-28px_rgba(0,0,0,.95)]">
              <div className="pointer-events-none absolute inset-y-0 right-[12%] w-1/2 opacity-25 [background-image:repeating-radial-gradient(ellipse_at_center,transparent_0,transparent_12px,rgba(28,160,224,.3)_13px,transparent_14px)]" />
              <div className="relative flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4"><span className="text-[#ffe0a5] lg:hidden [&>svg]:h-5 [&>svg]:w-5">{activeItem.icon}</span><div className="min-w-0"><div className="flex items-center gap-4"><h1 className="truncate text-xl font-semibold text-white sm:text-2xl">{activeItem.label}</h1><span className="hidden h-6 w-px bg-[#e0ba7c]/60 sm:block" /><span className="hidden text-xs tracking-wide text-[#ead5b0] sm:block">{viewMeta.english}</span></div><p className="mt-1 hidden max-w-3xl truncate text-xs text-[#e9d7b9] md:block">{viewMeta.description}</p></div></div>
                <div className="flex shrink-0 items-center gap-3"><span className="hidden text-xs text-[#ead5b0] xl:inline">数据更新时间：{formatDate(generatedAt)}</span><Badge variant="outline" className="hidden border-[#e1b66e]/55 bg-black/10 text-[#ffe0a5] sm:inline-flex">健康 {opsData.summary.score}</Badge><Button aria-label="刷新运行状态" title="刷新运行状态" variant="outline" size="icon" onClick={refresh} disabled={isRefreshing} className="h-9 w-9 border-[#e1b66e]/65 bg-black/10 text-[#ffe0a5] hover:bg-black/20"><RefreshCcw className={cn("h-4 w-4", isRefreshing && "animate-spin")} /></Button></div>
              </div>
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto lg:hidden">{VIEW_ITEMS.map((item) => <button key={item.id} type="button" onClick={() => changeView(item.id as OpsView)} className={cn("shrink-0 rounded-lg border px-3 py-2 text-xs", view === item.id ? "border-[#c89550]/60 bg-[#b77b35]/15 text-[#f4cf91]" : "border-slate-700/60 text-slate-400")}>{item.label}</button>)}</div>
          </header>

          <main id={subNavPanelId(view)} role="tabpanel" aria-labelledby={subNavTabId(view)} tabIndex={0} className="platform-content mx-auto max-w-[1480px] space-y-6 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
        {feedback && <div role="status" className={cn("rounded-xl border px-4 py-3 text-sm", feedback.type === "success" ? "border-cyan-400/30 bg-cyan-400/10 text-cyan-300" : "border-violet-400/30 bg-violet-400/10 text-violet-300")}>{feedback.message}</div>}
        {view === "overview" && <OverviewView ops={opsData} health={healthData} trace={traceData} onViewChange={changeView} />}
        {view === "services" && <ServicesView data={opsData} />}
        {view === "workspaces" && <OpsWorkspacesView data={healthData} validatingId={validatingId} onValidate={validateProject} />}
        {view === "trace" && (isLoadingTrace && !traceDetailLoaded
          ? <EmptyState title="正在加载生成链路" description="按需读取完整事件、验证与修复记录…" className="rounded-xl border border-border/60 bg-card py-14" />
          : <OpsTraceView data={traceData} />)}
        {view === "logs" && (isLoadingLogs && !logsLoaded
          ? <EmptyState title="正在加载运行日志" description="按需读取并解析最近的日志现场…" className="rounded-xl border border-border/60 bg-card py-14" />
          : <OpsLogsView data={opsData} />)}
          </main>
        </section>
      </div>
    </div>
  );
}
