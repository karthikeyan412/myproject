import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  ShieldCheck,
  BarChart3,
  History,
  User,
  Settings,
  ShieldAlert,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();

  const links = [
    { to: '/', label: 'Dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
    { to: '/scan', label: 'URL Scanner', icon: <ShieldCheck className="h-5 w-5" /> },
    { to: '/analytics', label: 'Analytics', icon: <BarChart3 className="h-5 w-5" /> },
    { to: '/history', label: 'Scan History', icon: <History className="h-5 w-5" /> },
    { to: '/profile', label: 'User Profile', icon: <User className="h-5 w-5" /> },
  ];

  if (user?.is_admin) {
    links.push({
      to: '/admin',
      label: 'Admin Panel',
      icon: <Settings className="h-5 w-5" />,
    });
  }

  return (
    <aside className="w-64 border-r border-slate-200/50 dark:border-slate-800/50 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md flex flex-col p-4 space-y-6">
      <div className="flex flex-col space-y-1">
        <span className="text-xs font-semibold text-slate-400 px-3 uppercase tracking-wider">
          SecOps Core Navigation
        </span>
      </div>
      <nav className="flex-1 flex flex-col space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${
                isActive
                  ? 'bg-slate-900 text-white dark:bg-slate-50 dark:text-slate-900 shadow-md font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/50'
              }`
            }
          >
            {link.icon}
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>
      {user?.is_admin && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center space-x-2.5">
          <ShieldAlert className="h-4 w-4 text-red-500" />
          <span className="text-xs font-medium text-red-600 dark:text-red-400">
            Elevated Admin Session
          </span>
        </div>
      )}
    </aside>
  );
};
export default Sidebar;
