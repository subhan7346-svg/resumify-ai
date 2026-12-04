import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  FileCheck2,
  Briefcase,
  MessageSquare,
  Mail,
  Kanban,
  Layers,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ResumePreview from '../components/ResumePreview';
import type { ResumeDocument } from '../types/career';

const SHOWCASE_RESUME: ResumeDocument = {
  id: 'showcase',
  userId: 'showcase',
  title: 'Staff Product Engineer',
  templateId: 'modern-horizon',
  accentColor: '#1E40AF',
  fontFamily: 'Plus Jakarta Sans',
  sectionOrder: ['summary', 'experience', 'technicalSkills', 'education'],
  personalInfo: {
    fullName: 'Maya Lin',
    headline: 'Senior Frontend & Design Systems Engineer',
    email: 'maya.lin@resumify.ai',
    phone: '+1 (415) 555-0194',
    location: 'San Francisco, CA',
    website: 'mayalin.design',
    linkedin: 'linkedin.com/in/mayalin',
    github: 'github.com/mayalin',
  },
  summary:
    'Product-oriented engineer with 6+ years architecting React and TypeScript design systems. Delivered 38% faster UI shipment across 14 squads while raising WCAG AA compliance to 100%.',
  education: [
    {
      id: 'e1',
      institution: 'UC Berkeley',
      degree: 'B.S.',
      field: 'Computer Science',
      startDate: '2016',
      endDate: '2020',
      gpa: '3.86',
    },
  ],
  experience: [
    {
      id: 'x1',
      company: 'Lumina Cloud Systems',
      role: 'Senior Frontend Engineer',
      location: 'San Francisco, CA',
      startDate: 'Mar 2023',
      endDate: 'Present',
      current: true,
      bullets: [
        'Built shared React + TypeScript component architecture adopted by 14 product teams.',
        'Cut initial dashboard bundle weight by 44% across 120k+ monthly active workspaces.',
      ],
    },
  ],
  technicalSkills: ['React 19', 'TypeScript', 'Node.js', 'Tailwind CSS', 'MongoDB', 'Accessibility'],
  softSkills: [],
  projects: [],
  certifications: [],
  languages: [],
  achievements: [],
  atsScore: 91,
  updatedAt: '2026-12-04',
  createdAt: '2026-12-04',
};

const TEMPLATE_PRESETS: Array<{
  id: string;
  label: string;
  layout: 'single' | 'split' | 'sidebar' | 'editorial';
  accent: string;
  font: ResumeDocument['fontFamily'];
}> = [
  { id: 'modern', label: 'Horizon Royal', layout: 'single', accent: '#1E40AF', font: 'Plus Jakarta Sans' },
  { id: 'minimal', label: 'Swiss Grid', layout: 'editorial', accent: '#0F172A', font: 'DM Sans' },
  { id: 'creative', label: 'Atelier Split', layout: 'sidebar', accent: '#6D28D9', font: 'Plus Jakarta Sans' },
  { id: 'technical', label: 'Systems Mono', layout: 'split', accent: '#0284C7', font: 'JetBrains Mono' },
];

const FAQS = [
  {
    q: 'How does Resumify AI calculate my ATS compatibility score?',
    a: 'Every score is derived from a transparent 6-part rubric covering Formatting (20%), Experience & Measurable Impact (25%), Skills (20%), Keywords (15%), Education (10%), and Summary (10%). You see the exact rationale and weak-verb recommendations behind every point.',
  },
  {
    q: 'Can I upload an existing PDF or DOCX resume for evaluation?',
    a: 'Yes. The AI Resume Analyzer extracts text directly from uploaded PDF and DOCX files, audits missing sections and formatting bottlenecks, and compares your resume against any pasted job description.',
  },
  {
    q: 'Are there any subscription fees or hidden paywalls for PDF exports?',
    a: 'No. Every resume template, AI cover letter draft, interview session, and high-resolution PDF export is included free with your workspace without payment prompts.',
  },
  {
    q: 'How are job match percentages calculated in the Smart Job Finder?',
    a: 'Resumify AI compares the technical skills, experience bullets, and summary in your active resume against each job listing’s core requirements so you immediately see matched strengths and missing skills.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [activePreset, setActivePreset] = useState(TEMPLATE_PRESETS[0]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const primaryHref = user ? '/dashboard' : '/auth?mode=register';

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          >
            Resumify AI
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Primary navigation">
            <a href="#features" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#templates" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Templates
            </a>
            <a href="#pricing" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Plans
            </a>
            <a href="#faq" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={user ? '/dashboard' : '/auth'}
              className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Open Dashboard' : 'Build My Resume'}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-sm font-semibold text-blue-700 mb-3">
                Build Your Future. One Resume at a Time.
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.75rem)] font-bold tracking-tight leading-[1.08] text-slate-950 text-balance">
                Build a Resume That Gets You Hired.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Craft ATS-verified resumes with live AI writing assistance, evaluate PDF or DOCX files against real job descriptions, generate tailored cover letters, and manage every interview from one workspace.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={primaryHref}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Build My Resume
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Explore Features
                </a>
              </div>
              <p className="mt-5 text-xs text-slate-500">
                Includes PDF export · Transparent ATS scoring · Built-in interview coaching
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[340px]"
            >
              <img
                src="/src/assets/images/hero_career_workspace_1796403538485.jpg"
                alt="Modern career workspace with laptop and printed resume portfolio"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 bg-white/95 backdrop-blur rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-blue-700">Live ATS Evaluation</p>
                    <p className="font-display text-sm font-bold text-slate-950 mt-0.5">
                      Senior Product & Frontend Resume
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Formatting 95 · Experience 89 · Keywords 86
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono-tabular text-2xl font-bold text-slate-950">91</span>
                    <span className="text-xs text-slate-500 block">/ 100 ATS</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 4-column featured platform statistics strip below hero */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-slate-950">6-Point</p>
              <p className="text-sm text-slate-600 mt-1">Explainable ATS rubric across structure, impact, and keywords</p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-slate-950">7 Styles</p>
              <p className="text-sm text-slate-600 mt-1">Modern, Minimal, Corporate, Creative, Technical, Student, Executive</p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-slate-950">PDF / DOCX</p>
              <p className="text-sm text-slate-600 mt-1">Direct file parsing and instant print-ready PDF exports</p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-slate-950">6 Stages</p>
              <p className="text-sm text-slate-600 mt-1">End-to-end job pipeline tracking from Interested to Offer</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 border-b border-slate-200">
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
            How Resumify AI takes you from draft to offer
          </h2>
          <p className="mt-3 text-slate-600">
            Every tool shares your unified profile, skills, and target job descriptions so nothing gets duplicated.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="border-t-2 border-blue-700 pt-5">
            <h3 className="font-display text-lg font-bold text-slate-950">
              01. Build & Refine Your Resume
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Edit every resume section in real time with live preview, switch templates instantaneously, and strengthen bullet points using AI writing assistance.
            </p>
          </div>
          <div className="border-t-2 border-slate-900 pt-5">
            <h3 className="font-display text-lg font-bold text-slate-950">
              02. Audit Against Target Roles
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Upload a PDF or DOCX resume to inspect ATS category scores, replace weak action verbs, and match skills directly against job listings.
            </p>
          </div>
          <div className="border-t-2 border-violet-700 pt-5">
            <h3 className="font-display text-lg font-bold text-slate-950">
              03. Apply, Track & Practice
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Draft customized cover letters in seconds, move opportunities across your Kanban board, and rehearse technical and behavioral interviews with scored feedback.
            </p>
          </div>
        </div>
      </section>

      {/* Main Feature Showcase (Asymmetric Bento Grid) */}
      <section id="features" className="bg-slate-50 border-b border-slate-200 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
              Every career workflow unified in one workspace
            </h2>
            <p className="mt-3 text-slate-600">
              Built for students, recent graduates, and senior practitioners managing active job searches.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-7">
              <Layers className="w-5 h-5 text-blue-700 mb-4" />
              <h3 className="font-display text-xl font-bold text-slate-950">
                Interactive AI Resume Builder & PDF Export
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">
                Manage multiple tailored resumes across Personal Info, Summary, Experience, Education, Technical & Soft Skills, Projects, Certifications, Languages, and Achievements. Reorder sections, customize colors and typography, duplicate versions, and download clean PDFs.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-7">
              <FileCheck2 className="w-5 h-5 text-blue-700 mb-4" />
              <h3 className="font-display text-lg font-bold text-slate-950">
                Transparent ATS Analyzer
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Upload PDF or DOCX files to uncover missing sections, passive verbs, formatting flaws, and missing job-description keywords.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-7">
              <Mail className="w-5 h-5 text-violet-700 mb-4" />
              <h3 className="font-display text-lg font-bold text-slate-950">
                AI Cover Letter Studio
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Paste a job description, select a tone (Professional, Confident, Concise, Executive), edit inline, save, and export as PDF.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-7">
              <Briefcase className="w-5 h-5 text-blue-700 mb-4" />
              <h3 className="font-display text-lg font-bold text-slate-950">
                Smart Job Finder & Fit Score
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Filter roles by Remote/Hybrid/Onsite, seniority, salary, and category with automatic skill match percentages from your resume.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-7">
              <MessageSquare className="w-5 h-5 text-violet-700 mb-4" />
              <h3 className="font-display text-lg font-bold text-slate-950">
                AI Interview Coach
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Practice Technical, Behavioral, and HR questions calibrated to your target seniority with scored feedback and rewrite advice.
              </p>
            </div>

            <div className="md:col-span-3 bg-slate-950 text-white rounded-2xl p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 text-blue-400 text-sm font-semibold mb-2">
                  <Kanban className="w-4 h-4" />
                  Visual Application Tracker
                </div>
                <h3 className="font-display text-xl font-bold">
                  Track every application from Interested to Offer
                </h3>
                <p className="mt-1 text-sm text-slate-300 max-w-2xl">
                  Drag or transition roles across 6 clear pipeline stages, log interview dates and recruiter notes, and monitor conversion analytics on your Career Dashboard.
                </p>
              </div>
              <Link
                to={primaryHref}
                className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
              >
                Launch Workspace
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Resume Template Preview */}
      <section id="templates" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 border-b border-slate-200">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
              Live Template Gallery Preview
            </h2>
            <p className="mt-2 text-slate-600">
              Switch layouts and typography systems on the fly without re-entering a single line of text.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {TEMPLATE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setActivePreset(preset)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  activePreset.id === preset.id
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-w-4xl mx-auto">
          <ResumePreview
            resume={{
              ...SHOWCASE_RESUME,
              accentColor: activePreset.accent,
              fontFamily: activePreset.font,
            }}
            layout={activePreset.layout}
          />
        </div>
      </section>

      {/* Customer Testimonials */}
      <section className="bg-slate-50 border-b border-slate-200 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 mb-10">
            Proven outcomes from real job searches
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-7">
              <p className="text-slate-700 leading-relaxed">
                “My applications stalled for two months until the ATS Analyzer flagged three missing architecture keywords and passive bullet phrasing. After tightening my summary and metrics, I moved from a 64 to an 89 score and booked 4 onsite loops in three weeks.”
              </p>
              <div className="mt-6 flex items-center gap-4">
                <img
                  src="/src/assets/images/avatar_testimonial_maya_1796403538349.jpg"
                  alt="Maya Lin portrait"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
                />
                <div>
                  <p className="font-display text-sm font-bold text-slate-950">Maya Lin</p>
                  <p className="text-xs text-slate-600">Senior Frontend Engineer · Lumina Cloud Systems</p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-7">
              <p className="text-slate-700 leading-relaxed">
                “Practicing system-design behavioral follow-ups in the Interview Coach alongside the Kanban pipeline tracker kept my preparation structured. Having my resume skills automatically score job listings saved hours every week.”
              </p>
              <div className="mt-6 flex items-center gap-4">
                <img
                  src="/src/assets/images/avatar_testimonial_arjun_1796403538104.jpg"
                  alt="Arjun Mehta portrait"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
                />
                <div>
                  <p className="font-display text-sm font-bold text-slate-950">Arjun Mehta</p>
                  <p className="text-xs text-slate-600">Staff Platform Engineer · Veridian Cloud</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Plans (No real-money payments) */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 border-b border-slate-200">
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
            Simple, transparent workspace access
          </h2>
          <p className="mt-2 text-slate-600">
            All core and AI career tools are available without credit cards or checkout gates.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl">
          <div className="border border-slate-200 rounded-2xl p-8 bg-white">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">For Students & Job Seekers</p>
            <h3 className="font-display text-2xl font-bold text-slate-950 mt-2">Starter Plan</h3>
            <p className="font-mono-tabular text-3xl font-bold text-slate-950 mt-4">$0 <span className="text-sm font-normal text-slate-500">/ forever</span></p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700 border-t border-slate-200 pt-6">
              <li>Up to 3 active tailored resumes with live editor</li>
              <li>All 7 resume template categories with PDF download</li>
              <li>Transparent 6-category ATS score analyzer</li>
              <li>Job Finder filtering and Kanban application board</li>
            </ul>
            <Link
              to={primaryHref}
              className="mt-8 block text-center py-2.5 px-4 rounded-lg border border-slate-300 hover:bg-slate-50 text-sm font-semibold text-slate-900 transition-colors"
            >
              Start Free
            </Link>
          </div>

          <div className="border border-blue-700 rounded-2xl p-8 bg-slate-950 text-white">
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider">For Active Career Transitions</p>
            <h3 className="font-display text-2xl font-bold mt-2">Career Suite</h3>
            <p className="font-mono-tabular text-3xl font-bold mt-4">Included Free <span className="text-sm font-normal text-slate-400">/ no card required</span></p>
            <ul className="mt-6 space-y-3 text-sm text-slate-300 border-t border-slate-800 pt-6">
              <li>Unlimited saved resumes and one-click duplication</li>
              <li>AI summary writer and bullet-point rewriting</li>
              <li>PDF & DOCX upload parsing with job description matching</li>
              <li>Unlimited AI cover letters and scored mock interviews</li>
            </ul>
            <Link
              to={primaryHref}
              className="mt-8 block text-center py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-sm font-semibold text-white transition-colors"
            >
              Open Full Career Suite
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 mb-8">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="font-display font-semibold text-slate-950">{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-500 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed pr-8">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-display font-bold text-slate-950">Resumify AI</p>
            <p className="text-xs text-slate-500 mt-1">
              Build Your Future. One Resume at a Time.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600">
            <a href="#features" className="hover:text-slate-950">Features</a>
            <a href="#templates" className="hover:text-slate-950">Templates</a>
            <a href="#pricing" className="hover:text-slate-950">Plans</a>
            <Link to="/auth" className="hover:text-slate-950">Sign In</Link>
            <span className="text-slate-400">© 2026 Resumify AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
