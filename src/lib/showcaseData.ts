import slideIndiaDigitalBazaar from '../assets/images/slide_india_digital_bazaar_1797949242417.jpg';
import slideExpressPickupAlert from '../assets/images/slide_express_pickup_alert_1797949241007.jpg';
import featOwnerPanelGrowth from '../assets/images/feat_owner_panel_growth_1797945831137.jpg';
import slideStudentPassVip from '../assets/images/slide_student_pass_vip_1797949240337.jpg';
import slide5gEmiStore from '../assets/images/slide_5g_emi_store_1797949243418.jpg';
import featVoiceAiExchange from '../assets/images/feat_voice_ai_exchange_1797945828550.jpg';
import slideQrPosterScan from '../assets/images/slide_qr_poster_scan_1797949242274.jpg';
import featRepair90min from '../assets/images/feat_repair_90min_1797945829522.jpg';
import featGoldenCardQr from '../assets/images/feat_golden_card_qr_1797945831227.jpg';
import laxmiHeroUpiPhone from '../assets/images/laxmi_hero_upi_phone_1797943643237.jpg';
import laxmiAiNexusDark from '../assets/images/laxmi_ai_nexus_dark_1797943064779.jpg';

export const AI_NEXUS_DARK_BG = laxmiAiNexusDark;

export const VERIFIED_DEMO_SHOP = {
  shopName: 'Laxmi Mobile Shop APK',
  shopNameHi: 'लक्ष्मी मोबाइल शॉप APK',
  tagline: 'Aapki Dukan, Aapka Naam',
  taglineHi: 'आपकी दुकान, आपका नाम',
  version: '2.0 (Demo APK + Play Store Clean AAB + Web Link + Offline-First)',
  versionShort: 'v2.0',
  location: 'All-India White-Label Edition (Custom Shop Branding)',
  locationHi: 'ऑल-इंडिया व्हाइट-लेबल एडिशन (आपकी दुकान का नाम व लोगो)',
  technicianName: 'Laxmi AI Dealer Support Desk',
  technicianNameHi: 'लक्ष्मी AI डीलर सपोर्ट डेस्क',
  contactNumber: 'Booking Form / WhatsApp',
  whatsappNumber: '',
  liveWebUrl: 'https://anmolawasthi054-arch.github.io/Anmol-Awasthi/',
  trialDays: 10,
};

export type SlideAudience = 'owner' | 'customer';

export interface MissionSlideItem {
  id: string;
  pillar: 'vision' | 'owner' | 'customer';
  badge: string;
  badgeHi: string;
  title: string;
  titleHi: string;
  desc: string;
  descHi: string;
  highlight: string;
  highlightHi: string;
}

export const MISSION_SLIDES: MissionSlideItem[] = [
  {
    id: 'india_digital_mission',
    pillar: 'vision',
    badge: 'Digital India',
    badgeHi: 'डिजिटल भारत',
    title: 'Ab India Ka Har Vyapari Banega Digital',
    titleHi: 'अब इंडिया का हर व्यापारी बनेगा डिजिटल',
    desc: 'Chhote se bada har business — apna Smart App aur AI Team.',
    descHi: 'छोटे से बड़ा हर व्यापार — अपना स्मार्ट ऐप और AI टीम।',
    highlight: 'All Sectors',
    highlightHi: 'हर सेक्टर',
  },
  {
    id: 'sell_to_shopkeeper',
    pillar: 'owner',
    badge: 'Dukandar Growth',
    badgeHi: 'दुकानदार ग्रोथ',
    title: 'Laxmi Mobile Shop APK · 10-Day Free Trial',
    titleHi: 'लक्ष्मी मोबाइल शॉप APK · 10-दिन फ्री ट्रायल',
    desc: 'PIN Panel · QR Ads · 0% EMI se bikri badhao.',
    descHi: 'PIN पैनल · QR प्रचार · 0% EMI से बिक्री बढ़ाएं।',
    highlight: '3x Sales',
    highlightHi: '3x बिक्री',
  },
  {
    id: 'benefit_for_customer',
    pillar: 'customer',
    badge: 'Customer Fayda',
    badgeHi: 'ग्राहक फायदा',
    title: '90-Min Repair · Voice AI · 20% Student Off',
    titleHi: '90 मिनट रिपेयर · Voice AI · 20% छात्र छूट',
    desc: 'Sahi rate, live exchange aur seedha bharosa.',
    descHi: 'साफ दाम, लाइव एक्सचेंज और पक्का भरोसा।',
    highlight: 'Zero Fraud',
    highlightHi: 'पक्का भरोसा',
  },
];

export interface FeatureSlideItem {
  id: string;
  audience: SlideAudience;
  image: string;
  imageAlt: string;
  badge: string;
  badgeHi: string;
  title: string;
  titleHi: string;
  problem: string;
  problemHi: string;
  solution: string;
  solutionHi: string;
  growth: string;
  growthHi: string;
  metric: string;
  metricHi: string;
  kbClass: 'animate-ken-burns-a' | 'animate-ken-burns-b';
}

export const APP_FEATURE_SLIDES: FeatureSlideItem[] = [
  {
    id: 'india_digital_bazaar',
    audience: 'owner',
    image: slideIndiaDigitalBazaar,
    imageAlt: 'Modern Indian retail market with smiling shop owners using glowing smartphones',
    badge: 'India Digital',
    badgeHi: 'डिजिटल भारत',
    title: 'Har Vyapari Ab Hoga Digital',
    titleHi: 'हर व्यापारी अब होगा डिजिटल',
    problem: 'Offline dukan peeche',
    problemHi: 'ऑफलाइन दुकान पीछे',
    solution: 'Apna Smart App + AI',
    solutionHi: 'अपना स्मार्ट ऐप + AI',
    growth: 'Har bazaar me grow',
    growthHi: 'हर बाज़ार में ग्रोथ',
    metric: '10 Slides',
    metricHi: '10 स्लाइड्स',
    kbClass: 'animate-ken-burns-a',
  },
  {
    id: 'customer_express_pickup',
    audience: 'customer',
    image: slideExpressPickupAlert,
    imageAlt: 'Smiling technician handing repaired smartphone to happy customer',
    badge: 'Fast Pickup',
    badgeHi: 'तुरंत पिकअप',
    title: '90-Min Express Repair',
    titleHi: '90 मिनट एक्सप्रेस रिपेयर',
    problem: 'Lamba repair wait',
    problemHi: 'लंबा इंतज़ार',
    solution: 'Live Pickup Alert',
    solutionHi: 'लाइव पिकअप अलर्ट',
    growth: '90 min me phone ready',
    growthHi: '90 मिनट में तैयार',
    metric: '90 Min',
    metricHi: '90 मिनट',
    kbClass: 'animate-ken-burns-b',
  },
  {
    id: 'owner_panel_growth',
    audience: 'owner',
    image: featOwnerPanelGrowth,
    imageAlt: 'Shop owner tracking business growth on tablet',
    badge: 'Owner Panel',
    badgeHi: 'ओनर पैनल',
    title: 'Register Tension Khatam',
    titleHi: 'रजिस्टर टेंशन खत्म',
    problem: 'Hisab bhool jana',
    problemHi: 'हिसाब भूल जाना',
    solution: '7-Tab PIN Panel',
    solutionHi: '7-टैब PIN पैनल',
    growth: 'AI audit + Sheet sync',
    growthHi: 'AI ऑडिट + Sheet सिंक',
    metric: '7 Tabs',
    metricHi: '7 टैब्स',
    kbClass: 'animate-ken-burns-a',
  },
  {
    id: 'customer_student_vip',
    audience: 'customer',
    image: slideStudentPassVip,
    imageAlt: 'Happy college students unboxing earbuds and smartphone in modern store',
    badge: 'Student Club',
    badgeHi: 'छात्र क्लब',
    title: 'Students Ko 20% Chhoot',
    titleHi: 'छात्रों को 20% छूट',
    problem: 'Online chhoot nahi',
    problemHi: 'कोई लोकल छूट नहीं',
    solution: 'AI ID Verification',
    solutionHi: 'AI ID कार्ड जांच',
    growth: '20% VIP Discount',
    growthHi: '20% VIP छूट पास',
    metric: '20% Off',
    metricHi: '20% छूट',
    kbClass: 'animate-ken-burns-b',
  },
  {
    id: 'owner_5g_emi_store',
    audience: 'owner',
    image: slide5gEmiStore,
    imageAlt: 'Luxury showcase of 5G smartphones, smartwatches, earbuds and chargers',
    badge: '0% EMI Store',
    badgeHi: '0% EMI स्टोर',
    title: 'Badi Bikri · 0% EMI',
    titleHi: 'बड़ी बिक्री · 0% EMI',
    problem: 'Mehenga phone rukta',
    problemHi: 'महंगा फोन रुकता',
    solution: '7-Category Store',
    solutionHi: '7-कैटेगरी स्टोर',
    growth: 'Zyada 5G sales',
    growthHi: 'ज़्यादा 5G बिक्री',
    metric: '0% EMI',
    metricHi: '0% EMI',
    kbClass: 'animate-ken-burns-a',
  },
  {
    id: 'customer_voice_exchange',
    audience: 'customer',
    image: featVoiceAiExchange,
    imageAlt: 'Customer speaking to Hindi Voice AI assistant on smartphone',
    badge: 'Voice AI',
    badgeHi: 'Voice AI',
    title: 'Bolkar Sahi Rate Pao',
    titleHi: 'बोलकर सही दाम पाओ',
    problem: 'Mushkil English apps',
    problemHi: 'कठिन अंग्रेज़ी ऐप',
    solution: 'Hindi Mic + Photo AI',
    solutionHi: 'माइक + फोटो AI',
    growth: 'Live Exchange Bonus',
    growthHi: 'लाइव एक्सचेंज बोनस',
    metric: 'Voice AI',
    metricHi: 'Voice AI',
    kbClass: 'animate-ken-burns-b',
  },
  {
    id: 'owner_qr_scan_ads',
    audience: 'owner',
    image: slideQrPosterScan,
    imageAlt: 'Customer scanning golden QR standee at retail counter',
    badge: 'QR Poster',
    badgeHi: 'QR पोस्टर',
    title: 'Ek Scan · Free Prachar',
    titleHi: 'एक स्कैन · फ्री प्रचार',
    problem: 'Ad kharcha zyada',
    problemHi: 'प्रचार खर्च ज़्यादा',
    solution: 'ZXing QR Poster',
    solutionHi: 'असली QR पोस्टर',
    growth: 'WhatsApp share growth',
    growthHi: 'WhatsApp से प्रचार',
    metric: 'Free Ads',
    metricHi: 'फ्री प्रचार',
    kbClass: 'animate-ken-burns-a',
  },
  {
    id: 'customer_repair_parts',
    audience: 'customer',
    image: featRepair90min,
    imageAlt: 'Technician repairing smartphone with genuine spare parts',
    badge: 'Genuine Parts',
    badgeHi: 'असली पार्ट्स',
    title: '18 Brands · Saaf Rate',
    titleHi: '18 ब्रांड्स · साफ दाम',
    problem: 'Naqli parts ka darr',
    problemHi: 'नकली पार्ट्स का डर',
    solution: '15 Genuine Parts',
    solutionHi: '15 असली पार्ट्स',
    growth: 'Hathohath check trust',
    growthHi: 'हाथोहाथ परख भरोसा',
    metric: '18 Brands',
    metricHi: '18 ब्रांड्स',
    kbClass: 'animate-ken-burns-b',
  },
  {
    id: 'owner_golden_card',
    audience: 'owner',
    image: featGoldenCardQr,
    imageAlt: 'Golden digital loyalty card with QR code and scratch rewards',
    badge: 'Golden Card',
    badgeHi: 'गोल्डन कार्ड',
    title: 'Pakke Repeat Grahak',
    titleHi: 'पक्के रिपीट ग्राहक',
    problem: 'Customer bhool jata',
    problemHi: 'ग्राहक भूल जाता',
    solution: 'QR Scratch Reward',
    solutionHi: 'QR स्क्रैच इनाम',
    growth: '3x repeat bikri',
    growthHi: '3x रिपीट बिक्री',
    metric: '3x Repeat',
    metricHi: '3x रिपीट',
    kbClass: 'animate-ken-burns-a',
  },
  {
    id: 'customer_safe_upi',
    audience: 'customer',
    image: laxmiHeroUpiPhone,
    imageAlt: 'Customer completing secure digital UPI payment at retail counter',
    badge: 'Safe Booking',
    badgeHi: 'सुरक्षित बुकिंग',
    title: 'Bot Nahi · Seedha Bharosa',
    titleHi: 'बॉट नहीं · सीधा भरोसा',
    problem: 'Fake online order',
    problemHi: 'ऑनलाइन धोखा डर',
    solution: '1-Tap Call / WhatsApp',
    solutionHi: 'सीधी Call / WhatsApp',
    growth: 'Safe UPI & real shop',
    growthHi: 'सुरक्षित UPI और दुकान',
    metric: '100% Trust',
    metricHi: 'पक्का भरोसा',
    kbClass: 'animate-ken-burns-b',
  },
];

// Slide Group 1: Poore Page & Hamare App Ki Khubiyaan (Top Hero)
export const APP_OVERVIEW_SLIDES: FeatureSlideItem[] = [
  APP_FEATURE_SLIDES[0], // India Digital Bazaar
  APP_FEATURE_SLIDES[2], // SmartDukan Pro 7-Tab Owner Panel
  APP_FEATURE_SLIDES[4], // 7-Category 0% EMI Store
  APP_FEATURE_SLIDES[9], // Safe Direct Support & Offline-First
];

// Slide Group 2: Dukandar / Client Ki Samasya Ka Samadhan & Business Growth
export const OWNER_BENEFIT_SLIDES: FeatureSlideItem[] = [
  APP_FEATURE_SLIDES[2], // Register Tension Khatam
  APP_FEATURE_SLIDES[6], // Ek Scan Free Prachar
  APP_FEATURE_SLIDES[4], // Badi Bikri 0% EMI
  APP_FEATURE_SLIDES[8], // Pakke Repeat Grahak
];

// Slide Group 3: Dukandar Se Customer Ke Fayde
export const CUSTOMER_BENEFIT_SLIDES: FeatureSlideItem[] = [
  APP_FEATURE_SLIDES[1], // 90-Min Express Repair & Pickup
  APP_FEATURE_SLIDES[3], // Students Ko 20% Chhoot
  APP_FEATURE_SLIDES[5], // Bolkar Sahi Rate Voice AI + Exchange
  APP_FEATURE_SLIDES[7], // 18 Brands Genuine Parts
];

export const VERIFIED_CUSTOMER_FEATURES = [
  { num: '01', title: 'OTP Login & Hindi Voice Welcome', titleHi: 'सुरक्षित OTP लॉगिन व स्वागत आवाज़', desc: '10-digit mobile OTP (Webhook/API), Student/Customer type, offline-first splash & Call/WhatsApp.', descHi: '10 अंकों का मोबाइल OTP (SMS Webhook), छात्र/ग्राहक विकल्प, ऑफलाइन सपोर्ट और कॉल/WhatsApp बटन।' },
  { num: '02', title: 'Smart Highlight Banners', titleHi: 'होम पेज और स्मार्ट हाईलाइट बैनर', desc: '0% No-Cost EMI banner, Fast Pickup Alert, 90-min Express Repair badge & live repair slideshow.', descHi: '0% ब्याज Finance बैनर, Fast Pickup Alert, 90 मिनट रिपेयर बैज और लाइव बैकग्राउंड स्लाइडशो।' },
  { num: '03', title: 'Branded Electronics Store', titleHi: 'ब्रांडेड इलेक्ट्रॉनिक्स स्टोर (7 कैटेगरी)', desc: 'Earbuds, Smartwatches, 5G Phones, Powerbanks, Gaming Controllers, Fast Chargers & 1-tap booking.', descHi: 'ईयरबड्स, स्मार्टवॉच, 5G फोन, पावरबैंक, गेमिंग कंट्रोलर, तेज़ चार्जर और 1-टैप बुकिंग।' },
  { num: '04', title: '4-Step Repair Booking', titleHi: '4-स्टेप स्मार्ट मोबाइल रिपेयर बुकिंग', desc: '18 brands + custom model, 15 genuine spare parts with price/labor/stock, photo upload & WhatsApp.', descHi: '18 ब्रांड्स, 15 असली स्पेयर पार्ट्स के साफ दाम व लेबर चार्ज, टूटे फोन की फोटो और WhatsApp बुकिंग।' },
  { num: '05', title: 'Live AI Exchange Rate', titleHi: 'पुराना फोन बदलें — Live AI Exchange', desc: 'Instant exchange price + upgrade bonus estimate based on brand, age, bill & phone condition.', descHi: 'ब्रांड, उम्र, बिल और दिक्कत भरने पर AI तुरंत अनुमानित एक्सचेंज दाम और अपग्रेड बोनस बताता है।' },
  { num: '06', title: 'Student Pass Club (20% Off)', titleHi: 'छात्र क्लब — Student Pass (20% छूट)', desc: 'AI checks College/School ID, Admit Card or Fee Receipt and sends to Owner Student Folder.', descHi: 'AI द्वारा स्कूल/कॉलेज ID कार्ड जांच और Owner Dashboard के छात्र फ़ोल्डर में 1-टैप मंजूरी।' },
  { num: '07', title: 'Live AI Assistant (Voice+Photo)', titleHi: 'Live AI असिस्टेंट (Voice + Photo + Chat)', desc: 'Yellow mic Hindi/Hinglish speech-to-text, photo scanner, spoken TTS reply & keyless App Check.', descHi: 'पीला माइक (बोलकर पूछें), फोटो स्कैनर, बोलकर जवाब (TTS) और सुरक्षित WhatsApp AI हेल्प।' },
  { num: '08', title: 'Golden Digital Card & Scratch', titleHi: 'गोल्डन डिजिटल कार्ड (QR + Scratch)', desc: 'Interactive scratch-to-reveal reward card on completed orders, shareable as image on WhatsApp.', descHi: 'काम पूरा होने पर QR व उंगली से खुरचकर इनाम वाला चमकदार कार्ड, WhatsApp इमेज शेयर के साथ।' },
  { num: '09', title: 'Video Proof & Social Links', titleHi: 'वीडियो प्रूफ व सोशल मीडिया पेज', desc: 'Real repair proof videos with play/pause + voice, Instagram, Facebook, YouTube & Google Maps.', descHi: 'दुकान के असली रिपेयरिंग वीडियो प्रूफ और Instagram, Facebook, YouTube व Maps लिंक।' },
  { num: '10', title: 'My Account & VIP Profile', titleHi: 'ग्राहक प्रोफाइल (VIP व Live Tracking)', desc: 'Profile photo, VIP badge, unique Customer ID, saved Golden Cards & live Pickup Alert tracking.', descHi: 'प्रोफाइल फोटो, VIP बैज, यूनिक ID, सेव्ड गोल्डन कार्ड्स और बुकिंग की लाइव Pickup स्थिति।' },
  { num: '11', title: 'ZXing Scannable QR Poster', titleHi: 'असली स्कैन होने वाला QR Poster', desc: 'Real PNG QR code, copy link, WhatsApp share & printable 760×1040 shop poster (Play Store ready).', descHi: 'कैमरे से स्कैन होने वाला QR कोड और 760×1040 प्रिंट करने लायक दुकान पोस्टर।' },
];

export const VERIFIED_OWNER_TABS = [
  { num: '01', title: 'Bookings Tab', titleHi: 'बुकिंग्स टैब', desc: 'View all repair & store bookings, update status, WhatsApp & 1-click clear test data.', descHi: 'सभी रिपेयर व स्टोर बुकिंग देखें, स्थिति बदलें और सीधे WhatsApp भेजें।' },
  { num: '02', title: 'Digital ID Tab', titleHi: 'डिजिटल ID टैब', desc: 'Create Golden Digital Cards, view history & share card images on WhatsApp.', descHi: 'ग्राहकों के गोल्डन डिजिटल कार्ड बनाएं, रिकॉर्ड देखें और WhatsApp शेयर करें।' },
  { num: '03', title: 'Student Folder Tab', titleHi: 'छात्र फ़ोल्डर टैब', desc: 'Inspect AI-checked student ID photos and approve 20% pass in 1 tap.', descHi: 'छात्रों के ID कार्ड की फोटो देखें और 1-टैप में छूट पास Approve करें।' },
  { num: '04', title: 'Secret PDF Book Locker', titleHi: 'गुप्त PDF बुक लॉकर (PIN)', desc: 'Lock vital bills/records/PDFs behind Owner PIN + upload to Google Drive.', descHi: 'दुकान के जरूरी बिल/PDF लॉकर में सुरक्षित रखें व Google Drive पर सेव करें।' },
  { num: '05', title: 'Hisab-Kitab & AI Audit', titleHi: 'हिसाब-किताब व AI Audit', desc: 'Daily income/expense ledger with AI profit-growth audit and suggestions.', descHi: 'रोज़ की कमाई-खर्च जोड़ें और AI से पूरे हिसाब की जांच व मुनाफा सलाह पाएं।' },
  { num: '06', title: 'Store, Parts & Video Control', titleHi: 'सामान, पार्ट्स, वीडियो कंट्रोल', desc: 'Edit prices/stock, spare parts labor, upload repair videos & student offers.', descHi: 'प्रोडक्ट दाम/स्टॉक, स्पेयर पार्ट्स, रिपेयर वीडियो और ऑफर्स तुरंत अपडेट करें।' },
  { num: '07', title: 'Settings & Sheet Auto-Sync', titleHi: 'सेटिंग्स व Google Sheet बैकअप', desc: 'Owner PIN, OTP webhook, social links, Google Drive & Master Sheet CSV backup.', descHi: 'PIN, OTP Webhook, सोशल लिंक और 1-क्लिक Google Drive व Sheet ऑटो-सिंक।' },
];

export const ECOMMERCE_COMPARISON = [
  { topic: 'Product Check', topicHi: 'सामान की जांच', other: 'Photo only — risk of fake/damaged parcel', otherHi: 'फोटो देखकर डर — नकली या टूटा पार्सल', ours: 'Hands-on inspection & trust at real shop counter', oursHi: 'दुकान पर हाथोहाथ परखकर असली सामान का भरोसा' },
  { topic: 'Delivery / Wait', topicHi: 'डिलीवरी / इंतज़ार', other: 'Days of waiting & return hassle', otherHi: 'कई दिनों का इंतज़ार और रिटर्न झंझट', ours: '90-min Express Repair & fast Pickup Alert', oursHi: '90 मिनट में Express Repair और तुरंत Pickup' },
  { topic: 'Repair Service', topicHi: 'रिपेयरिंग सुविधा', other: 'No trusted local repair booking', otherHi: 'लोकल रिपेयरिंग बुकिंग नहीं मिलती', ours: '18 brands & 15 parts with clear price + labor', oursHi: '18 ब्रांड्स व 15 पार्ट्स के साफ दाम + लेबर चार्ज' },
  { topic: 'Old Phone Exchange', topicHi: 'पुराना फोन एक्सचेंज', other: 'Low rate & strict conditions', otherHi: 'कम कीमत और सख्त शर्तें', ours: 'Live AI Exchange Rate + shop upgrade bonus', oursHi: 'Live AI Exchange Rate और अतिरिक्त अपग्रेड बोनस' },
  { topic: 'Students', topicHi: 'छात्रों के लिए', other: 'No special local student benefit', otherHi: 'खास स्थानीय छूट नहीं', ours: 'Verified ID check → up to 20% Student Pass', oursHi: 'असली ID जांचकर 20% तक Student Discount' },
  { topic: 'Finance / EMI', topicHi: 'Finance / EMI', other: 'Credit card & complex rules', otherHi: 'क्रेडिट कार्ड व कठिन नियम', ours: 'Direct 0% No-Cost EMI assistance at counter', oursHi: 'दुकान स्तर पर सीधी 0% ब्याज EMI मदद' },
  { topic: 'Trust & Contact', topicHi: 'भरोसा और संपर्क', other: 'Automated bot / slow ticket queue', otherHi: 'मशीन / चैटबॉट सपोर्ट', ours: 'Direct Call/WhatsApp to your own shop team (no bots)', oursHi: 'सीधे आपकी अपनी दुकान के टेक्नीशियन से Call/WhatsApp संपर्क' },
  { topic: 'Rewards', topicHi: 'ग्राहक इनाम', other: 'Limited points during big sales only', otherHi: 'सिर्फ बड़े ऑफर में पॉइंट्स', ours: 'Golden Digital Card + QR + Scratch Reward every order', oursHi: 'हर काम पर QR व Scratch Reward वाला गोल्डन कार्ड' },
  { topic: 'Language', topicHi: 'भाषा व उपयोग', other: 'Complex English-only menus', otherHi: 'कठिन अंग्रेज़ी', ours: 'Simple Hindi/Hinglish + speaking Voice AI', oursHi: 'आसान बोलचाल की हिंदी-अंग्रेज़ी और Voice AI' },
];
