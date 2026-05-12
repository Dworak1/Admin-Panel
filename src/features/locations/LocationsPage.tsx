import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Loader2, MapPin, ToggleLeft, ToggleRight } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../auth/AuthContext';
import type { ClusterId, Location } from '../../types';

const LocationsPage: React.FC = () => {
  const qc = useQueryClient();
  const { activeCluster } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Location | null>(null);
  const [name, setName] = useState('');

  const clusterId = (activeCluster === 'both' ? 'satara_cluster_id' : activeCluster) as ClusterId;

  const { data: locations = [], isLoading } = useQuery({
    queryKey: ['locations', activeCluster],
    queryFn: async () => {
      const params = activeCluster && activeCluster !== 'both' ? { cluster_id: activeCluster } : {};
      const res = await api.get<Location[]>('/locations', { params });
      return res.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload: { name: string; cluster_id: ClusterId }) =>
      editing
        ? api.patch(`/locations/${editing.id}`, payload)
        : api.post('/locations', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['locations'] });
      setShowForm(false);
      setEditing(null);
      setName('');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      api.patch(`/locations/${id}`, { active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['locations'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/locations/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['locations'] }),
  });

  const openEdit = (loc: Location) => {
    setEditing(loc);
    setName(loc.name);
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Locations</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Predefined location list shown in the article post form
          </p>
        </div>
        <button
          className="btn-primary"
          onClick={() => { setEditing(null); setName(''); setShowForm(true); }}
        >
          <Plus size={16} /> Add Location
        </button>
      </div>

      {showForm && (
        <div className="card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-800">
            {editing ? 'Edit Location' : 'New Location'}
          </h3>
          <div className="max-w-sm">
            <label className="form-label">Location Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Satara, Maharashtra, India"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditing(null); }}>
              Cancel
            </button>
            <button
              className="btn-primary"
              disabled={!name.trim() || saveMutation.isPending}
              onClick={() => saveMutation.mutate({ name, cluster_id: clusterId })}
            >
              {saveMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
              {editing ? 'Save' : 'Create'}
            </button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="table-header">Name</th>
              <th className="table-header">Cluster</th>
              <th className="table-header">Status</th>
              <th className="table-header">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={4} className="table-cell text-center py-10 text-slate-400">
                  <Loader2 size={20} className="animate-spin mx-auto" />
                </td>
              </tr>
            )}
            {!isLoading && locations.length === 0 && (
              <tr>
                <td colSpan={4} className="table-cell text-center py-10 text-slate-400">
                  <MapPin size={28} className="mx-auto mb-2 text-slate-300" />
                  No locations yet.
                </td>
              </tr>
            )}
            {locations.map((loc) => (
              <tr key={loc.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="table-cell font-medium text-slate-900">{loc.name}</td>
                <td className="table-cell">
                  <span className={loc.cluster_id === 'tmn_cluster_id' ? 'cluster-tmn' : 'cluster-satara'}>
                    {loc.cluster_id === 'tmn_cluster_id' ? 'TMN' : 'Satara'}
                  </span>
                </td>
                <td className="table-cell">
                  <button
                    onClick={() => toggleMutation.mutate({ id: loc.id, active: !loc.active })}
                    className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${
                      loc.active ? 'text-emerald-600 hover:text-emerald-700' : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {loc.active
                      ? <><ToggleRight size={16} /> Active</>
                      : <><ToggleLeft size={16} /> Inactive</>}
                  </button>
                </td>
                <td className="table-cell">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEdit(loc)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate(loc.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default LocationsPage;
