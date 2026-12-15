import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Clock,
  Loader2,
  MapPin,
  Search,
  TriangleAlert,
  User,
  X,
} from 'lucide-react';
import { useCreateActivity } from '../hooks/useActivities.js';
import { useEntities } from '../hooks/useEntities.js';
import { getInitial, hasDuplicateNames } from '../utils/format.js';

const SEGMENTS = ['B2G', 'B2B'];

function FieldError({ children }) {
  return (
    <p className="field-error">
      <TriangleAlert size={14} aria-hidden="true" />
      {children}
    </p>
  );
}

export default function AddPlanModal({ open, onClose, user }) {
  const [segment, setSegment] = useState(null);
  const [entitySearch, setEntitySearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [visitDate, setVisitDate] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);

  const dialogRef = useRef(null);
  const entitiesQuery = useEntities(segment, entitySearch);
  const createActivity = useCreateActivity();

  useEffect(() => {
    if (!open) {
      return;
    }

    setSegment(null);
    setEntitySearch('');
    setSelected(null);
    setVisitDate('');
    setErrors({});
    setFormError(null);
    createActivity.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const firstControl = dialogRef.current?.querySelector('button');
    firstControl?.focus();
  }, [open]);

  if (!open) {
    return null;
  }

  const items = entitiesQuery.data?.items ?? [];
  const source = entitiesQuery.data?.source;
  const isHistory = source === 'history';
  const showNameHelper = hasDuplicateNames(items);

  function handleSegmentChange(nextSegment) {
    if (nextSegment === segment) {
      return;
    }

    setSegment(nextSegment);
    setEntitySearch('');
    setSelected(null);
    setErrors((previous) => ({
      ...previous,
      segment: undefined,
      entity: undefined,
    }));
    setFormError(null);
  }

  function handleSelect(entity) {
    setSelected(entity);
    setErrors((previous) => ({ ...previous, entity: undefined }));
    setFormError(null);
  }

  function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = {};

    if (!segment) {
      nextErrors.segment = 'Select a segment first.';
    }

    if (!selected) {
      nextErrors.entity = 'Select an entity from the list.';
    }

    if (!visitDate) {
      nextErrors.date = 'Enter the visit date.';
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    createActivity.mutate(
      { segment, entityId: selected.id, visitDate },
      {
        onSuccess: () => {
          onClose();
        },
        onError: (error) => {
          if (error.status === 404) {
            setErrors((previous) => ({
              ...previous,
              entity: 'Selected entity was not found.',
            }));
            setFormError(
              'Selected entity was not found. Please choose another entity.'
            );
            return;
          }

          const fields = error.fields ?? {};
          const fieldErrors = {};

          if (fields.segment) {
            fieldErrors.segment = fields.segment;
          }

          if (fields.entityId) {
            fieldErrors.entity = fields.entityId;
          }

          if (fields.visitDate) {
            fieldErrors.date = fields.visitDate;
          }

          if (Object.keys(fieldErrors).length > 0) {
            setErrors((previous) => ({ ...previous, ...fieldErrors }));
          }

          setFormError(
            Object.keys(fieldErrors).length > 0
              ? null
              : error.message || 'The plan could not be saved. Please try again.'
          );
        },
      }
    );
  }

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-plan-title"
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <h2 className="modal-title" id="add-plan-title">
            Add plan
          </h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close add plan"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form className="add-form" onSubmit={handleSubmit} noValidate>
          {formError ? (
            <div className="alert form-banner" role="alert">
              <TriangleAlert size={18} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          ) : null}

          <span className="field-label">Segment</span>
          <div
            className={`sg add-segment${errors.segment ? ' er' : ''}`}
            role="group"
            aria-label="Segment"
          >
            {SEGMENTS.map((option) => (
              <button
                key={option}
                type="button"
                className={segment === option ? 'on' : undefined}
                aria-pressed={segment === option}
                onClick={() => handleSegmentChange(option)}
              >
                {option}
              </button>
            ))}
          </div>
          {errors.segment ? (
            <FieldError>{errors.segment}</FieldError>
          ) : null}

          <label className="field-label" htmlFor="entity-search">
            Entity
          </label>
          <div className={`fld${errors.entity ? ' fld-error' : ''}`}>
            <Search size={18} aria-hidden="true" />
            <input
              id="entity-search"
              type="search"
              autoComplete="off"
              placeholder={
                segment ? 'Type an entity name' : 'Select a segment first'
              }
              value={entitySearch}
              disabled={!segment}
              onChange={(event) => setEntitySearch(event.target.value)}
            />
          </div>
          {!segment ? (
            <p className="entity-help">
              Select a segment first to choose an entity.
            </p>
          ) : null}
          {errors.entity ? (
            <FieldError>{errors.entity}</FieldError>
          ) : null}

          {segment ? (
            <div className="entity-results">
              {entitiesQuery.isFetching ? (
                <p className="entity-help">
                  <Loader2 className="spin" size={14} aria-hidden="true" />
                  Searching entities...
                </p>
              ) : null}

              {entitiesQuery.isError ? (
                <FieldError>Entity choices could not be loaded.</FieldError>
              ) : null}

              {isHistory ? (
                <div className="history-notice">
                  <Clock size={16} aria-hidden="true" />
                  <span>
                    Not found in master data. Showing results from visit
                    history.
                  </span>
                </div>
              ) : null}

              {showNameHelper ? (
                <p className="entity-help">
                  Multiple entities share this name. Choose by region and type.
                </p>
              ) : null}

              {items.length > 0 ? (
                <div className="entity-options" role="listbox" aria-label="Entities">
                  {items.map((entity) => {
                    const isSelected = selected?.id === entity.id;

                    return (
                      <button
                        key={`${entity.id}-${entity.type}-${entity.region}`}
                        type="button"
                        className={`entity-option${isSelected ? ' selected' : ''}`}
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelect(entity)}
                      >
                        <span className="tile" aria-hidden="true">
                          {getInitial(entity.name)}
                        </span>
                        <span className="entity-option-body">
                          <span className="entity-option-name">
                            {entity.name}
                          </span>
                          <span className="entity-option-meta">
                            <MapPin size={14} aria-hidden="true" />
                            {entity.region}
                          </span>
                        </span>
                        <span
                          className={`type-pill${isHistory ? ' type-pill-history' : ''}`}
                        >
                          {isHistory ? 'History' : entity.type}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : !entitiesQuery.isFetching && !entitiesQuery.isError ? (
                <p className="entity-help">No entities found.</p>
              ) : null}
            </div>
          ) : null}

          <label className="field-label" htmlFor="visit-date">
            Visit date
          </label>
          <div className={`fld${errors.date ? ' fld-error' : ''}`}>
            <Calendar size={18} aria-hidden="true" />
            <input
              id="visit-date"
              type="date"
              value={visitDate}
              onChange={(event) => {
                setVisitDate(event.target.value);
                setErrors((previous) => ({ ...previous, date: undefined }));
              }}
            />
          </div>
          {errors.date ? <FieldError>{errors.date}</FieldError> : null}

          <label className="field-label" htmlFor="sales">
            Sales
          </label>
          <div className="fld fld-readonly">
            <User size={18} aria-hidden="true" />
            <input id="sales" type="text" readOnly value={user?.name ?? ''} />
          </div>

          <button
            type="submit"
            className="btn btn-primary modal-submit"
            disabled={createActivity.isPending}
          >
            {createActivity.isPending ? (
              <>
                <Loader2 className="spin" size={18} aria-hidden="true" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Save plan</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
