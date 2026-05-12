import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Zap, Clock, XCircle, Loader2 } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../auth/AuthContext';
import type { Article, CursorPage } from '../../types';

function formatExpiry(expiresAt: string): string {
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return 'Expired';
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m}m remaining`;
  return `${Math.floor(m / 60)}h ${m % 60}m remaining`;
}

const BreakingNewsPage: React.FC = () => {
  const qc = useQueryClient();
  const { activeCluster } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['breaking-news', activeCluster],
    queryFn: async () => {
      const params: Record<string, string> = { is_breaking_news: 'true', status: 'approved' };
      if (activeCluster && activeCluster !== 'both') params.cluster_id = activeCluster;
      const res = await api.get<CursorPage<Article>>('/articles', { params });
      return res.data;
    },
    // Poll every 30 seconds so the countdown stays roughly fresh
    refetchInterval: 30_000,
  });

  const expireMutation = useMutation({
    mutationFn: (id: string) =>
      api.patch(`/articles/${id}`, { is_breaking_news: false }),
    onSettled: () => qc.invalidateQueries({ queryKey: ['breaking-news'] }),
  });

  const articles = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Zap size={20} className="text-primary-600" />
          Breaking News
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Currently active breaking news articles. Each expires automatically based on the set duration.
        </p>
      </div>

      {isLoading && (
        <div className="flex justify-center py-16 text-slate-400">
          <Loader2 size={28} className="animate-spin" />
        </div>
      )}

      {!isLoading && articles.length === 0 && (
        <div className="card p-12 text-center text-slate-400">
          <Zap size={36} className="mx-auto mb-3 text-slate-300" />
          <p className="font-medium text-slate-600">No active breaking news</p>
          <p className="text-sm mt-1">
            Articles marked as Breaking News will appear here while their timer is running.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {articles.map((article) => {
          const title =
            article.translations.en?.title ||
            article.translations.mr?.title ||
            '(untitled)';
          const expiryLabel = article.breaking_news_expires_at
            ? formatExpiry(article.breaking_news_expires_at)
            : null;

          return (
            <div
              key={article.id}
              className="card p-5 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-4 min-w-0">
                {article.media[0] && (
                  <img
                    src={article.media[0].url}
                    alt=""
                    className="w-20 h-14 rounded-lg object-cover flex-shrink-0 bg-slate-100"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="badge-breaking">
                      <Zap size={10} /> BREAKING
                    </span>
                    <span className={article.cluster_id === 'tmn_cluster_id' ? 'cluster-tmn' : 'cluster-satara'}>
                      {article.cluster_id === 'tmn_cluster_id' ? 'TMN' : 'Satara'}
                    </span>
                    <span className="text-xs text-slate-400">
                      {article.category?.name_en ?? ''}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-900 leading-snug line-clamp-2">{title}</p>
                  {expiryLabel && (
                    <div className="flex items-center gap-1 mt-2 text-xs text-amber-600 font-medium">
                      <Clock size={12} />
                      {expiryLabel}
                    </div>
                  )}
                </div>
              </div>

              <button
                title="Remove breaking news flag"
                onClick={() => expireMutation.mutate(article.id)}
                className="flex-shrink-0 p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              >
                <XCircle size={18} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BreakingNewsPage;
