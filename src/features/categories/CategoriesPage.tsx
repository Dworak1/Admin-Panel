import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Loader2, Tag } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../auth/AuthContext';
import type { Category, ClusterId } from '../../types';

interface CategoryFormData {
  name_en: string;
  name_mr: string;
  name_hi: string;
}

const EMPTY_FORM: CategoryFormData = { name_en: '', name_mr: '', name_hi: '' };

const CategoriesPage: React.FC = () => {
  const qc = useQueryClient();
  const { activeCluster } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryFormData>(EMPTY_FORM);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories', activeCluster],
    queryFn: async () => {
      const params =
        activeCluster && activeCluster !== 'both'
          ? { cluster_id: activeCluster }
          : {};
      const res = await api.get<Category[]>('/categories', { params });
      return res.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: (data: CategoryFormData & { cluster_id: ClusterId }) =>
      editing
        ? api.patch(`/categories/${editing.id}`, data)
        : api.post('/categories', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      setShowForm(false);
      setEditing(null);
      setForm(EMPTY_FORM);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/categories/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  });

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setForm({ name_en: cat.name_en, name_mr: cat.name_mr, name_hi: cat.name_hi });
    setShowForm(true);
  };

  const clusterId = (activeCluster === 'both' ? 'satara_cluster_id' : activeCluster) as ClusterId;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Categories</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage article categories per cluster</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => { setEditing(null); setForm(EMPTY_FORM); setShowForm(true); }}
        >
          <Plus size={16} /> New Category
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-800">
            {editing ? 'Edit Category' : 'New Category'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {(['name_en', 'name_mr', 'name_hi'] as const).map((field) => (
              <div key={field}>
                <label className="form-label capitalize">
                  {field.replace('name_', '').toUpperCase()} Name
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder={`Name in ${field.replace('name_', '')}`}
                  value={form[field]}
                  onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditing(null); }}>
              Cancel
            </button>
            <button
              className="btn-primary"
              onClick={() => saveMutation.mutate({ ...form, cluster_id: clusterId })}
              disabled={!form.name_en.trim() || saveMutation.isPending}
            >
              {saveMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
              {editing ? 'Save Changes' : 'Create'}
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="table-header">English</th>
              <th className="table-header">Marathi</th>
              <th className="table-header">Hindi</th>
              <th className="table-header">Cluster</th>
              <th className="table-header">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={5} className="table-cell text-center py-10 text-slate-400">
                  <Loader2 size={20} className="animate-spin mx-auto" />
                </td>
              </tr>
            )}
            {!isLoading && categories.length === 0 && (
              <tr>
                <td colSpan={5} className="table-cell text-center py-10 text-slate-400">
                  <Tag size={28} className="mx-auto mb-2 text-slate-300" />
                  No categories yet. Create the first one.
                </td>
              </tr>
            )}
            {categories.map((cat) => (
              <tr key={cat.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="table-cell font-medium text-slate-900">{cat.name_en}</td>
                <td className="table-cell text-slate-600">{cat.name_mr}</td>
                <td className="table-cell text-slate-600">{cat.name_hi}</td>
                <td className="table-cell">
                  <span className={cat.cluster_id === 'tmn_cluster_id' ? 'cluster-tmn' : 'cluster-satara'}>
                    {cat.cluster_id === 'tmn_cluster_id' ? 'TMN' : 'Satara'}
                  </span>
                </td>
                <td className="table-cell">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEdit(cat)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate(cat.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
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

export default CategoriesPage;
