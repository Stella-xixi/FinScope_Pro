export default function Loading() {
  return (
    <main className="dark research-knowledge-shell min-h-dvh bg-[#071015] text-slate-100" aria-busy="true" aria-label="正在加载投研情报中心">
      <div className="flex min-h-dvh w-full">
        <aside className="hidden w-[226px] shrink-0 border-r border-[#22343d] bg-[#081117] p-5 lg:block">
          <div className="flex items-center gap-3 px-2 py-2"><span className="h-10 w-10 animate-pulse rounded-xl bg-[#182a32]" /><div className="space-y-2"><span className="block h-3 w-24 animate-pulse rounded bg-[#1a2b33]" /><span className="block h-2 w-16 animate-pulse rounded bg-[#13242c]" /></div></div>
          <div className="mt-10 space-y-2">{[0, 1, 2, 3].map((item) => <div key={item} className="flex items-center gap-3 rounded-xl px-3 py-3"><span className="h-8 w-8 animate-pulse rounded-lg bg-[#13242c]" /><span className="h-3 w-20 animate-pulse rounded bg-[#162831]" /></div>)}</div>
        </aside>
        <section className="min-w-0 flex-1 bg-[#0b151a]">
          <header className="h-[72px] border-b border-[#233740] bg-[#091319] px-4 sm:px-6 lg:px-8"><div className="mx-auto flex h-full max-w-[1480px] items-center justify-between"><div className="space-y-2"><span className="block h-4 w-24 animate-pulse rounded bg-[#1a2d36]" /><span className="block h-2 w-36 animate-pulse rounded bg-[#14252d]" /></div><span className="h-9 w-24 animate-pulse rounded-xl bg-[#5b492d]" /></div></header>
          <div className="mx-auto max-w-[1480px] space-y-5 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
            <section className="grid overflow-hidden rounded-[28px] border border-[#2c424d] bg-[#0a181f] xl:grid-cols-[1fr_360px]">
              <div className="space-y-4 p-6 sm:p-9"><span className="block h-5 w-44 animate-pulse rounded-full bg-[#20313a]" /><span className="block h-8 w-4/5 animate-pulse rounded bg-[#1c2e37]" /><span className="block h-3 w-full max-w-2xl animate-pulse rounded bg-[#15272f]" /><span className="block h-3 w-3/4 max-w-xl animate-pulse rounded bg-[#15272f]" /><span className="block h-9 w-32 animate-pulse rounded-xl bg-[#5b492d]" /></div>
              <div className="hidden border-l border-[#2a3d46] bg-[#08151b] p-6 xl:block"><span className="mx-auto block h-24 w-24 animate-pulse rounded-full border-[8px] border-[#263a43]" /><div className="mt-6 space-y-3">{[0, 1, 2].map((item) => <span key={item} className="block h-3 animate-pulse rounded bg-[#172932]" />)}</div></div>
            </section>
            <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">{[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl border border-[#263c47] bg-[#0a181f]" />)}</section>
            <section className="h-56 animate-pulse rounded-2xl border border-[#263c47] bg-[#0a181f]" />
          </div>
        </section>
      </div>
      <span className="sr-only">正在聚合观察池、研究证据、报告洞察和交付状态...</span>
    </main>
  );
}
