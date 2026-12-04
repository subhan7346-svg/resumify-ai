import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { downloadResumePdf } from '../lib/pdf';
import ResumePreview from '../components/ResumePreview';
import type {
  ResumeDocument,
  ResumeSectionKey,
  ResumeTemplateMeta,
} from '../types/career';

const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  technicalSkills: 'Technical Skills',
  softSkills: 'Soft Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  languages: 'Languages',
  achievements: 'Achievements',
};

const ACCENT_SWATCHES = ['#1E40AF', '#0F172A', '#6D28D9', '#0284C7', '#047857', '#B45309'];
const FONT_OPTIONS: ResumeDocument['fontFamily'][] = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Georgia',
  'JetBrains Mono',
];

function createBlankResume(userFullName: string, userEmail: string): Omit<ResumeDocument, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'atsScore'> {
  return {
    title: 'New Tailored Resume',
    templateId: 'modern-horizon',
    accentColor: '#1E40AF',
    fontFamily: 'Plus Jakarta Sans',
    sectionOrder: [
      'summary',
      'experience',
      'technicalSkills',
      'projects',
      'education',
      'certifications',
      'softSkills',
      'languages',
      'achievements',
    ],
    personalInfo: {
      fullName: userFullName,
      headline: '',
      email: userEmail,
      phone: '',
      location: '',
      website: '',
      linkedin: '',
      github: '',
    },
    summary: '',
    education: [],
    experience: [],
    technicalSkills: [],
    softSkills: [],
    projects: [],
    certifications: [],
    languages: [],
    achievements: [],
  };
}

export default function ResumeBuilderPage() {
  const { user, notify } = useAuth();
  const [searchParams] = useSearchParams();
  const [resumes, setResumes] = useState<ResumeDocument[]>([]);
  const [templates, setTemplates] = useState<ResumeTemplateMeta[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [draft, setDraft] = useState<ResumeDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'personal' | 'content' | 'style'>('personal');
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');
  const [newTechSkill, setNewTechSkill] = useState('');
  const [newSoftSkill, setNewSoftSkill] = useState('');
  const [newAchievement, setNewAchievement] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [resData, tplData] = await Promise.all([
          apiRequest<{ resumes: ResumeDocument[] }>('/api/resumes'),
          apiRequest<{ templates: ResumeTemplateMeta[] }>('/api/templates'),
        ]);
        if (!active) return;
        setResumes(resData.resumes);
        setTemplates(tplData.templates);
        const paramId = searchParams.get('id');
        const initial = resData.resumes.find((r) => r.id === paramId) || resData.resumes[0] || null;
        if (initial) {
          setActiveId(initial.id);
          setDraft(structuredClone(initial));
        }
      } catch (err) {
        notify((err as Error).message, 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [notify, searchParams]);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === draft?.templateId) || templates[0],
    [templates, draft?.templateId]
  );

  const handleSelectResume = (id: string) => {
    const found = resumes.find((r) => r.id === id);
    if (found) {
      setActiveId(found.id);
      setDraft(structuredClone(found));
    }
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ resume: ResumeDocument }>(`/api/resumes/${draft.id}`, {
        method: 'PUT',
        body: JSON.stringify(draft),
      });
      setResumes((prev) => prev.map((r) => (r.id === res.resume.id ? res.resume : r)));
      setDraft(structuredClone(res.resume));
      notify(`Saved "${res.resume.title}" · ATS score ${res.resume.atsScore}/100`);
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateNew = async () => {
    setSaving(true);
    try {
      const blank = createBlankResume(user?.fullName || '', user?.email || '');
      const res = await apiRequest<{ resume: ResumeDocument }>('/api/resumes', {
        method: 'POST',
        body: JSON.stringify(blank),
      });
      setResumes((prev) => [res.resume, ...prev]);
      setActiveId(res.resume.id);
      setDraft(structuredClone(res.resume));
      notify('Created new resume draft.');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ resume: ResumeDocument }>(`/api/resumes/${draft.id}/duplicate`, {
        method: 'POST',
      });
      setResumes((prev) => [res.resume, ...prev]);
      setActiveId(res.resume.id);
      setDraft(structuredClone(res.resume));
      notify(`Duplicated "${res.resume.title}"`);
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!draft) return;
    if (resumes.length <= 1) {
      notify('Keep at least one resume in your workspace.', 'info');
      return;
    }
    try {
      await apiRequest(`/api/resumes/${draft.id}`, { method: 'DELETE' });
      const remaining = resumes.filter((r) => r.id !== draft.id);
      setResumes(remaining);
      setActiveId(remaining[0].id);
      setDraft(structuredClone(remaining[0]));
      notify('Resume deleted.', 'info');
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleGenerateSummary = async () => {
    if (!draft) return;
    setAiLoading('summary');
    try {
      const data = await apiRequest<{ summary: string; aiGenerated: boolean }>('/api/ai/resume-summary', {
        method: 'POST',
        body: JSON.stringify({
          fullName: draft.personalInfo.fullName,
          headline: draft.personalInfo.headline,
          skills: [...draft.technicalSkills, ...draft.softSkills],
          experience: draft.experience,
        }),
      });
      setDraft({ ...draft, summary: data.summary });
      notify(data.aiGenerated ? 'AI summary generated.' : 'Generated tailored summary template.');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setAiLoading(null);
    }
  };

  const handleImproveBullets = async (expId: string) => {
    if (!draft) return;
    const exp = draft.experience.find((e) => e.id === expId);
    if (!exp || exp.bullets.filter((b) => b.trim()).length === 0) {
      notify('Add at least one bullet point first.', 'info');
      return;
    }
    setAiLoading(expId);
    try {
      const data = await apiRequest<{ bullets: string[]; aiGenerated: boolean }>('/api/ai/improve-bullets', {
        method: 'POST',
        body: JSON.stringify({
          role: exp.role,
          company: exp.company,
          bullets: exp.bullets,
        }),
      });
      setDraft({
        ...draft,
        experience: draft.experience.map((item) =>
          item.id === expId ? { ...item, bullets: data.bullets } : item
        ),
      });
      notify(data.aiGenerated ? 'Bullet points strengthened with AI.' : 'Bullet points refined.');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setAiLoading(null);
    }
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    if (!draft) return;
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= draft.sectionOrder.length) return;
    const order = [...draft.sectionOrder];
    [order[index], order[nextIdx]] = [order[nextIdx], order[index]];
    setDraft({ ...draft, sectionOrder: order });
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
        <div className="lg:col-span-6 h-[540px] rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="lg:col-span-6 h-[540px] rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
        <h2 className="font-display text-xl font-bold">No resumes yet</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Create your first ATS-optimized resume to get started.
        </p>
        <button
          type="button"
          onClick={handleCreateNew}
          className="mt-5 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
        >
          Create First Resume
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select resume"
            value={activeId}
            onChange={(e) => handleSelectResume(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-medium text-slate-900 dark:text-white"
          >
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.atsScore}/100 ATS)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>
          <button
            type="button"
            onClick={handleDuplicate}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            Duplicate
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 dark:border-red-900/50 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex lg:hidden items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setMobileView('editor')}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                mobileView === 'editor' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setMobileView('preview')}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                mobileView === 'preview' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Preview
            </button>
          </div>

          <button
            type="button"
            onClick={() => downloadResumePdf(draft)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Resume
          </button>
        </div>
      </div>

      {/* Split Editor & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Editor Pane */}
        <div
          className={`lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6 ${
            mobileView === 'preview' ? 'hidden lg:block' : ''
          }`}
        >
          {/* Editor Sub-Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                ['personal', 'Personal & Summary'],
                ['content', 'Experience, Skills & Projects'],
                ['style', 'Template & Order'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`flex-1 py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap truncate ${
                  activeTab === key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'personal' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Resume Document Title
                </label>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={draft.personalInfo.fullName}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personalInfo: { ...draft.personalInfo, fullName: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Professional Headline
                  </label>
                  <input
                    type="text"
                    value={draft.personalInfo.headline}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personalInfo: { ...draft.personalInfo, headline: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={draft.personalInfo.email}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personalInfo: { ...draft.personalInfo, email: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={draft.personalInfo.phone}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personalInfo: { ...draft.personalInfo, phone: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={draft.personalInfo.location}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personalInfo: { ...draft.personalInfo, location: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    LinkedIn URL
                  </label>
                  <input
                    type="text"
                    value={draft.personalInfo.linkedin}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personalInfo: { ...draft.personalInfo, linkedin: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Portfolio / Website
                  </label>
                  <input
                    type="text"
                    value={draft.personalInfo.website}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personalInfo: { ...draft.personalInfo, website: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    GitHub
                  </label>
                  <input
                    type="text"
                    value={draft.personalInfo.github}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        personalInfo: { ...draft.personalInfo, github: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Professional Summary
                  </label>
                  <button
                    type="button"
                    disabled={aiLoading === 'summary'}
                    onClick={handleGenerateSummary}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-800 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    {aiLoading === 'summary' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Write with AI
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={draft.summary}
                  onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                  placeholder="Summarize your core domain expertise, seniority, and measurable impact..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {activeTab === 'content' && (
            <div className="space-y-8">
              {/* Work Experience */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold">Work Experience</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        experience: [
                          ...draft.experience,
                          {
                            id: `exp-${Date.now()}`,
                            company: '',
                            role: '',
                            location: '',
                            startDate: '',
                            endDate: '',
                            current: false,
                            bullets: [''],
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Experience
                  </button>
                </div>

                {draft.experience.map((exp, idx) => (
                  <div
                    key={exp.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-500">
                        Role {idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={aiLoading === exp.id}
                          onClick={() => handleImproveBullets(exp.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-violet-700 hover:bg-violet-800 text-white text-[11px] font-semibold"
                        >
                          {aiLoading === exp.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Sparkles className="w-3 h-3" />
                          )}
                          Improve Bullets
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              experience: draft.experience.filter((item) => item.id !== exp.id),
                            })
                          }
                          className="text-red-600 text-xs font-medium hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Job Title"
                        value={exp.role}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            experience: draft.experience.map((item) =>
                              item.id === exp.id ? { ...item, role: e.target.value } : item
                            ),
                          })
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Company"
                        value={exp.company}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            experience: draft.experience.map((item) =>
                              item.id === exp.id ? { ...item, company: e.target.value } : item
                            ),
                          })
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Start (e.g. Mar 2023)"
                        value={exp.startDate}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            experience: draft.experience.map((item) =>
                              item.id === exp.id ? { ...item, startDate: e.target.value } : item
                            ),
                          })
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="End Date"
                          disabled={exp.current}
                          value={exp.current ? 'Present' : exp.endDate}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              experience: draft.experience.map((item) =>
                                item.id === exp.id ? { ...item, endDate: e.target.value } : item
                              ),
                            })
                          }
                          className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm disabled:opacity-60"
                        />
                        <label className="text-xs flex items-center gap-1 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={exp.current}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                experience: draft.experience.map((item) =>
                                  item.id === exp.id ? { ...item, current: e.target.checked } : item
                                ),
                              })
                            }
                          />
                          Current
                        </label>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                        Achievement Bullets (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={exp.bullets.join('\n')}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            experience: draft.experience.map((item) =>
                              item.id === exp.id
                                ? { ...item, bullets: e.target.value.split('\n') }
                                : item
                            ),
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs leading-relaxed"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Education */}
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold">Education</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        education: [
                          ...draft.education,
                          {
                            id: `edu-${Date.now()}`,
                            institution: '',
                            degree: '',
                            field: '',
                            startDate: '',
                            endDate: '',
                            gpa: '',
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Education
                  </button>
                </div>

                {draft.education.map((edu) => (
                  <div
                    key={edu.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Institution"
                        value={edu.institution}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            education: draft.education.map((item) =>
                              item.id === edu.id ? { ...item, institution: e.target.value } : item
                            ),
                          })
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Degree (e.g. B.S.)"
                        value={edu.degree}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            education: draft.education.map((item) =>
                              item.id === edu.id ? { ...item, degree: e.target.value } : item
                            ),
                          })
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Field of Study"
                        value={edu.field}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            education: draft.education.map((item) =>
                              item.id === edu.id ? { ...item, field: e.target.value } : item
                            ),
                          })
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Start Year"
                          value={edu.startDate}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              education: draft.education.map((item) =>
                                item.id === edu.id ? { ...item, startDate: e.target.value } : item
                              ),
                            })
                          }
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="End Year"
                          value={edu.endDate}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              education: draft.education.map((item) =>
                                item.id === edu.id ? { ...item, endDate: e.target.value } : item
                              ),
                            })
                          }
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        placeholder="GPA / Honors (optional)"
                        value={edu.gpa || ''}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            education: draft.education.map((item) =>
                              item.id === edu.id ? { ...item, gpa: e.target.value } : item
                            ),
                          })
                        }
                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            education: draft.education.filter((item) => item.id !== edu.id),
                          })
                        }
                        className="text-red-600 text-xs font-medium hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Technical & Soft Skills */}
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-sm font-bold mb-2">Technical Skills</h3>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="Add skill (e.g. TypeScript)"
                      value={newTechSkill}
                      onChange={(e) => setNewTechSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newTechSkill.trim()) {
                          e.preventDefault();
                          setDraft({
                            ...draft,
                            technicalSkills: [...draft.technicalSkills, newTechSkill.trim()],
                          });
                          setNewTechSkill('');
                        }
                      }}
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newTechSkill.trim()) return;
                        setDraft({
                          ...draft,
                          technicalSkills: [...draft.technicalSkills, newTechSkill.trim()],
                        });
                        setNewTechSkill('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-700 text-white text-xs font-semibold"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {draft.technicalSkills.map((skill, idx) => (
                      <button
                        key={`${skill}-${idx}`}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            technicalSkills: draft.technicalSkills.filter((_, i) => i !== idx),
                          })
                        }
                        className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs hover:border-red-400"
                        title="Click to remove"
                      >
                        {skill} ×
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-sm font-bold mb-2">Soft Skills</h3>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="Add soft skill (e.g. Technical Mentorship)"
                      value={newSoftSkill}
                      onChange={(e) => setNewSoftSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newSoftSkill.trim()) {
                          e.preventDefault();
                          setDraft({
                            ...draft,
                            softSkills: [...draft.softSkills, newSoftSkill.trim()],
                          });
                          setNewSoftSkill('');
                        }
                      }}
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSoftSkill.trim()) return;
                        setDraft({
                          ...draft,
                          softSkills: [...draft.softSkills, newSoftSkill.trim()],
                        });
                        setNewSoftSkill('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-700 text-white text-xs font-semibold"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {draft.softSkills.map((skill, idx) => (
                      <button
                        key={`${skill}-${idx}`}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            softSkills: draft.softSkills.filter((_, i) => i !== idx),
                          })
                        }
                        className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs hover:border-red-400"
                      >
                        {skill} ×
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Projects */}
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold">Projects</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        projects: [
                          ...draft.projects,
                          {
                            id: `proj-${Date.now()}`,
                            name: '',
                            role: '',
                            techStack: [],
                            description: '',
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Project
                  </button>
                </div>

                {draft.projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-2.5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Project Name"
                        value={proj.name}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            projects: draft.projects.map((p) =>
                              p.id === proj.id ? { ...p, name: e.target.value } : p
                            ),
                          })
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Tech stack (comma separated)"
                        value={proj.techStack.join(', ')}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            projects: draft.projects.map((p) =>
                              p.id === proj.id
                                ? {
                                    ...p,
                                    techStack: e.target.value
                                      .split(',')
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  }
                                : p
                            ),
                          })
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
                      />
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Concise description and measurable impact..."
                      value={proj.description}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          projects: draft.projects.map((p) =>
                            p.id === proj.id ? { ...p, description: e.target.value } : p
                          ),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          projects: draft.projects.filter((p) => p.id !== proj.id),
                        })
                      }
                      className="text-red-600 text-xs font-medium hover:underline"
                    >
                      Remove Project
                    </button>
                  </div>
                ))}
              </div>

              {/* Certifications, Languages & Achievements */}
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold">Certifications</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        certifications: [
                          ...draft.certifications,
                          { id: `cert-${Date.now()}`, name: '', issuer: '', date: '' },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Certification
                  </button>
                </div>

                {draft.certifications.map((cert) => (
                  <div key={cert.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Certification"
                      value={cert.name}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          certifications: draft.certifications.map((c) =>
                            c.id === cert.id ? { ...c, name: e.target.value } : c
                          ),
                        })
                      }
                      className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Issuer & Year"
                      value={`${cert.issuer}${cert.date ? ` (${cert.date})` : ''}`}
                      onChange={(e) => {
                        const val = e.target.value;
                        const match = val.match(/^(.*?)\s*\(([^)]*)\)$/);
                        setDraft({
                          ...draft,
                          certifications: draft.certifications.map((c) =>
                            c.id === cert.id
                              ? match
                                ? { ...c, issuer: match[1], date: match[2] }
                                : { ...c, issuer: val, date: '' }
                              : c
                          ),
                        });
                      }}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          certifications: draft.certifications.filter((c) => c.id !== cert.id),
                        })
                      }
                      className="text-red-600 text-xs font-medium hover:underline text-left sm:text-right"
                    >
                      Remove
                    </button>
                  </div>
                ))}

                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-display text-sm font-bold">Languages</h3>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          languages: [
                            ...draft.languages,
                            { id: `lang-${Date.now()}`, language: '', proficiency: 'Professional' },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Language
                    </button>
                  </div>
                  <div className="space-y-2">
                    {draft.languages.map((lang) => (
                      <div key={lang.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Language"
                          value={lang.language}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              languages: draft.languages.map((l) =>
                                l.id === lang.id ? { ...l, language: e.target.value } : l
                              ),
                            })
                          }
                          className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                        />
                        <select
                          value={lang.proficiency}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              languages: draft.languages.map((l) =>
                                l.id === lang.id
                                  ? {
                                      ...l,
                                      proficiency: e.target.value as 'Native' | 'Fluent' | 'Professional' | 'Conversational',
                                    }
                                  : l
                              ),
                            })
                          }
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                        >
                          <option value="Native">Native</option>
                          <option value="Fluent">Fluent</option>
                          <option value="Professional">Professional</option>
                          <option value="Conversational">Conversational</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              languages: draft.languages.filter((l) => l.id !== lang.id),
                            })
                          }
                          className="text-red-600 text-xs"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <h3 className="font-display text-sm font-bold mb-2">Achievements</h3>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="Add achievement or award"
                      value={newAchievement}
                      onChange={(e) => setNewAchievement(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newAchievement.trim()) return;
                        setDraft({
                          ...draft,
                          achievements: [...draft.achievements, newAchievement.trim()],
                        });
                        setNewAchievement('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-700 text-white text-xs font-semibold"
                    >
                      Add
                    </button>
                  </div>
                  <ul className="space-y-1">
                    {draft.achievements.map((ach, idx) => (
                      <li key={idx} className="flex items-center justify-between text-xs gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
                        <span>{ach}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              achievements: draft.achievements.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-red-600 shrink-0"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'style' && (
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Template Preset
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          templateId: tpl.id,
                          accentColor: tpl.defaultColor,
                          fontFamily: tpl.defaultFont,
                        })
                      }
                      className={`text-left p-3 rounded-xl border transition-colors ${
                        draft.templateId === tpl.id
                          ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{tpl.name}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{tpl.category}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Accent Color
                </label>
                <div className="flex items-center gap-3">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setDraft({ ...draft, accentColor: hex })}
                      className={`w-8 h-8 rounded-full border-2 transition-transform ${
                        draft.accentColor === hex ? 'border-slate-950 dark:border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Select accent color ${hex}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Typography
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {FONT_OPTIONS.map((font) => (
                    <button
                      key={font}
                      type="button"
                      onClick={() => setDraft({ ...draft, fontFamily: font })}
                      className={`px-3 py-2 rounded-lg border text-xs font-medium text-left ${
                        draft.fontFamily === font
                          ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {font}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Section Arrangement
                </label>
                <div className="space-y-1.5">
                  {draft.sectionOrder.map((key, idx) => (
                    <div
                      key={key}
                      className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium"
                    >
                      <span>{SECTION_LABELS[key]}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, -1)}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30"
                          aria-label={`Move ${SECTION_LABELS[key]} up`}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.sectionOrder.length - 1}
                          onClick={() => moveSection(idx, 1)}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30"
                          aria-label={`Move ${SECTION_LABELS[key]} down`}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live Preview Pane */}
        <div
          className={`lg:col-span-6 sticky top-20 ${
            mobileView === 'editor' ? 'hidden lg:block' : ''
          }`}
        >
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Live Preview · {activeTemplate?.name || 'Modern'}
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-slate-700 dark:text-slate-300">
              Saved ATS Score: {draft.atsScore}/100
            </span>
          </div>
          <ResumePreview resume={draft} layout={activeTemplate?.layout || 'single'} />
        </div>
      </div>
    </div>
  );
}
