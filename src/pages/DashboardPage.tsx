import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  FileText,
  Mail,
  MessageSquare,
  Plus,
  ScanSearch,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type {
  ApplicationStage,
  CareerActivityRecord,
  InterviewSessionRecord,
  JobApplicationRecord,
  JobListing,
  ResumeDocument,
} from '../types/career';

interface DashboardResponse {
  stats: {
    totalResumes: number;
    latestAtsScore: number;
    savedJobsCount: number;
    applicationsCount: number;
    interviewSessionsCount: number;
    coverLettersCount: number;
    resumeCompletionPct: number;
  };
  activities: CareerActivityRecord[];
  recommendedJobs: Array<JobListing & { matchScore: number; matchedSkills: string[]; missingSkills: string[] }>;
  applications: JobApplicationRecord[];
  resumes: ResumeDocument[];
  interviews: InterviewSessionRecord[];
}

const STAGES: ApplicationStage[] = [
  'Interested',
  'Applied',
  'Under Review',
  'Interview',
  'Offer',
  'Rejected',
];

export default function DashboardPage() {
  const { user, notify } = useAuth();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<DashboardResponse>('/api/dashboard')
      .then(setData)
      .catch((err) => notify((err as Error).message, 'error'))
      .finally(() => setLoading(false));
  }, [notify]);

  const pipelineChartData = useMemo(() => {
    if (!data) return [];
    return STAGES.map((stage) => ({
      stage,
      count: data.applications.filter((a) => a.status === stage).length,
    }));
  }, [data]);

  const readinessChartData = useMemo(() => {
    if (!data) return [];
    const avgInterview = data.interviews.length
      ? Math.round(
          data.interviews.reduce((sum, s) => sum + s.overallScore, 0) / data.interviews.length
        )
      : 0;
    return [
      { metric: 'ATS Score', score: data.stats.latestAtsScore },
      { metric: 'Completion', score: data.stats.resumeCompletionPct },
      { metric: 'Interview Avg', score: avgInterview },
      {
        metric: 'Top Job Fit',
        score: data.recommendedJobs[0]?.matchScore || 0,
      },
    ];
  }, [data]);

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner + Quick Actions */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            Career Command Center
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight mt-1">
            Welcome back, {user?.fullName}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {user?.headline || 'Keep refining your resume, tailoring cover letters, and advancing applications.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/builder"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Edit Resume
          </Link>
          <Link
            to="/analyzer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <ScanSearch className="w-3.5 h-3.5" />
            Analyze ATS
          </Link>
          <Link
            to="/cover-letters"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Mail className="w-3.5 h-3.5" />
            Cover Letter
          </Link>
          <Link
            to="/interview"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Mock Interview
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500">Resumes Created</p>
          <p className="font-mono-tabular text-2xl font-bold mt-1">{data.stats.totalResumes}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500">Latest ATS Score</p>
          <p className="font-mono-tabular text-2xl font-bold text-blue-700 dark:text-blue-400 mt-1">
            {data.stats.latestAtsScore}/100
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500">Profile Completion</p>
          <p className="font-mono-tabular text-2xl font-bold mt-1">{data.stats.resumeCompletionPct}%</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500">Saved Jobs</p>
          <p className="font-mono-tabular text-2xl font-bold mt-1">{data.stats.savedJobsCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500">Applications</p>
          <p className="font-mono-tabular text-2xl font-bold mt-1">{data.stats.applicationsCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500">Interview Sessions</p>
          <p className="font-mono-tabular text-2xl font-bold mt-1">{data.stats.interviewSessionsCount}</p>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold">Application Pipeline Distribution</h3>
            <Link to="/tracker" className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline">
              Open Tracker
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1E40AF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold">Career Readiness Benchmarks</h3>
            <Link to="/analyzer" className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline">
              Run Audit
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={readinessChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="score" fill="#6D28D9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recommended Jobs & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold">Top Matched Opportunities</h3>
            <Link
              to="/jobs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              Browse All Jobs <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {data.recommendedJobs.map((job) => (
              <div key={job.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <Link
                    to={`/jobs?selected=${job.id}`}
                    className="font-display text-sm font-bold text-slate-950 dark:text-white hover:text-blue-700 dark:hover:text-blue-400 block truncate"
                  >
                    {job.title}
                  </Link>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {job.company} · {job.location} · {job.workplaceType} · {job.salaryDisplay}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono-tabular text-sm font-bold text-emerald-700 dark:text-emerald-400">
                    {job.matchScore}% Match
                  </span>
                  <p className="text-[11px] text-slate-500">
                    {job.matchedSkills.length}/{job.requirements.length} skills
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h3 className="font-display text-base font-bold mb-4">Recent Activity</h3>
          {data.activities.length === 0 ? (
            <p className="text-xs text-slate-500">Your recent actions will appear here.</p>
          ) : (
            <div className="space-y-4">
              {data.activities.slice(0, 6).map((act) => (
                <div key={act.id} className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
                    {act.type === 'resume' && <FileText className="w-3.5 h-3.5" />}
                    {act.type === 'analyzer' && <ScanSearch className="w-3.5 h-3.5" />}
                    {act.type === 'cover_letter' && <Mail className="w-3.5 h-3.5" />}
                    {act.type === 'interview' && <MessageSquare className="w-3.5 h-3.5" />}
                    {(act.type === 'application' || act.type === 'job') && <Briefcase className="w-3.5 h-3.5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {act.title}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{act.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
