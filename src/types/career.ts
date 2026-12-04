export type ThemePreference = 'light' | 'dark';

export interface NotificationPreferences {
  applicationReminders: boolean;
  weeklyJobDigest: boolean;
  atsTips: boolean;
}

export interface UserEducationItem {
  id: string;
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  gpa?: string;
  highlights?: string;
}

export interface UserExperienceItem {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface UserProjectItem {
  id: string;
  name: string;
  role: string;
  url?: string;
  techStack: string[];
  description: string;
}

export interface UserCertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialId?: string;
}

export interface UserLanguageItem {
  id: string;
  language: string;
  proficiency: 'Native' | 'Fluent' | 'Professional' | 'Conversational';
}

export interface UserPublicProfile {
  id: string;
  email: string;
  fullName: string;
  headline: string;
  phone?: string;
  location?: string;
  website?: string;
  linkedin?: string;
  github?: string;
  avatarUrl?: string;
  skills: string[];
  education: UserEducationItem[];
  experience: UserExperienceItem[];
  preferredRoles: string[];
  preferredLocation: string;
  theme: ThemePreference;
  notifications: NotificationPreferences;
  createdAt: string;
}

export type ResumeSectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'technicalSkills'
  | 'softSkills'
  | 'projects'
  | 'certifications'
  | 'languages'
  | 'achievements';

export type TemplateCategory =
  | 'Modern'
  | 'Minimal'
  | 'Corporate'
  | 'Creative'
  | 'Technical'
  | 'Student'
  | 'Executive';

export interface ResumeTemplateMeta {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  defaultColor: string;
  defaultFont: 'Plus Jakarta Sans' | 'DM Sans' | 'Georgia' | 'JetBrains Mono';
  layout: 'single' | 'split' | 'sidebar' | 'editorial';
}

export interface ResumePersonalInfo {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  github: string;
}

export interface ResumeDocument {
  id: string;
  userId: string;
  title: string;
  templateId: string;
  accentColor: string;
  fontFamily: 'Plus Jakarta Sans' | 'DM Sans' | 'Georgia' | 'JetBrains Mono';
  sectionOrder: ResumeSectionKey[];
  personalInfo: ResumePersonalInfo;
  summary: string;
  education: UserEducationItem[];
  experience: UserExperienceItem[];
  technicalSkills: string[];
  softSkills: string[];
  projects: UserProjectItem[];
  certifications: UserCertificationItem[];
  languages: UserLanguageItem[];
  achievements: string[];
  atsScore: number;
  updatedAt: string;
  createdAt: string;
}

export interface AtsCategoryBreakdown {
  category: 'Formatting' | 'Skills' | 'Experience' | 'Education' | 'Keywords' | 'Summary';
  score: number;
  weight: number;
  rationale: string;
}

export interface WeakVerbSuggestion {
  found: string;
  context: string;
  replacements: string[];
}

export interface AtsAnalysisResult {
  overallScore: number;
  wordCount: number;
  categories: AtsCategoryBreakdown[];
  missingSections: string[];
  weakVerbs: WeakVerbSuggestion[];
  formattingIssues: string[];
  matchedKeywords: string[];
  suggestedKeywords: string[];
  recommendations: string[];
  extractedTextPreview: string;
  aiEnhanced: boolean;
  analyzedAt: string;
}

export type CoverLetterTone = 'Professional' | 'Confident' | 'Enthusiastic' | 'Concise' | 'Executive';

export interface CoverLetterDocument {
  id: string;
  userId: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  tone: CoverLetterTone;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  workplaceType: 'Remote' | 'Hybrid' | 'Onsite';
  experienceLevel: 'Entry' | 'Mid' | 'Senior' | 'Lead';
  category: 'Engineering' | 'Product' | 'Design' | 'Data' | 'Marketing' | 'Operations';
  salaryMin: number;
  salaryMax: number;
  salaryDisplay: string;
  description: string;
  requirements: string[];
  responsibilities: string[];
  postedAt: string;
  applyUrl: string;
}

export type ApplicationStage =
  | 'Interested'
  | 'Applied'
  | 'Under Review'
  | 'Interview'
  | 'Offer'
  | 'Rejected';

export interface JobApplicationRecord {
  id: string;
  userId: string;
  company: string;
  position: string;
  appliedDate: string;
  source: string;
  status: ApplicationStage;
  interviewDate?: string;
  salary?: string;
  notes: string;
  updatedAt: string;
}

export type InterviewDifficulty = 'Junior' | 'Mid-Level' | 'Senior';
export type InterviewFocus = 'Mixed' | 'Technical' | 'Behavioral' | 'HR';

export interface InterviewQuestionItem {
  id: string;
  type: 'Technical' | 'Behavioral' | 'HR';
  question: string;
  answer: string;
  feedback?: string;
  improvements?: string[];
  score?: number;
}

export interface InterviewSessionRecord {
  id: string;
  userId: string;
  role: string;
  difficulty: InterviewDifficulty;
  focus: InterviewFocus;
  questions: InterviewQuestionItem[];
  overallScore: number;
  createdAt: string;
  updatedAt: string;
}

export interface CareerActivityRecord {
  id: string;
  userId: string;
  type: 'resume' | 'analyzer' | 'cover_letter' | 'application' | 'interview' | 'job';
  title: string;
  detail: string;
  timestamp: string;
}
