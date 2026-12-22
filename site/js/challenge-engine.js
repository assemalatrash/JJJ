/**
 * JJJ Eğitim Platformu — Canlı Yarışma Motoru (challenge-engine.js v4.0)
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
(function (global) {
  "use strict";

  const JJJChallenge = {
    state: {
      roomCode: "",
      questions: [],
      index: 0,
      score: 0,
      timerSec: 20,
      timerId: null
    },

    generateRoomCode: function () {
      return "JJJ-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    },

    start: function (container, questions) {
      if (!container) return;
      this.state.questions = Array.isArray(questions) ? questions : [];
      this.state.index = 0;
      this.state.score = 0;
      this.renderQuestion(container);
    },

    renderQuestion: function (container) {
      clearInterval(this.state.timerId);
      const q = this.state.questions[this.state.index];
      const eng = global.JJJEngine;
      if (!q) {
        container.innerHTML =
          '<div class="jjj-card" style="text-align:center;">' +
          "<h2>🏆 Yarışma Tamamlandı!</h2>" +
          "<p style='font-size:1.3rem;font-weight:800;'>Toplam Puanın: " + this.state.score + "</p>" +
          '<button type="button" class="btn btn-primary" id="ch-restart">Yeniden Oyna</button>' +
          "</div>";
        const btn = container.querySelector("#ch-restart");
        if (btn) btn.addEventListener("click", () => this.start(container, this.state.questions));
        return;
      }

      let left = q.seconds || 20;
      container.innerHTML =
        '<div class="jjj-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
        "<span><strong>Soru " + (this.state.index + 1) + " / " + this.state.questions.length + "</strong></span>" +
        '<span class="sg-badge" style="background:#0f2544;color:#fff;">⏱️ <span id="ch-timer">' + left + "</span> sn • Puan: " + this.state.score + "</span>" +
        "</div>" +
        '<div style="font-size:1.15rem;margin-bottom:16px;">' + (eng ? eng.formatMathHtml(q.prompt) : q.prompt) + "</div>" +
        '<div style="display:grid;gap:10px;">' +
        (q.options || []).map(function (opt, idx) {
          return '<button type="button" class="btn btn-outline ch-opt" data-idx="' + idx + '" style="justify-content:flex-start;">' +
            (eng ? eng.formatMathHtml(opt) : opt) + "</button>";
        }).join("") +
        "</div>" +
        "</div>";

      const timerEl = container.querySelector("#ch-timer");
      this.state.timerId = setInterval(() => {
        left--;
        if (timerEl) timerEl.textContent = String(Math.max(0, left));
        if (left <= 0) {
          clearInterval(this.state.timerId);
          this.state.index++;
          this.renderQuestion(container);
        }
      }, 1000);

      container.querySelectorAll(".ch-opt").forEach((btn) => {
        btn.addEventListener("click", () => {
          clearInterval(this.state.timerId);
          const picked = parseInt(btn.getAttribute("data-idx"), 10);
          if (picked === q.answerIndex) {
            this.state.score += 100 + left * 5;
            if (eng) eng.addRewards(15, 10);
          }
          this.state.index++;
          this.renderQuestion(container);
        });
      });
    }
  };

  global.JJJChallenge = JJJChallenge;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = JJJChallenge;
  }
})(typeof window !== "undefined" ? window : globalThis);
