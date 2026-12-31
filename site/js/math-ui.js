/**
 * MathUI: KaTeX rendering, Option Shuffler (preserving origIdx & locked Doğru/Yanlış),
 * Lightbox + Pinch/Button Zoom, Optional Turkish TTS, and Global Cheat Sheet modal.
 */

const LOCKED_TF_PAIRS = new Set(['doğru|yanlış', 'yanlış|doğru']);

export function renderMath(rootEl) {
  if (!rootEl || typeof window.renderMathInElement !== 'function') return;
  try {
    window.renderMathInElement(rootEl, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false }
      ],
      throwOnError: false
    });
  } catch (err) {
    console.warn('[MathUI] KaTeX render warning:', err);
  }
}

export function shuffleOptions(options = [], answerIndex = 0, lockOptionOrder = false) {
  const indexed = options.map((text, origIdx) => ({ text, origIdx }));
  const normalizedKey = options.map((o) => String(o).trim().toLowerCase()).join('|');
  const shouldLock = lockOptionOrder || LOCKED_TF_PAIRS.has(normalizedKey);

  if (!shouldLock && indexed.length > 1) {
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
    }
  }
  return {
    items: indexed,
    isCorrect(displayIdx) {
      return Boolean(indexed[displayIdx] && indexed[displayIdx].origIdx === answerIndex);
    }
  };
}

// Optional Turkish TTS (Web Speech API, click-triggered only)
export const TTS = {
  isSupported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  },
  stop() {
    if (this.isSupported()) window.speechSynthesis.cancel();
  },
  speak(text) {
    if (!this.isSupported() || !text) return;
    this.stop();
    const utter = new SpeechSynthesisUtterance(String(text));
    utter.lang = 'tr-TR';
    utter.rate = 0.96;
    window.speechSynthesis.speak(utter);
  }
};

// Lightbox with Zoom Controls
let currentZoom = 1;

export function initLightbox() {
  const modal = document.getElementById('lightbox-modal');
  const content = document.getElementById('lightbox-content');
  const btnClose = document.getElementById('btn-close-lightbox');
  const btnIn = document.getElementById('btn-zoom-in');
  const btnOut = document.getElementById('btn-zoom-out');
  const btnReset = document.getElementById('btn-zoom-reset');

  if (!modal || !content) return;

  function applyZoom(z) {
    currentZoom = Math.min(3, Math.max(0.75, z));
    content.style.transform = `scale(${currentZoom})`;
    if (btnReset) btnReset.textContent = `${Math.round(currentZoom * 100)}%`;
  }

  function close() {
    modal.hidden = true;
    content.innerHTML = '';
    applyZoom(1);
  }

  btnClose?.addEventListener('click', close);
  btnIn?.addEventListener('click', () => applyZoom(currentZoom + 0.25));
  btnOut?.addEventListener('click', () => applyZoom(currentZoom - 0.25));
  btnReset?.addEventListener('click', () => applyZoom(1));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) close();
  });

  // Delegate click on any .zoomable-media
  document.addEventListener('click', (e) => {
    const target = e.target.closest('.zoomable-media');
    if (!target) return;
    content.innerHTML = target.innerHTML;
    applyZoom(1);
    modal.hidden = false;
  });
}

// Global Cheat Sheet Modal (Available in ALL 5 sections)
let activeCheatSheetHtml = '';

export function setActiveCheatSheet(html = '') {
  activeCheatSheetHtml = html || '';
  const btn = document.getElementById('btn-stage-cheatsheet');
  if (btn) btn.hidden = !activeCheatSheetHtml;
}

export function initCheatSheetModal() {
  const modal = document.getElementById('cheatsheet-modal');
  const body = document.getElementById('cheatsheet-content');
  const btnOpen = document.getElementById('btn-stage-cheatsheet');
  const btnClose = document.getElementById('btn-close-cheatsheet');

  if (!modal || !body) return;

  btnOpen?.addEventListener('click', () => {
    if (!activeCheatSheetHtml) return;
    body.innerHTML = activeCheatSheetHtml;
    renderMath(body);
    modal.hidden = false;
  });

  const close = () => { modal.hidden = true; };
  btnClose?.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) close();
  });
}

export function showToast(message) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.textContent = message;
  region.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}
