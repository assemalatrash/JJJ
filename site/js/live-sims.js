/**
 * JJJ Eğitim Platformu — Yardımcı Sahne Kayıt Defteri (live-sims.js v4.0)
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 * Not: Yeni etkileşimli deneyler için öncelik externalLab + missions[] ve sandboxGame'dir.
 */
(function (global) {
  "use strict";

  const _scenes = Object.create(null);

  const AssemLiveSims = {
    registerScene: function (sceneId, factoryFn) {
      if (!sceneId || typeof factoryFn !== "function") return;
      _scenes[sceneId] = factoryFn;
    },
    hasScene: function (sceneId) {
      return Object.prototype.hasOwnProperty.call(_scenes, sceneId);
    },
    mount: function (sceneId, containerEl, options) {
      if (!AssemLiveSims.hasScene(sceneId) || !containerEl) {
        if (containerEl) {
          containerEl.innerHTML = '<div class="jjj-card">Bu sahne kayıtlı değil: ' + String(sceneId || "") + "</div>";
        }
        return null;
      }
      return _scenes[sceneId](containerEl, options || {});
    },
    listScenes: function () {
      return Object.keys(_scenes);
    }
  };

  global.AssemLiveSims = AssemLiveSims;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = AssemLiveSims;
  }
})(typeof window !== "undefined" ? window : globalThis);
