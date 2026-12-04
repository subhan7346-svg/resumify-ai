import type {
  AtsAnalysisResult,
  AtsCategoryBreakdown,
  ResumeDocument,
  WeakVerbSuggestion,
} from '../src/types/career.ts';

const WEAK_VERB_MAP: Record<string, string[]> = {
  helped: ['Spearheaded', 'Accelerated', 'Partnered to deliver'],
  worked: ['Engineered', 'Executed', 'Collaborated on'],
  responsible: ['Owned', 'Directed', 'Managed'],
  assisted: ['Supported', 'Coordinated', 'Streamlined'],
  handled: ['Orchestrated', 'Administered', 'Resolved'],
  made: ['Architected', 'Designed', 'Produced'],
  did: ['Delivered', 'Implemented', 'Completed'],
  tried: ['Piloted', 'Evaluated', 'Tested'],
  participated: ['Contributed to', 'Drove', 'Championed'],
  used: ['Leveraged', 'Applied', 'Integrated'],
};

const STOP_WORDS = new Set([
  'with', 'that', 'this', 'from', 'your', 'have', 'will', 'work', 'team', 'years',
  'experience', 'skills', 'ability', 'strong', 'including', 'using', 'such', 'into',
  'across', 'within', 'about', 'their', 'other', 'more', 'than', 'also', 'well',
  'role', 'company', 'looking', 'seeking', 'preferred', 'required', 'plus', 'must',
]);

export function resumeToPlainText(resume: Partial<ResumeDocument>): string {
  const parts: string[] = [];
  if (resume.personalInfo) {
    parts.push(
      resume.personalInfo.fullName || '',
      resume.personalInfo.headline || '',
      resume.personalInfo.email || '',
      resume.personalInfo.phone || '',
      resume.personalInfo.location || '',
      resume.personalInfo.linkedin || '',
      resume.personalInfo.website || ''
    );
  }
  if (resume.summary) {
    parts.push('PROFESSIONAL SUMMARY', resume.summary);
  }
  if (resume.experience?.length) {
    parts.push('WORK EXPERIENCE');
    for (const exp of resume.experience) {
      parts.push(`${exp.role} at ${exp.company} (${exp.startDate} - ${exp.current ? 'Present' : exp.endDate})`);
      for (const b of exp.bullets || []) {
        parts.push(`- ${b}`);
      }
    }
  }
  if (resume.education?.length) {
    parts.push('EDUCATION');
    for (const edu of resume.education) {
      parts.push(`${edu.degree} in ${edu.field}, ${edu.institution} (${edu.startDate} - ${edu.endDate})`);
      if (edu.highlights) parts.push(edu.highlights);
    }
  }
  if (resume.technicalSkills?.length) {
    parts.push('TECHNICAL SKILLS', resume.technicalSkills.join(', '));
  }
  if (resume.softSkills?.length) {
    parts.push('SOFT SKILLS', resume.softSkills.join(', '));
  }
  if (resume.projects?.length) {
    parts.push('PROJECTS');
    for (const p of resume.projects) {
      parts.push(`${p.name} (${p.role}): ${p.description} [${p.techStack.join(', ')}]`);
    }
  }
  if (resume.certifications?.length) {
    parts.push('CERTIFICATIONS');
    for (const c of resume.certifications) {
      parts.push(`${c.name} - ${c.issuer} (${c.date})`);
    }
  }
  if (resume.achievements?.length) {
    parts.push('ACHIEVEMENTS', ...resume.achievements);
  }
  return parts.filter(Boolean).join('\n');
}

function extractKeywordsFromText(text: string): string[] {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));

  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) || 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)
    .map(([word]) => word);
}

const DEFAULT_INDUSTRY_KEYWORDS = [
  'typescript', 'react', 'node.js', 'python', 'sql', 'api', 'architecture',
  'leadership', 'agile', 'analytics', 'optimization', 'testing', 'cloud', 'ci/cd',
  'design', 'collaboration', 'delivery', 'stakeholder', 'metrics', 'automation',
];

export function computeTransparentAtsScore(
  rawText: string,
  jobDescription = '',
  structuredResume?: Partial<ResumeDocument>
): AtsAnalysisResult {
  const cleanText = rawText.trim();
  const lower = cleanText.toLowerCase();
  const words = cleanText ? cleanText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const lines = cleanText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // 1. Formatting score (20% weight)
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(cleanText) || Boolean(structuredResume?.personalInfo?.email);
  const hasPhoneOrLink = /(\+?\d[\d\s()-]{7,})|(linkedin\.com|github\.com|https?:\/\/)/i.test(cleanText) ||
    Boolean(structuredResume?.personalInfo?.phone || structuredResume?.personalInfo?.linkedin);
  const bulletCount = lines.filter((l) => /^[-•*]\s+/.test(l)).length +
    (structuredResume?.experience?.reduce((acc, e) => acc + e.bullets.length, 0) ?? 0);
  const formattingIssues: string[] = [];
  let formattingScore = 35;

  if (hasEmail) formattingScore += 20;
  else formattingIssues.push('Add a professional email address in the header contact block.');

  if (hasPhoneOrLink) formattingScore += 15;
  else formattingIssues.push('Include a phone number, LinkedIn URL, or portfolio link.');

  if (wordCount >= 220 && wordCount <= 950) formattingScore += 15;
  else if (wordCount < 220) formattingIssues.push(`Resume length is brief (${wordCount} words); target 300–750 words for strong ATS context.`);
  else formattingIssues.push(`Resume exceeds 950 words (${wordCount} words); tighten bullets to stay concise.`);

  if (bulletCount >= 4) formattingScore += 15;
  else formattingIssues.push('Use structured bullet points under work experience so ATS parsers segment achievements accurately.');

  formattingScore = Math.min(100, formattingScore);

  // 2. Missing sections check
  const missingSections: string[] = [];
  const hasSummary = /(summary|profile|objective|about me)/i.test(cleanText) || Boolean(structuredResume?.summary?.trim());
  const hasExperience = /(experience|employment|work history|internship)/i.test(cleanText) || Boolean(structuredResume?.experience?.length);
  const hasEducation = /(education|university|college|bachelor|master|b\.s\.|m\.s\.|degree)/i.test(cleanText) || Boolean(structuredResume?.education?.length);
  const hasSkills = /(skills|technologies|proficiencies|competencies|tools)/i.test(cleanText) ||
    Boolean((structuredResume?.technicalSkills?.length || 0) + (structuredResume?.softSkills?.length || 0));

  if (!hasSummary) missingSections.push('Professional Summary');
  if (!hasExperience) missingSections.push('Work Experience');
  if (!hasEducation) missingSections.push('Education');
  if (!hasSkills) missingSections.push('Skills');

  // 3. Skills score (20% weight)
  const techSkillCount = structuredResume?.technicalSkills?.length || 0;
  const softSkillCount = structuredResume?.softSkills?.length || 0;
  const matchedDefaultSkills = DEFAULT_INDUSTRY_KEYWORDS.filter((kw) => lower.includes(kw));
  const effectiveSkills = Math.max(techSkillCount + softSkillCount, matchedDefaultSkills.length);
  let skillsScore = hasSkills ? 45 : 15;
  skillsScore += Math.min(55, effectiveSkills * 6);
  skillsScore = Math.min(100, skillsScore);

  // 4. Experience & measurable impact score (25% weight)
  const metricMatches = cleanText.match(/\b\d+(\.\d+)?(%|\+|x|k|m|b|\$|ms|s)?\b/gi) || [];
  const meaningfulMetrics = metricMatches.filter((m) => /[%+$xkm]/i.test(m) || Number(m) > 10);
  const weakVerbs: WeakVerbSuggestion[] = [];
  for (const [verb, replacements] of Object.entries(WEAK_VERB_MAP)) {
    const regex = new RegExp(`\\b${verb}\\b`, 'i');
    const match = lines.find((line) => regex.test(line));
    if (match) {
      weakVerbs.push({
        found: verb,
        context: match.slice(0, 110),
        replacements,
      });
    }
  }
  let experienceScore = hasExperience ? 45 : 15;
  experienceScore += Math.min(35, meaningfulMetrics.length * 7);
  experienceScore += Math.max(0, 20 - weakVerbs.length * 5);
  experienceScore = Math.min(100, experienceScore);

  // 5. Education score (10% weight)
  const hasDegreeKeywords = /(bachelor|master|ph\.?d|associate|b\.?sc|m\.?sc|b\.?tech|diploma|bootcamp|university|college)/i.test(cleanText);
  const educationScore = structuredResume?.education?.length
    ? Math.min(100, 75 + (structuredResume.education.some((e) => e.gpa || e.highlights) ? 25 : 15))
    : hasEducation
      ? (hasDegreeKeywords ? 90 : 70)
      : 20;

  // 6. Keywords match score (15% weight)
  const targetKeywords = jobDescription.trim()
    ? extractKeywordsFromText(jobDescription)
    : DEFAULT_INDUSTRY_KEYWORDS.slice(0, 12);
  const matchedKeywords = targetKeywords.filter((kw) => lower.includes(kw.toLowerCase()));
  const suggestedKeywords = targetKeywords.filter((kw) => !lower.includes(kw.toLowerCase())).slice(0, 10);
  const keywordRatio = targetKeywords.length > 0 ? matchedKeywords.length / Math.min(targetKeywords.length, 10) : 0.6;
  const keywordsScore = Math.min(100, Math.round(25 + Math.min(1, keywordRatio) * 75));

  // 7. Summary score (10% weight)
  const summaryWordCount = structuredResume?.summary
    ? structuredResume.summary.trim().split(/\s+/).length
    : hasSummary ? 42 : 0;
  let summaryScore = hasSummary ? 55 : 20;
  if (summaryWordCount >= 25 && summaryWordCount <= 90) summaryScore += 45;
  else if (summaryWordCount > 0) summaryScore += 20;
  summaryScore = Math.min(100, summaryScore);

  const categories: AtsCategoryBreakdown[] = [
    {
      category: 'Formatting',
      score: formattingScore,
      weight: 20,
      rationale: formattingIssues.length === 0
        ? 'Contact details, bullet structure, and document length pass ATS parsing checks.'
        : formattingIssues[0],
    },
    {
      category: 'Skills',
      score: skillsScore,
      weight: 20,
      rationale: effectiveSkills >= 8
        ? `${effectiveSkills} distinct competencies detected across technical and core skills.`
        : 'Expand your skills section with specific tools, frameworks, and domain proficiencies.',
    },
    {
      category: 'Experience',
      score: experienceScore,
      weight: 25,
      rationale: meaningfulMetrics.length >= 3
        ? `Strong impact density with ${meaningfulMetrics.length} quantified metrics detected.`
        : 'Add measurable outcomes (percentages, revenue, time saved, scale) to experience bullets.',
    },
    {
      category: 'Education',
      score: educationScore,
      weight: 10,
      rationale: hasEducation
        ? 'Degree and academic credentials are clearly represented.'
        : 'Include your highest degree, institution, and completion date.',
    },
    {
      category: 'Keywords',
      score: keywordsScore,
      weight: 15,
      rationale: jobDescription.trim()
        ? `Matched ${matchedKeywords.length} of ${targetKeywords.length} priority terms from the target job description.`
        : `Matched ${matchedKeywords.length} core industry terms.`,
    },
    {
      category: 'Summary',
      score: summaryScore,
      weight: 10,
      rationale: summaryWordCount >= 25
        ? 'Concise summary establishes seniority and role focus upfront.'
        : 'Add a 2–4 sentence professional summary tailored to your target role.',
    },
  ];

  const overallScore = Math.round(
    categories.reduce((acc, item) => acc + (item.score * item.weight) / 100, 0)
  );

  const recommendations: string[] = [];
  if (missingSections.length > 0) {
    recommendations.push(`Add missing standard ATS sections: ${missingSections.join(', ')}.`);
  }
  if (weakVerbs.length > 0) {
    recommendations.push(`Replace passive verbs (${weakVerbs.slice(0, 3).map((v) => `"${v.found}"`).join(', ')}) with high-ownership action verbs.`);
  }
  if (meaningfulMetrics.length < 3) {
    recommendations.push('Quantify at least 3 experience bullets with concrete metrics (e.g., "% improvement", "$ impact", "users served").');
  }
  if (suggestedKeywords.length > 0) {
    recommendations.push(`Weave high-priority keywords naturally into your experience and skills: ${suggestedKeywords.slice(0, 5).join(', ')}.`);
  }
  if (recommendations.length === 0) {
    recommendations.push('Your resume demonstrates strong ATS structure and quantified impact. Tailor the top summary to each specific job posting.');
  }

  return {
    overallScore,
    wordCount,
    categories,
    missingSections,
    weakVerbs,
    formattingIssues,
    matchedKeywords,
    suggestedKeywords,
    recommendations,
    extractedTextPreview: cleanText.slice(0, 1200),
    aiEnhanced: false,
    analyzedAt: new Date().toISOString(),
  };
}
