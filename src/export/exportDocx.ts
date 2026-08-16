/**
 * exportDocx.ts
 *
 * Real DOCX generation (directive §17) using the `docx` library — client-
 * side, no server round trip needed. Produces an actual .docx file with
 * proper heading styles, not a renamed .txt or raw markdown dump.
 */
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from "docx";
import { saveAs } from "file-saver";
import type { ProposalSection } from "../ai/schemas";

export interface DocxExportOptions {
  title: string;
  clientName?: string;
  providerName?: string;
  date?: Date;
  sections: ProposalSection[];
}

function paragraphsFromBody(body: string): Paragraph[] {
  return body
    .split("\n")
    .map(
      (line) =>
        new Paragraph({
          children: [new TextRun(line || " ")],
          spacing: { after: 120 },
        })
    );
}

export async function buildProposalDocx(opts: DocxExportOptions): Promise<Blob> {
  const { title, clientName, providerName, date = new Date(), sections } = opts;

  const children: Paragraph[] = [
    new Paragraph({
      text: title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 200 },
    }),
  ];

  const metaLines = [
    clientName && `Client: ${clientName}`,
    providerName && `Prepared by: ${providerName}`,
    `Date: ${date.toLocaleDateString()}`,
  ].filter(Boolean) as string[];

  if (metaLines.length) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: metaLines.join("   ·   "), color: "666666", size: 20 })],
        spacing: { after: 300 },
      })
    );
  }

  for (const section of sections) {
    children.push(
      new Paragraph({
        text: section.title,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 300, after: 120 },
      })
    );
    children.push(...paragraphsFromBody(section.content));
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
    styles: {
      default: {
        document: {
          run: { font: "Calibri", size: 22 },
        },
      },
    },
  });

  return Packer.toBlob(doc);
}

export async function downloadProposalDocx(opts: DocxExportOptions): Promise<void> {
  const blob = await buildProposalDocx(opts);
  const filename = `${opts.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "proposal"}.docx`;
  saveAs(blob, filename);
}
