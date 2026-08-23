"use client";

import type { ReactNode } from "react";
import {
  CheckCircle2,
  CircleHelp,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { OpsCheckStatus } from "@/lib/ops/ops-platform";

export const OPS_STATUS_LABEL: Record<OpsCheckStatus, string> = {
  ok: "正常",
  warning: "需关注",
  failed: "异常",
  unknown: "未知",
};

export function opsStatusClass(status: OpsCheckStatus) {
  if (status === "ok") return "border-cyan-400/30 bg-cyan-400/10 text-cyan-300";
  if (status === "warning") return "border-amber-500/25 bg-amber-500/10 text-amber-500";
  if (status === "failed") return "border-violet-400/30 bg-violet-400/10 text-violet-300";
  return "border-border bg-muted/50 text-muted-foreground";
}

export function OpsStatusIcon({ status, className }: { status: OpsCheckStatus; className?: string }) {
  if (status === "ok") return <CheckCircle2 className={cn("h-4 w-4 text-cyan-300", className)} />;
  if (status === "warning") return <TriangleAlert className={cn("h-4 w-4 text-amber-500", className)} />;
  if (status === "failed") return <XCircle className={cn("h-4 w-4 text-violet-300", className)} />;
  return <CircleHelp className={cn("h-4 w-4 text-muted-foreground", className)} />;
}

export function OpsStatusBadge({ status, label }: { status: OpsCheckStatus; label?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold", opsStatusClass(status))}>
      <OpsStatusIcon status={status} className="h-3 w-3" />
      {label ?? OPS_STATUS_LABEL[status]}
    </span>
  );
}

const TONE_CLASS = {
  primary: "bg-primary/10 text-primary",
  emerald: "bg-cyan-400/10 text-cyan-300",
  amber: "bg-amber-500/10 text-amber-500",
  red: "bg-violet-400/10 text-violet-300",
  blue: "bg-blue-500/10 text-blue-500",
  slate: "bg-muted text-muted-foreground",
};

export function OpsMetricCard({
  icon,
  label,
  value,
  helper,
  tone = "primary",
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  helper: string;
  tone?: keyof typeof TONE_CLASS;
}) {
  return (
    <article className="group rounded-xl border border-[#765a38]/70 bg-[#202d33] p-4 shadow-[inset_0_1px_0_rgba(226,180,95,.04),0_16px_38px_-32px_rgba(0,0,0,.85)] transition-colors hover:border-[#b88942]/70 hover:bg-[#243239] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#f7f8f9]">{value}</p>
          <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-muted-foreground">{helper}</p>
        </div>
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[.06]", TONE_CLASS[tone])}>{icon}</span>
      </div>
    </article>
  );
}

export function OpsSectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="flex items-center gap-2 text-[10px] font-bold tracking-[0.16em] text-[#d6a85f]"><span className="h-px w-7 bg-[#b88942]" />{eyebrow}</p>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-[#f1f3f4]">{title}</h2>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function OpsProgress({ value, status }: { value: number; status: OpsCheckStatus }) {
  const color = status === "ok" ? "bg-cyan-300" : status === "warning" ? "bg-amber-400" : status === "failed" ? "bg-violet-400" : "bg-muted-foreground";
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
      <div className={cn("h-full rounded-full transition-[width]", color)} style={{ width: `${Math.max(0, Math.min(value, 100))}%` }} />
    </div>
  );
}

export function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}
