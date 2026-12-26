export interface AppErrorLogEntry {
  id: string;
  timestamp: string;
  level: 'error' | 'warn';
  context: string;
  message: string;
  stack?: string;
  details?: Record<string, unknown>;
}

const MAX_RECENT_LOGS = 50;
const recentLogs: AppErrorLogEntry[] = [];
let logSeq = 0;

function normalizeError(error: unknown): { message: string; stack?: string } {
  if (error instanceof Error) {
    return {
      message: error.message || error.name || 'خطای نامشخص',
      stack: error.stack,
    };
  }
  if (typeof error === 'string') {
    return { message: error };
  }
  try {
    return { message: JSON.stringify(error) };
  } catch {
    return { message: String(error) };
  }
}

function pushLogEntry(entry: AppErrorLogEntry): AppErrorLogEntry {
  recentLogs.push(entry);
  if (recentLogs.length > MAX_RECENT_LOGS) {
    recentLogs.splice(0, recentLogs.length - MAX_RECENT_LOGS);
  }
  return entry;
}

export function logAppError(
  context: string,
  error: unknown,
  details?: Record<string, unknown>,
): AppErrorLogEntry {
  const normalized = normalizeError(error);
  const entry = pushLogEntry({
    id: `err-${Date.now()}-${++logSeq}`,
    timestamp: new Date().toISOString(),
    level: 'error',
    context,
    message: normalized.message,
    stack: normalized.stack,
    details,
  });

  if (typeof console !== 'undefined' && typeof console.error === 'function') {
    if (details) {
      console.error(`[KeyKhalie:${context}]`, normalized.message, error, details);
    } else {
      console.error(`[KeyKhalie:${context}]`, normalized.message, error);
    }
  }

  return entry;
}

export function logAppWarn(
  context: string,
  message: string,
  details?: Record<string, unknown>,
): AppErrorLogEntry {
  const entry = pushLogEntry({
    id: `warn-${Date.now()}-${++logSeq}`,
    timestamp: new Date().toISOString(),
    level: 'warn',
    context,
    message,
    details,
  });

  if (typeof console !== 'undefined' && typeof console.warn === 'function') {
    if (details) {
      console.warn(`[KeyKhalie:${context}]`, message, details);
    } else {
      console.warn(`[KeyKhalie:${context}]`, message);
    }
  }

  return entry;
}

export function getRecentAppLogs(): AppErrorLogEntry[] {
  return [...recentLogs];
}

export function clearAppLogs(): void {
  recentLogs.length = 0;
}
