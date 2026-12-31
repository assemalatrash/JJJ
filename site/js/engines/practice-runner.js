/**
 * JJJ v2.1 Practice Runner
 * Single graduated flow: Easy -> Medium -> Hard -> Labs -> Games (no sub-tabs).
 * Wrong answer gives Hint + 2nd Attempt before revealing solution, logging errors to Hata Defterim.
 */
import { Store } from '../store.js';
import { EventBus } from '../event-bus.js';
import { renderMath, shuffleOptions, setActiveCheatSheet } from '../math-ui.js';
import { Gamification } from '../services/gamification.js';
import { renderLabCard } from '../services/lab-bridge.js';
import { GameHub } from './game-hub.js';

export const PracticeRunner = {
  async mount(topic, container) {
    // Load Cheat Sheet from lesson.json so it is accessible in PRACTICE too
    try {
      const lRes = await fetch(`./data/${topic.files.lesson}`);
      if (lRes.ok) {
        const lData = await lRes.json();
        setActiveCheatSheet(lData.cheatSheetHtml || '');
      }
    } catch { /* ignore */ }

    const url = `./data/${topic.files.practice}`;
    const baseDir = url.slice(0, url.lastIndexOf('/'));
    const res = await fetch(url);
    const data = await res.json();

    container.innerHTML = '<div class="engine-stack" id="practice-flow"></div>';
    const flow = container.querySelector('#practice-flow');

    const diffLabel = { easy: 'Kolay', medium: 'Orta', hard: 'İleri' };
    (data.exercises || []).forEach((ex, idx) => {
      const sh = shuffleOptions(ex.options, ex.answerIndex, ex.lockOptionOrder);
      let attempts = 0;
      let resolved = false;

      const card = document.createElement('article');
      card.className = 'engine-card';
      card.innerHTML = `
        <div class="badge-row">
          <span class="pill-tag">Alıştırma ${idx + 1}</span>
          <span class="pill-tag diff-${ex.difficulty}">${diffLabel[ex.difficulty] || ex.difficulty}</span>
          <span class="pill-tag">${ex.outcomeCode}</span>
        </div>
        <div class="question-prompt">${ex.prompt}</div>
        <div class="option-list"></div>
        <div class="feedback-slot"></div>
      `;

      const list = card.querySelector('.option-list');
      const fb = card.querySelector('.feedback-slot');

      sh.items.forEach((opt, dIdx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';
        btn.innerHTML = opt.text;
        btn.addEventListener('click', () => {
          if (resolved) return;
          attempts++;
          const ok = sh.isCorrect(dIdx);
          if (ok) {
            resolved = true;
            btn.classList.add('status-ok');
            Gamification.playCorrect();
            fb.innerHTML = `<div class="feedback-box status-ok"><strong>✓ Harika!</strong> ${ex.explanation}</div>`;
          } else if (attempts === 1) {
            btn.classList.add('status-err');
            Gamification.playWrong();
            fb.innerHTML = `<div class="feedback-box warn-box"><strong>💡 İpucu (2. Deneme Hakkı):</strong> ${ex.hint}</div>`;
          } else {
            resolved = true;
            btn.classList.add('status-err');
            Gamification.playWrong();
            const correctText = ex.options[ex.answerIndex];
            fb.innerHTML = `<div class="feedback-box status-err"><strong>✗ Doğru Cevap:</strong> ${correctText}<br/>${ex.explanation}</div>`;
            Store.addError({
              topicKey: topic.topicKey,
              source: 'PRACTICE',
              questionId: ex.id,
              prompt: ex.prompt,
              correctText,
              explanation: ex.explanation
            });
            Store.enqueueSync('error_add', topic.topicKey, { source: 'PRACTICE', questionId: ex.id });
          }
          renderMath(fb);
        });
        list.appendChild(btn);
      });

      flow.appendChild(card);
    });

    // Interactive Labs with Missions
    (data.labs || []).forEach((lab) => renderLabCard(lab, flow));

    // Educational Games
    for (const gRef of (data.gameRefs || [])) {
      await GameHub.mountGameFromUrl(`${baseDir}/${gRef}`, flow);
    }

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'btn-voxel btn-secondary';
    doneBtn.textContent = '✓ Alıştırmaları Tamamladım';
    doneBtn.addEventListener('click', () => {
      EventBus.emit('practice:completed', { topicKey: topic.topicKey });
    });
    flow.appendChild(doneBtn);

    renderMath(container);
  }
};
