import React, { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Sparkles,
  Upload,
  FileText,
  Image,
  X,
  Loader2,
  Wand2,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../auth/AuthContext';
import type { AIEditorResult, ClusterId } from '../../types';

const ACCEPTED_TYPES = '.pdf,.docx,.doc,.png,.jpg,.jpeg';
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

type InputMode = 'text' | 'file';

interface GeneratePayload {
  raw_text?: string;
  file?: File;
  style_prompt: string;
  cluster_id: ClusterId;
}

const AIEditor: React.FC = () => {
  const { activeCluster } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [inputMode, setInputMode] = useState<InputMode>('text');
  const [rawText, setRawText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [stylePrompt, setStylePrompt] = useState('');
  const [result, setResult] = useState<AIEditorResult | null>(null);
  const [fileError, setFileError] = useState('');

  const clusterId = (activeCluster === 'both' ? 'satara_cluster_id' : activeCluster) as ClusterId;

  const generateMutation = useMutation({
    mutationFn: async (payload: GeneratePayload) => {
      const formData = new FormData();
      if (payload.raw_text) formData.append('raw_text', payload.raw_text);
      if (payload.file) formData.append('file', payload.file);
      formData.append('style_prompt', payload.style_prompt);
      formData.append('cluster_id', payload.cluster_id);

      const res = await api.post<AIEditorResult>('/ai-editor/generate', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    },
    onSuccess: (data) => setResult(data),
  });

  const saveMutation = useMutation({
    mutationFn: (article: AIEditorResult & { cluster_id: ClusterId }) =>
      api.post('/articles', { ...article, status: 'pending', author_role: 'moderator' }),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > MAX_FILE_BYTES) {
      setFileError('File exceeds 10 MB limit.');
      return;
    }
    setFile(f);
  };

  const handleGenerate = () => {
    if (!stylePrompt.trim()) return;
    if (inputMode === 'text' && !rawText.trim()) return;
    if (inputMode === 'file' && !file) return;

    generateMutation.mutate({
      raw_text: inputMode === 'text' ? rawText : undefined,
      file: inputMode === 'file' ? (file ?? undefined) : undefined,
      style_prompt: stylePrompt,
      cluster_id: clusterId,
    });
  };

  const handleSave = () => {
    if (!result) return;
    saveMutation.mutate({ ...result, cluster_id: clusterId });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles size={20} className="text-primary-600" />
            AI Article Editor
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Paste raw content or upload a file, describe how to rewrite it, then review the result
            before saving.
          </p>
        </div>
        <span className="rounded-lg bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
          GPT-4 Powered
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Input Panel ── */}
        <div className="card p-6 space-y-5">
          <h2 className="text-sm font-semibold text-slate-800 uppercase tracking-wide">
            1 · Input Content
          </h2>

          {/* Mode toggle */}
          <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1 w-fit">
            <button
              onClick={() => setInputMode('text')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                inputMode === 'text'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <FileText size={14} /> Paste text
            </button>
            <button
              onClick={() => setInputMode('file')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                inputMode === 'file'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Upload size={14} /> Upload file
            </button>
          </div>

          {inputMode === 'text' ? (
            <textarea
              className="form-input resize-none h-40"
              placeholder="Paste your raw news content here…"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
            />
          ) : (
            <div>
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center cursor-pointer hover:border-primary-400 hover:bg-primary-50 transition-colors"
              >
                {file ? (
                  <div className="flex items-center justify-center gap-2 text-slate-700">
                    <Image size={20} className="text-primary-600" />
                    <span className="text-sm font-medium">{file.name}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                      }}
                      className="ml-1 text-slate-400 hover:text-rose-500"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload size={24} className="mx-auto text-slate-400 mb-2" />
                    <p className="text-sm text-slate-600 font-medium">Click to upload</p>
                    <p className="text-xs text-slate-400 mt-1">PDF, DOCX, PNG, JPG · max 10 MB</p>
                  </>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_TYPES}
                onChange={handleFileChange}
                className="hidden"
              />
              {fileError && (
                <p className="mt-2 text-xs text-rose-600 flex items-center gap-1">
                  <AlertCircle size={12} /> {fileError}
                </p>
              )}
            </div>
          )}

          {/* Style prompt */}
          <div>
            <label className="form-label">
              2 · Style Instruction
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Rewrite formally, summarise into 3 paragraphs, simplify for young readers…"
              value={stylePrompt}
              onChange={(e) => setStylePrompt(e.target.value)}
            />
          </div>

          {/* Cluster note for master admin viewing 'both' */}
          {activeCluster === 'both' && (
            <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              You're viewing both clusters. AI-generated articles will be saved to{' '}
              <strong>Satara Today</strong> by default. Switch cluster in the navbar to target TMN.
            </p>
          )}

          <button
            onClick={handleGenerate}
            disabled={
              generateMutation.isPending ||
              !stylePrompt.trim() ||
              (inputMode === 'text' ? !rawText.trim() : !file)
            }
            className="btn-primary w-full justify-center"
          >
            {generateMutation.isPending ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Generating…
              </>
            ) : (
              <>
                <Wand2 size={15} /> Generate Article
              </>
            )}
          </button>

          {generateMutation.isError && (
            <p className="text-xs text-rose-600 flex items-center gap-1">
              <AlertCircle size={12} /> Generation failed. Check your API quota or try again.
            </p>
          )}
        </div>

        {/* ── Result Panel ── */}
        <div className="card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800 uppercase tracking-wide">
              3 · Review &amp; Edit
            </h2>
            {result && (
              <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                <CheckCircle size={12} /> Generated
              </span>
            )}
          </div>

          {!result && !generateMutation.isPending && (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400 space-y-2">
              <Sparkles size={32} className="text-slate-300" />
              <p className="text-sm">Generated article will appear here</p>
            </div>
          )}

          {generateMutation.isPending && (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400 space-y-3">
              <Loader2 size={28} className="animate-spin text-primary-500" />
              <p className="text-sm">Sending to GPT-4…</p>
            </div>
          )}

          {result && (
            <div className="space-y-4">
              <div>
                <label className="form-label">Title</label>
                <input
                  type="text"
                  className="form-input"
                  value={result.title}
                  onChange={(e) => setResult({ ...result, title: e.target.value })}
                />
              </div>
              <div>
                <label className="form-label">Subtitle</label>
                <input
                  type="text"
                  className="form-input"
                  value={result.subtitle}
                  onChange={(e) => setResult({ ...result, subtitle: e.target.value })}
                />
              </div>
              <div>
                <label className="form-label">
                  Brief{' '}
                  <span className={`text-xs ml-1 ${result.brief.length > 300 ? 'text-rose-500' : 'text-slate-400'}`}>
                    {result.brief.length}/300
                  </span>
                </label>
                <textarea
                  className="form-input resize-none h-20"
                  maxLength={300}
                  value={result.brief}
                  onChange={(e) => setResult({ ...result, brief: e.target.value })}
                />
              </div>
              <div>
                <label className="form-label">Body</label>
                <textarea
                  className="form-input resize-none h-32"
                  value={result.body}
                  onChange={(e) => setResult({ ...result, body: e.target.value })}
                />
              </div>

              <button
                onClick={handleSave}
                disabled={saveMutation.isPending}
                className="btn-primary w-full justify-center"
              >
                {saveMutation.isPending ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Saving…
                  </>
                ) : (
                  <>
                    <CheckCircle size={14} /> Save as Draft
                  </>
                )}
              </button>

              {saveMutation.isSuccess && (
                <p className="text-xs text-emerald-600 text-center font-medium">
                  Article saved! It will appear in the pending queue for review.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIEditor;
