import { CircleCheck, Loader2, Lock, Undo2 } from 'lucide-react';
import SaveErrorNotice from './SaveErrorNotice.jsx';

export default function ActivityAction({
  item,
  currentUserId,
  saving,
  saveError,
  onStatusChange,
  onRetrySave,
  fullWidth = false,
}) {
  if (item.sales_id !== currentUserId) {
    return (
      <span className="owner-lock">
        <Lock size={14} aria-hidden="true" />
        Only {item.sales_name} can edit
      </span>
    );
  }

  const nextStatus = item.status === 'VISITED' ? 'NOT_VISITED' : 'VISITED';
  const label =
    nextStatus === 'VISITED' ? 'Mark visited' : 'Mark not visited';
  const Icon = nextStatus === 'VISITED' ? CircleCheck : Undo2;

  return (
    <div className={`activity-action${fullWidth ? ' activity-action-full' : ''}`}>
      <button
        type="button"
        className="btn btn-secondary row-action"
        onClick={() => onStatusChange(item.id, nextStatus)}
        disabled={saving}
        aria-busy={saving}
      >
        {saving ? (
          <>
            <Loader2 className="spin" size={18} aria-hidden="true" />
            <span>Saving...</span>
          </>
        ) : (
          <>
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </>
        )}
      </button>

      {saveError?.id === item.id ? (
        <SaveErrorNotice message={saveError.message} onRetry={onRetrySave} />
      ) : null}
    </div>
  );
}
