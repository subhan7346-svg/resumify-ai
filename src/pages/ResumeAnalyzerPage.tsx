import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Loader2,
  ScanSearch,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { AtsAnalysisResult, ResumeDocument } from '../types/career';

export default function ResumeAnalyzerPage() {
  const { notify } = useAuth();
  const [sourceMode, setSourceMode] = useState<'saved' | 'upload' | 'paste'>('saved');
  const [resumes, setResumes] = useState<ResumeDocument[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AtsAnalysisResult | null>(null);

  useEffect(() => {
    apiRequest<{ resumes: ResumeDocument[] }>('/api/resumes')
      .then((data) => {
        setResumes(data.resumes);
        if (data.resumes[0]) {
          setSelectedResumeId(data.resumes[0].id);
        }
      })
      .catch(() => undefined);
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalyzing(true);
    try {
      let result: { analysis: AtsAnalysisResult };

      if (sourceMode === 'upload') {
        if (!selectedFile) {
          throw new Error('Please choose a PDF, DOCX, or TXT file first.');
        }
        const form = new FormData();
        form.append('file', selectedFile);
        form.append('jobDescription', jobDescription);
        result = await apiRequest<{ analysis: AtsAnalysisResult }>('/api/analyzer/analyze', {
          method: 'POST',
          body: form,
        });
      } else if (sourceMode === 'saved') {
        if (!selectedResumeId) {
          throw new Error('Select a saved resume or switch to Upload / Paste.');
        }
        result = await apiRequest<{ analysis: AtsAnalysisResult }>('/api/analyzer/analyze', {
          method: 'POST',
          body: JSON.stringify({ resumeId: selectedResumeId, jobDescription }),
        });
      } else {
        if (pastedText.trim().length < 40) {
          throw new Error('Paste at least 40 characters of resume text.');
        }
        result = await apiRequest<{ analysis: AtsAnalysisResult }>('/api/analyzer/analyze', {
          method: 'POST',
          body: JSON.stringify({ resumeText: pastedText, jobDescription }),
        });
      }

      setAnalysis(result.analysis);
      notify(`ATS evaluation complete: ${result.analysis.overallScore}/100`);
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Form */}
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5"
        >
          <div>
            <h2 className="font-display text-lg font-bold">AI Resume Analyzer</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Evaluate formatting, section completeness, verb impact, and keyword alignment.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                ['saved', 'Saved Resume'],
                ['upload', 'Upload PDF / DOCX'],
                ['paste', 'Paste Text'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setSourceMode(mode)}
                className={`flex-1 py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  sourceMode === mode
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {sourceMode === 'saved' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Choose Resume from Workspace
              </label>
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm"
              >
                {resumes.length === 0 && <option value="">No saved resumes found</option>}
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.atsScore}/100)
                  </option>
                ))}
              </select>
            </div>
          )}

          {sourceMode === 'upload' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Upload PDF or DOCX File (max 5MB)
              </label>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 cursor-pointer hover:border-blue-600 transition-colors bg-slate-50 dark:bg-slate-950/50">
                <FileUp className="w-6 h-6 text-blue-700 dark:text-blue-400 mb-2" />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {selectedFile ? selectedFile.name : 'Click to select PDF, DOCX, or TXT'}
                </span>
                <span className="text-[11px] text-slate-500 mt-1">
                  Text is extracted securely on the server for ATS evaluation
                </span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          )}

          {sourceMode === 'paste' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Paste Resume Text
              </label>
              <textarea
                rows={7}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste your full resume content here..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs leading-relaxed"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Target Job Description (Optional)
            </label>
            <textarea
              rows={4}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste a job description to score keyword coverage against specific role requirements..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs leading-relaxed"
            />
          </div>

          <button
            type="submit"
            disabled={analyzing}
            className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanSearch className="w-4 h-4" />}
            Run ATS Analysis
          </button>
        </form>

        {/* Results Pane */}
        <div className="lg:col-span-7 space-y-6">
          {!analysis ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
              <ScanSearch className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-display text-lg font-bold">Ready to Audit Your Resume</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mt-1.5">
                Select a saved resume or upload a PDF/DOCX file on the left to inspect transparent scores across all 6 ATS criteria.
              </p>
            </div>
          ) : (
            <>
              {/* Score Header & Charts */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
                  <div>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                      Overall ATS Compatibility
                    </p>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="font-mono-tabular text-4xl font-bold">
                        {analysis.overallScore}
                      </span>
                      <span className="text-sm text-slate-500">/ 100</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Word count: <span className="font-mono-tabular">{analysis.wordCount}</span> ·{' '}
                      {analysis.aiEnhanced ? 'AI-enriched recommendations active' : 'Rubric evaluation complete'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        analysis.overallScore >= 80
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : analysis.overallScore >= 60
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                            : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                      }`}
                    >
                      {analysis.overallScore >= 80
                        ? 'Strong ATS Readiness'
                        : analysis.overallScore >= 60
                          ? 'Moderate — Refinement Recommended'
                          : 'Needs Structural Improvement'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="h-64">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Category Balance</p>
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={analysis.categories}>
                        <PolarGrid stroke="#CBD5E1" />
                        <PolarAngleAxis dataKey="category" tick={{ fontSize: 11 }} />
                        <Radar
                          name="Score"
                          dataKey="score"
                          stroke="#1D4ED8"
                          fill="#2563EB"
                          fillOpacity={0.28}
                        />
                        <Tooltip />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="h-64">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Score by Criterion</p>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analysis.categories} layout="vertical" margin={{ left: 10, right: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                        <YAxis dataKey="category" type="category" width={82} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="score" fill="#1E40AF" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Transparent Rubric Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {analysis.categories.map((cat) => (
                    <div
                      key={cat.category}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50"
                    >
                      <div className="flex items-center justify-between text-xs font-bold mb-1">
                        <span>
                          {cat.category}{' '}
                          <span className="font-normal text-slate-500">({cat.weight}% weight)</span>
                        </span>
                        <span className="font-mono-tabular text-blue-700 dark:text-blue-400">
                          {cat.score}/100
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {cat.rationale}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommendations, Weak Verbs & Keywords */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
                <div>
                  <h3 className="font-display text-sm font-bold flex items-center gap-2 mb-2.5">
                    <Sparkles className="w-4 h-4 text-violet-700 dark:text-violet-400" />
                    Actionable Recommendations
                  </h3>
                  <ul className="space-y-2">
                    {analysis.recommendations.map((rec, idx) => (
                      <li key={idx} className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {analysis.missingSections.length > 0 && (
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5 mb-2">
                      <AlertTriangle className="w-4 h-4" />
                      Missing Standard Sections
                    </h4>
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      {analysis.missingSections.join(' · ')}
                    </p>
                  </div>
                )}

                {analysis.weakVerbs.length > 0 && (
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="text-xs font-bold mb-2">Weak Action Verbs Detected</h4>
                    <div className="space-y-2">
                      {analysis.weakVerbs.map((wv, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
                        >
                          <p className="text-slate-500">
                            Found <strong className="text-red-600 dark:text-red-400">"{wv.found}"</strong> in:{' '}
                            <span className="italic">"{wv.context}"</span>
                          </p>
                          <p className="mt-1 text-slate-800 dark:text-slate-200">
                            Replace with: <strong>{wv.replacements.join(' / ')}</strong>
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <div>
                    <h4 className="text-xs font-bold mb-1.5">Matched Keywords</h4>
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 leading-relaxed">
                      {analysis.matchedKeywords.length
                        ? analysis.matchedKeywords.join(' · ')
                        : 'No specific target keywords matched yet.'}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold mb-1.5">Suggested Keywords to Add</h4>
                    <p className="text-xs text-blue-700 dark:text-blue-400 leading-relaxed">
                      {analysis.suggestedKeywords.length
                        ? analysis.suggestedKeywords.join(' · ')
                        : 'Strong keyword coverage detected.'}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
