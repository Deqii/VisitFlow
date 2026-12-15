import { Check } from 'lucide-react';

export default function StatusPill({ status }) {
  if (status === 'VISITED') {
    return (
      <span className="pill pill-done">
        <Check size={14} aria-hidden="true" />
        Visited
      </span>
    );
  }

  return (
    <span className="pill pill-warn">
      <span className="pill-ring" aria-hidden="true" />
      Not visited
    </span>
  );
}
