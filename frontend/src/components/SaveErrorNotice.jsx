import { TriangleAlert } from 'lucide-react';

export default function SaveErrorNotice({ message, onRetry }) {
  return (
    <div className="save-error" role="alert">
      <span className="save-error-text">
        <TriangleAlert size={16} aria-hidden="true" />
        {message}
      </span>
      <button type="button" className="link-btn" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
