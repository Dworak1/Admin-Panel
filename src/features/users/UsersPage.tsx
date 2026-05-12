import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, ShieldOff, Shield, Loader2, Users } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../auth/AuthContext';
import type { CursorPage, User } from '../../types';

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days}d ago`;
}

const UsersPage: React.FC = () => {
  const qc = useQueryClient();
  const { activeCluster } = useAuth();
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['users', activeCluster, search],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (activeCluster && activeCluster !== 'both') params.cluster_id = activeCluster;
      if (search.trim()) params.q = search.trim();
      const res = await api.get<CursorPage<User>>('/users', { params });
      return res.data;
    },
  });

  const shadowBanMutation = useMutation({
    mutationFn: ({ id, ban }: { id: string; ban: boolean }) =>
      api.patch(`/users/${id}/shadow-ban`, { shadow_ban: ban }),
    onSettled: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });

  const users = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Users</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage reader/contributor accounts</p>
        </div>
        <div className="flex items-center bg-white border border-slate-200 rounded-lg px-3 py-1.5 gap-2 w-56">
          <Search size={14} className="text-slate-400 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search by name or phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent text-sm text-slate-700 placeholder-slate-400 focus:outline-none w-full"
          />
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="table-header">User</th>
              <th className="table-header">Phone</th>
              <th className="table-header">Role</th>
              <th className="table-header">Cluster</th>
              <th className="table-header">Followers</th>
              <th className="table-header">Joined</th>
              <th className="table-header">Status</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={7} className="table-cell text-center py-12 text-slate-400">
                  <Loader2 size={24} className="animate-spin mx-auto mb-2" />
                  Loading users…
                </td>
              </tr>
            )}
            {!isLoading && users.length === 0 && (
              <tr>
                <td colSpan={7} className="table-cell text-center py-12 text-slate-400">
                  <Users size={32} className="mx-auto mb-2 text-slate-300" />
                  No users found.
                </td>
              </tr>
            )}
            {users.map((user) => (
              <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="table-cell">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-200 flex-shrink-0 overflow-hidden">
                      {user.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs font-bold">
                          {user.name[0]?.toUpperCase()}
                        </div>
                      )}
                    </div>
                    <span className="text-sm font-medium text-slate-900">{user.name}</span>
                  </div>
                </td>
                <td className="table-cell text-sm text-slate-500">{user.phone}</td>
                <td className="table-cell">
                  <span className="capitalize text-sm text-slate-600">{user.role}</span>
                </td>
                <td className="table-cell">
                  <span className={user.cluster_id === 'tmn_cluster_id' ? 'cluster-tmn' : 'cluster-satara'}>
                    {user.cluster_id === 'tmn_cluster_id' ? 'TMN' : 'Satara'}
                  </span>
                </td>
                <td className="table-cell text-sm text-slate-500">{user.followers_count}</td>
                <td className="table-cell text-xs text-slate-400">{timeAgo(user.created_at)}</td>
                <td className="table-cell">
                  <button
                    onClick={() =>
                      shadowBanMutation.mutate({ id: user.id, ban: !user.is_shadow_banned })
                    }
                    title={user.is_shadow_banned ? 'Remove shadow ban' : 'Shadow ban user'}
                    className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg transition-colors ${
                      user.is_shadow_banned
                        ? 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {user.is_shadow_banned ? (
                      <><ShieldOff size={12} /> Banned</>
                    ) : (
                      <><Shield size={12} /> Active</>
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UsersPage;
