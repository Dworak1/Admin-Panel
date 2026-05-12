import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, ToggleLeft, ToggleRight, Trash2, Megaphone, Loader2 } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../auth/AuthContext';
import type { Ad, AdType, ClusterId } from '../../types';

const EMPTY: Omit<Ad, 'id' | 'created_at'> = {
  cluster_id: 'satara_cluster_id',
  title: '',
  media_url: '',
  target_url: '',
  ad_type: 'feed_card',
  position: 5,
  active: true,
  start_date: '',
  end_date: '',
};

const AdsPage: React.FC = () => {
  const qc = useQueryClient();
  const { activeCluster } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });

  const clusterId = (activeCluster === 'both' ? 'satara_cluster_id' : activeCluster) as ClusterId;

  const { data: ads = [], isLoading } = useQuery({
    queryKey: ['ads', activeCluster],
    queryFn: async () => {
      const params = activeCluster && activeCluster !== 'both' ? { cluster_id: activeCluster } : {};
      const res = await api.get<Ad[]>('/ads', { params });
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (payload: typeof form) => api.post('/ads', { ...payload, cluster_id: clusterId }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['ads'] }); setShowForm(false); setForm({ ...EMPTY }); },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      api.patch(`/ads/${id}`, { active }),
    onSettled: () => qc.invalidateQueries({ queryKey: ['ads'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/ads/${id}`),
    onSettled: () => qc.invalidateQueries({ queryKey: ['ads'] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Ads</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage feed-injected ad cards and sponsored articles
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={16} /> Create Ad
        </button>
      </div>

      {showForm && (
        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-800">New Ad</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Title</label>
              <input type="text" className="form-input" value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">Ad Type</label>
              <select
                className="form-input"
                value={form.ad_type}
                onChange={(e) => setForm((f) => ({ ...f, ad_type: e.target.value as AdType }))}
              >
                <option value="feed_card">Feed Card</option>
                <option value="sponsored_article">Sponsored Article</option>
              </select>
            </div>
            <div>
              <label className="form-label">Media URL</label>
              <input type="url" className="form-input" value={form.media_url}
                onChange={(e) => setForm((f) => ({ ...f, media_url: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">Target URL</label>
              <input type="url" className="form-input" value={form.target_url}
                onChange={(e) => setForm((f) => ({ ...f, target_url: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">Feed Position (every Nth card)</label>
              <input type="number" min={1} className="form-input" value={form.position}
                onChange={(e) => setForm((f) => ({ ...f, position: Number(e.target.value) }))} />
            </div>
            <div>
              <label className="form-label">Start Date</label>
              <input type="date" className="form-input" value={form.start_date}
                onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">End Date</label>
              <input type="date" className="form-input" value={form.end_date}
                onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))} />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button
              className="btn-primary"
              disabled={!form.title.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate(form)}
            >
              {createMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
              Create Ad
            </button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="table-header">Title</th>
              <th className="table-header">Type</th>
              <th className="table-header">Cluster</th>
              <th className="table-header">Position</th>
              <th className="table-header">Period</th>
              <th className="table-header">Status</th>
              <th className="table-header">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={7} className="table-cell text-center py-10 text-slate-400">
                <Loader2 size={20} className="animate-spin mx-auto" /></td></tr>
            )}
            {!isLoading && ads.length === 0 && (
              <tr><td colSpan={7} className="table-cell text-center py-10 text-slate-400">
                <Megaphone size={28} className="mx-auto mb-2 text-slate-300" />No ads yet.</td></tr>
            )}
            {ads.map((ad) => (
              <tr key={ad.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="table-cell font-medium text-slate-900">{ad.title}</td>
                <td className="table-cell text-sm text-slate-500 capitalize">
                  {ad.ad_type.replace('_', ' ')}
                </td>
                <td className="table-cell">
                  <span className={ad.cluster_id === 'tmn_cluster_id' ? 'cluster-tmn' : 'cluster-satara'}>
                    {ad.cluster_id === 'tmn_cluster_id' ? 'TMN' : 'Satara'}
                  </span>
                </td>
                <td className="table-cell text-sm text-slate-500">every {ad.position}th</td>
                <td className="table-cell text-xs text-slate-400">
                  {ad.start_date} → {ad.end_date}
                </td>
                <td className="table-cell">
                  <button
                    onClick={() => toggleMutation.mutate({ id: ad.id, active: !ad.active })}
                    className={`flex items-center gap-1 text-xs font-medium transition-colors ${
                      ad.active ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    {ad.active ? <><ToggleRight size={16} /> Live</> : <><ToggleLeft size={16} /> Paused</>}
                  </button>
                </td>
                <td className="table-cell">
                  <button
                    onClick={() => deleteMutation.mutate(ad.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 size={14} />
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

export default AdsPage;
