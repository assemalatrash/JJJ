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
  VERSION: "3.5.0-JJJ-TR",

  // GitHub Deposu Ayarları (Kendi GitHub kullanıcı adınızı ve depo adınızı buraya yazın)
  GITHUB_OWNER: "KULLANICI_ADINIZ",
  GITHUB_REPO: "jjj-platform",
  GITHUB_BRANCH: "main",
  DATA_BASE_PATH: "data/",

  // Google Apps Script Web App URL'si (Code.gs dağıtımından aldığınız URL'yi buraya yapıştırın)
  // Boş bırakılırsa yerel tarayıcı kaydı (localStorage) ile çevrimdışı tam çalışır.
  API_URL: "",

  // Erişim Politikası (Şu an tüm öğrencilere açık ve ücretsiz; ileride "CODE" yapılarak erişim kodu zorunlu kılınabilir)
  ACCESS_MODE: "FREE", // "FREE" | "CODE"
  ACCESS_BANNER_TR: "Açık ve Ücretsiz Erişim — Tüm öğrenciler kendi hızında öğrenebilir!",

  // Aktif Sınıf Kapsamı (Yalnızca içeriği mevcut olan aktif sınıflar gösterilir)
  GRADES: [
    { id: "4", label: "4. Sınıf", level: "İlkokul (2026–2027 Güncel Müfredat)", icon: "🚀", badge: "8 Ders • 56 Ünite Aktif" }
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

  // Ödül Mağazası (Sanal Altın / Yıldız ile Alınan Fahri Ödüller — %100 Özgün)
  SHOP_ITEMS: [
    { id: "frame_gold", type: "frame", name: "Altın Zafer Çerçevesi", icon: "👑", price: 80, desc: "Avatarının etrafında parlayan altın halka.", style: "3px solid #f59e0b; box-shadow: 0 0 18px rgba(245,158,11,0.7);" },
    { id: "frame_neon", type: "frame", name: "Kozmik Neon Çerçeve", icon: "🌌", price: 120, desc: "Uzay laboratuvarı ışıltılı çerçeve.", style: "3px solid #38bdf8; box-shadow: 0 0 20px rgba(56,189,248,0.8);" },
    { id: "frame_emerald", type: "frame", name: "Zümrüt Kâşif Çerçevesi", icon: "💎", price: 150, desc: "Nadir zümrüt parıltılı çerçeve.", style: "3px solid #10b981; box-shadow: 0 0 20px rgba(16,185,129,0.8);" },
    { id: "title_curious", type: "title", name: "Meraklı Kâşif Unvanı", icon: "🔎", price: 60, desc: "İsminin yanında 'Meraklı Kâşif' unvanı görünür.", titleText: "Meraklı Kâşif" },
    { id: "title_genius", type: "title", name: "Sayılar ve Bilim Ustası", icon: "🏆", price: 140, desc: "İsminin yanında 'Bilim Ustası' unvanı görünür.", titleText: "Bilim Ustası" },
    { id: "title_legend", type: "title", name: "Akademi Şampiyonu", icon: "⚡", price: 220, desc: "En yüksek onur unvanı!", titleText: "Akademi Şampiyonu" },
    { id: "pet_comet", type: "companion", name: "Mini Kuyruklu Yıldız", icon: "☄️", price: 100, desc: "Derslerde sana eşlik eden şanslı yıldız.", badgeIcon: "☄️" },
    { id: "pet_dragon", type: "companion", name: "Bilgi Ejderhası", icon: "🐉", price: 180, desc: "Zor sorularda cesaret veren dost.", badgeIcon: "🐉" },
    { id: "theme_space", type: "theme", name: "Galaksi Gece Teması", icon: "🪐", price: 90, desc: "Özel karanlık uzay temasının kilidini açar.", themeKey: "space" }
,
    { id: "crown_diamond", name: "Elmas Taç (Efsanevi)", type: "title", price: 900, icon: "👑", titleText: "👑 Elmas Taç", value: "👑 Elmas Taç", tier: "legendary", desc: "Yalnızca azimli kahramanların ulaşabildiği en nadir unvan! Onur Panosu Efsanevi Kulübünde görünür." },
    { id: "frame_dragon", name: "Efsanevi Ejderha Çerçevesi", type: "frame", price: 1200, icon: "🐉", style: "box-shadow: 0 0 0 4px #f59e0b, 0 0 22px #a855f7;", value: "box-shadow: 0 0 0 4px #f59e0b, 0 0 22px #a855f7;", tier: "legendary", desc: "Mağazanın en prestijli efsanevi çerçevesi! Çalışkanlığınla kazan ve Onur Panosunda parla." }
  ],

  // Haftalık Görevler (Öğrencileri düzenli çalışmaya ve sosyal öğrenmeye teşvik eder)
  WEEKLY_QUESTS: [
    { id: "q_section", icon: "📚", title: "Haftanın Kâşifi", desc: "Herhangi bir ders, alıştırma veya sınav bölümünü tamamla.", rewardCoins: 60, rewardXp: 80 },
    { id: "q_challenge", icon: "⚔️", title: "Sosyal Rakip", desc: "Bir arkadaşınla veya grubunla Meydan Okuma başlat.", rewardCoins: 80, rewardXp: 100 },
    { id: "q_streak3", icon: "🔥", title: "Azim Serisi", desc: "3 gün üst üste platforma giriş yap.", rewardCoins: 100, rewardXp: 120 }
  ]
};