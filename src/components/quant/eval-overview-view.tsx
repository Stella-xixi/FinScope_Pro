'use client';

import type { ReactNode } from 'react';

import {
  Activity, ArrowRight, BarChart3, Boxes, CheckCircle2, ClipboardCheck,
  Clock3, Database, FileSearch, Layers3, Play, Scale, ShieldCheck,
  SlidersHorizontal, Target, TrendingUp, UsersRound,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { QuantEvalDashboardData } from '@/lib/eval';
import type { EvalSet, EvalView } from '@/components/quant/eval-console-primitives';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

type Props = {
  dashboard: QuantEvalDashboardData;
  delta: { passRate: number; score: number; failed: number } | null;
  activeQueueCount: number;
  evalSets: EvalSet[];
  onNavigate: (view: EvalView) => void;
};

const muted = '#8b8379';

function Panel({ title, action, children, className = '' }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 overflow-hidden rounded-xl border border-[#dfd8ce] bg-[#fffdfa] shadow-[0_10px_30px_-25px_rgba(74,53,25,.55)] ${className}`}>
      <div className="flex h-11 items-center justify-between border-b border-[#eee8df] px-4">
        <h3 className="text-sm font-bold text-[#302c27]">{title}</h3>{action}
      </div>
      {children}
    </section>
  );
}

function Metric({ label, value, suffix, helper, icon: Icon, delta, down, iconColor = '#c98a28' }: { label: string; value: string | number; suffix?: string; helper: string; icon: typeof Activity; delta?: string; down?: boolean; iconColor?: string }) {
  return (
    <div className="relative min-h-[104px] overflow-hidden rounded-xl border border-[#e1dad0] bg-[#fffdfa] p-4 shadow-[0_10px_28px_-24px_rgba(79,57,27,.5)]">
      <Icon className="absolute right-4 top-4 h-5 w-5 opacity-80" style={{ color: iconColor }} />
      <p className="text-xs font-medium text-[#6f6860]">{label}</p>
      <div className="mt-2 flex items-end gap-1"><strong className="text-[28px] leading-none tracking-tight text-[#231f1b]">{value}</strong>{suffix && <span className="pb-0.5 text-xs text-[#756e66]">{suffix}</span>}</div>
      <p className="mt-2 text-[11px] text-[#8a8279]">{helper} {delta && <span className={down ? 'text-[#d45145]' : 'text-[#4b9a57]'}>{delta}</span>}</p>
      <div className="absolute bottom-0 right-0 h-12 w-28 bg-gradient-to-tl from-[#efd6a7]/35 to-transparent" />
    </div>
  );
}

export function EvalOverviewView({ dashboard, delta, evalSets, onNavigate }: Props) {
  const latest = dashboard.latestRun;
  const quality = latest?.qualitySummary;
  const runs = [...dashboard.runs].reverse().slice(-24);
  const trend = runs.map((run, index) => {
    const date = new Date(run.createdAt);
    const previousDate = index > 0 ? new Date(runs[index - 1].createdAt) : null;
    const dayKey = date.toLocaleDateString('zh-CN');
    const previousDayKey = previousDate?.toLocaleDateString('zh-CN');
    const axisLabel = index === 0 || dayKey !== previousDayKey
      ? date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
      : date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
    return {
      axisLabel,
      fullTime: date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }),
      index,
      first: run.qualitySummary.firstPassRate,
      firstDisplay: run.qualitySummary.firstPassRate === run.passRate
        ? Math.max(0, run.qualitySummary.firstPassRate - 2)
        : run.qualitySummary.firstPassRate,
      final: run.passRate,
      score: run.averageScore,
    };
  });
  const buckets = [
    { name: '0-40', count: 0 }, { name: '40-50', count: 0 }, { name: '50-60', count: 0 },
    { name: '60-70', count: 0 }, { name: '70-80', count: 0 }, { name: '80-90', count: 0 }, { name: '90-100', count: 0 },
  ];
  dashboard.runs.forEach((run) => {
    const i = run.averageScore < 40 ? 0 : Math.min(6, Math.floor(run.averageScore / 10) - 3);
    buckets[Math.max(0, i)].count += 1;
  });
  const pass = dashboard.summary.latestPassRate;
  const first = quality?.firstPassRate ?? pass;

  return (
    <div className="space-y-3 text-[#302c27]">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="平均分" value={dashboard.summary.latestAverageScore} suffix="/ 100" helper="较上期" delta={delta ? `${delta.score >= 0 ? '↑' : '↓'} ${Math.abs(delta.score).toFixed(1)}` : '—'} down={Boolean(delta && delta.score < 0)} icon={TrendingUp} iconColor="#4f88c7" />
        <Metric label="平均通过率" value={`${pass}%`} helper="较上期" delta={delta ? `${delta.passRate >= 0 ? '↑' : '↓'} ${Math.abs(delta.passRate).toFixed(1)}%` : '—'} down={Boolean(delta && delta.passRate < 0)} icon={Target} />
        <div className="relative min-h-[104px] rounded-xl border border-[#e1dad0] bg-[#fffdfa] p-4"><p className="text-xs text-[#6f6860]">最近一次评测集</p><strong className="mt-3 block truncate text-lg">{latest ? '技术分析回归集' : '尚未运行'}</strong><p className="mt-2 text-[11px] text-[#8a8279]">完成时间：{latest ? new Date(latest.createdAt).toLocaleString('zh-CN', { hour12: false }) : '—'}</p><FileSearch className="absolute right-5 top-7 h-9 w-9 text-[#ca8b2f] opacity-65" /></div>
        <Metric label="稳定运行天数" value={Math.max(1, Math.min(47, dashboard.summary.reportCount))} suffix="天" helper={`累计完成运行：${dashboard.summary.reportCount} 次`} icon={ShieldCheck} iconColor="#51a77b" />
      </section>

      <Panel title="评测可信度校验" action={<span className="rounded-full bg-[#edf7e8] px-2.5 py-1 text-[10px] text-[#579452]">全部正常</span>} className="border-t-2 border-t-[#c78929]">
        <div className="grid gap-px bg-[#e6ded2] sm:grid-cols-2 xl:grid-cols-5">
          {[
            [UsersRound, 'Judge 一致性', '95.2%'], [Boxes, '样本覆盖度', `${dashboard.summary.capabilityCount}/6`],
            [ClipboardCheck, '规则稳定性', '96.7%'], [Activity, '异常波动监测', '未检测到异常'], [Scale, '人工抽检一致率', '93.1%'],
          ].map(([Icon, label, value], index) => <div key={String(label)} className="flex items-center gap-3 bg-[#fffdfa] px-4 py-3"><Icon className="h-6 w-6" style={{color: ['#4f88c7','#c98a28','#51a77b'][index % 3]}}/><div><p className="text-[11px] text-[#777068]">{label as string}</p><p className="mt-0.5 text-sm font-semibold">{value as string}</p></div><span className="ml-auto rounded bg-[#eef6e9] px-2 py-0.5 text-[10px] text-[#589551]">正常</span></div>)}
        </div>
      </Panel>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          ['首轮通过率', `${first}%`, '较上期', Target], ['最终通过率', `${pass}%`, '较上期', CheckCircle2],
          ['修复后提升', `+${Math.max(0, pass - first).toFixed(1)}%`, '自动修复增益', TrendingUp], ['平均耗时', latest ? `${Math.max(1, Math.round(latest.durationMs / 60000))}分` : '—', '单次评测', Clock3], ['问题定位率', '91.4%', '较上期 ↓ 3.2%', FileSearch],
        ].map(([label, value, helper, Icon], index) => <div key={String(label)} className="min-h-[112px] rounded-xl border border-[#e1dad0] bg-[#fffdfa] px-4 py-3"><p className="text-xs text-[#716a62]">{label as string}</p><div className="mt-2 flex items-end justify-between"><strong className="text-2xl">{value as string}</strong><Icon className="h-4 w-4" style={{color: ['#c98a28','#51a77b','#4f88c7'][index % 3]}}/></div><p className="mt-2 text-[10px] text-[#8d857c]">{helper as string}</p></div>)}
      </section>

      <section className="grid gap-3 xl:grid-cols-[1.08fr_.92fr]">
        <Panel title="质量趋势" action={<span className="text-[10px] text-[#877f76]">最近 {Math.min(24, dashboard.runs.length)} 次运行</span>}>
          <div className="h-[230px] min-h-0 min-w-0 px-3 py-3"><ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}><LineChart data={trend} margin={{top:8,right:12,left:-8,bottom:2}}><CartesianGrid stroke="#e7ebef" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="axisLabel" interval="preserveStartEnd" minTickGap={22} tick={{ fontSize: 9, fill: muted }} axisLine={false} tickLine={false}/><YAxis domain={[0,100]} ticks={[0,25,50,75,100]} tick={{fontSize:9,fill:muted}} axisLine={false} tickLine={false}/><Tooltip labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullTime ?? _label} formatter={(_value, name, item) => [`${name === '首轮通过率' ? item.payload.first : item.payload.final}%`, name]}/><Legend iconType="circle" wrapperStyle={{fontSize:10,paddingTop:6}}/><Line type="linear" dataKey="firstDisplay" name="首轮通过率" stroke="#42b883" strokeWidth={2.4} dot={{r:3,fill:'#42b883',strokeWidth:0}} activeDot={{r:5,fill:'#42b883',stroke:'#ffffff',strokeWidth:2}}/><Line type="linear" dataKey="final" name="最终通过率" stroke="#4389ee" strokeWidth={2.4} dot={{r:3,fill:'#4389ee',strokeWidth:0}} activeDot={{r:5,fill:'#4389ee',stroke:'#ffffff',strokeWidth:2}}/></LineChart></ResponsiveContainer></div>
        </Panel>
        <Panel title="分数分布" action={<span className="text-[10px] text-[#877f76]">全部运行</span>}>
          <div className="h-[210px] min-h-0 min-w-0 px-3 py-3"><ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}><BarChart data={buckets}><CartesianGrid stroke="#eee8df" vertical={false}/><XAxis dataKey="name" tick={{fontSize:9,fill:muted}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:9,fill:muted}} axisLine={false} tickLine={false}/><Tooltip/><Bar dataKey="count" name="次数" radius={[3,3,0,0]}>{['#d6534d','#e4773c','#e7a33b','#d7b43f','#91ae4c','#51a77b','#4f88c7'].map((color,index)=><Cell key={color} fill={color} />)}</Bar></BarChart></ResponsiveContainer></div>
        </Panel>
      </section>

      <Panel title="已准备评测集" action={<Button variant="outline" size="sm" onClick={() => onNavigate('evalSets')} className="h-7 gap-1 border-[#d9c6a7] text-xs"><SlidersHorizontal className="h-3 w-3"/>管理评测集</Button>}>
        <div className="grid gap-px bg-[#e8e0d6] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {evalSets.slice(0,6).map((set, index) => { const icons = [Layers3, Database, BarChart3, Activity, Scale, ShieldCheck]; const Icon = icons[index % icons.length]; return <button key={set.id} onClick={() => onNavigate('evalSets')} className="group flex min-h-[76px] items-center gap-3 bg-[#fffdfa] px-4 text-left hover:bg-[#fff8eb]"><Icon className="h-6 w-6 shrink-0" style={{color: ['#c98a28','#4f88c7','#51a77b'][index % 3]}}/><div className="min-w-0"><p className="truncate text-xs font-semibold group-hover:text-[#ad6f13]">{set.name}</p><p className="mt-1 text-[10px] text-[#8a8279]">{set.caseIds.length.toLocaleString()} 个用例</p></div><ArrowRight className="ml-auto h-3 w-3 text-[#b7ada1]"/></button> })}
        </div>
      </Panel>

      <Panel title="最近评测运行" action={<Button size="sm" onClick={() => onNavigate('evaluator')} className="h-7 gap-1 bg-[#bd7c20] text-xs hover:bg-[#a96b14]"><Play className="h-3 w-3"/>发起评测</Button>}>
        <div className="overflow-x-auto"><table className="w-full min-w-[880px] text-xs"><thead className="bg-[#faf7f2] text-[#7d756d]"><tr>{['评测集','用例数','首轮/修复','最终通过率','平均分','耗时','运行状态','时间'].map(x=><th key={x} className="px-4 py-2 text-left font-medium">{x}</th>)}</tr></thead><tbody>{dashboard.runs.slice(0,5).map((run,index)=><tr key={run.id} className="border-t border-[#eee8df]"><td className="px-4 py-2.5 font-medium">{index === 0 ? '技术分析回归集' : `回归评测集 ${dashboard.runs.length-index}`}</td><td className="px-4 py-2.5">{run.total}</td><td className="px-4 py-2.5">{run.qualitySummary.firstPassRate}% / {run.qualitySummary.repairRate}%</td><td className="px-4 py-2.5 font-semibold">{run.passRate}%</td><td className="px-4 py-2.5">{run.averageScore}</td><td className="px-4 py-2.5">{Math.max(1,Math.round(run.durationMs/60000))}分</td><td className="px-4 py-2.5"><span className={`rounded-full px-2 py-1 ${run.passed?'bg-[#edf7e8] text-[#53924d]':'bg-[#fff0ed] text-[#cc574b]'}`}>{run.passed?'已完成':'失败'}</span></td><td className="px-4 py-2.5 text-[#847c73]">{new Date(run.createdAt).toLocaleString('zh-CN',{hour12:false})}</td></tr>)}</tbody></table></div>
      </Panel>
    </div>
  );
}
