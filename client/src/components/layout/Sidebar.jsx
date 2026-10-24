import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  SquaresFour, 
  Users, 
  CalendarBlank, 
  Bed, 
  ChartLineUp, 
  WarningCircle,
  CaretDoubleLeft,
  CaretDoubleRight,
  SignOut
} from '@phosphor-icons/react';
import { useAuth } from '../../hooks/useAuth';

const navItems = [
  { path: '/', label: 'Dashboard', icon: SquaresFour, roles: ['Admin', 'Doctor', 'Receptionist'] },
  { path: '/patients', label: 'Patients', icon: Users, roles: ['Admin', 'Doctor', 'Receptionist'] },
  { path: '/appointments', label: 'Appointments', icon: CalendarBlank, roles: ['Admin', 'Doctor', 'Receptionist'] },
  { path: '/resources', label: 'Resources', icon: Bed, roles: ['Admin', 'Doctor', 'Receptionist'] },
  { path: '/analytics', label: 'Analytics', icon: ChartLineUp, roles: ['Admin', 'Doctor'] },
  { path: '/alerts', label: 'Alerts', icon: WarningCircle, roles: ['Admin', 'Doctor', 'Receptionist'] },
];

export const Sidebar = () => {
  // Remember whether the sidebar was collapsed between visits
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('axis_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const { user } = useAuth();

  useEffect(() => {
    try {
      localStorage.setItem('axis_sidebar_collapsed', String(collapsed));
    } catch {
      // storage unavailable, nothing to do
    }
  }, [collapsed]);

  const filteredNav = navItems.filter(item => item.roles.includes(user?.role));

  return (
    <aside 
      className={`
        flex flex-col bg-zinc-900 border-r border-zinc-800 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]
        ${collapsed ? 'w-[72px]' : 'w-[260px]'}
      `}
    >
      <div className="flex items-center justify-between h-16 px-4 border-b border-zinc-800">
        {!collapsed && (
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="w-8 h-8 rounded bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
              <span className="text-amber-500 font-bold text-lg font-mono">A</span>
            </div>
            <span className="font-semibold tracking-tight text-zinc-100 whitespace-nowrap">Axis Health</span>
          </div>
        )}
        {collapsed && (
          <div className="w-full flex justify-center">
            <div className="w-8 h-8 rounded bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
              <span className="text-amber-500 font-bold text-lg font-mono">A</span>
            </div>
          </div>
        )}
      </div>

      <nav className="flex-1 py-6 px-3 flex flex-col gap-1 overflow-y-auto overflow-x-hidden">
        {filteredNav.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors group relative
              ${isActive 
                ? 'bg-zinc-800 text-amber-500' 
                : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'}
            `}
            title={collapsed ? item.label : undefined}
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-amber-500 rounded-r-full"
                  />
                )}
                <item.icon size={22} weight={isActive ? 'fill' : 'regular'} className="shrink-0" />
                {!collapsed && (
                  <span className="font-medium whitespace-nowrap">{item.label}</span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-zinc-800 flex flex-col gap-2">
        <button 
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="flex items-center justify-center p-2 rounded-lg text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300 transition-colors w-full"
        >
          {collapsed ? <CaretDoubleRight size={20} /> : <CaretDoubleLeft size={20} />}
        </button>

        <div className={`flex items-center gap-3 p-2 rounded-lg bg-zinc-950/50 border border-zinc-800 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-sm font-medium text-zinc-300 shrink-0">
            {user.avatar}
          </div>
          {!collapsed && (
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium text-zinc-200 truncate">{user.name}</p>
              <p className="text-xs text-zinc-500 truncate">{user.role}</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
