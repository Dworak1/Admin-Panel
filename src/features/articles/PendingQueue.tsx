import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Zap,
  MessageSquare,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../auth/AuthContext';
import type { Article, ArticleTranslations, ClusterId, CursorPage } from '../../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function articleTitle(translations: ArticleTranslations): string {
  return translations.en?.title || translations.mr?.title || translations.hi?.title || '(untitled)';
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const CLUSTER_LABEL: Record<ClusterId, string> = {
  tmn_cluster_id: 'TMN',
  satara_cluster_id: 'Satara',
};

// ─── Rejection Modal ──────────────────────────────────────────────────────────

interface RejectModalProps {
  articleId: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  isLoading: boolean;
}

const RejectModal: React.FC<RejectModalProps> = ({ onClose, onConfirm, isLoading }) => {
  const [reason, setReason] = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="card w-full max-w-md p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-1">Reject Article</h3>
        <p className="text-sm text-slate-500 mb-4">
          The author will see this reason and may resubmit after editing.
        </p>
        <textarea
          className="form-input resize-none h-28"
          placeholder="Enter rejection reason…"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="flex justify-end gap-3 mt-4">
          <button className="btn-secondary" onClick={onClose} disabled={isLoading}>
            Cancel
          </button>
          <button
            className="btn-danger"
            onClick={() => onConfirm(reason)}
            disabled={!reason.trim() || isLoading}
          >
            {isLoading ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
            Reject
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Article Row ──────────────────────────────────────────────────────────────

interface ArticleRowProps {
  article: Article;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  isApproving: boolean;
  isRejecting: boolean;
}

const ArticleRow: React.FC<ArticleRowProps> = ({
  article,
  onApprove,
  onReject,
  isApproving,
  isRejecting,
}) => {
  const [expanded, setExpanded] = useState(false);
  const title = articleTitle(article.translations);
  const brief = article.translations.en?.brief || article.translations.mr?.brief || '';

  return (
    <>
      <tr className="hover:bg-slate-50 transition-colors border-b border-slate-100">
        {/* Thumbnail + Title */}
        <td className="table-cell max-w-xs">
          <div className="flex items-start gap-3">
            {article.media[0] ? (
              <img
                src={article.media[0].url}
                alt=""
                className="w-14 h-10 rounded-lg object-cover flex-shrink-0 bg-slate-100"
              />
            ) : (
              <div className="w-14 h-10 rounded-lg bg-slate-100 flex-shrink-0 flex items-center justify-center text-slate-300">
                <MessageSquare size={16} />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                {article.is_breaking_news && (
                  <span className="badge-breaking">
                    <Zap size={9} />
                    BREAKING
                  </span>
                )}
                <span className={article.cluster_id === 'tmn_cluster_id' ? 'cluster-tmn' : 'cluster-satara'}>
                  {CLUSTER_LABEL[article.cluster_id]}
                </span>
              </div>
              <p className="text-sm font-medium text-slate-900 leading-snug mt-0.5 line-clamp-2">{title}</p>
            </div>
          </div>
        </td>

        {/* Author */}
        <td className="table-cell whitespace-nowrap">
          <p className="text-sm font-medium text-slate-800">{article.author.name}</p>
          <p className="text-xs text-slate-400 capitalize">{article.author.role}</p>
        </td>

        {/* Category */}
        <td className="table-cell whitespace-nowrap text-slate-600 text-sm">
          {article.category?.name_en ?? '—'}
        </td>

        {/* Submitted */}
        <td className="table-cell whitespace-nowrap text-xs text-slate-400">
          {timeAgo(article.created_at)}
          {article.resubmission_count > 0 && (
            <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
              re-sub ×{article.resubmission_count}
            </span>
          )}
        </td>

        {/* Lang */}
        <td className="table-cell whitespace-nowrap">
          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 uppercase">
            {article.original_lang}
          </span>
        </td>

        {/* Actions */}
        <td className="table-cell">
          <div className="flex items-center gap-2">
            <button
              title="Preview article"
              onClick={() => setExpanded((v) => !v)}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              {expanded ? <ChevronUp size={16} /> : <Eye size={16} />}
            </button>
            <button
              title="Approve"
              onClick={() => onApprove(article.id)}
              disabled={isApproving}
              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors disabled:opacity-50"
            >
              {isApproving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
            </button>
            <button
              title="Reject"
              onClick={() => onReject(article.id)}
              disabled={isRejecting}
              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50"
            >
              <XCircle size={16} />
            </button>
          </div>
        </td>
      </tr>

      {/* Expanded brief preview */}
      {expanded && (
        <tr className="bg-slate-50 border-b border-slate-100">
          <td colSpan={6} className="px-4 py-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              {(['en', 'mr', 'hi'] as const).map((lang) => {
                const t = article.translations[lang];
                if (!t) return null;
                return (
                  <div key={lang} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                        {lang}
                      </span>
                      {t.reviewed && (
                        <span className="text-[10px] text-emerald-600 font-medium">reviewed</span>
                      )}
                    </div>
                    <p className="font-semibold text-slate-800 line-clamp-1">{t.title}</p>
                    <p className="text-slate-500 text-xs line-clamp-2">{brief}</p>
                  </div>
                );
              })}
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

// ─── PendingQueue ─────────────────────────────────────────────────────────────

const PendingQueue: React.FC = () => {
  const qc = useQueryClient();
  const { activeCluster } = useAuth();
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['articles', 'pending', activeCluster],
    queryFn: async () => {
      const params = activeCluster && activeCluster !== 'both'
        ? { cluster_id: activeCluster, status: 'pending' }
        : { status: 'pending' };
      const res = await api.get<CursorPage<Article>>('/articles', { params });
      return res.data;
    },
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/articles/${id}/approve`),
    onMutate: (id) => setApprovingId(id),
    onSettled: () => {
      setApprovingId(null);
      qc.invalidateQueries({ queryKey: ['articles', 'pending'] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api.patch(`/articles/${id}/reject`, { rejection_reason: reason }),
    onSettled: () => {
      setRejectTarget(null);
      qc.invalidateQueries({ queryKey: ['articles', 'pending'] });
    },
  });

  const articles = data?.data ?? [];

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Pending Queue</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Review and approve contributor submissions
          </p>
        </div>
        {data?.total != null && (
          <span className="badge-pending text-sm px-3 py-1">
            <Clock size={13} className="mr-1" />
            {data.total} pending
          </span>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="table-header">Article</th>
                <th className="table-header">Author</th>
                <th className="table-header">Category</th>
                <th className="table-header">Submitted</th>
                <th className="table-header">Lang</th>
                <th className="table-header">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={6} className="table-cell text-center py-12 text-slate-400">
                    <Loader2 size={24} className="animate-spin mx-auto mb-2" />
                    Loading pending articles…
                  </td>
                </tr>
              )}
              {isError && (
                <tr>
                  <td colSpan={6} className="table-cell text-center py-12 text-rose-500">
                    Failed to load. Check your connection and try again.
                  </td>
                </tr>
              )}
              {!isLoading && !isError && articles.length === 0 && (
                <tr>
                  <td colSpan={6} className="table-cell text-center py-12 text-slate-400">
                    <CheckCircle size={32} className="mx-auto mb-2 text-emerald-400" />
                    All clear — no pending articles.
                  </td>
                </tr>
              )}
              {articles.map((article) => (
                <ArticleRow
                  key={article.id}
                  article={article}
                  onApprove={(id) => approveMutation.mutate(id)}
                  onReject={(id) => setRejectTarget(id)}
                  isApproving={approvingId === article.id && approveMutation.isPending}
                  isRejecting={rejectTarget === article.id && rejectMutation.isPending}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reject modal */}
      {rejectTarget && (
        <RejectModal
          articleId={rejectTarget}
          onClose={() => setRejectTarget(null)}
          onConfirm={(reason) => rejectMutation.mutate({ id: rejectTarget, reason })}
          isLoading={rejectMutation.isPending}
        />
      )}
    </div>
  );
};

export default PendingQueue;
