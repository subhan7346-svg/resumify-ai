import React, { useEffect, useState } from 'react';
import { Copy, Download, Loader2, Save, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { downloadCoverLetterPdf } from '../lib/pdf';
import type { CoverLetterDocument, CoverLetterTone } from '../types/career';

const TONES: CoverLetterTone[] = ['Professional', 'Confident', 'Enthusiastic', 'Concise', 'Executive'];

export default function CoverLetterPage() {
  const { notify } = useAuth();
  const [letters, setLetters] = useState<CoverLetterDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [tone, setTone] = useState<CoverLetterTone>('Professional');
  const [content, setContent] = useState('');

  useEffect(() => {
    apiRequest<{ coverLetters: CoverLetterDocument[] }>('/api/cover-letters')
      .then((data) => {
        setLetters(data.coverLetters);
        if (data.coverLetters[0]) {
          const first = data.coverLetters[0];
          setEditingId(first.id);
          setJobTitle(first.jobTitle);
          setCompanyName(first.companyName);
          setJobDescription(first.jobDescription);
          setTone(first.tone);
          setContent(first.content);
        }
      })
      .catch((err) => notify((err as Error).message, 'error'))
      .finally(() => setLoading(false));
  }, [notify]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim() || !companyName.trim()) {
      notify('Enter both a job title and company name.', 'error');
      return;
    }
    setGenerating(true);
    try {
      const res = await apiRequest<{ content: string; aiGenerated: boolean }>(
        '/api/cover-letters/generate',
        {
          method: 'POST',
          body: JSON.stringify({ jobTitle, companyName, jobDescription, tone }),
        }
      );
      setEditingId(null);
      setContent(res.content);
      notify(res.aiGenerated ? 'Cover letter generated with AI.' : 'Tailored cover letter draft ready.');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!jobTitle.trim() || !companyName.trim() || !content.trim()) {
      notify('Complete job title, company name, and letter text before saving.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest<{ coverLetter: CoverLetterDocument }>('/api/cover-letters', {
        method: 'POST',
        body: JSON.stringify({
          id: editingId || undefined,
          jobTitle,
          companyName,
          jobDescription,
          tone,
          content,
        }),
      });
      setEditingId(res.coverLetter.id);
      setLetters((prev) => {
        const exists = prev.some((l) => l.id === res.coverLetter.id);
        return exists
          ? prev.map((l) => (l.id === res.coverLetter.id ? res.coverLetter : l))
          : [res.coverLetter, ...prev];
      });
      notify('Cover letter saved to your library.');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/cover-letters/${id}`, { method: 'DELETE' });
      const remaining = letters.filter((l) => l.id !== id);
      setLetters(remaining);
      if (editingId === id) {
        setEditingId(null);
        setContent('');
      }
      notify('Cover letter removed.', 'info');
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleCopy = async () => {
    if (!content.trim()) return;
    await navigator.clipboard.writeText(content);
    notify('Cover letter copied to clipboard.');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Configuration + Saved Library */}
      <div className="lg:col-span-5 space-y-6">
        <form
          onSubmit={handleGenerate}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div>
            <h2 className="font-display text-lg font-bold">AI Cover Letter Studio</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Draws from your primary resume skills and recent roles automatically.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target Job Title
            </label>
            <input
              type="text"
              required
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Senior Frontend Engineer"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Company Name
            </label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Northstar Payments"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Writing Tone
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TONES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTone(t)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                    tone === t
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Job Description (Recommended)
            </label>
            <textarea
              rows={5}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste key responsibilities and requirements..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs leading-relaxed"
            />
          </div>

          <button
            type="submit"
            disabled={generating}
            className="w-full py-2.5 px-4 rounded-lg bg-violet-700 hover:bg-violet-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Generate Cover Letter
          </button>
        </form>

        {/* Saved Letters */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold mb-3">Saved Cover Letters</h3>
          {loading ? (
            <p className="text-xs text-slate-500">Loading saved letters...</p>
          ) : letters.length === 0 ? (
            <p className="text-xs text-slate-500">No saved cover letters yet.</p>
          ) : (
            <div className="space-y-2">
              {letters.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                    editingId === item.id
                      ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/25'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.id);
                      setJobTitle(item.jobTitle);
                      setCompanyName(item.companyName);
                      setJobDescription(item.jobDescription);
                      setTone(item.tone);
                      setContent(item.content);
                    }}
                    className="text-left min-w-0 flex-1"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {item.jobTitle}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {item.companyName} · {item.tone}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600"
                    aria-label={`Delete cover letter for ${item.companyName}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Editor & Export */}
      <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h3 className="font-display text-base font-bold">
              {companyName ? `${jobTitle || 'Role'} — ${companyName}` : 'Cover Letter Draft'}
            </h3>
            <p className="text-xs text-slate-500">Edit freely before copying or exporting as PDF</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!content.trim()}
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
            <button
              type="button"
              disabled={!content.trim()}
              onClick={() =>
                downloadCoverLetterPdf({
                  companyName: companyName || 'Company',
                  jobTitle: jobTitle || 'Role',
                  content,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              PDF
            </button>
            <button
              type="button"
              disabled={saving || !content.trim()}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save
            </button>
          </div>
        </div>

        <textarea
          rows={18}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Generate a cover letter on the left or write directly here..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60 p-4 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>
    </div>
  );
}
