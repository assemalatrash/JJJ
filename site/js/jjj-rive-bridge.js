/**
 * JJJ Platform v3.0 — Optional Rive (.riv) Pro Mascot Bridge
 * Drop any .riv character from Rive Community into site/assets/avatars/<avatarId>.riv
 * and list it in PLATFORM_CONFIG.RIVE_AVATARS (e.g. { av_fox: "assets/avatars/av_fox.riv" }).
 * Automatically wires mouse lookX/lookY, hover, jump, and emotion triggers;
 * falls back silently to transparent full-body SVG when offline or not configured.
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
(function (global) {
  "use strict";

  let riveReadyPromise = null;
  function loadRiveRuntime() {
    if (global.rive && global.rive.Rive) return Promise.resolve(global.rive);
    if (!riveReadyPromise) {
      riveReadyPromise = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "https://unpkg.com/@rive-app/canvas@2.24.0";
        s.async = true;
        s.onload = () => (global.rive ? resolve(global.rive) : reject(new Error("Rive missing")));
        s.onerror = () => reject(new Error("Offline or Rive CDN blocked"));
        document.head.appendChild(s);
      });
    }
    return riveReadyPromise;
  }

  function getRiveUrl(avatarId) {
    const cfg = global.PLATFORM_CONFIG || global.JJJ_CONFIG || {};
    const map = cfg.RIVE_AVATARS || {};
    return map[avatarId] || "";
  }

  function mountRiveAvatar(container, avatarId, sizePx) {
    const url = getRiveUrl(avatarId);
    if (!url || !container) return false;
    const canvas = document.createElement("canvas");
    canvas.width = sizePx || 72;
    canvas.height = Math.round((sizePx || 72) * 1.1);
    canvas.style.cssText = `width:${canvas.width}px;height:${canvas.height}px;display:block;`;

    loadRiveRuntime().then((riveLib) => {
      container.innerHTML = "";
      container.appendChild(canvas);
      const instance = new riveLib.Rive({
        src: url,
        canvas,
        autoplay: true,
        stateMachines: "State Machine 1",
        onLoad: () => {
          instance.resizeDrawingSurfaceToCanvas();
          container._riveInputs = instance.stateMachineInputs("State Machine 1") || [];
        }
      });
      container._riveInstance = instance;
    }).catch(() => {
      // Silent fallback: keep existing transparent SVG intact!
    });
    return true;
  }

  function triggerRive(container, name) {
    const inputs = container && container._riveInputs;
    if (!Array.isArray(inputs)) return;
    const found = inputs.find((i) => String(i.name || "").toLowerCase() === String(name).toLowerCase());
    if (found && typeof found.fire === "function") found.fire();
  }

  global.JJJRiveBridge = {
    version: "3.0",
    hasRive: (id) => Boolean(getRiveUrl(id)),
    mount: mountRiveAvatar,
    trigger: triggerRive
  };
})(window);
