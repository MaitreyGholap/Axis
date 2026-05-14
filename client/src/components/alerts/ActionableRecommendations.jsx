import { Lightbulb, ArrowRight } from '@phosphor-icons/react';
import { Button } from '../shared/Button';

export const ActionableRecommendations = ({ recommendations }) => {
  
  if (!recommendations || recommendations.length === 0) {
    return null;
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden h-full flex flex-col">
      <div className="px-6 py-5 border-b border-zinc-800 shrink-0 bg-zinc-950/30">
        <h3 className="text-lg font-semibold text-zinc-100 tracking-tight flex items-center gap-2">
          <Lightbulb size={20} className="text-amber-500" weight="fill" />
          AI Recommendations
        </h3>
        <p className="text-sm text-zinc-500 mt-1">Suggested actions to improve flow</p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {recommendations.map(rec => (
          <div key={rec.id} className="relative pl-6 before:absolute before:left-0 before:top-2 before:bottom-0 before:w-0.5 before:bg-zinc-800 before:rounded-full">
            <div className="absolute left-[-4px] top-2 w-[10px] h-[10px] rounded-full bg-amber-500 border-[3px] border-zinc-900" />
            
            <h4 className="text-zinc-100 font-medium mb-2">{rec.title}</h4>
            <p className="text-sm text-zinc-400 mb-4 leading-relaxed">{rec.description}</p>
            
            <Button variant="outline" className="text-xs py-1.5 px-3 gap-1.5 border-zinc-700">
              {rec.action} <ArrowRight size={12} weight="bold" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};
