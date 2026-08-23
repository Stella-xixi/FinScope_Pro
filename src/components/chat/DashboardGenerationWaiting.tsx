'use client';

import { useReducedMotion } from 'framer-motion';
import Image from 'next/image';

import { MotionDiv } from '@/lib/motion';

const DASHBOARD_GENERATION_LOGO = '/dashboard-generation-logo.png';

export type DashboardGenerationWaitingMode = 'generating' | 'preview';

const WAITING_STAGES = [
  { id: 'planning', label: '理解问题' },
  { id: 'data', label: '准备数据' },
  { id: 'generation', label: '生成看板' },
  { id: 'validation', label: '自动验证' },
  { id: 'preview', label: '准备预览' },
] as const;

export type DashboardGenerationWaitingStage = (typeof WAITING_STAGES)[number];

const WAITING_COPY: Record<
  DashboardGenerationWaitingMode,
  { title: string; helper: string }
> = {
  generating: {
    title: '正在为你生成量化看板',
    helper: '系统会持续取数、编排图表并完成自动验证，完成后自动展示。',
  },
  preview: {
    title: '正在准备可视化看板',
    helper: '正在启动并确认预览服务，准备好后会自动切换到结果。',
  },
};

export function getDashboardGenerationWaitingCopy(mode: DashboardGenerationWaitingMode) {
  return WAITING_COPY[mode];
}

export function resolveDashboardGenerationWaitingStage(
  mode: DashboardGenerationWaitingMode,
  message: string,
): DashboardGenerationWaitingStage & { index: number } {
  const normalized = message.replace(/\s+/g, '');
  let index = 0;

  if (
    mode === 'preview' ||
    /(?:启动|确认|准备|恢复).*预览|预览(?:服务|已就绪|启动|准备|确认)/u.test(normalized)
  ) {
    index = 4;
  } else if (/准备数据|获取数据|取数|预取|行情数据|信源数据/u.test(normalized)) {
    index = 1;
  } else if (/正在生成|生成看板|构建看板|编排图表|生成页面/u.test(normalized)) {
    index = 2;
  } else if (/验证|自动修复|验收|凭据|证据/u.test(normalized)) {
    index = 3;
  }

  return { ...WAITING_STAGES[index], index };
}

function DashboardGenerationProgress({
  mode,
  message,
  reduceMotion,
}: {
  mode: DashboardGenerationWaitingMode;
  message: string;
  reduceMotion: boolean | null;
}) {
  const activeStage = resolveDashboardGenerationWaitingStage(mode, message);
  const progressWidth = `${(activeStage.index / (WAITING_STAGES.length - 1)) * 80}%`;

  return (
    <div className="mt-7 border-t border-[#d5a85b]/20 px-1 pt-5 sm:px-5">
      <div className="mb-3 flex items-center justify-between gap-3 text-[11px] font-medium">
        <span className="text-[#8f887d]">生成进度</span>
        <span className="rounded-md border border-[#d5a85b]/30 bg-[#171513]/90 px-2.5 py-1 font-semibold text-[#e8c37d] shadow-[0_0_18px_rgba(213,168,91,0.08)]">
          当前：{activeStage.label}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="看板生成阶段"
        aria-valuemin={1}
        aria-valuemax={WAITING_STAGES.length}
        aria-valuenow={activeStage.index + 1}
        aria-valuetext={`当前阶段：${activeStage.label}`}
        className="relative"
      >
        <div className="absolute left-[10%] right-[10%] top-[9px] h-px overflow-hidden bg-[#4b4030]">
          <MotionDiv
            className="relative h-full overflow-hidden rounded-full"
            initial={false}
            animate={{ width: progressWidth }}
            transition={{ duration: reduceMotion ? 0 : 0.55, ease: 'easeOut' }}
            style={{
              background: 'linear-gradient(90deg, #8b6330, #e7b965 58%, #fff0b8)',
            }}
          >
            {!reduceMotion && activeStage.index > 0 ? (
              <MotionDiv
                aria-hidden="true"
                className="absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/80 to-transparent blur-[1px]"
                initial={{ x: '-120%' }}
                animate={{ x: '520%' }}
                transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 0.7, ease: 'easeInOut' }}
              />
            ) : null}
          </MotionDiv>
        </div>

        <div className="relative grid grid-cols-5">
          {WAITING_STAGES.map((stage, index) => {
            const completed = index < activeStage.index;
            const active = index === activeStage.index;
            return (
              <div key={stage.id} className="flex min-w-0 flex-col items-center">
                <div className="relative flex h-[18px] items-start justify-center">
                  {active && !reduceMotion ? (
                    <MotionDiv
                      aria-hidden="true"
                    className="absolute top-0 h-5 w-5 rounded-full bg-[#d9a955]"
                      animate={{ scale: [1, 1.75, 1], opacity: [0.28, 0, 0.28] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
                    />
                  ) : null}
                  <span
                    aria-hidden="true"
                    className={`relative flex h-[18px] w-[18px] items-center justify-center rounded-full border text-[9px] font-bold transition-colors ${
                      completed || active
                        ? 'border-[#f2c977] bg-[#17130e] text-[#f4cf85] shadow-[0_0_12px_rgba(226,174,81,0.35)]'
                        : 'border-[#5f584e] bg-[#121416] text-transparent'
                    }`}
                  >
                    {completed ? '✓' : ''}
                  </span>
                </div>
                <span
                  className={`mt-1.5 truncate text-[10px] font-medium sm:text-[11px] ${
                    active
                      ? 'text-[#f0ca81]'
                      : completed
                        ? 'text-[#b9aa91]'
                        : 'text-[#6f6b65]'
                  }`}
                >
                  {stage.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function DashboardGenerationWaiting({
  mode,
  message,
}: {
  mode: DashboardGenerationWaitingMode;
  message: string;
  accentColor: string;
}) {
  const reduceMotion = useReducedMotion();
  const copy = getDashboardGenerationWaitingCopy(mode);

  return (
    <MotionDiv
      role="status"
      aria-atomic="true"
      aria-live="polite"
      data-testid={`dashboard-generation-waiting-${mode}`}
      className="relative h-full max-h-full w-full overflow-x-hidden overflow-y-auto bg-[#27241f] px-4 py-6 text-center text-[#f4ede2] sm:px-8"
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.45, ease: 'easeOut' }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_52%_32%,rgba(231,184,105,0.22),transparent_42%),linear-gradient(145deg,#312d27_0%,#27241f_54%,#211f1c_100%)]" />
        <div className="absolute inset-0 opacity-[0.055] [background-image:linear-gradient(rgba(255,238,207,.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,238,207,.5)_1px,transparent_1px)] [background-size:28px_28px]" />
      </div>

      <div className="relative mx-auto w-full max-w-[660px]">
        <div
          aria-hidden="true"
          className="absolute inset-x-[18%] top-[18%] h-[55%] rounded-full opacity-25 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(223,167,73,.8), transparent 68%)',
          }}
        />

        <MotionDiv
          className="relative h-[clamp(210px,40vh,340px)] overflow-hidden rounded-xl bg-[#373129] shadow-[0_28px_80px_-34px_rgba(230,182,98,0.48)]"
          animate={reduceMotion ? undefined : { y: [0, -4, 0] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="relative h-full overflow-hidden bg-[#373129]">
            <MotionDiv
              className="absolute inset-0"
              animate={reduceMotion ? undefined : { scale: [1, 1.018, 1] }}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Image
                src={DASHBOARD_GENERATION_LOGO}
                alt=""
                fill
                draggable={false}
                sizes="(max-width: 640px) calc(100vw - 48px), 520px"
                className="select-none object-cover object-center opacity-100 saturate-[0.92] contrast-110 brightness-110"
              />
            </MotionDiv>

            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(39,36,31,.18),transparent_18%,transparent_82%,rgba(39,36,31,.18)),linear-gradient(0deg,rgba(39,36,31,.2),transparent_34%)]" />
            {!reduceMotion ? (
              <MotionDiv
                aria-hidden="true"
                className="absolute -inset-y-12 w-20 rotate-12 bg-gradient-to-r from-transparent via-[#ffe2a0]/25 to-transparent blur-md"
                initial={{ x: '-180%' }}
                animate={{ x: '720%' }}
                transition={{ duration: 4.8, repeat: Infinity, repeatDelay: 1.4, ease: 'easeInOut' }}
              />
            ) : null}

          </div>
        </MotionDiv>
      </div>

      <div className="relative mx-auto mt-5 max-w-[660px] px-1">
        <h3 className="text-xl font-bold tracking-wide text-[#f4efe6] sm:text-2xl">
          {copy.title}
        </h3>
        <div className="mt-2 flex min-h-6 items-center justify-center gap-2 text-sm font-medium text-[#aaa49a]">
          <span>{message}</span>
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <MotionDiv
                key={index}
                className="h-1.5 w-1.5 rounded-full bg-[#e6b45b]"
                animate={reduceMotion ? { opacity: 0.7 } : { opacity: [0.25, 1, 0.25], y: [0, -2, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: index * 0.18 }}
              />
            ))}
          </span>
        </div>
        <DashboardGenerationProgress
          mode={mode}
          message={message}
          reduceMotion={reduceMotion}
        />
        <p className="mt-3 text-xs leading-5 text-[#77736c] sm:text-[13px]">
          {copy.helper}
        </p>
      </div>
    </MotionDiv>
  );
}
