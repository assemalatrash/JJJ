/**
 * ============================================================================
 * JJJ — Etkileşimli HTML5 Canvas & Sanal Laboratuvar Motoru (live-sims.js)
 * - Genişletilebilir Sahne Kayıt Defteri (registerScene) — 4. Sınıf + Lise (FİZ/KİM/BİY/MAT)
 * - Çift Mod: Bölüm 1 (Serbest Keşif) & Bölüm 2 (Etkileşimli Laboratuvar Görevi)
 * - 14 Yerleşik Çevrimdışı Laboratuvar:
 *   FEN: science_method, nutrition_plate, earth_orbit, matter_lab, force_effects,
 *        magnet_lab, electric_circuit, light_sound_lab, eco_city
 *   MAT: place_value, mental_math, math_array, balance_scale, fraction_lab,
 *        angle_symmetry, perimeter_area
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 * ============================================================================
 */
window.AssemLiveSims = (function () {
  const SceneRegistry = {};

  function registerScene(name, initFn) {
    if (name && typeof initFn === "function") {
      SceneRegistry[name] = initFn;
    }
  }

  function esc(s) {
    return (window.AssemEngine && AssemEngine.escapeHtml)
      ? AssemEngine.escapeHtml(s)
      : String(s || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function clickSfx() {
    if (window.AssemEngine && AssemEngine.sfx) AssemEngine.sfx.click();
  }

  function mount(container, simCfg, opts = {}) {
    if (!container || !simCfg) return;
    const scene = simCfg.scene || "force_effects";
    const initFn = SceneRegistry[scene] || SceneRegistry.force_effects;
    const mission = simCfg.mission || null;
    let missionSolved = false;

    const missionHtml = mission ? `
      <div class="sim-mission-bar" id="simMissionBar">
        <span>🎯 <strong>Laboratuvar Görevi:</strong> ${esc(mission.prompt || "Deneyi tamamla!")}</span>
        <span class="tag amber" id="simMissionBadge">⏳ Devam Ediyor</span>
      </div>` : "";

    container.innerHTML = `
      <div class="sim-canvas-wrap">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;color:#f8fafc;">
          <strong>🧪 ${esc(simCfg.title || "Etkileşimli Sanal Laboratuvar")}</strong>
          <span class="tag" style="background:#1e3a8a;color:#93c5fd;">${mission ? "🎯 Uygulamalı Deney Görevi" : "🔬 Deneyerek Keşfet"}</span>
        </div>
        ${missionHtml}
        <canvas class="sim-canvas" width="760" height="270"></canvas>
        <div class="sim-controls"></div>
        <div class="sim-readout" style="margin-top:8px;color:#38bdf8;font-weight:700;font-size:0.93rem;"></div>
      </div>
    `;

    const canvas = container.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const controls = container.querySelector(".sim-controls");
    const readout = container.querySelector(".sim-readout");
    const missionBar = container.querySelector("#simMissionBar");
    const missionBadge = container.querySelector("#simMissionBadge");

    function completeMission(successText) {
      if (!mission || missionSolved) return;
      missionSolved = true;
      if (missionBar) missionBar.classList.add("solved");
      if (missionBadge) {
        missionBadge.className = "tag green";
        missionBadge.textContent = "✅ Görev Başarıldı!";
      }
      if (successText) readout.textContent = "🎉 " + successText;
      if (window.AssemEngine) AssemEngine.celebrateStep();
      if (typeof opts.onMissionComplete === "function") {
        opts.onMissionComplete(simCfg);
      }
    }

    initFn({ ctx, canvas, controls, readout, simCfg, mission, completeMission });
    // Throttled tactile slider tick & rising turbine sound when interacting with lab controls
    if (controls && window.AssemEngine && window.AssemEngine.sfx) {
      controls.addEventListener("input", (e) => {
        if (e.target && e.target.type === "range" && window.AssemEngine.sfx.tick) {
          window.AssemEngine.sfx.tick();
        }
      });
      controls.addEventListener("click", (e) => {
        if (e.target && e.target.matches("button") && window.AssemEngine.sfx.runLab) {
          window.AssemEngine.sfx.runLab();
        }
      });
    }
  }

  function drawArrow(ctx, x1, y1, x2, y2, label) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 14 * Math.cos(ang - 0.45), y2 - 14 * Math.sin(ang - 0.45));
    ctx.lineTo(x2 - 14 * Math.cos(ang + 0.45), y2 - 14 * Math.sin(ang + 0.45));
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = "700 14px system-ui";
      ctx.fillText(label, Math.min(x1, x2), y1 - 14);
    }
  }

  // ==========================================================================
  // FEN 1: Bilimsel Yöntem & Kontrollü Bitki Deneyi (science_method)
  // ==========================================================================
  registerScene("science_method", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    let sun = true, water = true, temp = 22, days = 10;
    controls.innerHTML = `
      <label><input type="checkbox" id="smSun" checked> ☀️ Güneş Işığı</label>
      <label><input type="checkbox" id="smWater" checked> 💧 Düzenli Su</label>
      <label>🌡️ Sıcaklık: <input type="range" id="smTemp" min="0" max="45" value="22"> <strong id="smTempV">22°C</strong></label>
      <label>📅 Gün: <input type="range" id="smDays" min="1" max="20" value="10"> <strong id="smDaysV">10</strong></label>
    `;
    const elSun = controls.querySelector("#smSun");
    const elWater = controls.querySelector("#smWater");
    const elTemp = controls.querySelector("#smTemp");
    const elDays = controls.querySelector("#smDays");

    function render() {
      sun = elSun.checked; water = elWater.checked; temp = Number(elTemp.value); days = Number(elDays.value);
      controls.querySelector("#smTempV").textContent = `${temp}°C`;
      controls.querySelector("#smDaysV").textContent = days;

      const tempFactor = (temp >= 18 && temp <= 28) ? 1 : (temp >= 10 && temp <= 35 ? 0.55 : 0.15);
      const testHeight = Math.round(days * 6.5 * (sun ? 1 : 0.25) * (water ? 1 : 0.12) * tempFactor);
      const ctrlHeight = Math.round(days * 6.5); // Kontrol bitkisi (ideal şartlar)

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#1e293b"; ctx.fillRect(0, 220, canvas.width, 50);

      // Sun icon
      if (sun) {
        ctx.fillStyle = "#facc15";
        ctx.beginPath(); ctx.arc(680, 50, 26, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = "#475569";
        ctx.beginPath(); ctx.arc(680, 50, 22, 0, Math.PI * 2); ctx.fill();
      }

      // Draw Control Plant (Left) & Test Plant (Right)
      function drawPotPlant(cx, h, label, color) {
        ctx.fillStyle = "#b45309";
        ctx.fillRect(cx - 38, 185, 76, 38);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(cx - 44, 178, 88, 12);
        // Stem
        const stemH = Math.max(8, Math.min(130, h));
        ctx.strokeStyle = color; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(cx, 178); ctx.lineTo(cx, 178 - stemH); ctx.stroke();
        // Leaves
        if (stemH > 22) {
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.ellipse(cx - 18, 178 - stemH * 0.65, 18, 8, -0.4, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(cx + 18, 178 - stemH * 0.8, 18, 8, 0.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#f8fafc"; ctx.font = "700 14px system-ui"; ctx.textAlign = "center";
        ctx.fillText(`${label}: ${h} mm`, cx, 248);
        ctx.textAlign = "left";
      }

      drawPotPlant(220, ctrlHeight, "Kontrol Grubu (İdeal)", "#10b981");
      drawPotPlant(520, testHeight, "Deney Grubu (Senin Ayarın)", testHeight >= 90 ? "#22c55e" : "#f59e0b");

      ctx.fillStyle = "#cbd5e1"; ctx.font = "600 13px system-ui";
      ctx.fillText("Bilimsel Yöntem: Tek bir değişkeni değiştirip sonucu kontrol grubuyla karşılaştır!", 24, 30);

      readout.textContent = `Deney bitkisi ${days} günde ${testHeight} mm uzadı (Işık: ${sun ? "Var" : "Yok"}, Su: ${water ? "Var" : "Yok"}, Sıcaklık: ${temp}°C).`;

      if (mission && mission.target === "optimal_growth" && sun && water && temp >= 18 && temp <= 28 && days >= 15) {
        completeMission("Harika bilim insanı! İdeal ışık, su ve sıcaklık (18–28°C) ile en yüksek büyümeyi kanıtladın!");
      } else if (mission && mission.target === "no_water_test" && !water && sun && days >= 10) {
        completeMission("Doğru gözlem! Su olmadan bitkinin büyümesi neredeyse durdu — hipotez test edildi!");
      }
    }
    [elSun, elWater, elTemp, elDays].forEach(el => el.oninput = () => { clickSfx(); render(); });
    render();
  });

  // ==========================================================================
  // FEN 2: Sağlıklı ve Dengeli Beslenme Tabağı (nutrition_plate)
  // ==========================================================================
  registerScene("nutrition_plate", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    const counts = { carb: 1, prot: 1, vit: 1, fat: 0 };
    controls.innerHTML = `
      <button class="btn btn-sm btn-accent" data-g="carb">🍞 +Karbonhidrat (Enerji)</button>
      <button class="btn btn-sm btn-danger" data-g="prot">🥚 +Protein (Yapıcı-Onarıcı)</button>
      <button class="btn btn-sm btn-success" data-g="vit">🥦 +Vitamin/Mineral (Düzenleyici)</button>
      <button class="btn btn-sm btn-purple" data-g="fat">🫒 +Sağlıklı Yağ</button>
      <button class="btn btn-sm btn-outline" style="color:#fff;border-color:#64748b;background:#334155;" id="npReset">🔄 Tabağı Sıfırla</button>
    `;
    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Plate
      ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.arc(190, 138, 102, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 4; ctx.stroke();

      const groups = [
        { k: "carb", name: "Karbonhidrat", color: "#f59e0b", ideal: 2, y: 55 },
        { k: "prot", name: "Protein", color: "#ef4444", ideal: 2, y: 105 },
        { k: "vit",  name: "Vitamin & Mineral", color: "#10b981", ideal: 2, y: 155 },
        { k: "fat",  name: "Sağlıklı Yağ", color: "#a855f7", ideal: 1, y: 205 }
      ];

      // Pie slices on plate
      const total = Math.max(1, counts.carb + counts.prot + counts.vit + counts.fat);
      let startAng = 0;
      groups.forEach(g => {
        const frac = counts[g.k] / total;
        if (frac > 0) {
          ctx.fillStyle = g.color;
          ctx.beginPath(); ctx.moveTo(190, 138);
          ctx.arc(190, 138, 92, startAng, startAng + frac * Math.PI * 2);
          ctx.closePath(); ctx.fill();
          startAng += frac * Math.PI * 2;
        }
      });

      // Bars
      groups.forEach(g => {
        ctx.fillStyle = "#e2e8f0"; ctx.font = "700 14px system-ui";
        ctx.fillText(`${g.name}: ${counts[g.k]} porsiyon (Önerilen: ${g.ideal})`, 340, g.y - 6);
        ctx.fillStyle = "#334155"; ctx.fillRect(340, g.y, 360, 18);
        ctx.fillStyle = g.color; ctx.fillRect(340, g.y, Math.min(360, counts[g.k] * 90), 18);
      });

      const balanced = counts.carb >= 1 && counts.carb <= 3 && counts.prot >= 2 && counts.vit >= 2 && counts.fat >= 1 && counts.fat <= 2;
      readout.textContent = balanced
        ? "🌟 DENGELİ BESLENME TABAĞI! Tüm besin grupları yeterli ve dengeli oranda."
        : "Enerji (Karbonhidrat/Yağ), Yapıcı-Onarıcı (Protein) ve Düzenleyici (Vitamin) gruplarını dengele!";
      if (mission && balanced) {
        completeMission("Süper diyetisyen! Tüm besin içeriklerini içeren dengeli öğünü hazırladın!");
      }
    }
    controls.querySelectorAll("[data-g]").forEach(b => {
      b.onclick = () => { counts[b.dataset.g] = Math.min(4, counts[b.dataset.g] + 1); clickSfx(); render(); };
    });
    controls.querySelector("#npReset").onclick = () => {
      counts.carb = 0; counts.prot = 0; counts.vit = 0; counts.fat = 0; clickSfx(); render();
    };
    render();
  });

  // ==========================================================================
  // FEN 3: Dünya'nın Hareketleri, Gece-Gündüz ve Mevsimler (earth_orbit)
  // ==========================================================================
  registerScene("earth_orbit", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    controls.innerHTML = `
      <label>🕒 Saat (Dönme — 24 sa): <input type="range" id="eoHour" min="0" max="23" value="12"> <strong id="eoHourV">12:00</strong></label>
      <label>📅 Ay (Dolanma — 1 Yıl): <input type="range" id="eoMonth" min="1" max="12" value="6"> <strong id="eoMonthV">Haziran (Yaz)</strong></label>
    `;
    const elH = controls.querySelector("#eoHour");
    const elM = controls.querySelector("#eoMonth");
    const months = ["Ocak (Kış)", "Şubat (Kış)", "Mart (İlkbahar)", "Nisan (İlkbahar)", "Mayıs (İlkbahar)", "Haziran (Yaz)", "Temmuz (Yaz)", "Ağaç/Ağustos (Yaz)", "Eylül (Sonbahar)", "Ekim (Sonbahar)", "Kasım (Sonbahar)", "Aralık (Kış)"];
    months[7] = "Ağustos (Yaz)";

    function render() {
      const h = Number(elH.value);
      const m = Number(elM.value);
      controls.querySelector("#eoHourV").textContent = `${String(h).padStart(2, "0")}:00`;
      controls.querySelector("#eoMonthV").textContent = months[m - 1];

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0b1120"; ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Left panel: Orbit (Revolution)
      ctx.strokeStyle = "#38bdf8"; ctx.setLineDash([5, 5]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(210, 140, 150, 72, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(210, 140, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#713f12"; ctx.font = "800 11px system-ui"; ctx.textAlign = "center";
      ctx.fillText("GÜNEŞ", 210, 144);

      // Counter-clockwise orbit (Batıdan Doğuya)
      const ang = -((m - 3) / 12) * Math.PI * 2;
      const ex = 210 + Math.cos(ang) * 150;
      const ey = 140 + Math.sin(ang) * 72;
      ctx.fillStyle = "#2563eb"; ctx.beginPath(); ctx.arc(ex, ey, 14, 0, Math.PI * 2); ctx.fill();
      // Axial tilt line
      ctx.strokeStyle = "#f43f5e"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(ex - 7, ey - 18); ctx.lineTo(ex + 7, ey + 18); ctx.stroke();

      ctx.fillStyle = "#e2e8f0"; ctx.font = "700 13px system-ui";
      ctx.fillText("Dolanma: 365 Gün 6 Saat (Mevsimler)", 210, 250);

      // Right panel: Day/Night & Shadow
      const isDay = h >= 6 && h <= 18;
      ctx.fillStyle = isDay ? "#0284c7" : "#1e293b";
      ctx.fillRect(420, 30, 315, 195);
      ctx.fillStyle = "#15803d"; ctx.fillRect(420, 185, 315, 40);

      if (isDay) {
        const sunProg = (h - 6) / 12;
        const sx = 445 + sunProg * 265;
        const sy = 175 - Math.sin(sunProg * Math.PI) * 120;
        ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(sx, sy, 18, 0, Math.PI * 2); ctx.fill();
        // Tree & shadow
        const shadowLen = Math.round((0.5 - sunProg) * 120);
        ctx.fillStyle = "rgba(15,23,42,0.55)";
        ctx.fillRect(577, 186, shadowLen, 8);
      } else {
        ctx.fillStyle = "#f8fafc"; ctx.beginPath(); ctx.arc(680, 68, 14, 0, Math.PI * 2); ctx.fill();
      }
      // Tree
      ctx.fillStyle = "#78350f"; ctx.fillRect(574, 150, 8, 36);
      ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.arc(578, 140, 18, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = "#f8fafc"; ctx.font = "700 13px system-ui";
      ctx.fillText(isDay ? (h === 12 ? "Öğle: Gölge EN KISA!" : "Gündüz (Dönme: 24 Saat)") : "Gece (Dünya Güneş'e Arka Dönük)", 577, 250);
      ctx.textAlign = "left";

      readout.textContent = `Saat ${String(h).padStart(2, "0")}:00 (${isDay ? "Gündüz" : "Gece"}) • ${months[m - 1]} — Her iki hareket de batıdan doğuya gerçekleşir.`;
      if (mission && mission.target === "noon_summer" && h === 12 && (m === 6 || m === 7 || m === 8)) {
        completeMission("Mükemmel! Yaz mevsiminde öğle vakti (12:00) gölgenin en kısa olduğunu gözlemledin!");
      }
    }
    elH.oninput = () => { clickSfx(); render(); };
    elM.oninput = () => { clickSfx(); render(); };
    render();
  });

  // ==========================================================================
  // FEN 4: Maddenin Hâlleri, Isı ve Hacim Ölçümü (matter_lab)
  // ==========================================================================
  registerScene("matter_lab", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    let temp = 20, stoneIn = false;
    controls.innerHTML = `
      <label>🌡️ Sıcaklık: <input type="range" id="mlTemp" min="-20" max="120" value="20"> <strong id="mlTempV">20°C</strong></label>
      <button class="btn btn-sm btn-primary" id="mlStone">🪨 Taşı Dereceli Silindire Bırak (Hacim)</button>
    `;
    const elT = controls.querySelector("#mlTemp");
    const elS = controls.querySelector("#mlStone");
    const particles = Array.from({ length: 24 }, (_, i) => ({
      bx: 80 + (i % 6) * 32, by: 105 + Math.floor(i / 6) * 28,
      x: 80 + (i % 6) * 32, y: 105 + Math.floor(i / 6) * 28,
      vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4
    }));

    function drawLoop() {
      if (!document.body.contains(canvas)) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);

      const state = temp <= 0 ? "KATI (Buz)" : (temp < 100 ? "SIVI (Su)" : "GAZ (Su Buharı)");
      const pColor = temp <= 0 ? "#93c5fd" : (temp < 100 ? "#38bdf8" : "#f472b6");

      // Left box: Particle state simulator
      ctx.strokeStyle = "#475569"; ctx.lineWidth = 3; ctx.strokeRect(42, 35, 290, 195);
      ctx.fillStyle = "#f8fafc"; ctx.font = "800 15px system-ui";
      ctx.fillText(`Su (${temp}°C) → ${state}`, 55, 24);

      particles.forEach(p => {
        if (temp <= 0) {
          p.x = p.bx + (Math.random() - 0.5) * 2.2;
          p.y = p.by + (Math.random() - 0.5) * 2.2;
        } else if (temp < 100) {
          p.x += p.vx * 0.45; p.y += p.vy * 0.35;
          if (p.x < 56 || p.x > 316) p.vx *= -1;
          if (p.y < 120 || p.y > 218) p.vy *= -1;
          p.y = Math.max(120, Math.min(218, p.y));
        } else {
          p.x += p.vx * 1.4; p.y += p.vy * 1.4;
          if (p.x < 56 || p.x > 316) p.vx *= -1;
          if (p.y < 48 || p.y > 218) p.vy *= -1;
        }
        ctx.fillStyle = pColor;
        ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
      });

      // Right box: Graduated Cylinder (Water Displacement)
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3;
      ctx.strokeRect(470, 45, 110, 185);
      const vol = stoneIn ? 180 : 120;
      const waterH = (vol / 240) * 170;
      ctx.fillStyle = "rgba(56,189,248,0.55)";
      ctx.fillRect(472, 228 - waterH, 106, waterH);
      if (stoneIn) {
        ctx.fillStyle = "#94a3b8";
        ctx.beginPath(); ctx.ellipse(525, 206, 28, 18, 0.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#f8fafc"; ctx.font = "700 14px system-ui";
      ctx.fillText("Hacim Ölçümü (Dereceli Silindir)", 430, 26);
      ctx.fillStyle = "#fbbf24";
      ctx.fillText(`Seviye: ${vol} mL`, 595, 110);
      ctx.fillStyle = "#34d399";
      ctx.fillText(stoneIn ? "Taşın Hacmi:" : "Taşı bırak ve", 595, 145);
      ctx.fillText(stoneIn ? "180 − 120 = 60 mL" : "farkı gözlemle!", 595, 168);

      requestAnimationFrame(drawLoop);
    }

    function updateStatus() {
      temp = Number(elT.value);
      controls.querySelector("#mlTempV").textContent = `${temp}°C`;
      const state = temp <= 0 ? "KATI (Buz — erime/donma 0°C)" : (temp < 100 ? "SIVI (Su — akışkan)" : "GAZ (Su Buharı — kaynama 100°C)");
      readout.textContent = `Sıcaklık: ${temp}°C → ${state} | Dereceli Silindir: ${stoneIn ? "180 mL (Taş = 60 mL)" : "120 mL (Sadece su)"}`;
      if (mission && mission.target === "boil_and_measure" && temp >= 100 && stoneIn) {
        completeMission("Harika deney! Suyu 100°C'de buharlaştırdın ve taşın hacmini (60 mL) ölçtün!");
      } else if (mission && mission.target === "freeze" && temp <= 0) {
        completeMission("Süper! Suyun 0°C ve altında donarak katı hâle geçtiğini kanıtladın!");
      }
    }
    elT.oninput = () => { clickSfx(); updateStatus(); };
    elS.onclick = () => { stoneIn = !stoneIn; elS.textContent = stoneIn ? "⬆️ Taşı Çıkar" : "🪨 Taşı Dereceli Silindire Bırak (Hacim)"; clickSfx(); updateStatus(); };
    updateStatus();
    requestAnimationFrame(drawLoop);
  });

  // ==========================================================================
  // FEN 5A: Kuvvetin Etkileri Laboratuvarı (force_effects)
  // ==========================================================================
  registerScene("force_effects", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    let mode = "push";
    let t = 0;
    const visited = new Set(["push"]);
    controls.innerHTML = `
      <button class="btn btn-sm btn-primary" data-m="push">🚀 Harekete Geçir</button>
      <button class="btn btn-sm btn-accent" data-m="speedup">⚡ Hızlandır</button>
      <button class="btn btn-sm btn-danger" data-m="stop">🛑 Yavaşlat / Durdur</button>
      <button class="btn btn-sm btn-purple" data-m="direction">↩️ Yön Değiştir</button>
      <button class="btn btn-sm btn-success" data-m="shape_elastic">🌀 Esnek Yay</button>
      <button class="btn btn-sm btn-outline" style="color:#fff;border-color:#64748b;background:#334155;" data-m="shape_plastic">🧱 Oyun Hamuru</button>
    `;
    const texts = {
      push: "Duran oyuncak arabaya itme kuvveti uygulandığında araba harekete geçer.",
      speedup: "Hareket yönüyle AYNI yönde itme kuvveti uygulanan cisim HIZLANIR.",
      stop: "Hareket yönüne ZIT yönde uygulanan kuvvet cismi YAVAŞLATIR ve DURDURUR.",
      direction: "Raket, gelen topa farklı yönde kuvvet uygulayarak topun YÖNÜNÜ DEĞİŞTİRİR.",
      shape_elastic: "Esnek cisimler (yay, sünger, lastik) kuvvet kalkınca ESKİ HÂLİNE DÖNER!",
      shape_plastic: "Esnek olmayan cisimler (oyun hamuru) kuvvet kalkınca yeni şeklinde KALIR."
    };
    readout.textContent = texts[mode];
    controls.querySelectorAll("button").forEach(b => {
      b.onclick = () => {
        mode = b.dataset.m; t = 0; visited.add(mode);
        readout.textContent = texts[mode];
        clickSfx();
        if (mission && mission.target === "try_elastic_and_stop" && visited.has("shape_elastic") && visited.has("stop")) {
          completeMission("Tebrikler! Kuvvetin yavaşlatma ve esnek şekil değiştirme etkilerini test ettin!");
        }
      };
    });

    function draw() {
      if (!document.body.contains(canvas)) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#334155"; ctx.fillRect(0, 210, canvas.width, 60);
      t = (t + 1) % 240;
      const p = t / 240;

      if (mode === "push" || mode === "speedup" || mode === "stop") {
        let x = 110;
        if (mode === "push") x = p < 0.2 ? 110 : 110 + (p - 0.2) * 580;
        if (mode === "speedup") x = 60 + Math.pow(p, 1.75) * 620;
        if (mode === "stop") x = 60 + (1 - Math.pow(1 - Math.min(p * 1.25, 1), 2)) * 460;
        ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.roundRect(x, 155, 92, 42, 10); ctx.fill();
        ctx.fillStyle = "#f59e0b"; ctx.fillRect(x + 15, 134, 46, 22);
        [x + 22, x + 70].forEach(wx => {
          ctx.fillStyle = "#e2e8f0"; ctx.beginPath(); ctx.arc(wx, 202, 13, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(wx, 202, 5, 0, Math.PI * 2); ctx.fill();
        });
        ctx.strokeStyle = mode === "stop" ? "#ef4444" : "#10b981";
        ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 6;
        if (mode === "stop") drawArrow(ctx, x + 155, 176, x + 102, 176, "Zıt Kuvvet");
        else drawArrow(ctx, Math.max(15, x - 70), 176, x - 8, 176, mode === "speedup" ? "Hızlandıran Kuvvet" : "İtme Kuvveti");
      } else if (mode === "direction") {
        const bx = p < 0.5 ? 80 + p * 2 * 450 : 530 - (p - 0.5) * 2 * 430;
        const by = p < 0.5 ? 145 : 145 - (p - 0.5) * 2 * 90;
        ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.roundRect(560, 80, 18, 120, 8); ctx.fill();
        ctx.fillStyle = "#10b981"; ctx.beginPath(); ctx.arc(bx, by, 20, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "700 16px system-ui";
        ctx.fillText(p < 0.5 ? "→ Gelen Top" : "↖ Yön Değiştirdi!", 280, 45);
      } else if (mode === "shape_elastic") {
        const stretch = Math.sin(p * Math.PI * 2) * 85;
        const endX = 330 + Math.max(-40, stretch);
        ctx.fillStyle = "#94a3b8"; ctx.fillRect(70, 95, 20, 115);
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(90, 150);
        for (let i = 1; i <= 10; i++) ctx.lineTo(90 + ((endX - 90) / 10) * i, 150 + (i % 2 === 0 ? -24 : 24));
        ctx.lineTo(endX + 20, 150); ctx.stroke();
        ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.arc(endX + 34, 150, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e2e8f0"; ctx.font = "700 17px system-ui";
        ctx.fillText(stretch > 15 ? "Kuvvet Uygulanıyor (Esniyor)" : "Kuvvet Kalktı → Eski Hâline Döndü!", 210, 45);
      } else if (mode === "shape_plastic") {
        const press = p < 0.5 ? p * 2 : 1;
        const h = 90 - press * 42, w = 120 + press * 75;
        ctx.fillStyle = "#ec4899"; ctx.beginPath(); ctx.ellipse(380, 210 - h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e2e8f0"; ctx.font = "700 17px system-ui";
        ctx.fillText(p < 0.5 ? "Oyun hamuruna bastırılıyor..." : "Kuvvet kalktı ama hamur eski hâline DÖNMEDİ!", 175, 45);
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  });

  // ==========================================================================
  // FEN 5B: Mıknatıs Kutupları & Madde Test Laboratuvarı (magnet_lab)
  // ==========================================================================
  registerScene("magnet_lab", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    let leftPol = "NS", rightPol = "NS", testedItem = "magnet";
    const items = {
      magnet: { name: "2. Mıknatıs", mag: true },
      iron: { name: "🔩 Demir Çivi", mag: true },
      nickel: { name: "🪙 Nikel Madeni Para", mag: true },
      wood: { name: "🪵 Ahşap Kalem", mag: false },
      plastic: { name: "📏 Plastik Cetvel", mag: false }
    };
    controls.innerHTML = `
      <button class="btn btn-sm btn-primary" id="flipRight">🔄 Sağ Mıknatısı Çevir</button>
      <label>Yakınlık: <input type="range" id="magDist" min="20" max="200" value="120"></label>
      <select class="select-input" id="magObj" style="padding:5px 10px;font-size:0.85rem;">
        <option value="magnet">🧲 2. Mıknatıs</option>
        <option value="iron">🔩 Demir Çivi</option>
        <option value="nickel">🪙 Nikel Para</option>
        <option value="wood">🪵 Ahşap Kalem</option>
        <option value="plastic">📏 Plastik Cetvel</option>
      </select>
      <span id="magStatus" class="tag green">Zıt Kutuplar (S - N): ÇEKER!</span>
    `;
    const flipBtn = controls.querySelector("#flipRight");
    const slider = controls.querySelector("#magDist");
    const objSel = controls.querySelector("#magObj");
    const statusEl = controls.querySelector("#magStatus");

    function drawBarMagnet(x, y, w, h, p1, p2) {
      ctx.fillStyle = p1 === "N" ? "#ef4444" : "#2563eb"; ctx.fillRect(x, y, w / 2, h);
      ctx.fillStyle = p2 === "N" ? "#ef4444" : "#2563eb"; ctx.fillRect(x + w / 2, y, w / 2, h);
      ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = "#ffffff"; ctx.font = "900 24px system-ui"; ctx.textAlign = "center";
      ctx.fillText(p1, x + w / 4, y + 38); ctx.fillText(p2, x + (3 * w) / 4, y + 38);
      ctx.textAlign = "left";
    }

    function update() {
      testedItem = objSel.value;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      const d = Number(slider.value), cx = canvas.width / 2, w = 160, h = 58, y = 112;

      if (testedItem === "magnet") {
        const attract = leftPol[1] !== rightPol[0];
        const gap = attract ? Math.max(12, d - 35) : d + 35;
        drawBarMagnet(cx - gap / 2 - w, y, w, h, leftPol[0], leftPol[1]);
        drawBarMagnet(cx + gap / 2, y, w, h, rightPol[0], rightPol[1]);
        statusEl.className = "tag " + (attract ? "green" : "amber");
        statusEl.textContent = attract ? `Zıt Kutuplar (${leftPol[1]} ↔ ${rightPol[0]}): ÇEKER!` : `Aynı Kutuplar (${leftPol[1]} ↔ ${rightPol[0]}): İTER!`;
        ctx.fillStyle = attract ? "#10b981" : "#f59e0b"; ctx.font = "800 18px system-ui"; ctx.textAlign = "center";
        ctx.fillText(attract ? "→  ÇEKME KUVVETİ  ←" : "←  İTME KUVVETİ  →", cx, 82); ctx.textAlign = "left";
        readout.textContent = attract ? "Zıt kutuplar (N ve S) birbirini çeker!" : "Aynı kutuplar (S-S veya N-N) birbirini iter!";
        if (mission && mission.target === "repel" && !attract) {
          completeMission("Harika! Aynı kutupları (S-S) karşı karşıya getirerek itme kuvveti oluşturdun!");
        }
      } else {
        const obj = items[testedItem];
        const gap = obj.mag ? Math.max(8, d - 65) : d;
        drawBarMagnet(cx - gap / 2 - w, y, w, h, leftPol[0], leftPol[1]);
        ctx.fillStyle = obj.mag ? "#94a3b8" : "#d97706";
        ctx.beginPath(); ctx.roundRect(cx + gap / 2, y + 6, 155, 46, 10); ctx.fill();
        ctx.fillStyle = "#0f172a"; ctx.font = "800 15px system-ui"; ctx.textAlign = "center";
        ctx.fillText(obj.name, cx + gap / 2 + 78, y + 34);
        ctx.fillStyle = obj.mag ? "#10b981" : "#ef4444"; ctx.font = "800 17px system-ui";
        ctx.fillText(obj.mag ? "✅ MIKNATIS ÇEKER (Manyetik Madde)" : "❌ MIKNATIS ÇEKMEZ (Manyetik Değil)", cx, 82);
        ctx.textAlign = "left";
        statusEl.className = "tag " + (obj.mag ? "green" : "amber");
        statusEl.textContent = obj.mag ? "ÇEKİLİR!" : "ÇEKİLMEZ!";
        readout.textContent = `${obj.name}: Mıknatıslar yalnızca demir, nikel ve kobalt içeren maddeleri çeker.`;
        if (mission && mission.target === "test_iron" && testedItem === "iron") {
          completeMission("Doğru tespit! Demir çivi mıknatıs tarafından güçlü biçimde çekildi!");
        }
      }
    }
    flipBtn.onclick = () => { rightPol = rightPol === "NS" ? "SN" : "NS"; clickSfx(); update(); };
    slider.oninput = update;
    objSel.onchange = () => { clickSfx(); update(); };
    update();
  });

  // ==========================================================================
  // FEN 6: Basit Elektrik Devresi ve Arıza Teşhis Laboratuvarı (electric_circuit)
  // ==========================================================================
  registerScene("electric_circuit", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    let switchClosed = false, batteries = 1, wireOk = true, bulbOk = true, phase = 0;
    if (mission && mission.target === "fix_fault") { wireOk = false; switchClosed = false; }
    controls.innerHTML = `
      <button class="btn btn-sm btn-primary" id="ecSwitch">🔌 Anahtar: AÇIK</button>
      <label>🔋 Pil Sayısı: <input type="range" id="ecBat" min="0" max="2" value="1"> <strong id="ecBatV">1 Pil</strong></label>
      <button class="btn btn-sm btn-accent" id="ecWire">🧵 Kablo: ${wireOk ? "Sağlam" : "KOPUK!"}</button>
      <button class="btn btn-sm btn-outline" style="color:#fff;border-color:#64748b;background:#334155;" id="ecBulb">💡 Ampul: Sağlam</button>
    `;
    const bSw = controls.querySelector("#ecSwitch");
    const rBat = controls.querySelector("#ecBat");
    const bW = controls.querySelector("#ecWire");
    const bB = controls.querySelector("#ecBulb");

    function updateLabels() {
      bSw.textContent = switchClosed ? "⚡ Anahtar: KAPALI (Akar)" : "🔌 Anahtar: AÇIK (Kesik)";
      controls.querySelector("#ecBatV").textContent = `${batteries} Pil`;
      bW.textContent = wireOk ? "🧵 Kablo: Sağlam" : "✂️ Kablo: KOPUK!";
      bB.textContent = bulbOk ? "💡 Ampul: Sağlam" : "💥 Ampul: Patlak";
      const lit = switchClosed && batteries > 0 && wireOk && bulbOk;
      if (lit) {
        readout.textContent = batteries === 2
          ? "🌟 DEVRE TAMAMLANDI! 2 Pil ile ampul ÇOK PARLAK yanıyor!"
          : "💡 DEVRE TAMAMLANDI! Kapalı anahtar üzerinden elektrik enerjisi ampule ulaştı.";
      } else {
        const reasons = [];
        if (batteries === 0) reasons.push("pil yok");
        if (!switchClosed) reasons.push("anahtar açık");
        if (!wireOk) reasons.push("kablo kopuk");
        if (!bulbOk) reasons.push("ampul patlak");
        readout.textContent = `❌ Ampul yanmıyor! Sebep: ${reasons.join(", ")}.`;
      }
      if (mission && mission.target === "fix_fault" && lit) {
        completeMission("Müthiş elektrik mühendisi! Kopuk kabloyu onarıp anahtarı kapatarak devreyi çalıştırdın!");
      } else if (mission && mission.target === "bright_2bat" && lit && batteries === 2) {
        completeMission("Harika! 2 pil ve kapalı anahtarla en parlak devreyi kurdun!");
      }
    }

    function draw() {
      if (!document.body.contains(canvas)) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      const lit = switchClosed && batteries > 0 && wireOk && bulbOk;

      // Circuit rectangle wires
      ctx.strokeStyle = lit ? "#38bdf8" : "#64748b"; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(150, 210); ctx.lineTo(150, 65); ctx.lineTo(340, 65);
      if (wireOk) { ctx.lineTo(610, 65); } else { ctx.moveTo(410, 65); ctx.lineTo(610, 65); }
      ctx.lineTo(610, 210); ctx.lineTo(430, 210);
      ctx.moveTo(330, 210); ctx.lineTo(150, 210);
      ctx.stroke();

      // Broken wire spark indicator
      if (!wireOk) {
        ctx.fillStyle = "#ef4444"; ctx.font = "800 13px system-ui"; ctx.textAlign = "center";
        ctx.fillText("✂️ KOPUK KABLO", 375, 50); ctx.textAlign = "left";
      }

      // Battery (Left)
      if (batteries > 0) {
        for (let b = 0; b < batteries; b++) {
          const by = 100 + b * 46;
          ctx.fillStyle = "#f59e0b"; ctx.fillRect(122, by, 56, 36);
          ctx.fillStyle = "#0f172a"; ctx.font = "900 13px system-ui"; ctx.fillText("PİL +", 132, by + 23);
        }
      } else {
        ctx.fillStyle = "#ef4444"; ctx.font = "700 13px system-ui"; ctx.fillText("PİL YOK", 118, 142);
      }

      // Bulb (Right)
      if (lit) {
        const glowR = batteries === 2 ? 78 : 52;
        const grad = ctx.createRadialGradient(610, 138, 10, 610, 138, glowR);
        grad.addColorStop(0, "rgba(253,224,71,0.95)");
        grad.addColorStop(1, "rgba(253,224,71,0)");
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(610, 138, glowR, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = lit ? "#fde047" : (bulbOk ? "#334155" : "#7f1d1d");
      ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(610, 138, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f8fafc"; ctx.font = "700 13px system-ui"; ctx.textAlign = "center";
      ctx.fillText(bulbOk ? (lit ? "PARLAK!" : "Ampul") : "Patlak", 610, 185); ctx.textAlign = "left";

      // Switch (Bottom)
      ctx.strokeStyle = switchClosed ? "#10b981" : "#f59e0b"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(330, 210);
      ctx.lineTo(430, switchClosed ? 210 : 172); ctx.stroke();
      ctx.fillStyle = "#e2e8f0"; ctx.font = "700 13px system-ui"; ctx.textAlign = "center";
      ctx.fillText(switchClosed ? "Anahtar KAPALI" : "Anahtar AÇIK", 380, 240); ctx.textAlign = "left";

      // Animated current dots
      if (lit) {
        phase = (phase + (batteries === 2 ? 3 : 1.7)) % 100;
        ctx.fillStyle = "#fde047";
        for (let k = 0; k < 5; k++) {
          const x = 160 + ((phase * 4.4 + k * 90) % 440);
          ctx.beginPath(); ctx.arc(x, 65, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      requestAnimationFrame(draw);
    }

    bSw.onclick = () => { switchClosed = !switchClosed; clickSfx(); updateLabels(); };
    rBat.oninput = () => { batteries = Number(rBat.value); clickSfx(); updateLabels(); };
    bW.onclick = () => { wireOk = !wireOk; clickSfx(); updateLabels(); };
    bB.onclick = () => { bulbOk = !bulbOk; clickSfx(); updateLabels(); };
    updateLabels();
    requestAnimationFrame(draw);
  });

  // ==========================================================================
  // FEN 7: Uygun Aydınlatma, Işık ve Ses Kirliliği Laboratuvarı (light_sound_lab)
  // ==========================================================================
  registerScene("light_sound_lab", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    let shielded = false, dbLevel = 85;
    controls.innerHTML = `
      <button class="btn btn-sm btn-primary" id="lsShield">🏮 Sokak Lambasına Siperlik Tak (Doğru Yön)</button>
      <label>🔊 Ses Düzeyi: <input type="range" id="lsDb" min="30" max="110" value="85"> <strong id="lsDbV">85 dB</strong></label>
    `;
    const bSh = controls.querySelector("#lsShield");
    const rDb = controls.querySelector("#lsDb");

    function render() {
      dbLevel = Number(rDb.value);
      controls.querySelector("#lsDbV").textContent = `${dbLevel} dB`;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0b1120"; ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Stars visible only when shielded (low light pollution)
      const starAlpha = shielded ? 0.95 : 0.15;
      ctx.fillStyle = `rgba(255,255,255,${starAlpha})`;
      [[70,40],[140,28],[230,52],[310,34],[190,70],[95,75]].forEach(([sx, sy]) => {
        ctx.beginPath(); ctx.arc(sx, sy, 2.3, 0, Math.PI * 2); ctx.fill();
      });

      // Street lamp
      ctx.fillStyle = "#94a3b8"; ctx.fillRect(195, 115, 10, 125);
      if (shielded) {
        ctx.fillStyle = "rgba(253,224,71,0.35)";
        ctx.beginPath(); ctx.moveTo(200, 115); ctx.lineTo(105, 240); ctx.lineTo(295, 240); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#334155"; ctx.fillRect(174, 106, 52, 11);
      } else {
        const g = ctx.createRadialGradient(200, 115, 10, 200, 115, 130);
        g.addColorStop(0, "rgba(253,224,71,0.75)"); g.addColorStop(1, "rgba(253,224,71,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(200, 115, 130, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(200, 118, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e2e8f0"; ctx.font = "700 13px system-ui"; ctx.textAlign = "center";
      ctx.fillText(shielded ? "✅ Uygun Aydınlatma (Yıldızlar Görünür)" : "⚠️ Işık Kirliliği (Gökyüzüne Boşa Gider)", 200, 258);

      // Right: Sound Decibel Meter
      ctx.textAlign = "left";
      ctx.fillStyle = "#f8fafc"; ctx.font = "800 15px system-ui";
      ctx.fillText("Ses Şiddeti Ölçer (Desibel — dB)", 420, 48);
      ctx.fillStyle = "#1e293b"; ctx.fillRect(420, 75, 290, 38);
      const barW = ((dbLevel - 30) / 80) * 290;
      ctx.fillStyle = dbLevel <= 60 ? "#10b981" : (dbLevel <= 80 ? "#f59e0b" : "#ef4444");
      ctx.fillRect(420, 75, barW, 38);
      ctx.fillStyle = "#cbd5e1"; ctx.font = "700 14px system-ui";
      const soundMsg = dbLevel <= 60 ? "✅ Güvenli / Sakin Ortam (Kütüphane-Sınıf)" : (dbLevel <= 80 ? "⚠️ Orta Gürültü (Trafik)" : "🚨 SES KİRLİLİĞİ! Kulak sağlığına zararlı!");
      ctx.fillText(`${dbLevel} dB — ${soundMsg}`, 420, 145);

      readout.textContent = `Aydınlatma: ${shielded ? "Siperlikli (Tasarruflu)" : "Işık Kirliliği Var"} | Ses: ${dbLevel} dB.`;
      if (mission && shielded && dbLevel <= 60) {
        completeMission("Harika! Hem ışık kirliliğini önledin hem ses düzeyini güvenli seviyeye (≤ 60 dB) indirdin!");
      }
    }
    bSh.onclick = () => { shielded = !shielded; bSh.textContent = shielded ? "✅ Siperlik Takılı" : "🏮 Sokak Lambasına Siperlik Tak"; clickSfx(); render(); };
    rDb.oninput = () => { clickSfx(); render(); };
    render();
  });

  // ==========================================================================
  // FEN 8: Sürdürülebilir Şehir & Tasarruf Simülatörü (eco_city)
  // ==========================================================================
  registerScene("eco_city", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    const opts = { led: false, water: false, recycle: false, solar: false };
    controls.innerHTML = `
      <label><input type="checkbox" data-k="led"> 💡 LED Ampul</label>
      <label><input type="checkbox" data-k="water"> 🚿 Tasarruflu Musluk</label>
      <label><input type="checkbox" data-k="recycle"> ♻️ Atık Ayrıştırma</label>
      <label><input type="checkbox" data-k="solar"> ☀️ Güneş Paneli</label>
    `;
    function render() {
      const score = 20 + (opts.led ? 20 : 0) + (opts.water ? 20 : 0) + (opts.recycle ? 20 : 0) + (opts.solar ? 20 : 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = score >= 80 ? "#064e3b" : "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);

      // House
      ctx.fillStyle = "#334155"; ctx.fillRect(90, 115, 190, 115);
      ctx.fillStyle = opts.solar ? "#2563eb" : "#b91c1c";
      ctx.beginPath(); ctx.moveTo(75, 115); ctx.lineTo(185, 45); ctx.lineTo(295, 115); ctx.closePath(); ctx.fill();
      ctx.fillStyle = opts.led ? "#fde047" : "#f97316";
      ctx.fillRect(125, 145, 42, 42); ctx.fillRect(205, 145, 42, 42);

      // Eco gauge
      ctx.fillStyle = "#f8fafc"; ctx.font = "800 20px system-ui";
      ctx.fillText(`Sürdürülebilirlik Skoru: %${score}`, 360, 75);
      ctx.fillStyle = "#1e293b"; ctx.fillRect(360, 95, 340, 32);
      ctx.fillStyle = score >= 80 ? "#10b981" : (score >= 60 ? "#f59e0b" : "#ef4444");
      ctx.fillRect(360, 95, (score / 100) * 340, 32);

      ctx.fillStyle = "#cbd5e1"; ctx.font = "700 14px system-ui";
      ctx.fillText(`💧 Su Tasarrufu: ${opts.water ? "%40 Tasarruf!" : "Normal tüketim"}`, 360, 162);
      ctx.fillText(`⚡ Elektrik Faturası: ${opts.led && opts.solar ? "Çok Düşük (Temiz Enerji)" : "Yüksek"}`, 360, 190);
      ctx.fillText(`♻️ Geri Dönüşüm: ${opts.recycle ? "Kâğıt, cam, plastik ayrılıyor!" : "Henüz aktif değil"}`, 360, 218);

      readout.textContent = `Şehrin sürdürülebilirlik puanı: %${score}. Kaynakları bilinçli kullanarak geleceği koru!`;
      if (mission && score >= 80) {
        completeMission("Tebrikler Eko-Kahraman! %80+ sürdürülebilirlik skoruna ulaştın!");
      }
    }
    controls.querySelectorAll("input").forEach(inp => {
      inp.onchange = () => { opts[inp.dataset.k] = inp.checked; clickSfx(); render(); };
    });
    render();
  });

  // ==========================================================================
  // MAT 1: 6 Basamaklı Doğal Sayılar & Yuvarlama Laboratuvarı (place_value)
  // ==========================================================================
  registerScene("place_value", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    const digits = [0, 2, 4, 3, 6, 8]; // Yüz binler .. Birler
    const labels = ["Yüz Binler", "On Binler", "Binler", "Yüzler", "Onlar", "Birler"];
    controls.innerHTML = labels.map((lb, idx) =>
      `<button class="btn btn-sm btn-outline" style="color:#fff;border-color:#475569;background:#1e293b;" data-i="${idx}">${lb}: <strong id="pvD${idx}">${digits[idx]}</strong> (+1)</button>`
    ).join("");

    function render() {
      const val = digits[0]*100000 + digits[1]*10000 + digits[2]*1000 + digits[3]*100 + digits[4]*10 + digits[5];
      const round10 = Math.round(val / 10) * 10;
      const round100 = Math.round(val / 100) * 100;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Group Headers: Binler Bölüğü & Birler Bölüğü
      ctx.fillStyle = "#1e3a8a"; ctx.fillRect(35, 18, 330, 28);
      ctx.fillStyle = "#065f46"; ctx.fillRect(395, 18, 330, 28);
      ctx.fillStyle = "#fff"; ctx.font = "800 13px system-ui"; ctx.textAlign = "center";
      ctx.fillText("BİNLER BÖLÜĞÜ", 200, 37);
      ctx.fillText("BİRLER BÖLÜĞÜ", 560, 37);

      digits.forEach((d, i) => {
        const bx = (i < 3 ? 35 + i * 112 : 395 + (i - 3) * 112);
        ctx.fillStyle = "#1e293b"; ctx.strokeStyle = i < 3 ? "#38bdf8" : "#34d399"; ctx.lineWidth = 2;
        ctx.fillRect(bx, 56, 102, 118); ctx.strokeRect(bx, 56, 102, 118);
        ctx.fillStyle = "#94a3b8"; ctx.font = "700 11px system-ui";
        ctx.fillText(labels[i], bx + 51, 76);
        ctx.fillStyle = "#f8fafc"; ctx.font = "900 42px system-ui";
        ctx.fillText(String(d), bx + 51, 132);
        const mult = Math.pow(10, 5 - i);
        ctx.fillStyle = "#fbbf24"; ctx.font = "700 11px system-ui";
        ctx.fillText((d * mult).toLocaleString("tr-TR"), bx + 51, 162);
      });

      ctx.fillStyle = "#f8fafc"; ctx.font = "800 20px system-ui";
      ctx.fillText(`Sayı: ${val.toLocaleString("tr-TR")}   |   En Yakın Onluk: ${round10.toLocaleString("tr-TR")}   |   En Yakın Yüzlük: ${round100.toLocaleString("tr-TR")}`, 380, 224);
      ctx.textAlign = "left";

      readout.textContent = `Oluşturulan Sayı: ${val.toLocaleString("tr-TR")} — Her basamağa tıklayarak rakamını değiştirebilirsin.`;
      if (mission && Number(mission.targetVal) === val) {
        completeMission(`Kusursuz! Hedef sayı ${val.toLocaleString("tr-TR")} basamak tablosunda doğru oluşturuldu!`);
      }
    }
    controls.querySelectorAll("[data-i]").forEach(b => {
      b.onclick = () => {
        const i = Number(b.dataset.i);
        digits[i] = (digits[i] + 1) % 10;
        controls.querySelector(`#pvD${i}`).textContent = digits[i];
        clickSfx(); render();
      };
    });
    render();
  });

  // ==========================================================================
  // MAT 2: Zihinden İşlem & Sayı Doğrusu Zıplama Laboratuvarı (mental_math)
  // ==========================================================================
  registerScene("mental_math", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    const startVal = (mission && Number(mission.startVal)) || 2400;
    const targetVal = (mission && Number(mission.targetVal)) || 3100;
    let cur = startVal;
    const jumps = [];
    controls.innerHTML = `
      <button class="btn btn-sm btn-success" data-d="100">+100</button>
      <button class="btn btn-sm btn-primary" data-d="500">+500</button>
      <button class="btn btn-sm btn-accent" data-d="-100">−100</button>
      <button class="btn btn-sm btn-danger" data-d="-500">−500</button>
      <button class="btn btn-sm btn-outline" style="color:#fff;border-color:#64748b;background:#334155;" id="mmReset">🔄 Sıfırla</button>
    `;
    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Number line
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(50, 185); ctx.lineTo(710, 185); ctx.stroke();

      const minV = Math.min(startVal, targetVal, cur) - 300;
      const maxV = Math.max(startVal, targetVal, cur) + 300;
      const mapX = v => 70 + ((v - minV) / Math.max(1, maxV - minV)) * 620;

      // Target marker
      const tx = mapX(targetVal);
      ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.arc(tx, 185, 11, 0, Math.PI * 2); ctx.fill();
      ctx.font = "800 14px system-ui"; ctx.textAlign = "center";
      ctx.fillText(`🎯 Hedef: ${targetVal.toLocaleString("tr-TR")}`, tx, 224);

      // Jump arcs
      let prev = startVal;
      jumps.slice(-8).forEach(d => {
        const x1 = mapX(prev), x2 = mapX(prev + d);
        ctx.strokeStyle = d > 0 ? "#10b981" : "#f43f5e"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x1, 180); ctx.quadraticCurveTo((x1 + x2) / 2, 95, x2, 180); ctx.stroke();
        prev += d;
      });

      // Current marker
      const cx = mapX(cur);
      ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.arc(cx, 185, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "900 22px system-ui";
      ctx.fillText(`Şu Anki Değer: ${cur.toLocaleString("tr-TR")}`, 380, 52);
      ctx.textAlign = "left";

      readout.textContent = `Başlangıç: ${startVal.toLocaleString("tr-TR")} → Şu an: ${cur.toLocaleString("tr-TR")} (100'ün katlarıyla zihinden zıpla!).`;
      if (mission && cur === targetVal) {
        completeMission(`Zihinden işlem ustası! ${startVal.toLocaleString("tr-TR")} sayısından ${targetVal.toLocaleString("tr-TR")} hedefine tam ulaştın!`);
      }
    }
    controls.querySelectorAll("[data-d]").forEach(b => {
      b.onclick = () => { const d = Number(b.dataset.d); cur += d; jumps.push(d); clickSfx(); render(); };
    });
    controls.querySelector("#mmReset").onclick = () => { cur = startVal; jumps.length = 0; clickSfx(); render(); };
    render();
  });

  // ==========================================================================
  // MAT 3A: Çarpma İşlemi Görsel Modeli (math_array)
  // ==========================================================================
  registerScene("math_array", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    controls.innerHTML = `
      <label>Satır Sayısı: <input type="range" id="mRows" min="2" max="8" value="4"> <strong id="vRows">4</strong></label>
      <label>Sütun Sayısı: <input type="range" id="mCols" min="2" max="12" value="6"> <strong id="vCols">6</strong></label>
      <button class="btn btn-sm btn-accent" id="btnSwap">🔄 Çarpanların Yerini Değiştir</button>
    `;
    const rEl = controls.querySelector("#mRows");
    const cEl = controls.querySelector("#mCols");
    const vr = controls.querySelector("#vRows");
    const vc = controls.querySelector("#vCols");
    const swap = controls.querySelector("#btnSwap");

    function render() {
      const r = Number(rEl.value), c = Number(cEl.value);
      vr.textContent = r; vc.textContent = c;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);

      const cell = Math.min(26, Math.floor(200 / r), Math.floor(420 / c));
      for (let i = 0; i < r; i++) {
        for (let j = 0; j < c; j++) {
          ctx.fillStyle = i % 2 === 0 ? "#38bdf8" : "#fbbf24";
          ctx.beginPath(); ctx.arc(60 + j * (cell + 6), 48 + i * (cell + 6), cell / 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = "#f8fafc"; ctx.font = "800 28px system-ui"; ctx.fillText(`${r} · ${c} = ${r * c}`, 480, 120);
      ctx.fillStyle = "#94a3b8"; ctx.font = "600 17px system-ui"; ctx.fillText("Değişme Özelliği:", 480, 160);
      ctx.fillStyle = "#34d399"; ctx.font = "800 22px system-ui"; ctx.fillText(`${c} · ${r} = ${r * c}`, 480, 192);
      readout.textContent = `${r} sıra ve her sırada ${c} top = toplam ${r * c} top.`;
      if (mission && Number(mission.targetProduct) === r * c) {
        completeMission(`Harika! ${r} · ${c} = ${r * c} çarpım modelini kurdun!`);
      }
    }
    rEl.oninput = render; cEl.oninput = render;
    swap.onclick = () => {
      const oldR = rEl.value, oldC = cEl.value;
      if (Number(oldC) <= 8) { rEl.value = oldC; cEl.value = oldR; } else { rEl.value = 6; cEl.value = oldR; }
      clickSfx(); render();
    };
    render();
  });

  // ==========================================================================
  // MAT 3B: Matematiksel Eşitlik Terazisi (balance_scale)
  // ==========================================================================
  registerScene("balance_scale", ({ ctx, canvas, controls, readout, simCfg, mission, completeMission }) => {
    const leftLabel = (simCfg && simCfg.leftLabel) || "12 · 4";
    const leftVal = (simCfg && Number(simCfg.leftVal)) || 48;
    const rightFixed = (simCfg && Number(simCfg.rightFixed)) || 30;
    const maxBox = Math.max(35, leftVal - rightFixed + 15);
    controls.innerHTML = `
      <span style="font-weight:800;color:#fbbf24;">Eşitlik: ${esc(leftLabel)} = ${rightFixed} + □</span>
      <label>□ Değeri: <input type="range" id="boxVal" min="0" max="${maxBox}" value="8"> <strong id="vBox">8</strong></label>
    `;
    const slider = controls.querySelector("#boxVal");
    const vBox = controls.querySelector("#vBox");

    function render() {
      const x = Number(slider.value);
      vBox.textContent = x;
      const rightVal = rightFixed + x;
      const diff = rightVal - leftVal;
      const tilt = Math.max(-0.22, Math.min(0.22, diff * 0.012));

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#f59e0b"; ctx.fillRect(368, 120, 24, 120); ctx.fillRect(300, 235, 160, 18);

      ctx.save(); ctx.translate(380, 120); ctx.rotate(tilt);
      ctx.fillStyle = "#fbbf24"; ctx.fillRect(-210, -8, 420, 16);
      ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.roundRect(-220, 25, 138, 44, 10); ctx.fill();
      ctx.fillStyle = "#0f172a"; ctx.font = "800 17px system-ui"; ctx.textAlign = "center";
      ctx.fillText(`${leftLabel} = ${leftVal}`, -151, 53);
      ctx.fillStyle = diff === 0 ? "#10b981" : "#ec4899"; ctx.beginPath(); ctx.roundRect(82, 25, 138, 44, 10); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillText(`${rightFixed} + ${x} = ${rightVal}`, 151, 53);
      ctx.restore(); ctx.textAlign = "left";

      if (diff === 0) {
        readout.textContent = `🎉 MÜKEMMEL DENGE! ${leftLabel} = ${leftVal} ve ${rightFixed} + ${x} = ${leftVal} → □ = ${x}!`;
        if (mission) completeMission(`Teraziyi dengeledin! □ = ${x} doğru cevaptır!`);
        else if (window.AssemEngine) AssemEngine.sfx.correct();
      } else if (diff < 0) {
        readout.textContent = `Sol kefe daha ağır (${leftVal} > ${rightVal}). □ değerini artır!`;
      } else {
        readout.textContent = `Sağ kefe daha ağır (${rightVal} > ${leftVal}). □ değerini azalt!`;
      }
    }
    slider.oninput = render;
    render();
  });

  // ==========================================================================
  // MAT 4: Denk Kesirler Şerit Laboratuvarı (fraction_lab)
  // ==========================================================================
  registerScene("fraction_lab", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    const targetNum = (mission && Number(mission.targetNum)) || 1;
    const targetDen = (mission && Number(mission.targetDen)) || 2;
    controls.innerHTML = `
      <label>Pay (Boyalı Parça): <input type="range" id="flNum" min="1" max="12" value="1"> <strong id="flNumV">1</strong></label>
      <label>Payda (Toplam Parça): <input type="range" id="flDen" min="2" max="12" value="4"> <strong id="flDenV">4</strong></label>
    `;
    const rN = controls.querySelector("#flNum");
    const rD = controls.querySelector("#flDen");

    function render() {
      const den = Number(rD.value);
      const num = Math.min(den, Number(rN.value));
      rN.max = den; rN.value = num;
      controls.querySelector("#flNumV").textContent = num;
      controls.querySelector("#flDenV").textContent = den;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);

      function drawBar(y, n, d, color, label) {
        ctx.fillStyle = "#f8fafc"; ctx.font = "800 15px system-ui"; ctx.fillText(label, 50, y - 10);
        const w = 660, seg = w / d;
        for (let i = 0; i < d; i++) {
          ctx.fillStyle = i < n ? color : "#1e293b";
          ctx.fillRect(50 + i * seg, y, seg - 2, 52);
          ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.5;
          ctx.strokeRect(50 + i * seg, y, seg - 2, 52);
        }
      }

      drawBar(58, targetNum, targetDen, "#f59e0b", `Referans Kesir: ${targetNum}/${targetDen}`);
      const isEq = (num * targetDen === targetNum * den) && (den !== targetDen);
      drawBar(162, num, den, isEq ? "#10b981" : "#38bdf8", `Senin Kesrin: ${num}/${den} ${isEq ? "(= DENK KESİR! ✅)" : ""}`);

      readout.textContent = isEq
        ? `🎉 HARİKA! ${num}/${den} kesri ${targetNum}/${targetDen} kesrine tam DENKTİR!`
        : `Karşılaştırma: ${num}/${den} ile ${targetNum}/${targetDen} şeritlerinin boyalı uzunluklarını kıyasla.`;
      if (mission && isEq) {
        completeMission(`Mükemmel! ${targetNum}/${targetDen} kesrine denk olan ${num}/${den} kesrini oluşturdun!`);
      }
    }
    rN.oninput = () => { clickSfx(); render(); };
    rD.oninput = () => { clickSfx(); render(); };
    render();
  });

  // ==========================================================================
  // MAT 5: İletki (Açı Ölçer) & Açı Çeşitleri Laboratuvarı (angle_symmetry)
  // ==========================================================================
  registerScene("angle_symmetry", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    controls.innerHTML = `
      <label>📐 Açı Ölçüsü: <input type="range" id="asDeg" min="10" max="180" step="5" value="60"> <strong id="asDegV">60°</strong></label>
      <button class="btn btn-sm btn-primary" data-deg="45">Dar (45°)</button>
      <button class="btn btn-sm btn-success" data-deg="90">Dik (90°)</button>
      <button class="btn btn-sm btn-accent" data-deg="130">Geniş (130°)</button>
      <button class="btn btn-sm btn-purple" data-deg="180">Doğru (180°)</button>
    `;
    const rDeg = controls.querySelector("#asDeg");

    function render() {
      const deg = Number(rDeg.value);
      controls.querySelector("#asDegV").textContent = `${deg}°`;
      const kind = deg < 90 ? "DAR AÇI (0° < α < 90°)" : (deg === 90 ? "DİK AÇI (Tam 90°)" : (deg < 180 ? "GENİŞ AÇI (90° < α < 180°)" : "DOĞRU AÇI (Tam 180°)"));
      const col = deg < 90 ? "#38bdf8" : (deg === 90 ? "#10b981" : (deg < 180 ? "#f59e0b" : "#a855f7"));

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);

      const cx = 380, cy = 220, R = 160;
      // Protractor semi-circle
      ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 0); ctx.stroke();
      for (let a = 0; a <= 180; a += 15) {
        const rad = (-a * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(rad) * (R - 8), cy + Math.sin(rad) * (R - 8));
        ctx.lineTo(cx + Math.cos(rad) * R, cy + Math.sin(rad) * R);
        ctx.stroke();
      }
      // Angle fill sector
      const rad = (-deg * Math.PI) / 180;
      ctx.fillStyle = col + "33";
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 85, 0, rad, true); ctx.closePath(); ctx.fill();

      // Base ray & rotating ray
      ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R, cy); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(rad) * R, cy + Math.sin(rad) * R); ctx.stroke();

      // Right-angle square symbol
      if (deg === 90) {
        ctx.strokeStyle = "#10b981"; ctx.lineWidth = 3;
        ctx.strokeRect(cx, cy - 26, 26, 26);
      }
      ctx.fillStyle = col; ctx.font = "900 22px system-ui"; ctx.textAlign = "center";
      ctx.fillText(`${deg}° — ${kind}`, cx, 36); ctx.textAlign = "left";

      readout.textContent = `Açı: ${deg}° → ${kind}.`;
      if (mission && Number(mission.targetDeg) === deg) {
        completeMission(`Kusursuz ölçüm! İletkiyi tam ${deg}° (${kind}) konumuna ayarladın!`);
      }
    }
    rDeg.oninput = () => { clickSfx(); render(); };
    controls.querySelectorAll("[data-deg]").forEach(b => {
      b.onclick = () => { rDeg.value = b.dataset.deg; clickSfx(); render(); };
    });
    render();
  });

  // ==========================================================================
  // MAT 6: Çevre ve Alan Birim Kare Laboratuvarı (perimeter_area)
  // ==========================================================================
  registerScene("perimeter_area", ({ ctx, canvas, controls, readout, mission, completeMission }) => {
    controls.innerHTML = `
      <label>Uzunluk (En): <input type="range" id="paW" min="2" max="10" value="5"> <strong id="paWV">5 br</strong></label>
      <label>Yükseklik (Boy): <input type="range" id="paH" min="2" max="6" value="3"> <strong id="paHV">3 br</strong></label>
    `;
    const rW = controls.querySelector("#paW");
    const rH = controls.querySelector("#paH");

    function render() {
      const w = Number(rW.value), h = Number(rH.value);
      controls.querySelector("#paWV").textContent = `${w} br`;
      controls.querySelector("#paHV").textContent = `${h} br`;
      const area = w * h, perim = 2 * (w + h);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, canvas.width, canvas.height);

      const cell = 34, sx = 52, sy = 36;
      for (let i = 0; i < h; i++) {
        for (let j = 0; j < w; j++) {
          ctx.fillStyle = "rgba(56,189,248,0.28)";
          ctx.fillRect(sx + j * cell, sy + i * cell, cell, cell);
          ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 1.5;
          ctx.strokeRect(sx + j * cell, sy + i * cell, cell, cell);
        }
      }
      // Highlight Perimeter
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 4;
      ctx.strokeRect(sx, sy, w * cell, h * cell);

      ctx.fillStyle = "#f59e0b"; ctx.font = "800 22px system-ui";
      ctx.fillText(`Çevre = 2 · (${w} + ${h}) = ${perim} br`, 430, 100);
      ctx.fillStyle = "#38bdf8"; ctx.font = "800 22px system-ui";
      ctx.fillText(`Alan = ${w} · ${h} = ${area} br²`, 430, 145);
      ctx.fillStyle = "#94a3b8"; ctx.font = "600 14px system-ui";
      ctx.fillText(w === h ? "✨ Şekil bir KAREDİR!" : "📐 Şekil bir DİKDÖRTGENDİR!", 430, 185);

      readout.textContent = `Kenarlar: ${w} br × ${h} br → Çevre: ${perim} br | Alan: ${area} birim kare.`;
      if (mission && mission.targetArea && area === Number(mission.targetArea)) {
        completeMission(`Harika mimar! Alanı tam ${area} br² olan dikdörtgeni/kareyi çizdin!`);
      } else if (mission && mission.targetPerim && perim === Number(mission.targetPerim)) {
        completeMission(`Süper! Çevresi tam ${perim} br olan şekli kurdun!`);
      }
    }
    rW.oninput = () => { clickSfx(); render(); };
    rH.oninput = () => { clickSfx(); render(); };
    render();
  });

  return { mount, registerScene, getScenes: () => Object.keys(SceneRegistry) };
})();
