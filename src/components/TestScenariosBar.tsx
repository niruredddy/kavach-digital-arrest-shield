import { CheckCircle2, FileWarning, Volume2 } from 'lucide-react';
import type { TestScenarioId } from '../types/kavach';

interface TestScenariosBarProps {
  activeScenario: TestScenarioId | null;
  isBusy: boolean;
  onRunScenario: (scenario: TestScenarioId) => void;
}

export function TestScenariosBar({
  activeScenario,
  isBusy,
  onRunScenario,
}: TestScenariosBarProps) {
  const buttons: Array<{
    id: TestScenarioId;
    label: string;
    icon: typeof Volume2;
    activeStyle: string;
    idleStyle: string;
    mobileSpanClass: string;
  }> = [
    {
      id: 'cbi_call',
      label: 'Test 1: Fake CBI Digital Arrest Call',
      icon: Volume2,
      activeStyle:
        'bg-red-100 border-red-500 text-red-900 dark:bg-red-600/20 dark:border-red-500/70 dark:text-red-100',
      idleStyle:
        'bg-white border-stone-300 text-slate-800 hover:border-red-500/60 hover:bg-red-50/60 dark:bg-[#141D2B] dark:border-white/10 dark:text-slate-200 dark:hover:border-red-400/50 dark:hover:bg-[#192334]',
      mobileSpanClass: 'col-span-1',
    },
    {
      id: 'fake_warrant',
      label: 'Test 2: Fake Arrest Warrant Image',
      icon: FileWarning,
      activeStyle:
        'bg-amber-100 border-amber-500 text-amber-950 dark:bg-amber-500/20 dark:border-amber-400/70 dark:text-amber-100',
      idleStyle:
        'bg-white border-stone-300 text-slate-800 hover:border-amber-500/60 hover:bg-amber-50/70 dark:bg-[#141D2B] dark:border-white/10 dark:text-slate-200 dark:hover:border-amber-400/50 dark:hover:bg-[#192334]',
      mobileSpanClass: 'col-span-1',
    },
    {
      id: 'genuine_bank',
      label: 'Test 3: Genuine Bank Alert',
      icon: CheckCircle2,
      activeStyle:
        'bg-emerald-100 border-emerald-600 text-emerald-950 dark:bg-emerald-500/20 dark:border-emerald-400/70 dark:text-emerald-100',
      idleStyle:
        'bg-white border-stone-300 text-slate-800 hover:border-emerald-600/60 hover:bg-emerald-50/70 dark:bg-[#141D2B] dark:border-white/10 dark:text-slate-200 dark:hover:border-emerald-400/50 dark:hover:bg-[#192334]',
      mobileSpanClass: 'col-span-2 sm:col-span-1',
    },
  ];

  return (
    <section
      aria-label="Test Live Scenarios"
      className="border-b border-stone-200 bg-[#EFECE5] transition-colors duration-200 dark:border-white/8 dark:bg-[#0E1520]"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-700 whitespace-nowrap shrink-0 dark:text-slate-400">
          <span>Test Live Scenarios</span>
          <span aria-hidden="true">·</span>
          <span className="font-normal text-slate-600 dark:text-slate-500">
            One-click instant demos
          </span>
        </div>

        {/* Wraps cleanly across 2 rows on mobile (no horizontal scroll), single row on desktop */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-center">
          {buttons.map((btn) => {
            const Icon = btn.icon;
            const isActive = activeScenario === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                disabled={isBusy}
                onClick={() => onRunScenario(btn.id)}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-center text-xs font-semibold leading-snug transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-wait disabled:opacity-60 sm:gap-2 sm:px-3.5 sm:text-[13px] lg:whitespace-nowrap lg:shrink-0 dark:focus-visible:outline-emerald-400 ${
                  btn.mobileSpanClass
                } ${isActive ? btn.activeStyle : btn.idleStyle}`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
