JJJ EĞİTİM PLATFORMU (v4.0) — KURULUM VE ÜNİTE EKLEME KILAVUZU
دليل التركيب السريع وإضافة الوحدات — منصة JJJ التعليمية (v4.0)
© 2026 Assem Alatrassh. Tüm hakları saklıdır.

=====================================================================
1) PROJE YAPISI / هيكل المشروع:
=====================================================================
- site/                  : GitHub Pages üzerinden yayınlanan statik site (index, lesson, practice, quiz, challenge, honor-board, parent-portal, kvkk, gizlilik, kullanim-kosullari, hakkimizda).
- site/vendor/katex/     : %100 çevrimdışı KaTeX v0.16.11 matematik motoru ve 20 .woff2 font.
- site/data/manifest.json: Ana platform manifest dosyası (şu an temiz ve yeni ünitelere hazır).
- backend/Code.gs        : Google Apps Script + Google Sheets arka ucu (Slide_Progress, getResumeState, saveSlideProgress).
- prompts/               : 4 standart çift dilli (TR + AR) içerik üretim istemi (Prompt-1, 2A, 2B, 3).
- scripts/verify_platform.py     : 6 aşamalı otomatik doğrulama betiği.
- scripts/merge_unit_manifest.py : Yeni ünitelerin `unit-manifest-*.json` dosyalarını ana `manifest.json` ile birleştirir.
- scripts/backup_on_push.py      : Git push öncesi yedekleme betiği.

=====================================================================
2) YENİ ÜNİTE EKLEME (ÇAKIŞMASIZ) / إضافة وحدة جديدة بدون استبدال:
=====================================================================
1. Ünite ZIP paketindeki `data/*-LESSON.json`, `*-PRACTICE.json`, `*-QUIZ.json` ve `data/unit-manifest-<UNIT_KEY>.json` dosyalarını `site/data/` klasörüne kopyalayın.
2. Ünite görsellerini (`.webp`) `site/assets/img/` klasörüne kopyalayın.
3. Proje kökünde şu komutu çalıştırarak alt manifesti ana `manifest.json` içine güvenle birleştirin:
     python3 scripts/merge_unit_manifest.py
4. Yayınlamadan önce 6 otomatik testi çalıştırın:
     python3 scripts/verify_platform.py

=====================================================================
3) GOOGLE APPS SCRIPT KURULUMU / إعداد السيرفر الخلفي:
=====================================================================
1. Yeni bir Google Sheets dosyası açın → Uzantılar → Apps Script → `backend/Code.gs` içeriğini yapıştırın.
2. `setupNewSpreadsheet` fonksiyonunu bir kez çalıştırarak tüm sayfaları (`Slide_Progress` dahil) otomatik oluşturun.
3. Web Uygulaması (Web App) olarak yayınlayın ve URL'yi `site/js/config.js` içindeki API alanına ekleyin.
