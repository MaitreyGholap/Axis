import { motion, AnimatePresence } from 'framer-motion';
import { WarningCircle, Info, Warning, X } from '@phosphor-icons/react';

const formatTimeAgo = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInMinutes = Math.floor((now - date) / (1000 * 60));
  
  if (diffInMinutes < 1) return 'Just now';
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  
  return '1d ago';
};

export const AlertList = ({ alerts, onDismiss }) => {
  
  const getIcon = (severity) => {
    switch(severity) {
      case 'Critical': return <WarningCircle size={24} weight="fill" className="text-rose-500" />;
      case 'Warning': return <Warning size={24} weight="fill" className="text-amber-500" />;
      case 'Info': return <Info size={24} weight="fill" className="text-blue-500" />;
      default: return null;
    }
  };

  const getBorderColor = (severity) => {
    switch(severity) {
      case 'Critical': return 'border-rose-500/30';
      case 'Warning': return 'border-amber-500/30';
      case 'Info': return 'border-blue-500/30';
      default: return 'border-zinc-800';
    }
  };

  const getBgColor = (severity) => {
    switch(severity) {
      case 'Critical': return 'bg-rose-500/5';
      case 'Warning': return 'bg-amber-500/5';
      case 'Info': return 'bg-blue-500/5';
      default: return 'bg-zinc-900';
    }
  };

  if (!alerts || alerts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[300px] border border-zinc-800 border-dashed rounded-2xl bg-zinc-900/50">
        <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4">
          <Info size={24} className="text-emerald-500" />
        </div>
        <h3 className="text-zinc-100 font-medium mb-1">No Active Alerts</h3>
        <p className="text-zinc-500 text-sm">System is operating normally.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AnimatePresence>
        {alerts.map((alert) => (
          <motion.div 
            key={alert.id}
            initial={{ opacity: 0, height: 0, y: -20 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, scale: 0.95, marginBottom: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className={`border rounded-xl p-5 flex items-start gap-4 ${getBorderColor(alert.severity)} ${getBgColor(alert.severity)}`}
          >
            <div className="shrink-0 mt-0.5">
              {getIcon(alert.severity)}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-bold uppercase tracking-wider
                    ${alert.severity === 'Critical' ? 'text-rose-500' : 
                      alert.severity === 'Warning' ? 'text-amber-500' : 'text-blue-500'}
                  `}>
                    {alert.severity}
                  </span>
                  <span className="text-xs text-zinc-500 font-mono">
                    {alert.departmentId}
                  </span>
                </div>
                <span className="text-xs text-zinc-500 font-mono shrink-0">
                  {formatTimeAgo(alert.timestamp)}
                </span>
              </div>
              <p className="text-zinc-200 leading-snug pr-8 text-[15px]">
                {alert.message}
              </p>
            </div>

            {onDismiss && (
              <button
                onClick={() => onDismiss(alert.id)}
                className="shrink-0 p-1.5 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors"
                aria-label="Dismiss alert"
              >
                <X size={18} />
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
