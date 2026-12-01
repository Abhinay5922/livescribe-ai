'use client';

interface Props {
  volume: number; // 0-100
}

export default function VolumeBar({ volume }: Props) {
  const bars = 24;
  const activeBars = Math.round((volume / 100) * bars);

  return (
    <div 
      className="flex items-center gap-[3px] h-7 px-3 bg-slate-100/80 dark:bg-slate-900/60 rounded-xl border border-slate-200/50 dark:border-slate-800/40" 
      aria-label={`Volume: ${Math.round(volume)}%`}
    >
      {Array.from({ length: bars }).map((_, i) => {
        const isActive = i < activeBars;
        let barColorClass = 'bg-slate-200 dark:bg-slate-800';
        
        if (isActive) {
          if (i < bars * 0.5) {
            // Low frequencies
            barColorClass = 'bg-gradient-to-t from-indigo-500 to-indigo-400';
          } else if (i < bars * 0.8) {
            // Mid frequencies
            barColorClass = 'bg-gradient-to-t from-violet-500 to-violet-400';
          } else {
            // Peak/high frequencies
            barColorClass = 'bg-gradient-to-t from-rose-500 to-rose-400';
          }
        }

        return (
          <div
            key={i}
            className={`w-[3px] rounded-full transition-all duration-75 ${barColorClass}`}
            style={{
              height: `${30 + Math.sin((i / bars) * Math.PI) * 70}%`,
            }}
          />
        );
      })}
    </div>
  );
}
