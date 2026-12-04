import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, Check, Download, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { downloadResumePdf } from '../lib/pdf';
import ResumePreview from '../components/ResumePreview';
import type { ResumeDocument, ResumeSectionKey, ResumeTemplateMeta, TemplateCategory } from '../types/career';

const CATEGORIES: Array<'All' | TemplateCategory> = [
  'All',
  'Modern',
  'Minimal',
  'Corporate',
  'Creative',
  'Technical',
  'Student',
  'Executive',
];

const ACCENT_OPTIONS = ['#1E40AF', '#0F172A', '#6D28D9', '#0284C7', '#047857'];
const FONT_OPTIONS: ResumeDocument['fontFamily'][] = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Georgia',
  'JetBrains Mono',
];

const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: 'Summary',
  experience: 'Experience',
  education: 'Education',
  technicalSkills: 'Technical Skills',
  softSkills: 'Soft Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  languages: 'Languages',
  achievements: 'Achievements',
};

export default function TemplateGalleryPage() {
  const { notify } = useAuth();
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<ResumeTemplateMeta[]>([]);
  const [resumes, setResumes] = useState<ResumeDocument[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'All' | TemplateCategory>('All');
  const [selectedTemplate, setSelectedTemplate] = useState<ResumeTemplateMeta | null>(null);
  const [activeResume, setActiveResume] = useState<ResumeDocument | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [tplData, resData] = await Promise.all([
          apiRequest<{ templates: ResumeTemplateMeta[] }>('/api/templates'),
          apiRequest<{ resumes: ResumeDocument[] }>('/api/resumes'),
        ]);
        if (!mounted) return;
        setTemplates(tplData.templates);
        setResumes(resData.resumes);
        const primary = resData.resumes[0] || null;
        setActiveResume(primary ? structuredClone(primary) : null);
        const matchTpl =
          tplData.templates.find((t) => t.id === primary?.templateId) || tplData.templates[0] || null;
        setSelectedTemplate(matchTpl);
      } catch (err) {
        notify((err as Error).message, 'error');
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [notify]);

  const filteredTemplates =
    selectedCategory === 'All'
      ? templates
      : templates.filter((t) => t.category === selectedCategory);

  const handleSelectTemplate = (tpl: ResumeTemplateMeta) => {
    setSelectedTemplate(tpl);
    if (activeResume) {
      setActiveResume({
        ...activeResume,
        templateId: tpl.id,
        accentColor: tpl.defaultColor,
        fontFamily: tpl.defaultFont,
      });
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    if (!activeResume) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= activeResume.sectionOrder.length) return;
    const order = [...activeResume.sectionOrder];
    [order[idx], order[nextIdx]] = [order[nextIdx], order[idx]];
    setActiveResume({ ...activeResume, sectionOrder: order });
  };

  const handleApplyToResume = async () => {
    if (!activeResume) return;
    setSaving(true);
    try {
      await apiRequest<{ resume: ResumeDocument }>(`/api/resumes/${activeResume.id}`, {
        method: 'PUT',
        body: JSON.stringify(activeResume),
      });
      notify(`Applied "${selectedTemplate?.name}" to "${activeResume.title}".`);
      navigate(`/builder?id=${activeResume.id}`);
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Category Filter */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">Resume Template Library</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Preview all 7 categories live with your resume content, customize typography, and export to PDF.
            </p>
          </div>
          {resumes.length > 0 && (
            <select
              aria-label="Target resume"
              value={activeResume?.id || ''}
              onChange={(e) => {
                const found = resumes.find((r) => r.id === e.target.value);
                if (found) setActiveResume(structuredClone(found));
              }}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold"
            >
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  Previewing: {r.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {cat === 'Student' ? 'Student / Fresh Graduate' : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Template Selector + Customization */}
        <div className="lg:col-span-5 space-y-5">
          <div className="grid grid-cols-1 gap-3">
            {filteredTemplates.map((tpl) => {
              const isSelected = selectedTemplate?.id === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl)}
                  className={`text-left p-4 rounded-xl border transition-colors bg-white dark:bg-slate-900 ${
                    isSelected
                      ? 'border-blue-600 ring-1 ring-blue-600'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-bold text-slate-950 dark:text-white">
                        {tpl.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {tpl.category === 'Student' ? 'Student / Fresh Graduate' : tpl.category} · {tpl.defaultFont}
                      </p>
                    </div>
                    <span
                      className="w-5 h-5 rounded-full shrink-0 border border-slate-200"
                      style={{ backgroundColor: tpl.defaultColor }}
                    />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    {tpl.description}
                  </p>
                </button>
              );
            })}
          </div>

          {activeResume && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="font-display text-sm font-bold">Live Customization</h3>

              <div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Accent Color</p>
                <div className="flex items-center gap-2.5">
                  {ACCENT_OPTIONS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setActiveResume({ ...activeResume, accentColor: hex })}
                      className={`w-7 h-7 rounded-full border-2 ${
                        activeResume.accentColor === hex
                          ? 'border-slate-950 dark:border-white scale-110'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Color ${hex}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Font Family</p>
                <div className="grid grid-cols-2 gap-2">
                  {FONT_OPTIONS.map((font) => (
                    <button
                      key={font}
                      type="button"
                      onClick={() => setActiveResume({ ...activeResume, fontFamily: font })}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium text-left ${
                        activeResume.fontFamily === font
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
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Section Arrangement</p>
                <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                  {activeResume.sectionOrder.map((key, idx) => (
                    <div
                      key={key}
                      className="flex items-center justify-between px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
                    >
                      <span>{SECTION_LABELS[key]}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, -1)}
                          className="p-0.5 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === activeResume.sectionOrder.length - 1}
                          onClick={() => moveSection(idx, 1)}
                          className="p-0.5 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleApplyToResume}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  Apply & Open Builder
                </button>
                <button
                  type="button"
                  onClick={() => downloadResumePdf(activeResume)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export PDF
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Live Template Sheet Preview */}
        <div className="lg:col-span-7 sticky top-20">
          {activeResume ? (
            <ResumePreview
              resume={activeResume}
              layout={selectedTemplate?.layout || 'single'}
            />
          ) : (
            <div className="p-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
              Create a resume in the Resume Builder to preview templates live.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
