import { GoogleGenAI, Type } from '@google/genai';
import type {
  CoverLetterTone,
  InterviewDifficulty,
  InterviewFocus,
  InterviewQuestionItem,
  JobListing,
  ResumeDocument,
} from '../src/types/career.ts';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MODEL = 'gemini-4-hydrogen';

export async function generateSummaryWithAI(params: {
  fullName: string;
  headline: string;
  skills: string[];
  experience: Array<{ role: string; company: string; bullets: string[] }>;
}): Promise<{ summary: string; aiGenerated: boolean }> {
  const ai = getAiClient();
  const topSkills = params.skills.slice(0, 6).join(', ') || 'modern software engineering and product delivery';
  const latestRole = params.experience[0];

  const fallback = `${params.headline || 'Results-driven professional'} with proven experience delivering high-impact initiatives${
    latestRole ? ` including leading work as ${latestRole.role} at ${latestRole.company}` : ''
  }. Proficient in ${topSkills}, with a track record of cross-functional collaboration, measurable efficiency gains, and reliable execution.`;

  if (!ai) {
    return { summary: fallback, aiGenerated: false };
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `Write a concise, ATS-optimized 3-sentence professional resume summary (45-70 words) for ${params.fullName || 'a candidate'} targeting "${params.headline || 'Software / Product roles'}".
Key skills: ${topSkills}.
Recent experience: ${JSON.stringify(params.experience.slice(0, 2))}.
Return plain prose only, no markdown headings or bullet points.`,
      config: {
        systemInstruction:
          'You are an expert executive resume writer. Produce crisp, impact-focused, ATS-ready prose without buzzwords.',
      },
    });

    const text = response.text?.trim();
    if (!text) return { summary: fallback, aiGenerated: false };
    return { summary: text, aiGenerated: true };
  } catch (err) {
    console.warn('Gemini summary fallback:', (err as Error).message);
    return { summary: fallback, aiGenerated: false };
  }
}

export async function improveBulletsWithAI(params: {
  role: string;
  company: string;
  bullets: string[];
}): Promise<{ bullets: string[]; aiGenerated: boolean }> {
  const ai = getAiClient();
  const cleaned = params.bullets.filter((b) => b.trim());
  const fallback = cleaned.map((b) => {
    const trimmed = b.trim().replace(/^[-•*]\s*/, '');
    if (/^(helped|worked|assisted|made|did)/i.test(trimmed)) {
      return `Spearheaded ${trimmed.replace(/^(helped|worked on|worked|assisted with|assisted|made|did)\s+/i, '')}, delivering measurable workflow improvements.`;
    }
    return trimmed;
  });

  if (!ai || cleaned.length === 0) {
    return { bullets: fallback, aiGenerated: false };
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `Rewrite these resume bullet points for the role "${params.role}" at "${params.company}" using strong action verbs, clear technical specificity, and realistic metric placeholders only where numbers aren't given (e.g. "reducing cycle time by X%" only if needed, otherwise preserve original numbers).
Input bullets:
${cleaned.map((b, i) => `${i + 1}. ${b}`).join('\n')}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bullets: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['bullets'],
        },
      },
    });
    const parsed = JSON.parse((response.text ?? '{}').trim()) as { bullets?: string[] };
    if (Array.isArray(parsed.bullets) && parsed.bullets.length > 0) {
      return { bullets: parsed.bullets, aiGenerated: true };
    }
    return { bullets: fallback, aiGenerated: false };
  } catch (err) {
    console.warn('Gemini bullet improvement fallback:', (err as Error).message);
    return { bullets: fallback, aiGenerated: false };
  }
}

export async function enrichAtsAnalysisWithAI(params: {
  resumeText: string;
  jobDescription?: string;
  baseRecommendations: string[];
}): Promise<{ recommendations: string[]; suggestedKeywords: string[]; aiEnhanced: boolean }> {
  const ai = getAiClient();
  if (!ai) {
    return {
      recommendations: params.baseRecommendations,
      suggestedKeywords: [],
      aiEnhanced: false,
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `Analyze this resume against the optional target job description. Return 4 specific, actionable improvement recommendations and up to 8 missing high-value keywords.
Resume:
${params.resumeText.slice(0, 4500)}
${params.jobDescription ? `\nTarget Job Description:\n${params.jobDescription.slice(0, 2000)}` : ''}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            suggestedKeywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['recommendations', 'suggestedKeywords'],
        },
      },
    });
    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      recommendations?: string[];
      suggestedKeywords?: string[];
    };
    return {
      recommendations: parsed.recommendations?.length ? parsed.recommendations : params.baseRecommendations,
      suggestedKeywords: parsed.suggestedKeywords || [],
      aiEnhanced: true,
    };
  } catch (err) {
    console.warn('Gemini ATS enrichment fallback:', (err as Error).message);
    return {
      recommendations: params.baseRecommendations,
      suggestedKeywords: [],
      aiEnhanced: false,
    };
  }
}

export async function generateCoverLetterWithAI(params: {
  candidateName: string;
  candidateHeadline: string;
  candidateSkills: string[];
  recentExperience: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  tone: CoverLetterTone;
}): Promise<{ content: string; aiGenerated: boolean }> {
  const ai = getAiClient();
  const topSkills = params.candidateSkills.slice(0, 5).join(', ') || 'cross-functional delivery and problem solving';

  const fallback = `Dear Hiring Team at ${params.companyName},\n\nI am writing to express my strong interest in the ${params.jobTitle} position at ${params.companyName}. As a ${params.candidateHeadline || 'dedicated specialist'} with hands-on expertise in ${topSkills}, I am confident I can bring immediate value to your team.\n\n${
    params.recentExperience
      ? `In my recent experience (${params.recentExperience}), I focused on delivering measurable product and operational outcomes while collaborating closely across engineering, product, and stakeholder teams.`
      : 'Throughout my recent projects and academic work, I have consistently translated ambiguous requirements into reliable, user-centered outcomes.'
  }\n\nWhat draws me to ${params.companyName} is the scope of impact outlined for the ${params.jobTitle} role. I would welcome the opportunity to discuss how my background aligns with your priorities.\n\nSincerely,\n${params.candidateName}`;

  if (!ai) {
    return { content: fallback, aiGenerated: false };
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `Write a tailored, ${params.tone.toLowerCase()} cover letter (260–340 words) for ${params.candidateName} (${params.candidateHeadline}).
Target Role: ${params.jobTitle} at ${params.companyName}.
Candidate Skills: ${topSkills}.
Recent Experience Summary: ${params.recentExperience || 'Relevant professional and project experience'}.
Job Description Context: ${params.jobDescription.slice(0, 2200) || 'General role fit'}.
Return only the cover letter text with clean paragraph breaks.`,
      config: {
        systemInstruction:
          'You write clear, persuasive, authentic cover letters without cliches or placeholder brackets.',
      },
    });
    const text = response.text?.trim();
    if (!text) return { content: fallback, aiGenerated: false };
    return { content: text, aiGenerated: true };
  } catch (err) {
    console.warn('Gemini cover letter fallback:', (err as Error).message);
    return { content: fallback, aiGenerated: false };
  }
}

export async function generateInterviewQuestionsWithAI(params: {
  role: string;
  difficulty: InterviewDifficulty;
  focus: InterviewFocus;
}): Promise<{ questions: InterviewQuestionItem[]; aiGenerated: boolean }> {
  const ai = getAiClient();

  const fallback: InterviewQuestionItem[] = [
    {
      id: `q-${Date.now()}-1`,
      type: params.focus === 'HR' ? 'HR' : 'Technical',
      question: `For a ${params.difficulty} ${params.role} position, how do you diagnose and resolve a sudden performance or quality bottleneck in production?`,
      answer: '',
    },
    {
      id: `q-${Date.now()}-2`,
      type: 'Behavioral',
      question: `Tell me about a time you disagreed with a stakeholder or teammate on technical or product direction. How did you reach alignment?`,
      answer: '',
    },
    {
      id: `q-${Date.now()}-3`,
      type: params.focus === 'Technical' ? 'Technical' : 'HR',
      question: `What metrics or signals do you use to verify that a project you shipped as a ${params.role} actually succeeded?`,
      answer: '',
    },
    {
      id: `q-${Date.now()}-4`,
      type: params.focus === 'HR' ? 'HR' : 'Technical',
      question: `Walk through a complex system, workflow, or deliverable you owned end-to-end and what you would design differently today.`,
      answer: '',
    },
  ];

  if (!ai) {
    return { questions: fallback, aiGenerated: false };
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `Generate 4 realistic interview questions for a ${params.difficulty} "${params.role}" interview with focus "${params.focus}".
Include a balanced mix of Technical, Behavioral, and HR questions matching the focus.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, description: 'Technical, Behavioral, or HR' },
                  question: { type: Type.STRING },
                },
                required: ['type', 'question'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });
    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      questions?: Array<{ type: string; question: string }>;
    };
    if (Array.isArray(parsed.questions) && parsed.questions.length > 0) {
      const normalized = parsed.questions.slice(0, 5).map((q, idx) => ({
        id: `q-${Date.now()}-${idx + 1}`,
        type: (q.type === 'Technical' || q.type === 'Behavioral' || q.type === 'HR'
          ? q.type
          : 'Behavioral') as 'Technical' | 'Behavioral' | 'HR',
        question: q.question,
        answer: '',
      }));
      return { questions: normalized, aiGenerated: true };
    }
    return { questions: fallback, aiGenerated: false };
  } catch (err) {
    console.warn('Gemini interview generation fallback:', (err as Error).message);
    return { questions: fallback, aiGenerated: false };
  }
}

export async function evaluateInterviewAnswerWithAI(params: {
  role: string;
  difficulty: InterviewDifficulty;
  question: string;
  answer: string;
}): Promise<{ feedback: string; improvements: string[]; score: number; aiGenerated: boolean }> {
  const ai = getAiClient();
  const wordLen = params.answer.trim().split(/\s+/).filter(Boolean).length;
  const hasMetrics = /\d+(%|x|k|m|\$)?/.test(params.answer);
  const heuristicScore = Math.min(95, Math.max(48, 52 + Math.min(28, Math.floor(wordLen * 0.6)) + (hasMetrics ? 12 : 0)));

  const fallback = {
    feedback:
      wordLen >= 35
        ? 'Your response covers the core scenario clearly and maintains direct relevance to the prompt. Strengthening explicit trade-offs and measurable results will elevate the answer.'
        : 'Your answer is quite brief. Expand using the STAR structure (Situation, Task, Action, Result) to give interviewers concrete context.',
    improvements: [
      'State the measurable outcome or before/after metric at the end of your example.',
      'Highlight your personal ownership and decision rationale rather than team-wide generalities.',
    ],
    score: heuristicScore,
    aiGenerated: false,
  };

  if (!ai) {
    return fallback;
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `Evaluate this candidate's interview answer for a ${params.difficulty} ${params.role} role.
Question: ${params.question}
Candidate Answer: ${params.answer}
Score from 0 to 100 based on clarity, technical/role depth, structure, and measurable outcomes.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            feedback: { type: Type.STRING },
            improvements: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['score', 'feedback', 'improvements'],
        },
      },
    });
    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      score?: number;
      feedback?: string;
      improvements?: string[];
    };
    if (typeof parsed.score === 'number' && parsed.feedback) {
      return {
        score: Math.max(0, Math.min(100, Math.round(parsed.score))),
        feedback: parsed.feedback,
        improvements: parsed.improvements?.length ? parsed.improvements : fallback.improvements,
        aiGenerated: true,
      };
    }
    return fallback;
  } catch (err) {
    console.warn('Gemini interview evaluation fallback:', (err as Error).message);
    return fallback;
  }
}

export function computeJobMatchPercentage(
  job: JobListing,
  userSkills: string[],
  resume?: ResumeDocument
): { matchScore: number; matchedSkills: string[]; missingSkills: string[] } {
  const candidateCorpus = [
    ...userSkills,
    ...(resume?.technicalSkills || []),
    ...(resume?.softSkills || []),
    resume?.summary || '',
    ...(resume?.experience?.flatMap((e) => [e.role, ...e.bullets]) || []),
  ]
    .join(' ')
    .toLowerCase();

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const req of job.requirements) {
    if (candidateCorpus.includes(req.toLowerCase())) {
      matchedSkills.push(req);
    } else {
      missingSkills.push(req);
    }
  }

  const ratio = job.requirements.length > 0 ? matchedSkills.length / job.requirements.length : 0.5;
  const matchScore = Math.min(98, Math.max(38, Math.round(35 + ratio * 63)));
  return { matchScore, matchedSkills, missingSkills };
}
