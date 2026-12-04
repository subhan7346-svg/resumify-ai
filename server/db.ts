import fs from 'fs';
import path from 'path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { MongoClient, type Collection, type Db } from 'mongodb';
import type {
  CareerActivityRecord,
  CoverLetterDocument,
  InterviewSessionRecord,
  JobApplicationRecord,
  ResumeDocument,
  UserPublicProfile,
} from '../src/types/career.ts';

export interface StoredUserRecord extends UserPublicProfile {
  passwordHash: string;
  passwordSalt: string;
  resetCodeHash?: string;
  resetCodeExpiresAt?: string;
}

export interface SavedJobRecord {
  userId: string;
  jobId: string;
  savedAt: string;
}

interface LocalDatabaseSchema {
  users: StoredUserRecord[];
  resumes: ResumeDocument[];
  coverLetters: CoverLetterDocument[];
  applications: JobApplicationRecord[];
  interviews: InterviewSessionRecord[];
  savedJobs: SavedJobRecord[];
  activities: CareerActivityRecord[];
}

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'resumify-data')
  : path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'resumify-db.json');

let supabaseClient: SupabaseClient | null = null;
let mongoClient: MongoClient | null = null;
let mongoDb: Db | null = null;
let mongoAttempted = false;

export function getSupabaseClient(): SupabaseClient | null {
  if (supabaseClient) return supabaseClient;
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;

  supabaseClient = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return supabaseClient;
}

export function getStorageBackend(): 'supabase' | 'mongodb' | 'local' {
  if (process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    return 'supabase';
  }
  if (mongoDb) {
    return 'mongodb';
  }
  return 'local';
}

function ensureLocalDbFile(): LocalDatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const empty: LocalDatabaseSchema = {
      users: [],
      resumes: [],
      coverLetters: [],
      applications: [],
      interviews: [],
      savedJobs: [],
      activities: [],
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw) as LocalDatabaseSchema;
  } catch {
    const fallback: LocalDatabaseSchema = {
      users: [],
      resumes: [],
      coverLetters: [],
      applications: [],
      interviews: [],
      savedJobs: [],
      activities: [],
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function writeLocalDb(data: LocalDatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

export async function getMongoDb(): Promise<Db | null> {
  if (getSupabaseClient()) return null;
  if (mongoDb) return mongoDb;
  if (mongoAttempted) return null;
  mongoAttempted = true;

  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    return null;
  }

  try {
    mongoClient = new MongoClient(uri, { serverSelectionTimeoutMS: 4000 });
    await mongoClient.connect();
    mongoDb = mongoClient.db(process.env.MONGODB_DB_NAME || 'resumify_ai');
    console.log('Connected to MongoDB database.');
    return mongoDb;
  } catch (err) {
    console.warn('MongoDB unavailable, using persistent local store:', (err as Error).message);
    mongoClient = null;
    mongoDb = null;
    return null;
  }
}

async function col<T extends object>(name: keyof LocalDatabaseSchema): Promise<Collection<T> | null> {
  const db = await getMongoDb();
  return db ? db.collection<T>(name) : null;
}

export function sanitizeUser(user: StoredUserRecord): UserPublicProfile {
  const { passwordHash: _ph, passwordSalt: _ps, resetCodeHash: _rc, resetCodeExpiresAt: _re, ...pub } = user;
  return pub;
}

interface SupabaseUserRow {
  id: string;
  email: string;
  full_name: string;
  password_hash: string;
  password_salt: string;
  reset_code_hash: string | null;
  reset_code_expires_at: string | null;
  profile: Partial<UserPublicProfile> | null;
  created_at: string;
}

function mapSupabaseRowToUser(row: SupabaseUserRow): StoredUserRecord {
  const profile = row.profile || {};
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    headline: profile.headline || '',
    phone: profile.phone,
    location: profile.location,
    website: profile.website,
    linkedin: profile.linkedin,
    github: profile.github,
    avatarUrl: profile.avatarUrl,
    skills: Array.isArray(profile.skills) ? profile.skills : [],
    education: Array.isArray(profile.education) ? profile.education : [],
    experience: Array.isArray(profile.experience) ? profile.experience : [],
    preferredRoles: Array.isArray(profile.preferredRoles) ? profile.preferredRoles : [],
    preferredLocation: profile.preferredLocation || 'Remote / Hybrid',
    theme: profile.theme === 'dark' ? 'dark' : 'light',
    notifications: profile.notifications || {
      applicationReminders: true,
      weeklyJobDigest: true,
      atsTips: true,
    },
    createdAt: row.created_at || profile.createdAt || new Date().toISOString(),
    passwordHash: row.password_hash,
    passwordSalt: row.password_salt,
    resetCodeHash: row.reset_code_hash || undefined,
    resetCodeExpiresAt: row.reset_code_expires_at || undefined,
  };
}

function mapUserToSupabaseRow(user: StoredUserRecord): SupabaseUserRow {
  const pub = sanitizeUser(user);
  return {
    id: user.id,
    email: user.email.toLowerCase(),
    full_name: user.fullName,
    password_hash: user.passwordHash,
    password_salt: user.passwordSalt,
    reset_code_hash: user.resetCodeHash || null,
    reset_code_expires_at: user.resetCodeExpiresAt || null,
    profile: pub,
    created_at: user.createdAt,
  };
}

export const dbStore = {
  async findUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const normalized = email.trim().toLowerCase();
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb
        .from('users')
        .select('*')
        .eq('email', normalized)
        .maybeSingle<SupabaseUserRow>();
      if (error) throw new Error(`Supabase user lookup failed: ${error.message}`);
      return data ? mapSupabaseRowToUser(data) : null;
    }
    const c = await col<StoredUserRecord>('users');
    if (c) {
      return c.findOne({ email: normalized }, { projection: { _id: 0 } });
    }
    const local = ensureLocalDbFile();
    return local.users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findUserById(id: string): Promise<StoredUserRecord | null> {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb
        .from('users')
        .select('*')
        .eq('id', id)
        .maybeSingle<SupabaseUserRow>();
      if (error) throw new Error(`Supabase user lookup failed: ${error.message}`);
      return data ? mapSupabaseRowToUser(data) : null;
    }
    const c = await col<StoredUserRecord>('users');
    if (c) {
      return c.findOne({ id }, { projection: { _id: 0 } });
    }
    const local = ensureLocalDbFile();
    return local.users.find((u) => u.id === id) || null;
  },

  async insertUser(user: StoredUserRecord): Promise<void> {
    const sb = getSupabaseClient();
    if (sb) {
      const { error } = await sb.from('users').insert(mapUserToSupabaseRow(user));
      if (error) throw new Error(`Supabase insert user failed: ${error.message}`);
      return;
    }
    const c = await col<StoredUserRecord>('users');
    if (c) {
      await c.insertOne({ ...user });
      return;
    }
    const local = ensureLocalDbFile();
    local.users.push(user);
    writeLocalDb(local);
  },

  async updateUser(id: string, patch: Partial<StoredUserRecord>): Promise<StoredUserRecord | null> {
    const sb = getSupabaseClient();
    if (sb) {
      const existing = await this.findUserById(id);
      if (!existing) return null;
      const merged: StoredUserRecord = { ...existing, ...patch };
      const row = mapUserToSupabaseRow(merged);
      const { error } = await sb
        .from('users')
        .update({
          full_name: row.full_name,
          password_hash: row.password_hash,
          password_salt: row.password_salt,
          reset_code_hash: row.reset_code_hash,
          reset_code_expires_at: row.reset_code_expires_at,
          profile: row.profile,
        })
        .eq('id', id);
      if (error) throw new Error(`Supabase update user failed: ${error.message}`);
      return merged;
    }
    const c = await col<StoredUserRecord>('users');
    if (c) {
      await c.updateOne({ id }, { $set: patch });
      return c.findOne({ id }, { projection: { _id: 0 } });
    }
    const local = ensureLocalDbFile();
    const idx = local.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    local.users[idx] = { ...local.users[idx], ...patch };
    writeLocalDb(local);
    return local.users[idx];
  },

  async getResumes(userId: string): Promise<ResumeDocument[]> {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb
        .from('resumes')
        .select('data')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });
      if (error) throw new Error(`Supabase getResumes failed: ${error.message}`);
      return (data || []).map((row) => row.data as ResumeDocument);
    }
    const c = await col<ResumeDocument>('resumes');
    if (c) {
      return c.find({ userId }, { projection: { _id: 0 } }).sort({ updatedAt: -1 }).toArray();
    }
    const local = ensureLocalDbFile();
    return local.resumes
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async upsertResume(resume: ResumeDocument): Promise<ResumeDocument> {
    const sb = getSupabaseClient();
    if (sb) {
      const { error } = await sb.from('resumes').upsert({
        id: resume.id,
        user_id: resume.userId,
        data: resume,
        updated_at: resume.updatedAt,
      });
      if (error) throw new Error(`Supabase upsertResume failed: ${error.message}`);
      return resume;
    }
    const c = await col<ResumeDocument>('resumes');
    if (c) {
      await c.updateOne({ id: resume.id, userId: resume.userId }, { $set: resume }, { upsert: true });
      return resume;
    }
    const local = ensureLocalDbFile();
    const idx = local.resumes.findIndex((r) => r.id === resume.id && r.userId === resume.userId);
    if (idx === -1) local.resumes.push(resume);
    else local.resumes[idx] = resume;
    writeLocalDb(local);
    return resume;
  },

  async deleteResume(userId: string, id: string): Promise<boolean> {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb
        .from('resumes')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
        .select('id');
      if (error) throw new Error(`Supabase deleteResume failed: ${error.message}`);
      return (data?.length || 0) > 0;
    }
    const c = await col<ResumeDocument>('resumes');
    if (c) {
      const res = await c.deleteOne({ id, userId });
      return res.deletedCount > 0;
    }
    const local = ensureLocalDbFile();
    const before = local.resumes.length;
    local.resumes = local.resumes.filter((r) => !(r.id === id && r.userId === userId));
    writeLocalDb(local);
    return local.resumes.length < before;
  },

  async getCoverLetters(userId: string): Promise<CoverLetterDocument[]> {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb
        .from('cover_letters')
        .select('data')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });
      if (error) throw new Error(`Supabase getCoverLetters failed: ${error.message}`);
      return (data || []).map((row) => row.data as CoverLetterDocument);
    }
    const c = await col<CoverLetterDocument>('coverLetters');
    if (c) {
      return c.find({ userId }, { projection: { _id: 0 } }).sort({ updatedAt: -1 }).toArray();
    }
    const local = ensureLocalDbFile();
    return local.coverLetters
      .filter((cl) => cl.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async upsertCoverLetter(letter: CoverLetterDocument): Promise<CoverLetterDocument> {
    const sb = getSupabaseClient();
    if (sb) {
      const { error } = await sb.from('cover_letters').upsert({
        id: letter.id,
        user_id: letter.userId,
        data: letter,
        updated_at: letter.updatedAt,
      });
      if (error) throw new Error(`Supabase upsertCoverLetter failed: ${error.message}`);
      return letter;
    }
    const c = await col<CoverLetterDocument>('coverLetters');
    if (c) {
      await c.updateOne({ id: letter.id, userId: letter.userId }, { $set: letter }, { upsert: true });
      return letter;
    }
    const local = ensureLocalDbFile();
    const idx = local.coverLetters.findIndex((cl) => cl.id === letter.id && cl.userId === letter.userId);
    if (idx === -1) local.coverLetters.push(letter);
    else local.coverLetters[idx] = letter;
    writeLocalDb(local);
    return letter;
  },

  async deleteCoverLetter(userId: string, id: string): Promise<boolean> {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb
        .from('cover_letters')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
        .select('id');
      if (error) throw new Error(`Supabase deleteCoverLetter failed: ${error.message}`);
      return (data?.length || 0) > 0;
    }
    const c = await col<CoverLetterDocument>('coverLetters');
    if (c) {
      const res = await c.deleteOne({ id, userId });
      return res.deletedCount > 0;
    }
    const local = ensureLocalDbFile();
    const before = local.coverLetters.length;
    local.coverLetters = local.coverLetters.filter((cl) => !(cl.id === id && cl.userId === userId));
    writeLocalDb(local);
    return local.coverLetters.length < before;
  },

  async getApplications(userId: string): Promise<JobApplicationRecord[]> {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb
        .from('applications')
        .select('data')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });
      if (error) throw new Error(`Supabase getApplications failed: ${error.message}`);
      return (data || []).map((row) => row.data as JobApplicationRecord);
    }
    const c = await col<JobApplicationRecord>('applications');
    if (c) {
      return c.find({ userId }, { projection: { _id: 0 } }).sort({ updatedAt: -1 }).toArray();
    }
    const local = ensureLocalDbFile();
    return local.applications
      .filter((a) => a.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async upsertApplication(app: JobApplicationRecord): Promise<JobApplicationRecord> {
    const sb = getSupabaseClient();
    if (sb) {
      const { error } = await sb.from('applications').upsert({
        id: app.id,
        user_id: app.userId,
        data: app,
        updated_at: app.updatedAt,
      });
      if (error) throw new Error(`Supabase upsertApplication failed: ${error.message}`);
      return app;
    }
    const c = await col<JobApplicationRecord>('applications');
    if (c) {
      await c.updateOne({ id: app.id, userId: app.userId }, { $set: app }, { upsert: true });
      return app;
    }
    const local = ensureLocalDbFile();
    const idx = local.applications.findIndex((a) => a.id === app.id && a.userId === app.userId);
    if (idx === -1) local.applications.push(app);
    else local.applications[idx] = app;
    writeLocalDb(local);
    return app;
  },

  async deleteApplication(userId: string, id: string): Promise<boolean> {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb
        .from('applications')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
        .select('id');
      if (error) throw new Error(`Supabase deleteApplication failed: ${error.message}`);
      return (data?.length || 0) > 0;
    }
    const c = await col<JobApplicationRecord>('applications');
    if (c) {
      const res = await c.deleteOne({ id, userId });
      return res.deletedCount > 0;
    }
    const local = ensureLocalDbFile();
    const before = local.applications.length;
    local.applications = local.applications.filter((a) => !(a.id === id && a.userId === userId));
    writeLocalDb(local);
    return local.applications.length < before;
  },

  async getInterviews(userId: string): Promise<InterviewSessionRecord[]> {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb
        .from('interviews')
        .select('data')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw new Error(`Supabase getInterviews failed: ${error.message}`);
      return (data || []).map((row) => row.data as InterviewSessionRecord);
    }
    const c = await col<InterviewSessionRecord>('interviews');
    if (c) {
      return c.find({ userId }, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
    }
    const local = ensureLocalDbFile();
    return local.interviews
      .filter((i) => i.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async upsertInterview(session: InterviewSessionRecord): Promise<InterviewSessionRecord> {
    const sb = getSupabaseClient();
    if (sb) {
      const { error } = await sb.from('interviews').upsert({
        id: session.id,
        user_id: session.userId,
        data: session,
        created_at: session.createdAt,
      });
      if (error) throw new Error(`Supabase upsertInterview failed: ${error.message}`);
      return session;
    }
    const c = await col<InterviewSessionRecord>('interviews');
    if (c) {
      await c.updateOne({ id: session.id, userId: session.userId }, { $set: session }, { upsert: true });
      return session;
    }
    const local = ensureLocalDbFile();
    const idx = local.interviews.findIndex((i) => i.id === session.id && i.userId === session.userId);
    if (idx === -1) local.interviews.push(session);
    else local.interviews[idx] = session;
    writeLocalDb(local);
    return session;
  },

  async getSavedJobIds(userId: string): Promise<string[]> {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb
        .from('saved_jobs')
        .select('job_id')
        .eq('user_id', userId);
      if (error) throw new Error(`Supabase getSavedJobIds failed: ${error.message}`);
      return (data || []).map((r) => r.job_id as string);
    }
    const c = await col<SavedJobRecord>('savedJobs');
    if (c) {
      const rows = await c.find({ userId }, { projection: { _id: 0 } }).toArray();
      return rows.map((r) => r.jobId);
    }
    const local = ensureLocalDbFile();
    return local.savedJobs.filter((s) => s.userId === userId).map((s) => s.jobId);
  },

  async toggleSavedJob(userId: string, jobId: string): Promise<string[]> {
    const sb = getSupabaseClient();
    if (sb) {
      const { data: existing } = await sb
        .from('saved_jobs')
        .select('job_id')
        .eq('user_id', userId)
        .eq('job_id', jobId)
        .maybeSingle();
      if (existing) {
        await sb.from('saved_jobs').delete().eq('user_id', userId).eq('job_id', jobId);
      } else {
        await sb.from('saved_jobs').insert({
          user_id: userId,
          job_id: jobId,
          saved_at: new Date().toISOString(),
        });
      }
      return this.getSavedJobIds(userId);
    }
    const c = await col<SavedJobRecord>('savedJobs');
    if (c) {
      const existing = await c.findOne({ userId, jobId });
      if (existing) {
        await c.deleteOne({ userId, jobId });
      } else {
        await c.insertOne({ userId, jobId, savedAt: new Date().toISOString() });
      }
      return this.getSavedJobIds(userId);
    }
    const local = ensureLocalDbFile();
    const idx = local.savedJobs.findIndex((s) => s.userId === userId && s.jobId === jobId);
    if (idx >= 0) {
      local.savedJobs.splice(idx, 1);
    } else {
      local.savedJobs.push({ userId, jobId, savedAt: new Date().toISOString() });
    }
    writeLocalDb(local);
    return local.savedJobs.filter((s) => s.userId === userId).map((s) => s.jobId);
  },

  async setSavedJobs(userId: string, jobIds: string[]): Promise<void> {
    const sb = getSupabaseClient();
    const now = new Date().toISOString();
    if (sb) {
      await sb.from('saved_jobs').delete().eq('user_id', userId);
      if (jobIds.length) {
        await sb.from('saved_jobs').insert(
          jobIds.map((jobId) => ({ user_id: userId, job_id: jobId, saved_at: now }))
        );
      }
      return;
    }
    const c = await col<SavedJobRecord>('savedJobs');
    if (c) {
      await c.deleteMany({ userId });
      if (jobIds.length) {
        await c.insertMany(jobIds.map((jobId) => ({ userId, jobId, savedAt: now })));
      }
      return;
    }
    const local = ensureLocalDbFile();
    local.savedJobs = local.savedJobs.filter((s) => s.userId !== userId);
    for (const jobId of jobIds) {
      local.savedJobs.push({ userId, jobId, savedAt: now });
    }
    writeLocalDb(local);
  },

  async getActivities(userId: string): Promise<CareerActivityRecord[]> {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb
        .from('activities')
        .select('data')
        .eq('user_id', userId)
        .order('timestamp', { ascending: false })
        .limit(15);
      if (error) throw new Error(`Supabase getActivities failed: ${error.message}`);
      return (data || []).map((row) => row.data as CareerActivityRecord);
    }
    const c = await col<CareerActivityRecord>('activities');
    if (c) {
      return c.find({ userId }, { projection: { _id: 0 } }).sort({ timestamp: -1 }).limit(15).toArray();
    }
    const local = ensureLocalDbFile();
    return local.activities
      .filter((a) => a.userId === userId)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 15);
  },

  async addActivity(activity: CareerActivityRecord): Promise<void> {
    const sb = getSupabaseClient();
    if (sb) {
      const { error } = await sb.from('activities').insert({
        id: activity.id,
        user_id: activity.userId,
        data: activity,
        timestamp: activity.timestamp,
      });
      if (error) throw new Error(`Supabase addActivity failed: ${error.message}`);
      return;
    }
    const c = await col<CareerActivityRecord>('activities');
    if (c) {
      await c.insertOne({ ...activity });
      return;
    }
    const local = ensureLocalDbFile();
    local.activities.unshift(activity);
    local.activities = local.activities.slice(0, 200);
    writeLocalDb(local);
  },
};
