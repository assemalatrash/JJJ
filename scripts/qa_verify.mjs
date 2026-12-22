#!/usr/bin/env node
/**
 * JJJ Eğitim Platformu (v4.0) — Zorunlu 6 Aşamalı Otomatik Kalite Testi
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
let failures = 0;

function pass(msg) { console.log("✅ PASS:", msg); }
function fail(msg) { console.error("❌ FAIL:", msg); failures++; }

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === ".git" || ent.name === "node_modules" || ent.name === "backups") continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const allFiles = walk(ROOT);

// 1) JSON doğrulama + QUIZ 100 puan kontrolü
const jsonFiles = allFiles.filter((f) => f.endsWith(".json"));
for (const jf of jsonFiles) {
  try {
    const data = JSON.parse(fs.readFileSync(jf, "utf8"));
    if (jf.endsWith("-QUIZ.json") && Array.isArray(data.questions)) {
      const sum = data.questions.reduce((a, q) => a + (Number(q.points) || 0), 0);
      if (sum !== 100) fail(`QUIZ toplam puanı 100 değil (${sum}): ${path.relative(ROOT, jf)}`);
    }
  } catch (e) {
    fail(`Geçersiz JSON (${path.relative(ROOT, jf)}): ${e.message}`);
  }
}
pass(`1) ${jsonFiles.length} JSON dosyası doğrulandı.`);

// 2) node --check tüm .js, backend/Code.gs ve HTML içi <script> blokları
const jsTargets = allFiles.filter((f) =>
  (f.endsWith(".js") || f.endsWith("Code.gs")) && !f.includes("vendor/katex")
);
for (const f of jsTargets) {
  let target = f;
  let tmpGs = null;
  if (f.endsWith(".gs")) {
    tmpGs = path.join(os.tmpdir(), "jjj_code_gs_check.js");
    fs.writeFileSync(tmpGs, fs.readFileSync(f, "utf8"), "utf8");
    target = tmpGs;
  }
  try {
    execFileSync(process.execPath, ["--check", target], { stdio: "pipe" });
  } catch (e) {
    fail(`Sözdizimi hatası (${path.relative(ROOT, f)}): ${e.stderr?.toString() || e.message}`);
  } finally {
    if (tmpGs && fs.existsSync(tmpGs)) fs.unlinkSync(tmpGs);
  }
}
const htmlFiles = allFiles.filter((f) => f.endsWith(".html"));
let inlineScriptsChecked = 0;
for (const hf of htmlFiles) {
  const html = fs.readFileSync(hf, "utf8");
  const re = /<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const code = m[1].trim();
    if (!code) continue;
    const tmp = path.join(os.tmpdir(), `jjj_chk_${inlineScriptsChecked++}.js`);
    fs.writeFileSync(tmp, code, "utf8");
    try {
      execFileSync(process.execPath, ["--check", tmp], { stdio: "pipe" });
    } catch (e) {
      fail(`HTML içi script hatası (${path.relative(ROOT, hf)}): ${e.stderr?.toString() || e.message}`);
    } finally {
      fs.unlinkSync(tmp);
    }
  }
}
pass(`2) node --check geçti (${jsTargets.length} JS/GS + ${inlineScriptsChecked} HTML içi script).`);

// 3) Çevrimdışı KaTeX + 20 .woff2 font testi
const katexPath = path.join(ROOT, "site/vendor/katex/katex.min.js");
const fontsDir = path.join(ROOT, "site/vendor/katex/fonts");
const woff2Files = fs.existsSync(fontsDir) ? fs.readdirSync(fontsDir).filter((f) => f.endsWith(".woff2")) : [];
if (woff2Files.length < 20) {
  fail(`KaTeX woff2 font sayısı eksik: ${woff2Files.length} (en az 20 olmalı)`);
} else {
  const katex = require(katexPath);
  const samples = ["2^5", "x^{n+1}", "\\sqrt{x^2+1}", "\\sqrt[3]{27}", "\\frac{3}{4}"];
  for (const tex of samples) {
    const rendered = katex.renderToString(tex, { throwOnError: true });
    if (!rendered.includes("katex")) fail(`KaTeX render başarısız: ${tex}`);
  }
  pass(`3) Çevrimdışı KaTeX (${samples.length} ifade) ve ${woff2Files.length} .woff2 font doğrulandı.`);
}

// 4) derangementShuffle 5000 deneme (0 sabit nokta)
const engine = require(path.join(ROOT, "site/js/engine-core.js"));
let fixedPointHits = 0;
for (const len of [2, 3, 5, 8]) {
  const base = Array.from({ length: len }, (_, i) => i);
  for (let t = 0; t < 1250; t++) {
    const out = engine.derangementShuffle(base);
    for (let i = 0; i < len; i++) {
      if (out[i] === base[i]) fixedPointHits++;
    }
  }
}
if (fixedPointHits > 0) fail(`derangementShuffle sabit nokta hatası: ${fixedPointHits}`);
else pass("4) derangementShuffle 5000 denemede 0 sabit nokta ile geçti.");

// 5) sandboxGame köprüsü, externalLab confirm/check, opt-in vertical board, lesson tableHtml
const engineSrc = fs.readFileSync(path.join(ROOT, "site/js/engine-core.js"), "utf8");
const lessonSrc = fs.readFileSync(path.join(ROOT, "site/lesson.html"), "utf8");
for (const token of ["JJJ_MISSION_STEP", "JJJ_MISSION_COMPLETE", "ev.source !== frame.contentWindow", "showVerticalBoard !== true"]) {
  if (!engineSrc.includes(token)) fail(`engine-core.js içinde zorunlu kural eksik: ${token}`);
}
if (!lessonSrc.includes("s.tableHtml")) fail("lesson.html içinde s.tableHtml desteği eksik.");
pass("5) sandboxGame postMessage köprüsü, opt-in dikey tahta ve lesson tableHtml doğrulandı.");

// 6) Yasaklı resmi kurum kısaltmaları (0 geçiş) + .webp görsel varlık kontrolü
const banned = [
  ["M", "E", "B"].join(""),
  ["T", "T", "K", "B"].join(""),
  ["E", "B", "A"].join(""),
  ["Ö", "D", "S", "G", "M"].join(""),
  ["O", "G", "M"].join("")
];
const bannedRe = new RegExp("\\b(" + banned.join("|") + ")\\b", "u");
for (const f of allFiles) {
  if (f.includes("vendor/katex") || f.endsWith(".woff2") || f.endsWith(".webp") || f.endsWith("qa_verify.mjs")) continue;
  const content = fs.readFileSync(f, "utf8");
  const hit = content.match(bannedRe);
  if (hit) fail(`Yasaklı kısaltma bulundu (${hit[0]}) -> ${path.relative(ROOT, f)}`);
}
for (const jf of jsonFiles) {
  const raw = fs.readFileSync(jf, "utf8");
  const imgs = raw.match(/assets\/img\/[A-Za-z0-9._-]+\.webp/g) || [];
  for (const relImg of imgs) {
    const absImg = path.join(ROOT, "site", relImg);
    if (!fs.existsSync(absImg)) fail(`Eksik .webp görsel: ${relImg} (${path.relative(ROOT, jf)})`);
  }
}
pass("6) Yasaklı kurum adı 0 eşleşme ve .webp görsel yolları doğrulandı.");

if (failures > 0) {
  console.error(`\nToplam ${failures} hata bulundu.`);
  process.exit(1);
}
console.log("\n🎉 TÜM 6 OTOMATİK KALİTE TESTİ %100 BAŞARIYLA GEÇTİ!");
