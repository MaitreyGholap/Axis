import { TrendUp, TrendDown } from '@phosphor-icons/react';
import { AnimatedCounter } from '../shared/AnimatedCounter';

export const StatMetric = ({ label, value, delta, format = 'number', isPositiveGood = true }) => {
  // delta is null when there is nothing to compare with (e.g. no data for the day before)
  const hasDelta = delta !== null && delta !== undefined;
  const isPositiveDelta = hasDelta && delta > 0;
  const isNeutralDelta = !hasDelta || delta === 0;
  
  // Determine if the current delta is "good" or "bad" based on context
  let deltaColor = 'text-zinc-500';
  if (!isNeutralDelta) {
    if (isPositiveGood) {
      deltaColor = isPositiveDelta ? 'text-emerald-500' : 'text-rose-500';
    } else {
      deltaColor = isPositiveDelta ? 'text-rose-500' : 'text-emerald-500';
    }
  }

  const formatFn = (val) => {
    if (format === 'percent') return `${Math.round(val)}%`;
    if (format === 'time') return `${Math.round(val)}m`;
    return Math.round(val).toLocaleString();
  };

  return (
    <div className="flex flex-col py-2 px-6 border-r border-zinc-800 last:border-r-0 min-w-0">
      <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2 truncate">
        {label}
      </h3>
      
      <div className="flex items-baseline gap-3">
        <AnimatedCounter 
          value={value} 
          formatFn={formatFn}
          className="text-3xl font-bold font-mono tracking-tight text-zinc-100" 
        />
        
        {!isNeutralDelta && (
          <div className={`flex items-center gap-0.5 text-xs font-medium ${deltaColor}`}>
            {isPositiveDelta ? <TrendUp weight="bold" /> : <TrendDown weight="bold" />}
            <span>{Math.abs(delta)}%</span>
          </div>
        )}
      </div>
    </div>
  );
};
