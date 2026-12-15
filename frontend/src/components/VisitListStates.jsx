import { Loader2, RefreshCw, Search, TriangleAlert } from 'lucide-react';
import { getFilterChipLabels } from '../utils/format.js';

export function VisitListLoading() {
  return (
    <div className="card visit-state" aria-live="polite" aria-busy="true">
      <p className="loading-label">
        <Loader2 className="spin" size={18} aria-hidden="true" />
        <span>Loading visits...</span>
      </p>

      <ul className="skeleton-list">
        {[80, 65, 75].map((width) => (
          <li className="skeleton-row" key={width}>
            <span className="skeleton-tile" aria-hidden="true" />
            <span className="skeleton-lines" aria-hidden="true">
              <span
                className="skeleton-line"
                style={{ width: `${width}%` }}
              />
              <span
                className="skeleton-line"
                style={{ width: `${Math.round(width * 0.62)}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function VisitListEmpty({ filters, onReset }) {
  const chips = getFilterChipLabels(filters);

  return (
    <div className="card visit-state state-centered">
      <div className="state-icon" aria-hidden="true">
        <Search size={30} />
      </div>
      <p className="state-title">No matching visits</p>

      {chips.length > 0 ? (
        <>
          <p className="state-text">Active filters:</p>
          <div className="state-chips">
            {chips.map((label) => (
              <span className="chip" key={label}>
                {label}
              </span>
            ))}
          </div>
        </>
      ) : null}

      <button
        type="button"
        className="btn empty-reset"
        onClick={onReset}
      >
        <RefreshCw size={18} aria-hidden="true" />
        <span>Reset filters</span>
      </button>
    </div>
  );
}

export function VisitListError({ onRetry }) {
  return (
    <div className="card visit-state state-centered" role="alert">
      <div className="state-icon state-icon-danger" aria-hidden="true">
        <TriangleAlert size={30} />
      </div>
      <p className="state-title">Visits could not be loaded</p>
      <p className="state-text">
        The server is not responding. Check your connection, then try again.
      </p>
      <button type="button" className="btn btn-primary empty-reset" onClick={onRetry}>
        <RefreshCw size={18} aria-hidden="true" />
        <span>Try again</span>
      </button>
    </div>
  );
}
