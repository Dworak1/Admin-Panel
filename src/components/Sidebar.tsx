import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  CheckCircle,
  Sparkles,
  Tag,
  Users,
  Megaphone,
  Flag,
  MapPin,
  Zap,
  ChevronLeft,
  ChevronRight,
  Newspaper,
} from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
}

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
  badge?: number;
  masterOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard',          path: '/' },
  { icon: Clock,           label: 'Pending Queue',      path: '/pending' },
  { icon: CheckCircle,     label: 'Published Articles', path: '/published' },
  { icon: Sparkles,        label: 'AI Editor',          path: '/ai-editor' },
  { icon: Tag,             label: 'Categories',         path: '/categories' },
  { icon: MapPin,          label: 'Locations',          path: '/locations' },
  { icon: Zap,             label: 'Breaking News',      path: '/breaking-news' },
  { icon: Users,           label: 'Users',              path: '/users' },
  { icon: Megaphone,       label: 'Ads',                path: '/ads', masterOnly: true },
  { icon: Flag,            label: 'Reports',            path: '/reports' },
];

const Sidebar: React.FC<SidebarProps> = ({ collapsed, setCollapsed }) => {
  const { isMasterAdmin } = useAuth();

  const visibleItems = NAV_ITEMS.filter((item) => !item.masterOnly || isMasterAdmin);

  return (
    <aside
      className={`bg-slate-900 text-white h-screen flex flex-col flex-shrink-0 transition-all duration-300 ${
        collapsed ? 'w-[72px]' : 'w-60'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-slate-800 flex-shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-primary-600 flex items-center justify-center">
              <Newspaper size={15} className="text-white" />
            </div>
            <span className="font-bold text-[15px] tracking-tight truncate">TMN Admin</span>
          </div>
        )}
        {collapsed && (
          <div className="w-full flex justify-center">
            <div className="w-7 h-7 rounded-lg bg-primary-600 flex items-center justify-center">
              <Newspaper size={15} className="text-white" />
            </div>
          </div>
        )}
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors flex-shrink-0"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft size={18} />
          </button>
        )}
      </div>

      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          className="mx-auto mt-3 p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          aria-label="Expand sidebar"
        >
          <ChevronRight size={18} />
        </button>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto mt-2 px-2 space-y-0.5 scrollbar-hide">
        {visibleItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-sm font-medium group ${
                isActive
                  ? 'bg-primary-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
              }`
            }
          >
            <item.icon size={18} className="flex-shrink-0" />
            {!collapsed && (
              <span className="truncate">{item.label}</span>
            )}
            {!collapsed && item.badge != null && item.badge > 0 && (
              <span className="ml-auto flex-shrink-0 rounded-full bg-primary-500 px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                {item.badge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="px-3 py-3 border-t border-slate-800 flex-shrink-0">
          <p className="text-[10px] text-slate-600 text-center tracking-wide uppercase">
            Today Media Network
          </p>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
