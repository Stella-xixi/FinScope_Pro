import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FolderOpen,
  Info,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EvalSelect, flowStepClass, type EvalSet } from '@/components/quant/eval-console-primitives';
import type { QuantEvalFlowSimulation } from '@/lib/eval';
import type { EvalEvaluatorId, QuantEvalExecutionMode } from '@/lib/eval';
import { cn } from '@/lib/utils';
import { PI_AGENT_DEFAULT_MODEL } from '@/lib/constants/models';
import { PRODUCT_CLI_ID } from '@/lib/constants/cli';

export type { EvalEvaluatorId } from '@/lib/eval';

export type EvalEvaluatorOption = {
  id: EvalEvaluatorId;
  name: string;
  subtitle: string;
  description: string;
  modeLabel: string;
  strategyLabel: string;
  cli: string;
  model: string;
  reasoningEffort?: string;
  defaultConcurrency: number;
  maxConcurrency: number;
  executionMode: QuantEvalExecutionMode;
  checks: string[];
  highlights: string[];
};

export const EVAL_EVALUATOR_OPTIONS: EvalEvaluatorOption[] = [
  {
    id: 'rule-strict',
    name: '强规则评测器',
    subtitle: '确定性校验',
    description: '围绕产物结构、数据证据、事实 oracle、安全边界和事件链路做硬性规则判断。',
    modeLabel: '规则优先',
    strategyLabel: '快速、稳定、适合批量回归',
    cli: PRODUCT_CLI_ID,
    model: PI_AGENT_DEFAULT_MODEL,
    defaultConcurrency: 1,
    maxConcurrency: 2,
    executionMode: 'contract',
    checks: ['产物契约', '数据与事实 oracle', '事件审计', '安全禁止性断言'],
    highlights: ['低成本', '高一致性', '失败原因明确'],
  },
  {
    id: 'agent-review',
    name: 'Agent 评测器',
    subtitle: '智能体审阅',
    description: '在确定性硬门后调用版本化语义审阅，检查任务理解、业务完整性、事实依据、风险和行动建议。',
    modeLabel: 'Agent 复核',
    strategyLabel: '适合复杂 Query 和主观质量判断',
    cli: PRODUCT_CLI_ID,
    model: PI_AGENT_DEFAULT_MODEL,
    defaultConcurrency: 1,
    maxConcurrency: 2,
    executionMode: 'e2e',
    checks: ['意图覆盖', '业务完整性', '事实依据', '风险与行动建议'],
    highlights: ['质量审阅', '解释充分', '适合抽检'],
  },
  {
    id: 'visual-contract',
    name: '视觉契约评测器',
    subtitle: '页面与证据联动',
    description: '关注桌面/移动截图、图表、关键文本、水平溢出、资源加载和可访问名称。',
    modeLabel: '视觉合同',
    strategyLabel: '适合看板类项目和截图用例',
    cli: PRODUCT_CLI_ID,
    model: PI_AGENT_DEFAULT_MODEL,
    defaultConcurrency: 1,
    maxConcurrency: 2,
    executionMode: 'contract',
    checks: ['双视口截图', '图表存在性', '布局溢出', '可访问性'],
    highlights: ['页面导向', '证据联动', '展示稳定性'],
  },
];

export function getEvalEvaluatorOption(id: string): EvalEvaluatorOption {
  return EVAL_EVALUATOR_OPTIONS.find((option) => option.id === id) ?? EVAL_EVALUATOR_OPTIONS[0];
}

const EVALUATOR_ICONS: Record<EvalEvaluatorId, typeof ShieldCheck> = {
  'rule-strict': ShieldCheck,
  'agent-review': Bot,
  'visual-contract': Eye,
};

const CONCURRENCY_PRESETS = [1, 2, 4, 8];

function clampConcurrency(value: number, max: number) {
  if (!Number.isFinite(value)) return 1;
  return Math.min(max, Math.max(1, Math.floor(value)));
}

type EvalEvaluatorViewProps = {
  selectedEvaluatorId: string;
  concurrency: number;
  repeat: number;
  evalSets: EvalSet[];
  selectedEvalSetId: string;
  flowSimulation: QuantEvalFlowSimulation | null;
  isSimulatingFlow: boolean;
  isStarting: boolean;
  onEvaluatorSelect: (evaluatorId: EvalEvaluatorId) => void;
  onConcurrencyChange: (concurrency: number) => void;
  onRepeatChange: (repeat: number) => void;
  onEvalSetSelect: (evalSetId: string) => void;
  onSimulateFlow: () => void;
  onStart: () => void;
};

export function EvalEvaluatorView({
  selectedEvaluatorId,
  concurrency,
  repeat,
  evalSets,
  selectedEvalSetId,
  flowSimulation,
  isSimulatingFlow,
  isStarting,
  onEvaluatorSelect,
  onConcurrencyChange,
  onRepeatChange,
  onEvalSetSelect,
  onSimulateFlow,
  onStart,
}: EvalEvaluatorViewProps) {
  const selectedEvaluator = getEvalEvaluatorOption(selectedEvaluatorId);
  const activeConcurrency = clampConcurrency(concurrency, selectedEvaluator.maxConcurrency);
  const activeRepeat = Math.min(5, Math.max(1, Math.floor(repeat || 1)));
  const selectedEvalSet = evalSets.find((evalSet) => evalSet.id === selectedEvalSetId) ?? evalSets[0];

  const updateConcurrency = (value: number) => {
    onConcurrencyChange(clampConcurrency(value, selectedEvaluator.maxConcurrency));
  };

  const caseCount = selectedEvalSet?.caseIds.length ?? 0;
  const physicalRuns = caseCount * activeRepeat;
  const modelLabels = selectedEvaluator.executionMode === 'e2e'
    ? [selectedEvaluator.model]
    : ['gpt-4o-mini', 'qwen2.5-14b'];

  return (
    <div className="space-y-5 text-[#202b3d]">
      <section className="overflow-hidden rounded-[14px] border border-[#ead9bc] bg-[#fffdf9] px-5 pb-5 pt-3 shadow-[0_5px_18px_-14px_rgba(111,78,28,.45)] sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dfa43e] pb-2">
          <h2 className="text-[17px] font-bold tracking-wide text-[#1f2937]">本次评测计划</h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={onSimulateFlow} disabled={isSimulatingFlow} className="h-9 gap-2 rounded-lg border-[#d8dde5] bg-white px-4 text-[#3f4b5e] shadow-sm hover:bg-[#f8fafc]">
              {isSimulatingFlow ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              模拟执行链路
            </Button>
            <Button onClick={onStart} disabled={isStarting} className="h-9 gap-2 rounded-lg border border-[#ecc778] bg-gradient-to-b from-[#f8deb0] to-[#eab65d] px-5 text-[#63420e] shadow-[0_4px_10px_-6px_rgba(169,104,13,.7)] hover:from-[#f3d493] hover:to-[#dfa749]">
              {isStarting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 fill-current" />}
              {selectedEvaluator.executionMode === 'e2e' ? '启动 E2E 评测' : '启动契约评测'}
            </Button>
          </div>
        </div>

        <div className="grid gap-y-5 pt-5 sm:grid-cols-2 xl:grid-cols-[1.7fr_.62fr_1.25fr_.55fr_.58fr_1.4fr]">
          <div className="flex min-w-0 items-center gap-3 border-[#dfe3e8] xl:border-r xl:pr-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#dde4ed] bg-[#f5f8fc] text-[#3f6ba9]"><FolderOpen className="h-7 w-7" /></span>
            <div className="min-w-0"><p className="text-xs text-[#737d8d]">评测集</p><p className="mt-1 truncate text-base font-bold">{selectedEvalSet?.name ?? '全部用例'}</p></div>
          </div>
          <PlanMetric label="用例总数" value={caseCount.toLocaleString()} />
          <PlanMetric label="当前评测器" value={`${selectedEvaluator.name}（${selectedEvaluator.subtitle}）`} />
          <PlanMetric label="并发数" value={activeConcurrency} />
          <PlanMetric label="重复次数" value={`${activeRepeat} 次`} />
          <div className="min-w-0 xl:pl-5"><p className="text-xs text-[#737d8d]">运行模型</p><div className="mt-2 flex flex-wrap gap-2">{modelLabels.map((model) => <span key={model} className="rounded-lg bg-[#edf1f6] px-3 py-1 text-xs font-medium text-[#40516b]">{model}</span>)}<Sparkles className="h-4 w-4 text-[#d99a25]" /></div></div>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">选择评测策略</h2><span className="text-sm text-[#667085]">3 种内置策略</span></div>
        <div className="grid gap-4 lg:grid-cols-3">
          {EVAL_EVALUATOR_OPTIONS.map((option) => {
            const Icon = EVALUATOR_ICONS[option.id];
            const isSelected = option.id === selectedEvaluator.id;
            return (
              <button key={option.id} type="button" onClick={() => onEvaluatorSelect(option.id)} className={cn('relative flex min-h-[280px] flex-col overflow-hidden rounded-[14px] border bg-[#fffefa] p-5 text-left shadow-[0_5px_16px_-14px_rgba(40,55,75,.5)] transition hover:-translate-y-0.5', isSelected ? 'border-[#3f78bd] ring-1 ring-[#3f78bd]' : 'border-[#ddd8d0] hover:border-[#9ab3d2]')}>
                {isSelected && <span className="absolute right-0 top-0 flex h-11 w-12 items-start justify-end bg-[linear-gradient(45deg,transparent_49%,#dca13b_50%)] p-2 text-white"><Check className="h-4 w-4" /></span>}
                <div className="flex items-start gap-3 pr-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e1e7ef] bg-[#f3f6fa] text-[#416da7]"><Icon className="h-6 w-6" /></span>
                  <div><p className="text-[15px] font-bold">{option.name}（{option.subtitle}）</p><p className="mt-1 text-sm leading-6 text-[#5f6978]">{option.description}</p></div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2"><Badge variant="outline" className="border-[#dbe3ed] bg-[#f4f7fa] text-[#47658c]">{option.modeLabel}</Badge><Badge variant="outline" className="border-[#dbe3ed] bg-[#f4f7fa] text-[#47658c]">最高 {option.maxConcurrency} 并发</Badge></div>
                <div className="mt-4"><p className="mb-2 text-xs font-semibold text-[#4e5969]">检查项</p>{option.checks.slice(0, 3).map((item) => <div key={item} className="mb-1.5 flex items-center gap-2 text-sm text-[#465266]"><Check className="h-3.5 w-3.5 text-[#234e82]" />{item}</div>)}</div>
                <p className="mt-auto flex items-center gap-2 rounded-lg bg-[#f7f8fa] px-2 py-2 text-xs text-[#657181]"><Info className="h-3.5 w-3.5 text-[#496b96]" />{option.strategyLabel}。</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.02fr_.98fr]">
        <div className="rounded-[14px] border border-[#e4ddd2] bg-[#fffefa] p-5 shadow-[0_5px_18px_-15px_rgba(80,60,30,.4)]">
          <h2 className="mb-4 text-lg font-bold">运行参数</h2>
          <div className="space-y-3">
            <ParameterRow index="1" label="评测范围"><EvalSelect value={selectedEvalSetId} onValueChange={onEvalSetSelect} options={evalSets.map((item) => ({ value: item.id, label: `${item.name}　（${item.caseIds.length} 个用例）` }))} className="h-9 w-full" /></ParameterRow>
            <ParameterRow index="2" label="并发数限制"><ChoiceGroup values={CONCURRENCY_PRESETS.filter((value) => value <= selectedEvaluator.maxConcurrency)} active={activeConcurrency} suffix="" onChange={updateConcurrency} /><span className="ml-auto hidden text-xs text-[#6d7480] md:block">该策略最高并发限制为 {selectedEvaluator.maxConcurrency}</span></ParameterRow>
            <ParameterRow index="3" label="重复运行"><ChoiceGroup values={[1, 2, 3, 5]} active={activeRepeat} suffix=" 次" onChange={onRepeatChange} /><span className="ml-auto hidden text-xs text-[#6d7480] md:block">重复运行可提升结果稳定性</span></ParameterRow>
          </div>
          <div className="mt-4 rounded-xl border border-[#e4ddd3] bg-white p-4">
            <p className="mb-4 text-sm font-bold">执行摘要</p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              <SummaryItem label="评测用例数量" value={caseCount.toLocaleString()} />
              <SummaryItem label="执行模式" value={selectedEvaluator.name} />
              <SummaryItem label="运行模型" value={modelLabels.join(' / ')} />
              <SummaryItem label="检查项数量" value={selectedEvaluator.checks.length} />
              <SummaryItem label="物理运行次数" value={physicalRuns.toLocaleString()} helper={`(${caseCount.toLocaleString()} × ${activeRepeat})`} />
            </div>
          </div>
        </div>

        <div className="rounded-[14px] border border-[#e4ddd2] bg-[#fffefa] p-5 shadow-[0_5px_18px_-15px_rgba(80,60,30,.4)]">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold">链路模拟</h2><Badge variant="outline" className={flowSimulation ? (flowSimulation.ready ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-red-300 bg-red-50 text-red-700') : 'border-[#eadfc9] bg-[#fff9ed] text-[#84602c]'}>{flowSimulation ? (flowSimulation.ready ? '可以启动' : '存在阻断') : '尚未模拟'}</Badge></div>
          <p className="mt-2 text-sm font-bold">启动前检查</p><p className="mt-1 text-xs leading-5 text-[#667085]">模拟会验证评测器、用例范围、并发参数、脚本入口与报告解析，全程不会产生真实评测报告。</p>
          {flowSimulation ? <div className="mt-4 space-y-2">{flowSimulation.steps.map((step) => <div key={step.id} className={cn('rounded-xl border px-3.5 py-3', flowStepClass(step.status))}><div className="flex justify-between gap-3"><div><p className="text-sm font-semibold">{step.name}</p><p className="mt-1 text-xs">{step.summary}</p>{step.detail && <p className="mt-1 truncate font-mono text-xs opacity-80">{step.detail}</p>}</div><span className="text-xs font-semibold">{step.status === 'passed' ? '通过' : step.status === 'warning' ? '警告' : '阻断'}</span></div></div>)}</div> : <button type="button" onClick={onSimulateFlow} disabled={isSimulatingFlow} className="group mt-3 flex min-h-[186px] w-full items-center justify-center gap-6 rounded-xl border border-dashed border-[#e3b55d] bg-white p-6 text-left transition hover:bg-[#fffaf0]"><span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl text-[#d79a2d]"><ClipboardCheck className="h-16 w-16 stroke-[1.4]" /></span><span><span className="block text-lg font-bold">先验证完整执行链路</span><span className="mt-2 block max-w-md text-sm leading-6 text-[#667085]">我们将依次检查评测器配置、用例加载、并发调度、脚本入口与报告解析，确保正式评测前链路可用。</span><span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#bd7b13]">开始模拟 <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span></span></button>}
        </div>
      </section>
    </div>
  );
}

function PlanMetric({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="min-w-0 border-[#dfe3e8] xl:border-r xl:px-5"><p className="text-xs text-[#737d8d]">{label}</p><p className="mt-2 truncate text-base font-bold">{value}</p></div>;
}

function ParameterRow({ index, label, children }: { index: string; label: string; children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3"><span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#788496] text-[11px] text-[#556170]">{index}</span><span className="w-24 text-sm font-medium text-[#4a5567]">{label}</span><div className="flex min-w-[180px] flex-1 flex-wrap items-center gap-2">{children}</div></div>;
}

function ChoiceGroup({ values, active, suffix, onChange }: { values: number[]; active: number; suffix: string; onChange: (value: number) => void }) {
  return <div className="flex flex-wrap gap-2">{values.map((value) => <button key={value} type="button" onClick={() => onChange(value)} className={cn('relative h-9 min-w-[74px] rounded-lg border px-4 text-sm transition', active === value ? 'border-[#3f71ad] bg-gradient-to-b from-[#6f9bd0] to-[#3f71ad] text-white shadow-sm' : 'border-[#d7dce3] bg-white text-[#445064] hover:border-[#94acc8]')}>{value}{suffix}{active === value && <CheckCircle2 className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-[#ffd979]" />}</button>)}</div>;
}

function SummaryItem({ label, value, helper }: { label: string; value: React.ReactNode; helper?: string }) {
  return <div className="min-w-0"><p className="text-[11px] text-[#7a8390]">{label}</p><p className="mt-2 truncate text-sm font-semibold text-[#344054]">{value}</p>{helper && <p className="mt-1 text-xs text-[#7b8491]">{helper}</p>}</div>;
}
