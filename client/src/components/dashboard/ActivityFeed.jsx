import { motion, AnimatePresence } from 'framer-motion';
import { WarningCircle, UserPlus, UserMinus, Bed } from '@phosphor-icons/react';
import { Badge } from '../shared/Badge';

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

export const ActivityFeed = ({ activities }) => {
  
  const getIcon = (type) => {
    switch(type) {
      case 'Alert': return <WarningCircle size={16} className="text-rose-500" />;
      case 'Admission': return <UserPlus size={16} className="text-amber-500" />;
      case 'Discharge': return <UserMinus size={16} className="text-emerald-500" />;
      case 'Transfer': return <Bed size={16} className="text-zinc-400" />;
      default: return <div className="w-2 h-2 rounded-full bg-zinc-600" />;
    }
  };

  const getBadgeVariant = (type) => {
    switch(type) {
      case 'Alert': return 'critical';
      case 'Admission': return 'warning';
      case 'Discharge': return 'success';
      default: return 'neutral';
    }
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col h-full">
      <div className="px-6 py-5 border-b border-zinc-800">
        <h3 className="text-lg font-semibold text-zinc-100 tracking-tight">Live Activity Feed</h3>
        <p className="text-sm text-zinc-500">Recent system events</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2">
        {(!activities || activities.length === 0) ? (
          <div className="flex items-center justify-center h-40 text-sm text-zinc-500">
            No recent activity
          </div>
        ) : (
          <ul className="space-y-1">
            <AnimatePresence initial={false}>
              {activities.map((activity) => (
                <motion.li 
                  key={activity.id}
                  initial={{ opacity: 0, height: 0, y: -10 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  className="flex items-start gap-4 p-4 hover:bg-zinc-800/50 rounded-xl transition-colors group"
                >
                  <div className="mt-0.5 p-2 bg-zinc-800 rounded-lg group-hover:bg-zinc-900 transition-colors">
                    {getIcon(activity.type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <Badge variant={getBadgeVariant(activity.type)}>{activity.type}</Badge>
                      <span className="text-xs text-zinc-500 font-mono shrink-0">
                        {formatTimeAgo(activity.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-300 leading-snug">
                      {activity.message}
                    </p>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  );
};
