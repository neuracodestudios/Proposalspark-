import type { ProposalOutput } from '../types';
import type { FabricationWarning } from '../ai/core/guard';

export function ProposalEditor({
  proposal,
  onChange,
  warnings,
}: {
  proposal: ProposalOutput;
  onChange: (next: ProposalOutput) => void;
  warnings?: FabricationWarning[];
}) {
  const updateSection = (id: string, content: string) => {
    const nextSections = proposal.sections.map((s) => (s.id === id ? { ...s, content } : s));
    const markdown = nextSections.map((s) => `## ${s.title}\n\n${s.content}`).join('\n\n');
    onChange({ ...proposal, sections: nextSections, markdown });
  };

  return (
    <div className="editor">
      {warnings && warnings.length > 0 && (
        <div className="warning-banner">
          <strong>Review before sending:</strong>
          <ul>
            {warnings.map((w, i) => (
              <li key={i}>
                {w.pattern}: "{w.excerpt}"
              </li>
            ))}
          </ul>
          <span>These look like unverified claims. Remove them or replace with something you actually supplied.</span>
        </div>
      )}
      {proposal.sections.map((section) => (
        <div className="editor-section" key={section.id}>
          <label htmlFor={`section-${section.id}`}>{section.title}</label>
          <textarea
            id={`section-${section.id}`}
            value={section.content}
            onChange={(e) => updateSection(section.id, e.target.value)}
            rows={Math.min(10, Math.max(3, Math.ceil(section.content.length / 70)))}
          />
        </div>
      ))}
    </div>
  );
}
