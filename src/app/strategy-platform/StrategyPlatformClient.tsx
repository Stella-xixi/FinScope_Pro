"use client";

import {
  Fragment,
  type FormEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  CircleStop,
  GitBranch,
  Loader2,
  Pause,
  Play,
  RefreshCcw,
  Search,
  ShieldCheck,
  SkipForward,
  SquareStack,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ListPlus,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import * as Dialog from "@radix-ui/react-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCompactDate as formatDate } from "@/components/quant/console-primitives";
import { cn } from "@/lib/utils";
import type {
  StrategyAutoFillIngestionStartResult,
  StrategyCatalogItem,
  StrategyDashboardData,
  StrategyDividendEvent,
  StrategyFactorCatalogItem,
  StrategyFactorDefinition,
  StrategyFoundationComponent,
  StrategyHistoryIngestionResult,
  StrategyIngestionJob,
  StrategyLocalKlineBar,
  StrategyLocalKlineResponse,
  StrategyRealtimeQuote,
  StrategySectorCapitalFlowDetail,
  StrategySectorCapitalFlowItem,
  StrategySectorCapitalFlowMarketSummary,
  StrategyUniverse,
  StrategyUniverseMember,
  StrategyUniverseMembersPage,
} from "@/lib/quant/strategies";
import { FinancialKnowledgeView } from "./FinancialKnowledgeView";
import { UniverseView } from "./UniverseView";
import { FactorCatalogView } from "./FactorCatalogView";
import { FoundationView } from "./FoundationView";
import { SectorCapitalFlowView } from "./SectorCapitalFlowView";
import styles from "./strategy-platform.module.css";
import {
  type StrategyView,
  type IngestionRangeMode,
  API_BASE,
  INGESTION_BATCH_SIZE,
  INGESTION_LOG_LIMIT,
  statusLabel,
  statusClass,
  scanStatusClass,
  scanStatusLabel,
  riskClass,
  strategyKindLabel,
  strategyKindClass,
  ruleStatusClass,
  ruleStatusLabel,
  previewRules,
  dataStatusText,
  formatMetric,
  formatDataDate,
  formatDateTime,
  formatIntradayTime,
  todayInputValue,
  addDaysInputValue,
  formatDuration,
  finiteNumber,
  formatNumberValue,
  formatSignedNumberValue,
  formatLargeValue,
  formatSignedPercent,
  formatPercentValue,
  signedToneClass,
  trendLabel,
  trendClass,
  liquidityLabel,
  liquiditySubLabel,
  valuationSummary,
  isEtfUniverse,
  jobStatusLabel,
  jobStatusClass,
  ingestionControlLabel,
  ingestionRangeLabel,
  findLatestUniverseBatchJob,
  findLatestAutoFillJob,
  findLatestRunningAutoFillChildJob,
  ingestionControlJobId,
  numberFromUnknown,
  stringFromUnknown,
  isStaleRunningIngestionJob,
  ingestionProgress,
  ingestionBatchRangeLabel,
  ingestionSymbolPreview,
  ingestionErrorPreview,
  SUB_NAV_ITEMS,
} from "./strategy-platform-helpers";

type Props = { initialData: StrategyDashboardData };
const STRATEGY_VIEWS = new Set<StrategyView>([
  "universe",
  "catalog",
  "factors",
  "sectorFlow",
  "foundation",
  "knowledge",
  "scans",
  "compare",
]);
const STRATEGY_VIEW_META: Record<
  StrategyView,
  { eyebrow: string; title: string; description: string }
> = {
  universe: {
    eyebrow: "RESEARCH UNIVERSE",
    title: "股票池",
    description: "维护研究标的、行情覆盖与基础数据同步状态。",
  },
  catalog: {
    eyebrow: "STRATEGY LIBRARY",
    title: "策略目录",
    description: "沉淀可复用策略方案、研究规则与验证入口。",
  },
  factors: {
    eyebrow: "FACTOR RESEARCH",
    title: "因子目录",
    description: "连接数据层、因子定义、策略蓝图和质量门。",
  },
  sectorFlow: {
    eyebrow: "CAPITAL FLOW",
    title: "板块资金",
    description: "观察板块热度、量能、强弱与资金连续性。",
  },
  foundation: {
    eyebrow: "DATA FOUNDATION",
    title: "基础组件",
    description: "检查行情、日历、因子仓库和数据质量基础设施。",
  },
  knowledge: {
    eyebrow: "FINANCIAL WIKI",
    title: "金融知识",
    description: "组织金融口径、研究流程、风险规则与来源证据。",
  },
  scans: {
    eyebrow: "PARAMETER LAB",
    title: "参数扫描",
    description: "验证策略参数组合并追踪扫描任务。",
  },
  compare: {
    eyebrow: "RESULT REVIEW",
    title: "结果对比",
    description: "比较参数组合、收益、回撤与稳定性。",
  },
};
const STRATEGY_NAV_CODE: Record<string, string> = {
  universe: "POOL",
  catalog: "PLAN",
  factors: "FACTOR",
  sectorFlow: "FLOW",
  foundation: "BASE",
  knowledge: "WIKI",
};

function isStrategyView(value: string | null): value is StrategyView {
  return Boolean(value && STRATEGY_VIEWS.has(value as StrategyView));
}
function StrategySelector({
  templates,
  selectedId,
  keyword,
  onKeywordChange,
  onSelect,
}: {
  templates: StrategyCatalogItem[];
  selectedId: string;
  keyword: string;
  onKeywordChange: (v: string) => void;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={keyword}
            onChange={(e) => onKeywordChange(e.target.value)}
            aria-label="搜索策略运行实例"
            placeholder="搜索策略、参数、端点..."
            className="h-9 border-slate-200 bg-white pl-9"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {templates.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onSelect(t.id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-md border px-3 py-2 text-left transition-colors",
              selectedId === t.id
                ? "border-blue-200 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
            )}
          >
            <span
              className={cn(
                "text-sm font-medium",
                selectedId === t.id ? "text-blue-700" : "text-slate-700",
              )}
            >
              {t.name}
            </span>
            <span
              className={cn(
                "rounded-full border px-1.5 py-0 text-[10px] font-medium",
                statusClass(t.status),
              )}
            >
              {statusLabel(t.status)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Strategy asset card ────────────────────────────────────────
function StrategyCard({
  strategy,
  onClick,
}: {
  strategy: StrategyCatalogItem;
  onClick: () => void;
}) {
  const paramPreview = strategy.parameterSchema
    .slice(0, 3)
    .map((p) => `${p.label}=${p.value}${p.unit ?? ""}`)
    .join("  ");
  const rules = previewRules(strategy);
  const missingCount = strategy.dataReadiness?.missing.length ?? 0;

  return (
    <article
      onClick={onClick}
      className="group relative flex min-h-[250px] cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50/40"
    >
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-1",
          strategy.status === "ready"
            ? "bg-emerald-400"
            : strategy.status === "research"
              ? "bg-blue-400"
              : "bg-amber-400",
        )}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                strategyKindClass(strategy.kind),
              )}
            >
              {strategyKindLabel(strategy.kind)}
            </span>
            <span className="text-[11px] text-slate-400">
              {strategy.family} · {strategy.timeframe}
            </span>
          </div>
          <h3 className="mt-3 truncate text-base font-bold text-slate-900 transition-colors group-hover:text-blue-700">
            {strategy.name}
          </h3>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
            missingCount > 0
              ? "border-amber-200 bg-amber-50 text-amber-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700",
          )}
        >
          {dataStatusText(strategy)}
        </span>
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500">
        {strategy.description}
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {rules.map((rule) => (
          <span
            key={rule.label}
            className={cn(
              "rounded-md border px-2 py-1 text-[11px] font-medium",
              ruleStatusClass(rule.dataStatus),
            )}
          >
            {rule.label}
          </span>
        ))}
      </div>

      <div className="mt-auto grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 border-t border-slate-100 pt-4">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            参数口径
          </p>
          <p className="mt-1 truncate font-mono text-xs text-slate-600">
            {paramPreview || "-"}
          </p>
          <p className="mt-1 truncate text-[11px] text-slate-400">
            {strategy.rankingRules?.[0] ?? strategy.readiness.label}
          </p>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-400 transition-all group-hover:border-blue-200 group-hover:bg-blue-50 group-hover:text-blue-600">
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>
    </article>
  );
}

// ─── Main Page ─────────────────────────────────────────────────
export default function StrategyPlatformClient({ initialData }: Props) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [selectedId, setSelectedId] = useState(
    initialData.templates[0]?.id ?? "",
  );
  const [view, setView] = useState<StrategyView>("universe");
  const [keyword, setKeyword] = useState("");
  const [symbol, setSymbol] = useState(
    initialData.templates[0]?.defaultSymbols[0] ?? "",
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [runningScanId, setRunningScanId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [dialogStrategy, setDialogStrategy] =
    useState<StrategyCatalogItem | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const switchView = useCallback(
    (nextView: StrategyView, historyMode: "push" | "replace" = "push") => {
      setView(nextView);
      const url = new URL(window.location.href);
      if (nextView === "universe") url.searchParams.delete("view");
      else url.searchParams.set("view", nextView);
      window.history[historyMode === "push" ? "pushState" : "replaceState"](
        {},
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [],
  );

  useEffect(() => {
    const applyLocation = () => {
      const requested = new URL(window.location.href).searchParams.get("view");
      setView(isStrategyView(requested) ? requested : "universe");
    };
    applyLocation();
    window.addEventListener("popstate", applyLocation);
    return () => window.removeEventListener("popstate", applyLocation);
  }, []);

  const filteredTemplates = useMemo(() => {
    const lower = keyword.trim().toLowerCase();
    return data.templates.filter((t) => {
      if (!lower) return true;
      return [
        t.id,
        t.name,
        t.family,
        strategyKindLabel(t.kind),
        t.description,
        t.capabilityId,
        ...t.defaultSymbols,
        ...t.dataDependencies,
        ...t.riskControls,
        ...(t.selectionRules ?? []).flatMap((rule) => [
          rule.label,
          rule.description,
        ]),
        ...(t.entryRules ?? []).flatMap((rule) => [
          rule.label,
          rule.description,
        ]),
        ...(t.exitRules ?? []).flatMap((rule) => [
          rule.label,
          rule.description,
        ]),
        ...(t.rankingRules ?? []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(lower);
    });
  }, [data.templates, keyword]);

  const families = useMemo(
    () => Array.from(new Set(data.templates.map((t) => t.family))),
    [data.templates],
  );
  const [familyFilter, setFamilyFilter] = useState<string | null>(null);
  const displayTemplates = familyFilter
    ? filteredTemplates.filter((t) => t.family === familyFilter)
    : filteredTemplates;

  const selectedTemplate =
    data.templates.find((t) => t.id === selectedId) ??
    filteredTemplates[0] ??
    data.templates[0] ??
    null;

  const comparisonResults = (selectedTemplate?.latestScanRun?.results ?? [])
    .filter((r) => r.status === "success")
    .slice()
    .sort(
      (a, b) =>
        (b.metrics.totalReturnPct ?? -Infinity) -
        (a.metrics.totalReturnPct ?? -Infinity),
    );

  const refresh = async () => {
    setIsRefreshing(true);
    setToast(null);
    try {
      const r = await fetch(`${API_BASE}/api/quant/strategies`, {
        cache: "no-store",
      });
      const payload = await r.json();
      if (!r.ok || !payload.success)
        throw new Error(payload.error ?? "刷新失败");
      setData(payload.data);
      if (
        !payload.data.templates.some(
          (t: StrategyCatalogItem) => t.id === selectedId,
        )
      ) {
        setSelectedId(payload.data.templates[0]?.id ?? "");
      }
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const createStrategyWorkspace = async () => {
    const strategy = dialogStrategy || selectedTemplate;
    if (!strategy || isCreating) return;
    setIsCreating(true);
    setToast(null);
    try {
      const pr = await fetch(`${API_BASE}/api/quant/strategies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId: strategy.id, symbol }),
      });
      const pp = await pr.json();
      if (!pr.ok || !pp.success)
        throw new Error(pp.error ?? "生成策略提示失败");
      const projectId = `project-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
      const { name, prompt, capabilityId } = pp.data as {
        name: string;
        prompt: string;
        capabilityId: string;
      };
      const cr = await fetch(`${API_BASE}/api/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          name,
          initialPrompt: prompt,
          capabilityId,
        }),
      });
      const cp = await cr.json();
      if (!cr.ok || !cp.success)
        throw new Error(cp.error ?? "创建策略工作空间失败");
      const createdId = cp.data?.id ?? projectId;
      await fetch(`${API_BASE}/api/chat/${createdId}/act`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction: prompt,
          isInitialPrompt: true,
          capabilityId,
          capabilitySelectionSource: "manual",
        }),
      }).catch(() => null);
      router.push(`/${createdId}/chat`);
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : String(error),
      });
      setIsCreating(false);
    }
  };

  const runScan = async (scanId: string) => {
    if (!selectedTemplate || runningScanId) return;
    setRunningScanId(scanId);
    setToast(null);
    try {
      const r = await fetch(`${API_BASE}/api/quant/strategies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "run-scan",
          templateId: selectedTemplate.id,
          scanId,
          symbol,
        }),
      });
      const payload = await r.json();
      if (!r.ok || !payload.success)
        throw new Error(payload.error ?? "参数扫描失败");
      setToast({
        type: "success",
        message: `扫描任务已加入队列：${payload.data.id}`,
      });
      await refresh();
      switchView("scans");
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setRunningScanId(null);
    }
  };

  const addUniverseMember = async (universeId: string, query: string) => {
    if (isAddingMember) return;
    setIsAddingMember(true);
    setToast(null);
    try {
      const r = await fetch(`${API_BASE}/api/quant/strategies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add-universe-member",
          universeId,
          query,
          syncHistory: false,
        }),
      });
      const payload = await r.json();
      if (!r.ok || !payload.success)
        throw new Error(payload.error ?? "加入股票池失败");
      await refresh();
      const member = payload.data?.member;
      setToast({
        type: "success",
        message: `${member?.name ?? member?.symbol ?? query} 已加入股票池`,
      });
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setIsAddingMember(false);
    }
  };

  const selectTemplate = (id: string) => {
    setSelectedId(id);
    const t = data.templates.find((tmpl) => tmpl.id === id);
    if (t) setSymbol(t.defaultSymbols[0] ?? "");
  };

  const activeNavId = SUB_NAV_ITEMS.some((item) => item.id === view)
    ? view
    : "catalog";
  const currentView = STRATEGY_VIEW_META[view];

  return (
    <div className={cn("platform-shell", styles.theme)}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <div className="relative h-12 w-12 shrink-0 drop-shadow-[0_5px_7px_rgba(151,96,19,.22)]">
            <Image
              src="/pi-agent-mark.svg"
              alt="FinScope Pro Logo"
              fill
              sizes="48px"
              className="object-contain"
              priority
            />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-bold tracking-tight text-[#211f1c]">
              FinScope Pro平台
            </h1>
            <p className="mt-0.5 truncate text-[10px] text-[#77716a]">
              金融研究智能策略平台
            </p>
          </div>
        </div>

        <nav
          className="relative flex-1 overflow-y-auto px-3 py-4"
          aria-label="策略平台导航"
        >
          <p className={styles.navGroupLabel}>研究资产</p>
          <div className="mt-2 space-y-1">
            {SUB_NAV_ITEMS.slice(0, 3).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchView(item.id as StrategyView)}
                aria-current={activeNavId === item.id ? "page" : undefined}
                className={cn(
                  styles.navItem,
                  activeNavId === item.id && styles.navItemActive,
                )}
              >
                <span className={styles.navIcon}>{item.icon}</span>
                <span>{item.label}</span>
                <span className={styles.navMeta}>
                  {STRATEGY_NAV_CODE[item.id]}
                </span>
              </button>
            ))}
          </div>

          <p className={cn(styles.navGroupLabel, "mt-5")}>数据与知识</p>
          <div className="mt-2 space-y-1">
            {SUB_NAV_ITEMS.slice(3).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchView(item.id as StrategyView)}
                aria-current={activeNavId === item.id ? "page" : undefined}
                className={cn(
                  styles.navItem,
                  activeNavId === item.id && styles.navItemActive,
                )}
              >
                <span className={styles.navIcon}>{item.icon}</span>
                <span>{item.label}</span>
                <span className={styles.navMeta}>
                  {STRATEGY_NAV_CODE[item.id]}
                </span>
              </button>
            ))}
          </div>
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.statusCard}>
            <div className="flex items-center justify-between gap-2 px-3 pt-3">
              <span className="text-xs font-semibold text-[#37322d]">
                策略资产状态
              </span>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
            </div>
            <div className="mt-2 divide-y divide-[#eee8df] px-3 text-[11px] text-[#777068]">
              <div className="flex items-center justify-between py-2">
                <span>可用策略</span>
                <span className="font-semibold text-[#4f9554]">
                  {data.summary.readyTemplates}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span>跟踪标的</span>
                <span className="font-semibold text-[#5f574f]">
                  {data.summary.trackedSymbols}
                </span>
              </div>
              <div className="py-2 text-[#8d857c]">
                更新于 {formatDate(data.generatedAt)}
              </div>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="mt-4 h-10 w-full justify-center gap-2.5 rounded-lg border-[#ded7ce] bg-[#fffdfa] text-[#5e5750] hover:bg-[#f5efe7] hover:text-[#342f2a]"
          >
            <Link
              href="/"
              aria-label="返回系统首页"
              onClick={(event) => {
                event.preventDefault();
                window.location.assign("/");
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="text-xs">返回上层系统</span>
            </Link>
          </Button>
        </div>
      </aside>

      <div className={styles.workspace}>
        <header className={styles.header}>
          <div className="flex min-w-0 items-center gap-4">
            <div className="min-w-0">
              <h2
                id="strategy-view-title"
                className="truncate text-xl font-bold tracking-tight text-[#24211e] md:text-2xl"
              >
                <span className="md:hidden">策略平台 · </span>
                {currentView.title}
              </h2>
              <p className="mt-1 hidden truncate text-xs text-[#77716a] sm:block">
                {currentView.description}
              </p>
            </div>
            <p className="hidden truncate border-l border-[#ddd6cc] pl-4 text-xs text-[#77716a] xl:block">
              {currentView.eyebrow}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge
              variant="outline"
              className="hidden border-[#dec493] bg-[#fff8eb] text-[#9a6815] sm:inline-flex"
            >
              {data.summary.templates} 个策略模板
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={refresh}
              disabled={isRefreshing}
              className="h-9 w-9 rounded-lg p-0 text-[#625b53] hover:bg-[#f1ebe2]"
              aria-label="刷新策略平台数据"
            >
              <RefreshCcw
                className={cn("h-4 w-4", isRefreshing && "animate-spin")}
              />
            </Button>
          </div>
        </header>

        <nav className={styles.mobileNav} aria-label="策略平台视图">
          {SUB_NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => switchView(item.id as StrategyView)}
              aria-current={activeNavId === item.id ? "page" : undefined}
              className={cn(
                styles.mobileNavItem,
                activeNavId === item.id && styles.mobileNavItemActive,
              )}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <main
          className={cn("platform-content", styles.main)}
          id="strategy-main-content"
          role="tabpanel"
          aria-labelledby="strategy-view-title"
          tabIndex={0}
        >
          <div
            className={cn(styles.content, "space-y-5")}
            data-strategy-view={view}
          >
            {toast && (
              <div
                className={cn(
                  "rounded-md border px-4 py-3 text-sm shadow-sm",
                  toast.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-red-200 bg-red-50 text-red-700",
                )}
              >
                {toast.message}
              </div>
            )}
            {/* ── Universe Tab ─────────────────────────────── */}
            {view === "universe" && (
              <UniverseView
                data={data}
                isAdding={isAddingMember}
                onAdd={addUniverseMember}
              />
            )}

            {/* ── Catalog Tab: Strategy Plan Library ────────── */}
            {view === "catalog" && (
              <>
                <section className={styles.catalogHero}>
                  <div className="relative z-[1] flex flex-col gap-4 border-b border-[#ebe4da] px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-[#2d2924]">
                          策略方案资产库
                        </h2>
                        <Badge
                          variant="outline"
                          className="border-[#dfc495] bg-[#fff8eb] text-[#9a6815]"
                        >
                          {data.summary.activeVersions} 个活跃版本
                        </Badge>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-[#6b645c]">
                        统一查看研究假设、规则口径、数据准备度与验证记录，并从目录直接进入参数实验。
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#81786f]">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      目录数据已同步
                    </div>
                  </div>
                  <div className="relative z-[1] grid grid-cols-2 lg:grid-cols-4">
                    {[
                      ["策略模板", data.summary.templates, "覆盖核心研究方向"],
                      [
                        "可直接使用",
                        data.summary.readyTemplates,
                        "数据与规则已就绪",
                      ],
                      [
                        "策略工作区",
                        data.summary.strategyWorkspaces,
                        "持续研究与复盘",
                      ],
                      [
                        "数据依赖",
                        data.summary.dataDependencies,
                        "统一追踪准备度",
                      ],
                    ].map(([label, value, helper]) => (
                      <div key={String(label)} className={styles.metricCard}>
                        <p className="text-xs font-medium text-[#746d65]">
                          {label}
                        </p>
                        <p className="mt-2 text-2xl font-bold tabular-nums text-[#2d2924]">
                          {value}
                        </p>
                        <p className="mt-1 text-[11px] text-[#91887f]">
                          {helper}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Search + family filter (merged) */}
                <div className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative min-w-0 flex-1 sm:min-w-[260px]">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        aria-label="搜索策略方案"
                        placeholder="搜索选股条件、买入卖出、DDE、均线..."
                        className="h-9 rounded-lg border-slate-200/80 bg-white pl-9 shadow-sm"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-0.5 rounded-lg border border-slate-200/80 bg-slate-50 p-0.5 shadow-sm">
                      <button
                        type="button"
                        onClick={() => setFamilyFilter(null)}
                        className={cn(
                          "relative rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150",
                          !familyFilter
                            ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/50"
                            : "text-slate-500 hover:text-slate-700",
                        )}
                      >
                        全部
                        <span className="ml-1 text-slate-400 tabular-nums">
                          {data.templates.length}
                        </span>
                      </button>
                      {families.map((fam) => {
                        const count = data.templates.filter(
                          (t) => t.family === fam,
                        ).length;
                        return (
                          <button
                            key={fam}
                            type="button"
                            onClick={() => setFamilyFilter(fam)}
                            className={cn(
                              "relative rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150",
                              familyFilter === fam
                                ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/50"
                                : "text-slate-500 hover:text-slate-700",
                            )}
                          >
                            {fam}
                            <span className="ml-1 text-slate-400 tabular-nums">
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Filter active indicator */}
                  {familyFilter && (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <div className="h-1 w-1 rounded-full bg-blue-400" />
                      已筛选{" "}
                      <span className="font-semibold text-slate-700">
                        {familyFilter}
                      </span>
                      <button
                        type="button"
                        onClick={() => setFamilyFilter(null)}
                        className="ml-1 text-slate-400 hover:text-slate-600 underline underline-offset-2"
                      >
                        清除
                      </button>
                      <span className="text-slate-300">·</span>
                      <span className="tabular-nums">
                        {displayTemplates.length} 个策略方案
                      </span>
                    </div>
                  )}
                </div>

                {/* Strategy asset matrix */}
                {displayTemplates.length === 0 ? (
                  <EmptyState
                    title={
                      keyword || familyFilter
                        ? "没有匹配的策略方案"
                        : "暂无策略方案"
                    }
                    description={
                      keyword ? "尝试其他关键词" : "请运行策略扫描生成模板数据"
                    }
                    className="border-0"
                  />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                    {displayTemplates.map((t) => (
                      <StrategyCard
                        key={t.id}
                        strategy={t}
                        onClick={() => {
                          setDialogStrategy(t);
                          setSymbol(t.defaultSymbols[0] ?? "");
                          setDialogOpen(true);
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* Strategy Detail Dialog */}
                <Dialog.Root open={dialogOpen} onOpenChange={setDialogOpen}>
                  <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
                    <Dialog.Content className="fixed left-[50%] top-[50%] z-50 max-h-[85vh] w-[96vw] max-w-[680px] translate-x-[-50%] translate-y-[-50%] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
                      {dialogStrategy && (
                        <div className="flex max-h-[85vh] flex-col">
                          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
                            <div>
                              <Dialog.Title className="text-lg font-bold text-slate-900">
                                {dialogStrategy.name}
                              </Dialog.Title>
                              <Dialog.Description className="mt-1 text-sm text-slate-500">
                                {dialogStrategy.family} ·{" "}
                                {dialogStrategy.timeframe} ·{" "}
                                {dialogStrategy.readiness.summary}
                              </Dialog.Description>
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "rounded-full border px-2 py-0.5 text-xs font-medium",
                                  statusClass(dialogStrategy.status),
                                )}
                              >
                                {statusLabel(dialogStrategy.status)}
                              </span>
                              <span
                                className={cn(
                                  "rounded-full border px-2 py-0.5 text-xs font-medium",
                                  riskClass(dialogStrategy.readiness.riskLevel),
                                )}
                              >
                                {dialogStrategy.readiness.score}分
                              </span>
                              <Dialog.Close className="ml-2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600">
                                <X className="h-5 w-5" />
                              </Dialog.Close>
                            </div>
                          </div>

                          <div className="flex-1 space-y-6 overflow-y-auto p-6">
                            <p className="text-sm leading-6 text-slate-600">
                              {dialogStrategy.description}
                            </p>

                            {dialogStrategy.selectionRules?.length ? (
                              <section>
                                <h4 className="mb-3 text-sm font-semibold text-slate-900">
                                  选股条件
                                </h4>
                                <div className="grid gap-2 sm:grid-cols-2">
                                  {dialogStrategy.selectionRules.map((rule) => (
                                    <div
                                      key={rule.label}
                                      className="rounded-lg border border-slate-200 bg-white p-3"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-sm font-semibold text-slate-900">
                                          {rule.label}
                                        </p>
                                        <span
                                          className={cn(
                                            "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                                            ruleStatusClass(rule.dataStatus),
                                          )}
                                        >
                                          {ruleStatusLabel(rule.dataStatus)}
                                        </span>
                                      </div>
                                      <p className="mt-1 text-xs leading-5 text-slate-500">
                                        {rule.description}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </section>
                            ) : null}

                            {dialogStrategy.entryRules?.length ||
                            dialogStrategy.exitRules?.length ? (
                              <section>
                                <h4 className="mb-3 text-sm font-semibold text-slate-900">
                                  买入与卖出价格计划
                                </h4>
                                <div className="grid gap-3 md:grid-cols-2">
                                  {dialogStrategy.entryRules?.length ? (
                                    <div className="rounded-lg border border-slate-200">
                                      <div className="border-b border-slate-100 px-4 py-2 text-sm font-semibold text-slate-900">
                                        买入/成本控制
                                      </div>
                                      <div className="divide-y divide-slate-100">
                                        {dialogStrategy.entryRules.map(
                                          (rule) => (
                                            <div
                                              key={rule.label}
                                              className="px-4 py-3"
                                            >
                                              <div className="flex items-center justify-between gap-2">
                                                <p className="text-sm font-medium text-slate-800">
                                                  {rule.label}
                                                </p>
                                                <span
                                                  className={cn(
                                                    "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                                                    ruleStatusClass(
                                                      rule.dataStatus,
                                                    ),
                                                  )}
                                                >
                                                  {ruleStatusLabel(
                                                    rule.dataStatus,
                                                  )}
                                                </span>
                                              </div>
                                              <p className="mt-1 text-xs leading-5 text-slate-500">
                                                {rule.description}
                                              </p>
                                            </div>
                                          ),
                                        )}
                                      </div>
                                    </div>
                                  ) : null}
                                  {dialogStrategy.exitRules?.length ? (
                                    <div className="rounded-lg border border-slate-200">
                                      <div className="border-b border-slate-100 px-4 py-2 text-sm font-semibold text-slate-900">
                                        卖出/风控退出
                                      </div>
                                      <div className="divide-y divide-slate-100">
                                        {dialogStrategy.exitRules.map(
                                          (rule) => (
                                            <div
                                              key={rule.label}
                                              className="px-4 py-3"
                                            >
                                              <div className="flex items-center justify-between gap-2">
                                                <p className="text-sm font-medium text-slate-800">
                                                  {rule.label}
                                                </p>
                                                <span
                                                  className={cn(
                                                    "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                                                    ruleStatusClass(
                                                      rule.dataStatus,
                                                    ),
                                                  )}
                                                >
                                                  {ruleStatusLabel(
                                                    rule.dataStatus,
                                                  )}
                                                </span>
                                              </div>
                                              <p className="mt-1 text-xs leading-5 text-slate-500">
                                                {rule.description}
                                              </p>
                                            </div>
                                          ),
                                        )}
                                      </div>
                                    </div>
                                  ) : null}
                                </div>
                              </section>
                            ) : null}

                            {dialogStrategy.rankingRules?.length ? (
                              <section>
                                <h4 className="mb-2 text-sm font-semibold text-slate-900">
                                  排序与输出
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                  {dialogStrategy.rankingRules.map((rule) => (
                                    <span
                                      key={rule}
                                      className="rounded-md border border-blue-100 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700"
                                    >
                                      {rule}
                                    </span>
                                  ))}
                                </div>
                              </section>
                            ) : null}

                            {dialogStrategy.dataReadiness ? (
                              <section>
                                <h4 className="mb-3 text-sm font-semibold text-slate-900">
                                  数据可用性
                                </h4>
                                <div className="grid gap-3 md:grid-cols-2">
                                  <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 p-4">
                                    <p className="mb-2 text-xs font-semibold text-emerald-700">
                                      已具备
                                    </p>
                                    <div className="space-y-1 text-xs leading-5 text-emerald-800">
                                      {dialogStrategy.dataReadiness.ready.map(
                                        (item) => (
                                          <p key={item}>{item}</p>
                                        ),
                                      )}
                                    </div>
                                  </div>
                                  <div className="rounded-lg border border-amber-100 bg-amber-50/70 p-4">
                                    <p className="mb-2 text-xs font-semibold text-amber-700">
                                      待补齐
                                    </p>
                                    <div className="space-y-1 text-xs leading-5 text-amber-800">
                                      {dialogStrategy.dataReadiness.missing
                                        .length ? (
                                        dialogStrategy.dataReadiness.missing.map(
                                          (item) => <p key={item}>{item}</p>,
                                        )
                                      ) : (
                                        <p>暂无关键缺口</p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                {dialogStrategy.dataReadiness.notes.length ? (
                                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
                                    {dialogStrategy.dataReadiness.notes.map(
                                      (item) => (
                                        <p key={item}>{item}</p>
                                      ),
                                    )}
                                  </div>
                                ) : null}
                              </section>
                            ) : null}

                            <section>
                              <h4 className="mb-3 text-sm font-semibold text-slate-900">
                                参数配置
                              </h4>
                              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                                {dialogStrategy.parameterSchema.map((p) => (
                                  <div
                                    key={p.key}
                                    className="flex items-start justify-between gap-4 px-4 py-3 text-sm"
                                  >
                                    <span className="shrink-0 font-medium text-slate-700">
                                      {p.label}
                                    </span>
                                    <div className="text-right">
                                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-900">
                                        {p.value}
                                        {p.unit ?? ""}
                                      </span>
                                      <p className="mt-0.5 text-xs text-slate-400">
                                        {p.description}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </section>

                            <section>
                              <h4 className="mb-2 text-sm font-semibold text-slate-900">
                                默认标的
                              </h4>
                              <div className="flex flex-wrap gap-2">
                                {dialogStrategy.defaultSymbols.map((sym) => (
                                  <span
                                    key={sym}
                                    className="rounded-md bg-slate-100 px-2.5 py-1.5 font-mono text-xs font-medium text-slate-700"
                                  >
                                    {sym}
                                  </span>
                                ))}
                              </div>
                            </section>

                            <div className="grid gap-6 sm:grid-cols-2">
                              <section>
                                <h4 className="mb-2 text-sm font-semibold text-slate-900">
                                  评估指标
                                </h4>
                                <div className="flex flex-wrap gap-1.5">
                                  {dialogStrategy.evaluationMetrics.map((m) => (
                                    <span
                                      key={m}
                                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700"
                                    >
                                      {m}
                                    </span>
                                  ))}
                                </div>
                              </section>
                              <section>
                                <h4 className="mb-2 text-sm font-semibold text-slate-900">
                                  数据依赖
                                </h4>
                                <div className="space-y-1">
                                  {dialogStrategy.dataDependencies.map((ep) => (
                                    <code
                                      key={ep}
                                      className="block truncate rounded bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-600"
                                    >
                                      {ep}
                                    </code>
                                  ))}
                                </div>
                              </section>
                            </div>

                            <section>
                              <h4 className="mb-2 text-sm font-semibold text-slate-900">
                                护栏与限制
                              </h4>
                              <div className="space-y-2 rounded-lg border border-slate-200 p-4 text-sm">
                                {dialogStrategy.riskControls.map((item) => (
                                  <div
                                    key={item}
                                    className="flex gap-2 text-slate-700"
                                  >
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                                    <span>{item}</span>
                                  </div>
                                ))}
                                {dialogStrategy.limitations.map((item) => (
                                  <div
                                    key={item}
                                    className="rounded-md border border-amber-100 bg-amber-50 px-3 py-2 text-amber-800"
                                  >
                                    {item}
                                  </div>
                                ))}
                              </div>
                            </section>

                            {dialogStrategy.backtestArchives.length > 0 && (
                              <section>
                                <h4 className="mb-3 text-sm font-semibold text-slate-900">
                                  回测归档
                                </h4>
                                <div className="grid gap-3 sm:grid-cols-2">
                                  {dialogStrategy.backtestArchives.map((a) => (
                                    <div
                                      key={a.id}
                                      className="rounded-lg border border-slate-200 p-4"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-sm font-semibold text-slate-900">
                                          {a.title}
                                        </p>
                                        <Badge
                                          variant="outline"
                                          className="text-[10px]"
                                        >
                                          {a.status}
                                        </Badge>
                                      </div>
                                      <p className="mt-1 text-xs text-slate-500">
                                        {a.symbol} · {a.period}
                                      </p>
                                      <div className="mt-3 grid grid-cols-2 gap-3">
                                        <div className="rounded-md bg-slate-50 px-3 py-2">
                                          <p className="text-[11px] text-slate-400">
                                            累计收益
                                          </p>
                                          <p
                                            className={cn(
                                              "mt-0.5 text-lg font-bold tabular-nums",
                                              parseFloat(
                                                String(
                                                  a.metrics.totalReturnPct ?? 0,
                                                ),
                                              ) >= 0
                                                ? "text-red-600"
                                                : "text-emerald-600",
                                            )}
                                          >
                                            {a.metrics.totalReturnPct ?? "-"}%
                                          </p>
                                        </div>
                                        <div className="rounded-md bg-slate-50 px-3 py-2">
                                          <p className="text-[11px] text-slate-400">
                                            最大回撤
                                          </p>
                                          <p className="mt-0.5 text-lg font-bold tabular-nums text-emerald-600">
                                            {a.metrics.maxDrawdownPct ?? "-"}%
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </section>
                            )}

                            {dialogStrategy.linkedWorkspaces.length > 0 && (
                              <section>
                                <h4 className="mb-2 text-sm font-semibold text-slate-900">
                                  关联工作空间
                                </h4>
                                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                                  {dialogStrategy.linkedWorkspaces.map((ws) => (
                                    <Link
                                      key={ws.id}
                                      href={`/${ws.id}/chat`}
                                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-slate-50"
                                    >
                                      <div className="min-w-0">
                                        <p className="font-medium text-slate-900">
                                          {ws.name}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                          {ws.capabilityId} ·{" "}
                                          {formatDate(
                                            ws.updatedAt ?? ws.createdAt,
                                          )}
                                        </p>
                                      </div>
                                      <ArrowRight className="h-4 w-4 text-slate-300" />
                                    </Link>
                                  ))}
                                </div>
                              </section>
                            )}
                          </div>

                          <div className="shrink-0 border-t border-slate-100 bg-slate-50/80 px-6 py-4">
                            <div className="flex items-center gap-3">
                              <Input
                                value={symbol}
                                onChange={(e) => setSymbol(e.target.value)}
                                aria-label="策略标的代码"
                                placeholder="输入标的代码，例如 510300"
                                className="h-10 max-w-[180px] bg-white"
                              />
                              <Button
                                onClick={createStrategyWorkspace}
                                disabled={isCreating}
                                className="flex-1 bg-blue-600 text-white hover:bg-blue-700"
                              >
                                {isCreating ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Play className="h-4 w-4" />
                                )}
                                基于此策略生成工作空间
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}
                    </Dialog.Content>
                  </Dialog.Portal>
                </Dialog.Root>
              </>
            )}

            {view === "factors" && <FactorCatalogView data={data} />}

            {view === "sectorFlow" && <SectorCapitalFlowView data={data} />}

            {view === "foundation" && (
              <FoundationView data={data} onRefresh={refresh} />
            )}

            {view === "knowledge" && <FinancialKnowledgeView />}

            {/* ── Scans & Compare: Single-template view ──────── */}
            {(view === "scans" || view === "compare") && (
              <>
                <StrategySelector
                  templates={filteredTemplates}
                  selectedId={selectedId}
                  keyword={keyword}
                  onKeywordChange={setKeyword}
                  onSelect={selectTemplate}
                />
                {!selectedTemplate && !filteredTemplates.length ? (
                  <EmptyState
                    title="暂无策略模板"
                    description="请运行策略扫描生成模板数据"
                    className="border-0"
                  />
                ) : selectedTemplate ? (
                  <>
                    {/* Template overview header */}
                    <div className="rounded-lg border border-slate-200 bg-white p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-bold text-slate-950">
                              {selectedTemplate.name}
                            </h2>
                            <Badge
                              variant="outline"
                              className={riskClass(
                                selectedTemplate.readiness.riskLevel,
                              )}
                            >
                              {selectedTemplate.readiness.label}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={statusClass(selectedTemplate.status)}
                            >
                              {statusLabel(selectedTemplate.status)}
                            </Badge>
                          </div>
                          <p className="mt-2 text-sm leading-6 text-slate-600">
                            {selectedTemplate.description}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* ── Tab: Scans ──────────────────────────── */}
                    {view === "scans" && (
                      <div className="space-y-4">
                        {selectedTemplate.parameterScans.length === 0 ? (
                          <EmptyState
                            title="暂无参数扫描"
                            description="当前策略未配置参数扫描矩阵"
                            className="border-0"
                          />
                        ) : (
                          selectedTemplate.parameterScans.map((scan) => (
                            <div
                              key={scan.id}
                              className="rounded-lg border border-slate-200 bg-white p-5"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <h3 className="font-semibold text-slate-950">
                                    {scan.name}
                                  </h3>
                                  <p className="mt-1 text-sm text-slate-600">
                                    {scan.objective}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge
                                    variant="outline"
                                    className={scanStatusClass(scan.status)}
                                  >
                                    {scanStatusLabel(scan.status)}
                                  </Badge>
                                  <Button
                                    size="sm"
                                    variant={
                                      scan.status === "available"
                                        ? "default"
                                        : "outline"
                                    }
                                    onClick={() => runScan(scan.id)}
                                    disabled={
                                      scan.status !== "available" ||
                                      Boolean(runningScanId)
                                    }
                                    className={
                                      scan.status === "available"
                                        ? "bg-blue-600 text-white hover:bg-blue-700"
                                        : ""
                                    }
                                  >
                                    {runningScanId === scan.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Play className="h-4 w-4" />
                                    )}
                                    加入队列
                                  </Button>
                                </div>
                              </div>
                              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                                {scan.grid.map((item) => (
                                  <div
                                    key={item.key}
                                    className="rounded-md bg-slate-50 p-3"
                                  >
                                    <p className="text-xs font-medium text-slate-500">
                                      {item.key}
                                    </p>
                                    <p className="mt-2 text-sm font-semibold text-slate-950">
                                      {item.values
                                        .map((v) => `${v}${item.unit ?? ""}`)
                                        .join(" / ")}
                                    </p>
                                  </div>
                                ))}
                              </div>
                              <div className="mt-4 grid gap-3 md:grid-cols-2">
                                <div>
                                  <p className="text-xs font-medium text-slate-500">
                                    观测指标
                                  </p>
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    {scan.metrics.map((m) => (
                                      <span
                                        key={m}
                                        className="rounded bg-blue-50 px-2 py-1 text-xs text-blue-700"
                                      >
                                        {m}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <p className="text-xs font-medium text-slate-500">
                                    执行护栏 · {scan.sampleSize} 组
                                  </p>
                                  <div className="mt-2 space-y-1 text-xs leading-5 text-slate-600">
                                    {scan.guardrails.map((g) => (
                                      <p key={g}>{g}</p>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))
                        )}

                        {selectedTemplate.latestScanRun && (
                          <div className="rounded-lg border border-slate-200 bg-white p-5">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <h3 className="font-semibold text-slate-950">
                                  最新扫描报告
                                </h3>
                                <p className="mt-1 text-xs text-slate-500">
                                  {selectedTemplate.latestScanRun.symbol} ·{" "}
                                  {formatDate(
                                    selectedTemplate.latestScanRun.completedAt,
                                  )}{" "}
                                  · {selectedTemplate.latestScanRun.source}
                                </p>
                              </div>
                              <Badge
                                variant="outline"
                                className={
                                  selectedTemplate.latestScanRun.status ===
                                  "completed"
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                    : selectedTemplate.latestScanRun.status ===
                                        "partial"
                                      ? "border-amber-200 bg-amber-50 text-amber-700"
                                      : "border-red-200 bg-red-50 text-red-700"
                                }
                              >
                                {selectedTemplate.latestScanRun.status}
                              </Badge>
                            </div>
                            <div className="mt-4 grid gap-3 sm:grid-cols-4">
                              {[
                                {
                                  label: "总组合",
                                  value: selectedTemplate.latestScanRun.total,
                                },
                                {
                                  label: "成功",
                                  value:
                                    selectedTemplate.latestScanRun.succeeded,
                                },
                                {
                                  label: "失败",
                                  value: selectedTemplate.latestScanRun.failed,
                                },
                                {
                                  label: "最优结果",
                                  value:
                                    selectedTemplate.latestScanRun
                                      .bestResultId ?? "-",
                                },
                              ].map((item) => (
                                <div
                                  key={item.label}
                                  className="rounded-md bg-slate-50 p-3"
                                >
                                  <p className="text-xs text-slate-500">
                                    {item.label}
                                  </p>
                                  <p className="mt-1 font-semibold text-slate-950">
                                    {item.value}
                                  </p>
                                </div>
                              ))}
                            </div>
                            <div className="mt-4 overflow-x-auto">
                              <table className="w-full min-w-[760px] text-left text-sm">
                                <thead className="text-xs text-slate-500">
                                  <tr className="border-b border-slate-100">
                                    <th className="py-2 pr-3 font-medium">
                                      参数
                                    </th>
                                    <th className="py-2 pr-3 font-medium">
                                      收益
                                    </th>
                                    <th className="py-2 pr-3 font-medium">
                                      回撤
                                    </th>
                                    <th className="py-2 pr-3 font-medium">
                                      胜率
                                    </th>
                                    <th className="py-2 pr-3 font-medium">
                                      交易
                                    </th>
                                    <th className="py-2 pr-3 font-medium">
                                      状态
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {selectedTemplate.latestScanRun.results
                                    .slice(0, 12)
                                    .map((r) => (
                                      <tr
                                        key={r.id}
                                        className="border-b border-slate-50"
                                      >
                                        <td className="py-2 pr-3 font-mono text-xs text-slate-600">
                                          {Object.entries(r.parameters)
                                            .map(([k, v]) => `${k}=${v}`)
                                            .join(", ")}
                                        </td>
                                        <td className="py-2 pr-3 text-slate-900">
                                          {r.metrics.totalReturnPct ?? "-"}
                                        </td>
                                        <td className="py-2 pr-3 text-slate-900">
                                          {r.metrics.maxDrawdownPct ?? "-"}
                                        </td>
                                        <td className="py-2 pr-3 text-slate-900">
                                          {r.metrics.winRatePct ?? "-"}
                                        </td>
                                        <td className="py-2 pr-3 text-slate-900">
                                          {r.metrics.tradeCount ?? "-"}
                                        </td>
                                        <td className="py-2 pr-3">
                                          <span
                                            className={
                                              r.status === "success"
                                                ? "text-emerald-700"
                                                : r.status === "skipped"
                                                  ? "text-amber-700"
                                                  : "text-red-700"
                                            }
                                          >
                                            {r.status}
                                          </span>
                                        </td>
                                      </tr>
                                    ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* ── Tab: Compare ────────────────────────── */}
                    {view === "compare" && (
                      <div className="rounded-lg border border-slate-200 bg-white">
                        <h3 className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">
                          <SquareStack className="h-4 w-4 text-blue-600" />
                          扫描结果对比
                        </h3>
                        {selectedTemplate.latestScanRun ? (
                          <div className="space-y-4 p-5">
                            <div className="grid gap-3 sm:grid-cols-4">
                              {[
                                {
                                  label: "报告",
                                  value: selectedTemplate.latestScanRun.id,
                                },
                                {
                                  label: "标的",
                                  value: selectedTemplate.latestScanRun.symbol,
                                },
                                {
                                  label: "成功组合",
                                  value: `${selectedTemplate.latestScanRun.succeeded}/${selectedTemplate.latestScanRun.total}`,
                                },
                                {
                                  label: "最优参数",
                                  value:
                                    selectedTemplate.latestScanRun
                                      .bestResultId ?? "-",
                                },
                              ].map((item) => (
                                <div
                                  key={item.label}
                                  className="rounded-md bg-slate-50 p-3"
                                >
                                  <p className="text-xs text-slate-500">
                                    {item.label}
                                  </p>
                                  <p className="mt-1 truncate font-semibold text-slate-950">
                                    {item.value}
                                  </p>
                                </div>
                              ))}
                            </div>
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[860px] text-left text-sm">
                                <thead className="text-xs text-slate-500">
                                  <tr className="border-b border-slate-100">
                                    <th className="py-2 pr-3 font-medium">#</th>
                                    <th className="py-2 pr-3 font-medium">
                                      参数
                                    </th>
                                    <th className="py-2 pr-3 font-medium">
                                      收益
                                    </th>
                                    <th className="py-2 pr-3 font-medium">
                                      回撤
                                    </th>
                                    <th className="py-2 pr-3 font-medium">
                                      胜率
                                    </th>
                                    <th className="py-2 pr-3 font-medium">
                                      交易
                                    </th>
                                    <th className="py-2 pr-3 font-medium">
                                      Sharpe
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {comparisonResults.map((r, i) => (
                                    <tr
                                      key={r.id}
                                      className={
                                        r.id ===
                                        selectedTemplate.latestScanRun
                                          ?.bestResultId
                                          ? "border-b border-blue-100 bg-blue-50/70"
                                          : "border-b border-slate-50"
                                      }
                                    >
                                      <td className="py-2 pr-3 font-medium text-slate-900">
                                        {i + 1}
                                      </td>
                                      <td className="py-2 pr-3 font-mono text-xs text-slate-600">
                                        {Object.entries(r.parameters)
                                          .map(([k, v]) => `${k}=${v}`)
                                          .join(", ")}
                                      </td>
                                      <td className="py-2 pr-3 tabular-nums text-slate-900">
                                        {formatMetric(
                                          r.metrics.totalReturnPct,
                                          "%",
                                        )}
                                      </td>
                                      <td className="py-2 pr-3 tabular-nums text-slate-900">
                                        {formatMetric(
                                          r.metrics.maxDrawdownPct,
                                          "%",
                                        )}
                                      </td>
                                      <td className="py-2 pr-3 tabular-nums text-slate-900">
                                        {formatMetric(
                                          r.metrics.winRatePct,
                                          "%",
                                        )}
                                      </td>
                                      <td className="py-2 pr-3 tabular-nums text-slate-900">
                                        {r.metrics.tradeCount ?? "-"}
                                      </td>
                                      <td className="py-2 pr-3 tabular-nums text-slate-900">
                                        {formatMetric(r.metrics.sharpe)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ) : (
                          <EmptyState
                            title="暂无扫描结果"
                            description="先在参数扫描页加入扫描队列"
                            className="border-0 m-5"
                          />
                        )}
                      </div>
                    )}

                    {/* Linked workspaces — always visible */}
                    {selectedTemplate.linkedWorkspaces.length > 0 && (
                      <section className="rounded-lg border border-slate-200 bg-white">
                        <h3 className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">
                          <GitBranch className="h-4 w-4 text-blue-600" />
                          关联工作空间
                          <Badge
                            variant="outline"
                            className="bg-white text-slate-500"
                          >
                            {selectedTemplate.linkedWorkspaces.length}
                          </Badge>
                        </h3>
                        <div className="divide-y divide-slate-100">
                          {selectedTemplate.linkedWorkspaces.map((ws) => (
                            <Link
                              key={ws.id}
                              href={`/${ws.id}/chat`}
                              className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-slate-50"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-medium text-slate-950">
                                  {ws.name}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {ws.capabilityId} ·{" "}
                                  {formatDate(ws.updatedAt ?? ws.createdAt)}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                <Badge
                                  variant="outline"
                                  className="bg-white text-slate-500"
                                >
                                  {ws.status ?? "-"}
                                </Badge>
                                <ArrowRight className="h-4 w-4 text-slate-300" />
                              </div>
                            </Link>
                          ))}
                        </div>
                      </section>
                    )}
                  </>
                ) : null}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
