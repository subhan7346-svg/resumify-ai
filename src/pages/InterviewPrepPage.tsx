import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, MessageSquare, Play, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type {
  InterviewDifficulty,
  InterviewFocus,
  InterviewSessionRecord,
} from '../types/career';

const DIFFICULTIES: InterviewDifficulty[] = ['Junior', 'Mid-Level', 'Senior'];
const FOCUSES: InterviewFocus[] = ['Mixed', 'Technical', 'Behavioral', 'HR'];

export default function InterviewPrepPage() {
  const { notify } = useAuth();
  const [sessions, setSessions] = useState<InterviewSessionRecord[]>([]);
  const [activeSession, setActiveSession] = useState<InterviewSessionRecord | null>(null);
  const [role, setRole] = useState('Senior Frontend Engineer');
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>('Mid-Level');
  const [focus, setFocus] = useState<InterviewFocus>('Mixed');
  const [starting, setStarting] = useState(false);
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    apiRequest<{ sessions: InterviewSessionRecord[] }>('/api/interviews')
      .then((data) => {
        setSessions(data.sessions);
        if (data.sessions[0]) {
          selectSession(data.sessions[0]);
        }
      })
      .catch((err) => notify((err as Error).message, 'error'));
  }, [notify]);

  const selectSession = (session: InterviewSessionRecord) => {
    setActiveSession(session);
    const map: Record<string, string> = {};
    for (const q of session.questions) {
      map[q.id] = q.answer || '';
    }
    setDraftAnswers(map);
  };

  const handleStartSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role.trim()) return;
    setStarting(true);
    try {
      const res = await apiRequest<{ session: InterviewSessionRecord; aiGenerated: boolean }>(
        '/api/interviews/start',
        {
          method: 'POST',
          body: JSON.stringify({ role, difficulty, focus }),
        }
      );
      setSessions((prev) => [res.session, ...prev]);
      selectSession(res.session);
      notify(res.aiGenerated ? 'AI interview session generated.' : 'Interview question set ready.');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setStarting(false);
    }
  };

  const handleEvaluate = async (questionId: string) => {
    if (!activeSession) return;
    const answer = draftAnswers[questionId] || '';
    if (answer.trim().length < 10) {
      notify('Write at least 10 characters before submitting your answer.', 'error');
      return;
    }
    setEvaluatingId(questionId);
    try {
      const res = await apiRequest<{ session: InterviewSessionRecord }>(
        `/api/interviews/${activeSession.id}/evaluate`,
        {
          method: 'POST',
          body: JSON.stringify({ questionId, answer }),
        }
      );
      setActiveSession(res.session);
      setSessions((prev) => prev.map((s) => (s.id === res.session.id ? res.session : s)));
      notify('Answer evaluated with feedback and score.');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setEvaluatingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Setup + Practice History */}
      <div className="lg:col-span-4 space-y-6">
        <form
          onSubmit={handleStartSession}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div>
            <h2 className="font-display text-lg font-bold">Mock Interview Setup</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Generate role-specific Technical, Behavioral, and HR prompts.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target Job Role
            </label>
            <input
              type="text"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Full-Stack Engineer"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Difficulty
            </label>
            <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md ${
                    difficulty === d
                      ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Question Focus
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {FOCUSES.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFocus(f)}
                  className={`py-1.5 px-2.5 rounded-lg border text-xs font-semibold ${
                    focus === f
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={starting}
            className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Start Practice Session
          </button>
        </form>

        {/* Practice History */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold mb-3">Practice History</h3>
          {sessions.length === 0 ? (
            <p className="text-xs text-slate-500">No interview sessions yet.</p>
          ) : (
            <div className="space-y-2">
              {sessions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectSession(s)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    activeSession?.id === s.id
                      ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/25'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {s.role}
                    </span>
                    <span className="font-mono-tabular text-xs font-bold text-blue-700 dark:text-blue-400 shrink-0">
                      {s.overallScore ? `${s.overallScore}/100` : 'In Progress'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {s.difficulty} · {s.focus} · {s.questions.length} questions
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Active Interview Questions & Feedback */}
      <div className="lg:col-span-8 space-y-5">
        {!activeSession ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
            <MessageSquare className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="font-display text-lg font-bold">Start an Interview Session</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Choose a role and difficulty on the left to practice answering real questions and receive structured feedback.
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold">{activeSession.role}</h3>
                <p className="text-xs text-slate-500">
                  {activeSession.difficulty} · {activeSession.focus} Track
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Session Performance</p>
                <p className="font-mono-tabular text-2xl font-bold text-blue-700 dark:text-blue-400">
                  {activeSession.overallScore ? `${activeSession.overallScore}/100` : '—'}
                </p>
              </div>
            </div>

            {activeSession.questions.map((q, idx) => (
              <div
                key={q.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">
                      Question {idx + 1} · {q.type}
                    </p>
                    <h4 className="font-display text-base font-bold text-slate-950 dark:text-white leading-snug">
                      {q.question}
                    </h4>
                  </div>
                  {typeof q.score === 'number' && (
                    <span className="font-mono-tabular text-sm font-bold px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 shrink-0">
                      {q.score}/100
                    </span>
                  )}
                </div>

                <textarea
                  rows={4}
                  value={draftAnswers[q.id] || ''}
                  onChange={(e) =>
                    setDraftAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder="Write your response using the STAR method (Situation, Task, Action, Result)..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm leading-relaxed"
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={evaluatingId === q.id}
                    onClick={() => handleEvaluate(q.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-700 hover:bg-slate-800 dark:hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold"
                  >
                    {evaluatingId === q.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    Evaluate Answer
                  </button>
                </div>

                {q.feedback && (
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      AI Evaluation Feedback
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {q.feedback}
                    </p>
                    {q.improvements && q.improvements.length > 0 && (
                      <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-400 pt-1">
                        {q.improvements.map((imp, i) => (
                          <li key={i}>{imp}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
