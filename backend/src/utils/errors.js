export function sendValidationError(res, error) {
  const fields = {};

  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : '_';
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }

  return res.status(400).json({
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Invalid input',
      fields,
    },
  });
}

export function sendError(res, status, code, message, extra = {}) {
  return res.status(status).json({
    error: {
      code,
      message,
      ...extra,
    },
  });
}
