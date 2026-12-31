/**
 * JJJ v2.1 Senaryo Prep Runner (4A)
 * Fixed structure per scenario: What's asked + Thinking steps + Common traps + Guided problem (3 hints) + Benzer Soru.
 */
import { renderMath, setActiveCheatSheet } from '../math-ui.js';

function renderProblemBox(problem, label) {
  let hintIdx = 0;
  const box = document.createElement('div');
  box.className = 'senaryo-problem-box';
  box.innerHTML = `
    <h4>${label}</h4>
    <div class="question-prompt">${problem.prompt}</div>
    <textarea class="voxel-textarea" rows="3" placeholder="Çözüm adımlarını burada planla..."></textarea>
    <div class="inline-form">
      <button type="button" class="btn-voxel btn-ghost btn-sm btn-hint">💡 İpucu Göster (0/${(problem.hints || []).length})</button>
      <button type="button" class="btn-voxel btn-secondary btn-sm btn-model">✓ Örnek Çözümü Gör</button>
    </div>
    <div class="hints-slot"></div>
    <div class="model-slot" hidden></div>
  `;

  const hintBtn = box.querySelector('.btn-hint');
  const hintsSlot = box.querySelector('.hints-slot');
  const modelSlot = box.querySelector('.model-slot');

  hintBtn?.addEventListener('click', () => {
    const hints = problem.hints || [];
    if (hintIdx < hints.length) {
      const p = document.createElement('div');
      p.className = 'feedback-box warn-box';
      p.innerHTML = `<strong>İpucu ${hintIdx + 1}:</strong> ${hints[hintIdx]}`;
      hintsSlot.appendChild(p);
      hintIdx++;
      hintBtn.textContent = `💡 İpucu Göster (${hintIdx}/${hints.length})`;
      renderMath(p);
    }
  });

  box.querySelector('.btn-model')?.addEventListener('click', () => {
    modelSlot.hidden = !modelSlot.hidden;
    modelSlot.innerHTML = `<div class="feedback-box status-ok"><strong>Örnek Çözüm:</strong><br/>${problem.modelAnswer}</div>`;
    renderMath(modelSlot);
  });

  return box;
}

export const SenaryoPrepRunner = {
  async mount(topic, container) {
    try {
      const lRes = await fetch(`./data/${topic.files.lesson}`);
      if (lRes.ok) setActiveCheatSheet((await lRes.json()).cheatSheetHtml || '');
    } catch { /* ignore */ }

    const res = await fetch(`./data/${topic.files.senaryoPrep}`);
    const data = await res.json();

    container.innerHTML = '<div class="engine-stack" id="prep-list"></div>';
    const list = container.querySelector('#prep-list');

    (data.patterns || []).forEach((pat) => {
      const card = document.createElement('article');
      card.className = 'engine-card';
      card.innerHTML = `
        <div class="badge-row">
          <span class="pill-tag">Senaryo ${pat.scenarioNo}</span>
          <span class="pill-tag">${pat.outcomeCode}</span>
        </div>
        <h3>${pat.title}</h3>
        <div class="idea-card tone-info"><strong>🎯 Ne İsteniyor?</strong><p>${pat.whatIsAsked}</p></div>
        <div class="idea-card tone-tip"><strong>🧭 Nasıl Düşünmelisin?</strong><ol>${(pat.thinkingSteps || []).map((s) => `<li>${s}</li>`).join('')}</ol></div>
        <div class="idea-card tone-warning"><strong>⚠️ Sık Yapılan Tuzaklar:</strong><ul>${(pat.commonTraps || []).map((t) => `<li>${t}</li>`).join('')}</ul></div>
        <div class="guided-slot"></div>
        <button type="button" class="btn-voxel btn-accent btn-sm btn-similar">🔁 Benzer Soru ile Pekiştir</button>
        <div class="similar-slot" hidden></div>
      `;

      card.querySelector('.guided-slot').appendChild(renderProblemBox(pat.guidedProblem, '📝 Rehberli Alıştırma'));
      const simSlot = card.querySelector('.similar-slot');
      simSlot.appendChild(renderProblemBox(pat.similarProblem, '🔁 Benzer Pekiştirme Sorusu'));

      card.querySelector('.btn-similar')?.addEventListener('click', () => {
        simSlot.hidden = !simSlot.hidden;
      });

      list.appendChild(card);
    });

    renderMath(container);
  }
};
