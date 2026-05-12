import React, { useState } from 'react';
import { Bell, Search, LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import type { ClusterId } from '../types';

const CLUSTER_LABELS: Record<string, string> = {
  tmn_cluster_id: 'TMN News',
  satara_cluster_id: 'Satara Today',
  both: 'All Clusters',
};

const Navbar: React.FC = () => {
  const { user, isMasterAdmin, activeCluster, setActiveCluster, logout } = useAuth();
  const [clusterMenuOpen, setClusterMenuOpen] = useState(false);

  const initials = user?.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) ?? 'A';

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 flex-shrink-0 z-10">
      {/* Search */}
      <div className="flex items-center bg-slate-100 rounded-full px-3.5 py-2 w-72 gap-2">
        <Search size={16} className="text-slate-400 flex-shrink-0" />
        <input
          type="text"
          placeholder="Search articles, users…"
          className="bg-transparent border-none focus:outline-none text-sm text-slate-700 placeholder-slate-400 w-full"
        />
      </div>

      <div className="flex items-center gap-3">
        {/* Cluster selector — Master Admin only */}
        {isMasterAdmin && (
          <div className="relative">
            <button
              onClick={() => setClusterMenuOpen((v) => !v)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <span
                className={
                  activeCluster === 'tmn_cluster_id'
                    ? 'cluster-tmn'
                    : activeCluster === 'satara_cluster_id'
                    ? 'cluster-satara'
                    : 'inline-flex items-center rounded-md bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-700'
                }
              >
                {CLUSTER_LABELS[activeCluster ?? 'both']}
              </span>
              <ChevronDown size={14} className="text-slate-400" />
            </button>

            {clusterMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setClusterMenuOpen(false)}
                />
                <div className="absolute right-0 top-full mt-1.5 z-20 w-44 rounded-xl border border-slate-200 bg-white shadow-lg py-1">
                  {(['both', 'tmn_cluster_id', 'satara_cluster_id'] as const).map((id) => (
                    <button
                      key={id}
                      onClick={() => {
                        setActiveCluster(id as ClusterId | 'both');
                        setClusterMenuOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-sm transition-colors hover:bg-slate-50 ${
                        activeCluster === id ? 'font-semibold text-primary-600' : 'text-slate-700'
                      }`}
                    >
                      {CLUSTER_LABELS[id]}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Notifications */}
        <button className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary-600 rounded-full border-2 border-white" />
        </button>

        {/* Divider */}
        <div className="h-8 w-px bg-slate-200" />

        {/* User info */}
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-slate-900 leading-tight">{user?.name ?? 'Admin'}</p>
            <p className="text-xs text-slate-500 capitalize">
              {user?.role?.replace('_', ' ') ?? ''}
            </p>
          </div>
          <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-sm flex-shrink-0">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-full h-full rounded-full object-cover" />
            ) : (
              initials
            )}
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={logout}
          title="Sign out"
          className="p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 rounded-full transition-colors"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
};

export default Navbar;
