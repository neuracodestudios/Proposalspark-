import { jsPDF } from 'jspdf';
import { Document, HeadingLevel, Packer, Paragraph } from 'docx';
import type { ProposalOutput } from '../types';

export async function copyProposalToClipboard(proposal: ProposalOutput): Promise<void> {
  await navigator.clipboard.writeText(proposal.markdown);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportProposalToPdf(proposal: ProposalOutput, filename: string): void {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const marginX = 56;
  const pageHeight = doc.internal.pageSize.getHeight();
  const maxWidth = doc.internal.pageSize.getWidth() - marginX * 2;
  let y = 64;

  for (const section of proposal.sections) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    const titleLines = doc.splitTextToSize(section.title, maxWidth);
    if (y + titleLines.length * 16 > pageHeight - 56) {
      doc.addPage();
      y = 64;
    }
    doc.text(titleLines, marginX, y);
    y += titleLines.length * 16 + 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    const bodyLines = doc.splitTextToSize(section.content, maxWidth);
    for (const line of bodyLines) {
      if (y > pageHeight - 56) {
        doc.addPage();
        y = 64;
      }
      doc.text(line, marginX, y);
      y += 15;
    }
    y += 14;
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export async function exportProposalToDocx(proposal: ProposalOutput, filename: string): Promise<void> {
  const children: Paragraph[] = [];

  for (const section of proposal.sections) {
    children.push(
      new Paragraph({ text: section.title, heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 120 } })
    );
    for (const line of section.content.split('\n')) {
      if (line.trim()) {
        children.push(new Paragraph({ text: line, spacing: { after: 80 } }));
      }
    }
  }

  const doc = new Document({ sections: [{ properties: {}, children }] });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, filename.endsWith('.docx') ? filename : `${filename}.docx`);
}
