/**
 * JJJ v2.1 Hierarchical Router (Grade -> Subject -> Unit -> Topic -> Fullscreen Section)
 * Strictly hides any grade, subject, unit, or topic absent from manifest.json.
 */
import { CONFIG, getGradeBand } from './config.js';
import { Store } from './store.js';
import { EventBus } from './event-bus.js';
import { setActiveCheatSheet, TTS } from './math-ui.js';

let manifestCache = null;
let navState = { grade: null, subjectId: null, unitId: null, topicKey: null };

export const Router = {
  async init() {
    manifestCache = await this.loadManifest();
    this.renderContinueCard();
    this.renderHome();

    document.getElementById('btn-brand-home')?.addEventListener('click', () => {
      navState = { grade: null, subjectId: null, unitId: null, topicKey: null };
      this.renderHome();
    });

    document.getElementById('btn-stage-exit')?.addEventListener('click', () => {
      this.closeStage();
    });

    document.addEventListener('keydown', (e) => {
      const stage = document.getElementById('stage-overlay');
      if (e.key === 'Escape' && stage && !stage.hidden) {
        const csOpen = !document.getElementById('cheatsheet-modal')?.hidden;
        const lbOpen = !document.getElementById('lightbox-modal')?.hidden;
        if (!csOpen && !lbOpen) this.closeStage();
      }
    });
  },

  async loadManifest() {
    try {
      const res = await fetch(CONFIG.MANIFEST_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('[Router] Could not load manifest.json:', err);
      return { schemaVersion: CONFIG.SCHEMA_VERSION, grades: [] };
    }
  },

  applyBand(grade) {
    document.documentElement.setAttribute('data-band', getGradeBand(grade || 6));
  },

  renderContinueCard() {
    const slot = document.getElementById('continue-slot');
    if (!slot) return;
    const last = Store.getLastVisited();
    if (!last || !last.topicKey) {
      slot.hidden = true;
      return;
    }
    slot.hidden = false;
    slot.innerHTML = `
      <div class="continue-card">
        <div>
          <div class="voxel-card-meta">Kaldığın Yerden Devam Et</div>
          <div class="voxel-card-title">${last.title || last.topicKey}</div>
        </div>
        <button id="btn-continue-go" class="btn-voxel" type="button">Devam Et →</button>
      </div>
    `;
    document.getElementById('btn-continue-go')?.addEventListener('click', () => {
      navState = {
        grade: last.grade,
        subjectId: last.subjectId,
        unitId: last.unitId,
        topicKey: last.topicKey
      };
      this.renderHome();
    });
  },

  renderBreadcrumbs() {
    const bar = document.getElementById('breadcrumb-bar');
    if (!bar) return;
    const crumbs = [{ label: 'Sınıflar', onClick: () => { navState = { grade: null, subjectId: null, unitId: null, topicKey: null }; this.renderHome(); } }];

    const gradeObj = manifestCache?.grades?.find((g) => g.grade === navState.grade);
    if (gradeObj) {
      crumbs.push({ label: gradeObj.title, onClick: () => { navState = { grade: gradeObj.grade, subjectId: null, unitId: null, topicKey: null }; this.renderHome(); } });
      const subjObj = gradeObj.subjects.find((s) => s.subjectId === navState.subjectId);
      if (subjObj) {
        crumbs.push({ label: subjObj.title, onClick: () => { navState = { grade: gradeObj.grade, subjectId: subjObj.subjectId, unitId: null, topicKey: null }; this.renderHome(); } });
        const unitObj = subjObj.units.find((u) => u.unitId === navState.unitId);
        if (unitObj) {
          crumbs.push({ label: unitObj.title, onClick: () => { navState = { grade: gradeObj.grade, subjectId: subjObj.subjectId, unitId: unitObj.unitId, topicKey: null }; this.renderHome(); } });
        }
      }
    }

    if (crumbs.length <= 1) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    bar.innerHTML = '';
    crumbs.forEach((c, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'crumb-sep';
        sep.textContent = '›';
        bar.appendChild(sep);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'crumb-btn';
      btn.textContent = c.label;
      btn.addEventListener('click', c.onClick);
      bar.appendChild(btn);
    });
  },

  renderHome() {
    const view = document.getElementById('home-view');
    if (!view) return;
    this.renderBreadcrumbs();
    this.applyBand(navState.grade);

    const grades = manifestCache?.grades || [];
    if (!grades.length) {
      view.innerHTML = `
        <div class="empty-state">
          <h2>JJJ v2.1 Hazır</h2>
          <p>Henüz yayınlanmış bir sınıf veya konu bulunmuyor. İlk içerik <code>manifest.json</code> dosyasına eklendiğinde burada otomatik olarak görünecektir.</p>
        </div>
      `;
      return;
    }

    // Level 1: Grades
    if (!navState.grade) {
      view.innerHTML = '<h1>Sınıfını Seç</h1><div class="card-grid" id="grid-slot"></div>';
      const grid = document.getElementById('grid-slot');
      grades.forEach((g) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'voxel-card';
        card.innerHTML = `
          <span class="voxel-card-icon">🎒</span>
          <span class="voxel-card-title">${g.title}</span>
          <span class="voxel-card-meta">${g.subjects.length} ders hazır</span>
        `;
        card.addEventListener('click', () => {
          navState.grade = g.grade;
          this.renderHome();
        });
        grid.appendChild(card);
      });
      return;
    }

    const gradeObj = grades.find((g) => g.grade === navState.grade);
    if (!gradeObj) return;

    // Level 2: Subjects
    if (!navState.subjectId) {
      view.innerHTML = `<h1>${gradeObj.title} — Dersler</h1><div class="card-grid" id="grid-slot"></div>`;
      const grid = document.getElementById('grid-slot');
      gradeObj.subjects.forEach((s) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'voxel-card';
        card.innerHTML = `
          <span class="voxel-card-icon">${s.icon || '📘'}</span>
          <span class="voxel-card-title">${s.title}</span>
          <span class="voxel-card-meta">${s.units.length} ünite</span>
        `;
        card.addEventListener('click', () => {
          navState.subjectId = s.subjectId;
          this.renderHome();
        });
        grid.appendChild(card);
      });
      return;
    }

    const subjObj = gradeObj.subjects.find((s) => s.subjectId === navState.subjectId);
    if (!subjObj) return;

    // Level 3: Units
    if (!navState.unitId) {
      view.innerHTML = `<h1>${subjObj.title} — Üniteler</h1><div class="card-grid" id="grid-slot"></div>`;
      const grid = document.getElementById('grid-slot');
      subjObj.units.forEach((u) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'voxel-card';
        card.innerHTML = `
          <span class="voxel-card-icon">🧩</span>
          <span class="voxel-card-title">${u.title}</span>
          <span class="voxel-card-meta">${u.topics.length} bölüm</span>
        `;
        card.addEventListener('click', () => {
          navState.unitId = u.unitId;
          this.renderHome();
        });
        grid.appendChild(card);
      });
      return;
    }

    const unitObj = subjObj.units.find((u) => u.unitId === navState.unitId);
    if (!unitObj) return;

    // Level 4: Topics
    if (!navState.topicKey) {
      view.innerHTML = `<h1>${unitObj.title} — Bölümler</h1><div class="card-grid" id="grid-slot"></div>`;
      const grid = document.getElementById('grid-slot');
      unitObj.topics.forEach((t) => {
        const prog = Store.getTopicProgress(t.topicKey);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'voxel-card';
        card.innerHTML = `
          <span class="voxel-card-icon">🚀</span>
          <span class="voxel-card-title">${t.title}</span>
          <span class="voxel-card-meta">
            ${prog.lessonDone ? '✓ Ders' : 'Ders'} ·
            ${prog.practiceDone ? '✓ Alıştırma' : 'Alıştırma'} ·
            ${prog.quizBest !== null ? `Quiz %${prog.quizBest}` : 'Quiz'}
          </span>
        `;
        card.addEventListener('click', () => {
          navState.topicKey = t.topicKey;
          Store.setLastVisited({
            grade: gradeObj.grade,
            subjectId: subjObj.subjectId,
            unitId: unitObj.unitId,
            topicKey: t.topicKey,
            title: t.title
          });
          this.renderContinueCard();
          this.renderHome();
        });
        grid.appendChild(card);
      });
      return;
    }

    // Level 5: Section Hub (3 Core + 2 Conditional Senaryo)
    const topicObj = unitObj.topics.find((t) => t.topicKey === navState.topicKey);
    if (!topicObj) return;
    const prog = Store.getTopicProgress(topicObj.topicKey);

    view.innerHTML = `
      <h1>${topicObj.title}</h1>
      <div class="section-tier-title">Temel Öğrenme Yolu</div>
      <div class="card-grid" id="core-sections"></div>
      ${topicObj.hasSenaryo ? '<div class="section-tier-title">Yazılı Sınav / Senaryo Yolu</div><div class="card-grid" id="senaryo-sections"></div>' : ''}
    `;

    const coreList = [
      { key: 'lesson', icon: '📖', title: '1. Hazırlık ve Ders', meta: prog.lessonDone ? '✓ Tamamlandı' : 'Önerilen başlangıç' },
      { key: 'practice', icon: '🧪', title: '2. Alıştırma, Lab ve Oyunlar', meta: prog.practiceDone ? '✓ Tamamlandı' : 'Adım adım pekiştirme' },
      { key: 'quiz', icon: '⚡', title: '3. Hızlı Quiz', meta: prog.quizBest !== null ? `En yüksek: %${prog.quizBest}` : 'Ustalık eşiği: %75' }
    ];

    const coreSlot = document.getElementById('core-sections');
    coreList.forEach((sec) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'voxel-card';
      btn.innerHTML = `
        <span class="voxel-card-icon">${sec.icon}</span>
        <span class="voxel-card-title">${sec.title}</span>
        <span class="voxel-card-meta">${sec.meta}</span>
      `;
      btn.addEventListener('click', () => this.openSection(topicObj, sec.key, sec.title));
      coreSlot.appendChild(btn);
    });

    if (topicObj.hasSenaryo) {
      const senSlot = document.getElementById('senaryo-sections');
      const senList = [
        { key: 'senaryoPrep', icon: '🧭', title: '4A. Yazılı Senaryo Hazırlık', meta: 'Sıfırdan adım adım + Benzer Soru' },
        { key: 'senaryoExam', icon: '📝', title: '4B. Yazılı Sınav Simülasyonu', meta: prog.senaryoBest !== null ? `En yüksek: ${prog.senaryoBest}/100` : '100 puan · %0 çoktan seçmeli' }
      ];
      senList.forEach((sec) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'voxel-card';
        btn.innerHTML = `
          <span class="voxel-card-icon">${sec.icon}</span>
          <span class="voxel-card-title">${sec.title}</span>
          <span class="voxel-card-meta">${sec.meta}</span>
        `;
        btn.addEventListener('click', () => this.openSection(topicObj, sec.key, sec.title));
        senSlot.appendChild(btn);
      });
    }
  },

  openStage(title, renderFn) {
    document.getElementById('home-shell').hidden = true;
    const stage = document.getElementById('stage-overlay');
    const titleEl = document.getElementById('stage-title');
    const bodyEl = document.getElementById('stage-body');
    const track = document.getElementById('stage-progress-track');

    titleEl.textContent = title;
    bodyEl.innerHTML = '';
    if (track) track.hidden = true;
    stage.hidden = false;
    bodyEl.focus();

    if (typeof renderFn === 'function') renderFn(bodyEl);
  },

  closeStage() {
    TTS.stop();
    setActiveCheatSheet('');
    document.getElementById('stage-overlay').hidden = true;
    document.getElementById('home-shell').hidden = false;
    this.renderHome();
  },

  openSection(topicObj, sectionKey, label) {
    this.openStage(`${topicObj.title} — ${label}`, (container) => {
      EventBus.emit('router:open-section', { topic: topicObj, sectionKey, container });
    });
  }
};
