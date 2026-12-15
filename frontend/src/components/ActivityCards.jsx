import { Calendar, MapPin, User } from 'lucide-react';
import ActivityAction from './ActivityAction.jsx';
import StatusPill from './StatusPill.jsx';
import { formatVisitDate, getInitial } from '../utils/format.js';

export default function ActivityCards({
  items,
  currentUserId,
  savingId,
  saveError,
  onStatusChange,
  onRetrySave,
}) {
  return (
    <div className="activity-cards">
      {items.map((item) => (
        <article className="card activity-card" key={item.id}>
          <div className="activity-card-head">
            <span className="tile" aria-hidden="true">
              {getInitial(item.entity_name)}
            </span>
            <div className="activity-card-title">
              <b>{item.entity_name}</b>
              <div className="activity-card-type">
                {item.entity_type} · {item.segment}
              </div>
            </div>
            <StatusPill status={item.status} />
          </div>

          <div className="activity-card-meta">
            <span>
              <MapPin size={16} aria-hidden="true" />
              {item.region}
            </span>
            <span>
              <Calendar size={16} aria-hidden="true" />
              {formatVisitDate(item.visit_date)}
            </span>
            <span>
              <User size={16} aria-hidden="true" />
              {item.sales_name}
            </span>
          </div>

          <ActivityAction
            item={item}
            currentUserId={currentUserId}
            saving={savingId === item.id}
            saveError={saveError}
            onStatusChange={onStatusChange}
            onRetrySave={onRetrySave}
            fullWidth
          />
        </article>
      ))}
    </div>
  );
}
