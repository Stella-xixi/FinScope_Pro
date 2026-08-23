"use client";

import { useMemo, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import type {
  StrategyDashboardData,
  StrategyFactorDefinition,
  StrategyFoundationComponent,
} from "@/lib/quant/strategies";
import { API_BASE } from "./strategy-platform-helpers";

function foundationStatusLabel(status: StrategyFoundationComponent["status"]) {
  if (status === "ready") return "已就绪";
  if (status === "missing") return "缺失";
  return "部分就绪";
}
function foundationStatusClass(status: StrategyFoundationComponent["status"]) {
  if (status === "ready")
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "missing") return "border-red-200 bg-red-50 text-red-700";
  return "border-amber-200 bg-amber-50 text-amber-700";
}

function factorStatusClass(status: string) {
  if (status === "active")
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "partial")
    return "border-amber-200 bg-amber-50 text-amber-700";
  if (status === "planned")
    return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-slate-200 bg-slate-50 text-slate-600";
}

function factorCategoryLabel(category: string) {
  const labels: Record<string, string> = {
    technical: "技术指标",
    liquidity: "流动性",
    event: "事件",
    capital_flow: "资金流",
    valuation: "估值",
    momentum: "动量",
    risk: "风险",
    quality: "质量",
    growth: "成长",
  };
  return labels[category] ?? category;
}

export function FoundationView({
  data,
  onRefresh,
}: {
  data: StrategyDashboardData;
  onRefresh: () => Promise<void>;
}) {
  const [isScanning, setIsScanning] = useState(false);
  const [scan, setScan] = useState(data.foundation.latestQualityScan ?? null);
  const [error, setError] = useState<string | null>(null);
  const factorGroups = useMemo(() => {
    const groups = new Map<string, StrategyFactorDefinition[]>();
    for (const factor of data.foundation.factors) {
      const list = groups.get(factor.category) ?? [];
      list.push(factor);
      groups.set(factor.category, list);
    }
    return Array.from(groups.entries());
  }, [data.foundation.factors]);
  const lastOpenDay = data.foundation.calendarDays
    .filter((item) => item.isOpen)
    .at(-1);
  const readyComponents = data.foundation.components.filter(
    (component) => component.status === "ready",
  ).length;
  const partialComponents = data.foundation.components.filter(
    (component) => component.status === "partial",
  ).length;
  const missingComponents = data.foundation.components.filter(
    (component) => component.status === "missing",
  ).length;
  const foundationHealth = data.foundation.components.length
    ? Math.round(
        ((readyComponents + partialComponents * 0.55) /
          data.foundation.components.length) *
          100,
      )
    : 0;

  const runScan = async () => {
    setIsScanning(true);
    setError(null);
    try {
      const universeId = data.research.primaryUniverseId;
      const response = await fetch(`${API_BASE}/api/quant/strategies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "data-quality-scan",
          universeId,
          lookbackYears: data.research.ingestionPlan.lookbackYears,
          timeframe: data.research.ingestionPlan.timeframe,
          adjustment: data.research.ingestionPlan.adjustment,
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success)
        throw new Error(payload.error ?? "数据质量扫描失败");
      setScan(payload.data);
      await onRefresh();
    } catch (scanError) {
      setError(
        scanError instanceof Error ? scanError.message : String(scanError),
      );
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="space-y-5">
      {data.foundation.error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {data.foundation.error}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-6 bg-gradient-to-br from-white via-white to-amber-50/70 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-blue-700">
              FOUNDATION HEALTH
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
              基础设施健康度
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              汇总行情数据、交易日历、因子定义与质量扫描状态，确保每一条策略链路都有稳定、可追溯的数据底座。
            </p>
            <div className="mt-5 max-w-2xl">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">综合就绪度</span>
                <span className="font-semibold tabular-nums text-blue-700">
                  {foundationHealth}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-600 transition-all"
                  style={{ width: `${foundationHealth}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white/85 p-3 shadow-sm">
            {[
              {
                label: "已就绪",
                value: readyComponents,
                tone: "text-emerald-700",
              },
              {
                label: "部分就绪",
                value: partialComponents,
                tone: "text-amber-700",
              },
              {
                label: "待补齐",
                value: missingComponents,
                tone: "text-red-700",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg bg-slate-50 px-2 py-3 text-center"
              >
                <p className={cn("text-2xl font-bold tabular-nums", item.tone)}>
                  {item.value}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-slate-400">
              COMPONENT MATRIX
            </p>
            <h3 className="mt-1 text-base font-semibold text-slate-950">
              核心组件矩阵
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            {data.foundation.components.length} 个组件纳入持续监控
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.foundation.components.map((component, index) => (
            <div
              key={component.id}
              className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:bg-white hover:shadow-md"
            >
              <div
                className={cn(
                  "absolute inset-x-0 top-0 h-0.5",
                  component.status === "ready"
                    ? "bg-emerald-400"
                    : component.status === "missing"
                      ? "bg-red-400"
                      : "bg-amber-400",
                )}
              />
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-semibold tabular-nums text-slate-500">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      {component.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      数据资产 / 服务能力
                    </p>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "shrink-0",
                    foundationStatusClass(component.status),
                  )}
                >
                  {foundationStatusLabel(component.status)}
                </Badge>
              </div>
              <div className="mt-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-2xl font-bold tabular-nums text-slate-950">
                    {component.count.toLocaleString()}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    当前可用记录
                  </p>
                </div>
                <span
                  className={cn(
                    "h-2.5 w-2.5 rounded-full ring-4",
                    component.status === "ready"
                      ? "bg-emerald-500 ring-emerald-100"
                      : component.status === "missing"
                        ? "bg-red-500 ring-red-100"
                        : "bg-amber-500 ring-amber-100",
                  )}
                />
              </div>
              <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">
                {component.detail ?? "暂无组件说明"}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 2xl:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.75fr)]">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/50 px-5 py-4">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.16em] text-slate-400">
                QUALITY GOVERNANCE
              </p>
              <h3 className="mt-1 text-base font-semibold text-slate-950">
                数据质量扫描
              </h3>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                检查缺 K、最新交易日、成交额、换手率、停牌 / ST 与涨跌停字段。
              </p>
            </div>
            <Button size="sm" onClick={runScan} disabled={isScanning}>
              {isScanning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              运行扫描
            </Button>
          </div>
          {error && (
            <div className="border-b border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          {scan ? (
            <div className="space-y-5 p-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                  { label: "检查标的", value: scan.checkedSymbols },
                  { label: "通过", value: scan.passedSymbols },
                  { label: "警告", value: scan.warningSymbols },
                  { label: "失败", value: scan.failedSymbols },
                  { label: "问题", value: scan.issueCount },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-3"
                  >
                    <p className="text-xs text-slate-500">{item.label}</p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-slate-950">
                      {item.value.toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
              <div>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900">
                    问题清单
                  </p>
                  <span className="text-xs text-slate-400">最多展示 12 条</span>
                </div>
                {scan.issues.length ? (
                  <div className="grid gap-2 lg:grid-cols-2">
                    {scan.issues.slice(0, 12).map((issue, index) => (
                      <div
                        key={`${issue.symbol ?? "market"}-${issue.issueType}-${index}`}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="min-w-0 truncate font-mono text-xs font-semibold text-slate-700">
                            {issue.name ? `${issue.name} ` : ""}
                            {issue.symbol ?? "MARKET"}
                          </p>
                          <Badge
                            variant="outline"
                            className={cn(
                              "shrink-0",
                              issue.severity === "error"
                                ? "border-red-200 bg-red-50 text-red-700"
                                : issue.severity === "warning"
                                  ? "border-amber-200 bg-amber-50 text-amber-700"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700",
                            )}
                          >
                            {issue.severity}
                          </Badge>
                        </div>
                        <p className="mt-2 text-xs font-medium text-slate-600">
                          {issue.issueType}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          {issue.message}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-8 text-center text-sm text-emerald-700">
                    当前扫描未发现关键问题
                  </div>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              title="尚未运行数据质量扫描"
              description="运行一次扫描后会归档到后端数据质量组件"
              className="border-0"
            />
          )}
        </div>

        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.16em] text-slate-400">
                  TRADING WINDOW
                </p>
                <h3 className="mt-1 text-base font-semibold text-slate-950">
                  交易日运行窗
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {lastOpenDay
                    ? `最新开市日 ${lastOpenDay.tradeDate}`
                    : "暂无独立交易日历，回退到 K 线日期推断"}
                </p>
              </div>
              <Badge variant="outline" className="bg-white text-slate-500">
                {data.foundation.calendarDays.length} 日
              </Badge>
            </div>
            <div className="mt-4 grid grid-cols-5 gap-2">
              {data.foundation.calendarDays.slice(-15).map((day) => (
                <div
                  key={`${day.market}-${day.tradeDate}`}
                  className={cn(
                    "rounded-lg border px-1 py-2 text-center text-[11px]",
                    day.isOpen
                      ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-slate-50 text-slate-400",
                  )}
                >
                  <p className="font-mono">{day.tradeDate.slice(5)}</p>
                  <p className="mt-1">
                    {day.source === "stock_bars-inferred"
                      ? "推断"
                      : day.isOpen
                        ? "开市"
                        : "休市"}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 bg-slate-50/50 px-5 py-4">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-slate-400">
                FACTOR DICTIONARY
              </p>
              <h3 className="mt-1 text-base font-semibold text-slate-950">
                因子定义仓库
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                策略目录和首页对话优先读取这些口径说明。
              </p>
            </div>
            <div className="p-4 sm:p-5">
              {factorGroups.length ? (
                <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-1">
                  {factorGroups.map(([category, factors]) => (
                    <div
                      key={category}
                      className="rounded-xl border border-slate-200 bg-slate-50/40 p-3"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-xs font-semibold text-slate-700">
                          {factorCategoryLabel(category)}
                        </p>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] tabular-nums text-slate-400">
                          {factors.length}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {factors.map((factor) => (
                          <div
                            key={factor.factorKey}
                            className="rounded-lg border border-slate-100 bg-white px-3 py-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-slate-900">
                                {factor.name}
                              </p>
                              <Badge
                                variant="outline"
                                className={factorStatusClass(factor.status)}
                              >
                                {factor.status}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              {factor.description}
                            </p>
                            {factor.formula && (
                              <code className="mt-2 block rounded bg-white px-2 py-1 font-mono text-[11px] text-slate-600">
                                {factor.formula}
                              </code>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="暂无因子定义"
                  description="执行 db:init 后会登记核心因子口径"
                  className="border-0"
                />
              )}
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
