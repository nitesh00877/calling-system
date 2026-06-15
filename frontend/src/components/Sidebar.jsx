import { NavLink, useNavigate } from 'react-router-dom';
import { Phone, Radio, List, Users, BarChart2, Settings, LogOut, PhoneCall, Mic, Layers } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', icon: BarChart2, label: 'Dashboard' },
  { to: '/voice-broadcasting', icon: Radio, label: 'Voice Broadcasting' },
  { to: '/auto-dialer', icon: PhoneCall, label: 'Auto Dialer' },
  { to: '/call-logs', icon: List, label: 'Call Logs' },
  { to: '/contacts', icon: Users, label: 'Contacts' },
  { to: '/ivr', icon: Layers, label: 'IVR Builder' },
  { to: '/user-management', icon: Settings, label: 'User Management', adminOnly: true },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  // Filter items based on user role
  const visibleNavItems = navItems.filter(item => !item.adminOnly || user?.role === 'admin');

  return (
    <aside className="w-60 bg-gray-950 border-r border-gray-800 flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary-500 rounded-lg flex items-center justify-center">
            <Phone size={18} className="text-white" />
          </div>
          <div>
            <div className="font-bold text-white text-sm">TeleCRM</div>
            <div className="text-xs text-gray-500">{user?.companyName || 'Platform'}</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {visibleNavItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `sidebar-item ${isActive
                ? 'bg-primary-500/10 text-primary-400 border border-primary-500/20'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
              }`
            }
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User info */}
      <div className="border-t border-gray-800 p-3">
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="w-8 h-8 bg-primary-500/20 rounded-full flex items-center justify-center text-primary-400 text-xs font-bold">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-gray-200 truncate">{user?.name}</div>
            <div className="text-xs text-gray-500 truncate">{user?.role} · Ext {user?.extension}</div>
          </div>
        </div>
        <button onClick={handleLogout} className="sidebar-item text-gray-500 hover:text-red-400 hover:bg-red-400/10 w-full mt-1">
          <LogOut size={14} />
          <span className="text-xs">Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
