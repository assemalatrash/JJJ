/**
 * JJJ v2.1 Interactive Lab Renderer & Local Lab postMessage Bridge
 * Desktop (>= 900px): Inline iframe. Mobile/Tablet: Fullscreen Modal toggle.
 */
import { EventBus } from '../event-bus.js';
import { renderMath, shuffleOptions } from '../math-ui.js';
import { Gamification } from './gamification.js';

let bridgeInitialized = false;

export function initLabBridge() {
  if (bridgeInitialized) return;
  bridgeInitialized = true;
  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || msg.source !== 'jjj-local-lab') return;
    if (msg.type === 'mission-complete' && msg.missionId) {
      EventBus.emit('lab:mission-bridge-complete', {
        labId: msg.labId,
        missionId: msg.missionId
      });
    }
  });
}

export function renderLabCard(lab, parentEl) {
  initLabBridge();
  const isDesktop = window.matchMedia('(min-width: 900px)').matches;
  const card = document.createElement('section');
  card.className = 'engine-card lab-card';

  const glossaryHtml = (lab.buttonGlossaryTr && lab.buttonGlossaryTr.length)
    ? `<div class="lab-glossary"><strong>Terim Rehberi:</strong> ${lab.buttonGlossaryTr.join(' · ')}</div>`
    : '';

  card.innerHTML = `
    <div class="engine-header-row">
      <div>
        <span class="pill-tag">🧪 Etkileşimli Laboratuvar · ${lab.provider}</span>
        <h3>${lab.title}</h3>
      </div>
      <button class="btn-voxel btn-secondary btn-sm btn-lab-modal" type="button">
        ${isDesktop ? '⛶ Tam Ekran Aç' : '🚀 Laboratuvarı Aç'}
      </button>
    </div>
    ${glossaryHtml}
    ${isDesktop ? `<div class="lab-iframe-wrap"><iframe src="${lab.url}" title="${lab.title}" loading="lazy" allowfullscreen></iframe></div>` : '<p class="voxel-card-meta">Mobil/tablet için laboratuvar tam ekranda açılır; görevlere tek dokunuşla dönebilirsin.</p>'}
    <div class="lab-missions" id="missions-${lab.id}"></div>
  `;

  // Fullscreen Lab Modal Launcher
  card.querySelector('.btn-lab-modal')?.addEventListener('click', () => {
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-card modal-card-xl">
        <div class="modal-header">
          <strong>🧪 ${lab.title}</strong>
          <button class="btn-voxel btn-ghost btn-sm btn-close-lab" type="button">← Görevlere Dön</button>
        </div>
        <div class="modal-body lab-modal-body">
          <iframe src="${lab.url}" title="${lab.title}" allowfullscreen></iframe>
        </div>
      </div>
    `;
    modal.querySelector('.btn-close-lab')?.addEventListener('click', () => modal.remove());
    document.body.appendChild(modal);
  });

  // Render Verification Missions (Measurement / Observation / Bridge)
  const missionsWrap = card.querySelector(`#missions-${lab.id}`);
  (lab.missions || []).forEach((m, idx) => {
    const mBox = document.createElement('div');
    mBox.className = 'mission-box';
    mBox.dataset.missionId = m.id;
    const vq = m.verifyQuestion;

    mBox.innerHTML = `
      <div class="mission-head"><strong>Görev ${idx + 1}:</strong> ${m.instruction}</div>
      <div class="mission-prompt">${vq.prompt}</div>
      <div class="mission-input-area"></div>
      <div class="mission-feedback" hidden></div>
    `;

    const inputArea = mBox.querySelector('.mission-input-area');
    const fb = mBox.querySelector('.mission-feedback');

    if (vq.type === 'number') {
      inputArea.innerHTML = `
        <div class="inline-form">
          <input type="number" step="any" class="voxel-input" placeholder="Ölçtüğün değer" aria-label="Ölçüm değeri" />
          ${vq.unit ? `<span class="unit-tag">${vq.unit}</span>` : ''}
          <button type="button" class="btn-voxel btn-sm btn-check-num">Kontrol Et</button>
        </div>
      `;
      inputArea.querySelector('.btn-check-num')?.addEventListener('click', () => {
        const val = Number(inputArea.querySelector('input').value);
        const tol = Number(vq.tolerance || 0);
        const ok = !Number.isNaN(val) && Math.abs(val - Number(vq.expectedValue)) <= tol;
        fb.hidden = false;
        fb.className = `mission-feedback feedback-box ${ok ? 'status-ok' : 'status-err'}`;
        fb.innerHTML = ok
          ? `<strong>✓ Doğru!</strong> ${vq.explanation}`
          : `<strong>✗ Tekrar dene:</strong> ${vq.hint}`;
        ok ? Gamification.playCorrect() : Gamification.playWrong();
        renderMath(fb);
      });
    } else if (vq.type === 'mcq' && Array.isArray(vq.options)) {
      const shuffled = shuffleOptions(vq.options, vq.answerIndex);
      const grid = document.createElement('div');
      grid.className = 'option-list';
      shuffled.items.forEach((opt, dIdx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';
        btn.innerHTML = opt.text;
        btn.addEventListener('click', () => {
          const ok = shuffled.isCorrect(dIdx);
          fb.hidden = false;
          fb.className = `mission-feedback feedback-box ${ok ? 'status-ok' : 'status-err'}`;
          fb.innerHTML = ok
            ? `<strong>✓ Doğru!</strong> ${vq.explanation}`
            : `<strong>✗ İpucu:</strong> ${vq.hint}`;
          ok ? Gamification.playCorrect() : Gamification.playWrong();
          renderMath(fb);
        });
        grid.appendChild(btn);
      });
      inputArea.appendChild(grid);
    } else if (vq.type === 'bridge') {
      inputArea.innerHTML = `<span class="voxel-card-meta">Bu görev laboratuvarda tamamlandığında otomatik doğrulanır.</span>`;
      EventBus.on('lab:mission-bridge-complete', ({ missionId }) => {
        if (missionId === m.id) {
          fb.hidden = false;
          fb.className = 'mission-feedback feedback-box status-ok';
          fb.innerHTML = `<strong>✓ Laboratuvar görevi doğrulandı!</strong> ${vq.explanation}`;
          Gamification.playCorrect();
        }
      });
    }

    missionsWrap.appendChild(mBox);
  });

  parentEl.appendChild(card);
  renderMath(card);
}
