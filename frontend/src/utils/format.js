const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');

  if (!match) {
    return null;
  }

  return {
    year: Number(match[1]),
    month: Number(match[2]) - 1,
    day: Number(match[3]),
  };
}

export function formatVisitDate(value) {
  const parts = parseDate(value);

  if (!parts) {
    return value ?? '';
  }

  return `${parts.day} ${MONTHS[parts.month]} ${parts.year}`;
}

export function formatDateRange(from, to) {
  if (from && to) {
    if (from === to) {
      return formatVisitDate(from);
    }

    const start = parseDate(from);
    const end = parseDate(to);

    if (start && end && start.year === end.year && start.month === end.month) {
      return `${start.day}–${end.day} ${MONTHS[start.month]} ${start.year}`;
    }

    return `${formatVisitDate(from)} – ${formatVisitDate(to)}`;
  }

  if (from) {
    return `From ${formatVisitDate(from)}`;
  }

  if (to) {
    return `Until ${formatVisitDate(to)}`;
  }

  return '';
}

export function getInitial(name) {
  return (name ?? '').trim().charAt(0).toUpperCase() || '?';
}

export function statusLabel(status) {
  return status === 'VISITED' ? 'Visited' : 'Not visited';
}

export function getFilterChipLabels(filters) {
  const labels = [];

  if (filters.segment && filters.segment !== 'All') {
    labels.push(filters.segment);
  }

  if (filters.status && filters.status !== 'All') {
    labels.push(statusLabel(filters.status));
  }

  if (filters.from || filters.to) {
    labels.push(formatDateRange(filters.from, filters.to));
  }

  return labels;
}

export function getActiveFilterCount(filters) {
  let count = 0;

  if (filters.segment && filters.segment !== 'All') {
    count += 1;
  }

  if (filters.status && filters.status !== 'All') {
    count += 1;
  }

  if (filters.from || filters.to) {
    count += 1;
  }

  return count;
}

export function hasDuplicateNames(items) {
  const seen = new Set();

  for (const item of items) {
    const key = (item.name ?? '').toLowerCase();

    if (seen.has(key)) {
      return true;
    }

    seen.add(key);
  }

  return false;
}
