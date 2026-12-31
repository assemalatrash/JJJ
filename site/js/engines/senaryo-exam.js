/**
 * JJJ v2.1 Senaryo Exam Runner (4B)
 * 100 points, 0% MCQ, free navigation, optional pausable/extendable 40-min timer,
 * automatic partial grading (TAM / KISMİ / SIFIR), rubric breakdown, and hints for wrong answers.
 */
import { CONFIG } from '../config.js';
import { EventBus } from '../event-bus.js';
import { renderMath, setActiveCheatSheet } from '../math-ui.js';

const componentRenderers = new Map();

export function registerSenaryoComponent(name, renderer) {
  componentRenderers.set(name, renderer);
}

// Default structured builder supporting all 6 core + extensible components cleanly
function renderStructuredComponent(q, host) {
  const cd = q.componentData || {};
  const state = { inputs: {} };

  if (q.component === 'stepProof3') {
    const formulas = cd.formulaOptions || ['F = m·a', 'v = x / t'];
    host.innerHTML = `
      <div class="step3-grid">
        <label><strong>1. Adım (Formül / Yasa):</strong>
          <select class="voxel-input" data-field="formula">
            <option value="">Seçiniz...</option>
            ${formulas.map((f) => `<option value="${f}">${f}</option>`).join('')}
          </select>
        </label>
        <label><strong>2. Adım (Verilenleri Yerine Koyma):</strong>
          <input type="text" class="voxel-input" data-field="substitution" placeholder="Örn: 12 / 4" />
        </label>
        <div class="inline-form">
          <label><strong>3. Adım (Sonuç):</strong>
            <input type="number" step="any" class="voxel-input" data-field="result" placeholder="Sayısal değer" />
          </label>
          ${cd.noUnit ? '' : `<label><strong>Birim:</strong><input type="text" class="voxel-input" data-field="unit" placeholder="Örn: m/s" /></label>`}
        </div>
      </div>
    `;
    return () => {
      const f = host.querySelector('[data-field="formula"]')?.value || '';
      const sub = (host.querySelector('[data-field="substitution"]')?.value || '').trim();
      const val = Number(host.querySelector('[data-field="result"]')?.value);
      const unit = (host.querySelector('[data-field="unit"]')?.value || '').trim();
      const tol = Number(cd.tolerance || 0.05);
      let earned = 0;
      const maxPts = q.points;
      const formulaOk = cd.expectedFormula ? f === cd.expectedFormula : Boolean(f);
      const subOk = Boolean(sub.length >= 2);
      const valOk = !Number.isNaN(val) && Math.abs(val - Number(cd.expectedValue)) <= tol;
      const unitOk = cd.noUnit || !cd.expectedUnit || unit.toLowerCase() === String(cd.expectedUnit).toLowerCase();
      if (formulaOk) earned += Math.round(maxPts * 0.3);
      if (subOk) earned += Math.round(maxPts * 0.25);
      if (valOk) earned += Math.round(maxPts * (cd.noUnit ? 0.45 : 0.3));
      if (!cd.noUnit && unitOk) earned += maxPts - Math.round(maxPts * 0.3) - Math.round(maxPts * 0.25) - Math.round(maxPts * 0.3);
      return Math.min(maxPts, earned);
    };
  }

  if (q.component === 'symbolCompare') {
    host.innerHTML = `
      <div class="inline-form">
        <label><strong>Karşılaştırma:</strong>
          <select class="voxel-input" data-field="sym">
            <option value="">Seç...</option>
            <option value=">">&gt;</option>
            <option value="=">=</option>
            <option value="<">&lt;</option>
          </select>
        </label>
        <label><strong>Oran / Değer:</strong>
          <input type="number" step="any" class="voxel-input" data-field="ratio" placeholder="Örn: 2" />
        </label>
      </div>
    `;
    return () => {
      const sym = host.querySelector('[data-field="sym"]')?.value;
      const ratio = Number(host.querySelector('[data-field="ratio"]')?.value);
      let earned = 0;
      if (sym === cd.expectedSymbol) earned += Math.round(q.points * 0.5);
      if (!Number.isNaN(ratio) && Math.abs(ratio - Number(cd.expectedRatio)) <= Number(cd.tolerance || 0.05)) {
        earned += q.points - Math.round(q.points * 0.5);
      }
      return earned;
    };
  }

  // Generic structured partial-credit builder (tableReverse, stepGraph, dataPredict, sentenceProof, labelDiagram, stepOrder)
  const fields = cd.fields || [{ id: 'ans', label: 'Çözüm / Gerekçe', expected: cd.expectedValue || '' }];
  host.innerHTML = fields.map((f) => `
    <label class="field-stack">
      <strong>${f.label}</strong>
      <input type="text" class="voxel-input" data-fid="${f.id}" placeholder="${f.placeholder || 'Cevabını yaz...'}" />
    </label>
  `).join('');

  return () => {
    let matched = 0;
    fields.forEach((f) => {
      const val = (host.querySelector(`[data-fid="${f.id}"]`)?.value || '').trim().toLowerCase();
      const exp = String(f.expected || '').trim().toLowerCase();
      if (exp && val === exp) matched++;
      else if (!exp && val.length >= 2) matched++;
    });
    return Math.round((matched / Math.max(1, fields.length)) * q.points);
  };
}

export const SenaryoExamRunner = {
  async mount(topic, container) {
    try {
      const lRes = await fetch(`./data/${topic.files.lesson}`);
      if (lRes.ok) setActiveCheatSheet((await lRes.json()).cheatSheetHtml || '');
    } catch { /* ignore */ }

    const res = await fetch(`./data/${topic.files.senaryoExam}`);
    const data = await res.json();
    const questions = data.questions || [];
    const graders = [];
    const startTime = Date.now();

    let timerId = null;
    let remainingSec = (data.defaultTimerMin || CONFIG.SENARYO_DEFAULT_TIMER_MIN) * 60;
    let timerRunning = false;

    container.innerHTML = `
      <div class="engine-header-row">
        <div>
          <h2>📝 Yazılı Sınav Simülasyonu (100 Puan)</h2>
          <p class="voxel-card-meta">%0 Çoktan Seçmeli · Otomatik Kısmi Puanlama</p>
        </div>
        <div class="timer-controls">
          <span id="exam-timer-display" class="pill-tag">⏱️ 40:00</span>
          <button id="btn-exam-timer" class="btn-chip" type="button">Başlat</button>
          <button id="btn-exam-extend" class="btn-chip" type="button">+10 dk</button>
        </div>
      </div>
      <div id="exam-questions" class="engine-stack"></div>
      <button id="btn-submit-exam" class="btn-voxel btn-secondary" type="button">Sınav Kağıdını Teslim Et</button>
      <div id="exam-report" hidden></div>
    `;

    const disp = container.querySelector('#exam-timer-display');
    const tBtn = container.querySelector('#btn-exam-timer');
    function drawTime() {
      disp.textContent = `⏱️ ${String(Math.floor(remainingSec / 60)).padStart(2, '0')}:${String(remainingSec % 60).padStart(2, '0')}`;
    }
    tBtn?.addEventListener('click', () => {
      if (timerRunning) { clearInterval(timerId); timerRunning = false; tBtn.textContent = 'Devam Et'; }
      else {
        timerRunning = true; tBtn.textContent = 'Duraklat'; drawTime();
        timerId = setInterval(() => {
          if (remainingSec > 0) { remainingSec--; drawTime(); }
          else { clearInterval(timerId); timerRunning = false; }
        }, 1000);
      }
    });
    container.querySelector('#btn-exam-extend')?.addEventListener('click', () => { remainingSec += 600; drawTime(); });

    const qList = container.querySelector('#exam-questions');
    questions.forEach((q, idx) => {
      const card = document.createElement('article');
      card.className = 'engine-card';
      card.innerHTML = `
        <div class="badge-row">
          <span class="pill-tag">Soru ${idx + 1} (${q.points} Puan)</span>
          <span class="pill-tag">${q.outcomeCode}</span>
          <span class="pill-tag">${q.component}</span>
        </div>
        <div class="question-prompt">${q.prompt}</div>
        <div class="comp-host"></div>
      `;
      const host = card.querySelector('.comp-host');
      const custom = componentRenderers.get(q.component);
      const gradeFn = custom ? custom(q, host) : renderStructuredComponent(q, host);
      graders.push({ q, gradeFn });
      qList.appendChild(card);
    });

    container.querySelector('#btn-submit-exam')?.addEventListener('click', () => {
      clearInterval(timerId);
      let totalEarned = 0;
      const breakdown = {};
      const rowsHtml = [];

      graders.forEach(({ q, gradeFn }, idx) => {
        const earned = gradeFn();
        totalEarned += earned;
        const status = earned >= q.points ? 'TAM' : earned > 0 ? 'KISMİ' : 'SIFIR';
        breakdown[q.id] = { earned, max: q.points, status };
        rowsHtml.push(`
          <div class="feedback-box ${status === 'TAM' ? 'status-ok' : status === 'KISMİ' ? 'warn-box' : 'status-err'}">
            <strong>Soru ${idx + 1}: ${earned} / ${q.points} Puan (${status})</strong><br/>
            ${status !== 'TAM' ? `<div><strong>💡 İpucu:</strong> ${q.wrongHint}</div>` : ''}
            <div><strong>Örnek Cevap:</strong> ${q.modelAnswer}</div>
          </div>
        `);
      });

      const rep = container.querySelector('#exam-report');
      rep.hidden = false;
      rep.innerHTML = `
        <div class="engine-card">
          <h2>📊 Sınav Değerlendirme Raporu: ${totalEarned} / 100</h2>
          <div class="engine-stack">${rowsHtml.join('')}</div>
        </div>
      `;
      renderMath(rep);
      rep.scrollIntoView({ behavior: 'smooth' });

      EventBus.emit('senaryo:completed', {
        topicKey: topic.topicKey,
        score100: totalEarned,
        breakdown,
        durationSec: Math.round((Date.now() - startTime) / 1000)
      });
    });

    renderMath(container);
  }
};
