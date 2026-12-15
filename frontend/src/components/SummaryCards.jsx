import {
  Calendar,
  CircleCheck,
  Clock,
  Loader2,
  MapPin,
  Plus,
} from 'lucide-react';
import SaveErrorNotice from './SaveErrorNotice.jsx';
import { formatVisitDate } from '../utils/format.js';

function getPercentage(summary) {
  if (!summary || summary.total === 0) {
    return 0;
  }

  return Math.round((summary.visited / summary.total) * 100);
}

export default function SummaryCards({
  summary,
  nextVisit,
  onAddPlan,
  onMarkVisited,
  savingId,
  saveError,
  onRetrySave,
}) {
  const total = summary?.total ?? 0;
  const notVisited = summary?.notVisited ?? 0;
  const visited = summary?.visited ?? 0;
  const percentage = getPercentage(summary);
  const nextVisitSaving = Boolean(nextVisit && savingId === nextVisit.id);
  const nextVisitError =
    nextVisit && saveError?.id === nextVisit.id ? saveError : null;

  return (
    <>
      <section className="summary-grid" aria-label="Visit summary">
        <article className="card next-visit-card">
          <div className="next-visit-body">
            {nextVisit ? (
              <>
                <span className="pill pill-warn">
                  <Clock size={14} aria-hidden="true" />
                  Next visit
                </span>
                <h2 className="next-visit-name">{nextVisit.entity_name}</h2>
                <p className="meta-line">
                  <MapPin size={16} aria-hidden="true" />
                  <span>
                    {nextVisit.region} · {nextVisit.entity_type} ·{' '}
                    {nextVisit.segment}
                  </span>
                </p>
                <p className="meta-line">
                  <Calendar size={16} aria-hidden="true" />
                  <span>
                    {formatVisitDate(nextVisit.visit_date)} · Sales:{' '}
                    {nextVisit.sales_name}
                  </span>
                </p>
                <button
                  type="button"
                  className="btn btn-primary next-visit-action"
                  onClick={() => onMarkVisited(nextVisit.id, 'VISITED')}
                  disabled={nextVisitSaving}
                >
                  {nextVisitSaving ? (
                    <>
                      <Loader2 className="spin" size={18} aria-hidden="true" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <CircleCheck size={18} aria-hidden="true" />
                      <span>Mark visited</span>
                    </>
                  )}
                </button>
                {nextVisitError ? (
                  <div className="next-visit-error">
                    <SaveErrorNotice
                      message={nextVisitError.message}
                      onRetry={onRetrySave}
                    />
                  </div>
                ) : null}
              </>
            ) : (
              <div className="next-visit-empty">
                <span className="pill pill-warn">
                  <Clock size={14} aria-hidden="true" />
                  Next visit
                </span>
                <p className="next-visit-empty-text">
                  No upcoming visits scheduled
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={onAddPlan}
                >
                  <Plus size={18} aria-hidden="true" />
                  <span>Add plan</span>
                </button>
              </div>
            )}
          </div>
          <img
            className="next-visit-image"
            src="/images/visit-jakarta.jpg"
            alt=""
          />
        </article>

        <article className="card progress-card">
          <div className="progress-head">
            <b>Visit progress</b>
            <b className="progress-percent">{percentage}%</b>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percentage}
            aria-label="Visit progress"
          >
            <div
              className="progress-fill"
              style={{ width: `${percentage}%` }}
            />
          </div>
          <div className="progress-stats">
            <div>
              <b className="progress-stat-value">{total}</b>
              <div className="progress-stat-label">Total</div>
            </div>
            <div>
              <b className="progress-stat-value warn">{notVisited}</b>
              <div className="progress-stat-label">Not visited</div>
            </div>
            <div>
              <b className="progress-stat-value done">{visited}</b>
              <div className="progress-stat-label">Visited</div>
            </div>
          </div>
        </article>
      </section>

      <section className="summary-mobile" aria-label="Visit summary">
        {nextVisit ? (
          <div className="card nextvis-banner">
            <img src="/images/visit-jakarta.jpg" alt="" />
            <div className="nextvis-banner-overlay" aria-hidden="true" />
            <div className="nextvis-banner-content">
              <span className="pill pill-warn">Next visit</span>
              <b className="nextvis-banner-title">
                {nextVisit.entity_name} · {formatVisitDate(nextVisit.visit_date)}
              </b>
            </div>
          </div>
        ) : (
          <div className="card nextvis-banner-empty">
            <span className="pill pill-warn">
              <Clock size={14} aria-hidden="true" />
              Next visit
            </span>
            <p>No upcoming visits scheduled</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onAddPlan}
            >
              <Plus size={18} aria-hidden="true" />
              <span>Add plan</span>
            </button>
          </div>
        )}

        <div className="summary-tiles">
          <div className="card summary-tile">
            <b>{total}</b>
            <div className="muted">Visits</div>
          </div>
          <div className="card summary-tile summary-tile-warn">
            <b>{notVisited}</b>
            <div>Not visited</div>
          </div>
          <div className="card summary-tile summary-tile-done">
            <b>{visited}</b>
            <div>Visited</div>
          </div>
        </div>
      </section>
    </>
  );
}
