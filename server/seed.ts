import type {
  CareerActivityRecord,
  CoverLetterDocument,
  InterviewSessionRecord,
  JobApplicationRecord,
  JobListing,
  ResumeDocument,
  ResumeTemplateMeta,
  UserPublicProfile,
} from '../src/types/career.ts';

export const RESUME_TEMPLATES: ResumeTemplateMeta[] = [
  {
    id: 'modern-horizon',
    name: 'Horizon Royal',
    category: 'Modern',
    description: 'Clean two-zone header with crisp navy typography and balanced whitespace.',
    defaultColor: '#1E40AF',
    defaultFont: 'Plus Jakarta Sans',
    layout: 'single',
  },
  {
    id: 'minimal-swiss',
    name: 'Swiss Grid',
    category: 'Minimal',
    description: 'Editorial hairline dividers and restrained monochrome hierarchy.',
    defaultColor: '#0F172A',
    defaultFont: 'DM Sans',
    layout: 'editorial',
  },
  {
    id: 'corporate-ledger',
    name: 'Executive Ledger',
    category: 'Corporate',
    description: 'Traditional structured hierarchy built for finance, consulting, and operations.',
    defaultColor: '#1E3A8A',
    defaultFont: 'Georgia',
    layout: 'single',
  },
  {
    id: 'creative-studio',
    name: 'Atelier Split',
    category: 'Creative',
    description: 'Asymmetric sidebar layout highlighting portfolio work and core craft.',
    defaultColor: '#6D28D9',
    defaultFont: 'Plus Jakarta Sans',
    layout: 'sidebar',
  },
  {
    id: 'technical-stack',
    name: 'Systems Mono',
    category: 'Technical',
    description: 'High-scannability engineering layout prioritizing systems, stack, and metrics.',
    defaultColor: '#0284C7',
    defaultFont: 'JetBrains Mono',
    layout: 'split',
  },
  {
    id: 'student-launchpad',
    name: 'Campus Launchpad',
    category: 'Student',
    description: 'Education-forward structure showcasing projects, coursework, and internships.',
    defaultColor: '#2563EB',
    defaultFont: 'DM Sans',
    layout: 'single',
  },
  {
    id: 'executive-board',
    name: 'Boardroom Brief',
    category: 'Executive',
    description: 'Commanding leadership layout emphasizing P&L scale, strategy, and governance.',
    defaultColor: '#0B162C',
    defaultFont: 'Georgia',
    layout: 'editorial',
  },
];

export const SAMPLE_JOBS: JobListing[] = [
  {
    id: 'job-stripe-fe',
    title: 'Senior Frontend Engineer, Design Systems',
    company: 'Northstar Payments',
    location: 'San Francisco, CA',
    workplaceType: 'Hybrid',
    experienceLevel: 'Senior',
    category: 'Engineering',
    salaryMin: 175000,
    salaryMax: 215000,
    salaryDisplay: '$175k – $215k',
    description:
      'Build accessible, high-precision financial UI components in React and TypeScript used across global merchant dashboards.',
    requirements: ['React', 'TypeScript', 'Tailwind CSS', 'Accessibility', 'Design Systems', 'Testing'],
    responsibilities: [
      'Architect reusable UI primitives with strict keyboard and screen-reader support',
      'Partner with product designers to ship zero-latency data tables and chart components',
      'Mentor engineers on frontend performance profiling and bundle optimization',
    ],
    postedAt: '2026-12-02',
    applyUrl: 'https://example.com/careers/northstar-frontend',
  },
  {
    id: 'job-linear-pm',
    title: 'Product Manager, AI Workflows',
    company: 'Veridian Cloud',
    location: 'New York, NY',
    workplaceType: 'Remote',
    experienceLevel: 'Mid',
    category: 'Product',
    salaryMin: 150000,
    salaryMax: 185000,
    salaryDisplay: '$150k – $185k',
    description:
      'Lead roadmap execution for intelligent workflow automation, evaluating LLM quality metrics and enterprise adoption.',
    requirements: ['Product Strategy', 'SQL', 'Analytics', 'A/B Testing', 'API', 'Stakeholder'],
    responsibilities: [
      'Define KPIs and evaluation rubrics for AI-assisted drafting features',
      'Conduct customer discovery interviews across 40+ enterprise accounts',
      'Coordinate engineering and design sprints from prototype to general availability',
    ],
    postedAt: '2026-12-01',
    applyUrl: 'https://example.com/careers/veridian-pm',
  },
  {
    id: 'job-figma-pd',
    title: 'Staff Product Designer',
    company: 'CanvasWorks',
    location: 'Seattle, WA',
    workplaceType: 'Hybrid',
    experienceLevel: 'Lead',
    category: 'Design',
    salaryMin: 180000,
    salaryMax: 225000,
    salaryDisplay: '$180k – $225k',
    description:
      'Shape multi-player editing workflows, typography systems, and responsive enterprise tools for creative teams.',
    requirements: ['Figma', 'Design Systems', 'Prototyping', 'User Research', 'Typography', 'Collaboration'],
    responsibilities: [
      'Establish visual language and interaction standards across core product surfaces',
      'Run usability testing and synthesize qualitative research into shipping roadmaps',
      'Collaborate directly with frontend engineers on motion curves and accessibility',
    ],
    postedAt: '2026-11-30',
    applyUrl: 'https://example.com/careers/canvasworks-design',
  },
  {
    id: 'job-databricks-fs',
    title: 'Full-Stack Software Engineer',
    company: 'Atlas Telemetry',
    location: 'Austin, TX',
    workplaceType: 'Remote',
    experienceLevel: 'Mid',
    category: 'Engineering',
    salaryMin: 145000,
    salaryMax: 175000,
    salaryDisplay: '$145k – $175k',
    description:
      'Develop Node.js microservices, MongoDB aggregations, and React analytics dashboards for real-time observability.',
    requirements: ['TypeScript', 'React', 'Node.js', 'MongoDB', 'Express', 'REST API'],
    responsibilities: [
      'Design low-latency REST endpoints and resilient database indexing strategies',
      'Build interactive analytics views with Recharts and responsive layouts',
      'Maintain automated integration suites and CI/CD deployment pipelines',
    ],
    postedAt: '2026-11-29',
    applyUrl: 'https://example.com/careers/atlas-fullstack',
  },
  {
    id: 'job-meridian-da',
    title: 'Data & Analytics Engineer',
    company: 'Meridian HealthTech',
    location: 'Boston, MA',
    workplaceType: 'Onsite',
    experienceLevel: 'Mid',
    category: 'Data',
    salaryMin: 135000,
    salaryMax: 162000,
    salaryDisplay: '$135k – $162k',
    description:
      'Transform clinical operations datasets into clean predictive models and executive reporting pipelines.',
    requirements: ['Python', 'SQL', 'Analytics', 'ETL', 'Data Modeling', 'Dashboards'],
    responsibilities: [
      'Build documented dbt and SQL transformation models for operational reporting',
      'Partner with clinical leads to track patient throughput and bottleneck metrics',
      'Automate anomaly alerts and weekly executive scorecards',
    ],
    postedAt: '2026-11-28',
    applyUrl: 'https://example.com/careers/meridian-data',
  },
  {
    id: 'job-aurora-grad',
    title: 'Junior Software Developer (New Grad)',
    company: 'Aurora Fintech',
    location: 'Chicago, IL',
    workplaceType: 'Hybrid',
    experienceLevel: 'Entry',
    category: 'Engineering',
    salaryMin: 95000,
    salaryMax: 118000,
    salaryDisplay: '$95k – $118k',
    description:
      'Join our rotational engineering cohort building customer onboarding APIs, React portals, and automated QA.',
    requirements: ['JavaScript', 'React', 'Git', 'SQL', 'Problem Solving', 'API'],
    responsibilities: [
      'Ship well-tested features across frontend and backend services with senior mentorship',
      'Participate in code reviews, architecture walkthroughs, and sprint planning',
      'Improve internal developer documentation and unit test coverage',
    ],
    postedAt: '2026-11-27',
    applyUrl: 'https://example.com/careers/aurora-grad',
  },
  {
    id: 'job-harbor-mkt',
    title: 'Growth Marketing Lead',
    company: 'Harbor Logistics AI',
    location: 'Denver, CO',
    workplaceType: 'Remote',
    experienceLevel: 'Senior',
    category: 'Marketing',
    salaryMin: 130000,
    salaryMax: 160000,
    salaryDisplay: '$130k – $160k',
    description:
      'Own demand generation, B2B conversion funnels, and lifecycle analytics for supply-chain software.',
    requirements: ['B2B SaaS', 'Analytics', 'SEO', 'Lifecycle', 'Conversion', 'Copywriting'],
    responsibilities: [
      'Optimize landing page conversion rates and paid acquisition attribution',
      'Launch customer case studies and ROI calculators with product marketing',
      'Manage quarterly pipeline forecasts alongside revenue operations',
    ],
    postedAt: '2026-11-25',
    applyUrl: 'https://example.com/careers/harbor-growth',
  },
  {
    id: 'job-cobalt-ops',
    title: 'Technical Program Manager',
    company: 'Cobalt Infrastructure',
    location: 'San Jose, CA',
    workplaceType: 'Onsite',
    experienceLevel: 'Senior',
    category: 'Operations',
    salaryMin: 160000,
    salaryMax: 192000,
    salaryDisplay: '$160k – $192k',
    description:
      'Coordinate multi-quarter platform migrations, reliability milestones, and security compliance across engineering orgs.',
    requirements: ['Program Management', 'Agile', 'Cloud', 'Risk Management', 'Stakeholder', 'CI/CD'],
    responsibilities: [
      'Drive cross-team dependency tracking and executive milestone reviews',
      'Standardize incident postmortems and operational readiness checklists',
      'Facilitate quarterly capacity planning across six platform squads',
    ],
    postedAt: '2026-11-24',
    applyUrl: 'https://example.com/careers/cobalt-tpm',
  },
];

export function createStarterWorkspace(userId: string, fullName: string, email: string): {
  profilePatch: Partial<UserPublicProfile>;
  resumes: ResumeDocument[];
  coverLetters: CoverLetterDocument[];
  applications: JobApplicationRecord[];
  interviews: InterviewSessionRecord[];
  savedJobIds: string[];
  activities: CareerActivityRecord[];
} {
  const now = new Date().toISOString();
  const resumeId = `res-${userId.slice(0, 8)}-1`;

  const starterResume: ResumeDocument = {
    id: resumeId,
    userId,
    title: 'Senior Product & Frontend Resume',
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
      fullName,
      headline: 'Senior Frontend & Design Systems Engineer',
      email,
      phone: '+1 (415) 555-0194',
      location: 'San Francisco, CA',
      website: 'https://portfolio.example.com',
      linkedin: 'linkedin.com/in/profile',
      github: 'github.com/builder',
    },
    summary:
      'Product-focused software engineer with 6+ years building high-throughput React and TypeScript web applications. Specialized in accessible design systems, performance optimization, and collaborative developer tooling that drives measurable user retention.',
    education: [
      {
        id: 'edu-1',
        institution: 'University of California, Berkeley',
        degree: 'B.S.',
        field: 'Computer Science & Cognitive Science',
        startDate: '2016',
        endDate: '2020',
        gpa: '3.86 / 4.0',
        highlights: 'Regents Scholar · Undergraduate HCI Research Lab',
      },
    ],
    experience: [
      {
        id: 'exp-1',
        company: 'Lumina Cloud Systems',
        role: 'Senior Frontend Engineer',
        location: 'San Francisco, CA',
        startDate: 'Mar 2023',
        endDate: 'Present',
        current: true,
        bullets: [
          'Architected a shared React 19 + TypeScript component library adopted by 14 product teams, cutting UI delivery time by 38%.',
          'Reduced dashboard initial bundle payload by 44% through route-level code splitting and memoized chart rendering.',
          'Partnered with product management to launch real-time analytics workflows supporting 120k+ monthly active users.',
        ],
      },
      {
        id: 'exp-2',
        company: 'Kestrel Analytics',
        role: 'Frontend Software Engineer',
        location: 'Seattle, WA',
        startDate: 'Jul 2020',
        endDate: 'Feb 2023',
        current: false,
        bullets: [
          'Engineered interactive SQL query explorer and tabular dataset views with sub-50ms keyboard navigation.',
          'Automated end-to-end regression testing in CI/CD, lowering production UI incidents by 52% over 4 quarters.',
        ],
      },
    ],
    technicalSkills: [
      'React',
      'TypeScript',
      'Node.js',
      'Tailwind CSS',
      'REST APIs',
      'Design Systems',
      'MongoDB',
      'SQL',
      'Accessibility (WCAG AA)',
      'CI/CD',
    ],
    softSkills: ['Cross-Functional Leadership', 'Technical Mentorship', 'Product Discovery', 'Clear Writing'],
    projects: [
      {
        id: 'proj-1',
        name: 'A11y Contrast Inspector',
        role: 'Creator & Maintainer',
        url: 'https://github.com/example/a11y-inspector',
        techStack: ['TypeScript', 'Vite', 'WCAG 2.2'],
        description:
          'Open-source browser extension auditing dynamic CSS variables for WCAG AA contrast compliance across light and dark themes.',
      },
    ],
    certifications: [
      {
        id: 'cert-1',
        name: 'AWS Certified Developer – Associate',
        issuer: 'Amazon Web Services',
        date: '2024',
        credentialId: 'AWS-DEV-90412',
      },
    ],
    languages: [
      { id: 'lang-1', language: 'English', proficiency: 'Native' },
      { id: 'lang-2', language: 'Spanish', proficiency: 'Conversational' },
    ],
    achievements: [
      'Winner, Internal Engineering Craft Award for reducing onboarding drop-off by 27%',
      'Speaker at Bay Area Frontend Summit on accessible data visualizations (2025)',
    ],
    atsScore: 88,
    updatedAt: now,
    createdAt: now,
  };

  const starterCoverLetter: CoverLetterDocument = {
    id: `cl-${userId.slice(0, 8)}-1`,
    userId,
    jobTitle: 'Senior Frontend Engineer, Design Systems',
    companyName: 'Northstar Payments',
    jobDescription:
      'Build accessible, high-precision financial UI components in React and TypeScript used across global merchant dashboards.',
    tone: 'Confident',
    content: `Dear Hiring Team at Northstar Payments,\n\nI am excited to apply for the Senior Frontend Engineer, Design Systems role. Over the past six years building React and TypeScript interfaces, I have focused on turning complex financial and analytical workflows into clear, accessible product experiences.\n\nAt Lumina Cloud Systems, I led the architecture of a cross-team TypeScript component library adopted across 14 product squads, cutting new feature UI turnaround by 38% while maintaining strict WCAG AA keyboard and screen-reader standards. Previously at Kestrel Analytics, I optimized high-density data tables and lowered production UI defects by 52% through automated CI regression coverage.\n\nNorthstar Payments' commitment to craft and reliability in merchant tooling aligns directly with my engineering approach. I would welcome the opportunity to discuss how my background in design systems and frontend performance can contribute to your upcoming roadmap.\n\nSincerely,\n${fullName}`,
    createdAt: now,
    updatedAt: now,
  };

  const starterApplications: JobApplicationRecord[] = [
    {
      id: `app-${userId.slice(0, 8)}-1`,
      userId,
      company: 'Northstar Payments',
      position: 'Senior Frontend Engineer, Design Systems',
      appliedDate: '2026-12-01',
      source: 'Resumify Job Finder',
      status: 'Interview',
      interviewDate: '2026-12-09',
      salary: '$175k – $215k',
      notes: 'Completed recruiter screen; technical architecture round scheduled with staff UI lead.',
      updatedAt: now,
    },
    {
      id: `app-${userId.slice(0, 8)}-2`,
      userId,
      company: 'Atlas Telemetry',
      position: 'Full-Stack Software Engineer',
      appliedDate: '2026-11-28',
      source: 'Company Career Page',
      status: 'Under Review',
      salary: '$145k – $175k',
      notes: 'Submitted tailored resume emphasizing Node.js and MongoDB work.',
      updatedAt: now,
    },
    {
      id: `app-${userId.slice(0, 8)}-3`,
      userId,
      company: 'Veridian Cloud',
      position: 'Product Manager, AI Workflows',
      appliedDate: '2026-11-25',
      source: 'LinkedIn',
      status: 'Applied',
      salary: '$150k – $185k',
      notes: 'Included customized cover letter highlighting product discovery work.',
      updatedAt: now,
    },
    {
      id: `app-${userId.slice(0, 8)}-4`,
      userId,
      company: 'CanvasWorks',
      position: 'Staff Product Designer',
      appliedDate: '2026-12-03',
      source: 'Resumify Job Finder',
      status: 'Interested',
      salary: '$180k – $225k',
      notes: 'Reviewing portfolio case studies before submitting application.',
      updatedAt: now,
    },
  ];

  const starterInterview: InterviewSessionRecord = {
    id: `int-${userId.slice(0, 8)}-1`,
    userId,
    role: 'Senior Frontend Engineer',
    difficulty: 'Senior',
    focus: 'Mixed',
    overallScore: 86,
    questions: [
      {
        id: 'q-1',
        type: 'Technical',
        question:
          'How do you design a React component library so teams can customize appearance without sacrificing accessibility or upgrade safety?',
        answer:
          'I separate headless keyboard and ARIA state logic from styling tokens, enforce strict TypeScript prop contracts, and document safe composition slots rather than exposing arbitrary internal DOM hooks.',
        feedback:
          'Strong architectural framing covering headless separation, TypeScript safety, and accessible defaults. Mentioning semantic CSS custom properties and visual regression testing would make it complete.',
        improvements: [
          'Cite concrete metrics such as bundle size budget or adoption percentage across squads.',
          'Explain how breaking token changes are versioned or codemodded.',
        ],
        score: 88,
      },
      {
        id: 'q-2',
        type: 'Behavioral',
        question:
          'Describe a time you had to push back on a tight product deadline to protect code quality or user accessibility.',
        answer:
          'During a major analytics launch, I demonstrated with screen-reader testing that keyboard focus trapping was broken in the filter drawer, then proposed a 2-day scoped fix that shipped both on time and compliant.',
        feedback:
          'Clear STAR structure with constructive trade-off resolution and measurable user protection.',
        improvements: [
          'Quantify the downstream business impact or support ticket reduction after launch.',
        ],
        score: 84,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const activities: CareerActivityRecord[] = [
    {
      id: `act-${userId.slice(0, 8)}-1`,
      userId,
      type: 'application',
      title: 'Interview scheduled at Northstar Payments',
      detail: 'Senior Frontend Engineer, Design Systems · Dec 9, 2026',
      timestamp: now,
    },
    {
      id: `act-${userId.slice(0, 8)}-2`,
      userId,
      type: 'resume',
      title: 'Updated Senior Product & Frontend Resume',
      detail: 'ATS readiness verified at 88/100',
      timestamp: now,
    },
    {
      id: `act-${userId.slice(0, 8)}-3`,
      userId,
      type: 'interview',
      title: 'Completed Senior Frontend mock interview',
      detail: 'Scored 86/100 across Technical & Behavioral questions',
      timestamp: now,
    },
  ];

  return {
    profilePatch: {
      headline: 'Senior Frontend & Design Systems Engineer',
      avatarUrl: '/src/assets/images/avatar_testimonial_maya_1796403538349.jpg',
      skills: starterResume.technicalSkills,
      education: starterResume.education,
      experience: starterResume.experience,
      preferredRoles: ['Senior Frontend Engineer', 'Design Systems Engineer', 'Full-Stack Engineer'],
      preferredLocation: 'San Francisco, CA (Hybrid / Remote)',
    },
    resumes: [starterResume],
    coverLetters: [starterCoverLetter],
    applications: starterApplications,
    interviews: [starterInterview],
    savedJobIds: ['job-stripe-fe', 'job-databricks-fs'],
    activities,
  };
}
