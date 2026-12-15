import { useState } from 'react';
import { Plus } from 'lucide-react';
import Header from '../components/Header.jsx';
import SummaryCards from '../components/SummaryCards.jsx';
import FilterBar from '../components/FilterBar.jsx';
import ActivityTable from '../components/ActivityTable.jsx';
import ActivityCards from '../components/ActivityCards.jsx';
import AddPlanModal from '../components/AddPlanModal.jsx';
import {
  VisitListEmpty,
  VisitListError,
  VisitListLoading,
} from '../components/VisitListStates.jsx';
import {
  useActivities,
  useUpdateActivityStatus,
} from '../hooks/useActivities.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';

const EMPTY_FILTERS = {
  search: '',
  segment: 'All',
  status: 'All',
  from: '',
  to: '',
};

export default function DashboardPage({ user, onSignOut, signingOut }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [modalOpen, setModalOpen] = useState(false);

  const debouncedSearch = useDebouncedValue(filters.search, 300);
  const queryFilters = { ...filters, search: debouncedSearch };

  const activitiesQuery = useActivities(queryFilters);
  const statusMutation = useUpdateActivityStatus();

  const data = activitiesQuery.data;
  const items = data?.items ?? [];
  const summary = data?.summary ?? { total: 0, notVisited: 0, visited: 0 };
  const nextVisit = data?.nextVisit ?? null;
  const dateInvalid = Boolean(
    filters.from && filters.to && filters.from > filters.to
  );

  function handleFilterChange(patch) {
    setFilters((previous) => ({ ...previous, ...patch }));
  }

  function handleResetFilters() {
    setFilters(EMPTY_FILTERS);
  }

  function handleStatusChange(id, status) {
    statusMutation.mutate({ id, status });
  }

  function handleRetrySave() {
    if (!statusMutation.saveError) {
      return;
    }

    statusMutation.mutate({
      id: statusMutation.saveError.id,
      status: statusMutation.saveError.status,
    });
  }

  let listContent = null;

  if (!dateInvalid) {
    if (activitiesQuery.isLoading) {
      listContent = <VisitListLoading />;
    } else if (activitiesQuery.isError) {
      listContent = (
        <VisitListError onRetry={() => activitiesQuery.refetch()} />
      );
    } else if (items.length === 0) {
      listContent = (
        <VisitListEmpty filters={filters} onReset={handleResetFilters} />
      );
    } else {
      listContent = (
        <>
          <ActivityTable
            items={items}
            currentUserId={user.id}
            savingId={statusMutation.savingId}
            saveError={statusMutation.saveError}
            onStatusChange={handleStatusChange}
            onRetrySave={handleRetrySave}
          />
          <ActivityCards
            items={items}
            currentUserId={user.id}
            savingId={statusMutation.savingId}
            saveError={statusMutation.saveError}
            onStatusChange={handleStatusChange}
            onRetrySave={handleRetrySave}
          />
        </>
      );
    }
  }

  return (
    <div className="app-shell">
      <Header
        user={user}
        onSignOut={onSignOut}
        signingOut={signingOut}
      />

      <main className="app-main">
        <div className="page-head">
          <div>
            <h1 className="page-title">Visit plans</h1>
            <p className="muted page-subtitle">
              Plan, visit, then record the result.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary add-plan-desktop"
            onClick={() => setModalOpen(true)}
          >
            <Plus size={18} aria-hidden="true" />
            <span>Add plan</span>
          </button>
        </div>

        <SummaryCards
          summary={summary}
          nextVisit={nextVisit}
          onAddPlan={() => setModalOpen(true)}
          onMarkVisited={handleStatusChange}
          savingId={statusMutation.savingId}
          saveError={statusMutation.saveError}
          onRetrySave={handleRetrySave}
        />

        <FilterBar
          filters={filters}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        <div className="list-region">{listContent}</div>
      </main>

      <div className="mobile-add-bar">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setModalOpen(true)}
        >
          <Plus size={18} aria-hidden="true" />
          <span>Add plan</span>
        </button>
      </div>

      <AddPlanModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        user={user}
      />
    </div>
  );
}
