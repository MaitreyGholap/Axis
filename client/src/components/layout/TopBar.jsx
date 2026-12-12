import { Bell, MagnifyingGlass, CaretDown, SignOut } from '@phosphor-icons/react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useState, useRef, useEffect } from 'react';
import { useAnalyticsStatus } from '../../hooks/useAnalyticsStatus';

const routeNames = {
  '/': 'Dashboard Overview',
  '/patients': 'Patient Management',
  '/appointments': 'Appointment Scheduling',
  '/resources': 'Resource Monitoring',
  '/analytics': 'Analytics Dashboard',
  '/alerts': 'Alerts & Recommendations'
};

export const TopBar = () => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const analytics = useAnalyticsStatus();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Press "/" anywhere to jump to the search box
  useEffect(() => {
    const handleKeyDown = (event) => {
      const tag = event.target.tagName;
      if (event.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && !event.target.isContentEditable) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const pageTitle = routeNames[location.pathname] || 'Dashboard';
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  return (
    <header className="h-16 flex items-center justify-between px-6 bg-zinc-900 border-b border-zinc-800 shrink-0">
      <div className="flex flex-col leading-tight">
        <h1 className="text-lg font-semibold tracking-tight text-zinc-100">
          {pageTitle}
        </h1>
        <span className="text-xs text-zinc-500">
          {today}
          {analytics.label && (
            <span title={analytics.updatedAt ? new Date(analytics.updatedAt).toLocaleString() : 'The hourly analytics job has not run yet'}>
              {' · '}{analytics.label}
            </span>
          )}
        </span>
      </div>

      <div className="flex items-center gap-6">
        <div className="relative hidden md:block">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <MagnifyingGlass size={18} className="text-zinc-500" />
          </div>
          <input
            ref={searchRef}
            type="text"
            placeholder="Search patients, doctors..."
            onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
            className="peer w-64 focus:w-72 bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 rounded-full pl-10 pr-10 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all duration-300"
          />
          <kbd className="absolute inset-y-0 right-3 my-auto h-5 px-1.5 flex items-center rounded border border-zinc-700 bg-zinc-900 text-[10px] font-mono text-zinc-500 pointer-events-none peer-focus:opacity-0 transition-opacity">
            /
          </kbd>
        </div>

        <div className="flex items-center gap-4">
          <button
            aria-label="Notifications"
            title="Notifications"
            className="relative p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-full transition-colors"
          >
            <Bell size={22} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 border-2 border-zinc-900" />
          </button>

          <div className="relative" ref={menuRef}>
            <button 
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 hover:bg-zinc-800 p-1 pr-2 rounded-full transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-sm font-medium text-zinc-300">
                {user?.avatar}
              </div>
              <CaretDown size={14} className="text-zinc-500" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-zinc-900 border border-zinc-800 rounded-xl shadow-xl overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-zinc-800">
                  <p className="text-sm font-medium text-zinc-100">{user?.name}</p>
                  <p className="text-xs text-zinc-500">{user?.email}</p>
                </div>
                <div className="p-1">
                  <button 
                    onClick={logout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-300 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                  >
                    <SignOut size={16} />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
