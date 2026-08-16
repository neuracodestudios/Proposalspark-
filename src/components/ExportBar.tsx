import { useState } from 'react';
import { Copy, FileDown, FileText, Check } from 'lucide-react';
import type { ProposalOutput } from '../types';
import { copyProposalToClipboard, exportProposalToDocx, exportProposalToPdf } from '../lib/export';

export function ExportBar({ proposal, filename }: { proposal: ProposalOutput; filename: string }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCopy = async () => {
    try {
      await copyProposalToClipboard(proposal);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not copy to clipboard.');
    }
  };

  const handlePdf = () => {
    try {
      exportProposalToPdf(proposal, filename);
    } catch {
      setError('PDF export failed.');
    }
  };

  const handleDocx = async () => {
    try {
      await exportProposalToDocx(proposal, filename);
    } catch {
      setError('DOCX export failed.');
    }
  };

  return (
    <div className="export-bar">
      <button className="secondary" onClick={handleCopy}>
        {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copied' : 'Copy'}
      </button>
      <button className="secondary" onClick={handlePdf}>
        <FileDown size={16} /> Export PDF
      </button>
      <button className="secondary" onClick={handleDocx}>
        <FileText size={16} /> Export DOCX
      </button>
      {error && <span className="error-text">{error}</span>}
    </div>
  );
}
