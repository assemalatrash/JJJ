/**
 * Session Manager (Guest, Student, Parent, Teacher, Admin) + Shared Device Wipe
 */
import { EventBus } from './event-bus.js';
import { Store } from './store.js';

const SESSION_KEY = 'jjj_v2_session';

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : { role: 'guest', aliasName: 'Kâşif' };
  } catch {
    return { role: 'guest', aliasName: 'Kâşif' };
  }
}

export const Session = {
  get() {
    return readSession();
  },

  isAuthenticatedStudent() {
    const s = readSession();
    return s.role === 'student' && Boolean(s.studentCode) && Boolean(s.pin);
  },

  set(nextSession) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    EventBus.emit('session:changed', nextSession);
  },

  logoutAndWipeDevice() {
    localStorage.removeItem(SESSION_KEY);
    Store.clearDeviceData();
    EventBus.emit('session:changed', { role: 'guest', aliasName: 'Kâşif' });
  }
};
