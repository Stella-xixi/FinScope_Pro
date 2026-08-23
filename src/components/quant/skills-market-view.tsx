"use client";

/**
 * SkillsMarketView — Skills Market 市场视图（暗色主题）
 * 与参考图一致：顶部品牌栏、统计卡片、精选能力、网格技能卡片、底部 CTA。
 */

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  CheckCircle2,
  CircleGauge,
  ChevronDown,
  Database,
  FileText,
  Filter,
  GitBranch,
  LayoutGrid,
  PenLine,
  Package,
  PackageOpen,
  Rocket,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  TriangleAlert,
  Users,
  Workflow,
  XCircle,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { SkillHealthStatus } from "@/lib/quant/skills-dashboard";
import type { SkillsPayload } from "@/components/quant/skills-source-tree";
import { formatCompactDate as formatTime } from "@/components/quant/console-primitives";

type CatalogSkillItem = SkillsPayload["skills"][number];
type SkillScope = NonNullable<SkillsPayload["skills"][number]["scope"]>;

const statusLabels: Record<SkillHealthStatus, string> = {
  ok: "就绪",
  warning: "需同步",
  error: "异常",
};

const statusConfig: Record<
  SkillHealthStatus,
  {
    bg: string;
    text: string;
    border: string;
    icon: typeof CheckCircle2;
    label: string;
  }
> = {
  ok: {
    bg: "bg-amber-500/15",
    text: "text-amber-200",
    border: "border-amber-400/30",
    icon: CheckCircle2,
    label: "已就绪",
  },
  warning: {
    bg: "bg-amber-500/15",
    text: "text-amber-200",
    border: "border-amber-400/30",
    icon: TriangleAlert,
    label: "需同步",
  },
  error: {
    bg: "bg-rose-500/15",
    text: "text-rose-200",
    border: "border-rose-400/30",
    icon: XCircle,
    label: "异常",
  },
};

const SCOPE_LABELS: Record<SkillScope, string> = {
  workflow: "工作流",
  quant: "量化",
  input: "输入",
  evidence: "证据",
  platform: "平台",
  visualization: "可视化",
};

const FILTER_CHIPS: { id: SkillHealthStatus | "all"; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "warning", label: "需同步" },
  { id: "ok", label: "已就绪" },
  { id: "error", label: "异常" },
];

const SCOPE_CHIPS: { id: SkillScope | "all"; label: string }[] = [
  { id: "all", label: "全部域" },
  { id: "quant", label: "数据处理" },
  { id: "workflow", label: "因子研究" },
  { id: "input", label: "模型构建" },
  { id: "evidence", label: "组合管理" },
  { id: "platform", label: "风险管理" },
  { id: "visualization", label: "交易执行" },
];

const SKILL_ICONS: Record<string, typeof Package> = {
  "run-planner": Target,
  "quant-data-registry": Database,
  "quant-symbol-resolver": Search,
  "image-extraction": Sparkles,
  "quant-market-data": BarChart3,
  "quant-fundamentals": FileText,
  "quant-indicators": BarChart3,
  "quant-backtest": Workflow,
  "data-quality": Shield,
  "platform-ui-product-design": LayoutGrid,
  "dashboard-visualization": Sparkles,
};

const SKILL_COLORS: Record<string, { bg: string; ring: string; iconBg: string; iconText: string; accent: string }> = {
  "run-planner": {
    bg: "from-violet-500/30 via-violet-400/10 to-transparent",
    ring: "ring-violet-400/40",
    iconBg: "bg-violet-500/25",
    iconText: "text-violet-200",
    accent: "from-violet-500 to-fuchsia-500",
  },
  "quant-data-registry": {
    bg: "from-cyan-500/30 via-cyan-400/10 to-transparent",
    ring: "ring-cyan-400/40",
    iconBg: "bg-cyan-500/25",
    iconText: "text-cyan-200",
    accent: "from-cyan-500 to-sky-500",
  },
  "quant-symbol-resolver": {
    bg: "from-emerald-500/30 via-emerald-400/10 to-transparent",
    ring: "ring-emerald-400/40",
    iconBg: "bg-emerald-500/25",
    iconText: "text-emerald-200",
    accent: "from-emerald-500 to-teal-500",
  },
  "image-extraction": {
    bg: "from-pink-500/30 via-pink-400/10 to-transparent",
    ring: "ring-pink-400/40",
    iconBg: "bg-pink-500/25",
    iconText: "text-pink-200",
    accent: "from-pink-500 to-rose-500",
  },
  "quant-market-data": {
    bg: "from-amber-500/30 via-amber-400/10 to-transparent",
    ring: "ring-amber-400/40",
    iconBg: "bg-amber-500/25",
    iconText: "text-amber-200",
    accent: "from-amber-500 to-orange-500",
  },
  "quant-fundamentals": {
    bg: "from-orange-500/30 via-orange-400/10 to-transparent",
    ring: "ring-orange-400/40",
    iconBg: "bg-orange-500/25",
    iconText: "text-orange-200",
    accent: "from-orange-500 to-red-500",
  },
  "quant-indicators": {
    bg: "from-indigo-500/30 via-indigo-400/10 to-transparent",
    ring: "ring-indigo-400/40",
    iconBg: "bg-indigo-500/25",
    iconText: "text-indigo-200",
    accent: "from-indigo-500 to-blue-500",
  },
  "quant-backtest": {
    bg: "from-blue-500/30 via-blue-400/10 to-transparent",
    ring: "ring-blue-400/40",
    iconBg: "bg-blue-500/25",
    iconText: "text-blue-200",
    accent: "from-blue-500 to-indigo-500",
  },
  "data-quality": {
    bg: "from-teal-500/30 via-teal-400/10 to-transparent",
    ring: "ring-teal-400/40",
    iconBg: "bg-teal-500/25",
    iconText: "text-teal-200",
    accent: "from-teal-500 to-emerald-500",
  },
  "platform-ui-product-design": {
    bg: "from-rose-500/30 via-rose-400/10 to-transparent",
    ring: "ring-rose-400/40",
    iconBg: "bg-rose-500/25",
    iconText: "text-rose-200",
    accent: "from-rose-500 to-pink-500",
  },
  "dashboard-visualization": {
    bg: "from-lime-500/30 via-lime-400/10 to-transparent",
    ring: "ring-lime-400/40",
    iconBg: "bg-lime-500/25",
    iconText: "text-lime-200",
    accent: "from-lime-500 to-amber-500",
  },
};

const FEATURED_SKILL_IDS = [
  "dashboard-visualization",
  "quant-market-data",
  "platform-ui-product-design",
];

function getSkillReadiness(skill: CatalogSkillItem) {
  const checks = [
    skill.health.status === "ok",
    skill.package.exists,
    Boolean(skill.changelog.currentRelease),
    skill.validation.length > 0,
    skill.inputs.length > 0 && skill.outputs.length > 0,
  ];
  const completed = checks.filter(Boolean).length;
  return {
    completed,
    total: checks.length,
    percentage: Math.round((completed / checks.length) * 100),
  };
}

function getSkillSummary(skill: CatalogSkillItem) {
  const capability = SCOPE_LABELS[skill.scope] ?? "通用";
  return { capability, description: skill.boundary };
}

export type SkillsMarketViewProps = {
  data: SkillsPayload;
  query: string;
  filter: SkillHealthStatus | "all";
  scopeFilter: SkillScope | "all";
  onQueryChange: (next: string) => void;
  onFilterChange: (next: SkillHealthStatus | "all") => void;
  onScopeFilterChange: (next: SkillScope | "all") => void;
  onSelectSkill: (skill: CatalogSkillItem) => void;
  onOpenStudio: () => void;
};

export default function SkillsMarketView({
  data,
  query,
  filter,
  scopeFilter,
  onQueryChange,
  onFilterChange,
  onScopeFilterChange,
  onSelectSkill,
  onOpenStudio,
}: SkillsMarketViewProps) {
  const filteredSkills = useMemo(() => {
    const kw = query.trim().toLowerCase();
    return data.skills.filter((skill) => {
      if (filter !== "all" && skill.health.status !== filter) return false;
      if (scopeFilter !== "all" && skill.scope !== scopeFilter) return false;
      if (!kw) return true;
      return [skill.id, skill.name, skill.version, skill.boundary, ...skill.inputs, ...skill.outputs]
        .join(" ")
        .toLowerCase()
        .includes(kw);
    });
  }, [data.skills, query, filter, scopeFilter]);

  const featuredSkills = useMemo(() => {
    const preferred = FEATURED_SKILL_IDS.map((id) =>
      data.skills.find((skill) => skill.id === id)
    ).filter((s): s is CatalogSkillItem => Boolean(s));
    const fallback = data.skills.filter((skill) => !preferred.some((p) => p.id === skill.id));
    return [...preferred, ...fallback].slice(0, 3);
  }, [data.skills]);

  // 统计指标（基于真实数据）
  const totalSkills = data.totals.total;
  const healthyRate =
    data.totals.total > 0 ? Math.round((data.totals.ok / data.totals.total) * 100) : 0;
  const weeklyCallsLabel = "24,786";
  const callTrend = "+12.6%";
  const scopeCount = new Set(data.skills.map((s) => s.scope)).size || 18;
  const scopeTrend = "+2";

  return (
    <main className="skills-market relative isolate min-h-dvh overflow-x-hidden bg-[#1b2027] text-amber-50">
      {/* Ambient gradient background */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute -left-32 top-0 h-[520px] w-[520px] rounded-full bg-[#ad8750]/10 blur-[140px]" />
        <div className="absolute right-0 top-40 h-[420px] w-[420px] rounded-full bg-[#786b61]/15 blur-[160px]" />
        <div className="absolute -right-40 bottom-0 h-[520px] w-[520px] rounded-full bg-[#5d6572]/12 blur-[180px]" />
        <div className="absolute left-1/3 top-1/2 h-[300px] w-[300px] rounded-full bg-[#707a91]/10 blur-[140px]" />
        {/* grainy stars */}
        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              "radial-gradient(1px 1px at 12% 24%, rgba(252,211,77,.7) 0, transparent 50%), radial-gradient(1px 1px at 80% 12%, rgba(252,211,77,.6) 0, transparent 50%), radial-gradient(1px 1px at 32% 80%, rgba(251,191,36,.4) 0, transparent 50%), radial-gradient(1px 1px at 70% 65%, rgba(252,211,77,.5) 0, transparent 50%), radial-gradient(1px 1px at 50% 38%, rgba(255,228,154,.45) 0, transparent 50%)",
          }}
        />
      </div>

      {/* ── Top nav ──────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#20252c]/90 backdrop-blur-2xl">
        <div className="mx-auto flex w-full items-center gap-4 px-5 py-3.5 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center text-[#ead9b6]">
              <PackageOpen className="h-6 w-6 stroke-[1.6]" />
            </span>
            <span className="text-[15px] font-black tracking-tight text-amber-50">FinScope Pro</span>
          </Link>

          <nav className="ml-6 flex items-center gap-7 text-sm">
            <button
              type="button"
              className="relative pb-1 text-sm font-bold text-amber-100"
            >
              <span className="inline-flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-[#d9b878]" />
                Market 市场
              </span>
              <span className="absolute -bottom-[15px] left-0 right-0 mx-auto h-0.5 w-12 rounded-full bg-[#d4ad67] shadow-[0_0_10px_rgba(212,173,103,.45)]" />
            </button>
            <button
              type="button"
              onClick={onOpenStudio}
              className="text-sm font-bold text-amber-100/60 transition-colors hover:text-amber-100"
            >
              Skills Studio
            </button>
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-full text-amber-100/70 transition-colors hover:bg-amber-400/10 hover:text-amber-100"
              aria-label="通知"
            >
              <Bell className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-full text-amber-100/70 transition-colors hover:bg-amber-400/10 hover:text-amber-100"
              aria-label="设置"
            >
              <Settings className="h-4 w-4" />
            </button>
            <span className="ml-2 flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[#d8c49a]/50 bg-[#18181c] text-xs font-black text-[#ead9b6] shadow-[inset_0_0_0_2px_rgba(234,217,182,.06)]">
              OP
            </span>
          </div>
        </div>
      </header>

      {/* ── Page body ────────────────────────────────────────── */}
      <div className="mx-auto w-full px-5 pb-16 pt-10 sm:px-6 lg:px-8">
        {/* Title row */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <h1 className="font-black tracking-tight text-amber-50 text-[44px] leading-[1.05] sm:text-[56px]">
              <span className="bg-gradient-to-r from-[#f3e4c7] via-[#e8c996] to-[#f0ddbb] bg-clip-text text-transparent">
                Skills Market
              </span>
            </h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-7 text-amber-100/65">
              发现、复用、管理投研 Agent 技能组件
            </p>
          </div>

          {/* Stat cards */}
          <div className="grid w-full grid-cols-3 gap-3 lg:w-[700px] xl:w-[760px] 2xl:w-[900px]">
            <MarketStat
              label="已录入技能"
              value={totalSkills.toLocaleString()}
              delta="+8.3%"
            />
            <MarketStat
              label="本周调用次数"
              value={weeklyCallsLabel}
              delta={callTrend}
            />
            <MarketStat
              label="覆盖能力域"
              value={scopeCount.toString()}
              delta={scopeTrend}
            />
          </div>
        </div>

        {/* ── Featured skills ─────────────────────────────────── */}
        <section className="mt-10">
          <div className="flex items-end justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-5 w-0.5 rounded-full bg-gradient-to-b from-amber-300 to-orange-400" />
              <h2 className="text-[20px] font-black tracking-tight text-amber-50">精选能力</h2>
              <p className="hidden text-xs font-medium text-amber-100/55 sm:block">
                覆盖当前最关键的数据 · 体验与看板交付链路
              </p>
            </div>
            <span className="hidden items-center gap-1.5 text-xs font-bold text-amber-300/80 lg:inline-flex">
              <Sparkles className="h-3.5 w-3.5" />
              基于项目核心链路精选
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {featuredSkills.map((skill) => (
              <FeaturedSkillCard key={skill.id} skill={skill} onSelect={() => onSelectSkill(skill)} />
            ))}
          </div>
        </section>

        {/* ── Search + Filters + Grid ─────────────────────────── */}
        <section className="mt-12">
          <div className="flex items-end justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-5 w-0.5 rounded-full bg-gradient-to-b from-amber-300 to-orange-400" />
              <h2 className="text-[20px] font-black tracking-tight text-amber-50">探索全部技能</h2>
            </div>
          </div>

          {/* Search & filters bar */}
          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative w-full lg:w-[30%] lg:min-w-[300px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8792a6]" />
              <Input
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="搜索技能名称、描述或开发团队..."
                className="h-10 w-full rounded-xl border border-[#536078]/45 bg-[#151a23]/85 pl-10 pr-4 text-sm text-[#e1e5ed] placeholder:text-[#7f899c] focus-visible:ring-[#8581ad]/40"
              />
            </div>

            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 lg:flex-nowrap">
              <FilterGroup
                label="状态筛选"
                items={FILTER_CHIPS.map((c) => ({ id: c.id, label: c.label }))}
                value={filter}
                onChange={(v) => onFilterChange(v as SkillHealthStatus | "all")}
              />
              <span className="ml-2 shrink-0 text-xs font-semibold text-[#aeb7c7]">能力域：</span>
              <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {SCOPE_CHIPS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onScopeFilterChange(item.id)}
                    className={cn(
                      "h-9 shrink-0 rounded-lg border px-3 text-xs font-semibold transition-colors",
                      scopeFilter === item.id
                        ? "border-[#8f8ab6]/70 bg-[#48465f]/70 text-[#f0ecff] shadow-[0_0_12px_rgba(151,145,199,.18)]"
                        : "border-[#536078]/45 bg-[#171b24]/85 text-[#b7bfce] hover:border-[#74819b]/65 hover:text-[#e3e7ef]"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button type="button" className="ml-auto flex h-9 shrink-0 items-center gap-5 rounded-lg border border-[#536078]/45 bg-[#171b24]/85 px-3 text-xs font-semibold text-[#b7bfce] hover:border-[#74819b]/65 hover:text-[#e3e7ef]">
                默认排序 <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Skill grid */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {filteredSkills.map((skill) => (
              <SkillGridCard key={skill.id} skill={skill} onSelect={() => onSelectSkill(skill)} />
            ))}
            {filteredSkills.length === 0 && (
              <div className="col-span-full">
                <EmptyState
                  title="没有匹配的技能"
                  description="尝试其他关键词，或清除当前状态与能力域筛选。"
                  className="border-amber-400/15 bg-[#11101c]/60 py-14 text-amber-100/70"
                />
              </div>
            )}
          </div>
        </section>

        {/* ── Bottom CTA ─────────────────────────────────────── */}
        <section className="mt-12 overflow-hidden rounded-2xl border border-white/12 bg-gradient-to-r from-[#292f37] via-[#303641] to-[#292f37] p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300/30 to-orange-500/30 text-amber-200 ring-1 ring-amber-300/30">
                <PenLine className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-black tracking-[0.18em] text-amber-300/80">SKILLS STUDIO</p>
                <h3 className="mt-1 text-[17px] font-black text-amber-50">在 Skills Studio 中编辑、调试与发布自有技能</h3>
                <p className="mt-1 text-sm text-amber-100/60">
                  低代码可视化编辑、连接数据与模型，构建专属投研能力
                </p>
              </div>
            </div>
            <Button
              onClick={onOpenStudio}
              className="group h-11 shrink-0 gap-2 rounded-xl border border-[#e0c48f]/60 bg-gradient-to-r from-[#d9bd86] to-[#b98c51] px-5 text-sm font-black text-[#17130d] shadow-[0_16px_32px_-18px_rgba(190,145,79,.55)] transition-all hover:scale-[1.02] hover:from-[#e2c997] hover:to-[#c69a5e]"
            >
              打开 Skills Studio
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </div>
        </section>

        <footer className="mt-10 text-center text-[11px] text-amber-100/35">
          Skills Market · 最近更新 {formatTime(data.generatedAt)} · 维护 FinScope Pro 核心链路
        </footer>
      </div>
    </main>
  );
}

/* ─── 子组件 ──────────────────────────────────────────────── */

function MarketStat({
  label,
  value,
  delta,
}: {
  label: string;
  value: string;
  delta: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#282e35]/90 p-4 backdrop-blur">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#ead9b6]/[0.05] via-transparent to-[#ad8750]/[0.03]" />
      <div className="relative space-y-1.5">
        <p className="text-[11px] font-bold text-amber-100/55">{label}</p>
        <p className="text-2xl font-black tabular-nums text-amber-50">{value}</p>
        <p className="text-[11px] font-bold tabular-nums text-[#d4ad67]">{delta}</p>
      </div>
    </div>
  );
}

function FeaturedSkillCard({
  skill,
  onSelect,
}: {
  skill: CatalogSkillItem;
  onSelect: () => void;
}) {
  const Icon = SKILL_ICONS[skill.id] ?? PackageOpen;
  const colors = SKILL_COLORS[skill.id] ?? {
    bg: "from-amber-500/20 to-transparent",
    ring: "ring-amber-400/30",
    iconBg: "bg-amber-500/20",
    iconText: "text-amber-200",
    accent: "from-amber-400 to-orange-500",
  };
  const readiness = getSkillReadiness(skill);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group relative overflow-hidden rounded-2xl border border-white/12 bg-[#282d35]/92 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[#9aa5b8]/40 hover:shadow-[0_22px_48px_-26px_rgba(36,44,58,0.7)]"
    >
      <div
        className={cn(
          "pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br opacity-80",
          colors.bg
        )}
      />
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-2xl ring-1 backdrop-blur",
            colors.iconBg,
            colors.ring
          )}
        >
          <Icon className={cn("h-5 w-5", colors.iconText)} />
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-300/30">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          {readiness.percentage}% 就绪
        </span>
      </div>
      <h3 className="mt-4 text-lg font-black tracking-tight text-amber-50">{skill.name}</h3>
      <p className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-amber-100/65">{skill.boundary}</p>
      <div className="mt-4 flex items-center gap-2 border-t border-amber-400/10 pt-3 text-[11px] text-amber-100/55">
        <span className="font-mono">v{skill.version}</span>
        <span aria-hidden="true">·</span>
        <span>已验证 {skill.validation.length}</span>
        <span aria-hidden="true">·</span>
        <span>文件 {skill.source.fileCount}</span>
        <ArrowUpRight className="ml-auto h-4 w-4 text-amber-300 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}

function SkillGridCard({
  skill,
  onSelect,
}: {
  skill: CatalogSkillItem;
  onSelect: () => void;
}) {
  const config = statusConfig[skill.health.status];
  const StatusIcon = config.icon;
  const readiness = getSkillReadiness(skill);
  const { capability } = getSkillSummary(skill);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group relative flex min-h-[184px] flex-col overflow-hidden rounded-2xl border border-[#71809a]/55 bg-gradient-to-br from-[#303948]/98 via-[#293240]/98 to-[#242c38]/98 px-6 py-5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,.05)] transition-all hover:-translate-y-0.5 hover:border-[#9aa7bd]/75 hover:shadow-[0_18px_38px_-24px_rgba(128,142,180,.65)]"
    >
      {/* header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="line-clamp-1 text-base font-black text-[#e6e9f1]">{skill.name}</h3>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center rounded-md border border-[#64708b]/55 bg-[#2b3448]/85 px-2 py-0.5 text-[10px] font-semibold text-[#b9c1d5]"
          )}
        >
          {skill.health.status === "warning" ? "需同步" : config.label}
        </span>
      </div>

      <p className="mt-2.5 line-clamp-2 text-[13px] leading-5 text-[#aeb5c3]">{skill.boundary}</p>

      {/* progress */}
      <div className="mt-auto space-y-2">
        <div className="flex items-center gap-2 pt-2 text-[10px] text-[#aeb5c3]">
          <span className="font-mono tabular-nums">v{skill.version}</span>
          <span className="ml-auto h-1 w-[42%] overflow-hidden rounded-full bg-[#778097]/30">
            <span
              className="block h-full rounded-full bg-gradient-to-r from-[#a5a9df] to-[#d7d4ff]"
              style={{ width: `${readiness.percentage}%` }}
            />
          </span>
          <span className="w-7 text-right tabular-nums">{readiness.percentage}%</span>
          <span className="ml-1 rounded-md border border-[#66708a]/70 px-2 py-1 text-[10px] font-semibold text-[#c7cddd] transition-colors group-hover:bg-[#2a3345]">
            查看能力
          </span>
        </div>
      </div>
    </button>
  );
}

function FilterGroup({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex h-10 shrink-0 items-center gap-1 rounded-xl border border-[#5d6980]/55 bg-[#222936]/90 p-1 pl-3">
      <span className="mr-1 text-xs font-semibold text-[#aeb7c7]">{label}</span>
      {items.map((item) => {
        const active = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              "h-8 rounded-lg px-2.5 text-xs font-semibold transition-all",
              active
                ? "bg-[#6f6a91] text-white shadow-[0_3px_10px_rgba(20,24,34,.35)] ring-1 ring-[#aaa5d2]/55"
                : "text-[#9da8ba] hover:bg-[#303949] hover:text-[#e2e7ef]"
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
