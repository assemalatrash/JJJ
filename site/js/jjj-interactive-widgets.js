/**
 * JJJ Platform v3.2 — Universal 10-Pattern Gamified Auto-Graded Widget Engine
 * + Progressive Step-by-Step Reveal + Drawing Board Shortcut
 * Works across LESSON, PRACTICE, QUIZ, and 4A Senaryo Prep.
 */
(function (global) {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function norm(s) {
    return String(s == null ? "" : s)
      .toLowerCase()
      .replace(/ı/g, "i").replace(/İ/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g")
      .replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c")
      .replace(/\s+/g, " ").trim();
  }

  function parseNum(v) {
    const cleaned = String(v == null ? "" : v).trim().replace(",", ".").replace(/[^\d.\-+eE/]/g, "");
    if (!cleaned) return NaN;
    if (cleaned.includes("/")) {
      const [a, b] = cleaned.split("/").map(Number);
      if (Number.isFinite(a) && Number.isFinite(b) && b !== 0) return a / b;
    }
    return Number(cleaned);
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function renderKatex(root) {
    if (!root || !global.katex) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !n.nodeValue.includes("$")) continue;
      const p = n.parentElement;
      if (p && (p.closest(".katex") || p.tagName === "SCRIPT" || p.tagName === "STYLE" || p.tagName === "TEXTAREA")) continue;
      nodes.push(n);
    }
    nodes.forEach((txt) => {
      const val = txt.nodeValue;
      const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
      if (!re.test(val)) return;
      re.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0, m;
      while ((m = re.exec(val)) !== null) {
        if (m.index > last) frag.appendChild(document.createTextNode(val.slice(last, m.index)));
        const span = document.createElement("span");
        try {
          global.katex.render((m[1] || m[2] || "").trim(), span, { displayMode: Boolean(m[1]), throwOnError: false });
        } catch (_) {
          span.textContent = m[0];
        }
        frag.appendChild(span);
        last = re.lastIndex;
      }
      if (last < val.length) frag.appendChild(document.createTextNode(val.slice(last)));
      txt.parentNode.replaceChild(frag, txt);
    });
  }

  function burstAt(el, count) {
    if (!el || !global.JJJFx || !global.JJJFx.burstSparkles) return;
    const r = el.getBoundingClientRect();
    global.JJJFx.burstSparkles(r.left + r.width * 0.5, r.top + r.height * 0.5, count || 18);
  }

  function logMistake(mission, opts) {
    if (!global.JJJFx || !global.JJJFx.mistakes) return;
    const qText = mission.question || mission.prompt || "";
    if (!qText) return;
    const ans = mission.answer != null ? String(mission.answer)
      : (Array.isArray(mission.options) && Number.isInteger(mission.answerIndex) ? String(mission.options[mission.answerIndex]) : "");
    global.JJJFx.mistakes.add({
      id: (opts && opts.itemKey) || (location.pathname + "_" + qText.slice(0, 48)),
      title: (opts && opts.contextTitle) || document.title.split("—")[0].trim(),
      question: qText,
      answer: ans,
      hint: mission.hint || mission.explanation || "",
      url: location.href
    });
  }

  /* =========================================================================
     PROGRESSIVE STEP-BY-STEP SOLUTION REVEAL + DRAWING BOARD SHORTCUT
     ========================================================================= */
  function renderStepSolution(container, solutionInput, opts) {
    if (!container || !solutionInput) return;
    let steps = [];
    if (Array.isArray(solutionInput)) {
      steps = solutionInput.map((s) => String(s || "").trim()).filter(Boolean);
    } else {
      const raw = String(solutionInput).trim();
      steps = raw.split(/\n+/).map((s) => s.replace(/^\d+[\.\)]\s*/, "").trim()).filter(Boolean);
      if (steps.length <= 1 && raw.includes("→")) {
        steps = raw.split(/\s*→\s*/).map((s) => s.trim()).filter(Boolean);
      }
      if (!steps.length && raw) steps = [raw];
    }
    if (!steps.length) return;

    const wrap = document.createElement("div");
    wrap.className = "jjj-step-reveal";
    const list = document.createElement("div");
    list.className = "jjj-step-reveal-list";
    const controls = document.createElement("div");
    controls.className = "jjj-step-reveal-bar";

    let idx = 0;
    const btnNext = document.createElement("button");
    btnNext.type = "button";
    btnNext.className = "btn btn-sm btn-outline";
    btnNext.textContent = `👣 Adım Adım Çözümü Aç (0/${steps.length})`;

    const btnAll = document.createElement("button");
    btnAll.type = "button";
    btnAll.className = "btn btn-sm btn-outline";
    btnAll.textContent = "✨ Tümünü Göster";

    const addStep = (i) => {
      const item = document.createElement("div");
      item.className = "jjj-step-item";
      item.innerHTML = `<span class="jjj-step-num">${i + 1}</span><div class="jjj-step-txt">${esc(steps[i])}</div>`;
      list.appendChild(item);
      renderKatex(item);
    };

    btnNext.addEventListener("click", () => {
      if (idx < steps.length) {
        addStep(idx);
        idx++;
        if (global.JJJFx && global.JJJFx.playTap) global.JJJFx.playTap();
        btnNext.textContent = idx < steps.length ? `👣 Sonraki Adım (${idx}/${steps.length})` : "✅ Tüm Adımlar Açıldı";
        if (idx >= steps.length) {
          btnNext.disabled = true;
          btnAll.style.display = "none";
        }
      }
    });

    btnAll.addEventListener("click", () => {
      while (idx < steps.length) {
        addStep(idx);
        idx++;
      }
      if (global.JJJFx && global.JJJFx.playSelect) global.JJJFx.playSelect();
      btnNext.textContent = "✅ Tüm Adımlar Açıldı";
      btnNext.disabled = true;
      btnAll.style.display = "none";
    });

    controls.appendChild(btnNext);
    if (steps.length > 1) controls.appendChild(btnAll);

    if (!(opts && opts.hideDrawBtn) && document.documentElement.dataset.examLocked !== "1") {
      const btnDraw = document.createElement("button");
      btnDraw.type = "button";
      btnDraw.className = "btn btn-sm btn-outline jjj-draw-shortcut-btn";
      btnDraw.textContent = "✏️ Çizim Tahtasında Dene";
      btnDraw.addEventListener("click", () => {
        if (global.JJJFx && global.JJJFx.openTool) global.JJJFx.openTool("draw");
      });
      controls.appendChild(btnDraw);
    }

    wrap.appendChild(controls);
    wrap.appendChild(list);
    container.appendChild(wrap);
  }

  /* =========================================================================
     10-PATTERN AUTO-GRADED GAMIFIED MISSION RENDERER
     ========================================================================= */
  function detectType(m) {
    if (m.type) return String(m.type).toLowerCase();
    if (Array.isArray(m.pairs) && m.pairs.length) return "match-connect";
    if (Array.isArray(m.buckets) && Array.isArray(m.items)) return "quick-sort";
    if (Array.isArray(m.orderedSteps) && m.orderedSteps.length) return "step-order";
    if (Array.isArray(m.segments) && m.segments.length) return "spot-error";
    if (Array.isArray(m.statements) && m.statements.length) return "tf-blitz";
    if (m.template && Array.isArray(m.chips)) return "chip-fill";
    if (m.min != null && m.max != null && m.target != null) return "slider-target";
    if (m.leftExpr != null && m.rightExpr != null) return "compare-battle";
    if (Array.isArray(m.options) && m.options.length) return "choice";
    return "numeric";
  }

  function renderMission(container, m, opts) {
    if (!container || !m) return;
    const onSolve = (opts && opts.onSolve) || (() => {});
    const onWrong = (opts && opts.onWrong) || (() => {});
    const type = detectType(m);

    const fb = document.createElement("div");
    fb.className = "jjj-w-fb";

    const succeed = (msg, anchorEl) => {
      fb.innerHTML = `<div class="sn-feedback sn-badge-full">🎉 ${esc(msg || m.explanation || "Harika! Görevi başarıyla tamamladın.")}</div>`;
      renderKatex(fb);
      if (anchorEl) burstAt(anchorEl, 22);
      if (global.JJJFx && global.JJJFx.avatar) global.JJJFx.avatar.react("ecstatic");
      else if (global.JJJFx && global.JJJFx.playCorrect) global.JJJFx.playCorrect();
      onSolve(msg);
    };

    const fail = (hintMsg) => {
      logMistake(m, opts);
      fb.innerHTML = `<div class="sn-feedback sn-badge-partial"><div class="sn-hint-box"><strong>💡 İpucu:</strong> ${esc(hintMsg || m.hint || "Kuralı tekrar gözden geçirip bir daha dene!")}</div></div>`;
      renderKatex(fb);
      if (global.JJJFx && global.JJJFx.avatar) global.JJJFx.avatar.react("angry");
      else if (global.JJJFx && global.JJJFx.playSoftError) global.JJJFx.playSoftError();
      onWrong(hintMsg);
    };

    const body = document.createElement("div");
    body.className = `jjj-widget jjj-w-${type}`;

    // 1. CHOICE + 60 FPS ARCADE MODE
    if (type === "choice") {
      const options = Array.isArray(m.options) ? m.options : [];
      const correctVal = Number.isInteger(m.answerIndex) && options[m.answerIndex] != null
        ? options[m.answerIndex]
        : (m.answer ?? m.expected ?? options[0]);

      if (global.JJJArcade && global.JJJArcade.mount && options.length >= 2) {
        const modeRow = document.createElement("div");
        modeRow.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 10px;";
        const arcadeHost = document.createElement("div");
        arcadeHost.style.cssText = "display:none;margin-bottom:10px;";
        const playBtn = document.createElement("button");
        playBtn.type = "button";
        playBtn.className = "btn btn-sm btn-primary";
        playBtn.style.cssText = "background:linear-gradient(135deg,#6366f1,#2563eb);border:none;";
        playBtn.textContent = "🎮 60 FPS Oyun Modunda Çöz";
        let playing = false;
        playBtn.addEventListener("click", () => {
          playing = !playing;
          arcadeHost.style.display = playing ? "block" : "none";
          grid.style.display = playing ? "none" : "grid";
          playBtn.textContent = playing ? "📋 Kart Seçeneklerine Dön" : "🎮 60 FPS Oyun Modunda Çöz";
          if (playing) {
            const dist = options.filter((o) => norm(o) !== norm(correctVal));
            global.JJJArcade.mount(arcadeHost, {
              mode: m.gameType || "arcade-shooter",
              questions: [{ prompt: (m.question || m.prompt || "").replace(/\$/g, ""), answer: correctVal, distractors: dist }],
              onComplete: () => succeed(m.explanation || "60 FPS oyun görevini başarıyla tamamladın!", arcadeHost)
            });
          }
        });
        modeRow.appendChild(playBtn);
        body.appendChild(modeRow);
        body.appendChild(arcadeHost);
      }

      const grid = document.createElement("div");
      grid.className = "jjj-w-choice-grid";
      shuffle(options).forEach((optTxt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "jjj-w-card-btn";
        btn.innerHTML = esc(optTxt);
        btn.addEventListener("click", () => {
          if (norm(optTxt) === norm(correctVal)) {
            btn.classList.add("is-ok");
            succeed(m.explanation || "Doğru seçim! Harikasın.", btn);
          } else {
            btn.classList.add("is-bad");
            setTimeout(() => btn.classList.remove("is-bad"), 650);
            fail(m.hint);
          }
        });
        grid.appendChild(btn);
      });
      body.appendChild(grid);

    // 2. CHIP-FILL (Fill blanks in sentence/rule by tapping chips)
    } else if (type === "chip-fill") {
      const answers = Array.isArray(m.answers) ? m.answers : [];
      const filled = new Array(answers.length).fill(null);
      let activeSlot = 0;

      const sentBox = document.createElement("div");
      sentBox.className = "jjj-w-sentence";
      const renderSentence = () => {
        let html = esc(m.template || "");
        for (let i = 0; i < answers.length; i++) {
          const val = filled[i];
          const cls = `jjj-w-slot ${val ? "is-filled" : ""} ${activeSlot === i ? "is-active" : ""}`;
          html = html.replace(new RegExp(`\\[SLOT${i + 1}\\]|\\{\\{${i + 1}\\}\\}`, "g"),
            `<button type="button" class="${cls}" data-slot="${i}">${val ? esc(val) : "___"}</button>`);
        }
        sentBox.innerHTML = html;
        renderKatex(sentBox);
        sentBox.querySelectorAll("[data-slot]").forEach((sb) => {
          sb.addEventListener("click", () => {
            const si = Number(sb.dataset.slot);
            if (filled[si]) filled[si] = null;
            activeSlot = si;
            renderSentence();
          });
        });
      };

      const tray = document.createElement("div");
      tray.className = "jjj-w-chip-tray";
      shuffle(m.chips || []).forEach((chipTxt) => {
        const cb = document.createElement("button");
        cb.type = "button";
        cb.className = "jjj-w-chip";
        cb.innerHTML = esc(chipTxt);
        cb.addEventListener("click", () => {
          if (global.JJJFx && global.JJJFx.playTap) global.JJJFx.playTap();
          let target = activeSlot;
          if (target >= answers.length || filled[target] != null) {
            target = filled.findIndex((v) => v == null);
          }
          if (target === -1) target = 0;
          filled[target] = chipTxt;
          activeSlot = filled.findIndex((v) => v == null);
          if (activeSlot === -1) activeSlot = answers.length - 1;
          renderSentence();
        });
        tray.appendChild(cb);
      });

      const chk = document.createElement("button");
      chk.type = "button";
      chk.className = "btn btn-sm btn-success";
      chk.style.marginTop = "10px";
      chk.textContent = "✅ Kuralı Kontrol Et";
      chk.addEventListener("click", () => {
        if (filled.some((v) => !v)) { fail("Lütfen tüm boşlukları kartlara tıklayarak doldur."); return; }
        const ok = answers.every((a, i) => norm(filled[i]) === norm(a));
        if (ok) succeed(m.explanation || "Tüm boşluklar tam isabet!", chk);
        else fail(m.hint || "Bazı kartlar yanlış yerde; boşluğa tıklayıp değiştirebilirsin.");
      });

      renderSentence();
      body.appendChild(sentBox);
      body.appendChild(tray);
      body.appendChild(chk);

    // 3. QUICK-SORT (Tap items into 2–3 category buckets)
    } else if (type === "quick-sort") {
      const buckets = m.buckets || [];
      const items = shuffle(m.items || []);
      let cur = 0, errors = 0;

      const cardBox = document.createElement("div");
      cardBox.className = "jjj-w-sort-stage";
      const bRow = document.createElement("div");
      bRow.className = "jjj-w-bucket-row";

      const showCurrent = () => {
        if (cur >= items.length) {
          cardBox.innerHTML = `<div class="jjj-w-done-pill">🏆 ${items.length}/${items.length} Öğe Doğru Sınıflandırıldı!</div>`;
          succeed(m.explanation || "Sınıflandırma tamamlandı!", cardBox);
          return;
        }
        const it = items[cur];
        cardBox.innerHTML = `
          <div class="jjj-w-progress-lbl">Kart ${cur + 1} / ${items.length}</div>
          <div class="jjj-w-sort-card">${esc(it.text || it.label)}</div>
        `;
        renderKatex(cardBox);
      };

      buckets.forEach((bName, bi) => {
        const bb = document.createElement("button");
        bb.type = "button";
        bb.className = "jjj-w-bucket-btn";
        bb.innerHTML = esc(bName);
        bb.addEventListener("click", () => {
          if (cur >= items.length) return;
          const it = items[cur];
          const expected = it.bucket;
          const isMatch = (typeof expected === "number") ? expected === bi : norm(expected) === norm(bName);
          if (isMatch) {
            bb.classList.add("is-ok");
            setTimeout(() => bb.classList.remove("is-ok"), 360);
            if (global.JJJFx && global.JJJFx.playSelect) global.JJJFx.playSelect();
            burstAt(bb, 10);
            cur++;
            showCurrent();
          } else {
            errors++;
            bb.classList.add("is-bad");
            setTimeout(() => bb.classList.remove("is-bad"), 480);
            fail(it.hint || m.hint || "Bu kart diğer kategoriye ait, tekrar dene!");
          }
        });
        bRow.appendChild(bb);
      });

      showCurrent();
      body.appendChild(cardBox);
      body.appendChild(bRow);

    // 4. STEP-ORDER (Tap scrambled steps in logical order)
    } else if (type === "step-order") {
      const correctSteps = m.orderedSteps || [];
      const pool = shuffle(correctSteps.map((s, i) => ({ txt: s, id: i })));
      let chosen = [];

      const outBox = document.createElement("div");
      outBox.className = "jjj-w-order-out";
      const poolBox = document.createElement("div");
      poolBox.className = "jjj-w-order-pool";

      const redraw = () => {
        outBox.innerHTML = chosen.length
          ? chosen.map((c, i) => `<button type="button" class="jjj-w-order-picked" data-rm="${i}"><strong>${i + 1}.</strong> ${esc(c.txt)} ✕</button>`).join("")
          : `<div class="sn-muted">Aşağıdaki adımlara doğru sırayla tıkla…</div>`;
        outBox.querySelectorAll("[data-rm]").forEach((b) => {
          b.addEventListener("click", () => {
            chosen.splice(Number(b.dataset.rm), 1);
            redraw();
          });
        });

        poolBox.innerHTML = "";
        pool.forEach((p) => {
          if (chosen.some((c) => c.id === p.id)) return;
          const pb = document.createElement("button");
          pb.type = "button";
          pb.className = "jjj-w-chip";
          pb.innerHTML = esc(p.txt);
          pb.addEventListener("click", () => {
            if (global.JJJFx && global.JJJFx.playTap) global.JJJFx.playTap();
            chosen.push(p);
            redraw();
          });
          poolBox.appendChild(pb);
        });
        renderKatex(body);
      };

      const chk = document.createElement("button");
      chk.type = "button";
      chk.className = "btn btn-sm btn-success";
      chk.style.marginTop = "10px";
      chk.textContent = "✅ Sıralamayı Kontrol Et";
      chk.addEventListener("click", () => {
        if (chosen.length < correctSteps.length) { fail("Önce tüm adımları sıraya diz."); return; }
        const ok = chosen.every((c, i) => norm(c.txt) === norm(correctSteps[i]));
        if (ok) succeed(m.explanation || "Adımlar eksiksiz ve doğru sırada!", chk);
        else fail(m.hint || "Sıralamada küçük bir karışıklık var; üzerine tıklayıp çıkarabilirsin.");
      });

      redraw();
      body.appendChild(outBox);
      body.appendChild(poolBox);
      body.appendChild(chk);

    // 5. SPOT-ERROR (Hata Avcısı — tap the line with the intentional mistake)
    } else if (type === "spot-error") {
      const segs = m.segments || [];
      const errIdx = Number(m.errorIndex != null ? m.errorIndex : 0);
      const fixChoices = Array.isArray(m.fixOptions) ? m.fixOptions : [];
      const segList = document.createElement("div");
      segList.className = "jjj-w-spot-list";
      const fixHost = document.createElement("div");
      fixHost.style.marginTop = "10px";

      segs.forEach((seg, si) => {
        const sb = document.createElement("button");
        sb.type = "button";
        sb.className = "jjj-w-spot-line";
        sb.innerHTML = `<span class="jjj-step-num">${si + 1}</span><span>${esc(seg)}</span>`;
        sb.addEventListener("click", () => {
          if (si === errIdx) {
            sb.classList.add("is-found");
            burstAt(sb, 14);
            if (fixChoices.length) {
              if (global.JJJFx && global.JJJFx.playSelect) global.JJJFx.playSelect();
              fixHost.innerHTML = `<div style="font-weight:800;color:#1e3a8a;margin-bottom:6px;">🎯 Hatayı yakaladın! Peki doğrusu hangisi?</div>`;
              const fg = document.createElement("div");
              fg.className = "jjj-w-choice-grid";
              const correctFix = m.fixAnswer || fixChoices[0];
              shuffle(fixChoices).forEach((fx) => {
                const fbBtn = document.createElement("button");
                fbBtn.type = "button";
                fbBtn.className = "jjj-w-card-btn";
                fbBtn.innerHTML = esc(fx);
                fbBtn.addEventListener("click", () => {
                  if (norm(fx) === norm(correctFix)) {
                    fbBtn.classList.add("is-ok");
                    succeed(m.explanation || "Hem hatayı yakaladın hem de doğru düzelttin!", fbBtn);
                  } else {
                    fbBtn.classList.add("is-bad");
                    fail(m.hint || "Düzeltmeyi tekrar kontrol et.");
                  }
                });
                fg.appendChild(fbBtn);
              });
              fixHost.appendChild(fg);
              renderKatex(fixHost);
            } else {
              succeed(m.explanation || "Hatayı tek seferde yakaladın!", sb);
            }
          } else {
            sb.classList.add("is-bad");
            setTimeout(() => sb.classList.remove("is-bad"), 550);
            fail(m.hint || "Bu adımda sorun yok; diğer satırları dikkatle incele.");
          }
        });
        segList.appendChild(sb);
      });
      body.appendChild(segList);
      body.appendChild(fixHost);

    // 6. MATCH-CONNECT (Glowing Pair Matching)
    } else if (type === "match-connect") {
      const pairs = m.pairs || [];
      const lefts = pairs.map((p, i) => ({ id: i, txt: p.left || p[0] }));
      const rights = shuffle(pairs.map((p, i) => ({ id: i, txt: p.right || p[1] })));
      let selL = null, matchedCount = 0;

      const cols = document.createElement("div");
      cols.className = "jjj-w-match-cols";
      const colL = document.createElement("div");
      colL.className = "jjj-w-match-col";
      const colR = document.createElement("div");
      colR.className = "jjj-w-match-col";

      const lBtns = new Map();
      lefts.forEach((item) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "jjj-w-match-btn";
        b.innerHTML = esc(item.txt);
        b.addEventListener("click", () => {
          if (b.disabled) return;
          lBtns.forEach((x) => x.classList.remove("is-picked"));
          b.classList.add("is-picked");
          selL = item.id;
          if (global.JJJFx && global.JJJFx.playTap) global.JJJFx.playTap();
        });
        lBtns.set(item.id, b);
        colL.appendChild(b);
      });

      rights.forEach((item) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "jjj-w-match-btn";
        b.innerHTML = esc(item.txt);
        b.addEventListener("click", () => {
          if (b.disabled || selL === null) return;
          const lb = lBtns.get(selL);
          if (selL === item.id) {
            b.classList.add("is-ok");
            lb.classList.remove("is-picked");
            lb.classList.add("is-ok");
            b.disabled = true;
            lb.disabled = true;
            selL = null;
            matchedCount++;
            burstAt(b, 12);
            if (global.JJJFx && global.JJJFx.playSelect) global.JJJFx.playSelect();
            if (matchedCount >= pairs.length) {
              succeed(m.explanation || "Tüm eşleştirmeler mükemmel!", b);
            }
          } else {
            b.classList.add("is-bad");
            setTimeout(() => b.classList.remove("is-bad"), 480);
            fail(m.hint || "Bu ikili eşleşmiyor, tekrar dene!");
          }
        });
        colR.appendChild(b);
      });

      cols.appendChild(colL);
      cols.appendChild(colR);
      body.appendChild(cols);

    // 7. TF-BLITZ (Rapid True/False Streak)
    } else if (type === "tf-blitz") {
      const stmts = m.statements || [];
      let idx = 0, streak = 0;
      const stage = document.createElement("div");
      stage.className = "jjj-w-sort-stage";
      const btnRow = document.createElement("div");
      btnRow.className = "jjj-w-bucket-row";

      const renderStmt = () => {
        if (idx >= stmts.length) {
          stage.innerHTML = `<div class="jjj-w-done-pill">⚡ Seri Tamamlandı! (${stmts.length}/${stmts.length})</div>`;
          btnRow.style.display = "none";
          succeed(m.explanation || "Tüm ifadeleri doğru değerlendirdin!", stage);
          return;
        }
        const st = stmts[idx];
        stage.innerHTML = `
          <div class="jjj-w-progress-lbl">İfade ${idx + 1} / ${stmts.length} ${streak >= 2 ? `• 🔥 Seri ×${streak}` : ""}</div>
          <div class="jjj-w-sort-card">${esc(st.text || st.statement)}</div>
        `;
        renderKatex(stage);
      };

      const checkTF = (val, btn) => {
        if (idx >= stmts.length) return;
        const st = stmts[idx];
        const expected = Boolean(st.isTrue != null ? st.isTrue : st.answer);
        if (val === expected) {
          streak++;
          burstAt(btn, 10);
          if (global.JJJFx && global.JJJFx.playSelect) global.JJJFx.playSelect();
          idx++;
          renderStmt();
        } else {
          streak = 0;
          btn.classList.add("is-bad");
          setTimeout(() => btn.classList.remove("is-bad"), 450);
          fail(st.hint || m.hint || "İfadeyi dikkatlice tekrar oku!");
        }
      };

      const bT = document.createElement("button");
      bT.type = "button";
      bT.className = "jjj-w-bucket-btn jjj-w-tf-true";
      bT.textContent = "✅ Doğru";
      bT.addEventListener("click", () => checkTF(true, bT));

      const bF = document.createElement("button");
      bF.type = "button";
      bF.className = "jjj-w-bucket-btn jjj-w-tf-false";
      bF.textContent = "❌ Yanlış";
      bF.addEventListener("click", () => checkTF(false, bF));

      btnRow.appendChild(bT);
      btnRow.appendChild(bF);
      renderStmt();
      body.appendChild(stage);
      body.appendChild(btnRow);

    // 8. SLIDER-TARGET (Interactive Value Slider)
    } else if (type === "slider-target") {
      const min = Number(m.min ?? 0), max = Number(m.max ?? 100), step = Number(m.step ?? 1);
      const target = Number(m.target ?? m.answer ?? 50);
      const tol = Number(m.tolerance ?? step);
      const unit = m.unit ? ` ${m.unit}` : "";

      const readout = document.createElement("div");
      readout.className = "jjj-w-slider-val";
      const initVal = Math.round((min + max) / 2);
      readout.textContent = `${initVal}${unit}`;

      const range = document.createElement("input");
      range.type = "range";
      range.min = String(min);
      range.max = String(max);
      range.step = String(step);
      range.value = String(initVal);
      range.className = "jjj-w-slider";
      range.addEventListener("input", () => {
        readout.textContent = `${range.value}${unit}`;
      });

      const chk = document.createElement("button");
      chk.type = "button";
      chk.className = "btn btn-sm btn-success";
      chk.textContent = "🎯 Değeri Sabitle";
      chk.addEventListener("click", () => {
        const v = Number(range.value);
        if (Math.abs(v - target) <= tol) {
          succeed(m.explanation || `Tam isabet! (${target}${unit})`, chk);
        } else {
          const dir = v < target ? "Biraz daha büyük bir değer dene ↗️" : "Biraz daha küçük bir değer dene ↙️";
          fail(m.hint ? `${m.hint} (${dir})` : dir);
        }
      });

      body.appendChild(readout);
      body.appendChild(range);
      body.appendChild(chk);

    // 9. COMPARE-BATTLE (Visual Duel: <, =, >)
    } else if (type === "compare-battle") {
      const arena = document.createElement("div");
      arena.className = "jjj-w-duel";
      arena.innerHTML = `
        <div class="jjj-w-duel-card">${esc(m.leftExpr)}</div>
        <div class="jjj-w-duel-vs">VS</div>
        <div class="jjj-w-duel-card">${esc(m.rightExpr)}</div>
      `;
      const ops = Array.isArray(m.symbols) && m.symbols.length ? m.symbols : ["<", "=", ">"];
      const opRow = document.createElement("div");
      opRow.className = "jjj-w-bucket-row";
      ops.forEach((sym) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "jjj-w-card-btn jjj-w-sym-btn";
        b.textContent = sym;
        b.addEventListener("click", () => {
          if (norm(sym) === norm(m.answer)) {
            b.classList.add("is-ok");
            succeed(m.explanation || "Karşılaştırma tam doğru!", b);
          } else {
            b.classList.add("is-bad");
            setTimeout(() => b.classList.remove("is-bad"), 500);
            fail(m.hint || "İki tarafın değerini tekrar karşılaştır.");
          }
        });
        opRow.appendChild(b);
      });
      body.appendChild(arena);
      body.appendChild(opRow);

    // 10. NUMERIC (Structured Numeric Input — explicit format + optional ± sign + optional unit)
    } else {
      const row = document.createElement("div");
      row.className = "sn-num-row";
      row.style.marginTop = "8px";
      let sign = 1;
      if (m.allowSign) {
        const sBtn = document.createElement("button");
        sBtn.type = "button";
        sBtn.className = "sn-sign-btn";
        sBtn.textContent = "+";
        sBtn.title = "İşaret değiştir (+ / −)";
        sBtn.addEventListener("click", () => {
          sign *= -1;
          sBtn.textContent = sign > 0 ? "+" : "−";
          if (global.JJJFx && global.JJJFx.playTap) global.JJJFx.playTap();
        });
        row.appendChild(sBtn);
      }
      const inp = document.createElement("input");
      inp.type = "text";
      inp.inputMode = "decimal";
      inp.className = "sn-input";
      inp.placeholder = m.placeholder || "Sadece sayı girin (örn: 12 veya 3/4)";
      inp.style.cssText = "flex:1;min-width:150px;";
      row.appendChild(inp);

      let unitSel = null;
      if (Array.isArray(m.units) && m.units.length) {
        unitSel = document.createElement("select");
        unitSel.className = "sn-select";
        unitSel.innerHTML = `<option value="">Birim seç…</option>` + shuffle(m.units).map((u) => `<option value="${esc(u)}">${esc(u)}</option>`).join("");
        row.appendChild(unitSel);
      }

      const chk = document.createElement("button");
      chk.type = "button";
      chk.className = "btn btn-sm btn-success";
      chk.textContent = "✅ Kontrol Et";
      chk.addEventListener("click", () => {
        const raw = inp.value.trim();
        if (!raw) { fail("Lütfen sayısal bir değer gir."); return; }
        let nv = parseNum(raw);
        if (m.allowSign && sign < 0 && nv > 0) nv = -nv;
        const expRaw = String(m.answer ?? m.expected ?? "");
        const expNum = parseNum(expRaw);
        const tol = Number(m.tolerance ?? 0.05);
        const numOk = !Number.isNaN(nv) && !Number.isNaN(expNum) && Math.abs(nv - expNum) <= tol;
        const unitOk = !unitSel || !m.unitAnswer || norm(unitSel.value) === norm(m.unitAnswer);

        if (numOk && unitOk) {
          succeed(m.explanation || "Doğru hesaplama!", chk);
        } else if (numOk && !unitOk) {
          fail("Sayı doğru ama ölçü birimini kontrol et!");
        } else {
          fail(m.hint || "Hesaplamayı adım adım tekrar gözden geçir.");
        }
      });
      row.appendChild(chk);
      body.appendChild(row);
    }

    container.appendChild(body);
    container.appendChild(fb);
    renderKatex(body);
  }

  global.JJJWidgets = {
    renderMission,
    renderStepSolution,
    renderKatex
  };
})(window);
