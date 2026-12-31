/**
 * JJJ v2.1 Backend API Client (matches docs/API_CONTRACT.md)
 * Uses text/plain POST to eliminate Apps Script CORS preflight failures.
 */
import { CONFIG } from './config.js';
import { Session } from './session.js';
import { Store } from './store.js';
import { EventBus } from './event-bus.js';

export const Api = {
  isConfigured() {
    return Boolean(CONFIG.API_URL && CONFIG.API_URL.startsWith('https://'));
  },

  async call(action, payload = {}, authOverride = null) {
    if (!this.isConfigured()) {
      return {
        ok: false,
        error: { code: 'NOT_CONFIGURED', message: 'Sunucu bağlantısı henüz yapılandırılmadı.' }
      };
    }

    const session = Session.get();
    const auth = authOverride || (session.role === 'student'
      ? { role: 'student', studentCode: session.studentCode, pin: session.pin }
      : { role: session.role || 'guest' });

    const res = await fetch(CONFIG.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, auth, payload })
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return res.json();
  },

  async flushSyncQueue() {
    const queue = Store.getSyncQueue();
    if (!queue.length) return { ok: true, synced: 0 };

    if (!navigator.onLine || !this.isConfigured() || !Session.isAuthenticatedStudent()) {
      EventBus.emit('sync:status', { state: 'local', count: queue.length });
      return { ok: false, offline: true };
    }

    try {
      EventBus.emit('sync:status', { state: 'pending', count: queue.length });
      const res = await this.call('student.syncBatch', { events: queue });
      if (res.ok && res.data) {
        const doneIds = [
          ...(res.data.ackEventIds || []),
          ...(res.data.skippedEventIds || [])
        ];
        Store.ackSyncedEvents(doneIds);
        return { ok: true, synced: doneIds.length };
      }
      EventBus.emit('sync:status', { state: 'error', count: queue.length });
      return res;
    } catch (err) {
      console.warn('[Api] Sync failed, retained in queue:', err);
      EventBus.emit('sync:status', { state: 'error', count: queue.length });
      return { ok: false, error: { code: 'NETWORK_ERROR', message: err.message } };
    }
  }
};
