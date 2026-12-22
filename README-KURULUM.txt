JJJ EĞİTİM PLATFORMU (v4.0) — HIZLI KURULUM REHBERİ
© 2026 Assem Alatrassh. Tüm hakları saklıdır.

1. GITHUB PAGES YAYINLAMA:
   - Tüm klasörü GitHub deponuza yükleyin.
   - Ayarlar -> Pages -> Kaynak olarak "site/" klasörünü (veya site/ içeriğini kök dizine) seçin.
   - ".nojekyll" dosyası kök dizinde hazır bulunmaktadır.

2. ARKA UÇ (GOOGLE APPS SCRIPT + GOOGLE SHEETS):
   - Yeni bir Google Sheets oluşturun -> Uzantılar -> Apps Script.
   - "backend/Code.gs" içeriğini yapıştırıp kaydedin.
   - "setupNewSpreadsheet" fonksiyonunu bir kez çalıştırarak 6 çalışma sayfasını (Slide_Progress dahil) otomatik oluşturun.
   - Dağıt -> Yeni dağıtım -> Web uygulaması olarak yayınlayın.
   - Oluşan URL'yi "site/js/config.js" içindeki API_URL alanına yapıştırın.

3. YENİ ÜNİTE PAKETİ EKLEME:
   - Her ünite ZIP paketinde gelen *-LESSON.json, *-PRACTICE.json, *-QUIZ.json dosyalarını "site/data/" klasörüne, .webp görsellerini "site/assets/img/" klasörüne kopyalayın.
   - Ünite paketindeki "<UNIT_ID>-manifest-entry.json" girdisini ana "site/data/manifest.json" içindeki "units" dizisine ekleyin (ana manifest.json üzerine yazılmaz).

4. OTOMATİK KALİTE TESTİ (TESLİM ÖNCESİ ZORUNLU):
   - Terminalde çalıştırın: node scripts/qa_verify.mjs
