import { jsPDF } from 'jspdf';
import type { CoverLetterDocument, ResumeDocument } from '../types/career';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [30, 64, 175];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [Number.isNaN(r) ? 30 : r, Number.isNaN(g) ? 64 : g, Number.isNaN(b) ? 175 : b];
}

export function downloadResumePdf(resume: ResumeDocument): void {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 46;
  const maxWidth = pageWidth - margin * 2;
  const [ar, ag, ab] = hexToRgb(resume.accentColor || '#1E40AF');
  const fontBase = resume.fontFamily === 'Georgia' ? 'times' : resume.fontFamily === 'JetBrains Mono' ? 'courier' : 'helvetica';

  let y = 50;

  const ensureSpace = (needed = 40) => {
    if (y + needed > pageHeight - 46) {
      doc.addPage();
      y = 50;
    }
  };

  const addSectionHeader = (title: string) => {
    ensureSpace(34);
    y += 8;
    doc.setFont(fontBase, 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(ar, ag, ab);
    doc.text(title.toUpperCase(), margin, y);
    y += 5;
    doc.setDrawColor(ar, ag, ab);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
    doc.setTextColor(15, 23, 42);
  };

  const writeWrapped = (text: string, fontSize = 10, style: 'normal' | 'bold' | 'italic' = 'normal', color: [number, number, number] = [30, 41, 59], lineHeight = 14) => {
    if (!text.trim()) return;
    doc.setFont(fontBase, style);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight + 6);
      doc.text(line, margin, y);
      y += lineHeight;
    }
  };

  // Header
  doc.setFont(fontBase, 'bold');
  doc.setFontSize(22);
  doc.setTextColor(11, 22, 44);
  doc.text(resume.personalInfo.fullName || 'Candidate Name', margin, y);
  y += 18;

  if (resume.personalInfo.headline) {
    doc.setFont(fontBase, 'normal');
    doc.setFontSize(11.5);
    doc.setTextColor(ar, ag, ab);
    doc.text(resume.personalInfo.headline, margin, y);
    y += 16;
  }

  const contacts = [
    resume.personalInfo.email,
    resume.personalInfo.phone,
    resume.personalInfo.location,
    resume.personalInfo.linkedin,
    resume.personalInfo.website,
  ].filter(Boolean);

  if (contacts.length) {
    writeWrapped(contacts.join('  ·  '), 9, 'normal', [71, 85, 105], 12);
    y += 4;
  }

  for (const section of resume.sectionOrder) {
    if (section === 'summary' && resume.summary.trim()) {
      addSectionHeader('Professional Summary');
      writeWrapped(resume.summary, 10, 'normal', [30, 41, 59], 14);
    }

    if (section === 'experience' && resume.experience.length) {
      addSectionHeader('Work Experience');
      for (const exp of resume.experience) {
        ensureSpace(44);
        doc.setFont(fontBase, 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(15, 23, 42);
        doc.text(`${exp.role} — ${exp.company}`, margin, y);
        const dateStr = `${exp.startDate} – ${exp.current ? 'Present' : exp.endDate}`;
        doc.setFont(fontBase, 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(100, 116, 139);
        const dateWidth = doc.getTextWidth(dateStr);
        doc.text(dateStr, pageWidth - margin - dateWidth, y);
        y += 14;
        if (exp.location) {
          doc.text(exp.location, margin, y);
          y += 13;
        }
        for (const bullet of exp.bullets) {
          if (bullet.trim()) {
            writeWrapped(`•  ${bullet}`, 9.75, 'normal', [30, 41, 59], 13.5);
          }
        }
        y += 6;
      }
    }

    if (section === 'education' && resume.education.length) {
      addSectionHeader('Education');
      for (const edu of resume.education) {
        ensureSpace(32);
        doc.setFont(fontBase, 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(15, 23, 42);
        doc.text(`${edu.degree} in ${edu.field}`, margin, y);
        const dateStr = `${edu.startDate} – ${edu.endDate}`;
        doc.setFont(fontBase, 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(100, 116, 139);
        doc.text(dateStr, pageWidth - margin - doc.getTextWidth(dateStr), y);
        y += 14;
        writeWrapped(
          `${edu.institution}${edu.gpa ? ` · GPA: ${edu.gpa}` : ''}${edu.highlights ? ` · ${edu.highlights}` : ''}`,
          9.5,
          'normal',
          [71, 85, 105],
          13
        );
        y += 4;
      }
    }

    if (section === 'technicalSkills' && resume.technicalSkills.length) {
      addSectionHeader('Technical Skills');
      writeWrapped(resume.technicalSkills.join('  ·  '), 9.75, 'normal', [30, 41, 59], 14);
    }

    if (section === 'softSkills' && resume.softSkills.length) {
      addSectionHeader('Core Competencies');
      writeWrapped(resume.softSkills.join('  ·  '), 9.75, 'normal', [30, 41, 59], 14);
    }

    if (section === 'projects' && resume.projects.length) {
      addSectionHeader('Selected Projects');
      for (const proj of resume.projects) {
        ensureSpace(34);
        writeWrapped(
          `${proj.name}${proj.role ? ` (${proj.role})` : ''}${proj.techStack.length ? ` — ${proj.techStack.join(', ')}` : ''}`,
          10,
          'bold',
          [15, 23, 42],
          14
        );
        writeWrapped(proj.description, 9.5, 'normal', [51, 65, 85], 13.5);
        y += 4;
      }
    }

    if (section === 'certifications' && resume.certifications.length) {
      addSectionHeader('Certifications');
      for (const cert of resume.certifications) {
        writeWrapped(`${cert.name} · ${cert.issuer} (${cert.date})`, 9.75, 'normal', [30, 41, 59], 13.5);
      }
    }

    if (section === 'languages' && resume.languages.length) {
      addSectionHeader('Languages');
      writeWrapped(
        resume.languages.map((l) => `${l.language} (${l.proficiency})`).join('  ·  '),
        9.75,
        'normal',
        [30, 41, 59],
        13.5
      );
    }

    if (section === 'achievements' && resume.achievements.length) {
      addSectionHeader('Achievements');
      for (const ach of resume.achievements) {
        writeWrapped(`•  ${ach}`, 9.75, 'normal', [30, 41, 59], 13.5);
      }
    }
  }

  const safeName = (resume.title || resume.personalInfo.fullName || 'resume')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  doc.save(`${safeName}.pdf`);
}

export function downloadCoverLetterPdf(letter: Pick<CoverLetterDocument, 'companyName' | 'jobTitle' | 'content'>): void {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 56;
  const maxWidth = pageWidth - margin * 2;
  let y = 64;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(11, 22, 44);
  doc.text(`Application: ${letter.jobTitle}`, margin, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(30, 64, 175);
  doc.text(letter.companyName, margin, y);
  y += 12;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 26;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(30, 41, 59);

  const paragraphs = letter.content.split(/\n\s*\n/);
  for (const para of paragraphs) {
    const lines = doc.splitTextToSize(para.trim(), maxWidth) as string[];
    for (const line of lines) {
      if (y > pageHeight - 56) {
        doc.addPage();
        y = 56;
      }
      doc.text(line, margin, y);
      y += 15.5;
    }
    y += 10;
  }

  const safeName = `cover-letter-${letter.companyName}-${letter.jobTitle}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  doc.save(`${safeName}.pdf`);
}
