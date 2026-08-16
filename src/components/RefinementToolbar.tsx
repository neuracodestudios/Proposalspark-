import { useState } from 'react';
import type { RefinementCommand } from '../types';

const PRESETS: { command: RefinementCommand; label: string }[] = [
  { command: 'make_more_persuasive', label: 'More persuasive' },
  { command: 'strengthen_opening', label: 'Strengthen opening' },
  { command: 'focus_on_roi', label: 'Focus on ROI' },
  { command: 'add_milestones', label: 'Add milestones' },
  { command: 'improve_cta', label: 'Improve CTA' },
  { command: 'make_more_concise', label: 'More concise' },
  { command: 'make_more_professional', label: 'More senior' },
  { command: 'remove_generic_language', label: 'Remove generic language' },
];

export function RefinementToolbar({
  busy,
  onRefine,
}: {
  busy: boolean;
  onRefine: (command: RefinementCommand, customInstruction?: string) => void;
}) {
  const [custom, setCustom] = useState('');

  return (
    <div className="refine-toolbar">
      <div className="refine-presets">
        {PRESETS.map((p) => (
          <button key={p.command} className="chip" disabled={busy} onClick={() => onRefine(p.command)}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="refine-custom">
        <input
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Or describe a custom edit, e.g. 'make this sound more confident'"
          disabled={busy}
        />
        <button
          className="secondary"
          disabled={busy || !custom.trim()}
          onClick={() => {
            onRefine('custom', custom.trim());
            setCustom('');
          }}
        >
          {busy ? 'Refining…' : 'Apply'}
        </button>
      </div>
    </div>
  );
}
