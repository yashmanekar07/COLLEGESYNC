import type { RiskLevel } from '../types/campus';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getCountdownText(dueIso: string, nowMs: number = Date.now()): {
  label: string;
  isOverdue: boolean;
  isUrgent: boolean;
} {
  const dueMs = new Date(dueIso).getTime();
  const diff = dueMs - nowMs;
  if (diff <= 0) {
    const pastHours = Math.floor(Math.abs(diff) / (1000 * 60 * 60));
    if (pastHours < 24) {
      return { label: `Overdue by ${Math.max(1, pastHours)}h`, isOverdue: true, isUrgent: true };
    }
    const pastDays = Math.floor(pastHours / 24);
    return { label: `Overdue by ${pastDays}d`, isOverdue: true, isUrgent: true };
  }
  const totalHours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days >= 1) {
    return {
      label: `${days}d ${hours}h left`,
      isOverdue: false,
      isUrgent: days <= 2,
    };
  }
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return {
    label: `${hours}h ${mins}m left`,
    isOverdue: false,
    isUrgent: true,
  };
}

export function getRiskLevel(attendancePct: number): RiskLevel {
  if (attendancePct < 75) return 'At-Risk';
  if (attendancePct < 80) return 'Warning';
  return 'Safe';
}

export function calculateAttendanceGuidance(attended: number, total: number): {
  percentage: number;
  classesNeededFor75: number;
  safeClassesToMiss: number;
} {
  if (total <= 0) {
    return { percentage: 100, classesNeededFor75: 0, safeClassesToMiss: 0 };
  }
  const percentage = (attended / total) * 100;
  if (percentage < 75) {
    // Solve (attended + x) / (total + x) >= 0.75 => x >= 3*total - 4*attended
    const needed = Math.max(0, Math.ceil(3 * total - 4 * attended));
    return { percentage, classesNeededFor75: needed, safeClassesToMiss: 0 };
  }
  // Solve attended / (total + y) >= 0.75 => y <= (4*attended - 3*total)/3
  const safe = Math.max(0, Math.floor((4 * attended - 3 * total) / 3));
  return { percentage, classesNeededFor75: 0, safeClassesToMiss: safe };
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Generates a valid downloadable PDF or document payload when downloading
 * seeded demo files that do not have a binary DataURL uploaded by the user.
 */
export function triggerDocumentDownload(
  fileName: string,
  title: string,
  description: string,
  dataUrl?: string
): void {
  if (dataUrl && dataUrl.startsWith('data:')) {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  // Construct a clean minimal valid PDF payload for seeded .pdf files, or plain text for docx/pptx demo previews
  const isPdf = fileName.toLowerCase().endsWith('.pdf');
  let blob: Blob;
  if (isPdf) {
    const safeTitle = title.replace(/[()\\]/g, '');
    const safeDesc = description.slice(0, 110).replace(/[()\\]/g, '');
    const streamContent = `BT\n/F1 16 Tf\n50 750 Td\n(CampusSync Document: ${safeTitle}) Tj\n0 -28 Td\n/F1 11 Tf\n(File: ${fileName.replace(/[()\\]/g, '')}) Tj\n0 -22 Td\n(${safeDesc}) Tj\nET`;
    const pdfString = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000${(streamContent.length + 291).toString().padStart(3, '0')} 00000 n \ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n500\n%%EOF`;
    blob = new Blob([pdfString], { type: 'application/pdf' });
  } else {
    const textPayload = `CampusSync Academic Resource\nTitle: ${title}\nFile: ${fileName}\n\nSummary:\n${description}\n`;
    blob = new Blob([textPayload], { type: 'application/octet-stream' });
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCsvFile(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
