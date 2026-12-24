import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutGrid,
  Play,
  Pause,
  ShieldCheck,
  Smartphone,
  Palette,
  Tag,
  Sparkles,
  Lock,
  MessageCircle,
  CheckCircle2,
  ArrowRight,
  Cpu,
  Search,
  UserPlus,
  Gauge,
  Megaphone,
  Film,
  Handshake,
  Download,
  ClipboardCheck,
  Clock,
  CreditCard,
  LifeBuoy,
  Database,
  BarChart3,
  KeyRound,
  X,
  Menu,
  ExternalLink,
  Phone,
  MapPin,
  Shield,
  ChevronLeft,
  ChevronRight,
  Store,
  Users,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react';
import { LanguageSwitcher, useLanguage } from '../lib/i18n';
import { buildWhatsAppShareUrl } from '../lib/utils';
import { LaxmiEmblem, SafetyStatusStrip } from './ui/LaxmiEmblem';
import { TricolorRibbon, FontSizeControls, TrustStandardsStrip } from './ui/OfficialTrustBar';
import { GlobalMissionSlideBar } from './GlobalMissionSlideBar';
import { ThemedSlideStrip } from './ThemedSlideStrip';
import { useCinema } from './CinemaBackdrop3D';
import {
  APP_OVERVIEW_SLIDES,
  OWNER_BENEFIT_SLIDES,
  CUSTOMER_BENEFIT_SLIDES,
  VERIFIED_DEMO_SHOP,
  VERIFIED_CUSTOMER_FEATURES,
  VERIFIED_OWNER_TABS,
  ECOMMERCE_COMPARISON,
} from '../lib/showcaseData';
import { inputClass } from './ui/Shared';
import { shouldMountSlide, useSwipeSlide } from '../lib/useSwipeSlide';
import type { BookingRequestType, PublicStoreConfig } from '../types';

interface PublicShowcasePageProps {
  onOpenAdminLogin: () => void;
}

const APP_FEATURES = [
  {
    icon: Clock,
    title: '10-Day Free Trial',
    titleHi: '10 दिन का फ्री ट्रायल',
    desc: 'Shop owners test the ready Android APK risk-free. After 10 days the app locks automatically until renewal.',
    descHi: 'दुकानदार तैयार Android APK को 10 दिन फ्री चलाकर देखें। ट्रायल खत्म होने पर ऐप अस्थायी रूप से लॉक होता है।',
  },
  {
    icon: Smartphone,
    title: 'Apni Dukaan Ka Branding',
    titleHi: 'अपनी दुकान की ब्रांडिंग',
    desc: 'Every shopkeeper sets their own Shop Name, Logo, Owner Number, and secure Owner PIN inside the app.',
    descHi: 'हर दुकानदार खुद अपनी दुकान का नाम, लोगो, ओनर नंबर और सुरक्षित PIN सेट कर सकता है।',
  },
  {
    icon: Palette,
    title: '8–10 Ready Themes',
    titleHi: '8–10 शानदार थीम्स',
    desc: 'Choose from 8–10 clean themes to match your showroom look and customer experience.',
    descHi: 'अपनी दुकान की पहचान के अनुसार 8–10 सुंदर थीम्स में से आसानी से चुनाव करें।',
  },
  {
    icon: Tag,
    title: 'Offers & Shop Info',
    titleHi: 'ऑफर्स और जरूरी जानकारी',
    desc: 'Update daily festival offers, discounts, timings, and key shop details anytime.',
    descHi: 'अपने त्योहार ऑफर्स, छूट और दुकान की सभी जरूरी जानकारियां कभी भी अपडेट करें।',
  },
  {
    icon: Sparkles,
    title: 'Shop-Wise AI Assistant',
    titleHi: 'दुकान के अनुसार AI असिस्टेंट',
    desc: 'Built-in AI assistant works specifically around each shopkeeper’s setup and customer needs.',
    descHi: 'AI असिस्टेंट सीधे दुकानदार की दुकान और ग्राहकों की जरूरतों के अनुसार मदद करता है।',
  },
  {
    icon: Lock,
    title: 'UPI & WhatsApp Renewal',
    titleHi: 'UPI और WhatsApp रिन्यूअल',
    desc: 'Select a plan, pay via UPI, and confirm manually on WhatsApp for safe, transparent renewal.',
    descHi: 'प्लान चुनें, UPI पेमेंट करें और WhatsApp कन्फर्मेशन से सुरक्षित रिन्यूअल कराएं।',
  },
];

const DEPARTMENTS = [
  { num: '01', icon: Cpu, phase: 'P1', name: 'AI Central Manager', nameHi: 'AI सेंट्रल मैनेजर', desc: 'Monitors all agents, prioritizes leads, logs costs, and holds approvals.', descHi: 'सभी एजेंट्स की निगरानी, प्राथमिकता, लागत और अनुमोदन नियंत्रण।' },
  { num: '02', icon: Search, phase: 'P2', name: 'Market Research', nameHi: 'मार्केट रिसर्च सिस्टम', desc: 'City/area discovery of mobile retail & repair shops from public sources.', descHi: 'शहर/क्षेत्र के अनुसार सार्वजनिक स्रोतों से मोबाइल दुकानों की खोज।' },
  { num: '03', icon: UserPlus, phase: 'P1', name: 'Lead Generation', nameHi: 'लीड जनरेशन सिस्टम', desc: 'Structured CRM records, duplicate detection, CSV import & consent tracking.', descHi: 'डुप्लीकेट रोकथाम, CSV इम्पोर्ट और सहमति रिकॉर्ड के साथ लीड्स।' },
  { num: '04', icon: Gauge, phase: 'P1', name: 'Lead Scoring', nameHi: 'लीड स्कोरिंग सिस्टम', desc: 'Scores high-intent selling + repairing shops for faster conversions.', descHi: 'बिक्री और रिपेयरिंग के आधार पर दुकानों की प्राथमिकता स्कोरिंग।' },
  { num: '05', icon: Megaphone, phase: 'P1', name: 'Marketing Dept', nameHi: 'मार्केटिंग विभाग', desc: 'Ad copy, Facebook posts, WhatsApp promos, festival campaigns & headlines.', descHi: 'विज्ञापन संदेश, फेसबुक पोस्ट, व्हाट्सएप प्रचार और त्योहार ऑफर्स।' },
  { num: '06', icon: Film, phase: 'P1', name: 'Reels & Creative Studio', nameHi: 'रील्स और क्रिएटिव स्टूडियो', desc: 'Reel hooks, scene-by-scene scripts, voiceovers, captions & hashtags.', descHi: 'रील आइडिया, स्क्रिप्ट, वॉयसओवर, कैप्शन और हैशटैग प्लान।' },
  { num: '07', icon: Handshake, phase: 'P1', name: 'Sales Department', nameHi: 'सेल्स विभाग', desc: 'Verified Q&A replies, objection handling, demo pitches & follow-ups.', descHi: 'सत्यापित सवाल-जवाब, ग्राहक आपत्ति समाधान और फॉलो-अप।' },
  { num: '08', icon: Download, phase: 'P1', name: 'Demo APK Distribution', nameHi: 'डेमो APK वितरण', desc: 'Version tracking, HTTPS demo links, install guide & sharing logs.', descHi: 'APK वर्जन, डाउनलोड लिंक, इंस्टॉल गाइड और शेयरिंग रिकॉर्ड।' },
  { num: '09', icon: ClipboardCheck, phase: 'P2', name: 'Customer Onboarding', nameHi: 'ग्राहक ऑनबोर्डिंग', desc: 'Tracks Name, Logo, PIN, Theme, Offers & AI setup completion.', descHi: 'नाम, लोगो, PIN, थीम, ऑफर्स और AI सेटअप प्रगति ट्रैकिंग।' },
  { num: '10', icon: Clock, phase: 'P1', name: '10-Day Free Trial', nameHi: '10-दिन फ्री ट्रायल प्रबंधन', desc: 'Monitors active, expiring (<=2d), expired & converted trials.', descHi: 'एक्टिव, जल्द समाप्त होने वाले और एक्सपायर्ड ट्रायल की निगरानी।' },
  { num: '11', icon: CreditCard, phase: 'P1', name: 'Subscription & UPI', nameHi: 'सब्सक्रिप्शन और पेमेंट', desc: 'Manual UTR verification, printable receipts & renewal reminders.', descHi: 'मैनुअल UTR जांच, प्रिंटेबल रसीद और रिन्यूअल रिमाइंडर।' },
  { num: '12', icon: LifeBuoy, phase: 'P2', name: 'AI Customer Support', nameHi: 'AI कस्टमर सपोर्ट', desc: 'Install, PIN, theme, logo, billing & app usage ticket desk.', descHi: 'इंस्टॉल, PIN, थीम, लोगो और बिलिंग सहायता टिकट सिस्टम।' },
  { num: '13', icon: Database, phase: 'P1', name: 'CRM & Lifecycle', nameHi: 'ग्राहक संबंध प्रबंधन (CRM)', desc: 'Complete history of demos, trials, payments, support & renewals.', descHi: 'डेमो, ट्रायल, भुगतान, सपोर्ट और रिन्यूअल का पूरा इतिहास।' },
  { num: '14', icon: BarChart3, phase: 'P2', name: 'Business Analytics', nameHi: 'बिजनेस एनालिटिक्स', desc: 'Real funnel metrics, source reports & verified revenue charts.', descHi: 'असली सेल्स फ़नल, सोर्स रिपोर्ट और सत्यापित आय चार्ट।' },
  { num: '15', icon: KeyRound, phase: 'P1', name: 'Admin & Security', nameHi: 'एडमिन कंट्रोल और सुरक्षा', desc: 'Google auth, role access, approval gates & audit logs.', descHi: 'सुरक्षित लॉगिन, टीम एक्सेस, मंजूरी गेट और ऑडिट लॉग्स।' },
];

const AGENT_CAPACITY = [
  { group: 'Central Management', groupHi: 'सेंट्रल मैनेजमेंट', count: 1 },
  { group: 'Market Research', groupHi: 'मार्केट रिसर्च', count: 3 },
  { group: 'Lead Management', groupHi: 'लीड मैनेजमेंट', count: 3 },
  { group: 'Marketing & Creative', groupHi: 'मार्केटिंग और क्रिएटिव', count: 5 },
  { group: 'Sales', groupHi: 'सेल्स', count: 4 },
  { group: 'Demo & Onboarding', groupHi: 'डेमो और ऑनबोर्डिंग', count: 2 },
  { group: 'Trial & Subscription', groupHi: 'ट्रायल और सब्सक्रिप्शन', count: 2 },
  { group: 'Customer Support', groupHi: 'कस्टमर सपोर्ट', count: 3 },
  { group: 'Analytics', groupHi: 'एनालिटिक्स', count: 2 },
];

interface BookingFormProps {
  defaultType?: BookingRequestType;
  storeConfig: PublicStoreConfig;
  onSuccessClose?: () => void;
}

function BookingForm({ defaultType = 'free_trial_demo', storeConfig, onSuccessClose }: BookingFormProps) {
  const { lang, t } = useLanguage();
  const [requestType, setRequestType] = useState<BookingRequestType>(defaultType);
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [mobileSellingAvailable, setMobileSellingAvailable] = useState(true);
  const [repairingAvailable, setRepairingAvailable] = useState(true);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    bookingId: string;
    shopName: string;
    contactNumber: string;
    requestType: BookingRequestType;
  } | null>(null);

  useEffect(() => {
    setRequestType(defaultType);
  }, [defaultType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const resp = await fetch('/api/public/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopName,
          ownerName,
          contactNumber,
          city,
          area,
          shopCategory:
            mobileSellingAvailable && repairingAvailable
              ? 'Mobile Sale & Repair'
              : repairingAvailable
                ? 'Mobile Repairing'
                : 'Mobile Retail',
          mobileSellingAvailable,
          repairingAvailable,
          requestType,
          selectedPlanLabel:
            requestType === 'free_trial_demo'
              ? `${storeConfig.trialDays}-Day Free Trial`
              : requestType === 'buy_subscription'
                ? storeConfig.pricingDisplayNote || 'Subscription Plan Inquiry'
                : 'Callback Request',
          notes,
        }),
      });
      const json = (await resp.json()) as { bookingId?: string; error?: string };
      if (!resp.ok || !json.bookingId) {
        throw new Error(json.error || t('Booking save nahi ho payi.', 'बुकिंग सेव नहीं हो पाई।'));
      }
      setConfirmation({
        bookingId: json.bookingId,
        shopName: shopName.trim(),
        contactNumber: contactNumber.trim(),
        requestType,
      });
      setShopName('');
      setOwnerName('');
      setContactNumber('');
      setCity('');
      setArea('');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Booking submit fail hui.', 'बुकिंग भेजने में समस्या आई।'));
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    const reqLabel =
      confirmation.requestType === 'buy_subscription'
        ? t('Subscription Buy Request', 'सब्सक्रिप्शन खरीद अनुरोध')
        : confirmation.requestType === 'callback'
          ? t('Callback Request', 'कॉल बैक अनुरोध')
          : t('10-Day Free Demo APK', '10-दिन फ्री डेमो APK');

    const waText =
      lang === 'hindi'
        ? `नमस्ते ${VERIFIED_DEMO_SHOP.technicianNameHi}, मैंने ${VERIFIED_DEMO_SHOP.shopNameHi} v2.0 ऐप बुक किया है।\nबुकिंग ID: ${confirmation.bookingId}\nदुकान: ${confirmation.shopName}\nअनुरोध: ${reqLabel}\nमोबाइल: ${confirmation.contactNumber}`
        : `Namaste ${VERIFIED_DEMO_SHOP.technicianName}, maine ${VERIFIED_DEMO_SHOP.shopName} v2.0 App book kiya hai.\nBooking ID: ${confirmation.bookingId}\nShop: ${confirmation.shopName}\nRequest: ${reqLabel}\nMobile: ${confirmation.contactNumber}`;

    const waUrl = storeConfig.bookingWhatsappNumber
      ? buildWhatsAppShareUrl(storeConfig.bookingWhatsappNumber, waText)
      : null;

    return (
      <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-6 space-y-4 text-center">
        <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6 text-emerald-400" />
        </div>
        <div>
          <h4 className="font-display text-xl font-semibold text-white">
            {t('Booking Request Mil Gayi!', 'बुकिंग अनुरोध मिल गया!')}
          </h4>
          <p className="mt-1 text-sm text-slate-300">
            {t(
              'Hamari team jaldi hi aapko Demo APK link aur payment details share karegi.',
              'हमारी टीम जल्द ही आपको डेमो APK लिंक और पेमेंट जानकारी साझा करेगी।'
            )}
          </p>
        </div>
        <div className="inline-block px-4 py-2 rounded-lg bg-obsidian border border-gold-500/40">
          <div className="text-[11px] text-slate-400">{t('Booking Reference ID', 'बुकिंग संदर्भ ID')}</div>
          <div className="font-mono text-lg font-semibold text-gold-300 tracking-wide">
            {confirmation.bookingId}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t('WhatsApp Par Confirm Karein', 'WhatsApp पर कन्फर्म करें')}</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              setConfirmation(null);
              if (onSuccessClose) onSuccessClose();
            }}
            className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-navy-800 cursor-pointer"
          >
            {onSuccessClose ? t('Band Karein', 'बंद करें') : t('Ek Aur Booking Karein', 'एक और बुकिंग करें')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Request Type Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {(
          [
            {
              id: 'free_trial_demo' as const,
              label: t(`${storeConfig.trialDays}-Day Free Trial`, `${storeConfig.trialDays}-दिन फ्री ट्रायल`),
            },
            {
              id: 'buy_subscription' as const,
              label: t('Buy / Subscribe (UPI)', 'खरीदें / सब्सक्रिप्शन'),
            },
            {
              id: 'callback' as const,
              label: t('Demo Call Back', 'डेमो कॉल बैक'),
            },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setRequestType(opt.id)}
            className={`px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              requestType === opt.id
                ? 'bg-[#f0932b] border-[#f0932b] text-slate-950'
                : 'bg-obsidian/80 border-slate-700/80 text-slate-200 hover:border-gold-500/50'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            {t('Dukaan Ka Naam', 'दुकान का नाम')} *
          </label>
          <input
            type="text"
            required
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder={t('Jaise: Sharma Mobile Center', 'जैसे: शर्मा मोबाइल सेंटर')}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            {t('Malik Ka Naam', 'मालिक का नाम')}
          </label>
          <input
            type="text"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            placeholder={t('Aapka naam', 'आपका नाम')}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            {t('Mobile / WhatsApp Number', 'मोबाइल / WhatsApp नंबर')} *
          </label>
          <input
            type="tel"
            required
            value={contactNumber}
            onChange={(e) => setContactNumber(e.target.value)}
            placeholder="98XXXXXXXX"
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            {t('Shehar (City)', 'शहर')}
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder={t('Jaise: Prayagraj, Lucknow', 'जैसे: प्रयागराज, लखनऊ')}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-300 mb-1.5">
          {t('Area / Bazaar', 'इलाका / बाज़ार')}
        </label>
        <input
          type="text"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          placeholder={t('Civil Lines, Main Market...', 'सिविल लाइन्स, मेन मार्केट...')}
          className={inputClass}
        />
      </div>

      <div className="flex flex-wrap gap-5 pt-0.5">
        <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={mobileSellingAvailable}
            onChange={(e) => setMobileSellingAvailable(e.target.checked)}
            className="rounded border-slate-600 bg-obsidian text-[#f0932b] focus:ring-[#f0932b]"
          />
          {t('Mobile Selling Hoti Hai', 'मोबाइल बिक्री होती है')}
        </label>
        <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={repairingAvailable}
            onChange={(e) => setRepairingAvailable(e.target.checked)}
            className="rounded border-slate-600 bg-obsidian text-[#f0932b] focus:ring-[#f0932b]"
          />
          {t('Mobile Repairing Hoti Hai', 'मोबाइल रिपेयरिंग होती है')}
        </label>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-300 mb-1.5">
          {t('Zaroorat / Sawal (Optional)', 'जरूरत / सवाल (वैकल्पिक)')}
        </label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t(
            'Demo link WhatsApp par chahiye, plan price jaanni hai, ya koi sawaal...',
            'डेमो लिंक WhatsApp पर चाहिए, प्लान कीमत जाननी है, या कोई सवाल...'
          )}
          className={inputClass}
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-[#f0932b] text-slate-950 hover:bg-[#f6a648] disabled:opacity-60 transition-colors cursor-pointer"
      >
        <span>
          {submitting
            ? t('Booking Ho Rahi Hai...', 'बुकिंग हो रही है...')
            : requestType === 'buy_subscription'
              ? t('App Buy / UPI Details Book Karein', 'ऐप खरीद / UPI विवरण बुक करें')
              : requestType === 'callback'
                ? t('Call Back Book Karein', 'कॉल बैक बुक करें')
                : t(`${storeConfig.trialDays}-Day Free Demo Book Karein`, `${storeConfig.trialDays}-दिन फ्री डेमो बुक करें`)}
        </span>
        {!submitting && <ArrowRight className="w-4 h-4" />}
      </button>

      <p className="text-[11px] text-slate-400 text-center">
        {t(
          'Payment confirmation manual UPI + WhatsApp se hota hai. Koi auto-charge nahi hota.',
          'भुगतान की पुष्टि मैनुअल UPI + WhatsApp से होती है। कोई ऑटो-चार्ज नहीं होता।'
        )}
      </p>
    </form>
  );
}

export function PublicShowcasePage({ onOpenAdminLogin }: PublicShowcasePageProps) {
  const { lang, t } = useLanguage();
  const { playing, togglePlaying } = useCinema();
  const [sceneIdx, setSceneIdx] = useState(0);
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [bookModalType, setBookModalType] = useState<BookingRequestType>('free_trial_demo');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [storeConfig, setStoreConfig] = useState<PublicStoreConfig>({
    bookingWhatsappNumber: '',
    heroVideoUrl: '',
    pricingDisplayNote: 'Monthly ₹499 · 6-Monthly ₹2,499 · Add-On Book ₹299 · 10-Day Free Trial',
    trialDays: 10,
    supportNote: 'Official Support Desk · UPI & Manual UTR Verification',
  });
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const heroSlides = APP_OVERVIEW_SLIDES;
  const safeSceneIdx = sceneIdx % heroSlides.length;
  const activeSlide = heroSlides[safeSceneIdx] ?? APP_OVERVIEW_SLIDES[0];

  useEffect(() => {
    fetch('/api/public/store-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg && typeof cfg === 'object') {
          setStoreConfig((prev) => ({ ...prev, ...cfg }));
        }
      })
      .catch(() => {});
  }, []);

  const { swipeHandlers: heroSwipeHandlers } = useSwipeSlide({
    length: heroSlides.length,
    activeIdx: safeSceneIdx,
    playing,
    intervalMs: 6500,
    disabled: Boolean(storeConfig.heroVideoUrl),
    onChange: setSceneIdx,
  });

  useEffect(() => {
    if (!videoRef.current) return;
    if (playing) {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  }, [playing]);

  const openBookingModal = (type: BookingRequestType) => {
    setBookModalType(type);
    setBookModalOpen(true);
    setMobileNavOpen(false);
  };

  const prevHeroSlide = () => setSceneIdx((i) => (i - 1 + heroSlides.length) % heroSlides.length);
  const nextHeroSlide = () => setSceneIdx((i) => (i + 1) % heroSlides.length);

  return (
    <div className="min-h-screen overflow-x-clip bg-transparent text-slate-100">
      {/* Subtle Saffron-White-Green Top Hairline Accent */}
      <TricolorRibbon />

      {/* 1. BRAND LOGO & NAVBAR — Placed FIRST at the very top so clients notice immediately */}
      <header className="sticky top-0 z-50 border-b border-gold-500/20 bg-[#060b16]/92 backdrop-blur-lg shadow-[0_6px_28px_rgba(0,0,0,0.4)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-3 shrink-0">
            <LaxmiEmblem size={42} />
            <div className="leading-tight">
              <div className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">
                LAXMI AI DEALER
              </div>
              <div className="text-[10px] font-semibold tracking-[0.14em] text-[#f0932b] uppercase">
                {t('Universal Growth OS', 'ऑल-सेक्टर ग्रोथ सिस्टम')}
              </div>
            </div>
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-white/90">
            <a href="#features" className="hover:text-[#f0932b] transition-colors whitespace-nowrap">
              {t('App Features', 'ऐप फीचर्स')}
            </a>
            <a href="#how-it-works" className="hover:text-[#f0932b] transition-colors whitespace-nowrap">
              {t('How It Works', 'कैसे शुरू करें')}
            </a>
            <a href="#departments" className="hover:text-[#f0932b] transition-colors whitespace-nowrap">
              {t('15 AI Modules', '15 AI विभाग')}
            </a>
            <a href="#book-app" className="hover:text-[#f0932b] transition-colors whitespace-nowrap">
              {t('Plans & UPI', 'प्लान और UPI')}
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openBookingModal('free_trial_demo')}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-[#f0932b] hover:bg-[#f6a648] text-slate-950 text-xs sm:text-sm font-semibold shadow-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{t('Book / Buy App', 'ऐप बुक / खरीदें')}</span>
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label={t('Menu', 'मेनू')}
              className="lg:hidden p-2 rounded-lg text-white hover:bg-white/10 cursor-pointer"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="lg:hidden bg-[#090d16]/96 border-t border-white/10 px-4 py-4 space-y-2">
            <a href="#features" onClick={() => setMobileNavOpen(false)} className="block py-2 text-sm text-slate-200">
              {t('App Features', 'ऐप फीचर्स')}
            </a>
            <a href="#how-it-works" onClick={() => setMobileNavOpen(false)} className="block py-2 text-sm text-slate-200">
              {t('How It Works', 'कैसे शुरू करें')}
            </a>
            <a href="#departments" onClick={() => setMobileNavOpen(false)} className="block py-2 text-sm text-slate-200">
              {t('15 AI Modules', '15 AI विभाग')}
            </a>
            <a href="#book-app" onClick={() => setMobileNavOpen(false)} className="block py-2 text-sm text-slate-200">
              {t('Plans & UPI', 'प्लान और UPI')}
            </a>
          </div>
        )}
      </header>

      {/* 2. Slim Institutional Utility Bar — Below brand logo */}
      <div className="bg-[#070d18]/92 border-b border-white/10 text-[11px] sm:text-xs text-slate-300 relative z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-9 py-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 truncate">
            <a
              href="#features"
              className="hidden md:inline text-slate-400 hover:text-white transition-colors whitespace-nowrap"
            >
              {t('Skip to main content', 'मुख्य सामग्री पर जाएं')}
            </a>
            <span className="hidden md:inline text-slate-700">|</span>
            <span className="text-gold-300 font-medium whitespace-nowrap">
              {t('Digital Bharat Ready', 'डिजिटल भारत विज़न')}
            </span>
            <span className="hidden sm:inline text-slate-700">|</span>
            <span className="hidden sm:inline text-slate-400 truncate">
              {t(
                `${storeConfig.trialDays}-Day Free Trial · ${storeConfig.supportNote}`,
                `${storeConfig.trialDays}-दिन फ्री ट्रायल · UPI और WhatsApp रिन्यूअल`
              )}
            </span>
          </div>
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <FontSizeControls />
            <a
              href="#book-app"
              className="hidden md:inline hover:text-gold-300 transition-colors whitespace-nowrap"
            >
              {t('Contact', 'संपर्क')}
            </a>
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="inline-flex items-center gap-1.5 text-slate-100 hover:text-gold-300 font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
              <span>{t('Admin Login', 'एडमिन लॉगिन')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Mission Story Slide Bar — Positioned cleanly beneath brand & utility bar */}
      <GlobalMissionSlideBar />

      {/* Hero Wrapper — Fits complete slide cleanly inside Preview & Android screens */}
      <section
        {...heroSwipeHandlers}
        className="perspective-stage relative min-h-[380px] sm:min-h-[430px] lg:min-h-[min(calc(100vh-160px),560px)] flex flex-col justify-between overflow-hidden touch-pan-y select-none bg-[#060b16]/45"
      >
        {/* Background Video (Admin-configured MP4) OR App Overview Cinema Reel */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          {storeConfig.heroVideoUrl ? (
            <video
              ref={videoRef}
              src={storeConfig.heroVideoUrl}
              poster={APP_OVERVIEW_SLIDES[0].image}
              autoPlay
              muted
              loop
              playsInline
              className="pointer-events-none w-full h-full object-cover object-[center_22%]"
            />
          ) : (
            heroSlides.map((slide, idx) => {
              if (!shouldMountSlide(idx, safeSceneIdx, heroSlides.length)) return null;
              const isActive = idx === safeSceneIdx;
              return (
                <img
                  key={slide.id}
                  src={slide.image}
                  alt={slide.imageAlt}
                  draggable={false}
                  decoding="async"
                  loading={isActive ? 'eager' : 'lazy'}
                  referrerPolicy="no-referrer"
                  className={`pointer-events-none absolute inset-0 w-full h-full object-cover object-[center_22%] transition-opacity duration-700 select-none ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  } ${isActive && playing ? slide.kbClass : ''}`}
                />
              );
            })
          )}
          {/* Lighter cinematic scrim so all AI-generated photos shine vividly */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#040914]/78 via-[#071124]/38 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/92 via-[#061022]/15 to-[#050810]/55"
          />
        </div>

        {/* Slide 1 — Opening Hero: Hamare Dwarah Banaye Gaye App Ki Khubiyaan (Zero filter clutter!) */}
        <div id="top" className="relative z-20 flex-1 flex items-end">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-8 sm:pt-12 pb-3 sm:pb-4 space-y-3">
            {/* Minimal 3D Headline + 3 Short Glass Pills */}
            <div key={activeSlide.id} className="animate-card-3d-enter space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase rounded-full px-3 py-0.5 backdrop-blur-sm border bg-amber-500/25 text-amber-100 border-amber-400/60">
                  {t('App Ki Khubiyaan', 'ऐप की खूबियां')}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gold-200 bg-black/45 border border-gold-400/40 rounded-full px-3 py-0.5 backdrop-blur-sm">
                  {lang === 'hindi' ? activeSlide.badgeHi : activeSlide.badge}
                </span>
                <span className="font-mono text-xs font-semibold text-amber-200 bg-black/50 border border-white/15 rounded-full px-2.5 py-0.5 backdrop-blur-sm">
                  {String(safeSceneIdx + 1).padStart(2, '0')} / {String(heroSlides.length).padStart(2, '0')}
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.08] text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.65)] max-w-3xl">
                {lang === 'hindi' ? activeSlide.titleHi : activeSlide.title}
              </h1>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/45 bg-[#0b1325]/72 backdrop-blur-md px-3 py-1 text-xs font-medium text-rose-200">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {lang === 'hindi' ? activeSlide.problemHi : activeSlide.problem}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/50 bg-[#0b1325]/72 backdrop-blur-md px-3 py-1 text-xs font-medium text-gold-200">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  {lang === 'hindi' ? activeSlide.solutionHi : activeSlide.solution}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-[#071f1d]/76 backdrop-blur-md px-3 py-1 text-xs font-semibold text-emerald-200">
                  <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                  {lang === 'hindi' ? activeSlide.growthHi : activeSlide.growth}
                </span>
              </div>
            </div>

            {/* Direct Client Action CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => openBookingModal('free_trial_demo')}
                className="inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-lg bg-[#f0932b] hover:bg-[#f6a648] text-slate-950 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer shadow-lg"
              >
                <span>{t('Book 10-Day Free Demo', '10-दिन फ्री डेमो बुक करें')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openBookingModal('buy_subscription')}
                className="inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-semibold backdrop-blur-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <CreditCard className="w-4 h-4 text-gold-300" />
                <span>{t('Buy App / UPI Plan', 'ऐप खरीदें / UPI प्लान')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Progress Bars + Prev/Next + Play/Pause (Swipeable on Android!) */}
        <div className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 pb-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 max-w-md">
            {!storeConfig.heroVideoUrl &&
              heroSlides.map((slide, idx) => {
                const isActive = idx === safeSceneIdx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setSceneIdx(idx)}
                    className="h-1.5 flex-1 rounded-full bg-white/25 overflow-hidden cursor-pointer"
                  >
                    <div
                      key={`${slide.id}-${isActive && playing ? 'run' : 'idle'}-${safeSceneIdx}`}
                      className={`h-full bg-[#f0932b] ${
                        isActive
                          ? playing
                            ? 'w-full animate-scene-progress'
                            : 'w-full'
                          : 'w-0'
                      }`}
                    />
                  </button>
                );
              })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!storeConfig.heroVideoUrl && (
              <>
                <span className="sm:hidden text-[10px] font-medium text-slate-200/90 whitespace-nowrap pr-0.5">
                  {t('Swipe ↔', 'स्वाइप ↔')}
                </span>
                <button
                  type="button"
                  onClick={prevHeroSlide}
                  aria-label={t('Pichhla slide', 'पिछला स्लाइड')}
                  className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 active:scale-95 border border-white/25 text-white backdrop-blur-sm transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextHeroSlide}
                  aria-label={t('Agla slide', 'अगला स्लाइड')}
                  className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 active:scale-95 border border-white/25 text-white backdrop-blur-sm transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={togglePlaying}
              aria-label={playing ? t('Pause background', 'स्लाइड रोकें') : t('Play background', 'स्लाइड चलाएं')}
              className="inline-flex items-center gap-1.5 px-3 h-10 sm:h-9 rounded-full bg-black/60 hover:bg-black/85 active:scale-95 border border-white/25 text-xs text-white/95 backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{playing ? t('Playing', 'चल रहा है') : t('Paused', 'रुका है')}</span>
            </button>
          </div>
        </div>

        {/* Clickable Visual Thumbnail Strip (compact so entire slide stays above the fold) */}
        {!storeConfig.heroVideoUrl && (
          <div className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 pb-3.5">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {heroSlides.map((s, i) => {
                const isActive = i === safeSceneIdx;
                return (
                  <button
                    key={`thumb-${s.id}`}
                    type="button"
                    onClick={() => setSceneIdx(i)}
                    className={`relative shrink-0 w-20 sm:w-24 h-11 sm:h-12 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                      isActive
                        ? 'border-gold-400 ring-2 ring-gold-400/50 scale-[1.03]'
                        : 'border-white/15 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={s.image}
                      alt={s.imageAlt}
                      draggable={false}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <span className="absolute bottom-1 left-1.5 right-1 text-left text-[9px] font-semibold text-white truncate">
                      {lang === 'hindi' ? s.badgeHi : s.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Section 1: SmartDukan Pro Overview + Gap + 6 Highlight Cards */}
      <section id="features" className="py-16 lg:py-24 border-t border-slate-800/60 bg-obsidian/52 backdrop-blur-[2px]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-16 lg:space-y-20">
          <div className="space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
              <div className="max-w-2xl">
                <div className="text-xs font-semibold tracking-wider uppercase text-gold-400">
                  {t(
                    `White-Label Shop App · ${VERIFIED_DEMO_SHOP.versionShort}`,
                    `आपकी दुकान, आपका नाम · ${VERIFIED_DEMO_SHOP.versionShort}`
                  )}
                </div>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-slate-50 tracking-tight">
                  {t(
                    `${VERIFIED_DEMO_SHOP.shopName} v2.0 — Aapki Apni Smart Mobile Shop App`,
                    `${VERIFIED_DEMO_SHOP.shopNameHi} v2.0 — आपकी अपनी डिजिटल दुकान + रिपेयर + AI`
                  )}
                </h2>
                <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                  {t(
                    'Har shopkeeper apna shop name, logo aur PIN set kar sakta hai. Niche alag-alag sections mein dekhein — Business Growth aur Customer Fayde dono saaf-saaf.',
                    'हर दुकानदार ऐप में अपनी दुकान का नाम, लोगो और PIN खुद सेट करता है। नीचे अलग-अलग सेक्शन में साफ-साफ देखें — बिज़नेस ग्रोथ और ग्राहक फायदे।'
                  )}
                </p>
              </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={VERIFIED_DEMO_SHOP.liveWebUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-gold-500/45 text-gold-300 hover:bg-gold-500/10 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t('Live Demo Link Kholein', 'लाइव डेमो लिंक खोलें')}</span>
              </a>
            </div>
          </div>

          {/* Quick jump link back to top live slides */}

          {/* Sample Working Demo Contact & App Spec Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-800 bg-navy-950 p-4 flex items-start gap-3">
              <MapPin className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="text-slate-400">{t('Sample Demo Location', 'सैंपल डेमो लोकेशन')}</div>
                <div className="text-slate-100 font-medium mt-0.5">
                  {lang === 'hindi' ? VERIFIED_DEMO_SHOP.locationHi : VERIFIED_DEMO_SHOP.location}
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-navy-950 p-4 flex items-start gap-3">
              <Phone className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="text-slate-400">{t('Official Support Desk', 'आधिकारिक सपोर्ट डेस्क')}</div>
                <div className="text-slate-100 font-medium mt-0.5">
                  {lang === 'hindi' ? VERIFIED_DEMO_SHOP.technicianNameHi : VERIFIED_DEMO_SHOP.technicianName}
                  {storeConfig.bookingWhatsappNumber ? (
                    <span className="font-mono text-gold-300"> — {storeConfig.bookingWhatsappNumber}</span>
                  ) : (
                    <span className="text-gold-300"> — {t('Direct Booking Form', 'डायरेक्ट बुकिंग फॉर्म')}</span>
                  )}
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-navy-950 p-4 flex items-start gap-3">
              <Shield className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="text-slate-400">{t('App Version & Mode', 'ऐप वर्ज़न और सपोर्ट')}</div>
                <div className="text-slate-100 font-medium mt-0.5">{VERIFIED_DEMO_SHOP.version}</div>
              </div>
            </div>
          </div>

          {/* 6 Highlight Feature Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {APP_FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-navy-950/78 backdrop-blur-sm border border-slate-800/90 hover:border-gold-500/40 rounded-xl p-6 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-gold-500/12 border border-gold-500/30 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-gold-400" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-100">
                    {lang === 'hindi' ? f.titleHi : f.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    {lang === 'hindi' ? f.descHi : f.desc}
                  </p>
                </div>
              );
            })}
          </div>
          </div>

          {/* SLIDE 2 (Separate Section with Clear Gap): Client / Dukandar Ki Samasya Ka Samadhan & Business Growth */}
          <div className="space-y-8 pt-6 border-t border-slate-800/60">
            <ThemedSlideStrip
              id="owner-growth"
              slides={OWNER_BENEFIT_SLIDES}
              accent="amber"
              kicker="For Shop Owners · Business Growth"
              kickerHi="दुकानदार की समस्या का समाधान और बिज़नेस ग्रोथ"
              sectionTitle="How Laxmi Mobile Shop APK Solves Your Problems & Grows Sales"
              sectionTitleHi="ऐप से दुकानदार की समस्या कैसे खत्म होगी और बिज़नेस कैसे बढ़ेगा"
              ctaLabel={t('10-Day Free Demo Book Karein', '10-दिन फ्री डेमो बुक करें')}
              onCta={() => openBookingModal('free_trial_demo')}
            />

          {/* 7 Secret PIN-Locked Owner Control Panel Tabs */}
          <div className="bg-navy-950/78 backdrop-blur-sm border border-gold-500/25 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-4 border-b border-slate-800/80">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-gold-400">
                  {t('PIN-Locked Shopkeeper Console', 'गुप्त Owner Control Panel (PIN से सुरक्षित)')}
                </div>
                <h3 className="mt-1 font-display text-2xl font-semibold text-slate-50">
                  {t('7 Owner Panel Tabs for Complete Shop Control', 'दुकानदार के लिए 7 गुप्त कंट्रोल टैब्स')}
                </h3>
              </div>
              <span className="text-xs text-emerald-300 font-medium">
                {t('Google Drive & Sheet Auto-Sync', 'Google Drive व Sheet बैकअप')}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {VERIFIED_OWNER_TABS.map((tab) => (
                <div
                  key={tab.num}
                  className="rounded-xl border border-slate-800/80 bg-obsidian/70 p-4 space-y-1.5"
                >
                  <div className="font-mono text-[11px] font-semibold text-gold-400">Tab {tab.num}</div>
                  <h4 className="text-sm font-semibold text-slate-100">
                    {lang === 'hindi' ? tab.titleHi : tab.title}
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {lang === 'hindi' ? tab.descHi : tab.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
          </div>

          {/* SLIDE 3 (Separate Section with Clear Gap): Dukandar Se Customer Ke Kya-Kya Fayde Honge */}
          <div className="space-y-8 pt-6 border-t border-slate-800/60">
            <ThemedSlideStrip
              id="customer-benefits"
              slides={CUSTOMER_BENEFIT_SLIDES}
              accent="emerald"
              kicker="For Your Customers · Trust & Benefits"
              kickerHi="दुकानदार से ग्राहक को मिलने वाले फायदे"
              sectionTitle="Why Customers Love Ordering & Repairing From Your Shop App"
              sectionTitleHi="ऐप से आपके ग्राहकों को क्या-क्या फायदे मिलेंगे"
            />

          {/* Full 11 Customer App Features (from Verified Guide) */}
          <div className="bg-navy-950/78 backdrop-blur-sm border border-emerald-500/25 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-4 border-b border-slate-800/80">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-gold-400">
                  {t('Complete Customer App Guide', 'संपूर्ण ग्राहक ऐप गाइड')}
                </div>
                <h3 className="mt-1 font-display text-2xl font-semibold text-slate-50">
                  {t('11 Customer Features Included in v2.0', 'ऐप के सभी 11 मुख्य कस्टमर फीचर्स (v2.0)')}
                </h3>
              </div>
              <span className="font-mono text-xs text-gold-300">
                18 Brands · 15 Spare Parts · 7 Categories
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {VERIFIED_CUSTOMER_FEATURES.map((item) => (
                <div
                  key={item.num}
                  className="rounded-xl border border-slate-800/80 bg-obsidian/70 p-4 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-gold-400">{item.num}</span>
                    <h4 className="text-sm font-semibold text-slate-100">
                      {lang === 'hindi' ? item.titleHi : item.title}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {lang === 'hindi' ? item.descHi : item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          </div>

          {/* Comparison Table vs E-Commerce (Amazon / Flipkart) */}
          <div className="bg-navy-950 border border-slate-800/90 rounded-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-800/80">
              <div className="text-xs font-semibold uppercase tracking-wider text-gold-400">
                {t('Why Local Shop Owners Win', 'दूसरों से अलग क्यों है?')}
              </div>
              <h3 className="mt-1 font-display text-2xl font-semibold text-slate-50">
                {t(
                  'Amazon / Flipkart vs Your Branded Smart Shop App',
                  'ई-कॉमर्स (Amazon/Flipkart) बनाम आपका अपना स्मार्ट शॉप ऐप'
                )}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-obsidian border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-medium">{t('Feature', 'बात')}</th>
                    <th className="px-5 py-3 font-medium">{t('E-Commerce Websites', 'ई-कॉमर्स ऐप / वेबसाइट')}</th>
                    <th className="px-5 py-3 font-medium text-gold-300">
                      {lang === 'hindi' ? `${VERIFIED_DEMO_SHOP.shopNameHi} ऐप` : `${VERIFIED_DEMO_SHOP.shopName} App`}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {ECOMMERCE_COMPARISON.map((row) => (
                    <tr key={row.topic} className="hover:bg-navy-900/40 transition-colors">
                      <td className="px-5 py-3 font-semibold text-slate-100 whitespace-nowrap">
                        {lang === 'hindi' ? row.topicHi : row.topic}
                      </td>
                      <td className="px-5 py-3 text-slate-400">
                        {lang === 'hindi' ? row.otherHi : row.other}
                      </td>
                      <td className="px-5 py-3 text-emerald-300 font-medium">
                        {lang === 'hindi' ? row.oursHi : row.ours}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: How It Works + Inline Direct Booking / Buy Form */}
      <section id="book-app" className="py-16 lg:py-20 border-t border-slate-800/60 bg-navy-950/48 backdrop-blur-[2px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div id="how-it-works" className="lg:col-span-5 space-y-6">
            <div>
              <div className="text-xs font-semibold tracking-wider uppercase text-gold-400">
                {t('Direct Booking & Purchase', 'सीधी बुकिंग और खरीद')}
              </div>
              <h2 className="mt-2 font-display text-3xl font-semibold text-slate-50 tracking-tight">
                {t(
                  'Apni Dukaan Ke Liye App Book Ya Buy Karein',
                  'अपनी दुकान के लिए ऐप बुक या खरीदें'
                )}
              </h2>
              <p className="mt-3 text-sm text-slate-400 leading-relaxed">
                {t(
                  'Form bharein aur apni Booking ID paayein. Hamari team aapko Demo APK link ya verified UPI payment steps WhatsApp par bhejegi.',
                  'फॉर्म भरें और अपनी बुकिंग ID प्राप्त करें। हमारी टीम आपको डेमो APK लिंक या UPI पेमेंट स्टेप्स WhatsApp पर भेजेगी।'
                )}
              </p>
            </div>

            <div className="space-y-4">
              {[
                {
                  step: '01',
                  title: t('Demo APK / Plan Book Karein', 'डेमो APK / प्लान बुक करें'),
                  desc: t(
                    'Neeche form mein apni shop details aur WhatsApp number dalein.',
                    'फॉर्म में अपनी दुकान का नाम और WhatsApp नंबर भरें।'
                  ),
                },
                {
                  step: '02',
                  title: t('10-Day Free Trial Chalayein', '10-दिन फ्री ट्रायल चलाएं'),
                  desc: t(
                    'Shop Name, Logo, Owner PIN, Theme aur Offers set karke real app use karein.',
                    'दुकान का नाम, लोगो, PIN, थीम और ऑफर्स सेट करके ऐप का अनुभव लें।'
                  ),
                },
                {
                  step: '03',
                  title: t('UPI Payment + WhatsApp Confirm', 'UPI पेमेंट + WhatsApp पुष्टि'),
                  desc: t(
                    'Pasand aane par plan chunein, UPI se pay karein aur admin verification ke baad continue karein.',
                    'पसंद आने पर प्लान चुनें, UPI से भुगतान करें और एडमिन सत्यापन के बाद जारी रखें।'
                  ),
                },
              ].map((s) => (
                <div key={s.step} className="flex gap-4 items-start bg-navy-950 border border-slate-800/80 rounded-xl p-4">
                  <span className="font-mono text-sm font-semibold text-gold-400 shrink-0 mt-0.5">
                    {s.step}
                  </span>
                  <div>
                    <div className="font-semibold text-sm text-slate-100">{s.title}</div>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {storeConfig.pricingDisplayNote && (
              <div className="rounded-xl border border-gold-500/35 bg-gold-500/10 px-4 py-3 text-sm text-gold-200">
                <span className="font-semibold">{t('Plan Info:', 'प्लान जानकारी:')} </span>
                {storeConfig.pricingDisplayNote}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 bg-navy-950 border border-slate-800/90 rounded-2xl p-6 sm:p-8 shadow-xl">
            <div className="mb-5 pb-4 border-b border-slate-800/80">
              <h3 className="font-display text-xl font-semibold text-slate-50">
                {t('Mobile Shop App Booking Form', 'मोबाइल शॉप ऐप बुकिंग फॉर्म')}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                {t(
                  'Submit hote hi instant Booking Reference ID milegi.',
                  'सबमिट करते ही तुरंत बुकिंग संदर्भ ID मिलेगी।'
                )}
              </p>
            </div>
            <BookingForm defaultType="free_trial_demo" storeConfig={storeConfig} />
          </div>
        </div>
      </section>

      {/* Section 3: Full 15-Department AI Dealer System Architecture */}
      <section id="departments" className="py-16 lg:py-20 border-t border-slate-800/60 bg-obsidian/52 backdrop-blur-[2px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold tracking-wider uppercase text-gold-400">
                {t('Master Architecture · 15 Departments', 'मास्टर आर्किटेक्चर · 15 मुख्य विभाग')}
              </div>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-slate-50 tracking-tight">
                {t(
                  'Lead Generation Se Renewal Tak Complete AI Machine',
                  'लीड जनरेशन से रिन्यूअल तक पूरी AI सेल्स मशीन'
                )}
              </h2>
              <p className="mt-3 text-sm text-slate-400 leading-relaxed">
                {t(
                  'Laxmi AI Dealer har business sector ke liye expandable growth platform hai — abhi isme Laxmi Mobile Shop APK (white-label mobile shop app) module live hai. 15 departments ek connected workflow mein kaam karte hain — zero fake leads, human approval gate ke saath.',
                  'लक्ष्मी AI डीलर हर बिज़नेस सेक्टर के लिए विस्तार योग्य ग्रोथ सिस्टम है — अभी इसमें लक्ष्मी मोबाइल शॉप APK (अपनी दुकान, अपना नाम वाला मोबाइल शॉप ऐप) मॉड्यूल लाइव है। 15 विभाग एक जुड़े हुए वर्कफ़्लो में काम करते हैं — हर ग्राहक कार्रवाई से पहले एडमिन मंजूरी के साथ।'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-gold-500/40 text-gold-300 hover:bg-gold-500/10 transition-colors self-start lg:self-auto whitespace-nowrap cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{t('Admin Console Kholein', 'एडमिन कंसोल खोलें')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DEPARTMENTS.map((dept) => {
              const Icon = dept.icon;
              return (
                <div
                  key={dept.num}
                  className="bg-navy-950 border border-slate-800/80 rounded-xl p-5 flex gap-3.5 items-start"
                >
                  <div className="w-9 h-9 rounded-lg bg-navy-900 border border-slate-700/80 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-gold-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-gold-400 font-semibold">{dept.num}</span>
                      <span className="text-[10px] font-medium text-slate-400">
                        {dept.phase === 'P1' ? t('Phase 1 · Live', 'चरण 1 · सक्रिय') : t('Phase 2 · Growth', 'चरण 2 · विस्तार')}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-slate-100">
                      {lang === 'hindi' ? dept.nameHi : dept.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                      {lang === 'hindi' ? dept.descHi : dept.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 25 Future Specialist Agent Capacity Breakdown */}
          <div className="bg-navy-950 border border-slate-800/90 rounded-2xl p-6 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-800/80">
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-100">
                  {t('Future Specialist Agent Capacity (25 Agents)', 'भविष्य की विशेषज्ञ एजेंट क्षमता (25 एजेंट्स)')}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {t(
                    'Alag-alag roles ek hi backend par — bina alag server kharche ke.',
                    'अलग-अलग भूमिकाएं एक ही बैकएंड पर — बिना अतिरिक्त सर्वर खर्च के।'
                  )}
                </p>
              </div>
              <span className="font-mono text-2xl font-semibold text-gold-300 tabular-nums">
                25 <span className="text-xs font-sans text-slate-400">{t('Planned Roles', 'नियोजित भूमिकाएं')}</span>
              </span>
            </div>
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {AGENT_CAPACITY.map((item) => (
                <div
                  key={item.group}
                  className="bg-obsidian/80 border border-slate-800/80 rounded-lg px-3.5 py-3 flex items-center justify-between gap-2"
                >
                  <span className="text-xs text-slate-300 truncate">
                    {lang === 'hindi' ? item.groupHi : item.group}
                  </span>
                  <span className="font-mono text-sm font-semibold text-gold-300 tabular-nums shrink-0">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Honest Security, Privacy & Compliance Standards Strip */}
      <TrustStandardsStrip />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#050a16]/88 backdrop-blur-md py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <LaxmiEmblem size={32} />
              <div>
                <div className="font-display text-sm font-semibold text-slate-100">
                  Laxmi AI Dealer
                </div>
                <div className="text-xs text-slate-400">
                  {t(
                    'Universal AI Business Growth & Dealer OS.',
                    'हर सेक्टर के लिए AI बिज़नेस ग्रोथ और डीलर सिस्टम।'
                  )}
                </div>
              </div>
            </div>
            <SafetyStatusStrip compact />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => openBookingModal('free_trial_demo')}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#f0932b] text-slate-950 hover:bg-[#f6a648] transition-colors cursor-pointer"
            >
              {t('Book Free Demo', 'फ्री डेमो बुक करें')}
            </button>
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-navy-800 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
              <span>{t('Admin Console Login', 'एडमिन कंसोल लॉगिन')}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Quick Booking / Buy Modal */}
      {bookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-navy-950 border border-slate-700/90 rounded-2xl p-6 my-auto shadow-2xl">
            <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-slate-800">
              <div>
                <h3 className="font-display text-xl font-semibold text-slate-50">
                  {t('Mobile Shop App Book / Buy Karein', 'मोबाइल शॉप ऐप बुक / खरीदें')}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {t(
                    '10-day free trial APK link ya subscription details paayein.',
                    '10-दिन फ्री ट्रायल APK लिंक या सब्सक्रिप्शन जानकारी प्राप्त करें।'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookModalOpen(false)}
                aria-label={t('Band karein', 'बंद करें')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <BookingForm
              defaultType={bookModalType}
              storeConfig={storeConfig}
              onSuccessClose={() => setBookModalOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
