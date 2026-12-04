import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Plus,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { JobListing } from '../types/career';

interface EnrichedJob extends JobListing {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  saved: boolean;
}

export default function JobFinderPage() {
  const { notify } = useAuth();
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState<EnrichedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string>('');

  const [query, setQuery] = useState('');
  const [workplaceFilter, setWorkplaceFilter] = useState<'All' | 'Remote' | 'Hybrid' | 'Onsite'>('All');
  const [levelFilter, setLevelFilter] = useState<'All' | 'Entry' | 'Mid' | 'Senior' | 'Lead'>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [minSalary, setMinSalary] = useState<number>(0);
  const [savedOnly, setSavedOnly] = useState(false);

  useEffect(() => {
    apiRequest<{ jobs: EnrichedJob[] }>('/api/jobs')
      .then((data) => {
        setJobs(data.jobs);
        const paramSel = searchParams.get('selected');
        const initial = data.jobs.find((j) => j.id === paramSel) || data.jobs[0];
        if (initial) setSelectedId(initial.id);
      })
      .catch((err) => notify((err as Error).message, 'error'))
      .finally(() => setLoading(false));
  }, [notify, searchParams]);

  const filteredJobs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs
      .filter((job) => {
        if (savedOnly && !job.saved) return false;
        if (workplaceFilter !== 'All' && job.workplaceType !== workplaceFilter) return false;
        if (levelFilter !== 'All' && job.experienceLevel !== levelFilter) return false;
        if (categoryFilter !== 'All' && job.category !== categoryFilter) return false;
        if (minSalary > 0 && job.salaryMax < minSalary) return false;
        if (
          q &&
          !job.title.toLowerCase().includes(q) &&
          !job.company.toLowerCase().includes(q) &&
          !job.location.toLowerCase().includes(q) &&
          !job.requirements.some((r) => r.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.matchScore - a.matchScore);
  }, [jobs, query, workplaceFilter, levelFilter, categoryFilter, minSalary, savedOnly]);

  const selectedJob =
    filteredJobs.find((j) => j.id === selectedId) || filteredJobs[0] || null;

  const handleToggleSave = async (jobId: string) => {
    try {
      const res = await apiRequest<{ saved: boolean }>(`/api/jobs/${jobId}/toggle-save`, {
        method: 'POST',
      });
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, saved: res.saved } : j))
      );
      notify(res.saved ? 'Saved job to bookmarks.' : 'Removed job from bookmarks.', 'info');
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleTrackApplication = async (job: EnrichedJob) => {
    try {
      await apiRequest('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          company: job.company,
          position: job.title,
          source: 'Resumify Job Finder',
          status: 'Applied',
          salary: job.salaryDisplay,
          notes: `Match score ${job.matchScore}% · ${job.workplaceType} (${job.location})`,
        }),
      });
      notify(`Added "${job.title}" at ${job.company} to Application Tracker.`);
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, company, location, or skill..."
              className="w-full pl-10 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <select
            aria-label="Workplace filter"
            value={workplaceFilter}
            onChange={(e) => setWorkplaceFilter(e.target.value as typeof workplaceFilter)}
            className="md:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold"
          >
            <option value="All">All Workplaces</option>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Onsite">Onsite</option>
          </select>

          <select
            aria-label="Experience level"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as typeof levelFilter)}
            className="md:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold"
          >
            <option value="All">All Levels</option>
            <option value="Entry">Entry Level</option>
            <option value="Mid">Mid Level</option>
            <option value="Senior">Senior</option>
            <option value="Lead">Lead / Staff</option>
          </select>

          <select
            aria-label="Category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="md:col-span-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold"
          >
            <option value="All">All Categories</option>
            <option value="Engineering">Engineering</option>
            <option value="Product">Product</option>
            <option value="Design">Design</option>
            <option value="Data">Data</option>
            <option value="Marketing">Marketing</option>
            <option value="Operations">Operations</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-2">
              Minimum Salary:
              <select
                value={minSalary}
                onChange={(e) => setMinSalary(Number(e.target.value))}
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs"
              >
                <option value={0}>Any</option>
                <option value={100000}>$100k+</option>
                <option value={140000}>$140k+</option>
                <option value={175000}>$175k+</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => setSavedOnly(!savedOnly)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                savedOnly
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              Saved Only
            </button>
          </div>

          <p className="text-xs text-slate-500">
            Showing <span className="font-mono-tabular font-semibold">{filteredJobs.length}</span> matched roles
          </p>
        </div>
      </div>

      {/* Job List + Detail Split */}
      {loading ? (
        <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : filteredJobs.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
          <Briefcase className="w-9 h-9 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-base font-bold">No matching jobs found</h3>
          <p className="text-xs text-slate-500 mt-1">
            Adjust your workplace, salary, or search filters to view more roles.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            {filteredJobs.map((job) => {
              const active = selectedJob?.id === job.id;
              return (
                <div
                  key={job.id}
                  onClick={() => setSelectedId(job.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedId(job.id);
                  }}
                  className={`p-4 rounded-xl border transition-colors cursor-pointer bg-white dark:bg-slate-900 ${
                    active
                      ? 'border-blue-600 ring-1 ring-blue-600'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white truncate">
                        {job.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {job.company} · {job.location}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleSave(job.id);
                      }}
                      className={`p-1.5 rounded-md shrink-0 ${
                        job.saved
                          ? 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40'
                          : 'text-slate-400 hover:text-slate-700'
                      }`}
                      aria-label={job.saved ? 'Unsave job' : 'Save job'}
                    >
                      <Bookmark className="w-4 h-4" fill={job.saved ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      {job.workplaceType} · {job.experienceLevel} · {job.salaryDisplay}
                    </span>
                    <span className="font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
                      {job.matchScore}% Match
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedJob && (
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 sticky top-20">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
                <div>
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                    {selectedJob.category} · {selectedJob.experienceLevel}
                  </p>
                  <h2 className="font-display text-xl font-bold mt-1">{selectedJob.title}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    {selectedJob.company} · {selectedJob.location} ({selectedJob.workplaceType}) ·{' '}
                    <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {selectedJob.salaryDisplay}
                    </span>
                  </p>
                </div>

                <div className="text-right">
                  <span className="font-mono-tabular text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                    {selectedJob.matchScore}%
                  </span>
                  <span className="block text-[11px] text-slate-500">Resume Match</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <a
                  href={selectedJob.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                >
                  Apply Externally
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => handleTrackApplication(selectedJob)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Track Application
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSave(selectedJob.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold"
                >
                  <Bookmark className="w-3.5 h-3.5" fill={selectedJob.saved ? 'currentColor' : 'none'} />
                  {selectedJob.saved ? 'Saved' : 'Save Role'}
                </button>
              </div>

              <div>
                <h3 className="font-display text-sm font-bold mb-1.5">Role Overview</h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedJob.description}
                </p>
              </div>

              <div>
                <h3 className="font-display text-sm font-bold mb-2">Key Responsibilities</h3>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                  {selectedJob.responsibilities.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 mb-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Matched From Your Resume
                  </h4>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {selectedJob.matchedSkills.length
                      ? selectedJob.matchedSkills.join(' · ')
                      : 'Add relevant technical skills to boost your match.'}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-amber-700 dark:text-amber-400 mb-1.5">
                    Skills to Highlight or Add
                  </h4>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {selectedJob.missingSkills.length
                      ? selectedJob.missingSkills.join(' · ')
                      : 'You cover every listed requirement.'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
