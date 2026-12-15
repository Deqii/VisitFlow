import { useEffect, useState } from 'react';
import {
  Calendar,
  Filter,
  RefreshCw,
  Search,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  formatDateRange,
  getActiveFilterCount,
  statusLabel,
} from '../utils/format.js';

const SEGMENT_OPTIONS = [
  { value: 'All', label: 'All' },
  { value: 'B2G', label: 'B2G' },
  { value: 'B2B', label: 'B2B' },
];

const STATUS_OPTIONS = [
  { value: 'All', label: 'All' },
  { value: 'NOT_VISITED', label: 'Not visited' },
  { value: 'VISITED', label: 'Visited' },
];

function Segmented({ label, options, value, onChange }) {
  return (
    <div>
      <span className="fb-label">{label}</span>
      <div className="sg" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={value === option.value ? 'on' : undefined}
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function DateField({ id, label, value, onChange }) {
  return (
    <div className="filter-date">
      <label className="fb-label" htmlFor={id}>
        {label}
      </label>
      <div className="fld">
        <Calendar size={18} aria-hidden="true" />
        <input
          id={id}
          type="date"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  );
}

function ValidationMessage({ children }) {
  return (
    <p className="field-error" role="alert">
      <TriangleAlert size={14} aria-hidden="true" />
      {children}
    </p>
  );
}

export default function FilterBar({ filters, onChange, onReset }) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const dateInvalid = Boolean(
    filters.from && filters.to && filters.from > filters.to
  );
  const activeCount = getActiveFilterCount(filters);

  useEffect(() => {
    if (!sheetOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setSheetOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [sheetOpen]);

  const chips = [];

  if (filters.segment !== 'All') {
    chips.push({
      label: filters.segment,
      onRemove: () => onChange({ segment: 'All' }),
    });
  }

  if (filters.status !== 'All') {
    chips.push({
      label: statusLabel(filters.status),
      onRemove: () => onChange({ status: 'All' }),
    });
  }

  if (filters.from || filters.to) {
    chips.push({
      label: formatDateRange(filters.from, filters.to),
      onRemove: () => onChange({ from: '', to: '' }),
    });
  }

  return (
    <>
      <section className="card filter-bar" aria-label="Visit filters">
        <div className="filter-fields">
          <div className="filter-search">
            <label className="fb-label" htmlFor="visit-search">
              Search entity name
            </label>
            <div className="fld">
              <Search size={18} aria-hidden="true" />
              <input
                id="visit-search"
                type="search"
                placeholder="Example: melati"
                value={filters.search}
                onChange={(event) => onChange({ search: event.target.value })}
              />
            </div>
          </div>

          <Segmented
            label="Segment"
            options={SEGMENT_OPTIONS}
            value={filters.segment}
            onChange={(segment) => onChange({ segment })}
          />

          <Segmented
            label="Status"
            options={STATUS_OPTIONS}
            value={filters.status}
            onChange={(status) => onChange({ status })}
          />

          <DateField
            id="visit-from"
            label="Start date"
            value={filters.from}
            onChange={(from) => onChange({ from })}
          />

          <DateField
            id="visit-to"
            label="End date"
            value={filters.to}
            onChange={(to) => onChange({ to })}
          />

          <button
            type="button"
            className="btn btn-ghost filter-reset"
            onClick={onReset}
          >
            <RefreshCw size={18} aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        {dateInvalid ? (
          <ValidationMessage>
            Start date cannot be after end date.
          </ValidationMessage>
        ) : null}
      </section>

      <section className="filter-mobile" aria-label="Visit filters">
        <div className="fld filter-mobile-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search entity name"
            placeholder="Example: melati"
            value={filters.search}
            onChange={(event) => onChange({ search: event.target.value })}
          />
        </div>

        <div className="chip-bar">
          <button
            type="button"
            className="btn btn-primary filter-toggle"
            onClick={() => setSheetOpen(true)}
          >
            <Filter size={16} aria-hidden="true" />
            <span>Filter ({activeCount})</span>
          </button>

          {chips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              className="btn chip-remove"
              onClick={chip.onRemove}
              aria-label={`Remove filter ${chip.label}`}
            >
              <span>{chip.label}</span>
              <X size={16} aria-hidden="true" />
            </button>
          ))}
        </div>

        {dateInvalid ? (
          <ValidationMessage>
            Start date cannot be after end date.
          </ValidationMessage>
        ) : null}
      </section>

      {sheetOpen ? (
        <div
          className="sheet-overlay"
          onClick={() => setSheetOpen(false)}
          role="presentation"
        >
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="filter-sheet-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sheet-head">
              <h2 className="sheet-title" id="filter-sheet-title">
                Filters
              </h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close filters"
                onClick={() => setSheetOpen(false)}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="sheet-fields">
              <Segmented
                label="Segment"
                options={SEGMENT_OPTIONS}
                value={filters.segment}
                onChange={(segment) => onChange({ segment })}
              />

              <Segmented
                label="Status"
                options={STATUS_OPTIONS}
                value={filters.status}
                onChange={(status) => onChange({ status })}
              />

              <DateField
                id="visit-from-mobile"
                label="Start date"
                value={filters.from}
                onChange={(from) => onChange({ from })}
              />

              <DateField
                id="visit-to-mobile"
                label="End date"
                value={filters.to}
                onChange={(to) => onChange({ to })}
              />

              {dateInvalid ? (
                <ValidationMessage>
                  Start date cannot be after end date.
                </ValidationMessage>
              ) : null}
            </div>

            <div className="sheet-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  onReset();
                  setSheetOpen(false);
                }}
              >
                <RefreshCw size={18} aria-hidden="true" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSheetOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
