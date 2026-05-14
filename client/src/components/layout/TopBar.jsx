import { Bell, MagnifyingGlass, CaretDown, SignOut } from '@phosphor-icons/react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useState, useRef, useEffect } from 'react';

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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const pageTitle = routeNames[location.pathname] || 'Dashboard';

  return (
    <header className="h-16 flex items-center justify-between px-6 bg-zinc-900 border-b border-zinc-800 shrink-0">
      <h1 className="text-lg font-semibold tracking-tight text-zinc-100">
        {pageTitle}
      </h1>

      <div className="flex items-center gap-6">
        <div className="relative hidden md:block">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <MagnifyingGlass size={18} className="text-zinc-500" />
          </div>
          <input
            type="text"
            placeholder="Search patients, doctors..."
            className="w-64 bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 rounded-full pl-10 pr-4 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-4">
          <button className="relative p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-full transition-colors">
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
