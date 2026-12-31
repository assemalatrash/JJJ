/**
 * JJJ v2.1 Error Notebook (Hata Defterim)
 * Auto-collects missed questions from PRACTICE & QUIZ with explicit clear button.
 */
import { Store } from '../store.js';
import { Api } from '../api.js';
import { renderMath, showToast } from '../math-ui.js';

export const ErrorBook = {
  render(container) {
    const active = Store.getErrors().filter((e) => !e.cleared);
    if (!active.length) {
      container.innerHTML = `
        <div class="empty-state">
          <h2>📒 Hata Defterin Tertemiz!</h2>
          <p>Alıştırmalarda veya Quiz'de yanlış yaptığın sorular burada otomatik olarak toplanır.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="engine-header-row">
        <div>
          <h2>📒 Hata Defterim (${active.length} kayıt)</h2>
          <p class="voxel-card-meta">Sınav öncesi yanlışlarını inceleyip pekiştirebilirsin.</p>
        </div>
        <button id="btn-clear-all-errors" class="btn-voxel btn-ghost btn-sm" type="button">
          🗑️ Geçmiş Hataları Temizle
        </button>
      </div>
      <div id="error-book-list" class="engine-stack"></div>
    `;

    const listEl = container.querySelector('#error-book-list');
    active.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'engine-card';
      card.innerHTML = `
        <div class="badge-row">
          <span class="pill-tag">${item.source || 'PRACTICE'}</span>
          <span class="pill-tag">${item.topicKey || ''}</span>
        </div>
        <div class="question-prompt">${item.prompt || 'Soru kaydı'}</div>
        ${item.correctText ? `<div class="feedback-box status-ok"><strong>✓ Doğru Cevap:</strong> ${item.correctText}</div>` : ''}
        ${item.explanation ? `<div class="feedback-box"><strong>Açıklama:</strong> ${item.explanation}</div>` : ''}
      `;
      listEl.appendChild(card);
    });

    renderMath(container);

    container.querySelector('#btn-clear-all-errors')?.addEventListener('click', async () => {
      Store.clearErrors();
      if (Api.isConfigured()) {
        Api.call('student.clearErrors', {}).catch(() => {});
      }
      showToast('Geçmiş hatalar temizlendi.');
      this.render(container);
    });
  }
};
