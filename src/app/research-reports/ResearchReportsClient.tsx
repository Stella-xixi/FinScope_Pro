"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpenCheck,
  CircleDot,
  Database,
  FileText,
  Gauge,
  Home,
  Loader2,
  Play,
  Radar,
  RefreshCw,
  Rss,
  Send,
  ShieldAlert,
  Sparkle,
  Sparkles,
  TriangleAlert,
  Workflow,
} from "lucide-react";
import { subNavPanelId, subNavTabId } from "@/components/layout/SubNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import type {
  ResearchAutomationDashboard,
  ResearchReportSnapshot,
} from "@/lib/quant/research-reports";
import {
  ResearchMetricCard,
  ResearchSectionHeader,
  ResearchStatusBadge,
  riskClass,
  riskLabel,
  scoreTone,
} from "./ResearchConsolePrimitives";
import { ResearchReportLibrary } from "./ResearchReportLibrary";
import { ResearchInsightsView } from "./ResearchInsightsView";
import { ResearchAutomationView } from "./ResearchAutomationView";
import { formatResearchTime, reportCandidates, reportCoverage, reportRisks } from "./researchViewModel";

export type ResearchView = "overview" | "reports" | "insights" | "automation";

type Props = {
  initialData: ResearchAutomationDashboard;
  initialView?: ResearchView;
};

type ApiResponse<T> = { success: boolean; data?: T; error?: string; message?: string };

const VIEW_ITEMS: { id: ResearchView; label: string; icon: ReactNode }[] = [
  { id: "overview", label: "研究总览", icon: <Gauge className="h-4 w-4" /> },
  { id: "reports", label: "报告库", icon: <FileText className="h-4 w-4" /> },
  { id: "insights", label: "主题洞察", icon: <Radar className="h-4 w-4" /> },
  { id: "automation", label: "源与自动化", icon: <Workflow className="h-4 w-4" /> },
];

function isResearchView(value: string | null): value is ResearchView {
  return VIEW_ITEMS.some((item) => item.id === value);
}

function LatestResearchCard({ report, onOpenReports, onSend, isSending }: {
  report: ResearchReportSnapshot;
  onOpenReports: () => void;
  onSend: () => void;
  isSending: boolean;
}) {
  const candidates = reportCandidates(report);
  const coverage = reportCoverage(report);
  const risks = reportRisks(report);
  return (
    <article className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_24px_54px_-40px_hsl(var(--shadow-color)/0.6)]">
      <div className="border-b border-border/50 bg-[radial-gradient(circle_at_top_right,hsl(var(--primary)/0.12),transparent_42%),hsl(var(--card))] p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 max-w-3xl"><div className="flex flex-wrap items-center gap-2"><Badge className={cn("hover:bg-inherit", riskClass(report.riskLevel))}>{riskLabel(report.riskLevel)}</Badge><Badge variant="outline" className="text-muted-foreground">{formatResearchTime(report.createdAt)}</Badge></div><h3 className="mt-3 text-xl font-black leading-8 text-foreground">{report.title}</h3><p className="mt-2 text-sm leading-7 text-muted-foreground">{report.summary}</p></div>
          <div className="shrink-0 text-left sm:text-right"><p className={cn("text-4xl font-black tabular-nums", scoreTone(report.score))}>{report.score}</p><p className="mt-1 text-[11px] text-muted-foreground">研究评分 / 100</p></div>
        </div>
      </div>
      <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <p className="text-[10px] font-bold tracking-[0.14em] text-primary">CORE RECOMMENDATION</p><p className="mt-2 text-base font-bold leading-7 text-foreground">{report.recommendation}</p>
          <div className="mt-5 grid grid-cols-3 gap-2"><div className="rounded-lg bg-muted/45 p-3"><p className="text-[10px] text-muted-foreground">候选标的</p><p className="mt-1 text-lg font-black text-foreground">{candidates.length}</p></div><div className="rounded-lg bg-muted/45 p-3"><p className="text-[10px] text-muted-foreground">股票池覆盖</p><p className="mt-1 text-lg font-black text-foreground">{coverage ? `${Math.round(coverage.coverageRatio * 100)}%` : "-"}</p></div><div className="rounded-lg bg-muted/45 p-3"><p className="text-[10px] text-muted-foreground">复核事项</p><p className="mt-1 text-lg font-black text-foreground">{risks.length}</p></div></div>
          {candidates.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{candidates.slice(0, 5).map((candidate) => <Badge key={`${candidate.symbol}-${candidate.name}`} variant="outline" className="bg-background/60">{candidate.name} · {candidate.symbol}</Badge>)}</div>}
        </div>
        <div className="space-y-2"><p className="text-xs font-bold text-foreground">证据快照</p>{report.evidence.map((evidence) => <div key={`${evidence.source}-${evidence.capturedAt}`} className="flex items-center justify-between gap-3 rounded-lg border border-border/50 bg-background/55 px-3 py-2.5"><span className="truncate text-xs font-medium text-foreground">{evidence.source}</span><ResearchStatusBadge status={evidence.status} /></div>)}</div>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-border/50 bg-muted/20 px-5 py-4 sm:px-6"><Button onClick={onOpenReports}>阅读完整报告 <ArrowRight className="h-4 w-4" /></Button><Button variant="outline" onClick={onSend} disabled={isSending}>{isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}推送报告</Button></div>
    </article>
  );
}

function ResearchPipeline({ data }: { data: ResearchAutomationDashboard }) {
  const stages = [
    { label: "定义范围", caption: "SCOPE", detail: `${data.summary.watchlists} 个观察池已落库`, status: data.summary.watchlists ? "available" : "unavailable", icon: <Rss className="h-4 w-4" /> },
    { label: "采集证据", caption: "EVIDENCE", detail: `${data.providerMatrix.filter((item) => item.status !== "disabled" && item.status !== "unavailable").length} 个来源可参与`, status: data.providerMatrix.some((item) => item.status === "available") ? "available" : "partial", icon: <Database className="h-4 w-4" /> },
    { label: "合成报告", caption: "SYNTHESIS", detail: data.summary.reports ? `${data.summary.reports} 份报告已沉淀` : "等待首次生成", status: data.summary.reports ? "completed" : "disabled", icon: <BookOpenCheck className="h-4 w-4" /> },
    { label: "交付复核", caption: "DELIVERY", detail: `${data.summary.activeChannels} 个通道 · ${data.recentDeliveries.length} 条回执`, status: data.recentDeliveries[0]?.status ?? (data.summary.activeChannels ? "configured" : "disabled"), icon: <Bell className="h-4 w-4" /> },
  ];
  return (
    <div className="grid gap-3 md:grid-cols-4">
      {stages.map((stage, index) => (
        <article key={stage.label} className="group relative overflow-hidden rounded-2xl border border-[#263c47] bg-[#0a171e]/90 p-4 transition-colors hover:border-[#3e5966]">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#e1ad5c]/45 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
          <div className="flex items-start justify-between gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#334b56] bg-[#12242d] text-[#e1ad5c]">{stage.icon}</span>
            <span className="font-mono text-[10px] tracking-[0.18em] text-[#607681]">0{index + 1}</span>
          </div>
          <p className="mt-4 text-[9px] font-semibold tracking-[0.2em] text-[#8ba0aa]">{stage.caption}</p>
          <h3 className="mt-1 text-sm font-semibold text-slate-100">{stage.label}</h3>
          <p className="mt-1.5 min-h-10 text-xs leading-5 text-slate-400">{stage.detail}</p>
          <div className="mt-3"><ResearchStatusBadge status={stage.status} /></div>
          {index < stages.length - 1 && <span className="absolute -right-2.5 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border border-[#39505b] bg-[#0b171d] text-[#d8a555] md:flex"><ArrowRight className="h-3 w-3" /></span>}
        </article>
      ))}
    </div>
  );
}

function OverviewView({ data, onViewChange, onSend, isSending }: {
  data: ResearchAutomationDashboard;
  onViewChange: (view: ResearchView) => void;
  onSend: (reportId?: string) => void;
  isSending: boolean;
}) {
  const latest = data.latestReports[0] ?? null;
  const availableProviders = data.providerMatrix.filter((provider) => provider.status === "available" || provider.status === "partial").length;
  const dryRunChannels = data.notificationChannels.filter((channel) => channel.isDryRun).length;
  const latestRun = data.recentRuns[0] ?? null;
  const uniqueSymbols = new Set(data.watchlists.flatMap((watchlist) => watchlist.symbols)).size;
  const completedRuns = data.recentRuns.filter((run) => run.status === "completed").length;
  const readinessSignals = [
    data.summary.watchlists > 0,
    availableProviders > 0,
    data.summary.activeChannels > 0,
    data.watchlists.some((watchlist) => watchlist.status === "active" || watchlist.status === "available"),
  ];
  const readiness = Math.round((readinessSignals.filter(Boolean).length / readinessSignals.length) * 100);
  const readyToRun = data.summary.watchlists > 0 && availableProviders > 0;
  return (
    <div className="space-y-6 sm:space-y-7">
      <section data-overview-hero className="relative overflow-hidden rounded-[28px] border border-[#344954] bg-[radial-gradient(circle_at_82%_12%,rgba(216,165,85,.16),transparent_30%),linear-gradient(135deg,#0d1d25_0%,#0a171e_58%,#111d20_100%)] shadow-[0_28px_70px_-54px_rgba(0,0,0,.95)]">
        <div aria-hidden="true" className="absolute inset-0 opacity-[.07] [background-image:linear-gradient(rgba(255,255,255,.18)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.18)_1px,transparent_1px)] [background-size:34px_34px] [mask-image:linear-gradient(to_right,black,transparent_72%)]" />
        <div className="relative grid xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex min-w-0 flex-col justify-center px-5 py-7 sm:px-7 sm:py-9 lg:px-9">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="border-[#d9a85d]/35 bg-[#d9a85d]/10 text-[#efc780]">RESEARCH INTELLIGENCE</Badge>
              <ResearchStatusBadge status={readyToRun ? "available" : "partial"} label={latest ? "研究样本已就绪" : readyToRun ? "系统可生成" : "仍需配置"} />
            </div>
            <h2 className="mt-5 max-w-3xl text-2xl font-semibold tracking-[-0.035em] text-white sm:text-[2rem] sm:leading-[1.2] lg:text-[2.35rem]">
              {latest ? "把最新研究证据，转化为可复核的决策线索" : "证据链路已接通，下一步生成首份研究日报"}
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#9fb0b9] sm:text-[15px]">
              聚合观察池、行情覆盖、候选筛选与交付回执；所有结论都保留证据来源和人工复核边界，不输出确定性交易指令。
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button onClick={() => onViewChange(latest ? "reports" : "automation")} className="border border-[#efc67b]/70 bg-[#d9a85d] text-[#11191d] hover:bg-[#e6b86e]">
                {latest ? "打开最新报告" : "检查生成条件"}<ArrowRight className="h-4 w-4" />
              </Button>
              <span className="inline-flex items-center gap-2 text-xs text-[#7f949f]"><CircleDot className="h-3.5 w-3.5 text-emerald-400" />{latestRun ? `最近运行：${formatResearchTime(latestRun.startedAt)}` : "当前尚无运行记录"}</span>
            </div>
          </div>

          <aside className="border-t border-[#31434c] bg-[#071218]/55 p-5 sm:p-6 xl:border-l xl:border-t-0">
            <div className="flex items-center justify-between gap-4">
              <div><p className="text-[10px] font-semibold tracking-[0.2em] text-[#7f949f]">SYSTEM READINESS</p><h3 className="mt-1.5 text-base font-semibold text-slate-100">运行准备度</h3></div>
              <div aria-label={`运行准备度 ${readiness}%`} className="relative flex h-[92px] w-[92px] shrink-0 items-center justify-center rounded-full p-[7px]" style={{ background: `conic-gradient(#d9a85d ${readiness}%, #21343d ${readiness}% 100%)` }}>
                <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[#09171e]"><span className="text-2xl font-semibold tabular-nums text-white">{readiness}</span><span className="text-[9px] tracking-wider text-[#718690]">PERCENT</span></div>
              </div>
            </div>
            <div className="mt-5 space-y-3">
              {[
                ["研究范围", `${data.summary.watchlists} 个观察池`, data.summary.watchlists > 0],
                ["证据来源", `${availableProviders}/${data.providerMatrix.length} 可参与`, availableProviders > 0],
                ["交付通道", `${data.summary.activeChannels} 个已配置`, data.summary.activeChannels > 0],
              ].map(([label, value, ready]) => <div key={String(label)} className="flex items-center justify-between gap-3 border-b border-[#20333c] pb-2.5 last:border-0 last:pb-0"><span className="flex items-center gap-2 text-xs text-[#92a5ae]"><span className={cn("h-1.5 w-1.5 rounded-full", ready ? "bg-emerald-400" : "bg-amber-400")} />{label}</span><span className="text-xs font-medium text-slate-200">{value}</span></div>)}
            </div>
          </aside>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <ResearchMetricCard icon={<Rss className="h-4 w-4" />} label="观察池" value={data.summary.watchlists} helper={`${uniqueSymbols} 个去重核心标的`} tone="blue" />
        <ResearchMetricCard icon={<FileText className="h-4 w-4" />} label="累计报告" value={data.summary.reports} helper={`${data.latestReports.length} 份近期报告可读`} tone={data.summary.reports ? "emerald" : "slate"} />
        <ResearchMetricCard icon={<Bell className="h-4 w-4" />} label="推送通道" value={data.summary.activeChannels} helper={`${dryRunChannels} 个为 dry-run`} tone="violet" />
        <ResearchMetricCard icon={<Activity className="h-4 w-4" />} label="近期运行" value={data.recentRuns.length} helper={`${completedRuns} 次完成`} tone={data.recentRuns.length ? "emerald" : "slate"} />
      </section>

      <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <ResearchSectionHeader eyebrow="RESEARCH PIPELINE" title="研究生产链路" description="从范围定义到证据采样、报告合成与交付复核，每一步都保留真实状态。" />
          <ResearchPipeline data={data} />
        </div>
        <aside className="rounded-2xl border border-[#2b404b] bg-[linear-gradient(145deg,#0d1b22,#09161c)] p-5 shadow-[0_20px_50px_-42px_rgba(0,0,0,.95)]">
          <div className="flex items-center justify-between"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d9a85d]/10 text-[#e4b86f]"><Sparkle className="h-4 w-4" /></span><span className="text-[10px] tracking-[0.18em] text-[#6f838d]">NEXT MOVE</span></div>
          <h3 className="mt-4 text-base font-semibold text-slate-100">{latest ? "复核最新报告中的候选与风险" : readyToRun ? "可以开始首次证据采样" : "先补齐生成前置条件"}</h3>
          <p className="mt-2 text-xs leading-6 text-slate-400">{latest ? `最新报告评分 ${latest.score}，建议先查看证据快照与人工复核项。` : readyToRun ? "观察范围和数据源已可参与运行，生成后将沉淀候选、评分与复核清单。" : "进入源与自动化页面，检查观察池、数据源与推送通道状态。"}</p>
          <button type="button" onClick={() => onViewChange(latest ? "reports" : "automation")} className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-[#e4b86f] transition-colors hover:text-[#f4d49d]">{latest ? "查看研究摘要" : "查看链路配置"}<ArrowRight className="h-3.5 w-3.5" /></button>
        </aside>
      </section>

      {latest ? <section className="space-y-4"><ResearchSectionHeader eyebrow="LATEST BRIEF" title="最新研究摘要" description="优先展示最新评分、建议、候选、覆盖率和证据状态。" action={<Button variant="ghost" size="sm" onClick={() => onViewChange("reports")}>查看全部报告 <ArrowRight className="h-3.5 w-3.5" /></Button>} /><LatestResearchCard report={latest} onOpenReports={() => onViewChange("reports")} onSend={() => onSend(latest.id)} isSending={isSending} /></section> : (
        <section className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
          <div className="rounded-2xl border border-dashed border-[#3a5360] bg-[#0a171e]/80 px-6 py-8 sm:px-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#d9a85d]/30 bg-[#d9a85d]/10 text-[#e5b970]"><Sparkles className="h-5 w-5" /></span><div><p className="text-[10px] font-semibold tracking-[0.18em] text-[#d9a85d]">FIRST REPORT</p><h3 className="mt-1.5 text-lg font-semibold text-slate-100">首份日报将建立可追溯的研究基线</h3><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">自动写入候选标的、覆盖率、综合评分、风险等级、证据状态与人工复核清单。</p></div></div>
            <div className="mt-6 grid gap-2 sm:grid-cols-3">{["候选与评分", "证据与覆盖", "风险与复核"].map((item, index) => <div key={item} className="flex items-center gap-2 rounded-xl border border-[#263b45] bg-[#0c1b22] px-3 py-3 text-xs text-slate-300"><span className="font-mono text-[10px] text-[#d9a85d]">0{index + 1}</span>{item}</div>)}</div>
          </div>
          <div className="rounded-2xl border border-[#2b404b] bg-[#0a171e] p-5"><div className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-amber-400" /><h3 className="text-sm font-semibold text-slate-100">研究边界</h3></div><div className="mt-4 space-y-3">{["仅使用已接入的 market-data 与股票池事实", "ClickHouse 异常时回退 TimescaleDB", "未启用的新闻源不会生成事件结论", "日报不构成确定性买卖指令"].map((item) => <div key={item} className="flex items-start gap-2 text-xs leading-5 text-slate-400"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#d9a85d]" />{item}</div>)}</div></div>
        </section>
      )}

      <section className="grid gap-5 xl:grid-cols-2">
        <div className="space-y-4"><ResearchSectionHeader eyebrow="WATCHLIST" title="研究范围" description="当前日报覆盖的股票池、标的和市场。" /><div className="space-y-3">{data.watchlists.map((watchlist) => <article key={watchlist.id} className="rounded-2xl border border-[#2b414c] bg-[#09171e] p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-semibold text-slate-100">{watchlist.name}</h3><p className="mt-1 truncate font-mono text-[10px] text-[#718690]">{watchlist.universeId ?? "未绑定股票池"}</p></div><ResearchStatusBadge status={watchlist.status} /></div><p className="mt-3 text-xs leading-6 text-slate-400">{watchlist.description}</p><div className="mt-4 flex flex-wrap gap-1.5">{watchlist.symbols.map((symbol) => <Badge key={symbol} variant="outline" className="border-[#344b56] bg-[#10212a] font-mono text-[10px] text-slate-300">{symbol}</Badge>)}{watchlist.markets.map((market) => <Badge key={market} className="bg-[#d9a85d]/10 text-[10px] text-[#e2b56e] hover:bg-[#d9a85d]/10">{market}</Badge>)}</div></article>)}</div></div>
        <div className="space-y-4"><ResearchSectionHeader eyebrow="SOURCE READINESS" title="证据源状态" description="生成前明确来源的可用、降级或未启用边界。" action={<Button variant="outline" size="sm" onClick={() => onViewChange("automation")} className="border-[#354c57] bg-[#0d1c23] text-slate-200 hover:bg-[#142730]">查看链路</Button>} /><div className="grid gap-2 sm:grid-cols-2">{data.providerMatrix.map((provider) => <article key={provider.id} className="rounded-2xl border border-[#2b414c] bg-[#09171e] p-4"><div className="flex items-start justify-between gap-2"><h3 className="text-sm font-semibold text-slate-100">{provider.name}</h3><ResearchStatusBadge status={provider.status} /></div><p className="mt-2 text-xs leading-5 text-slate-400">{provider.detail}</p></article>)}</div></div>
      </section>
    </div>
  );
}

export default function ResearchReportsClient({ initialData, initialView = "overview" }: Props) {
  const [view, setView] = useState<ResearchView>(initialView);
  const [data, setData] = useState(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [pendingDelivery, setPendingDelivery] = useState<{ reportId?: string } | null>(null);
  const sendInFlightRef = useRef(false);

  const updateUrl = useCallback((nextView: ResearchView) => {
    const url = new URL(window.location.href);
    if (nextView === "overview") url.searchParams.delete("view");
    else url.searchParams.set("view", nextView);
    window.history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  const changeView = useCallback((nextView: ResearchView) => {
    setView(nextView);
    updateUrl(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [updateUrl]);

  useEffect(() => {
    const applyLocation = () => {
      const requested = new URL(window.location.href).searchParams.get("view");
      setView(isResearchView(requested) ? requested : "overview");
    };
    applyLocation();
    window.addEventListener("popstate", applyLocation);
    return () => window.removeEventListener("popstate", applyLocation);
  }, []);

  const refresh = async () => {
    setIsRefreshing(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/research/reports", { cache: "no-store" });
      const payload = await response.json() as ApiResponse<ResearchAutomationDashboard>;
      if (!response.ok || !payload.success || !payload.data) throw new Error(payload.message || payload.error || "刷新失败");
      setData(payload.data);
      setFeedback({ type: "success", message: "研究状态已刷新" });
    } catch (error) {
      setFeedback({ type: "error", message: error instanceof Error ? error.message : String(error) });
    } finally {
      setIsRefreshing(false);
    }
  };

  const runDailyReport = async () => {
    setIsRunning(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/research/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "run-daily-report", dryRun: true }) });
      const payload = await response.json() as ApiResponse<ResearchAutomationDashboard>;
      if (!response.ok || !payload.success || !payload.data) throw new Error(payload.message || payload.error || "生成日报失败");
      setData(payload.data);
      setFeedback({ type: "success", message: "研究日报已生成，证据与 dry-run 推送记录已保存" });
    } catch (error) {
      setFeedback({ type: "error", message: error instanceof Error ? error.message : String(error) });
    } finally {
      setIsRunning(false);
    }
  };

  const requestReportDelivery = (reportId?: string) => {
    if (sendInFlightRef.current || isSending) return;
    setPendingDelivery({ reportId });
  };

  const sendReport = async (reportId?: string) => {
    if (sendInFlightRef.current) return;
    sendInFlightRef.current = true;
    setIsSending(true);
    setPendingDelivery(null);
    setFeedback(null);
    try {
      const response = await fetch("/api/research/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send-latest-report",
          reportId,
          dryRun: false,
          confirmed: true,
          idempotencyKey: crypto.randomUUID(),
        }),
      });
      const payload = await response.json() as ApiResponse<ResearchAutomationDashboard>;
      if (!response.ok || !payload.success || !payload.data) throw new Error(payload.message || payload.error || "推送失败");
      setData(payload.data);
      setFeedback({ type: "success", message: "推送请求已完成，回执已更新" });
    } catch (error) {
      setFeedback({ type: "error", message: error instanceof Error ? error.message : String(error) });
    } finally {
      sendInFlightRef.current = false;
      setIsSending(false);
    }
  };

  const latestRun = data.recentRuns[0] ?? null;
  const generatedAt = data.generatedAt ?? latestRun?.finishedAt ?? latestRun?.startedAt ?? null;
  const pendingReport = pendingDelivery
    ? data.latestReports.find((report) => report.id === pendingDelivery.reportId) ?? data.latestReports[0] ?? null
    : null;
  const liveChannels = data.notificationChannels.filter((channel) => !channel.isDryRun);
  const activeItem = VIEW_ITEMS.find((item) => item.id === view) ?? VIEW_ITEMS[0];
  const activeEnglish = {
    overview: "RESEARCH OVERVIEW",
    reports: "REPORT LIBRARY",
    insights: "TOPIC INSIGHTS",
    automation: "SOURCE & AUTOMATION",
  }[view];
  return (
    <div className="dark research-knowledge-shell min-h-dvh overflow-x-hidden bg-[#071015] text-slate-100">
      <div className="flex min-h-dvh w-full">
        <aside className="sticky top-0 hidden h-dvh w-[226px] shrink-0 self-start border-r border-[#a77c42]/65 bg-[linear-gradient(135deg,#624522_0%,#4a341f_55%,#352719_100%)] px-4 py-5 shadow-[16px_0_40px_-28px_rgba(219,162,79,.45)] lg:flex lg:flex-col">
          <Link href="/" className="flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-white/[.05]">
            <Image src="/finscope-logo.png" alt="FinScope Pro" width={42} height={42} className="h-10 w-10 rounded-xl" priority />
            <div className="min-w-0"><p className="truncate text-[15px] font-semibold tracking-tight text-[#fff0cf]">FinScope Pro</p><p className="mt-0.5 text-[10px] tracking-[0.08em] text-[#dbc39c]">RESEARCH OS</p></div>
          </Link>

          <div className="my-6 h-px bg-gradient-to-r from-transparent via-[#d2a45f]/70 to-transparent" />
          <p className="px-3 text-[9px] font-semibold tracking-[0.22em] text-[#d8ad6e]">RESEARCH WORKSPACE</p>
          <nav role="tablist" aria-label="投研报告视图" aria-orientation="vertical" className="mt-3 space-y-1.5">
            {VIEW_ITEMS.map((item) => (
              <button
                key={item.id}
                id={subNavTabId(item.id)}
                type="button"
                role="tab"
                aria-selected={view === item.id}
                aria-controls={subNavPanelId(item.id)}
                onClick={() => changeView(item.id)}
                className={cn(
                  "group relative flex w-full items-center gap-3 overflow-hidden rounded-xl border px-3 py-3 text-left text-sm transition-all",
                  view === item.id
                    ? "border-[#d5a45d]/70 bg-[#b77b35]/20 text-[#ffe1a5] shadow-[inset_0_0_18px_rgba(239,185,100,.12)]"
                    : "border-transparent text-[#ead7b7] hover:border-[#c59755]/35 hover:bg-white/[.04] hover:text-[#fff0cf]",
                )}
              >
                {view === item.id && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-[#e0ad5c]" />}
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg transition-colors [&>svg]:h-4 [&>svg]:w-4", view === item.id ? "bg-[#f0c985]/12 text-[#ffe0a5]" : "bg-black/10 text-[#d9bf96] group-hover:text-[#fff0cf]")}>{item.icon}</span>
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="mt-auto space-y-3">
            <div className="rounded-2xl border border-[#b78b4f]/35 bg-black/10 p-4">
              <div className="flex items-center justify-between"><span className="text-[10px] tracking-[0.14em] text-[#d8ad6e]">WORKSPACE STATUS</span><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,.65)]" /></div>
              <p className="mt-3 text-xs text-[#ead7b7]"><span className="font-semibold text-[#f1cf91]">{data.summary.watchlists}</span> 个观察池 · <span className="font-semibold text-[#f1cf91]">{data.summary.reports}</span> 份报告</p>
              <p className="mt-1 text-[10px] text-[#c6ab82]">更新于 {formatResearchTime(generatedAt)}</p>
            </div>
            <Link href="/" className="flex items-center justify-center gap-2 rounded-xl border border-[#d7aa64]/75 bg-[#8d602e]/35 px-3 py-2.5 text-xs text-[#fff0cf] transition-colors hover:bg-[#a87332]/55"><ArrowLeft className="h-3.5 w-3.5" />返回工作台</Link>
          </div>
        </aside>

        <section className="relative min-w-0 flex-1 bg-[radial-gradient(circle_at_78%_-8%,rgba(211,159,76,.09),transparent_25rem),#0b151a]">
          <header className="platform-header sticky top-0 z-30 h-[72px] border-b border-[#d2a45f]/70 bg-[linear-gradient(135deg,#624522_0%,#4a341f_55%,#352719_100%)] px-3 shadow-[0_12px_32px_-24px_rgba(218,165,86,.8)] backdrop-blur-xl sm:px-6 lg:px-8">
            <div className="mx-auto flex h-full max-w-[1480px] items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Link href="/" aria-label="返回工作台" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#e1b66e]/55 bg-black/10 text-[#ffe0a5] lg:hidden"><Home className="h-4 w-4" /></Link>
                <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#e1b66e]/55 bg-black/10 text-[#ffe0a5] sm:flex lg:hidden [&>svg]:h-4 [&>svg]:w-4">{activeItem.icon}</span>
                <div className="min-w-0"><div className="flex items-center gap-3"><h1 className="truncate text-base font-semibold text-white sm:text-lg">{activeItem.label}</h1><span className="hidden h-4 w-px bg-[#e0ba7c]/60 sm:block" /><span className="hidden font-mono text-[9px] tracking-[0.18em] text-[#ead5b0] sm:block">{activeEnglish}</span></div><p className="mt-0.5 hidden text-[10px] text-[#dbc39c] xl:block">证据驱动 · 可复核 · 可交付</p></div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="mr-1 hidden text-[10px] text-[#ead5b0] xl:inline">更新 {formatResearchTime(generatedAt)}</span>
                <Button aria-label="刷新研究状态" title="刷新研究状态" variant="outline" size="icon" onClick={refresh} disabled={isRefreshing || isRunning || isSending} className="h-9 w-9 rounded-xl border-[#e1b66e]/65 bg-black/10 text-[#ffe0a5] hover:bg-black/20 hover:text-white"><RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")} /></Button>
                <Button aria-label="生成研究日报" title="生成研究日报" size="sm" onClick={runDailyReport} disabled={isRunning || isRefreshing || isSending} className="h-9 rounded-xl border border-[#e2b66f]/70 bg-[#d9a85d] px-3 text-xs font-semibold text-[#10181c] shadow-[0_8px_22px_-14px_rgba(217,168,93,.8)] hover:bg-[#e5b970] sm:px-4">{isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}<span className="hidden sm:inline">生成日报</span></Button>
              </div>
            </div>
          </header>

          <nav aria-label="移动端投研视图" className="sticky top-[72px] z-20 flex gap-1 overflow-x-auto border-b border-[#d2a45f]/55 bg-[linear-gradient(135deg,#59401f_0%,#49331e_58%,#352719_100%)] px-3 py-2 shadow-[0_10px_24px_-20px_rgba(218,165,86,.75)] backdrop-blur-xl lg:hidden">
            {VIEW_ITEMS.map((item) => <button key={item.id} type="button" aria-pressed={view === item.id} onClick={() => changeView(item.id)} className={cn("shrink-0 rounded-lg px-3 py-2 text-[11px] font-medium transition-colors", view === item.id ? "bg-[#d9a85d]/18 text-[#ffe0a5]" : "text-[#d5bd98] hover:bg-white/[.05] hover:text-[#fff0cf]")}>{item.label}</button>)}
          </nav>

          <main id={subNavPanelId(view)} role="tabpanel" aria-labelledby={subNavTabId(view)} tabIndex={0} className={cn("platform-content research-reports-content mx-auto max-w-[1480px] space-y-6 px-3 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8", `research-view-${view}`)}>
            {feedback && <div role="status" className={cn("rounded-xl border px-4 py-3 text-sm", feedback.type === "success" ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400" : "border-red-500/25 bg-red-500/10 text-red-400")}>{feedback.message}</div>}
            {view === "overview" && <OverviewView data={data} onViewChange={changeView} onSend={requestReportDelivery} isSending={isSending} />}
            {view === "reports" && <ResearchReportLibrary reports={data.latestReports} onOpenAutomation={() => changeView("automation")} onSend={requestReportDelivery} isSending={isSending} />}
            {view === "insights" && <ResearchInsightsView data={data} />}
            {view === "automation" && <ResearchAutomationView data={data} onSend={requestReportDelivery} isSending={isSending} />}
            {latestRun?.status === "running" && <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-xl border border-blue-500/25 bg-[#0c1b22] px-4 py-3 text-sm text-blue-400 shadow-xl"><Loader2 className="h-4 w-4 animate-spin" />日报正在运行</div>}
          </main>
        </section>
      </div>

      <AlertDialog
        open={Boolean(pendingDelivery)}
        onOpenChange={(open) => {
          if (!open && !isSending) setPendingDelivery(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
              <TriangleAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <AlertDialogTitle>确认真实推送研究报告</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3 text-left leading-6">
              <span className="block">
                即将推送“{pendingReport?.title ?? "最新研究报告"}”。该操作会调用真实通知通道，不是 dry-run。
              </span>
              <span className="block rounded-lg border border-border/70 bg-muted/45 px-3 py-2 text-xs text-foreground">
                {liveChannels.length > 0
                  ? `目标：${liveChannels.map((channel) => `${channel.name}${channel.target ? `（${channel.target}）` : ""}`).join("、")}`
                  : "当前未发现非 dry-run 通道；服务端仍会按已保存的通道配置执行并返回回执。"}
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSending}>取消</AlertDialogCancel>
            <AlertDialogAction
              disabled={isSending || !pendingReport}
              onClick={(event) => {
                event.preventDefault();
                if (!pendingReport) return;
                void sendReport(pendingReport.id);
              }}
              className="bg-amber-600 text-white hover:bg-amber-700"
            >
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              确认并推送
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
