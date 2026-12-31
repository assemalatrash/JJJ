/**
 * Lightweight Pub/Sub Event Bus decoupling engines, gamification, error-book, and sync.
 */
const listeners = new Map();

export const EventBus = {
  on(eventName, handler) {
    if (!listeners.has(eventName)) listeners.set(eventName, new Set());
    listeners.get(eventName).add(handler);
    return () => this.off(eventName, handler);
  },

  off(eventName, handler) {
    const set = listeners.get(eventName);
    if (set) set.delete(handler);
  },

  emit(eventName, detail = {}) {
    const set = listeners.get(eventName);
    if (!set) return;
    for (const handler of set) {
      try {
        handler(detail);
      } catch (err) {
        console.error(`[EventBus] Error in listener for "${eventName}":`, err);
      }
    }
  }
};
