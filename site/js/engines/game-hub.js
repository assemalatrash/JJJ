/**
 * JJJ v2.1 Unified Hierarchical Game Hub
 * Envelope: { schemaVersion, id, topicKey, type, title, instructions, explanation, data }
 */
import { EventBus } from '../event-bus.js';
import { renderMath, shuffleOptions } from '../math-ui.js';
import { Gamification } from '../services/gamification.js';

const registry = new Map();

export function registerGameType(type, renderer) {
  registry.set(type, renderer);
}

function finishGame(game, container, score, attempts) {
  const doneBox = document.createElement('div');
  doneBox.className = 'feedback-box status-ok';
  doneBox.innerHTML = `<strong>🏆 Oyun Tamamlandı!</strong> Skor: %${Math.round(score)}<br/>${game.explanation}`;
  container.appendChild(doneBox);
  renderMath(doneBox);
  EventBus.emit('game:completed', {
    topicKey: game.topicKey,
    gameType: game.type,
    score: Math.round(score),
    attempts
  });
}

// 1. quick-mcq
registerGameType('quick-mcq', (game, body) => {
  const items = game.data.items || [];
  let idx = 0, correct = 0;
  function renderQ() {
    if (idx >= items.length) {
      body.innerHTML = '';
      finishGame(game, body, (correct / Math.max(1, items.length)) * 100, items.length);
      return;
    }
    const q = items[idx];
    const sh = shuffleOptions(q.options, q.answerIndex);
    body.innerHTML = `
      <div class="voxel-card-meta">Soru ${idx + 1} / ${items.length}</div>
      <div class="question-prompt">${q.prompt}</div>
      <div class="option-list"></div>
      <div class="feedback-slot"></div>
    `;
    const list = body.querySelector('.option-list');
    const fb = body.querySelector('.feedback-slot');
    sh.items.forEach((o, dIdx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'option-btn';
      b.innerHTML = o.text;
      b.addEventListener('click', () => {
        const ok = sh.isCorrect(dIdx);
        if (ok) { correct++; Gamification.playCorrect(); } else { Gamification.playWrong(); }
        fb.innerHTML = `<div class="feedback-box ${ok ? 'status-ok' : 'status-err'}">${ok ? '✓ Doğru!' : '✗ Yanlış.'} ${q.explanation}</div>`;
        renderMath(fb);
        setTimeout(() => { idx++; renderQ(); }, 1100);
      });
      list.appendChild(b);
    });
    renderMath(body);
  }
  renderQ();
});

// 2. true-false-sprint (Doğru / Yanlış locked order)
registerGameType('true-false-sprint', (game, body) => {
  const items = game.data.items || [];
  let idx = 0, correct = 0;
  function renderQ() {
    if (idx >= items.length) {
      body.innerHTML = '';
      finishGame(game, body, (correct / Math.max(1, items.length)) * 100, items.length);
      return;
    }
    const q = items[idx];
    body.innerHTML = `
      <div class="voxel-card-meta">${idx + 1} / ${items.length}</div>
      <div class="question-prompt">${q.statement}</div>
      <div class="tf-row">
        <button type="button" class="btn-voxel btn-secondary" data-ans="0">✓ Doğru</button>
        <button type="button" class="btn-voxel btn-ghost" data-ans="1">✗ Yanlış</button>
      </div>
      <div class="feedback-slot"></div>
    `;
    const fb = body.querySelector('.feedback-slot');
    body.querySelectorAll('[data-ans]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = Number(btn.dataset.ans) === q.answerIndex;
        if (ok) { correct++; Gamification.playCorrect(); } else { Gamification.playWrong(); }
        fb.innerHTML = `<div class="feedback-box ${ok ? 'status-ok' : 'status-err'}">${ok ? '✓ Doğru!' : '✗ Yanlış.'} ${q.explanation}</div>`;
        renderMath(fb);
        setTimeout(() => { idx++; renderQ(); }, 1000);
      });
    });
    renderMath(body);
  }
  renderQ();
});

// 3. match-pairs
registerGameType('match-pairs', (game, body) => {
  const pairs = game.data.pairs || [];
  const rightOrder = pairs.map((p, i) => ({ text: p.right, idx: i })).sort(() => Math.random() - 0.5);
  let selectedLeft = null;
  let matched = new Set();
  let attempts = 0;

  function render() {
    if (matched.size === pairs.length) {
      body.innerHTML = '';
      finishGame(game, body, Math.max(50, (pairs.length / Math.max(1, attempts)) * 100), attempts);
      return;
    }
    body.innerHTML = '<div class="match-grid"><div class="match-col" id="m-left"></div><div class="match-col" id="m-right"></div></div>';
    const lCol = body.querySelector('#m-left');
    const rCol = body.querySelector('#m-right');

    pairs.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `option-btn ${matched.has(i) ? 'status-ok' : ''} ${selectedLeft === i ? 'selected' : ''}`;
      b.disabled = matched.has(i);
      b.innerHTML = p.left;
      b.addEventListener('click', () => { selectedLeft = i; render(); });
      lCol.appendChild(b);
    });

    rightOrder.forEach((r) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `option-btn ${matched.has(r.idx) ? 'status-ok' : ''}`;
      b.disabled = matched.has(r.idx);
      b.innerHTML = r.text;
      b.addEventListener('click', () => {
        if (selectedLeft === null) return;
        attempts++;
        if (selectedLeft === r.idx) {
          matched.add(r.idx);
          selectedLeft = null;
          Gamification.playCorrect();
        } else {
          Gamification.playWrong();
        }
        render();
      });
      rCol.appendChild(b);
    });
    renderMath(body);
  }
  render();
});

// 4. bucket-sort
registerGameType('bucket-sort', (game, body) => {
  const cats = game.data.categories || [];
  const items = [...(game.data.items || [])].sort(() => Math.random() - 0.5);
  let idx = 0, correct = 0;

  function render() {
    if (idx >= items.length) {
      body.innerHTML = '';
      finishGame(game, body, (correct / Math.max(1, items.length)) * 100, items.length);
      return;
    }
    const item = items[idx];
    body.innerHTML = `
      <div class="voxel-card-meta">Kart ${idx + 1} / ${items.length}</div>
      <div class="question-prompt">${item.label}</div>
      <div class="option-list"></div>
    `;
    const list = body.querySelector('.option-list');
    cats.forEach((cat, cIdx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'option-btn';
      b.innerHTML = `📦 ${cat}`;
      b.addEventListener('click', () => {
        if (cIdx === item.categoryIndex) { correct++; Gamification.playCorrect(); }
        else { Gamification.playWrong(); }
        idx++;
        render();
      });
      list.appendChild(b);
    });
    renderMath(body);
  }
  render();
});

// 5. sequence-order
registerGameType('sequence-order', (game, body) => {
  const target = game.data.steps || [];
  const current = [...target].sort(() => Math.random() - 0.5);
  let attempts = 0;

  function render() {
    body.innerHTML = '<div class="engine-stack" id="seq-list"></div><button type="button" class="btn-voxel btn-sm" id="btn-seq-check">Sıralamayı Kontrol Et</button><div class="feedback-slot"></div>';
    const list = body.querySelector('#seq-list');
    current.forEach((step, i) => {
      const row = document.createElement('div');
      row.className = 'seq-row';
      row.innerHTML = `
        <span><strong>${i + 1}.</strong> ${step}</span>
        <span class="seq-btns">
          <button type="button" class="btn-icon" ${i === 0 ? 'disabled' : ''} data-up="${i}" aria-label="Yukarı">↑</button>
          <button type="button" class="btn-icon" ${i === current.length - 1 ? 'disabled' : ''} data-dn="${i}" aria-label="Aşağı">↓</button>
        </span>
      `;
      list.appendChild(row);
    });
    body.querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.up);
      [current[i - 1], current[i]] = [current[i], current[i - 1]];
      render();
    }));
    body.querySelectorAll('[data-dn]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.dn);
      [current[i + 1], current[i]] = [current[i], current[i + 1]];
      render();
    }));
    body.querySelector('#btn-seq-check')?.addEventListener('click', () => {
      attempts++;
      const ok = current.every((s, i) => s === target[i]);
      if (ok) {
        body.innerHTML = '';
        finishGame(game, body, Math.max(60, 100 - (attempts - 1) * 15), attempts);
      } else {
        Gamification.playWrong();
        body.querySelector('.feedback-slot').innerHTML = '<div class="feedback-box status-err">✗ Sıralama henüz doğru değil, tekrar dene.</div>';
      }
    });
    renderMath(body);
  }
  render();
});

// 6 & 7. equation-builder & fill-blanks (Unified tiles contract)
function renderTileGame(game, body) {
  const rounds = game.data.rounds || [];
  let rIdx = 0, correct = 0;

  function renderRound() {
    if (rIdx >= rounds.length) {
      body.innerHTML = '';
      finishGame(game, body, (correct / Math.max(1, rounds.length)) * 100, rounds.length);
      return;
    }
    const r = rounds[rIdx];
    const picked = [];
    const shuffledTiles = [...r.tiles].sort(() => Math.random() - 0.5);

    function draw() {
      body.innerHTML = `
        <div class="voxel-card-meta">Tur ${rIdx + 1} / ${rounds.length}</div>
        <div class="question-prompt">${r.prompt}</div>
        <div class="tile-answer-bar">${picked.length ? picked.map((t) => `<span class="tile-chip">${t}</span>`).join(' ') : '<span class="voxel-card-meta">Kartlara dokunarak oluştur...</span>'}</div>
        <div class="tile-bank"></div>
        <div class="inline-form">
          <button type="button" class="btn-voxel btn-ghost btn-sm" id="btn-tile-reset">Temizle</button>
          <button type="button" class="btn-voxel btn-sm" id="btn-tile-check">Kontrol Et</button>
        </div>
        <div class="feedback-slot"></div>
      `;
      const bank = body.querySelector('.tile-bank');
      shuffledTiles.forEach((tile) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'tile-btn';
        b.innerHTML = tile;
        b.addEventListener('click', () => { picked.push(tile); draw(); });
        bank.appendChild(b);
      });
      body.querySelector('#btn-tile-reset')?.addEventListener('click', () => { picked.length = 0; draw(); });
      body.querySelector('#btn-tile-check')?.addEventListener('click', () => {
        const ok = picked.join('|') === r.solution.join('|');
        const fb = body.querySelector('.feedback-slot');
        if (ok) {
          correct++;
          Gamification.playCorrect();
          fb.innerHTML = `<div class="feedback-box status-ok">✓ Doğru! ${r.explanation}</div>`;
          renderMath(fb);
          setTimeout(() => { rIdx++; renderRound(); }, 1000);
        } else {
          Gamification.playWrong();
          fb.innerHTML = `<div class="feedback-box status-err">✗ Sıralama veya parça eksik. Tekrar dene.</div>`;
        }
      });
      renderMath(body);
    }
    draw();
  }
  renderRound();
}
registerGameType('equation-builder', renderTileGame);
registerGameType('fill-blanks', renderTileGame);

// 8. flashcard-flip
registerGameType('flashcard-flip', (game, body) => {
  const cards = game.data.cards || [];
  let idx = 0, flipped = false;
  function render() {
    if (idx >= cards.length) {
      body.innerHTML = '';
      finishGame(game, body, 100, cards.length);
      return;
    }
    const c = cards[idx];
    body.innerHTML = `
      <div class="voxel-card-meta">Kart ${idx + 1} / ${cards.length} (Çevirmek için dokun)</div>
      <button type="button" class="flashcard-box" id="btn-flip">
        ${flipped ? `<strong>Cevap:</strong><br/>${c.back}` : `<strong>Kavram:</strong><br/>${c.front}`}
      </button>
      <div class="inline-form">
        <button type="button" class="btn-voxel btn-sm" id="btn-fc-next">${idx === cards.length - 1 ? 'Bitir ✓' : 'Sonraki Kart →'}</button>
      </div>
    `;
    body.querySelector('#btn-flip')?.addEventListener('click', () => { flipped = !flipped; render(); });
    body.querySelector('#btn-fc-next')?.addEventListener('click', () => { idx++; flipped = false; render(); });
    renderMath(body);
  }
  render();
});

// 9. label-spot
registerGameType('label-spot', (game, body) => {
  const spots = game.data.spots || [];
  let idx = 0, correct = 0;
  function render() {
    if (idx >= spots.length) {
      body.innerHTML = '';
      finishGame(game, body, (correct / Math.max(1, spots.length)) * 100, spots.length);
      return;
    }
    const target = spots[idx];
    const mediaHtml = game.data.media?.kind === 'svg'
      ? game.data.media.svgHtml
      : `<img src="${game.data.media?.src || ''}" alt="${game.data.media?.alt || ''}" loading="lazy" />`;

    body.innerHTML = `
      <div class="voxel-card-meta">Etiket ${idx + 1} / ${spots.length}: <strong>${target.label}</strong> noktasını seç</div>
      <div class="label-spot-stage">
        ${mediaHtml}
        ${spots.map((s, sIdx) => `<button type="button" class="spot-pin" style="left:${s.xPct}%;top:${s.yPct}%" data-spot="${sIdx}">${sIdx + 1}</button>`).join('')}
      </div>
    `;
    body.querySelectorAll('.spot-pin').forEach((pin) => {
      pin.addEventListener('click', () => {
        if (Number(pin.dataset.spot) === idx) { correct++; Gamification.playCorrect(); }
        else { Gamification.playWrong(); }
        idx++;
        render();
      });
    });
    renderMath(body);
  }
  render();
});

export const GameHub = {
  async mountGameFromUrl(url, parentEl) {
    const card = document.createElement('section');
    card.className = 'engine-card game-card';
    parentEl.appendChild(card);

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const game = await res.json();
      const renderer = registry.get(game.type);

      card.innerHTML = `
        <span class="pill-tag">🎮 Oyun · ${game.type}</span>
        <h3>${game.title}</h3>
        <p class="voxel-card-meta">${game.instructions}</p>
        <div class="game-body"></div>
      `;

      const body = card.querySelector('.game-body');
      if (!renderer) {
        body.innerHTML = `<p class="voxel-card-meta">Desteklenmeyen oyun türü: ${game.type}</p>`;
        return;
      }
      renderer(game, body);
    } catch (err) {
      card.innerHTML = `<p class="voxel-card-meta">Oyun yüklenemedi (${url}).</p>`;
    }
  }
};
