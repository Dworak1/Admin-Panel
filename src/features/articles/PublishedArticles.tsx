import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Eye,
  ThumbsUp,
  ThumbsDown,
  Trash2,
  Zap,
  Loader2,
  Filter,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../auth/AuthContext';
import type { Article, ArticleStatus, ClusterId, CursorPage } from '../../types';

const CLUSTER_LABEL: Record<ClusterId, string> = {
  tmn_cluster_id: 'TMN',
  satara_cluster_id: 'Satara',
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function fmt(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

const StatusBadge: React.FC<{ status: ArticleStatus }> = ({ status }) => {
  const map: Record<ArticleStatus, string> = {
    approved: 'badge-approved',
    pending: 'badge-pending',
    rejected: 'badge-rejected',
    shadow_banned: 'badge-shadow',
  };
  return <span className={map[status]}>{status.replace('_', ' ')}</span>;
};

const PublishedArticles: React.FC = () => {
  const qc = useQueryClient();
  const { activeCluster } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ArticleStatus | 'all'>('approved');

  const { data, isLoading } = useQuery({
    queryKey: ['articles', 'published', activeCluster, statusFilter, search],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (activeCluster && activeCluster !== 'both') params.cluster_id = activeCluster;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search.trim()) params.q = search.trim();
      const res = await api.get<CursorPage<Article>>('/articles', { params });
      return res.data;
    },
  });

  const shadowBanMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/articles/${id}/shadow-ban`),
    onSettled: () => qc.invalidateQueries({ queryKey: ['articles', 'published'] }),
  });

  const articles = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Published Articles</h1>
          <p className="text-sm text-slate-500 mt-0.5">Browse, search, and manage all articles</p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Status filter */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg p-1">
            {(['approved', 'rejected', 'shadow_banned', 'all'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  statusFilter === s
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {s.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="flex items-center bg-white border border-slate-200 rounded-lg px-3 py-1.5 gap-2 w-52">
            <Search size={14} className="text-slate-400 flex-shrink-0" />
            <input
              type="text"
              placeholder="Search…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent text-sm text-slate-700 placeholder-slate-400 focus:outline-none w-full"
            />
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="table-header">Article</th>
                <th className="table-header">Author</th>
                <th className="table-header">Category</th>
                <th className="table-header">Status</th>
                <th className="table-header">Engagement</th>
                <th className="table-header">Published</th>
                <th className="table-header">
                  <Filter size={12} />
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={7} className="table-cell text-center py-12 text-slate-400">
                    <Loader2 size={24} className="animate-spin mx-auto mb-2" />
                    Loading…
                  </td>
                </tr>
              )}
              {!isLoading && articles.length === 0 && (
                <tr>
                  <td colSpan={7} className="table-cell text-center py-12 text-slate-400">
                    No articles found.
                  </td>
                </tr>
              )}
              {articles.map((article) => {
                const title =
                  article.translations.en?.title ||
                  article.translations.mr?.title ||
                  '(untitled)';
                return (
                  <tr key={article.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="table-cell max-w-xs">
                      <div className="flex items-start gap-3">
                        {article.media[0] ? (
                          <img
                            src={article.media[0].url}
                            alt=""
                            className="w-14 h-10 rounded-lg object-cover flex-shrink-0 bg-slate-100"
                          />
                        ) : (
                          <div className="w-14 h-10 rounded-lg bg-slate-100 flex-shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 mb-0.5">
                            {article.is_breaking_news && (
                              <span className="badge-breaking text-[10px] px-1.5 py-0.5">
                                <Zap size={8} /> BRK
                              </span>
                            )}
                            <span className={article.cluster_id === 'tmn_cluster_id' ? 'cluster-tmn' : 'cluster-satara'}>
                              {CLUSTER_LABEL[article.cluster_id]}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-slate-900 line-clamp-2 leading-snug">
                            {title}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell whitespace-nowrap text-sm text-slate-700">
                      {article.author.name}
                    </td>
                    <td className="table-cell whitespace-nowrap text-sm text-slate-500">
                      {article.category?.name_en ?? '—'}
                    </td>
                    <td className="table-cell whitespace-nowrap">
                      <StatusBadge status={article.status} />
                    </td>
                    <td className="table-cell whitespace-nowrap">
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Eye size={12} /> {fmt(article.view_count)}
                        </span>
                        <span className="flex items-center gap-1">
                          <ThumbsUp size={12} /> {fmt(article.like_count)}
                        </span>
                        <span className="flex items-center gap-1">
                          <ThumbsDown size={12} /> {fmt(article.dislike_count)}
                        </span>
                      </div>
                    </td>
                    <td className="table-cell whitespace-nowrap text-xs text-slate-400">
                      {article.approved_at ? timeAgo(article.approved_at) : '—'}
                    </td>
                    <td className="table-cell">
                      <button
                        title="Shadow ban"
                        onClick={() => shadowBanMutation.mutate(article.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PublishedArticles;
