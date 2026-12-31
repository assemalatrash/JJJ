/**
 * JJJ v2.1 Application Entry Point (Stage 4 Connected — Full Platform)
 */
import { Store } from './store.js';
import { Api } from './api.js';
import { EventBus } from './event-bus.js';
import { Router } from './router.js';
import { initLightbox, initCheatSheetModal, showToast } from './math-ui.js';
import { Gamification } from './services/gamification.js';
import { ErrorBook } from './services/error-book.js';
import { Portals } from './services/portals.js';
import { LiveClassroom } from './services/live-classroom.js';
import { LessonRunner } from './engines/lesson-runner.js';
import { PracticeRunner } from './engines/practice-runner.js';
import { QuizRunner } from './engines/quiz-runner.js';
import { SenaryoPrepRunner } from './engines/senaryo-prep.js';
import { SenaryoExamRunner } from './engines/senaryo-exam.js';

function applyPreferences() {
  const prefs = Store.getPrefs();
  document.documentElement.setAttribute('data-theme', prefs.theme || 'light');

  const themeBtn = document.getElementById('btn-theme-toggle');
  if (themeBtn) {
    const isDark = prefs.theme === 'dark';
    themeBtn.setAttribute('aria-pressed', String(isDark));
    themeBtn.textContent = isDark ? '☀️' : '🌙';
  }

  const muteBtn = document.getElementById('btn-mute-sfx');
  if (muteBtn) {
    muteBtn.setAttribute('aria-pressed', String(Boolean(prefs.muted)));
    muteBtn.textContent = prefs.muted ? '🔇' : '🔊';
  }
}

function updateSyncPill(state) {
  const pill = document.getElementById('sync-pill');
  if (!pill) return;
  const labels = { local: 'Yerel', pending: 'Bekliyor', synced: 'Senkronize', error: 'Hata' };
  pill.setAttribute('data-state', state || 'local');
  pill.textContent = labels[state] || 'Yerel';
}

function updateErrorBadge(count) {
  const badge = document.getElementById('error-book-count');
  if (!badge) return;
  badge.textContent = String(count);
  badge.hidden = count <= 0;
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

async function bootstrap() {
  applyPreferences();
  initLightbox();
  initCheatSheetModal();
  Gamification.init();
  updateErrorBadge(Store.getActiveErrorCount());

  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    const current = Store.getPrefs().theme || 'light';
    Store.setPrefs({ theme: current === 'dark' ? 'light' : 'dark' });
    applyPreferences();
  });

  document.getElementById('btn-mute-sfx')?.addEventListener('click', () => {
    const muted = !Store.getPrefs().muted;
    Store.setPrefs({ muted });
    applyPreferences();
    showToast(muted ? 'Ses efektleri kapatıldı.' : 'Ses efektleri açıldı.');
  });

  document.getElementById('btn-error-book')?.addEventListener('click', () => {
    Router.openStage('📒 Hata Defterim', (container) => ErrorBook.render(container));
  });

  document.getElementById('btn-portal-entry')?.addEventListener('click', () => {
    Router.openStage('Öğretmen / Veli / Öğrenci / Canlı Sınıf', (container) => Portals.render(container));
  });

  document.getElementById('btn-stage-exit')?.addEventListener('click', () => LiveClassroom.stop());

  EventBus.on('sync:status', ({ state }) => updateSyncPill(state));
  EventBus.on('errors:changed', ({ count }) => updateErrorBadge(count));

  EventBus.on('router:open-section', async ({ topic, sectionKey, container }) => {
    container.innerHTML = '<p class="voxel-card-meta">Yükleniyor...</p>';
    try {
      if (sectionKey === 'lesson') await LessonRunner.mount(topic, container);
      else if (sectionKey === 'practice') await PracticeRunner.mount(topic, container);
      else if (sectionKey === 'quiz') await QuizRunner.mount(topic, container);
      else if (sectionKey === 'senaryoPrep') await SenaryoPrepRunner.mount(topic, container);
      else if (sectionKey === 'senaryoExam') await SenaryoExamRunner.mount(topic, container);
    } catch (err) {
      console.error('[App] Engine load error:', err);
      container.innerHTML = '<div class="empty-state"><h2>İçerik Yüklenemedi</h2><p>Bölüm dosyası okunurken bir sorun oluştu.</p></div>';
    }
  });

  window.addEventListener('online', () => Api.flushSyncQueue());

  await Router.init();
  registerServiceWorker();
}

bootstrap();
