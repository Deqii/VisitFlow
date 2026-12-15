const SESSION_EXEMPT_PATHS = ['/api/auth/login', '/api/auth/me'];

let sessionExpired = false;
const sessionExpiredListeners = new Set();

function isSessionExempt(url) {
  return SESSION_EXEMPT_PATHS.some((path) => url.startsWith(path));
}

export function subscribeSessionExpired(listener) {
  sessionExpiredListeners.add(listener);
  return () => sessionExpiredListeners.delete(listener);
}

export function getSessionExpired() {
  return sessionExpired;
}

export function notifySessionExpired() {
  if (sessionExpired) {
    return;
  }

  sessionExpired = true;
  for (const listener of sessionExpiredListeners) {
    listener();
  }
}

export function clearSessionExpired() {
  if (!sessionExpired) {
    return;
  }

  sessionExpired = false;
  for (const listener of sessionExpiredListeners) {
    listener();
  }
}

export async function apiFetch(url, options = {}) {
  const { headers, ...rest } = options;
  const hasJsonBody = typeof rest.body === 'string';

  const response = await fetch(url, {
    credentials: 'include',
    ...rest,
    headers: {
      ...(hasJsonBody ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
  });

  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    const details = payload?.error ?? {};

    if (response.status === 401 && !isSessionExempt(url)) {
      notifySessionExpired();
    }

    const error = new Error(
      details.message || `Request failed with status ${response.status}.`
    );
    error.status = response.status;
    error.code = details.code;
    error.fields = details.fields;

    throw error;
  }

  return payload;
}
