import { jsPDF } from 'jspdf';
import { Project, ProjectPhase } from '../types';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

interface ScheduledPhaseInfo {
  index: number;
  phase: ProjectPhase;
  startDate: Date;
  endDate: Date;
  durationDays: number;
}

function parseSafeDate(value?: string): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function sanitizeFileName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'project';
}

function computeProjectSchedule(project: Project): {
  phases: ScheduledPhaseInfo[];
  projectStart: Date;
  projectEnd: Date;
  completionPct: number;
  completedCount: number;
  totalFiles: number;
} {
  const phases = project.phases || [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const parsedDeadline = parseSafeDate(project.deadline);
  const defaultSpan = Math.max(28, (phases.length || 1) * 9);
  const projectEnd = parsedDeadline
    ? new Date(parsedDeadline.getTime())
    : addDays(today, defaultSpan);
  projectEnd.setHours(0, 0, 0, 0);

  const projectStart = addDays(projectEnd, -defaultSpan);
  projectStart.setHours(0, 0, 0, 0);

  const totalDays = Math.max(
    Math.round((projectEnd.getTime() - projectStart.getTime()) / MS_PER_DAY),
    7
  );

  const count = phases.length;
  const scheduled: ScheduledPhaseInfo[] = phases.map((phase, idx) => {
    const explicitStart = parseSafeDate(phase.startDate);
    const explicitEnd = parseSafeDate(phase.endDate);

    let startOffset: number;
    let duration: number;

    if (explicitStart && explicitEnd && explicitEnd >= explicitStart) {
      startOffset = Math.max(
        0,
        Math.round((explicitStart.getTime() - projectStart.getTime()) / MS_PER_DAY)
      );
      duration = Math.max(
        1,
        Math.round((explicitEnd.getTime() - explicitStart.getTime()) / MS_PER_DAY)
      );
    } else {
      const segment = totalDays / Math.max(count, 1);
      const overlap = count > 1 ? Math.min(2, Math.floor(segment * 0.15)) : 0;
      const rawStart = Math.round(idx * segment) - (idx > 0 ? overlap : 0);
      const rawEnd =
        idx === count - 1
          ? totalDays
          : Math.min(totalDays, Math.round((idx + 1) * segment) + overlap);
      startOffset = Math.max(0, rawStart);
      duration = Math.max(2, rawEnd - startOffset);
    }

    const endOffset = Math.min(totalDays, startOffset + duration);
    return {
      index: idx,
      phase,
      startDate: addDays(projectStart, startOffset),
      endDate: addDays(projectStart, endOffset),
      durationDays: duration,
    };
  });

  const completedCount = phases.filter((p) => p.status === 'Completed').length;
  const inProgressCount = phases.filter((p) => p.status === 'In Progress').length;
  const completionPct =
    count > 0
      ? Math.round(((completedCount + inProgressCount * 0.5) / count) * 100)
      : 0;
  const totalFiles = phases.reduce((sum, p) => sum + (p.files?.length || 0), 0);

  return {
    phases: scheduled,
    projectStart,
    projectEnd,
    completionPct,
    completedCount,
    totalFiles,
  };
}

function escapeCsvCell(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportProjectAsCSV(project: Project): void {
  const {
    phases,
    projectStart,
    projectEnd,
    completionPct,
    completedCount,
    totalFiles,
  } = computeProjectSchedule(project);

  const exportedAt = new Date().toISOString().split('T')[0];

  const rows: Array<Array<string | number>> = [
    ['Project Report Summary', ''],
    ['Project ID', project.id],
    ['Project Title', project.title],
    ['Client Name', project.clientName],
    ['Service Type', project.serviceType],
    ['Status', project.status],
    ['Budget (USD)', project.budget],
    ['Timeline Window', `${formatDate(projectStart)} - ${formatDate(projectEnd)}`],
    ['Deadline', project.deadline],
    ['Last Updated', project.lastUpdated],
    ['Overall Completion', `${completionPct}%`],
    ['Milestones Completed', `${completedCount} of ${phases.length}`],
    ['Total Deliverables', totalFiles],
    ['Exported Date', exportedAt],
    [],
    [
      'Phase #',
      'Phase Title',
      'Status',
      'Target Start Date',
      'Target End Date',
      'Duration (Days)',
      'Description',
      'Deliverables Count',
      'Attached Files',
    ],
  ];

  if (phases.length === 0) {
    rows.push(['-', 'No phases defined', '-', '-', '-', 0, '', 0, '']);
  } else {
    phases.forEach(({ index, phase, startDate, endDate, durationDays }) => {
      const filesSummary = (phase.files || [])
        .map((f) => `${f.name} (${f.type.toUpperCase()})`)
        .join('; ');

      rows.push([
        index + 1,
        phase.title,
        phase.status,
        formatDate(startDate),
        formatDate(endDate),
        durationDays,
        phase.description || '',
        phase.files?.length || 0,
        filesSummary,
      ]);
    });
  }

  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFileName(project.title)}-${exportedAt}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportProjectAsPDF(project: Project): void {
  const {
    phases,
    projectStart,
    projectEnd,
    completionPct,
    completedCount,
    totalFiles,
  } = computeProjectSchedule(project);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  const exportedAt = formatDate(new Date());

  // Header Banner
  doc.setFillColor(15, 23, 42); // navy-900
  doc.rect(0, 0, pageWidth, 40, 'F');
  doc.setFillColor(37, 99, 235); // cobalt-600 accent bar
  doc.rect(0, 38, pageWidth, 2, 'F');

  doc.setTextColor(147, 197, 253);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('BONNIFACE PORTAL  •  PROJECT REPORT', margin, 13);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  const titleLines = doc.splitTextToSize(project.title, contentWidth - 40);
  doc.text(titleLines[0] || 'Project Report', margin, 23);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`ID: ${project.id}   |   Exported: ${exportedAt}`, margin, 32);

  let y = 50;

  // Executive Summary Card
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 42, 3, 3, 'FD');

  const col1X = margin + 5;
  const col2X = margin + contentWidth / 2 + 3;

  const drawMetaField = (label: string, value: string, xPos: number, yPos: number) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(label.toUpperCase(), xPos, yPos);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(value, xPos, yPos + 5);
  };

  drawMetaField('Client', project.clientName || 'N/A', col1X, y + 8);
  drawMetaField('Service Type', project.serviceType, col2X, y + 8);
  drawMetaField('Status', project.status, col1X, y + 20);
  drawMetaField('Budget', `$${project.budget.toLocaleString()}`, col2X, y + 20);
  drawMetaField(
    'Timeline',
    `${formatDate(projectStart)} – ${formatDate(projectEnd)}`,
    col1X,
    y + 32
  );
  drawMetaField(
    'Milestones & Files',
    `${completedCount}/${phases.length} Completed  •  ${totalFiles} Files`,
    col2X,
    y + 32
  );

  y += 50;

  // Overall Progress Bar
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Overall Roadmap Completion', margin, y);
  doc.setTextColor(37, 99, 235);
  doc.text(`${completionPct}%`, pageWidth - margin, y, { align: 'right' });

  y += 3;
  doc.setFillColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 3.5, 1.5, 1.5, 'F');
  if (completionPct > 0) {
    doc.setFillColor(37, 99, 235);
    doc.roundedRect(
      margin,
      y,
      Math.max(4, (contentWidth * completionPct) / 100),
      3.5,
      1.5,
      1.5,
      'F'
    );
  }

  y += 12;

  // Phases Section Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Phases & Milestones Breakdown', margin, y);
  y += 6;

  if (phases.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('No phases have been defined for this project yet.', margin, y + 4);
  } else {
    phases.forEach(({ index, phase, startDate, endDate, durationDays }) => {
      const descLines = doc.splitTextToSize(
        phase.description || 'No description provided.',
        contentWidth - 10
      );
      const files = phase.files || [];
      const cardHeight =
        22 + descLines.length * 4.5 + (files.length > 0 ? 6 + files.length * 4.5 : 0);

      if (y + cardHeight > pageHeight - 20) {
        doc.addPage();
        y = 18;
      }

      // Phase card container
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, contentWidth, cardHeight, 2.5, 2.5, 'FD');

      // Left status stripe
      const statusRgb: [number, number, number] =
        phase.status === 'Completed'
          ? [16, 185, 129]
          : phase.status === 'In Progress'
          ? [59, 130, 246]
          : [148, 163, 184];
      doc.setFillColor(...statusRgb);
      doc.rect(margin, y, 2, cardHeight, 'F');

      // Phase title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      const heading = `${index + 1}. ${phase.title}`;
      doc.text(heading, margin + 6, y + 7);

      // Status text on right
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...statusRgb);
      doc.text(phase.status.toUpperCase(), pageWidth - margin - 5, y + 7, {
        align: 'right',
      });

      // Schedule window
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Schedule: ${formatDate(startDate)} – ${formatDate(endDate)} (${durationDays} days)`,
        margin + 6,
        y + 12.5
      );

      // Description
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      doc.text(descLines, margin + 6, y + 18.5);

      // Deliverables list
      if (files.length > 0) {
        let fileY = y + 18.5 + descLines.length * 4.5 + 2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(`ATTACHED DELIVERABLES (${files.length}):`, margin + 6, fileY);
        fileY += 4.5;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(37, 99, 235);
        files.forEach((file) => {
          doc.text(
            `• ${file.name}  (${file.type.toUpperCase()} • ${file.date})`,
            margin + 8,
            fileY
          );
          fileY += 4.5;
        });
      }

      y += cardHeight + 5;
    });
  }

  // Page Footers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Bonniface Portal • External Project Report', margin, pageHeight - 8);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 8, {
      align: 'right',
    });
  }

  const fileDate = new Date().toISOString().split('T')[0];
  doc.save(`${sanitizeFileName(project.title)}-${fileDate}.pdf`);
}
