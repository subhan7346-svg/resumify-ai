import React from 'react';
import type { ResumeDocument, ResumeSectionKey } from '../types/career';

interface ResumePreviewProps {
  resume: ResumeDocument;
  layout?: 'single' | 'split' | 'sidebar' | 'editorial';
  compact?: boolean;
}

const FONT_STYLE_MAP: Record<ResumeDocument['fontFamily'], string> = {
  'Plus Jakarta Sans': "'Plus Jakarta Sans', system-ui, sans-serif",
  'DM Sans': "'DM Sans', system-ui, sans-serif",
  Georgia: "Georgia, 'Times New Roman', serif",
  'JetBrains Mono': "'JetBrains Mono', ui-monospace, monospace",
};

export default function ResumePreview({
  resume,
  layout = 'single',
  compact = false,
}: ResumePreviewProps) {
  const accent = resume.accentColor || '#1E40AF';
  const fontFamily = FONT_STYLE_MAP[resume.fontFamily] || FONT_STYLE_MAP['Plus Jakarta Sans'];

  const renderSection = (key: ResumeSectionKey) => {
    switch (key) {
      case 'summary':
        if (!resume.summary.trim()) return null;
        return (
          <section key={key} className="mb-4">
            <h3
              className="text-[11px] font-bold uppercase tracking-wider pb-1 mb-2 border-b"
              style={{ color: accent, borderColor: `${accent}33` }}
            >
              Professional Summary
            </h3>
            <p className="text-[11.5px] leading-relaxed text-slate-700">{resume.summary}</p>
          </section>
        );

      case 'experience':
        if (!resume.experience.length) return null;
        return (
          <section key={key} className="mb-4">
            <h3
              className="text-[11px] font-bold uppercase tracking-wider pb-1 mb-2.5 border-b"
              style={{ color: accent, borderColor: `${accent}33` }}
            >
              Work Experience
            </h3>
            <div className="space-y-3">
              {resume.experience.map((exp) => (
                <div key={exp.id}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[12px] font-bold text-slate-900">
                      {exp.role}{' '}
                      <span className="font-medium text-slate-600">· {exp.company}</span>
                    </p>
                    <span className="text-[10.5px] text-slate-500 tabular-nums shrink-0">
                      {exp.startDate} – {exp.current ? 'Present' : exp.endDate}
                    </span>
                  </div>
                  {exp.location && (
                    <p className="text-[10.5px] text-slate-500 mb-1">{exp.location}</p>
                  )}
                  <ul className="list-disc pl-4 space-y-1">
                    {exp.bullets.filter(Boolean).map((bullet, idx) => (
                      <li key={idx} className="text-[11px] leading-relaxed text-slate-700">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        );

      case 'education':
        if (!resume.education.length) return null;
        return (
          <section key={key} className="mb-4">
            <h3
              className="text-[11px] font-bold uppercase tracking-wider pb-1 mb-2 border-b"
              style={{ color: accent, borderColor: `${accent}33` }}
            >
              Education
            </h3>
            <div className="space-y-2">
              {resume.education.map((edu) => (
                <div key={edu.id} className="flex items-baseline justify-between gap-2">
                  <div>
                    <p className="text-[11.5px] font-bold text-slate-900">
                      {edu.degree} in {edu.field}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {edu.institution}
                      {edu.gpa ? ` · GPA ${edu.gpa}` : ''}
                      {edu.highlights ? ` · ${edu.highlights}` : ''}
                    </p>
                  </div>
                  <span className="text-[10.5px] text-slate-500 tabular-nums shrink-0">
                    {edu.startDate} – {edu.endDate}
                  </span>
                </div>
              ))}
            </div>
          </section>
        );

      case 'technicalSkills':
        if (!resume.technicalSkills.length) return null;
        return (
          <section key={key} className="mb-4">
            <h3
              className="text-[11px] font-bold uppercase tracking-wider pb-1 mb-2 border-b"
              style={{ color: accent, borderColor: `${accent}33` }}
            >
              Technical Skills
            </h3>
            <p className="text-[11px] leading-relaxed text-slate-700">
              {resume.technicalSkills.join(' · ')}
            </p>
          </section>
        );

      case 'softSkills':
        if (!resume.softSkills.length) return null;
        return (
          <section key={key} className="mb-4">
            <h3
              className="text-[11px] font-bold uppercase tracking-wider pb-1 mb-2 border-b"
              style={{ color: accent, borderColor: `${accent}33` }}
            >
              Core Competencies
            </h3>
            <p className="text-[11px] leading-relaxed text-slate-700">
              {resume.softSkills.join(' · ')}
            </p>
          </section>
        );

      case 'projects':
        if (!resume.projects.length) return null;
        return (
          <section key={key} className="mb-4">
            <h3
              className="text-[11px] font-bold uppercase tracking-wider pb-1 mb-2 border-b"
              style={{ color: accent, borderColor: `${accent}33` }}
            >
              Selected Projects
            </h3>
            <div className="space-y-2">
              {resume.projects.map((proj) => (
                <div key={proj.id}>
                  <p className="text-[11.5px] font-bold text-slate-900">
                    {proj.name}
                    {proj.techStack.length ? (
                      <span className="font-normal text-slate-500">
                        {' '}
                        · {proj.techStack.join(', ')}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[11px] leading-relaxed text-slate-700">{proj.description}</p>
                </div>
              ))}
            </div>
          </section>
        );

      case 'certifications':
        if (!resume.certifications.length) return null;
        return (
          <section key={key} className="mb-4">
            <h3
              className="text-[11px] font-bold uppercase tracking-wider pb-1 mb-2 border-b"
              style={{ color: accent, borderColor: `${accent}33` }}
            >
              Certifications
            </h3>
            <div className="space-y-1">
              {resume.certifications.map((cert) => (
                <p key={cert.id} className="text-[11px] text-slate-700">
                  <span className="font-semibold text-slate-900">{cert.name}</span> · {cert.issuer} ({cert.date})
                </p>
              ))}
            </div>
          </section>
        );

      case 'languages':
        if (!resume.languages.length) return null;
        return (
          <section key={key} className="mb-4">
            <h3
              className="text-[11px] font-bold uppercase tracking-wider pb-1 mb-2 border-b"
              style={{ color: accent, borderColor: `${accent}33` }}
            >
              Languages
            </h3>
            <p className="text-[11px] text-slate-700">
              {resume.languages.map((l) => `${l.language} (${l.proficiency})`).join(' · ')}
            </p>
          </section>
        );

      case 'achievements':
        if (!resume.achievements.length) return null;
        return (
          <section key={key} className="mb-2">
            <h3
              className="text-[11px] font-bold uppercase tracking-wider pb-1 mb-2 border-b"
              style={{ color: accent, borderColor: `${accent}33` }}
            >
              Achievements
            </h3>
            <ul className="list-disc pl-4 space-y-1">
              {resume.achievements.filter(Boolean).map((a, idx) => (
                <li key={idx} className="text-[11px] text-slate-700">
                  {a}
                </li>
              ))}
            </ul>
          </section>
        );

      default:
        return null;
    }
  };

  const contactItems = [
    resume.personalInfo.email,
    resume.personalInfo.phone,
    resume.personalInfo.location,
    resume.personalInfo.linkedin,
    resume.personalInfo.website,
  ].filter(Boolean);

  const sidebarKeys: ResumeSectionKey[] = ['technicalSkills', 'softSkills', 'education', 'certifications', 'languages'];
  const mainKeys = resume.sectionOrder.filter((k) => !sidebarKeys.includes(k));
  const sideKeys = resume.sectionOrder.filter((k) => sidebarKeys.includes(k));

  return (
    <div
      className={`bg-white text-slate-900 border border-slate-200 shadow-sm rounded-lg overflow-hidden ${
        compact ? 'p-5' : 'p-7 sm:p-9'
      }`}
      style={{ fontFamily }}
    >
      {/* Header Zone */}
      <header
        className={`pb-4 mb-5 ${
          layout === 'editorial'
            ? 'border-b-2 border-slate-900'
            : 'border-b border-slate-200'
        }`}
      >
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
          {resume.personalInfo.fullName || 'Your Full Name'}
        </h2>
        {resume.personalInfo.headline && (
          <p className="text-xs sm:text-sm font-semibold mt-0.5" style={{ color: accent }}>
            {resume.personalInfo.headline}
          </p>
        )}
        {contactItems.length > 0 && (
          <p className="text-[10.5px] text-slate-500 mt-2 leading-relaxed">
            {contactItems.join('  ·  ')}
          </p>
        )}
      </header>

      {layout === 'sidebar' || layout === 'split' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className={layout === 'sidebar' ? 'sm:col-span-1 bg-slate-50 p-4 rounded-lg' : 'sm:col-span-1'}>
            {sideKeys.map(renderSection)}
          </div>
          <div className="sm:col-span-2">{mainKeys.map(renderSection)}</div>
        </div>
      ) : (
        <div>{resume.sectionOrder.map(renderSection)}</div>
      )}
    </div>
  );
}
