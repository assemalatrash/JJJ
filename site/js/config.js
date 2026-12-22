/**
 * JJJ Eğitim Platformu — Merkezi Yapılandırma (v4.0)
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
(function (global) {
  "use strict";

  const JJJ_CONFIG = {
    PLATFORM_NAME: "JJJ",
    VERSION: "4.0.0",
    SCHEMA_VERSION: "4.0.0",
    COPYRIGHT: "© 2026 Assem Alatrassh. Tüm hakları saklıdır.",
    DEFAULT_LANG: "tr",
    // Google Apps Script Web App URL (yayınladıktan sonra buraya yapıştırın)
    API_URL: "",
    AUTOSAVE_DEBOUNCE_MS: 2000,
    QUIZ_TOTAL_POINTS: 100,
    QUIZ_DEFAULT_MAX_ATTEMPTS: 4,
    STORAGE_KEYS: {
      STUDENT_ID: "jjj_student_id_v4",
      STUDENT_NAME: "jjj_student_name_v4",
      AVATAR_ID: "jjj_avatar_id_v4",
      XP: "jjj_xp_v4",
      COINS: "jjj_coins_v4",
      PROGRESS: "jjj_progress_v4",
      KVKK_PARENT_OK: "jjj_kvkk_parent_v4"
    },
    GRADES: [
      { grade: 1, label: "1. Sınıf", band: "lower", visualStyle: "Modern Flat Vector" },
      { grade: 2, label: "2. Sınıf", band: "lower", visualStyle: "Modern Flat Vector" },
      { grade: 3, label: "3. Sınıf", band: "lower", visualStyle: "Modern Flat Vector" },
      { grade: 4, label: "4. Sınıf", band: "lower", visualStyle: "Modern Flat Vector" },
      { grade: 5, label: "5. Sınıf", band: "upper", visualStyle: "Modern Isometric 2.5D EdTech" },
      { grade: 6, label: "6. Sınıf", band: "upper", visualStyle: "Modern Isometric 2.5D EdTech" },
      { grade: 7, label: "7. Sınıf", band: "upper", visualStyle: "Modern Isometric 2.5D EdTech" },
      { grade: 8, label: "8. Sınıf", band: "upper", visualStyle: "Modern Isometric 2.5D EdTech" },
      { grade: 9, label: "9. Sınıf", band: "upper", visualStyle: "Modern Isometric 2.5D EdTech" },
      { grade: 10, label: "10. Sınıf", band: "upper", visualStyle: "Modern Isometric 2.5D EdTech" },
      { grade: 11, label: "11. Sınıf", band: "upper", visualStyle: "Modern Isometric 2.5D EdTech" },
      { grade: 12, label: "12. Sınıf", band: "upper", visualStyle: "Modern Isometric 2.5D EdTech" }
    ],
    APPROVED_EXTERNAL_LABS: [
      "phet.colorado.edu",
      "geogebra.org",
      "polypad.amplify.com",
      "javalab.org",
      "ophysics.com"
    ]
  };

  global.JJJ_CONFIG = JJJ_CONFIG;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = JJJ_CONFIG;
  }
})(typeof window !== "undefined" ? window : globalThis);
