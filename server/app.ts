import crypto from 'crypto';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import multer from 'multer';
import mammoth from 'mammoth';
import {
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  requireAuth,
  setSessionCookie,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import { computeTransparentAtsScore, resumeToPlainText } from './ats.ts';
import { dbStore, getMongoDb, getStorageBackend, sanitizeUser, type StoredUserRecord } from './db.ts';
import {
  computeJobMatchPercentage,
  enrichAtsAnalysisWithAI,
  evaluateInterviewAnswerWithAI,
  generateCoverLetterWithAI,
  generateInterviewQuestionsWithAI,
  generateSummaryWithAI,
  improveBulletsWithAI,
} from './gemini.ts';
import { createStarterWorkspace, RESUME_TEMPLATES, SAMPLE_JOBS } from './seed.ts';
import type {
  CoverLetterDocument,
  InterviewSessionRecord,
  JobApplicationRecord,
  ResumeDocument,
} from '../src/types/career.ts';

dotenv.config();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

async function extractPdfText(buffer: Buffer): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    disableFontFace: true,
  });
  const doc = await loadingTask.promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    pages.push(strings.join(' '));
  }
  return pages.join('\n').trim();
}

function asString(value: unknown, maxLen = 4000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function seedUserWorkspaceIfNew(userId: string, fullName: string, email: string): Promise<void> {
  const starter = createStarterWorkspace(userId, fullName, email);
  await dbStore.updateUser(userId, starter.profilePatch);
  for (const r of starter.resumes) await dbStore.upsertResume(r);
  for (const cl of starter.coverLetters) await dbStore.upsertCoverLetter(cl);
  for (const app of starter.applications) await dbStore.upsertApplication(app);
  for (const intSession of starter.interviews) await dbStore.upsertInterview(intSession);
  await dbStore.setSavedJobs(userId, starter.savedJobIds);
  for (const act of starter.activities) await dbStore.addActivity(act);
}

const wrap =
  (fn: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as AuthenticatedRequest, res, next)).catch(next);
  };

let cachedApp: express.Express | null = null;

export async function createApiApp(): Promise<express.Express> {
  if (cachedApp) return cachedApp;
  await getMongoDb();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      backend: getStorageBackend(),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/templates', (_req: Request, res: Response) => {
    res.json({ templates: RESUME_TEMPLATES });
  });

  // Auth routes
  app.post(
    '/api/auth/register',
    wrap(async (req: Request, res: Response) => {
      const email = asString(req.body?.email, 200).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const fullName = asString(req.body?.fullName, 120);

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (!fullName || fullName.length < 2) {
        res.status(400).json({ error: 'Please enter your full name.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters long.' });
        return;
      }

      const existing = await dbStore.findUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const { hash, salt } = hashPassword(password);
      const id = crypto.randomUUID();
      const now = new Date().toISOString();

      const newUser: StoredUserRecord = {
        id,
        email,
        fullName,
        headline: 'Career Builder on Resumify AI',
        skills: [],
        education: [],
        experience: [],
        preferredRoles: [],
        preferredLocation: 'Remote / Hybrid',
        theme: 'light',
        notifications: {
          applicationReminders: true,
          weeklyJobDigest: true,
          atsTips: true,
        },
        createdAt: now,
        passwordHash: hash,
        passwordSalt: salt,
      };

      await dbStore.insertUser(newUser);
      await seedUserWorkspaceIfNew(id, fullName, email);

      const fresh = (await dbStore.findUserById(id)) || newUser;
      const token = createSessionToken(id, email);
      setSessionCookie(req, res, token);
      res.status(201).json({ user: sanitizeUser(fresh), token });
    })
  );

  app.post(
    '/api/auth/login',
    wrap(async (req: Request, res: Response) => {
      const email = asString(req.body?.email, 200).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const user = await dbStore.findUserByEmail(email);
      if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = createSessionToken(user.id, user.email);
      setSessionCookie(req, res, token);
      res.json({ user: sanitizeUser(user), token });
    })
  );

  app.post(
    '/api/auth/demo',
    wrap(async (req: Request, res: Response) => {
      const demoEmail = 'maya.lin@resumify.ai';
      let user = await dbStore.findUserByEmail(demoEmail);

      if (!user) {
        const id = 'demo-maya-lin';
        const { hash, salt } = hashPassword(crypto.randomBytes(24).toString('hex'));
        const newUser: StoredUserRecord = {
          id,
          email: demoEmail,
          fullName: 'Maya Lin',
          headline: 'Senior Frontend & Design Systems Engineer',
          avatarUrl: '/src/assets/images/avatar_testimonial_maya_1796403538349.jpg',
          skills: [],
          education: [],
          experience: [],
          preferredRoles: ['Senior Frontend Engineer', 'Design Systems Engineer'],
          preferredLocation: 'San Francisco, CA',
          theme: 'light',
          notifications: {
            applicationReminders: true,
            weeklyJobDigest: true,
            atsTips: true,
          },
          createdAt: new Date().toISOString(),
          passwordHash: hash,
          passwordSalt: salt,
        };
        await dbStore.insertUser(newUser);
        await seedUserWorkspaceIfNew(id, 'Maya Lin', demoEmail);
        user = (await dbStore.findUserById(id)) || newUser;
      }

      const token = createSessionToken(user.id, user.email);
      setSessionCookie(req, res, token);
      res.json({ user: sanitizeUser(user), token });
    })
  );

  app.post(
    '/api/auth/forgot-password',
    wrap(async (req: Request, res: Response) => {
      const email = asString(req.body?.email, 200).toLowerCase();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Enter a valid email address.' });
        return;
      }
      const user = await dbStore.findUserByEmail(email);
      if (!user) {
        res.json({
          message: 'If an account matches that email, a 6-digit verification code has been generated.',
        });
        return;
      }
      const code = String(crypto.randomInt(100000, 999999));
      const { hash } = hashPassword(code, user.passwordSalt);
      await dbStore.updateUser(user.id, {
        resetCodeHash: hash,
        resetCodeExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      });
      res.json({
        message: 'Verification code generated. Use it within 15 minutes to reset your password.',
        previewResetCode: code,
      });
    })
  );

  app.post(
    '/api/auth/reset-password',
    wrap(async (req: Request, res: Response) => {
      const email = asString(req.body?.email, 200).toLowerCase();
      const code = asString(req.body?.code, 12);
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

      if (!email || !code || newPassword.length < 8) {
        res.status(400).json({ error: 'Valid email, verification code, and 8+ character password are required.' });
        return;
      }
      const user = await dbStore.findUserByEmail(email);
      if (!user || !user.resetCodeHash || !user.resetCodeExpiresAt) {
        res.status(400).json({ error: 'Invalid or expired reset code.' });
        return;
      }
      if (new Date(user.resetCodeExpiresAt).getTime() < Date.now()) {
        res.status(400).json({ error: 'Reset code has expired. Request a new code.' });
        return;
      }
      if (!verifyPassword(code, user.resetCodeHash, user.passwordSalt)) {
        res.status(400).json({ error: 'Incorrect verification code.' });
        return;
      }
      const { hash, salt } = hashPassword(newPassword);
      await dbStore.updateUser(user.id, {
        passwordHash: hash,
        passwordSalt: salt,
        resetCodeHash: undefined,
        resetCodeExpiresAt: undefined,
      });
      res.json({ message: 'Password updated successfully. You can now sign in.' });
    })
  );

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get(
    '/api/auth/me',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const user = await dbStore.findUserById(req.authUser!.id);
      if (!user) {
        res.status(404).json({ error: 'User profile not found.' });
        return;
      }
      res.json({ user: sanitizeUser(user) });
    })
  );

  // Profile updates
  app.put(
    '/api/profile',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const body = req.body || {};
      const patch: Partial<StoredUserRecord> = {};

      if (typeof body.fullName === 'string' && body.fullName.trim().length >= 2) {
        patch.fullName = body.fullName.trim().slice(0, 120);
      }
      if (typeof body.headline === 'string') patch.headline = body.headline.trim().slice(0, 180);
      if (typeof body.phone === 'string') patch.phone = body.phone.trim().slice(0, 40);
      if (typeof body.location === 'string') patch.location = body.location.trim().slice(0, 120);
      if (typeof body.website === 'string') patch.website = body.website.trim().slice(0, 200);
      if (typeof body.linkedin === 'string') patch.linkedin = body.linkedin.trim().slice(0, 200);
      if (typeof body.github === 'string') patch.github = body.github.trim().slice(0, 200);
      if (typeof body.avatarUrl === 'string' && (body.avatarUrl.startsWith('/') || body.avatarUrl.startsWith('https://'))) {
        patch.avatarUrl = body.avatarUrl.slice(0, 400);
      }
      if (Array.isArray(body.skills)) {
        patch.skills = body.skills.filter((s: unknown) => typeof s === 'string').slice(0, 60);
      }
      if (Array.isArray(body.education)) patch.education = body.education.slice(0, 15);
      if (Array.isArray(body.experience)) patch.experience = body.experience.slice(0, 20);
      if (Array.isArray(body.preferredRoles)) {
        patch.preferredRoles = body.preferredRoles.filter((r: unknown) => typeof r === 'string').slice(0, 20);
      }
      if (typeof body.preferredLocation === 'string') {
        patch.preferredLocation = body.preferredLocation.trim().slice(0, 120);
      }
      if (body.theme === 'light' || body.theme === 'dark') {
        patch.theme = body.theme;
      }
      if (body.notifications && typeof body.notifications === 'object') {
        patch.notifications = {
          applicationReminders: Boolean(body.notifications.applicationReminders),
          weeklyJobDigest: Boolean(body.notifications.weeklyJobDigest),
          atsTips: Boolean(body.notifications.atsTips),
        };
      }

      const updated = await dbStore.updateUser(userId, patch);
      if (!updated) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      res.json({ user: sanitizeUser(updated) });
    })
  );

  // Dashboard summary
  app.get(
    '/api/dashboard',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const [user, resumes, savedJobIds, applications, interviews, coverLetters, activities] = await Promise.all([
        dbStore.findUserById(userId),
        dbStore.getResumes(userId),
        dbStore.getSavedJobIds(userId),
        dbStore.getApplications(userId),
        dbStore.getInterviews(userId),
        dbStore.getCoverLetters(userId),
        dbStore.getActivities(userId),
      ]);

      const primaryResume = resumes[0];
      let completionPct = 20;
      if (primaryResume) {
        const checks = [
          Boolean(primaryResume.personalInfo.fullName && primaryResume.personalInfo.email),
          Boolean(primaryResume.summary.trim().length >= 30),
          primaryResume.experience.length > 0,
          primaryResume.education.length > 0,
          primaryResume.technicalSkills.length >= 4,
          primaryResume.projects.length > 0 || primaryResume.certifications.length > 0,
        ];
        completionPct = Math.round((checks.filter(Boolean).length / checks.length) * 100);
      }

      const recommendedJobs = SAMPLE_JOBS.map((job) => ({
        ...job,
        ...computeJobMatchPercentage(job, user?.skills || [], primaryResume),
      }))
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 4);

      res.json({
        stats: {
          totalResumes: resumes.length,
          latestAtsScore: primaryResume?.atsScore || 0,
          savedJobsCount: savedJobIds.length,
          applicationsCount: applications.length,
          interviewSessionsCount: interviews.length,
          coverLettersCount: coverLetters.length,
          resumeCompletionPct: completionPct,
        },
        activities,
        recommendedJobs,
        applications,
        resumes,
        interviews,
      });
    })
  );

  // Resumes CRUD
  app.get(
    '/api/resumes',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const resumes = await dbStore.getResumes(req.authUser!.id);
      res.json({ resumes });
    })
  );

  app.post(
    '/api/resumes',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const body = req.body as Partial<ResumeDocument>;
      const now = new Date().toISOString();
      const id = body.id && typeof body.id === 'string' ? body.id : `res-${crypto.randomUUID().slice(0, 8)}`;

      const resume: ResumeDocument = {
        id,
        userId,
        title: asString(body.title, 120) || 'Untitled Resume',
        templateId: asString(body.templateId, 60) || 'modern-horizon',
        accentColor: asString(body.accentColor, 20) || '#1E40AF',
        fontFamily: body.fontFamily || 'Plus Jakarta Sans',
        sectionOrder:
          Array.isArray(body.sectionOrder) && body.sectionOrder.length
            ? body.sectionOrder
            : ['summary', 'experience', 'technicalSkills', 'projects', 'education', 'certifications', 'softSkills', 'languages', 'achievements'],
        personalInfo: body.personalInfo || {
          fullName: '',
          headline: '',
          email: '',
          phone: '',
          location: '',
          website: '',
          linkedin: '',
          github: '',
        },
        summary: asString(body.summary, 2500),
        education: Array.isArray(body.education) ? body.education : [],
        experience: Array.isArray(body.experience) ? body.experience : [],
        technicalSkills: Array.isArray(body.technicalSkills) ? body.technicalSkills : [],
        softSkills: Array.isArray(body.softSkills) ? body.softSkills : [],
        projects: Array.isArray(body.projects) ? body.projects : [],
        certifications: Array.isArray(body.certifications) ? body.certifications : [],
        languages: Array.isArray(body.languages) ? body.languages : [],
        achievements: Array.isArray(body.achievements) ? body.achievements : [],
        atsScore: 0,
        createdAt: body.createdAt || now,
        updatedAt: now,
      };

      const ats = computeTransparentAtsScore(resumeToPlainText(resume), '', resume);
      resume.atsScore = ats.overallScore;

      await dbStore.upsertResume(resume);
      await dbStore.addActivity({
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        type: 'resume',
        title: `Saved "${resume.title}"`,
        detail: `ATS score calculated at ${resume.atsScore}/100`,
        timestamp: now,
      });

      res.status(201).json({ resume });
    })
  );

  app.put(
    '/api/resumes/:id',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const id = req.params.id;
      const existingList = await dbStore.getResumes(userId);
      const existing = existingList.find((r) => r.id === id);
      if (!existing) {
        res.status(404).json({ error: 'Resume not found.' });
        return;
      }

      const body = req.body as Partial<ResumeDocument>;
      const now = new Date().toISOString();
      const updated: ResumeDocument = {
        ...existing,
        ...body,
        id: existing.id,
        userId,
        updatedAt: now,
      };

      const ats = computeTransparentAtsScore(resumeToPlainText(updated), '', updated);
      updated.atsScore = ats.overallScore;
      await dbStore.upsertResume(updated);
      res.json({ resume: updated });
    })
  );

  app.post(
    '/api/resumes/:id/duplicate',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const existingList = await dbStore.getResumes(userId);
      const source = existingList.find((r) => r.id === req.params.id);
      if (!source) {
        res.status(404).json({ error: 'Resume not found.' });
        return;
      }
      const now = new Date().toISOString();
      const copy: ResumeDocument = {
        ...structuredClone(source),
        id: `res-${crypto.randomUUID().slice(0, 8)}`,
        title: `${source.title} (Copy)`,
        createdAt: now,
        updatedAt: now,
      };
      await dbStore.upsertResume(copy);
      res.status(201).json({ resume: copy });
    })
  );

  app.delete(
    '/api/resumes/:id',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const deleted = await dbStore.deleteResume(req.authUser!.id, req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Resume not found.' });
        return;
      }
      res.json({ ok: true });
    })
  );

  // AI Resume helpers
  app.post(
    '/api/ai/resume-summary',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const result = await generateSummaryWithAI({
        fullName: asString(req.body?.fullName, 120),
        headline: asString(req.body?.headline, 180),
        skills: Array.isArray(req.body?.skills) ? req.body.skills : [],
        experience: Array.isArray(req.body?.experience) ? req.body.experience : [],
      });
      res.json(result);
    })
  );

  app.post(
    '/api/ai/improve-bullets',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const result = await improveBulletsWithAI({
        role: asString(req.body?.role, 120),
        company: asString(req.body?.company, 120),
        bullets: Array.isArray(req.body?.bullets) ? req.body.bullets : [],
      });
      res.json(result);
    })
  );

  // AI Resume Analyzer
  app.post(
    '/api/analyzer/analyze',
    requireAuth,
    upload.single('file'),
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      let resumeText = asString(req.body?.resumeText, 25000);
      const jobDescription = asString(req.body?.jobDescription, 8000);
      const resumeId = asString(req.body?.resumeId, 80);
      let structuredResume: ResumeDocument | undefined;

      if (req.file) {
        const ext = path.extname(req.file.originalname).toLowerCase();
        try {
          if (ext === '.pdf') {
            resumeText = await extractPdfText(req.file.buffer);
          } else if (ext === '.docx') {
            const docRes = await mammoth.extractRawText({ buffer: req.file.buffer });
            resumeText = docRes.value.trim();
          } else if (ext === '.txt') {
            resumeText = req.file.buffer.toString('utf8').trim();
          } else {
            res.status(400).json({ error: 'Unsupported file format. Upload PDF, DOCX, or TXT.' });
            return;
          }
        } catch (err) {
          res.status(400).json({
            error: `Could not extract text from ${req.file.originalname}: ${(err as Error).message}`,
          });
          return;
        }
      } else if (resumeId) {
        const list = await dbStore.getResumes(userId);
        structuredResume = list.find((r) => r.id === resumeId);
        if (structuredResume) {
          resumeText = resumeToPlainText(structuredResume);
        }
      }

      if (!resumeText || resumeText.length < 40) {
        res.status(400).json({
          error: 'Please upload a readable PDF/DOCX file, select a saved resume, or paste at least 40 characters of resume text.',
        });
        return;
      }

      const baseResult = computeTransparentAtsScore(resumeText, jobDescription, structuredResume);
      const aiEnriched = await enrichAtsAnalysisWithAI({
        resumeText,
        jobDescription,
        baseRecommendations: baseResult.recommendations,
      });

      const mergedKeywords = Array.from(
        new Set([...baseResult.suggestedKeywords, ...aiEnriched.suggestedKeywords])
      ).slice(0, 10);

      const finalResult = {
        ...baseResult,
        recommendations: aiEnriched.recommendations,
        suggestedKeywords: mergedKeywords,
        aiEnhanced: aiEnriched.aiEnhanced,
      };

      await dbStore.addActivity({
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        type: 'analyzer',
        title: `Analyzed resume (${finalResult.overallScore}/100 ATS)`,
        detail: jobDescription ? 'Evaluated against target job description' : 'General ATS readiness scan',
        timestamp: new Date().toISOString(),
      });

      res.json({ analysis: finalResult });
    })
  );

  // Cover Letters
  app.get(
    '/api/cover-letters',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const coverLetters = await dbStore.getCoverLetters(req.authUser!.id);
      res.json({ coverLetters });
    })
  );

  app.post(
    '/api/cover-letters/generate',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const jobTitle = asString(req.body?.jobTitle, 140);
      const companyName = asString(req.body?.companyName, 140);
      const jobDescription = asString(req.body?.jobDescription, 6000);
      const tone = req.body?.tone || 'Professional';

      if (!jobTitle || !companyName) {
        res.status(400).json({ error: 'Job title and company name are required.' });
        return;
      }

      const [user, resumes] = await Promise.all([
        dbStore.findUserById(userId),
        dbStore.getResumes(userId),
      ]);
      const primaryResume = resumes[0];
      const recentExp = primaryResume?.experience?.[0]
        ? `${primaryResume.experience[0].role} at ${primaryResume.experience[0].company}: ${primaryResume.experience[0].bullets.slice(0, 2).join(' ')}`
        : '';

      const generated = await generateCoverLetterWithAI({
        candidateName: primaryResume?.personalInfo.fullName || user?.fullName || 'Candidate',
        candidateHeadline: primaryResume?.personalInfo.headline || user?.headline || '',
        candidateSkills: primaryResume?.technicalSkills || user?.skills || [],
        recentExperience: recentExp,
        jobTitle,
        companyName,
        jobDescription,
        tone,
      });

      res.json(generated);
    })
  );

  app.post(
    '/api/cover-letters',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const now = new Date().toISOString();
      const letter: CoverLetterDocument = {
        id: asString(req.body?.id, 80) || `cl-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        jobTitle: asString(req.body?.jobTitle, 140),
        companyName: asString(req.body?.companyName, 140),
        jobDescription: asString(req.body?.jobDescription, 6000),
        tone: req.body?.tone || 'Professional',
        content: asString(req.body?.content, 10000),
        createdAt: req.body?.createdAt || now,
        updatedAt: now,
      };

      if (!letter.jobTitle || !letter.companyName || !letter.content) {
        res.status(400).json({ error: 'Job title, company name, and letter content are required.' });
        return;
      }

      await dbStore.upsertCoverLetter(letter);
      await dbStore.addActivity({
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        type: 'cover_letter',
        title: `Saved cover letter for ${letter.companyName}`,
        detail: letter.jobTitle,
        timestamp: now,
      });
      res.status(201).json({ coverLetter: letter });
    })
  );

  app.delete(
    '/api/cover-letters/:id',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const deleted = await dbStore.deleteCoverLetter(req.authUser!.id, req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Cover letter not found.' });
        return;
      }
      res.json({ ok: true });
    })
  );

  // Smart Job Finder
  app.get(
    '/api/jobs',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const [user, resumes, savedJobIds] = await Promise.all([
        dbStore.findUserById(userId),
        dbStore.getResumes(userId),
        dbStore.getSavedJobIds(userId),
      ]);
      const primaryResume = resumes[0];
      const jobs = SAMPLE_JOBS.map((job) => ({
        ...job,
        ...computeJobMatchPercentage(job, user?.skills || [], primaryResume),
        saved: savedJobIds.includes(job.id),
      }));
      res.json({ jobs, savedJobIds });
    })
  );

  app.post(
    '/api/jobs/:id/toggle-save',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const jobId = req.params.id;
      const job = SAMPLE_JOBS.find((j) => j.id === jobId);
      if (!job) {
        res.status(404).json({ error: 'Job listing not found.' });
        return;
      }
      const savedJobIds = await dbStore.toggleSavedJob(userId, jobId);
      const isSaved = savedJobIds.includes(jobId);
      if (isSaved) {
        await dbStore.addActivity({
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          userId,
          type: 'job',
          title: `Saved ${job.title}`,
          detail: `${job.company} · ${job.location}`,
          timestamp: new Date().toISOString(),
        });
      }
      res.json({ savedJobIds, saved: isSaved });
    })
  );

  // Job Applications Tracker
  app.get(
    '/api/applications',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const applications = await dbStore.getApplications(req.authUser!.id);
      res.json({ applications });
    })
  );

  app.post(
    '/api/applications',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const now = new Date().toISOString();
      const company = asString(req.body?.company, 140);
      const position = asString(req.body?.position, 140);
      if (!company || !position) {
        res.status(400).json({ error: 'Company and position are required.' });
        return;
      }
      const record: JobApplicationRecord = {
        id: asString(req.body?.id, 80) || `app-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        company,
        position,
        appliedDate: asString(req.body?.appliedDate, 40) || now.slice(0, 10),
        source: asString(req.body?.source, 100) || 'Company Career Page',
        status: req.body?.status || 'Applied',
        interviewDate: asString(req.body?.interviewDate, 40) || undefined,
        salary: asString(req.body?.salary, 80) || undefined,
        notes: asString(req.body?.notes, 2000),
        updatedAt: now,
      };
      await dbStore.upsertApplication(record);
      await dbStore.addActivity({
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        type: 'application',
        title: `${record.status}: ${record.position}`,
        detail: `${record.company} · ${record.source}`,
        timestamp: now,
      });
      res.status(201).json({ application: record });
    })
  );

  app.put(
    '/api/applications/:id',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const list = await dbStore.getApplications(userId);
      const existing = list.find((a) => a.id === req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Application not found.' });
        return;
      }
      const updated: JobApplicationRecord = {
        ...existing,
        ...req.body,
        id: existing.id,
        userId,
        updatedAt: new Date().toISOString(),
      };
      await dbStore.upsertApplication(updated);
      res.json({ application: updated });
    })
  );

  app.delete(
    '/api/applications/:id',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const deleted = await dbStore.deleteApplication(req.authUser!.id, req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Application not found.' });
        return;
      }
      res.json({ ok: true });
    })
  );

  // Interview Preparation
  app.get(
    '/api/interviews',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const sessions = await dbStore.getInterviews(req.authUser!.id);
      res.json({ sessions });
    })
  );

  app.post(
    '/api/interviews/start',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const role = asString(req.body?.role, 120) || 'Software Engineer';
      const difficulty = req.body?.difficulty || 'Mid-Level';
      const focus = req.body?.focus || 'Mixed';

      const generated = await generateInterviewQuestionsWithAI({ role, difficulty, focus });
      const now = new Date().toISOString();
      const session: InterviewSessionRecord = {
        id: `int-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        role,
        difficulty,
        focus,
        questions: generated.questions,
        overallScore: 0,
        createdAt: now,
        updatedAt: now,
      };
      await dbStore.upsertInterview(session);
      res.status(201).json({ session, aiGenerated: generated.aiGenerated });
    })
  );

  app.post(
    '/api/interviews/:id/evaluate',
    requireAuth,
    wrap(async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.authUser!.id;
      const sessions = await dbStore.getInterviews(userId);
      const session = sessions.find((s) => s.id === req.params.id);
      if (!session) {
        res.status(404).json({ error: 'Interview session not found.' });
        return;
      }
      const questionId = asString(req.body?.questionId, 80);
      const answer = asString(req.body?.answer, 5000);
      const qIdx = session.questions.findIndex((q) => q.id === questionId);
      if (qIdx === -1) {
        res.status(404).json({ error: 'Question not found.' });
        return;
      }
      if (!answer || answer.length < 10) {
        res.status(400).json({ error: 'Please write at least 10 characters for your answer.' });
        return;
      }

      const evaluation = await evaluateInterviewAnswerWithAI({
        role: session.role,
        difficulty: session.difficulty,
        question: session.questions[qIdx].question,
        answer,
      });

      session.questions[qIdx] = {
        ...session.questions[qIdx],
        answer,
        feedback: evaluation.feedback,
        improvements: evaluation.improvements,
        score: evaluation.score,
      };

      const scored = session.questions.filter((q) => typeof q.score === 'number');
      session.overallScore = scored.length
        ? Math.round(scored.reduce((acc, q) => acc + (q.score || 0), 0) / scored.length)
        : 0;
      session.updatedAt = new Date().toISOString();

      await dbStore.upsertInterview(session);
      await dbStore.addActivity({
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        type: 'interview',
        title: `Practiced ${session.role} interview`,
        detail: `Question scored ${evaluation.score}/100 · Session average ${session.overallScore}/100`,
        timestamp: session.updatedAt,
      });

      res.json({ session, evaluation });
    })
  );

  // Centralized error handler so database/AI errors return structured JSON
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('API Error:', err.message);
    res.status(500).json({ error: 'Server request failed. Please try again.' });
  });

  cachedApp = app;
  return app;
}
