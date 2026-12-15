import { MapPin } from 'lucide-react';
import ActivityAction from './ActivityAction.jsx';
import StatusPill from './StatusPill.jsx';
import { formatVisitDate, getInitial } from '../utils/format.js';

export default function ActivityTable({
  items,
  currentUserId,
  savingId,
  saveError,
  onStatusChange,
  onRetrySave,
}) {
  return (
    <div className="card table-card">
      <div className="table-scroll">
        <div className="activity-table" role="table" aria-label="Visit plans">
          <div className="activity-row activity-head" role="row">
            <span role="columnheader">Entity</span>
            <span role="columnheader">Segment</span>
            <span role="columnheader">Region</span>
            <span role="columnheader">Date</span>
            <span role="columnheader">Sales</span>
            <span role="columnheader">Status</span>
            <span role="columnheader">Action</span>
          </div>

          {items.map((item) => (
            <div className="activity-row" role="row" key={item.id}>
              <div className="cell-entity" role="cell">
                <span className="tile" aria-hidden="true">
                  {getInitial(item.entity_name)}
                </span>
                <div>
                  <div className="cell-entity-name">{item.entity_name}</div>
                  <div className="cell-entity-type">{item.entity_type}</div>
                </div>
              </div>

              <span role="cell">
                <span className="chip">{item.segment}</span>
              </span>

              <span className="cell-region" role="cell">
                <MapPin size={16} aria-hidden="true" />
                {item.region}
              </span>

              <span role="cell">{formatVisitDate(item.visit_date)}</span>

              <span role="cell">{item.sales_name}</span>

              <span role="cell">
                <StatusPill status={item.status} />
              </span>

              <div className="cell-action" role="cell">
                <ActivityAction
                  item={item}
                  currentUserId={currentUserId}
                  saving={savingId === item.id}
                  saveError={saveError}
                  onStatusChange={onStatusChange}
                  onRetrySave={onRetrySave}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
