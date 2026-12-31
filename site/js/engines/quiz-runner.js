/**
 * JJJ v2.1 Quick Quiz Runner
 * 75% mastery threshold, optional pausable/extendable timer, final-report feedback, Cheat Sheet enabled.
 */
import { CONFIG } from '../config.js';
import { Store } from '../store.js';
import { EventBus } from '../event-bus.js';
import { renderMath, shuffleOptions, setActiveCheatSheet } from '../math-ui.js';

export const QuizRunner = {
  async mount(topic, container) {
    try {
      const lRes = await fetch(`./data/${topic.files.lesson}`);
      if (lRes.ok) setActiveCheatSheet((await lRes.json()).cheatSheetHtml || '');
    } catch { /* ignore */ }

    const res = await fetch(`./data/${topic.files.quiz}`);
    const data = await res.json();
    const questions = data.questions || [];
    const prepared = questions.map((q) => ({
      q,
      sh: shuffleOptions(q.options, q.answerIndex, q.lockOptionOrder),
      selectedDisplayIdx: null
    }));

    const startTime = Date.now();
    let timerId = null;
    let remainingSec = (data.defaultTimerMin || 10) * 60;
    let timerRunning = false;

    container.innerHTML = `
      <div class="engine-header-row">
        <div>
          <h2>⚡ Hızlı Quiz (${questions.length} Soru)</h2>
          <p class="voxel-card-meta">Ustalık Rozeti Eşiği: %${CONFIG.QUIZ_MASTERY_THRESHOLD}</p>
        </div>
        <div class="timer-controls">
          <span id="quiz-timer-display" class="pill-tag">⏱️ İsteğe Bağlı</span>
          <button id="btn-timer-toggle" class="btn-chip" type="button">Başlat</button>
          <button id="btn-timer-extend" class="btn-chip" type="button">+5 dk</button>
        </div>
      </div>
      <div id="quiz-questions" class="engine-stack"></div>
      <button id="btn-submit-quiz" class="btn-voxel btn-secondary" type="button">Quiz'i Teslim Et ve Sonucu Gör</button>
      <div id="quiz-report" hidden></div>
    `;

    const timerDisp = container.querySelector('#quiz-timer-display');
    const toggleBtn = container.querySelector('#btn-timer-toggle');

    function drawTime() {
      const m = Math.floor(remainingSec / 60);
      const s = remainingSec % 60;
      timerDisp.textContent = `⏱️ ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    toggleBtn?.addEventListener('click', () => {
      if (timerRunning) {
        clearInterval(timerId);
        timerRunning = false;
        toggleBtn.textContent = 'Devam Et';
      } else {
        timerRunning = true;
        toggleBtn.textContent = 'Duraklat';
        drawTime();
        timerId = setInterval(() => {
          if (remainingSec > 0) { remainingSec--; drawTime(); }
          else { clearInterval(timerId); timerRunning = false; }
        }, 1000);
      }
    });

    container.querySelector('#btn-timer-extend')?.addEventListener('click', () => {
      remainingSec += 300;
      drawTime();
    });

    const listEl = container.querySelector('#quiz-questions');
    prepared.forEach((item, qIdx) => {
      const card = document.createElement('article');
      card.className = 'engine-card';
      card.innerHTML = `
        <div class="badge-row"><span class="pill-tag">Soru ${qIdx + 1}</span><span class="pill-tag">${item.q.outcomeCode}</span></div>
        <div class="question-prompt">${item.q.prompt}</div>
        <div class="option-list"></div>
      `;
      const optList = card.querySelector('.option-list');
      item.sh.items.forEach((o, dIdx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'option-btn';
        b.innerHTML = o.text;
        b.addEventListener('click', () => {
          item.selectedDisplayIdx = dIdx;
          optList.querySelectorAll('.option-btn').forEach((x) => x.classList.remove('selected'));
          b.classList.add('selected');
        });
        optList.appendChild(b);
      });
      listEl.appendChild(card);
    });

    container.querySelector('#btn-submit-quiz')?.addEventListener('click', () => {
      clearInterval(timerId);
      let correctCount = 0;
      const reportLines = [];

      prepared.forEach((item, idx) => {
        const ok = item.selectedDisplayIdx !== null && item.sh.isCorrect(item.selectedDisplayIdx);
        if (ok) {
          correctCount++;
        } else {
          const correctText = item.q.options[item.q.answerIndex];
          Store.addError({
            topicKey: topic.topicKey,
            source: 'QUIZ',
            questionId: item.q.id,
            prompt: item.q.prompt,
            correctText,
            explanation: item.q.explanation
          });
          Store.enqueueSync('error_add', topic.topicKey, { source: 'QUIZ', questionId: item.q.id });
        }
        reportLines.push(`
          <div class="feedback-box ${ok ? 'status-ok' : 'status-err'}">
            <strong>Soru ${idx + 1}: ${ok ? '✓ Doğru' : '✗ Yanlış'}</strong><br/>
            ${!ok ? `<em>Doğru Cevap:</em> ${item.q.options[item.q.answerIndex]}<br/>` : ''}
            ${item.q.explanation}
          </div>
        `);
      });

      const scorePct = Math.round((correctCount / Math.max(1, prepared.length)) * 100);
      const passed75 = scorePct >= CONFIG.QUIZ_MASTERY_THRESHOLD;
      const durationSec = Math.round((Date.now() - startTime) / 1000);

      const rep = container.querySelector('#quiz-report');
      rep.hidden = false;
      rep.innerHTML = `
        <div class="engine-card">
          <h2>${passed75 ? '🏅 Ustalık Rozeti Kazanıldı!' : '📊 Quiz Sonuç Raporu'}</h2>
          <p><strong>Puan:</strong> %${scorePct} (${correctCount} / ${prepared.length})</p>
          <div class="engine-stack">${reportLines.join('')}</div>
        </div>
      `;
      renderMath(rep);
      rep.scrollIntoView({ behavior: 'smooth' });

      EventBus.emit('quiz:completed', {
        topicKey: topic.topicKey,
        scorePct,
        passed75,
        durationSec
      });
    });

    renderMath(container);
  }
};
