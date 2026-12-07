/**
 * Logger Utility for React Native Mobile App
 * ==========================================
 * Provides structured logging with multiple levels (DEBUG, INFO, WARN, ERROR)
 * Logs are stored locally on device and can be uploaded for debugging
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';

const LOG_LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };
const COLORS = {
  DEBUG: '\u001b[35m', // Purple
  INFO: '\u001b[36m',  // Cyan
  WARN: '\u001b[33m',  // Yellow
  ERROR: '\u001b[31m', // Red
  RESET: '\u001b[0m',
};

const STORAGE_KEY = 'app_logs';
const MAX_LOG_ENTRIES = 500; // Keep only last 500 logs in storage
const DEV_MODE = process.env.NODE_ENV !== 'production';
// Records wait in memory and are written together: one AsyncStorage read and write per flush,
// not per log line (each line used to parse and rewrite the whole 500-entry list).
const FLUSH_DELAY_MS = 2000;
const FLUSH_AT_ENTRIES = 25;

let pending = [];
let flushTimer = null;
// Flushes run one after another, so two never read the same list and drop each other's lines.
let flushChain = Promise.resolve();

/**
 * Write the waiting records to AsyncStorage, keeping the newest MAX_LOG_ENTRIES.
 * @private
 */
const _flush = () => {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (pending.length === 0) return flushChain;
  const batch = pending;
  pending = [];
  flushChain = flushChain.then(async () => {
    try {
      const logsJson = await AsyncStorage.getItem(STORAGE_KEY);
      const logs = logsJson ? JSON.parse(logsJson) : [];
      logs.push(...batch);
      if (logs.length > MAX_LOG_ENTRIES) {
        logs.splice(0, logs.length - MAX_LOG_ENTRIES);
      }
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
    } catch (err) {
      if (DEV_MODE) console.error('Failed to write logs to storage:', err);
    }
  });
  return flushChain;
};

// Leaving the app can end the process without warning; write what is waiting first.
AppState.addEventListener('change', (state) => {
  if (state !== 'active') _flush();
});

/**
 * Queue a record for the next flush.
 * @private
 */
const _writeToStorage = (logEntry) => {
  pending.push(logEntry);
  if (pending.length >= FLUSH_AT_ENTRIES) {
    _flush();
  } else if (!flushTimer) {
    flushTimer = setTimeout(_flush, FLUSH_DELAY_MS);
  }
};

/**
 * Format timestamp for logging
 * @private
 */
const _formatTime = () => {
  const now = new Date();
  return now.toISOString().slice(11, 19); // HH:MM:SS
};

/**
 * Extra destinations for log records.
 *
 * Console and AsyncStorage stay; this is the seam a crash reporter attaches to:
 *
 *   import * as Sentry from '@sentry/react-native';
 *   addLogSink((record) => {
 *     if (record.level === 'ERROR') {
 *       Sentry.captureException(record.error ?? new Error(record.message), {
 *         tags: { component: record.component, request_id: record.requestId },
 *       });
 *     }
 *   });
 *
 * @type {((record: object) => void)[]}
 */
const sinks = [];

/** @param {(record: object) => void} fn @returns {() => void} unsubscribe */
export function addLogSink(fn) {
  sinks.push(fn);
  return () => {
    const i = sinks.indexOf(fn);
    if (i >= 0) sinks.splice(i, 1);
  };
}

/**
 * Turn a thrown value into something that survives JSON.stringify.
 *
 * `error.message` alone loses the stack — and for an ApiError it also loses
 * `kind`, `status` and `requestId`, the last of which is the join key between
 * this log line and the backend one that caused it.
 *
 * @private
 */
const _serialiseError = (error) => {
  if (!error) return undefined;
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      ...(error.kind ? { kind: error.kind } : {}),
      ...(error.status ? { status: error.status } : {}),
      ...(error.requestId ? { requestId: error.requestId } : {}),
    };
  }
  return { name: 'NonError', message: String(error) };
};

/**
 * Core logging function
 * @private
 */
const _log = (level, component, message, data) => {
  const timestamp = _formatTime();
  const logEntry = {
    timestamp,
    level,
    component,
    message,
    data: data || null,
  };
  
  // The console only in development: a release build's console output costs time on the JS
  // thread and can leak into device logs. Production keeps the stored records and the sinks.
  if (DEV_MODE) {
    const color = COLORS[level] || '';
    const reset = COLORS.RESET;
    console.log(
      `${color}[${timestamp}] [${level}] [${component}] ${message}${reset}`,
      data || ''
    );
  }
  
  // Store in AsyncStorage for debugging
  _writeToStorage(logEntry);

  // Fan out. Wrapped because a logger that throws takes down the code path it
  // was reporting on.
  for (const sink of sinks) {
    try {
      sink(logEntry);
    } catch {
      /* a broken sink must not break the caller */
    }
  }
};

export const logger = {
  /**
   * Debug level — detailed diagnostic information
   * Use in development for tracing code execution
   */
  debug: (component, message, data) => {
    if (DEV_MODE) _log('DEBUG', component, message, data);
  },

  /**
   * Info level — general informational messages
   * Use for tracking key app events (login, submission, etc.)
   */
  info: (component, message, data) => {
    _log('INFO', component, message, data);
  },

  /**
   * Warn level — warning messages for suspicious behavior
   * Use when something unexpected happens but app continues
   */
  warn: (component, message, data) => {
    _log('WARN', component, message, data);
  },

  /**
   * Error level — error messages for failures
   * Use when errors occur that need investigation
   */
  error: (component, message, error, meta) => {
    // Previously `error?.message || String(error)` — which discarded the stack,
    // and for an ApiError discarded `kind`, `status` and `requestId` too, so a
    // logged failure could not be traced back to the request that caused it.
    const serialised = _serialiseError(error);
    _log('ERROR', component, message, {
      ...(serialised ? { error: serialised } : {}),
      ...(meta ? { meta } : {}),
      ...(serialised?.requestId ? { requestId: serialised.requestId } : {}),
    });
  },

  /**
   * Retrieve all stored logs from AsyncStorage
   * Useful for debugging and uploading to server
   */
  getLogs: async () => {
    try {
      await _flush();
      const logsJson = await AsyncStorage.getItem(STORAGE_KEY);
      return logsJson ? JSON.parse(logsJson) : [];
    } catch {
      return [];
    }
  },

  /**
   * Clear all stored logs from AsyncStorage
   */
  clearLogs: async () => {
    pending = [];
    try {
      await _flush();
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      if (DEV_MODE) console.error('Failed to clear logs');
    }
  },

  /** Write the waiting records now, e.g. before the app goes to the background. */
  flush: () => _flush(),
};
