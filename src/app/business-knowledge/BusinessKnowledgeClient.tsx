"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Boxes,
  BriefcaseBusiness,
  CheckCircle2,
  CircleAlert,
  Compass,
  Database,
  Download,
  FileCheck2,
  Layers3,
  LibraryBig,
  LineChart,
  Plus,
  RefreshCcw,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Workflow,
  Zap,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { SubNav, subNavPanelId, subNavTabId, type SubNavItem } from "@/components/layout/SubNav";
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
import type {
  CapabilityCenterData,
  CapabilityCenterDataProvider,
  CapabilityCenterItem,
} from "@/lib/quant/capability-center";
import { cn } from "@/lib/utils";

type Props = { initialData: CapabilityCenterData };
type ViewId = "overview" | "capabilities" | "knowledge" | "resources";
type StatusFilter = "all" | "ready" | "planned" | "attention";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

const VIEW_ITEMS: SubNavItem[] = [
  { id: "overview", label: "业务总览", icon: <Compass className="h-4 w-4" /> },
  { id: "capabilities", label: "能力目录", icon: <BriefcaseBusiness className="h-4 w-4" /> },
  { id: "knowledge", label: "业务知识", icon: <BookOpenCheck className="h-4 w-4" /> },
  { id: "resources", label: "支撑资源", icon: <Workflow className="h-4 w-4" /> },
];

const CAPABILITY_ICONS: Record<string, typeof Activity> = {
  stock_diagnosis: Activity,
  technical_analysis: TrendingUp,
  fundamental_analysis: BarChart3,
  asset_comparison: Boxes,
  sector_rotation: LineChart,
  strategy_research: Sparkles,
  backtest_review: Target,
  portfolio_risk: ShieldCheck,
};

const GROUP_ICONS: Record<string, typeof Activity> = {
  core_analysis: Activity,
  market_research: LineChart,
  strategy_risk: ShieldCheck,
};

const CATEGORY_LABELS: Record<string, string> = {
  "market-data": "行情与价格",
  symbol: "标的识别",
  indicator: "指标计算",
  backtest: "回测引擎",
  fundamental: "基本面数据",
  event: "公告与事件",
  "index-etf": "指数与 ETF",
  ingestion: "数据采集",
  "research-config": "研究配置",
  "fallback-provider": "容灾数据源",
  "candidate-provider": "候选数据源",
  "enrichment-provider": "数据增强",
  "planned-provider": "计划接入",
  "licensed-provider": "授权数据源",
};

function isViewId(value: string | null): value is ViewId {
  return VIEW_ITEMS.some((item) => item.id === value);
}

function readinessLabel(status: CapabilityCenterItem["readiness"]["status"]) {
  if (status === "ready") return "可直接使用";
  if (status === "warning") return "需关注";
  if (status === "blocked") return "存在阻断";
  return "规划中";
}

function readinessClass(status: CapabilityCenterItem["readiness"]["status"]) {
  if (status === "ready") return "border-emerald-500/25 bg-emerald-500/10 text-emerald-500";
  if (status === "warning") return "border-amber-500/25 bg-amber-500/10 text-amber-500";
  if (status === "blocked") return "border-red-500/25 bg-red-500/10 text-red-500";
  return "border-blue-500/25 bg-blue-500/10 text-blue-500";
}

function providerLabel(status: string) {
  if (status === "available") return "可用";
  if (status === "degraded") return "降级";
  if (status === "planned") return "计划接入";
  return status;
}

function providerClass(status: string) {
  if (status === "available") return "border-emerald-500/25 bg-emerald-500/10 text-emerald-500";
  if (status === "degraded") return "border-amber-500/25 bg-amber-500/10 text-amber-500";
  return "border-border bg-muted/40 text-muted-foreground";
}

function MetricCard({ icon, label, value, helper, tone = "primary" }: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  helper: string;
  tone?: "primary" | "emerald" | "amber" | "blue";
}) {
  const toneClass = {
    primary: "bg-primary/10 text-primary",
    emerald: "bg-emerald-500/10 text-emerald-500",
    amber: "bg-amber-500/10 text-amber-500",
    blue: "bg-blue-500/10 text-blue-500",
  }[tone];

  return (
    <div className="rounded-xl border border-border/60 bg-card/85 px-4 py-4 shadow-[0_16px_38px_-32px_hsl(var(--shadow-color)/0.55)] sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl">{value}</p>
          <p className="mt-1 truncate text-[11px] text-muted-foreground">{helper}</p>
        </div>
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", toneClass)}>{icon}</span>
      </div>
    </div>
  );
}

function SectionHeader({ eyebrow, title, description, action }: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-[10px] font-bold tracking-[0.16em] text-primary">{eyebrow}</p>
        <h2 className="mt-1.5 text-xl font-bold tracking-tight text-foreground">{title}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

function CapabilityCard({ capability, groupName, onOpen }: {
  capability: CapabilityCenterItem;
  groupName: string;
  onOpen: () => void;
}) {
  const Icon = CAPABILITY_ICONS[capability.id] ?? Sparkles;
  const theme = {
    core_analysis: {
      accent: "bg-blue-400",
      border: "border-blue-400/25 hover:border-blue-400/55",
      icon: "border-blue-400/25 bg-blue-500/12 text-blue-300",
      label: "text-blue-300",
      progress: "bg-blue-400",
      action: "border-blue-400/25 text-blue-300 group-hover:bg-blue-400/10",
    },
    market_research: {
      accent: "bg-cyan-400",
      border: "border-cyan-400/25 hover:border-cyan-400/55",
      icon: "border-cyan-400/25 bg-cyan-500/12 text-cyan-300",
      label: "text-cyan-300",
      progress: "bg-cyan-400",
      action: "border-cyan-400/25 text-cyan-300 group-hover:bg-cyan-400/10",
    },
    strategy_risk: {
      accent: "bg-violet-400",
      border: "border-violet-400/25 hover:border-violet-400/55",
      icon: "border-violet-400/25 bg-violet-500/12 text-violet-300",
      label: "text-violet-300",
      progress: "bg-violet-400",
      action: "border-violet-400/25 text-violet-300 group-hover:bg-violet-400/10",
    },
  }[capability.groupId] ?? {
    accent: "bg-sky-400",
    border: "border-sky-400/25 hover:border-sky-400/55",
    icon: "border-sky-400/25 bg-sky-500/12 text-sky-300",
    label: "text-sky-300",
    progress: "bg-sky-400",
    action: "border-sky-400/25 text-sky-300 group-hover:bg-sky-400/10",
  };

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn("group relative flex min-h-[292px] flex-col overflow-hidden rounded-lg border bg-[linear-gradient(155deg,rgba(17,30,39,.98),rgba(7,17,24,.99))] p-5 text-left shadow-[0_18px_42px_-32px_rgba(0,0,0,.95)] transition-all hover:-translate-y-0.5 hover:bg-[linear-gradient(155deg,rgba(20,35,45,.98),rgba(8,19,27,.99))] hover:shadow-[0_24px_48px_-30px_rgba(0,0,0,.95)]", theme.border)}
    >
      <span className={cn("absolute inset-x-0 top-0 h-1", theme.accent)} />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border", theme.icon)}><Icon className="h-5 w-5" /></span>
          <div className="min-w-0">
            <p className={cn("truncate text-[10px] font-semibold tracking-[.12em]", theme.label)}>{groupName}</p>
            <h3 className="mt-1 truncate text-lg font-semibold text-slate-100">{capability.name}</h3>
          </div>
        </div>
        <Badge className={cn("shrink-0 border px-2 py-1 text-[10px] font-medium hover:bg-inherit", readinessClass(capability.readiness.status))}>{readinessLabel(capability.readiness.status)}</Badge>
      </div>
      <p className="mt-5 line-clamp-2 min-h-12 text-[13px] leading-6 text-slate-300">{capability.description}</p>
      <div className="mt-4">
        <p className="text-[10px] font-medium text-slate-500">业务关注</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {capability.tags.slice(0, 4).map((tag) => <span key={tag} className="rounded-md border border-slate-700/60 bg-slate-800/55 px-2 py-1 text-[10px] text-slate-300">{tag}</span>)}
        </div>
      </div>
      <div className="mt-auto grid grid-cols-[1fr_auto] items-end gap-4 border-t border-slate-700/50 pt-4">
        <div>
          <div className="flex items-center justify-between gap-3 text-[10px]"><span className="text-slate-500">能力成熟度</span><span className={cn("font-semibold", theme.label)}>{capability.readiness.score}%</span></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700/70"><span className={cn("block h-full rounded-full", theme.progress)} style={{ width: `${capability.readiness.score}%` }} /></div>
          <p className="mt-2 text-[10px] text-slate-500">{capability.validationRules.length} 条规则 · {capability.expectedArtifacts.length} 项产物</p>
        </div>
        <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg border transition-colors", theme.action)}><ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
      </div>
    </button>
  );
}

function CapabilityDetailSheet({ capability, groupName, open, onOpenChange }: {
  capability: CapabilityCenterItem | null;
  groupName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!capability) return null;
  const Icon = CAPABILITY_ICONS[capability.id] ?? Sparkles;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-[min(680px,calc(100vw-16px))] max-w-none flex-col gap-0 overflow-hidden border-l border-border bg-background p-0 sm:max-w-none">
        <SheetHeader className="border-b border-border/50 bg-card/80 px-5 py-5 text-left">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <SheetTitle className="text-lg">{capability.name}</SheetTitle>
                <Badge className={cn("hover:bg-inherit", readinessClass(capability.readiness.status))}>{readinessLabel(capability.readiness.status)}</Badge>
              </div>
              <SheetDescription className="mt-1 leading-5">{groupName} · {capability.description}</SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold text-primary"><Compass className="h-4 w-4" />典型业务场景</p>
            <p className="mt-2 text-sm leading-6 text-foreground">{capability.inputHint}</p>
          </section>

          <section>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><LibraryBig className="h-4 w-4 text-primary" />业务关注点</h3>
            <div className="mt-3 flex flex-wrap gap-2">{capability.tags.map((tag) => <Badge key={tag} variant="outline" className="bg-card">{tag}</Badge>)}</div>
          </section>

          <section>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><CheckCircle2 className="h-4 w-4 text-emerald-500" />交付与验证标准</h3>
            <div className="mt-3 space-y-2">
              {capability.validationRules.map((rule, index) => (
                <div key={rule} className="flex gap-3 rounded-xl border border-border/60 bg-card p-3.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-[10px] font-bold text-emerald-500">{index + 1}</span>
                  <p className="text-xs leading-5 text-foreground">{rule}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><FileCheck2 className="h-4 w-4 text-blue-500" />标准交付物</h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {capability.expectedArtifacts.map((artifact) => <code key={artifact} className="truncate rounded-lg border border-border/60 bg-muted/35 px-3 py-2 text-[11px] text-muted-foreground">{artifact}</code>)}
            </div>
          </section>

          <section className="rounded-xl border border-border/60 bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><Workflow className="h-4 w-4 text-primary" />执行支撑</h3>
              <Badge variant="outline">就绪度 {capability.readiness.score}%</Badge>
            </div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">{capability.readiness.summary}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-muted-foreground">依赖 SKILLS</p>
                <div className="mt-2 space-y-1.5">
                  {capability.requiredSkills.map((skill) => (
                    <div key={skill.id} className="flex items-center justify-between gap-2 rounded-lg bg-muted/35 px-3 py-2 text-xs">
                      <span className="truncate text-foreground">{skill.name}</span>
                      <span className={skill.health === "ok" ? "text-emerald-500" : "text-red-500"}>{skill.health === "ok" ? "正常" : "异常"}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-wider text-muted-foreground">数据接口</p>
                <div className="mt-2 space-y-1.5">
                  {capability.dataEndpoints.map((endpoint) => <code key={endpoint} className="block truncate rounded-lg bg-muted/35 px-3 py-2 text-[10px] text-muted-foreground">{endpoint}</code>)}
                </div>
              </div>
            </div>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function LegacyOverviewView({ data, groupNameById, onViewChange, onOpenCapability, onOpenGroup }: {
  data: CapabilityCenterData;
  groupNameById: Map<string, string>;
  onViewChange: (view: ViewId) => void;
  onOpenCapability: (capability: CapabilityCenterItem) => void;
  onOpenGroup: (groupId: string) => void;
}) {
  const readinessRate = data.summary.capabilities ? Math.round((data.summary.readyCapabilities / data.summary.capabilities) * 100) : 0;
  const totalRules = data.capabilities.reduce((total, capability) => total + capability.validationRules.length, 0);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/90 px-5 py-6 shadow-[0_24px_60px_-42px_hsl(var(--shadow-color)/0.65)] sm:px-7 lg:px-8 lg:py-8">
        <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-primary/12 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary"><BriefcaseBusiness className="mr-1.5 h-3.5 w-3.5" />QUANT BUSINESS KNOWLEDGE</Badge>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">把业务问题，映射为可执行的量化能力</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">这里沉淀 FinScope Pro 能解决的业务场景、分析关注点、交付标准和能力边界。数据、Skills 与接口是支撑资源，而不是平台本身。</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button onClick={() => onViewChange("capabilities")} className="gap-2"><Compass className="h-4 w-4" />浏览能力目录</Button>
              <Button variant="outline" onClick={() => onViewChange("knowledge")} className="gap-2"><BookOpenCheck className="h-4 w-4" />查看业务知识</Button>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-border/60 bg-background/65 p-4 lg:min-w-[310px]">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(hsl(var(--primary)) ${readinessRate * 3.6}deg, hsl(var(--muted)) 0deg)` }}>
              <div className="flex h-[78px] w-[78px] flex-col items-center justify-center rounded-full bg-card"><strong className="text-2xl text-foreground">{readinessRate}%</strong><span className="text-[10px] text-muted-foreground">可用能力</span></div>
            </div>
            <dl className="min-w-0 space-y-2.5 text-xs">
              <div className="flex justify-between gap-8"><dt className="text-muted-foreground">业务能力</dt><dd className="font-semibold text-foreground">{data.summary.capabilities}</dd></div>
              <div className="flex justify-between gap-8"><dt className="text-muted-foreground">业务领域</dt><dd className="font-semibold text-foreground">{data.groups.length}</dd></div>
              <div className="flex justify-between gap-8"><dt className="text-muted-foreground">交付规则</dt><dd className="font-semibold text-foreground">{totalRules}</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard icon={<BriefcaseBusiness className="h-4 w-4" />} label="业务能力" value={data.summary.capabilities} helper="覆盖完整量化分析链路" />
        <MetricCard icon={<CheckCircle2 className="h-4 w-4" />} label="可直接使用" value={data.summary.readyCapabilities} helper={`${data.summary.plannedCapabilities} 项仍在演进`} tone="emerald" />
        <MetricCard icon={<BookOpenCheck className="h-4 w-4" />} label="知识规则" value={totalRules} helper="约束业务交付质量" tone="blue" />
        <MetricCard icon={<Workflow className="h-4 w-4" />} label="支撑 Skills" value={data.summary.skills} helper={data.summary.skillErrors ? `${data.summary.skillErrors} 项异常` : "当前全部健康"} tone={data.summary.skillErrors ? "amber" : "primary"} />
      </section>

      <section className="space-y-4">
        <SectionHeader eyebrow="BUSINESS DOMAINS" title="三类业务领域" description="按照分析目标组织能力，而不是按数据库、接口或技术组件分类。" />
        <div className="grid gap-4 lg:grid-cols-3">
          {data.groups.map((group) => {
            const Icon = GROUP_ICONS[group.id] ?? BriefcaseBusiness;
            const capabilities = data.capabilities.filter((capability) => capability.groupId === group.id);
            const ready = capabilities.filter((capability) => capability.readiness.status === "ready").length;
            return (
              <button key={group.id} type="button" onClick={() => onOpenGroup(group.id)} className="group rounded-xl border border-border/60 bg-card/90 p-5 text-left shadow-[0_18px_42px_-34px_hsl(var(--shadow-color)/0.55)] transition-all hover:-translate-y-0.5 hover:border-primary/35">
                <div className="flex items-start justify-between gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span><Badge variant="secondary">{ready}/{capabilities.length} 可用</Badge></div>
                <h3 className="mt-5 text-lg font-bold text-foreground group-hover:text-primary">{group.name}</h3>
                <p className="mt-2 min-h-12 text-sm leading-6 text-muted-foreground">{group.description}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">{capabilities.map((capability) => <span key={capability.id} className="rounded-md bg-muted/50 px-2 py-1 text-[10px] text-muted-foreground">{capability.shortName}</span>)}</div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-primary">进入领域 <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeader eyebrow="READY TO USE" title="已就绪的业务场景" description="从典型问题出发，快速理解每项能力的适用范围与交付内容。" action={<Button variant="ghost" size="sm" onClick={() => onViewChange("capabilities")} className="gap-1 text-xs">查看全部 <ArrowRight className="h-3.5 w-3.5" /></Button>} />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {data.capabilities.filter((capability) => capability.readiness.status === "ready").slice(0, 4).map((capability) => {
            const Icon = CAPABILITY_ICONS[capability.id] ?? Sparkles;
            return (
              <button key={capability.id} type="button" onClick={() => onOpenCapability(capability)} className="group rounded-xl border border-border/60 bg-card/85 p-4 text-left transition-all hover:border-primary/35 hover:bg-primary/[0.035]">
                <div className="flex items-center justify-between"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span><ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" /></div>
                <h3 className="mt-4 text-sm font-semibold text-foreground">{capability.name}</h3>
                <p className="mt-1.5 line-clamp-3 text-xs leading-5 text-muted-foreground">{capability.inputHint}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-border/60 bg-card/85 p-5 sm:p-6">
        <SectionHeader eyebrow="KNOWLEDGE MODEL" title="一项业务能力如何被定义" description="统一从用户问题到质量验证的知识链路，让能力可理解、可执行、可复核。" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { step: "01", icon: Compass, title: "业务场景", text: "识别用户目标、标的与分析范围" },
            { step: "02", icon: LibraryBig, title: "分析知识", text: "明确指标、证据和风险关注点" },
            { step: "03", icon: FileCheck2, title: "交付契约", text: "定义结构化数据与页面产物" },
            { step: "04", icon: ShieldCheck, title: "质量规则", text: "验证完整性、真实性和展示质量" },
          ].map((item) => <div key={item.step} className="rounded-xl border border-border/50 bg-background/60 p-4"><div className="flex items-center justify-between"><span className="text-[10px] font-bold tracking-wider text-primary">STEP {item.step}</span><item.icon className="h-4 w-4 text-muted-foreground" /></div><p className="mt-5 text-sm font-semibold text-foreground">{item.title}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{item.text}</p></div>)}
        </div>
      </section>
    </div>
  );
}

function OverviewView({ data, groupNameById: _groupNameById, onViewChange, onOpenCapability, onOpenGroup }: {
  data: CapabilityCenterData;
  groupNameById: Map<string, string>;
  onViewChange: (view: ViewId) => void;
  onOpenCapability: (capability: CapabilityCenterItem) => void;
  onOpenGroup: (groupId: string) => void;
}) {
  const totalRules = data.capabilities.reduce((total, capability) => total + capability.validationRules.length, 0);
  const metrics = [
    { label: "业务能力", value: data.summary.capabilities, helper: "覆盖核心业务能力", tone: "blue" },
    { label: "可直接使用", value: data.summary.readyCapabilities, helper: "开箱即用的能力组件", tone: "cyan" },
    { label: "知识规则", value: totalRules, helper: "沉淀的知识与规则", tone: "blue" },
    { label: "支撑 Skills", value: data.summary.skills, helper: "支撑能力的技能项", tone: "cyan" },
  ] as const;
  const readyCapabilities = data.capabilities.filter((capability) => capability.readiness.status === "ready").slice(0, 4);
  const flow = [
    { title: "业务场景", text: "获取线索与需求。", icon: Target },
    { title: "分析知识", text: "沉淀问题与逻辑。", icon: Sparkles },
    { title: "交付契约", text: "涵盖数据与治理。", icon: FileCheck2 },
    { title: "质量规则", text: "遵循标准与合规。", icon: ShieldCheck },
  ];

  return (
    <div className="space-y-12 rounded-2xl border border-[#263b49] bg-[linear-gradient(145deg,#07131d,#06111a_55%,#081722)] p-5 shadow-[inset_0_1px_0_rgba(216,172,101,.08),0_24px_70px_-48px_rgba(0,0,0,.95)] sm:p-7">
      <section className="grid gap-5 lg:grid-cols-[1.35fr_repeat(4,minmax(0,1fr))]">
        <div className="flex flex-col justify-center pr-2">
          <span className="mb-3 h-0.5 w-10 bg-[#c99a58]" />
          <h2 className="text-2xl font-semibold leading-tight text-white sm:text-3xl">把业务问题，映射为<br />可执行的量化能力</h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-400">沉淀可复用的知识与模型，连接业务场景与量化能力，驱动一致、高效、可复用的业务交付。</p>
        </div>
        {metrics.map((metric) => {
          return <button key={metric.label} type="button" onClick={() => metric.label === "业务能力" ? onViewChange("capabilities") : undefined} className={cn("group flex min-h-[164px] flex-col rounded-lg border p-4 text-left transition-all hover:-translate-y-0.5", metric.tone === "cyan" ? "border-cyan-400/45 bg-[linear-gradient(145deg,rgba(8,72,89,.7),rgba(7,27,39,.92))]" : "border-blue-400/40 bg-[linear-gradient(145deg,rgba(20,57,105,.75),rgba(8,24,42,.94))]")}>
            <span className="text-base font-medium text-slate-100">{metric.label}</span>
            <strong className="mt-5 text-3xl font-semibold tracking-tight text-cyan-300">{metric.value.toLocaleString()}</strong>
            <p className="mt-auto text-xs leading-5 text-slate-300">{metric.helper}</p>
          </button>;
        })}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-medium text-white">三类业务领域</h2>
        <div className="grid gap-4 lg:grid-cols-3">
          {data.groups.map((group, index) => {
            const GroupIcon = GROUP_ICONS[group.id] ?? Target;
            const tones = ["border-blue-400/50 bg-blue-500/10 text-blue-300", "border-cyan-400/50 bg-cyan-500/10 text-cyan-300", "border-violet-400/45 bg-violet-500/10 text-violet-300"];
            return <button key={group.id} type="button" onClick={() => onOpenGroup(group.id)} className={cn("group flex min-h-[132px] items-center gap-5 rounded-lg border p-5 text-left transition-all hover:-translate-y-0.5", tones[index % tones.length])}>
              <GroupIcon className="h-8 w-8 shrink-0" />
              <div className="min-w-0 flex-1"><h3 className="text-base font-medium text-slate-100">{group.name}</h3><p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-300">{group.description}</p></div>
            </button>;
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-medium text-white">已就绪的业务场景</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {readyCapabilities.map((capability, index) => {
            const ScenarioIcon = CAPABILITY_ICONS[capability.id] ?? Activity;
            return <button key={capability.id} type="button" onClick={() => onOpenCapability(capability)} className={cn("group flex min-h-[124px] items-center gap-4 rounded-lg border p-4 text-left transition-all hover:-translate-y-0.5", index === 2 ? "border-cyan-400/35 bg-cyan-500/[.09]" : "border-slate-500/45 bg-slate-700/25")}>
              <ScenarioIcon className={cn("h-9 w-9 shrink-0", index === 2 ? "text-cyan-300" : "text-blue-300")} />
              <div className="min-w-0 flex-1"><h3 className="text-base font-medium text-slate-100">{capability.name}</h3><p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-300">{capability.description}</p></div>
            </button>;
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-medium text-white">从知识交付的闭环流程</h2>
        <div className="relative grid gap-4 md:grid-cols-4 md:gap-6">
          <div className="absolute left-[12.5%] right-[12.5%] top-7 hidden h-px bg-[linear-gradient(90deg,rgba(201,154,88,.2),rgba(65,211,224,.7),rgba(201,154,88,.2))] md:block" />
          {flow.map((item, index) => <div key={item.title} className="relative rounded-xl border border-slate-600/45 bg-[linear-gradient(145deg,rgba(18,38,55,.9),rgba(8,24,35,.96))] px-5 pb-5 pt-4 shadow-[0_16px_32px_-28px_rgba(0,0,0,.95)]">
            <div className="relative z-10 flex items-center justify-between">
              <span className="flex h-7 min-w-7 items-center justify-center rounded-full border border-[#c99a58]/55 bg-[#171d20] px-2 text-[10px] font-semibold tracking-wider text-[#e4bd7f]">{String(index + 1).padStart(2, "0")}</span>
              <item.icon className="h-5 w-5 text-cyan-300" />
            </div>
            <div className="mt-5 h-px w-8 bg-cyan-300/65" />
            <h3 className="mt-4 text-base font-medium text-slate-100">{item.title}</h3>
            <p className="mt-2 text-xs leading-5 text-slate-300">{item.text}</p>
          </div>)}
        </div>
      </section>
    </div>
  );
}

function RedesignedOverviewView({ data, groupNameById: _groupNameById, onViewChange, onOpenCapability, onOpenGroup }: {
  data: CapabilityCenterData;
  groupNameById: Map<string, string>;
  onViewChange: (view: ViewId) => void;
  onOpenCapability: (capability: CapabilityCenterItem) => void;
  onOpenGroup: (groupId: string) => void;
}) {
  const totalRules = data.capabilities.reduce((total, capability) => total + capability.validationRules.length, 0);
  const readyCapabilities = data.capabilities.filter((capability) => capability.readiness.status === "ready").slice(0, 4);
  const metrics = [
    { label: "业务能力", value: data.summary.capabilities, helper: "覆盖核心业务场景" },
    { label: "成熟能力", value: data.summary.readyCapabilities, helper: "可直接投入业务" },
    { label: "知识规则", value: totalRules, helper: "可复用分析规则" },
    { label: "支撑 Skills", value: data.summary.skills, helper: "连接执行与交付" },
  ];
  const flow = [
    { title: "业务场景", text: "定义问题与目标", icon: Target },
    { title: "分析知识", text: "组织证据与逻辑", icon: Sparkles },
    { title: "交付契约", text: "形成稳定的产物", icon: FileCheck2 },
    { title: "质量规则", text: "持续验证与复核", icon: ShieldCheck },
  ];

  return (
    <div className="overflow-hidden rounded-[28px] border border-[#263b49] bg-[#07131d] text-white shadow-[0_30px_80px_-48px_rgba(0,0,0,.95)]">
      <section className="relative overflow-hidden border-b border-white/10 px-5 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12">
        <div className="pointer-events-none absolute -right-28 -top-40 h-[430px] w-[430px] rounded-full bg-cyan-400/[.09] blur-3xl" />
        <div className="relative grid items-end gap-10 2xl:grid-cols-[minmax(0,1.15fr)_minmax(520px,.85fr)]">
          <div className="max-w-2xl">
            <div className="mb-6 flex items-center gap-3 text-[11px] font-semibold tracking-[.2em] text-[#d7ad70]"><span className="h-px w-12 bg-[#c99a58]" />BUSINESS INTELLIGENCE</div>
            <h2 className="text-3xl font-semibold leading-[1.18] tracking-tight sm:text-5xl">让业务知识成为<br /><span className="text-cyan-300">可执行的量化能力</span></h2>
            <p className="mt-6 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">从业务问题出发，连接分析知识、数据资源与交付规则，让每项能力都有清晰边界、可靠证据和可验证结果。</p>
            <div className="mt-7 flex flex-wrap gap-3"><Button onClick={() => onViewChange("capabilities")} className="rounded-full bg-[#d19a4b] px-5 text-[#15110c] hover:bg-[#e0ad61]">浏览能力目录 <ArrowRight className="h-4 w-4" /></Button><Button variant="outline" onClick={() => onViewChange("knowledge")} className="rounded-full border-white/20 bg-white/[.04] text-white hover:bg-white/10 hover:text-white">查看知识资产</Button></div>
          </div>
          <div className="grid grid-cols-2 border-y border-white/10 sm:grid-cols-4 2xl:grid-cols-2">
            {metrics.map((metric, index) => <button key={metric.label} type="button" onClick={() => index === 0 ? onViewChange("capabilities") : undefined} className="group border-white/10 px-4 py-5 text-left transition-colors hover:bg-white/[.05] sm:px-5 [&:nth-child(odd)]:border-r 2xl:[&:nth-child(-n+2)]:border-b"><span className="text-[11px] text-slate-500">0{index + 1} · {metric.label}</span><strong className="mt-3 block text-3xl font-light tracking-tight text-white sm:text-4xl">{metric.value.toLocaleString()}</strong><span className="mt-2 block text-xs text-slate-400">{metric.helper}</span></button>)}
          </div>
        </div>
      </section>

      <section className="grid border-b border-white/10 lg:grid-cols-[.82fr_1.18fr]">
        <div className="border-b border-white/10 px-5 py-8 sm:px-8 lg:border-b-0 lg:border-r lg:px-10 lg:py-10"><p className="text-[10px] font-semibold tracking-[.18em] text-[#d7ad70]">BUSINESS DOMAINS</p><h2 className="mt-3 text-2xl font-medium">三类业务领域</h2><p className="mt-3 max-w-sm text-sm leading-6 text-slate-400">按业务目标组织能力，让使用者先找到问题，再找到工具。</p></div>
        <div className="divide-y divide-white/10">{data.groups.map((group, index) => { const GroupIcon = GROUP_ICONS[group.id] ?? Target; return <button key={group.id} type="button" onClick={() => onOpenGroup(group.id)} className="group grid w-full grid-cols-[44px_1fr_auto] items-center gap-4 px-5 py-5 text-left transition-colors hover:bg-white/[.045] sm:px-8"><span className="text-xs text-slate-600">0{index + 1}</span><span><span className="flex items-center gap-3 text-base font-medium text-slate-100"><GroupIcon className="h-4 w-4 text-cyan-300" />{group.name}</span><span className="mt-1.5 line-clamp-1 block text-xs text-slate-400">{group.description}</span></span><ArrowRight className="h-4 w-4 text-slate-600 transition-transform group-hover:translate-x-1 group-hover:text-[#d7ad70]" /></button>; })}</div>
      </section>

      <section className="px-5 py-9 sm:px-8 lg:px-10 lg:py-12">
        <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-[10px] font-semibold tracking-[.18em] text-[#d7ad70]">READY TO USE</p><h2 className="mt-2 text-2xl font-medium">已经就绪的业务场景</h2></div><button type="button" onClick={() => onViewChange("capabilities")} className="flex items-center gap-2 text-xs text-slate-400 hover:text-white">查看全部能力 <ArrowRight className="h-3.5 w-3.5" /></button></div>
        <div className="grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:grid-cols-2 xl:grid-cols-[1.35fr_.65fr_.65fr] xl:grid-rows-2">{readyCapabilities.map((capability, index) => { const ScenarioIcon = CAPABILITY_ICONS[capability.id] ?? Activity; return <button key={capability.id} type="button" onClick={() => onOpenCapability(capability)} className={cn("group relative min-h-[150px] overflow-hidden bg-[#0b1b28] p-6 text-left transition-colors hover:bg-[#102537]", index === 0 && "md:col-span-2 xl:row-span-2 xl:min-h-[310px]", index === 3 && "xl:col-span-2")}><span className="flex h-10 w-10 items-center justify-center rounded-full border border-cyan-300/20 bg-cyan-300/10 text-cyan-300"><ScenarioIcon className="h-5 w-5" /></span><h3 className={cn("mt-6 font-medium text-white", index === 0 ? "text-2xl" : "text-base")}>{capability.name}</h3><p className={cn("mt-2 line-clamp-2 text-sm leading-6 text-slate-400", index !== 0 && "text-xs leading-5")}>{capability.description}</p><ArrowRight className="absolute right-5 top-5 h-4 w-4 text-slate-600 transition-all group-hover:translate-x-1 group-hover:text-[#d7ad70]" /></button>; })}</div>
      </section>

      <section className="border-t border-white/10 bg-white/[.025] px-5 py-8 sm:px-8 lg:px-10"><div className="grid gap-6 md:grid-cols-[220px_1fr] md:items-center"><div><p className="text-[10px] font-semibold tracking-[.18em] text-[#d7ad70]">KNOWLEDGE LOOP</p><h2 className="mt-2 text-xl font-medium">从知识到交付</h2></div><div className="grid gap-5 sm:grid-cols-4">{flow.map((item, index) => <div key={item.title} className="relative border-l border-white/15 pl-4"><span className="text-[10px] text-cyan-300">0{index + 1}</span><h3 className="mt-2 text-sm font-medium text-slate-100">{item.title}</h3><p className="mt-1 text-xs text-slate-500">{item.text}</p></div>)}</div></div></section>
    </div>
  );
}

void LegacyOverviewView;
void OverviewView;
void RedesignedOverviewView;

function GrayOverviewView({ data, groupNameById: _groupNameById, onViewChange, onOpenCapability, onOpenGroup }: {
  data: CapabilityCenterData;
  groupNameById: Map<string, string>;
  onViewChange: (view: ViewId) => void;
  onOpenCapability: (capability: CapabilityCenterItem) => void;
  onOpenGroup: (groupId: string) => void;
}) {
  const totalRules = data.capabilities.reduce((total, capability) => total + capability.validationRules.length, 0);
  const readyCapabilities = data.capabilities.filter((capability) => capability.readiness.status === "ready").slice(0, 4);
  const metrics = [
    { label: "业务能力", value: data.summary.capabilities, helper: "覆盖核心业务能力", icon: BriefcaseBusiness },
    { label: "可直接使用", value: data.summary.readyCapabilities, helper: "开箱即用的能力组件", icon: CheckCircle2 },
    { label: "知识规则", value: totalRules, helper: "沉淀的知识与规则", icon: LibraryBig },
    { label: "支撑 Skills", value: data.summary.skills, helper: "支撑能力的技能项", icon: Zap },
  ];
  const flow = [
    { title: "业务场景", text: "获取线索与需求。", icon: Target },
    { title: "分析知识", text: "沉淀问题与逻辑。", icon: Sparkles },
    { title: "交付契约", text: "涵盖数据与治理。", icon: FileCheck2 },
    { title: "质量规则", text: "遵循标准与合规。", icon: ShieldCheck },
  ];

  return (
    <div className="space-y-8 text-[#edf0f2]">
      <section className="overflow-hidden rounded-[24px] border border-[#35454e] bg-[#172329] shadow-[0_24px_60px_-46px_rgba(0,0,0,.75)]">
        <div className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,.95fr)]">
          <div className="relative border-b border-[#35454e] p-6 sm:p-8 lg:border-b-0 lg:border-r lg:p-10">
            <span className="absolute left-0 top-10 h-16 w-1 rounded-r-full bg-[#b88942]" />
            <p className="text-[10px] font-bold tracking-[.2em] text-[#8a642f]">BUSINESS INTELLIGENCE</p>
            <h2 className="mt-5 max-w-xl text-3xl font-semibold leading-tight tracking-tight text-[#f4f6f7] sm:text-4xl">让业务知识成为<br />可执行的量化能力</h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-[#b8c0c6]">从业务问题出发，连接分析知识、数据资源与交付规则，让每项能力都有清晰边界、可靠证据和可验证结果。</p>
            <div className="mt-7 flex flex-wrap gap-3"><Button onClick={() => onViewChange("capabilities")} className="rounded-lg bg-[#d39a45] px-5 text-[#21180d] hover:bg-[#e0aa59]">浏览能力目录 <ArrowRight className="h-4 w-4" /></Button><Button variant="outline" onClick={() => onViewChange("knowledge")} style={{ backgroundColor: "#454d54", color: "#f1f3f4", borderColor: "#626c73" }} className="rounded-lg hover:opacity-90">查看知识资产</Button></div>
          </div>
          <div className="p-5 sm:p-7"><div className="flex items-center justify-between"><div><p className="text-xs font-semibold text-[#f0f2f3]">能力运行概况</p><p className="mt-1 text-[11px] text-[#aeb6bc]">基于当前知识中心数据</p></div><span className="flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />持续更新</span></div><div className="mt-5 grid grid-cols-2 gap-3">{metrics.map((metric) => <div key={metric.label} className="rounded-xl border border-[#3a4a53] bg-[#202d33] p-4"><div className="flex items-center justify-between"><span className="text-xs text-[#c0c6ca]">{metric.label}</span><metric.icon className="h-4 w-4 text-[#d6a85f]" /></div><strong className="mt-3 block text-3xl font-semibold tracking-tight text-[#f7f8f9]">{metric.value.toLocaleString()}</strong><span className="mt-1 block text-[10px] text-[#aab2b8]">{metric.helper}</span></div>)}</div></div>
        </div>
        <div className="grid border-t border-[#35454e] bg-[#131e23] md:grid-cols-[210px_1fr]"><div className="flex items-center px-6 py-5 text-sm font-semibold text-[#f0f2f3]">三类业务领域</div><div className="grid divide-y divide-[#35454e] md:grid-cols-3 md:divide-x md:divide-y-0">{data.groups.map((group) => { const GroupIcon = GROUP_ICONS[group.id] ?? Target; return <button key={group.id} type="button" onClick={() => onOpenGroup(group.id)} className="group flex items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[.06]"><GroupIcon className="h-5 w-5 shrink-0 text-[#d6a85f]" /><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-[#f0f2f3]">{group.name}</span><span className="mt-0.5 line-clamp-1 block text-[10px] text-[#abb3b9]">{group.description}</span></span><ArrowRight className="h-4 w-4 text-[#939da4] transition-transform group-hover:translate-x-1" /></button>; })}</div></div>
      </section>

      <section>
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><h2 className="text-2xl font-semibold text-[#f2f4f5]">已经就绪的业务场景</h2></div><button type="button" onClick={() => onViewChange("capabilities")} className="flex items-center gap-2 text-xs font-medium text-[#bdc4c9] hover:text-white">查看全部能力 <ArrowRight className="h-3.5 w-3.5" /></button></div>
        <div className="overflow-hidden rounded-[20px] border border-[#35454e] bg-[#172329] shadow-[0_20px_50px_-46px_rgba(0,0,0,.85)]"><div className="hidden grid-cols-[56px_1.3fr_.9fr_120px_42px] border-b border-[#3a4a53] bg-[#202d33] px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#b9c0c5] md:grid"><span>序号</span><span>业务场景</span><span>能力定位</span><span>成熟度</span><span /></div><div className="divide-y divide-[#35454e]">{readyCapabilities.map((capability, index) => { const ScenarioIcon = CAPABILITY_ICONS[capability.id] ?? Activity; return <button key={capability.id} type="button" onClick={() => onOpenCapability(capability)} className="group grid w-full gap-4 bg-transparent px-5 py-5 text-left transition-colors hover:bg-white/[.06] md:grid-cols-[56px_1.3fr_.9fr_120px_42px] md:items-center"><span className="hidden text-xs font-medium text-[#929ca3] md:block">{String(index + 1).padStart(2, "0")}</span><span className="flex min-w-0 items-center gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#3d4d56] bg-[#243138] text-[#d6a85f]"><ScenarioIcon className="h-5 w-5" /></span><span><span className="block text-sm font-semibold text-[#f0f2f3]">{capability.name}</span><span className="mt-1 line-clamp-1 block text-xs text-[#adb5bb]">{capability.description}</span></span></span><span className="line-clamp-2 text-xs leading-5 text-[#b6bdc2]">{capability.groupId ? _groupNameById.get(capability.groupId) ?? "综合分析能力" : "综合分析能力"}</span><span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-medium text-emerald-300"><CheckCircle2 className="h-3 w-3" />已就绪</span><ArrowRight className="hidden h-4 w-4 text-[#9aa4aa] transition-transform group-hover:translate-x-1 md:block" /></button>; })}</div></div>
      </section>

      <section className="rounded-[20px] border border-[#35454e] bg-[#172329] p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-[#f1f3f4]">从知识到交付的闭环流程</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-4">{flow.map((item, index) => <div key={item.title} className="relative border-l border-[#3a4a53] pl-5"><span className="text-[10px] font-bold tracking-wider text-[#d6a85f]">0{index + 1}</span><div className="mt-3 flex items-center gap-2"><item.icon className="h-4 w-4 text-[#d6a85f]" /><h3 className="text-sm font-semibold text-[#edf0f2]">{item.title}</h3></div><p className="mt-2 text-xs text-[#adb5bb]">{item.text}</p></div>)}</div>
      </section>
    </div>
  );
}

function CapabilitiesView({ data, groupNameById, keyword, groupFilter, statusFilter, onKeywordChange, onGroupFilterChange, onStatusFilterChange, onOpen }: {
  data: CapabilityCenterData;
  groupNameById: Map<string, string>;
  keyword: string;
  groupFilter: string;
  statusFilter: StatusFilter;
  onKeywordChange: (value: string) => void;
  onGroupFilterChange: (value: string) => void;
  onStatusFilterChange: (value: StatusFilter) => void;
  onOpen: (capability: CapabilityCenterItem) => void;
}) {
  const filtered = data.capabilities.filter((capability) => {
    const normalized = keyword.trim().toLowerCase();
    if (groupFilter !== "all" && capability.groupId !== groupFilter) return false;
    if (statusFilter === "ready" && capability.readiness.status !== "ready") return false;
    if (statusFilter === "planned" && capability.readiness.status !== "planned") return false;
    if (statusFilter === "attention" && !["warning", "blocked"].includes(capability.readiness.status)) return false;
    if (!normalized) return true;
    return [capability.name, capability.description, capability.inputHint, ...capability.tags].join(" ").toLowerCase().includes(normalized);
  });

  return (
    <div className="space-y-5 rounded-2xl border border-[#b88a48]/70 bg-[linear-gradient(145deg,#0d1519,#091116_58%,#12150f)] p-4 text-slate-100 shadow-[inset_0_1px_0_rgba(226,180,95,.09),0_28px_80px_-35px_rgba(0,0,0,.85)] sm:p-6 [&_h2]:text-white [&_p]:text-slate-400 [&_h2]:before:mr-3 [&_h2]:before:inline-block [&_h2]:before:h-5 [&_h2]:before:w-1 [&_h2]:before:bg-[#d4a253]">
      <SectionHeader eyebrow="CAPABILITY CATALOG" title="量化业务能力目录" description="按业务领域和成熟度检索能力，查看适用场景、分析关注点和交付标准。" />
      <div className="rounded-xl border border-[#6e5531]/45 bg-[#0e171c]/95 p-3 shadow-[0_16px_38px_-32px_rgba(0,0,0,.8)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1 lg:max-w-[360px]"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#d8b276]" /><Input value={keyword} onChange={(event) => onKeywordChange(event.target.value)} placeholder="搜索业务能力、场景或关注点..." aria-label="搜索业务能力、场景或关注点" className="h-10 border-[#6f5736]/55 bg-[#111a1f] pl-9 text-slate-100 placeholder:text-slate-500 focus-visible:ring-[#b88745]" /></div>
          <div className="platform-nav-scroll flex min-w-0 gap-2 overflow-x-auto">
            <button type="button" onClick={() => onGroupFilterChange("all")} className={cn("h-9 shrink-0 rounded-md border px-3 text-xs font-medium", groupFilter === "all" ? "border-[#c99a58]/45 bg-[#c99a58]/10 text-[#edc47f]" : "border-transparent bg-transparent text-slate-300 hover:text-[#edc47f]")}>全部领域</button>
            {data.groups.map((group) => <button key={group.id} type="button" onClick={() => onGroupFilterChange(group.id)} className={cn("h-9 shrink-0 rounded-md border px-3 text-xs font-medium", groupFilter === group.id ? "border-[#c99a58]/45 bg-[#c99a58]/10 text-[#edc47f]" : "border-transparent bg-transparent text-slate-300 hover:text-[#edc47f]")}>{group.name}</button>)}
          </div>
          <div className="platform-nav-scroll flex min-w-0 gap-2 overflow-x-auto lg:ml-auto">
            {([{ id: "all", label: "全部状态" }, { id: "ready", label: "可使用" }, { id: "planned", label: "规划中" }, { id: "attention", label: "需关注" }] as Array<{ id: StatusFilter; label: string }>).map((item) => <button key={item.id} type="button" onClick={() => onStatusFilterChange(item.id)} className={cn("h-9 shrink-0 rounded-md border px-3 text-xs font-medium", statusFilter === item.id ? "border-[#c99a58]/45 bg-[#c99a58]/10 text-[#edc47f]" : "border-transparent bg-transparent text-slate-300 hover:text-[#edc47f]")}>{item.label}</button>)}
          </div>
        </div>
      </div>
      {filtered.length ? <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-4">{filtered.map((capability) => <CapabilityCard key={capability.id} capability={capability} groupName={groupNameById.get(capability.groupId) ?? capability.groupId} onOpen={() => onOpen(capability)} />)}</div> : <EmptyState title="没有匹配的业务能力" description="调整关键词、业务领域或成熟度筛选后重试。" action={{ label: "清除筛选", onClick: () => { onKeywordChange(""); onGroupFilterChange("all"); onStatusFilterChange("all"); } }} />}
    </div>
  );
}

function LegacyKnowledgeView({ data, groupNameById, onOpen }: { data: CapabilityCenterData; groupNameById: Map<string, string>; onOpen: (capability: CapabilityCenterItem) => void }) {
  return (
    <div className="space-y-5">
      <SectionHeader eyebrow="BUSINESS PLAYBOOKS" title="业务知识与交付规范" description="每项能力都是一份可执行的业务 Playbook：从典型问题、分析重点到质量门槛。" />
      <div className="grid gap-4 xl:grid-cols-2">
        {data.capabilities.map((capability) => {
          const Icon = CAPABILITY_ICONS[capability.id] ?? BookOpenCheck;
          return (
            <article key={capability.id} className="overflow-hidden rounded-xl border border-border/60 bg-card/90 shadow-[0_18px_42px_-34px_hsl(var(--shadow-color)/0.55)]">
              <div className="flex items-start gap-3 border-b border-border/40 p-5"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-bold text-foreground">{capability.name}</h3><Badge className={cn("hover:bg-inherit", readinessClass(capability.readiness.status))}>{readinessLabel(capability.readiness.status)}</Badge></div><p className="mt-1 text-xs text-muted-foreground">{groupNameById.get(capability.groupId)}</p></div></div>
              <div className="grid gap-px bg-border/40 sm:grid-cols-2">
                <div className="bg-card p-4"><p className="text-[10px] font-bold tracking-wider text-primary">典型问题</p><p className="mt-2 line-clamp-3 text-xs leading-5 text-foreground">{capability.inputHint}</p></div>
                <div className="bg-card p-4"><p className="text-[10px] font-bold tracking-wider text-primary">业务关注点</p><div className="mt-2 flex flex-wrap gap-1.5">{capability.tags.slice(0, 4).map((tag) => <Badge key={tag} variant="outline" className="text-[10px]">{tag}</Badge>)}</div></div>
                <div className="bg-card p-4 sm:col-span-2"><p className="text-[10px] font-bold tracking-wider text-primary">关键交付规则</p><div className="mt-2 space-y-1.5">{capability.validationRules.slice(0, 2).map((rule) => <p key={rule} className="flex gap-2 text-xs leading-5 text-muted-foreground"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />{rule}</p>)}</div></div>
              </div>
              <button type="button" onClick={() => onOpen(capability)} className="flex w-full items-center justify-between px-5 py-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/5"><span>{capability.validationRules.length} 条规则 · {capability.expectedArtifacts.length} 项标准产物</span><span className="inline-flex items-center gap-1">查看完整 Playbook <ArrowRight className="h-3.5 w-3.5" /></span></button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function KnowledgePlaybookCard({ capability, groupName, onOpen }: { capability: CapabilityCenterItem; groupName: string; onOpen: () => void }) {
  const Icon = CAPABILITY_ICONS[capability.id] ?? BookOpenCheck;
  const isPlanned = capability.readiness.status === "planned";
  return (
    <article className={cn("flex min-h-[278px] flex-col rounded-lg border bg-[linear-gradient(145deg,rgba(16,31,41,.98),rgba(7,20,29,.98))] px-5 py-4 shadow-[0_18px_36px_-30px_rgba(0,0,0,.95)]", isPlanned ? "border-violet-400/45" : "border-[#b88a48]/65")}>
      <div className="flex items-start gap-3 border-b border-slate-700/45 pb-3">
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border", isPlanned ? "border-violet-400/50 text-violet-300" : "border-[#c89342]/70 text-[#e2b45f]")}><Icon className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1"><h3 className="truncate text-lg font-medium text-slate-100">{capability.name}</h3><p className="mt-0.5 truncate text-xs text-slate-400">所属领域｜{groupName}</p></div>
        <span className={cn("shrink-0 rounded px-2 py-1 text-[11px] font-medium", isPlanned ? "bg-violet-500/15 text-violet-200" : "bg-emerald-500/15 text-emerald-300")}>{isPlanned ? "规划中" : "可直接使用"}</span>
      </div>

      <div className="grid gap-3 border-b border-slate-700/45 py-3 sm:grid-cols-2">
        <div className="min-w-0 sm:border-r sm:border-[#a67a3e]/35 sm:pr-3"><p className="text-xs font-medium text-cyan-300">典型问题</p><p className="mt-1 line-clamp-2 text-[13px] leading-5 text-slate-300">• {capability.inputHint}</p></div>
        <div className="min-w-0"><p className="text-xs font-medium text-cyan-300">业务关注点</p><div className="mt-1.5 flex flex-wrap gap-1.5">{capability.tags.slice(0, 3).map((tag) => <span key={tag} className={cn("rounded px-2 py-1 text-[11px]", isPlanned ? "bg-violet-500/15 text-violet-200" : "bg-[#9a7845]/25 text-[#e2cfaa]")}>{tag}</span>)}</div></div>
      </div>

      <div className="py-3"><p className="text-xs font-medium text-cyan-300">关键交付规则</p><div className="mt-1.5 space-y-1">{capability.validationRules.slice(0, 3).map((rule) => <p key={rule} className="flex min-w-0 items-start gap-1.5 text-xs leading-5 text-slate-300"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /><span className="line-clamp-1">{rule}</span></p>)}</div></div>

      <div className="mt-auto flex items-center justify-between border-t border-slate-700/45 pt-2.5 text-xs"><span className="text-slate-400">规则 {capability.validationRules.length} 条　｜　标准产物 {capability.expectedArtifacts.length} 项</span><button type="button" onClick={onOpen} className="font-medium text-cyan-300 transition-colors hover:text-cyan-200">查看完整 Playbook</button></div>
    </article>
  );
}

function KnowledgeView({ data, groupNameById, onOpen }: { data: CapabilityCenterData; groupNameById: Map<string, string>; onOpen: (capability: CapabilityCenterItem) => void }) {
  const ready = data.capabilities.filter((capability) => capability.readiness.status !== "planned");
  const planned = data.capabilities.filter((capability) => capability.readiness.status === "planned");
  return (
    <div className="space-y-5 rounded-2xl border border-[#263b49] bg-[linear-gradient(145deg,#07131d,#06111a_55%,#081722)] p-4 shadow-[0_24px_70px_-48px_rgba(0,0,0,.95)] sm:p-5">
      <section><div className="mb-3 flex items-center gap-3"><span className="h-5 w-1 bg-[#e1ad56]" /><h2 className="text-lg font-medium text-slate-100">可直接使用</h2><span className="text-xs text-slate-500">{ready.length} 项</span></div><div className="grid gap-3 md:grid-cols-2">{ready.map((capability) => <KnowledgePlaybookCard key={capability.id} capability={capability} groupName={groupNameById.get(capability.groupId) ?? capability.groupId} onOpen={() => onOpen(capability)} />)}</div></section>

      {planned.length > 0 && <section><div className="mb-3 flex items-center gap-3"><span className="h-5 w-1 bg-violet-400" /><h2 className="text-lg font-medium text-slate-100">规划中</h2><span className="text-xs text-slate-500">{planned.length} 项</span></div><div className="grid gap-3 md:grid-cols-2">{planned.map((capability) => <KnowledgePlaybookCard key={capability.id} capability={capability} groupName={groupNameById.get(capability.groupId) ?? capability.groupId} onOpen={() => onOpen(capability)} />)}</div></section>}
    </div>
  );
}

void LegacyKnowledgeView;

function ProviderCard({ provider }: { provider: CapabilityCenterDataProvider }) {
  return (
    <article className="rounded-xl border border-border/60 bg-card/90 p-4 shadow-[0_14px_34px_-30px_hsl(var(--shadow-color)/0.5)]">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate text-sm font-semibold text-foreground">{provider.name}</h3><p className="mt-0.5 text-[10px] font-medium text-muted-foreground">{CATEGORY_LABELS[provider.category] ?? provider.category}</p></div><Badge className={cn("shrink-0 hover:bg-inherit", providerClass(provider.status))}>{providerLabel(provider.status)}</Badge></div>
      <p className="mt-3 line-clamp-2 min-h-10 text-xs leading-5 text-muted-foreground">{provider.description}</p>
      <div className="mt-3 flex items-center justify-between border-t border-border/40 pt-3 text-[11px] text-muted-foreground"><span>{provider.endpoints.length} 个接口</span><span>{provider.cacheTtlSeconds ? `缓存 ${provider.cacheTtlSeconds}s` : "按需更新"}</span></div>
    </article>
  );
}

function LegacyResourcesView({ data }: { data: CapabilityCenterData }) {
  const providersByCategory = new Map<string, CapabilityCenterDataProvider[]>();
  data.dataProviders.forEach((provider) => providersByCategory.set(provider.category, [...(providersByCategory.get(provider.category) ?? []), provider]));
  const uniqueSkills = new Map<string, CapabilityCenterItem["requiredSkills"][number]>();
  data.capabilities.forEach((capability) => capability.requiredSkills.forEach((skill) => uniqueSkills.set(skill.id, skill)));

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border/60 bg-card/90 p-5 shadow-[0_24px_60px_-42px_hsl(var(--shadow-color)/0.65)] sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary">SUPPORTING RESOURCES</Badge><h2 className="mt-3 text-2xl font-bold tracking-tight text-foreground">业务能力背后的支撑资源</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Skills、数据接口与运行服务只负责支撑业务能力执行。在这里查看依赖健康度，而不是把它们误认为业务产品。</p></div><div className={cn("rounded-xl border px-4 py-3", data.marketApi.reachable ? "border-emerald-500/20 bg-emerald-500/5" : "border-red-500/20 bg-red-500/5")}><div className="flex items-center gap-2 text-sm font-semibold text-foreground"><span className={cn("h-2 w-2 rounded-full", data.marketApi.reachable ? "bg-emerald-500" : "bg-red-500")} />市场数据服务{data.marketApi.reachable ? "在线" : "离线"}</div><p className="mt-1 font-mono text-[10px] text-muted-foreground">{data.marketApi.baseUrl}</p></div></div>
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard icon={<Layers3 className="h-4 w-4" />} label="依赖 Skills" value={uniqueSkills.size} helper={data.summary.skillErrors ? `${data.summary.skillErrors} 项异常` : "全部健康"} />
        <MetricCard icon={<Database className="h-4 w-4" />} label="数据资源" value={data.summary.dataProviders} helper="跨业务能力共享" tone="blue" />
        <MetricCard icon={<CheckCircle2 className="h-4 w-4" />} label="当前可用" value={data.summary.availableProviders} helper="可进入执行链路" tone="emerald" />
        <MetricCard icon={<CircleAlert className="h-4 w-4" />} label="降级资源" value={data.summary.degradedProviders} helper="执行时显式提示" tone={data.summary.degradedProviders ? "amber" : "emerald"} />
      </section>

      <section className="space-y-4">
        <SectionHeader eyebrow="EXECUTION SKILLS" title="业务执行组件" description="由业务能力引用的可复用 Skills，以及它们当前的健康状态。" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from(uniqueSkills.values()).map((skill) => {
            const usedBy = data.capabilities.filter((capability) => capability.requiredSkills.some((item) => item.id === skill.id)).length;
            return <div key={skill.id} className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/85 p-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Zap className="h-4 w-4" /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-foreground">{skill.name}</p><p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">{skill.id} · v{skill.version}</p></div><div className="text-right"><p className={cn("text-xs font-semibold", skill.health === "ok" ? "text-emerald-500" : "text-red-500")}>{skill.health === "ok" ? "正常" : "异常"}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{usedBy} 项能力</p></div></div>;
          })}
        </div>
      </section>

      <section className="space-y-5">
        <SectionHeader eyebrow="DATA DEPENDENCIES" title="数据与计算资源" description="按用途展示业务执行依赖；异常或降级会影响相关能力的可用性。" />
        {Array.from(providersByCategory.entries()).map(([category, providers]) => <div key={category}><div className="mb-2 flex items-center gap-2"><Database className="h-3.5 w-3.5 text-primary" /><h3 className="text-xs font-semibold text-foreground">{CATEGORY_LABELS[category] ?? category}</h3><Badge variant="secondary" className="h-5 rounded px-1.5 text-[10px]">{providers.length}</Badge></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{providers.map((provider) => <ProviderCard key={provider.id} provider={provider} />)}</div></div>)}
      </section>
    </div>
  );
}

function ResourcesView({ data }: { data: CapabilityCenterData }) {
  const uniqueSkills = new Map<string, CapabilityCenterItem["requiredSkills"][number]>();
  data.capabilities.forEach((capability) => capability.requiredSkills.forEach((skill) => uniqueSkills.set(skill.id, skill)));
  const skills = Array.from(uniqueSkills.values());
  const isSkillHealthy = (health: string) => !["error", "failed", "unhealthy", "missing"].includes(health.toLowerCase());
  const healthySkills = skills.filter((skill) => isSkillHealthy(skill.health)).length;
  const totalResources = skills.length + data.dataProviders.length;
  const healthyResources = healthySkills + data.summary.availableProviders;
  const healthRate = totalResources ? Math.round((healthyResources / totalResources) * 100) : 0;
  const availableProviders = data.dataProviders.filter((provider) => provider.status === "available");
  const attentionProviders = data.dataProviders.filter((provider) => provider.status !== "available");

  return (
    <div className="space-y-4 rounded-2xl border border-[#263b49] bg-[linear-gradient(145deg,#07131d,#06111a_55%,#081722)] p-4 shadow-[0_24px_70px_-48px_rgba(0,0,0,.95)] [&_article_h2]:text-base [&_article_p]:text-sm [&_article_span]:text-xs [&_table]:text-sm [&_thead]:text-xs">
      <section className="grid gap-3 xl:grid-cols-4">
        <article className="rounded-xl border border-[#c99a45]/75 bg-[#091923] p-4 shadow-[inset_0_0_22px_rgba(217,164,74,.05)]"><div className="flex items-center gap-2"><h2 className="text-sm font-medium text-slate-100">整体资源健康度</h2><CircleAlert className="h-3.5 w-3.5 text-slate-400" /></div><strong className="mt-4 block text-3xl font-semibold text-sky-400">{healthRate}%</strong><div className="mt-3 flex gap-6 text-xs text-slate-400"><span>总资源数　<b className="text-slate-100">{totalResources}</b></span><span>告警资源数　<b className="text-slate-100">{totalResources - healthyResources}</b></span></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-700/60"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-300" style={{ width: `${healthRate}%` }} /></div><div className="mt-1 flex justify-between text-[9px] text-slate-500"><span>0%</span><span>100%</span></div></article>

        <article className="rounded-xl border border-[#c99a45]/75 bg-[#091923] p-4"><div className="flex items-center gap-2"><h2 className="text-sm font-medium text-slate-100">组件运行状态统计</h2><CircleAlert className="h-3.5 w-3.5 text-slate-400" /></div><div className="mt-4 flex items-center justify-between"><div className="space-y-2 text-xs"><p className="text-slate-300"><span className="mr-2 inline-block h-2 w-2 rounded-full bg-sky-400" />正常　 <b>{healthySkills}</b></p><p className="text-slate-300"><span className="mr-2 inline-block h-2 w-2 rounded-full bg-violet-400" />异常　 <b>{skills.length - healthySkills}</b></p><p className="pt-1 text-slate-500">总计　{skills.length}</p></div><div className="relative h-24 w-24 rounded-full" style={{ background: `conic-gradient(#38a7f6 0 ${skills.length ? healthySkills / skills.length * 360 : 0}deg,#8b5cf6 0)` }}><div className="absolute inset-4 rounded-full bg-[#091923]" /></div></div></article>

        <article className="rounded-xl border border-[#c99a45]/75 bg-[#091923] p-4"><div className="flex items-center justify-between"><h2 className="text-sm font-medium text-slate-100">数据源告警统计</h2><CircleAlert className="h-4 w-4 text-[#d7a94d]" /></div><div className="mt-5 grid grid-cols-2 gap-4"><div><p className="text-xs text-slate-400">数据源总数</p><strong className="mt-2 block text-3xl font-medium text-slate-100">{data.dataProviders.length}</strong></div><div><p className="text-xs text-slate-400">异常与待接入</p><strong className="mt-2 block text-3xl font-medium text-slate-100">{attentionProviders.length}</strong></div></div><div className="mt-5 flex h-8 items-end gap-1 border-b border-[#98713c]/40">{[25,35,20,42,30,55,28,48,38,62,44,72].map((height, index) => <span key={index} className="flex-1 bg-sky-400/70" style={{ height: `${height}%` }} />)}</div></article>

        <article className="rounded-xl border border-[#c99a45]/75 bg-[#091923] p-4"><div className="flex items-center gap-2"><h2 className="text-sm font-medium text-slate-100">容灾链路资源总览</h2><CircleAlert className="h-3.5 w-3.5 text-slate-400" /></div><div className="mt-5 grid grid-cols-2 gap-5"><div><p className="text-xs text-slate-400">可用数据资源</p><strong className="mt-2 block text-3xl font-medium text-sky-400">{availableProviders.length}</strong><div className="mt-3 flex gap-1">{availableProviders.slice(0, 8).map((provider) => <span key={provider.id} className="h-2 w-2 rounded-full bg-sky-400" />)}</div></div><div><p className="text-xs text-slate-400">待恢复资源</p><strong className="mt-2 block text-3xl font-medium text-violet-400">{attentionProviders.length}</strong><div className="mt-3 flex gap-1">{attentionProviders.slice(0, 8).map((provider) => <span key={provider.id} className="h-2 w-2 rounded-full bg-violet-400" />)}</div></div></div></article>
      </section>

      <section className="overflow-hidden rounded-xl border border-[#c99a45]/75 bg-[#081722]"><div className="flex items-center justify-between border-b border-[#a0783f]/45 px-4 py-3"><h2 className="flex items-center gap-2 text-base font-medium text-slate-100"><Boxes className="h-5 w-5 text-cyan-300" />业务执行组件（Skills）</h2><span className="rounded-lg border border-[#a0783f]/55 px-3 py-1.5 text-xs text-slate-300">全部状态</span></div><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-xs"><thead className="bg-[#0d202c] text-slate-400"><tr><th className="px-4 py-2 font-medium">组件名称</th><th className="px-4 py-2 font-medium">组件唯一 ID</th><th className="px-4 py-2 font-medium">运行状态</th><th className="px-4 py-2 font-medium">当前版本</th><th className="px-4 py-2 font-medium">引用能力</th><th className="px-4 py-2 font-medium">操作</th></tr></thead><tbody>{skills.map((skill) => { const usedBy = data.capabilities.filter((capability) => capability.requiredSkills.some((item) => item.id === skill.id)).length; const healthy = isSkillHealthy(skill.health); return <tr key={skill.id} className="border-t border-slate-700/45 text-slate-300"><td className="px-4 py-2"><span className="mr-2 text-violet-300">◇</span>{skill.name}</td><td className="px-4 py-2 font-mono text-[10px] text-slate-400">{skill.id}</td><td className="px-4 py-2"><span className={cn("mr-2 inline-block h-2 w-2 rounded-full", healthy ? "bg-sky-400" : "bg-violet-400")} />{healthy ? "正常" : "异常"}</td><td className="px-4 py-2">v{skill.version}</td><td className="px-4 py-2">{usedBy} 项</td><td className="px-4 py-2 text-cyan-300">查看</td></tr>; })}</tbody></table></div><div className="flex justify-end border-t border-slate-700/45 px-4 py-2 text-[10px] text-slate-400">共 {skills.length} 条</div></section>

      <section className="rounded-xl border border-[#c99a45]/75 bg-[#081722] p-3"><h2 className="mb-3 flex items-center gap-2 text-base font-medium text-slate-100"><Database className="h-5 w-5 text-cyan-300" />数据与计算资源</h2><div className="grid gap-3 lg:grid-cols-2"><ResourceTable title="主数据源列表" providers={availableProviders} /><ResourceTable title="报表／容灾数据源列表" providers={attentionProviders.length ? attentionProviders : data.dataProviders.slice(0, 6)} /></div></section>
    </div>
  );
}

function ResourceTable({ title, providers }: { title: string; providers: CapabilityCenterDataProvider[] }) {
  return <div className="overflow-hidden rounded-lg border border-[#b8863f]/65"><h3 className="border-b border-[#9d743e]/45 px-4 py-2.5 text-sm font-medium text-slate-200">{title}</h3><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-[10px]"><thead className="bg-[#0d202c] text-slate-500"><tr><th className="px-3 py-2 font-medium">数据源名称</th><th className="px-3 py-2 font-medium">数据类型</th><th className="px-3 py-2 font-medium">授权状态</th><th className="px-3 py-2 font-medium">接口数量</th><th className="px-3 py-2 font-medium">更新方式</th></tr></thead><tbody>{providers.slice(0, 6).map((provider) => <tr key={provider.id} className="border-t border-slate-700/40 text-slate-300"><td className="px-3 py-2">{provider.name}</td><td className="px-3 py-2 text-slate-400">{CATEGORY_LABELS[provider.category] ?? provider.category}</td><td className={cn("px-3 py-2", provider.status === "available" ? "text-sky-400" : "text-violet-300")}>● {providerLabel(provider.status)}</td><td className="px-3 py-2">{provider.endpoints.length}</td><td className="px-3 py-2 text-slate-400">{provider.cacheTtlSeconds ? `${provider.cacheTtlSeconds}s 缓存` : "按需更新"}</td></tr>)}</tbody></table></div><div className="border-t border-slate-700/40 px-3 py-2 text-right text-[9px] text-slate-500">共 {providers.length} 条</div></div>;
}

void LegacyResourcesView;

export default function BusinessKnowledgeClient({ initialData }: Props) {
  const [data, setData] = useState(initialData);
  const [activeView, setActiveView] = useState<ViewId>("overview");
  const [keyword, setKeyword] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedCapability, setSelectedCapability] = useState<CapabilityCenterItem | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const groupNameById = useMemo(
    () => new Map<string, string>(data.groups.map((group) => [group.id, group.name])),
    [data.groups],
  );

  const changeView = useCallback((view: ViewId) => {
    setActiveView(view);
    const url = new URL(window.location.href);
    if (view === "overview") url.searchParams.delete("view");
    else url.searchParams.set("view", view);
    window.history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  useEffect(() => {
    const applyLocation = () => {
      const view = new URL(window.location.href).searchParams.get("view");
      setActiveView(isViewId(view) ? view : "overview");
    };
    applyLocation();
    window.addEventListener("popstate", applyLocation);
    return () => window.removeEventListener("popstate", applyLocation);
  }, []);

  const refresh = async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE}/api/quant/capability-center`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error ?? "刷新失败");
      setData(payload.data);
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : String(refreshError));
    } finally {
      setIsRefreshing(false);
    }
  };

  const openCapability = (capability: CapabilityCenterItem) => {
    setSelectedCapability(capability);
    setSheetOpen(true);
  };

  const openGroup = (groupId: string) => {
    setGroupFilter(groupId);
    setKeyword("");
    setStatusFilter("all");
    changeView("capabilities");
  };

  const activeItem = VIEW_ITEMS.find((item) => item.id === activeView) ?? VIEW_ITEMS[0];
  const activeEnglish = {
    overview: "BUSINESS OVERVIEW",
    capabilities: "CAPABILITY CATALOG",
    knowledge: "BUSINESS KNOWLEDGE",
    resources: "SUPPORTING RESOURCES",
  }[activeView];

  return (
    <div className="dark platform-shell min-h-dvh bg-[#080f13]">
      <div className="hidden">
      <PageHeader
        title="量化业务知识中心"
        badge={<Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary">{data.summary.capabilities} 项能力</Badge>}
        subtitle={`业务场景、分析方法与交付规范 · 更新于 ${formatDate(data.generatedAt)}`}
      />
      <SubNav
        ariaLabel="业务知识视图"
        items={VIEW_ITEMS}
        activeId={activeView}
        onChange={(id) => changeView(id as ViewId)}
        actions={<Button aria-label="刷新知识状态" title="刷新知识状态" variant="outline" size="sm" onClick={refresh} disabled={isRefreshing} className="gap-1.5"><RefreshCcw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")} /><span className="hidden sm:inline">刷新知识状态</span></Button>}
      />

      </div>
      <div className="flex min-h-dvh w-full bg-[#080f13] text-slate-100">
        <aside className="sticky top-0 hidden h-dvh w-[238px] shrink-0 self-start flex-col border-r border-[#a77c42]/65 bg-[linear-gradient(135deg,#624522_0%,#4a341f_55%,#352719_100%)] px-4 py-6 shadow-[16px_0_40px_-28px_rgba(219,162,79,.45)] lg:flex">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[115px] h-px bg-[#d2a45f]/70" />
          <div className="px-3"><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#efd3a3]/45 bg-[#f0c985]/15 text-xl font-black text-[#ffe5b1]">F</span><div><p className="text-lg font-semibold text-[#fff0cf]">FinScope Pro</p><p className="text-[11px] text-[#dbc39c]">量化业务知识中心</p></div></div></div>
          <p className="mb-3 mt-16 px-3 text-xs tracking-[.14em] text-[#d8ad6e]">业务总览</p>
          <nav aria-label="业务知识功能" className="space-y-2">
            {VIEW_ITEMS.slice(0, 2).map((item) => <button key={item.id} type="button" onClick={() => changeView(item.id as ViewId)} className={cn("flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition-all", activeView === item.id ? "border-[#d5a45d]/70 bg-[#b77b35]/20 text-[#ffe1a5] shadow-[inset_0_0_18px_rgba(239,185,100,.12)]" : "border-transparent text-[#ead7b7] hover:bg-white/[.04]")}><span className="[&>svg]:h-5 [&>svg]:w-5">{item.icon}</span><span className="font-medium">{item.label}</span></button>)}
          </nav>
          <p className="mb-3 mt-8 px-3 text-xs tracking-[.14em] text-[#d8ad6e]">知识与资源</p>
          <nav aria-label="知识与资源功能" className="space-y-2">
            {VIEW_ITEMS.slice(2).map((item) => <button key={item.id} type="button" onClick={() => changeView(item.id as ViewId)} className={cn("flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition-all", activeView === item.id ? "border-[#d5a45d]/70 bg-[#b77b35]/20 text-[#ffe1a5] shadow-[inset_0_0_18px_rgba(239,185,100,.12)]" : "border-transparent text-[#ead7b7] hover:bg-white/[.04]")}><span className="[&>svg]:h-5 [&>svg]:w-5">{item.icon}</span><span className="font-medium">{item.label}</span></button>)}
          </nav>
          <div className="mt-auto space-y-3 pt-6"><div className="rounded-xl border border-[#b78b4f]/35 bg-black/10 px-4 py-3 text-xs text-[#d8c3a1]"><span className="text-[#f1cf91]">{data.summary.capabilities}</span> 项业务能力 · {data.summary.readyCapabilities} 项已就绪</div><Link href="/" className="flex items-center justify-center gap-2 rounded-xl border border-[#d7aa64]/75 bg-[#8d602e]/45 px-4 py-3 text-sm font-medium text-[#fff0cf] transition-colors hover:bg-[#a87332]/60"><ArrowLeft className="h-4 w-4" />返回上级页面</Link></div>
        </aside>
        <section className={cn("min-w-0 flex-1", activeView === "overview" ? "bg-[#111b20]" : "bg-[#272d31]")}>
          <header className="sticky top-0 z-20 border-b border-[#d2a45f]/70 bg-[linear-gradient(135deg,#624522_0%,#4a341f_55%,#352719_100%)] px-4 py-4 shadow-[0_12px_32px_-24px_rgba(218,165,86,.8)] backdrop-blur-xl sm:px-6 lg:h-[116px] lg:px-8">
            {activeView === "knowledge" ? <div className="relative overflow-hidden rounded-xl border border-[#d3a65f]/75 bg-[linear-gradient(110deg,rgba(133,91,42,.72),rgba(86,61,34,.68))] px-5 py-3 shadow-[inset_0_1px_0_rgba(255,231,183,.12),0_14px_36px_-28px_rgba(0,0,0,.95)]">
              <div className="pointer-events-none absolute inset-y-0 right-[12%] w-1/2 opacity-35 [background-image:repeating-radial-gradient(ellipse_at_center,transparent_0,transparent_12px,rgba(28,160,224,.3)_13px,transparent_14px)]" />
              <div className="relative flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div className="min-w-0"><h1 className="text-xl font-medium text-white sm:text-2xl">业务知识与交付规范</h1><p className="mt-1.5 max-w-3xl text-xs leading-5 text-slate-300">标准化业务知识、交付规范与可复用的业务 Playbook，赋能量化业务场景的高效落地与一致交付。</p></div><div className="flex shrink-0 gap-3"><span className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#9d733b]/60 bg-black/10 px-4 text-xs text-cyan-300"><Download className="h-4 w-4" />导出目录</span><span className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-500 px-4 text-xs font-medium text-white shadow-[0_8px_24px_-12px_rgba(59,130,246,.9)]"><Plus className="h-4 w-4" />新建规范</span></div></div>
            </div> : activeView === "resources" ? <div className="relative overflow-hidden rounded-xl border border-[#d3a65f]/75 bg-[linear-gradient(110deg,rgba(133,91,42,.72),rgba(86,61,34,.68))] px-5 py-4 shadow-[inset_0_1px_0_rgba(255,231,183,.12),0_14px_36px_-28px_rgba(0,0,0,.95)]"><div className="pointer-events-none absolute inset-y-0 right-[12%] w-1/2 opacity-35 [background-image:repeating-radial-gradient(ellipse_at_center,transparent_0,transparent_12px,rgba(28,160,224,.3)_13px,transparent_14px)]" /><div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><div className="flex items-center gap-4"><h1 className="text-2xl font-medium text-white">支撑资源</h1><span className="text-xs tracking-[.12em] text-[#ead5b0]">INFRASTRUCTURE &amp; SUPPORT RESOURCES</span></div><p className="mt-2 text-xs text-[#f0ddbd]">观测底层基础资源、梳理状态、告警与故障定位信息，保障平台稳定运行。</p></div><div className="flex shrink-0 gap-3"><button type="button" onClick={refresh} disabled={isRefreshing} className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#e1b66e]/60 bg-black/10 px-4 text-xs text-[#fff0d0]"><RefreshCcw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />刷新</button><span className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#e1b66e]/60 bg-black/10 px-4 text-xs text-[#fff0d0]"><Download className="h-4 w-4" />导出巡检</span></div></div></div> : <div className="flex items-center justify-between gap-4 rounded-xl border border-[#d3a65f]/75 bg-[linear-gradient(110deg,rgba(133,91,42,.72),rgba(86,61,34,.68))] px-5 py-4 shadow-[inset_0_1px_0_rgba(255,231,183,.12),0_14px_36px_-28px_rgba(0,0,0,.95)]"><div className="flex min-w-0 items-center gap-4"><span className="text-[#ffe0a5] lg:hidden [&>svg]:h-5 [&>svg]:w-5">{activeItem.icon}</span><h1 className="truncate text-xl font-semibold text-white sm:text-2xl">{activeItem.label}</h1><span className="hidden h-6 w-px bg-[#e0ba7c]/60 sm:block" /><span className="hidden text-xs tracking-wide text-[#ead5b0] sm:block">{activeEnglish}</span></div><div className="flex items-center gap-3"><span className="hidden text-xs text-[#ead5b0] md:inline">数据更新时间：{formatDate(data.generatedAt)}</span><Button aria-label="刷新知识状态" title="刷新知识状态" variant="outline" size="icon" onClick={refresh} disabled={isRefreshing} className="h-9 w-9 border-[#e1b66e]/65 bg-black/10 text-[#ffe0a5] hover:bg-black/20"><RefreshCcw className={cn("h-4 w-4", isRefreshing && "animate-spin")} /></Button></div></div>}
            <div className="mt-3 flex gap-2 overflow-x-auto lg:hidden">{VIEW_ITEMS.map((item) => <button key={item.id} type="button" onClick={() => changeView(item.id as ViewId)} className={cn("shrink-0 rounded-lg border px-3 py-2 text-xs", activeView === item.id ? "border-[#c89550]/60 bg-[#b77b35]/15 text-[#f4cf91]" : "border-slate-700/60 text-slate-400")}>{item.label}</button>)}</div>
          </header>

      <main id={subNavPanelId(activeView)} role="tabpanel" aria-labelledby={subNavTabId(activeView)} tabIndex={0} className="platform-content mx-auto max-w-[1480px] space-y-6 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
        {error && <div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-500">{error}</div>}
        {activeView === "overview" && <GrayOverviewView data={data} groupNameById={groupNameById} onViewChange={changeView} onOpenCapability={openCapability} onOpenGroup={openGroup} />}
        {activeView === "capabilities" && <CapabilitiesView data={data} groupNameById={groupNameById} keyword={keyword} groupFilter={groupFilter} statusFilter={statusFilter} onKeywordChange={setKeyword} onGroupFilterChange={setGroupFilter} onStatusFilterChange={setStatusFilter} onOpen={openCapability} />}
        {activeView === "knowledge" && <KnowledgeView data={data} groupNameById={groupNameById} onOpen={openCapability} />}
        {activeView === "resources" && <ResourcesView data={data} />}
        <CapabilityDetailSheet capability={selectedCapability} groupName={selectedCapability ? groupNameById.get(selectedCapability.groupId) ?? selectedCapability.groupId : ""} open={sheetOpen} onOpenChange={setSheetOpen} />
      </main>
        </section>
      </div>
    </div>
  );
}
