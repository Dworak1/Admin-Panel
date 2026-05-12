import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, XCircle, Loader2, Flag } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../auth/AuthContext';
import type { CursorPage, Report, ReportStatus } from '../../types';

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const StatusBadge: React.FC<{ status: ReportStatus }> = ({ status }) => {
  const map: Record<ReportStatus, string> = {
    open: 'badge-pending',
    reviewed: 'badge-approved',
    dismissed: 'badge-shadow',
  };
  return <span className={map[status]}>{status}</span>;
};

const ReportsPage: React.FC = () => {
  const qc = useQueryClient();
  const { activeCluster } = useAuth();
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'all'>('open');

  const { data, isLoading } = useQuery({
    queryKey: ['reports', activeCluster, statusFilter],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (activeCluster && activeCluster !== 'both') params.cluster_id = activeCluster;
      if (statusFilter !== 'all') params.status = statusFilter;
      const res = await api.get<CursorPage<Report>>('/reports', { params });
      return res.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReportStatus }) =>
      api.patch(`/reports/${id}`, { status }),
    onSettled: () => qc.invalidateQueries({ queryKey: ['reports'] }),
  });

  const reports = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Reports</h1>
          <p className="text-sm text-slate-500 mt-0.5">User-submitted content reports</p>
        </div>
        <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg p-1">
          {(['open', 'reviewed', 'dismissed', 'all'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                statusFilter === s ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="table-header">Reporter</th>
              <th className="table-header">Content Type</th>
              <th className="table-header">Reason</th>
              <th className="table-header">Cluster</th>
              <th className="table-header">Status</th>
              <th className="table-header">Reported</th>
              <th className="table-header">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={7} className="table-cell text-center py-12 text-slate-400">
                  <Loader2 size={24} className="animate-spin mx-auto mb-2" />
                </td>
              </tr>
            )}
            {!isLoading && reports.length === 0 && (
              <tr>
                <td colSpan={7} className="table-cell text-center py-12 text-slate-400">
                  <Flag size={32} className="mx-auto mb-2 text-slate-300" />
                  No reports found.
                </td>
              </tr>
            )}
            {reports.map((report) => (
              <tr key={report.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="table-cell text-sm font-medium text-slate-800">
                  {report.reporter?.name ?? report.reporter_id.slice(0, 8)}
                </td>
                <td className="table-cell text-sm text-slate-600 capitalize">
                  {report.content_type}
                </td>
                <td className="table-cell text-sm text-slate-600 max-w-xs">
                  <p className="line-clamp-2">{report.reason}</p>
                </td>
                <td className="table-cell">
                  <span className={report.cluster_id === 'tmn_cluster_id' ? 'cluster-tmn' : 'cluster-satara'}>
                    {report.cluster_id === 'tmn_cluster_id' ? 'TMN' : 'Satara'}
                  </span>
                </td>
                <td className="table-cell">
                  <StatusBadge status={report.status} />
                </td>
                <td className="table-cell text-xs text-slate-400">{timeAgo(report.created_at)}</td>
                <td className="table-cell">
                  {report.status === 'open' && (
                    <div className="flex items-center gap-2">
                      <button
                        title="Mark reviewed"
                        onClick={() => updateMutation.mutate({ id: report.id, status: 'reviewed' })}
                        className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                      >
                        <CheckCircle size={15} />
                      </button>
                      <button
                        title="Dismiss"
                        onClick={() => updateMutation.mutate({ id: report.id, status: 'dismissed' })}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        <XCircle size={15} />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ReportsPage;
