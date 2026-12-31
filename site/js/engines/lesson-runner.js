/**
 * JJJ v2.1 Lesson Runner
 * Mobile/Tablet: Slide-by-Slide with Touch Swipe. Desktop: Continuous Vertical Scroll.
 * Free navigation, optional Turkish TTS, global Cheat Sheet activation.
 */
import { EventBus } from '../event-bus.js';
import { renderMath, shuffleOptions, setActiveCheatSheet, TTS } from '../math-ui.js';
import { Gamification } from '../services/gamification.js';

function renderMediaBlock(media, baseDir) {
  if (!media) return '';
  if (media.kind === 'svg') {
    return `<figure class="media-figure"><div class="zoomable-media">${media.svgHtml}</div>${media.caption ? `<figcaption>${media.caption}</figcaption>` : ''}</figure>`;
  }
  if (media.kind === 'webp') {
    const src = media.src.startsWith('http') || media.src.startsWith('./') ? media.src : `${baseDir}/${media.src}`;
    return `
      <figure class="media-figure">
        <div class="zoomable-media">
          <img src="${src}" alt="${media.alt || ''}" loading="lazy" onerror="this.closest('.zoomable-media').innerHTML='<div class=\'img-fallback\'>🖼️ Görsel hazırlanıyor: ${media.alt || media.src}</div>'" />
        </div>
        ${media.caption ? `<figcaption>${media.caption}</figcaption>` : ''}
      </figure>
    `;
  }
  return '';
}

function buildSlideEl(slide, baseDir, index, total) {
  const art = document.createElement('article');
  art.className = 'engine-card lesson-slide';
  art.innerHTML = `
    <div class="slide-meta">
      <span class="pill-tag">Slayt ${index + 1} / ${total}</span>
      ${slide.outcomeCode ? `<span class="pill-tag">${slide.outcomeCode}</span>` : ''}
    </div>
    <h2>${slide.title}</h2>
    ${renderMediaBlock(slide.media, baseDir)}
    <div class="idea-cards-grid">
      ${(slide.ideaCards || []).map((c) => `
        <div class="idea-card tone-${c.tone || 'info'}">
          <h4>${c.heading}</h4>
          <div>${c.bodyHtml}</div>
        </div>
      `).join('')}
    </div>
    <div class="quick-check-slot"></div>
  `;

  if (slide.quickCheck) {
    const qc = slide.quickCheck;
    const sh = shuffleOptions(qc.options, qc.answerIndex, qc.lockOptionOrder);
    const slot = art.querySelector('.quick-check-slot');
    slot.innerHTML = `
      <div class="quick-check-box">
        <strong>⚡ Hızlı Kontrol:</strong> ${qc.prompt}
        <div class="option-list"></div>
        <div class="feedback-slot"></div>
      </div>
    `;
    const list = slot.querySelector('.option-list');
    const fb = slot.querySelector('.feedback-slot');
    sh.items.forEach((opt, dIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.innerHTML = opt.text;
      btn.addEventListener('click', () => {
        const ok = sh.isCorrect(dIdx);
        ok ? Gamification.playCorrect() : Gamification.playWrong();
        fb.innerHTML = `<div class="feedback-box ${ok ? 'status-ok' : 'status-err'}"><strong>${ok ? '✓ Doğru!' : '✗ Dikkat:'}</strong> ${qc.explanation}</div>`;
        renderMath(fb);
      });
      list.appendChild(btn);
    });
  }

  return art;
}

export const LessonRunner = {
  async mount(topic, container) {
    const url = `./data/${topic.files.lesson}`;
    const baseDir = url.slice(0, url.lastIndexOf('/'));
    const res = await fetch(url);
    const data = await res.json();

    setActiveCheatSheet(data.cheatSheetHtml || '');

    const slides = data.slides || [];
    const isDesktop = window.matchMedia('(min-width: 900px)').matches;
    const ttsBtn = document.getElementById('btn-stage-tts');
    const track = document.getElementById('stage-progress-track');
    const fill = document.getElementById('stage-progress-fill');

    if (ttsBtn && TTS.isSupported()) {
      ttsBtn.hidden = false;
      ttsBtn.onclick = () => {
        const text = isDesktop
          ? slides.map((s) => s.ttsText || s.title).join('. ')
          : (slides[activeIdx]?.ttsText || slides[activeIdx]?.title || '');
        TTS.speak(text);
      };
    }

    let activeIdx = 0;

    if (isDesktop) {
      if (track) track.hidden = true;
      container.innerHTML = '<div class="engine-stack" id="lesson-scroll-list"></div>';
      const list = container.querySelector('#lesson-scroll-list');
      slides.forEach((s, idx) => list.appendChild(buildSlideEl(s, baseDir, idx, slides.length)));

      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'btn-voxel btn-secondary';
      doneBtn.textContent = '✓ Dersi Tamamladım';
      doneBtn.addEventListener('click', () => {
        EventBus.emit('lesson:completed', { topicKey: topic.topicKey });
      });
      list.appendChild(doneBtn);
      renderMath(container);
      return;
    }

    // Mobile / Tablet: Slide-by-Slide with Touch Swipe
    if (track) track.hidden = false;
    let touchStartX = 0;

    function renderMobileSlide() {
      TTS.stop();
      if (fill) fill.style.width = `${Math.round(((activeIdx + 1) / Math.max(1, slides.length)) * 100)}%`;
      container.innerHTML = '<div id="slide-host"></div><div class="slide-nav-bar"></div>';
      container.querySelector('#slide-host').appendChild(buildSlideEl(slides[activeIdx], baseDir, activeIdx, slides.length));

      const nav = container.querySelector('.slide-nav-bar');
      const isLast = activeIdx === slides.length - 1;
      nav.innerHTML = `
        <button type="button" class="btn-voxel btn-ghost btn-sm" id="btn-prev" ${activeIdx === 0 ? 'disabled' : ''}>← Önceki</button>
        <span class="voxel-card-meta">${activeIdx + 1} / ${slides.length}</span>
        <button type="button" class="btn-voxel ${isLast ? 'btn-secondary' : ''} btn-sm" id="btn-next">${isLast ? '✓ Tamamla' : 'Sonraki →'}</button>
      `;
      nav.querySelector('#btn-prev')?.addEventListener('click', () => {
        if (activeIdx > 0) { activeIdx--; renderMobileSlide(); }
      });
      nav.querySelector('#btn-next')?.addEventListener('click', () => {
        if (!isLast) { activeIdx++; renderMobileSlide(); }
        else { EventBus.emit('lesson:completed', { topicKey: topic.topicKey }); }
      });
      renderMath(container);
    }

    container.ontouchstart = (e) => { touchStartX = e.changedTouches[0].clientX; };
    container.ontouchend = (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (dx < -55 && activeIdx < slides.length - 1) { activeIdx++; renderMobileSlide(); }
      if (dx > 55 && activeIdx > 0) { activeIdx--; renderMobileSlide(); }
    };

    renderMobileSlide();
  }
};
