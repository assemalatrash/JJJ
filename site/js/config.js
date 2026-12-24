/**
 * JJJ — Etkileşimli Kendi Kendine Öğrenme Platformu
 * Merkezi Yapılandırma Dosyası (config.js)
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
window.PLATFORM_CONFIG = {
  // Marka ve Telif Hakları
  BRAND_NAME: "JJJ",
  PLATFORM_TITLE: "JJJ — Etkileşimli Öğrenme ve Macera Platformu",
  COPYRIGHT_TEXT: "© 2026 Assem Alatrassh. Tüm hakları saklıdır.",
  VERSION: "5.7.1-SENARYO-WIRED-TR",

  // GitHub Deposu Ayarları (Kendi GitHub kullanıcı adınızı ve depo adınızı buraya yazın)
  GITHUB_OWNER: "KULLANICI_ADINIZ",
  GITHUB_REPO: "jjj-platform",
  GITHUB_BRANCH: "main",
  DATA_BASE_PATH: "data/",

  // Google Apps Script Web App URL'si (Code.gs dağıtımından aldığınız URL'yi buraya yapıştırın)
  // Boş bırakılırsa yerel tarayıcı kaydı (localStorage) ile çevrimdışı tam çalışır.
  API_URL: "https://script.google.com/macros/s/AKfycbx-VZmezhUfmk4PnMzgP9_v_SmZ8XxErDLMydhRWUuffK_9LPh9QfjRc4RKGMLE8tS8/exec",

  // Öğrenme Analitiği (Faz 1 Yerel + Faz 3 Google Sheets & Ücretsiz PostHog)
  // POSTHOG_KEY boş bırakılırsa yalnızca yerel + Google Sheets (Code.gs) telemetrisi çalışır.
  ANALYTICS: {
    ENABLE_SHEETS_TELEMETRY: true,
    POSTHOG_KEY: "",
    POSTHOG_HOST: "https://eu.i.posthog.com"
  },

  // Erişim Politikası (Şu an tüm öğrencilere açık ve ücretsiz; ileride "CODE" yapılarak erişim kodu zorunlu kılınabilir)
  ACCESS_MODE: "FREE", // "FREE" | "CODE"
  ACCESS_BANNER_TR: "Açık ve Ücretsiz Erişim — Tüm öğrenciler kendi hızında öğrenebilir!",

  // Aktif Sınıf Kapsamı (Yalnızca içeriği mevcut olan aktif sınıflar gösterilir)
  GRADES: [
    { id: "4", label: "4. Sınıf", level: "İlkokul (2026–2027 Güncel Müfredat)", icon: "🚀", badge: "8 Ders • 56 Ünite Aktif" },
    { id: "9", label: "9. Sınıf", level: "Lise (Türkiye Yüzyılı Maarif Modeli)", icon: "🎓", badge: "Matematik & Fizik • 6 Ünite Aktif" },
    { id: "10", label: "10. Sınıf", level: "Lise (Türkiye Yüzyılı Maarif Modeli)", icon: "⚡", badge: "Fizik • 2. Ünite: Enerji (4 Alt Ünite)" }
  ],

  // Dersler (Yalnızca içeriği mevcut aktif dersler; İngilizce ve Arapça kendi dil ve ses motorunu destekler)
  SUBJECTS: {
    "4": [
      { id: "MAT", name: "Matematik", icon: "🧮", color: "#f59e0b", lang: "tr" },
      { id: "FEN", name: "Fen Bilimleri", icon: "🔬", color: "#06b6d4", lang: "tr" },
      { id: "TUR", name: "Türkçe", icon: "📖", color: "#ec4899", lang: "tr" },
      { id: "SOS", name: "Sosyal Bilgiler", icon: "🗺️", color: "#10b981", lang: "tr" },
      { id: "ING", name: "İngilizce", icon: "🌍", color: "#6366f1", lang: "en" },
      { id: "ARP", name: "Arapça", icon: "🖋️", color: "#0ea5e9", lang: "ar" },
      { id: "DIN", name: "Din Kültürü ve Ahlak Bilgisi", icon: "🌙", color: "#8b5cf6", lang: "tr" },
      { id: "TRF", name: "Trafik Güvenliği", icon: "🚦", color: "#ef4444", lang: "tr" }
    ],
    "9": [
      { id: "MAT", name: "Matematik", icon: "🧮", color: "#f59e0b", lang: "tr" },
      { id: "FIZ", name: "Fizik", icon: "⚛️", color: "#06b6d4", lang: "tr" }
    ]
  },


  // Akademik Yıl Başlangıç Tarihi (Yıllık Plan haftasını otomatik hesaplar — her yıl güncelleyebilirsiniz)
  ACADEMIC_YEAR_START: "2026-09-07",

  // Firebase Realtime Database Ayarları (Opsiyonel — Canlı Anlık Meydan Okuma Odaları için)
  // Boş bırakılırsa Asenkron Link Düellosu + Google Sheets Liderlik Tablosu otomatik çalışır.
  FIREBASE_CONFIG: {
    apiKey: "",
    authDomain: "",
    databaseURL: "",
    projectId: "",
    appId: ""
  },

  // Google AdSense (İleride aktifleştirmek için — çocuklara yönelik kişiselleştirilmemiş reklam uyumlu)
  ADSENSE_CONFIG: {
    enabled: false,
    clientId: "", // örn: "ca-pub-XXXXXXXXXXXXXXXX"
    childDirected: true
  },

  // KVKK Çocuk Gizliliği: Hazır Eğlenceli Kahraman Takma Adları (Gerçek ad yerine seçilebilir)
  PRESET_NICKNAMES: [
    "Cesur Kartal", "Hızlı Roket", "Zeki Tilki", "Parlak Yıldız",
    "Bilge Baykuş", "Süper Kâşif", "Altın Aslan", "Neşeli Yunus",
    "Minik Mucit", "Uzay Gezgini", "Şimşek Kedi", "Mavi Ejderha",
    "Bilim Kahramanı", "Gökyüzü Pilotu", "Meraklı Panda", "Güneş Şövalyesi"
  ],

  // Genişletilebilir Çok Oyunculu Meydan Okuma Modları (İleride yeni modlar buraya eklenebilir)
  CHALLENGE_MODES: [
    {
      id: "async_duel",
      name: "Link Düellosu (Asenkron)",
      icon: "🔗",
      badge: "Hemen Hazır",
      requiresFirebase: false,
      desc: "Oda kodu ve linki paylaş; herkes kendi zamanında çözsün, liderlik tablosunda yarışsın!"
    },
    {
      id: "time_attack",
      name: "Zaman Yarışı (Toplam Süre)",
      icon: "⏱️",
      badge: "Hız & Doğruluk",
      requiresFirebase: false,
      desc: "Tüm görev için sabit süre (2–5 dk)! En yüksek doğruluk ve en hızlı bitirme kazanır."
    },
    {
      id: "live_timer",
      name: "Canlı Soru Zamanlayıcısı",
      icon: "⚡",
      badge: "Soru Başına Süre",
      requiresFirebase: true,
      desc: "Her soru için 15–30 saniye! Öğretmen/Veli (Liderli) veya Arkadaş (Otomatik) modu."
    },
    {
      id: "survival_3hearts",
      name: "3 Kalp Hayatta Kalma",
      icon: "❤️❤️❤️",
      badge: "Seri Rekoru",
      requiresFirebase: false,
      desc: "3 kalple başla! Her yanlış bir kalp götürür; en uzun doğru serisini kim yapacak?"
    },
    {
      id: "coop_boss",
      name: "Takım Görevi (Co-op Boss)",
      icon: "🤝",
      badge: "İş Birliği",
      requiresFirebase: false,
      desc: "Arkadaşlarla aynı takımda puan toplayıp hedefi geçin ve ortak takım rozetini kazanın!"
    }
  ],

  // Özgün Avatar Koleksiyonu (%100 Telif Haklarına Uygun, Özgün Tasarım)
  AVATARS: [
    { id: "av_astronaut", name: "Yıldız Kâşifi", emoji: "🧑‍🚀", bg: "linear-gradient(135deg,#3b82f6,#1d4ed8)", desc: "Uzayda yeni bilgiler keşfeder." },
    { id: "av_scientist", name: "Genç Bilim İnsanı", emoji: "👩‍🔬", bg: "linear-gradient(135deg,#06b6d4,#0e7490)", desc: "Deneylerle gerçeği ortaya çıkarır." },
    { id: "av_inventor", name: "Mucit Mühendis", emoji: "🧑‍🔧", bg: "linear-gradient(135deg,#f59e0b,#b45309)", desc: "Problemleri zekice çözer." },
    { id: "av_owl", name: "Bilge Baykuş", emoji: "🦉", bg: "linear-gradient(135deg,#8b5cf6,#6d28d9)", desc: "Gece gündüz öğrenmeye meraklı." },
    { id: "av_fox", name: "Kurnaz Tilki", emoji: "🦊", bg: "linear-gradient(135deg,#f97316,#c2410c)", desc: "Hızlı düşünür, ipuçlarını yakalar." },
    { id: "av_robot", name: "Akıllı Robot", emoji: "🤖", bg: "linear-gradient(135deg,#10b981,#047857)", desc: "Hesaplamalarda hatasız ilerler." },
    { id: "av_explorer", name: "Doğa Gezgini", emoji: "🧭", bg: "linear-gradient(135deg,#14b8a6,#0f766e)", desc: "Doğanın kurallarını inceler." },
    { id: "av_star", name: "Süper Şampiyon", emoji: "🌟", bg: "linear-gradient(135deg,#ec4899,#be185d)", desc: "Her görevde zirveyi hedefler." }
  ],

  // Ödül Mağazası (22 Özgün Hediye & Ödül — Tek Nesne Odaklı Koleksiyon Çizimleri)
  SHOP_ITEMS: [
    // Çerçeveler (Frames)
    { id: "frame_gold", type: "frame", name: "Altın Zafer Çerçevesi", icon: "👑", image: "assets/img/gift_golden_crown.webp", price: 80, desc: "Avatarının etrafında parlayan kraliyet altın halkası.", style: "3px solid #f59e0b; box-shadow: 0 0 18px rgba(245,158,11,0.7);" },
    { id: "frame_neon", type: "frame", name: "Kozmik Neon Çerçeve", icon: "🌌", image: "assets/img/gift_neon_ring.webp", price: 120, desc: "Uzay laboratuvarı ışıltılı neon çerçeve.", style: "3px solid #38bdf8; box-shadow: 0 0 20px rgba(56,189,248,0.8);" },
    { id: "frame_emerald", type: "frame", name: "Zümrüt Kâşif Çerçevesi", icon: "💎", image: "assets/img/gift_emerald_gem.webp", price: 150, desc: "Nadir zümrüt parıltılı hazine çerçevesi.", style: "3px solid #10b981; box-shadow: 0 0 20px rgba(16,185,129,0.8);" },
    { id: "frame_ruby", type: "frame", name: "Yakut Şampiyon Çerçevesi", icon: "❤️‍🔥", image: "assets/img/gift_ruby_gem.webp", price: 200, desc: "Cesur yarışmacılar için ateş kırmızısı çerçeve.", style: "3px solid #ef4444; box-shadow: 0 0 20px rgba(239,68,68,0.78);" },
    { id: "frame_rainbow", type: "frame", name: "Gökkuşağı Sanat Çerçevesi", icon: "🌈", image: "assets/img/gift_rainbow_frame.webp", price: 240, desc: "Hayal gücü yüksek okurlara özel renkli çerçeve.", style: "3px solid #ec4899; box-shadow: 0 0 20px rgba(236,72,153,0.78);" },
    { id: "frame_dragon", type: "frame", name: "Efsanevi Ejderha Çerçevesi", icon: "🐉", image: "assets/img/gift_dragon_crest.webp", price: 1200, style: "box-shadow: 0 0 0 4px #f59e0b, 0 0 22px #a855f7;", value: "box-shadow: 0 0 0 4px #f59e0b, 0 0 22px #a855f7;", tier: "legendary", desc: "Mağazanın en prestijli efsanevi çerçevesi! Çalışkanlığınla kazan ve Onur Panosunda parla." },

    // Yol Arkadaşları (Companions)
    { id: "pet_fox", type: "companion", name: "Kâşif Tilki Dost", icon: "🦊", image: "assets/img/gift_fox_companion.webp", price: 95, desc: "Büyüteciyle ipuçlarını yakalayan sevimli tilki dostun!", badgeIcon: "🦊" },
    { id: "pet_comet", type: "companion", name: "Mini Kuyruklu Yıldız", icon: "☄️", image: "assets/img/gift_comet.webp", price: 100, desc: "Derslerde sana eşlik eden şanslı uzay yıldızı.", badgeIcon: "☄️" },
    { id: "pet_owl", type: "companion", name: "Bilge Baykuş Dost", icon: "🦉", image: "assets/img/gift_wise_owl.webp", price: 130, desc: "Kitap yığınlarının üstünden sana rehberlik eder.", badgeIcon: "🦉" },
    { id: "pet_robot", type: "companion", name: "Akıllı Yardımcı Robot", icon: "🤖", image: "assets/img/gift_mini_robot.webp", price: 160, desc: "Matematik ve fen görevlerinde seninle yarışır.", badgeIcon: "🤖" },
    { id: "pet_dragon", type: "companion", name: "Bilgi Ejderhası", icon: "🐉", image: "assets/img/gift_baby_dragon.webp", price: 180, desc: "Zor sorularda cesaret veren kanatlı dost.", badgeIcon: "🐉" },
    { id: "pet_dove", type: "companion", name: "Barış ve Nezaket Güvercini", icon: "🕊️", image: "assets/img/gift_peace_dove.webp", price: 110, desc: "Güzel ahlak ve paylaşma yolculuğunda yanındadır.", badgeIcon: "🕊️" },
    { id: "pet_unicorn", type: "companion", name: "Gökkuşağı Pegasus", icon: "🦄", image: "assets/img/gift_pegasus.webp", price: 280, desc: "İlham ve neşe saçan nadir efsanevi yol arkadaşı.", badgeIcon: "🦄" },

    // Unvanlar (Titles)
    { id: "title_curious", type: "title", name: "Meraklı Kâşif Unvanı", icon: "🔎", image: "assets/img/gift_magnifier.webp", price: 60, desc: "İsminin yanında 'Meraklı Kâşif' unvanı görünür.", titleText: "Meraklı Kâşif" },
    { id: "title_scientist", type: "title", name: "Genç Bilim İnsanı Unvanı", icon: "🔬", image: "assets/img/gift_microscope.webp", price: 110, desc: "Laboratuvar deneylerinin yıldızı olduğunu gösterir.", titleText: "Genç Bilim İnsanı" },
    { id: "title_genius", type: "title", name: "Sayılar ve Bilim Ustası", icon: "🧮", image: "assets/img/gift_abacus.webp", price: 140, desc: "İsminin yanında 'Bilim Ustası' unvanı görünür.", titleText: "Bilim Ustası" },
    { id: "title_polyglot", type: "title", name: "Dünya Gezgini & Dil Ustası", icon: "🌍", image: "assets/img/gift_globe.webp", price: 170, desc: "İngilizce ve Arapça ustaları için özel unvan.", titleText: "Dil Ustası" },
    { id: "title_legend", type: "title", name: "Akademi Şampiyonu", icon: "🏆", image: "assets/img/gift_trophy.webp", price: 220, desc: "En yüksek başarı onur unvanı!", titleText: "Akademi Şampiyonu" },
    { id: "crown_diamond", type: "title", name: "Elmas Taç (Efsanevi)", icon: "💎", image: "assets/img/gift_diamond_crown.webp", price: 900, titleText: "👑 Elmas Taç", value: "👑 Elmas Taç", tier: "legendary", desc: "Yalnızca azimli kahramanların ulaşabildiği en nadir unvan! Onur Panosu Efsanevi Kulübünde görünür." },

    // Temalar & Özel Hediyeler (Themes & Medallions)
    { id: "theme_space", type: "theme", name: "Galaksi Gece Teması", icon: "🪐", image: "assets/img/gift_galaxy_planet.webp", price: 90, desc: "Özel karanlık uzay laboratuvarı temasının kilidini açar.", themeKey: "space" },
    { id: "theme_nature", type: "title", name: "Doğa Kâşifi Madalyonu", icon: "🌿", image: "assets/img/gift_leaf_medal.webp", price: 75, desc: "Doğayı ve çevreyi koruyan kâşiflerin fahri unvanı.", titleText: "Doğa Koruyucusu" },
    { id: "title_compass", type: "title", name: "Altın Pusula Rehberi", icon: "🧭", image: "assets/img/gift_golden_compass.webp", price: 150, desc: "Her yönde doğru yolu bulan rehber unvanı.", titleText: "Altın Pusula" }
  ],

  // Haftalık Görevler (Öğrencileri düzenli çalışmaya ve sosyal öğrenmeye teşvik eder)
  WEEKLY_QUESTS: [
    { id: "q_section", icon: "📚", title: "Haftanın Kâşifi", desc: "Herhangi bir ders, alıştırma veya sınav bölümünü tamamla.", rewardCoins: 60, rewardXp: 80 },
    { id: "q_challenge", icon: "⚔️", title: "Sosyal Rakip", desc: "Bir arkadaşınla veya grubunla Meydan Okuma başlat.", rewardCoins: 80, rewardXp: 100 },
    { id: "q_streak3", icon: "🔥", title: "Azim Serisi", desc: "3 gün üst üste platforma giriş yap.", rewardCoins: 100, rewardXp: 120 }
  ]
};