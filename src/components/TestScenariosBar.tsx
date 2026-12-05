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
  }> = [
    {
      id: 'cbi_call',
      label: 'Test 1: Fake CBI Digital Arrest Call',
      icon: Volume2,
      activeStyle: 'bg-red-600/20 border-red-500/70 text-red-100',
      idleStyle: 'bg-[#141D2B] border-white/10 text-slate-200 hover:border-red-400/50 hover:bg-[#192334]',
    },
    {
      id: 'fake_warrant',
      label: 'Test 2: Fake Arrest Warrant Image',
      icon: FileWarning,
      activeStyle: 'bg-amber-500/20 border-amber-400/70 text-amber-100',
      idleStyle: 'bg-[#141D2B] border-white/10 text-slate-200 hover:border-amber-400/50 hover:bg-[#192334]',
    },
    {
      id: 'genuine_bank',
      label: 'Test 3: Genuine Bank Alert',
      icon: CheckCircle2,
      activeStyle: 'bg-emerald-500/20 border-emerald-400/70 text-emerald-100',
      idleStyle: 'bg-[#141D2B] border-white/10 text-slate-200 hover:border-emerald-400/50 hover:bg-[#192334]',
    },
  ];

  return (
    <section
      aria-label="Test Live Scenarios"
      className="border-b border-white/8 bg-[#0E1520]"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-400 whitespace-nowrap shrink-0">
          <span>Test Live Scenarios</span>
          <span aria-hidden="true">·</span>
          <span className="font-normal text-slate-500">One-click instant demos</span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0 lg:flex lg:flex-wrap">
          {buttons.map((btn) => {
            const Icon = btn.icon;
            const isActive = activeScenario === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                disabled={isBusy}
                onClick={() => onRunScenario(btn.id)}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:cursor-wait disabled:opacity-60 whitespace-nowrap shrink-0 sm:text-[13px] ${
                  isActive ? btn.activeStyle : btn.idleStyle
                }`}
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
