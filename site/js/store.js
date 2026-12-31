/**
 * Local Persistence & Idempotent Sync Queue (localStorage + UUID eventId)
 */
import { EventBus } from './event-bus.js';

const KEYS = {
  PREFS: 'jjj_v2_prefs',
  PROGRESS: 'jjj_v2_progress',
  ERRORS: 'jjj_v2_errors',
  QUEUE: 'jjj_v2_sync_queue',
  LAST_VISITED: 'jjj_v2_last_visited'
};

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('[Store] localStorage write failed:', err);
    return false;
  }
}

export function generateEventId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const Store = {
  getPrefs() {
    return safeRead(KEYS.PREFS, { theme: 'light', muted: false });
  },

  setPrefs(patch) {
    const next = { ...this.getPrefs(), ...patch };
    safeWrite(KEYS.PREFS, next);
    return next;
  },

  getProgressMap() {
    return safeRead(KEYS.PROGRESS, {});
  },

  getTopicProgress(topicKey) {
    const map = this.getProgressMap();
    return map[topicKey] || {
      lessonDone: false,
      practiceDone: false,
      quizBest: null,
      senaryoBest: null,
      badges: []
    };
  },

  updateTopicProgress(topicKey, patch) {
    const map = this.getProgressMap();
    map[topicKey] = {
      ...this.getTopicProgress(topicKey),
      ...patch,
      updatedAt: new Date().toISOString()
    };
    safeWrite(KEYS.PROGRESS, map);
    EventBus.emit('store:progress-updated', { topicKey, progress: map[topicKey] });
    return map[topicKey];
  },

  getLastVisited() {
    return safeRead(KEYS.LAST_VISITED, null);
  },

  setLastVisited(entry) {
    safeWrite(KEYS.LAST_VISITED, { ...entry, timestamp: new Date().toISOString() });
  },

  getErrors() {
    return safeRead(KEYS.ERRORS, []);
  },

  addError(item) {
    const list = this.getErrors();
    const exists = list.some(
      (e) => e.topicKey === item.topicKey && e.questionId === item.questionId && !e.cleared
    );
    if (!exists) {
      list.unshift({
        eventId: generateEventId(),
        ...item,
        cleared: false,
        timestamp: new Date().toISOString()
      });
      safeWrite(KEYS.ERRORS, list);
      EventBus.emit('errors:changed', { count: this.getActiveErrorCount() });
    }
  },

  clearErrors(topicKey = null) {
    const list = this.getErrors().map((e) =>
      !topicKey || e.topicKey === topicKey ? { ...e, cleared: true } : e
    );
    safeWrite(KEYS.ERRORS, list);
    EventBus.emit('errors:changed', { count: this.getActiveErrorCount() });
  },

  getActiveErrorCount() {
    return this.getErrors().filter((e) => !e.cleared).length;
  },

  getSyncQueue() {
    return safeRead(KEYS.QUEUE, []);
  },

  enqueueSync(type, topicKey, data) {
    const queue = this.getSyncQueue();
    const evt = {
      eventId: generateEventId(),
      type,
      topicKey,
      data,
      createdAt: new Date().toISOString()
    };
    queue.push(evt);
    safeWrite(KEYS.QUEUE, queue);
    EventBus.emit('sync:status', { state: 'pending', count: queue.length });
    return evt;
  },

  ackSyncedEvents(eventIds = []) {
    const ackSet = new Set(eventIds);
    const remaining = this.getSyncQueue().filter((e) => !ackSet.has(e.eventId));
    safeWrite(KEYS.QUEUE, remaining);
    EventBus.emit('sync:status', {
      state: remaining.length ? 'pending' : 'synced',
      count: remaining.length
    });
  },

  clearDeviceData() {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
    EventBus.emit('errors:changed', { count: 0 });
    EventBus.emit('sync:status', { state: 'local', count: 0 });
  }
};
