/* ============================================================================
 * JJJ Platform v5.1 — Crisp Inline SVG Complex Radical Renderer
 * Renders complex radicals with index (rank >= 2 or symbolic n) and/or inner
 * exponents as resolution-independent inline SVG so screens/browsers never
 * misalign Unicode radicals (∛, ⁴√, ⁿ√) or superscripts.
 *
 * Supported tokens:
 *   {{rad:3|8|2}}         -> cube root of 8^2
 *   {{rad:4|81|3}}        -> 4th root of 81^3
 *   {{rad:n|a|m}}         -> nth root of a^m
 *   {{rad:3|-27}}         -> cube root of -27
 *   {{rad:2|a|2}}         -> square root of a^2
 *   {{rad:3|2|3|outer=2}} -> (cube root of 2^3)^2
 *
 * Also auto-converts Unicode/LaTeX complex radicals when invoked via
 * replaceTokens(): ∛(...), ⁴√(...), ⁵√(...), ⁿ√(...), \sqrt[n]{...}
 * ============================================================================ */
(function (global) {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function measureTextPx(str, charWidth) {
    const s = String(str || "");
    let w = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === " ") w += charWidth * 0.45;
      else if ("il1.,·|()".includes(ch)) w += charWidth * 0.55;
      else if ("mwMW".includes(ch)) w += charWidth * 1.25;
      else w += charWidth;
    }
    return Math.max(charWidth * 0.9, w);
  }

  /**
   * Builds a crisp inline SVG for a radical: ^index √( base ^ exp )
   * @param {string} indexStr  Radical index (e.g., "3", "4", "n", or "" for square root)
   * @param {string} baseStr   Radicand base (e.g., "8", "-27", "a", "2·x")
   * @param {string} expStr    Optional inner exponent (e.g., "2", "m", "3")
   * @param {object} opts      Optional { outerExp: "2", scale: 1 }
   */
  function render(indexStr, baseStr, expStr, opts) {
    const idx = (indexStr == null ? "" : String(indexStr)).trim();
    const base = (baseStr == null ? "" : String(baseStr)).trim();
    const exp = (expStr == null ? "" : String(expStr)).trim();
    const outerExp = opts && opts.outerExp ? String(opts.outerExp).trim() : "";

    const showIndex = idx !== "" && idx !== "2";
    const idxW = showIndex ? Math.max(11, measureTextPx(idx, 7.5)) : 4;
    const baseW = measureTextPx(base, 10.5);
    const expW = exp ? measureTextPx(exp, 7.2) + 2 : 0;

    const hookStartX = idxW + 1;
    const hookMidX = hookStartX + 4.5;
    const hookBottomX = hookStartX + 9.5;
    const roofStartX = hookStartX + 16;
    const innerPadLeft = 4;
    const innerPadRight = 5;
    const contentW = baseW + expW;
    const roofEndX = roofStartX + innerPadLeft + contentW + innerPadRight;

    const padLeft = outerExp ? 8 : 1;
    const padRight = outerExp ? 12 + measureTextPx(outerExp, 7.2) : 2;
    const totalW = Math.ceil(padLeft + roofEndX + padRight);
    const totalH = 34;

    const dx = padLeft;
    const roofY = 7;
    const baseY = 26;

    const pathD = [
      `M ${(dx + hookStartX).toFixed(1)} 19`,
      `L ${(dx + hookMidX).toFixed(1)} 17`,
      `L ${(dx + hookBottomX).toFixed(1)} 28.5`,
      `L ${(dx + roofStartX).toFixed(1)} ${roofY}`,
      `L ${(dx + roofEndX).toFixed(1)} ${roofY}`
    ].join(" ");

    const idxSvg = showIndex
      ? `<text x="${(dx + hookMidX - 1).toFixed(1)}" y="13.5" text-anchor="end" font-family="'Segoe UI', system-ui, -apple-system, sans-serif" font-size="11.5" font-weight="800" fill="#4f46e5">${esc(idx)}</text>`
      : "";

    const baseX = dx + roofStartX + innerPadLeft;
    const expSvg = exp
      ? `<text x="${(baseX + baseW + 1).toFixed(1)}" y="17.5" font-family="'Segoe UI', system-ui, -apple-system, sans-serif" font-size="11.5" font-weight="800" fill="#0f766e">${esc(exp)}</text>`
      : "";

    let wrapBefore = "";
    let wrapAfter = "";
    if (outerExp) {
      wrapBefore = `<text x="2" y="25.5" font-family="'Segoe UI', system-ui, sans-serif" font-size="22" font-weight="400" fill="currentColor">(</text>`;
      wrapAfter = `<text x="${(dx + roofEndX + 1.5).toFixed(1)}" y="25.5" font-family="'Segoe UI', system-ui, sans-serif" font-size="22" font-weight="400" fill="currentColor">)</text>` +
        `<text x="${(dx + roofEndX + 9.5).toFixed(1)}" y="13" font-family="'Segoe UI', system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#dc2626">${esc(outerExp)}</text>`;
    }

    const ariaLabel = `${showIndex ? idx + ". dereceden " : "kare"}kök içinde ${base}${exp ? " üssü " + exp : ""}${outerExp ? " parantez üssü " + outerExp : ""}`;

    return `<span class="jjj-svg-radical" role="img" aria-label="${esc(ariaLabel)}" style="display:inline-flex;align-items:center;vertical-align:-0.28em;line-height:1;margin:0 2px;">` +
      `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}" style="overflow:visible;display:inline-block;">` +
      wrapBefore +
      idxSvg +
      `<path d="${pathD}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<text x="${baseX.toFixed(1)}" y="${baseY}" font-family="'Segoe UI', system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" fill="currentColor">${esc(base)}</text>` +
      expSvg +
      wrapAfter +
      `</svg></span>`;
  }

  const SUP_TO_ASCII = {
    "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
    "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
    "ⁿ": "n", "ᵐ": "m", "ᵏ": "k", "⁻": "-"
  };

  function supToPlain(s) {
    return String(s || "").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏ⁻]/g, ch => SUP_TO_ASCII[ch] || ch);
  }

  /**
   * Splits a radicand like "8²", "aᵐ", "(-3)²", "8^2", "x^{3}" into { base, exp }.
   */
  function splitBaseExp(expr) {
    const clean = String(expr || "").trim();
    // Match Unicode superscripts at end: e.g. "8²", "(-2)³", "aᵐ"
    let m = clean.match(/^(.+?)([⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏ⁻]+)$/);
    if (m) return { base: m[1], exp: supToPlain(m[2]) };
    // Match caret syntax inside LaTeX/tokens: e.g. "8^{2}" or "a^m"
    m = clean.match(/^(.+?)\^\{([^}]+)\}$/);
    if (m) return { base: m[1], exp: m[2] };
    m = clean.match(/^(.+?)\^(-?[A-Za-z0-9]+)$/);
    if (m) return { base: m[1], exp: m[2] };
    return { base: clean, exp: "" };
  }

  /**
   * Replaces explicit {{rad:...}} tokens AND complex Unicode/LaTeX radicals
   * (skipping HTML tags and <code> blocks so Desmos syntax stays verbatim).
   */
  function replaceTokens(raw) {
    if (!raw) return "";
    let s = String(raw);

    // Protect <code>...</code>, <svg>...</svg>, and HTML tags
    const parts = s.split(/(<code[\s\S]*?<\/code>|<svg[\s\S]*?<\/svg>|<[^>]+>)/gi);
    return parts.map(part => {
      if (!part || part.startsWith("<")) return part;
      let out = part;

      // 1. Explicit token: {{rad:index|base|exp}} or {{rad:index|base|exp|outer=k}}
      out = out.replace(/\{\{rad:([^|}]*)\|([^|}]+)(?:\|([^|}]*))?(?:\|outer=([^}]+))?\}\}/g, (_, idx, base, exp, outer) => {
        return render(idx, base, exp || "", outer ? { outerExp: outer } : null);
      });

      // 2. LaTeX indexed radical: \sqrt[n]{expr}
      out = out.replace(/\\sqrt\[([^\]]+)\]\{([^}]+)\}/g, (_, idx, inner) => {
        const { base, exp } = splitBaseExp(inner);
        return render(idx, base, exp);
      });

      // 3. Function-style indexed radical: sqrt[n](expr)
      out = out.replace(/sqrt\[([^\]]+)\]\(([^)]+)\)/gi, (_, idx, inner) => {
        const { base, exp } = splitBaseExp(inner);
        return render(idx, base, exp);
      });

      // 4. Unicode cube/fourth/nth radicals: ∛(expr), ∜(expr), ⁴√(expr), ⁵√(expr), ⁿ√(expr)
      out = out.replace(/∛\(([^)]+)\)/g, (_, inner) => {
        const { base, exp } = splitBaseExp(inner);
        return render("3", base, exp);
      });
      out = out.replace(/∛(-?[A-Za-z0-9]+[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏ⁻]*)/g, (_, inner) => {
        const { base, exp } = splitBaseExp(inner);
        return render("3", base, exp);
      });
      out = out.replace(/∜\(([^)]+)\)/g, (_, inner) => {
        const { base, exp } = splitBaseExp(inner);
        return render("4", base, exp);
      });
      out = out.replace(/([³⁴⁵⁶⁷⁸⁹ⁿᵐᵏ]+)√\(([^)]+)\)/g, (_, idxSup, inner) => {
        const { base, exp } = splitBaseExp(inner);
        return render(supToPlain(idxSup), base, exp);
      });
      out = out.replace(/([³⁴⁵⁶⁷⁸⁹ⁿᵐᵏ]+)√(-?[A-Za-z0-9]+[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏ⁻]*)/g, (_, idxSup, inner) => {
        const { base, exp } = splitBaseExp(inner);
        return render(supToPlain(idxSup), base, exp);
      });

      // 5. Square root with an inner exponent: √(8²), √(a³), √((-5)²)
      out = out.replace(/√\(([^)]+[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏ⁻]+)\)/g, (_, inner) => {
        const { base, exp } = splitBaseExp(inner);
        return render("2", base, exp);
      });

      return out;
    }).join("");
  }

  global.JJJSvgRadicals = {
    render: render,
    replaceTokens: replaceTokens
  };
})(typeof window !== "undefined" ? window : globalThis);
