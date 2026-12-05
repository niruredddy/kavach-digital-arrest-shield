interface AudioWaveformProps {
  active: boolean;
  variant?: 'advice' | 'listen' | 'scammer';
  barCount?: number;
}

const HEIGHT_PATTERN = [
  24, 48, 36, 74, 52, 92, 60, 42, 84, 98, 66, 44, 78, 56, 94, 48, 70, 38, 86, 62, 40, 76, 50, 30,
];

export function AudioWaveform({
  active,
  variant = 'advice',
  barCount = 24,
}: AudioWaveformProps) {
  const bars = Array.from({ length: barCount }, (_, idx) => {
    const baseHeight = HEIGHT_PATTERN[idx % HEIGHT_PATTERN.length];
    let colorClass = 'bg-emerald-600 dark:bg-emerald-400';

    if (variant === 'advice') {
      const ratio = idx / Math.max(1, barCount - 1);
      if (ratio < 0.28) colorClass = 'bg-sky-600 dark:bg-sky-300';
      else if (ratio < 0.55) colorClass = 'bg-emerald-600 dark:bg-emerald-300';
      else if (ratio < 0.8) colorClass = 'bg-amber-600 dark:bg-amber-300';
      else colorClass = 'bg-rose-600 dark:bg-rose-400';
    } else if (variant === 'scammer') {
      colorClass = idx % 3 === 0 ? 'bg-rose-600 dark:bg-rose-400' : 'bg-red-600 dark:bg-red-500';
    } else {
      colorClass = idx % 2 === 0 ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-teal-600 dark:bg-teal-300';
    }

    return {
      key: idx,
      heightPercent: baseHeight,
      delayMs: (idx % 7) * 95,
      colorClass,
    };
  });

  return (
    <div
      className="flex h-10 w-full items-center justify-between gap-1 px-1"
      aria-hidden="true"
    >
      {bars.map((bar) => (
        <span
          key={bar.key}
          className={`w-1 rounded-full transition-opacity duration-200 ${bar.colorClass} ${
            active ? 'kavach-wave-bar opacity-100' : 'opacity-55'
          }`}
          style={{
            height: `${active ? bar.heightPercent : Math.max(22, Math.round(bar.heightPercent * 0.55))}%`,
            animationDelay: `${bar.delayMs}ms`,
          }}
        />
      ))}
    </div>
  );
}
