import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AgentRole } from '../types';

export type AppLang = 'hinglish' | 'hindi';

const STORAGE_KEY = 'laxmi_dealer_lang';

export type NavGroupId =
  | 'central_ai'
  | 'leads_crm'
  | 'reels_ads'
  | 'sales_demo'
  | 'trials'
  | 'payments'
  | 'support'
  | 'analytics'
  | 'admin';

interface LanguageContextValue {
  lang: AppLang;
  setLang: (next: AppLang) => void;
  t: (hinglish: string, hindi: string) => string;
  statusText: (raw: string) => string;
  navLabel: (id: string) => string;
  navGroupLabel: (id: NavGroupId) => string;
  roleLabel: (role: string) => string;
  agentInfo: (role: AgentRole) => {
    name: string;
    stage: string;
    responsibility: string;
    expectedInput: string;
    expectedOutput: string;
    approvalPolicy: string;
  };
}

const STATUS_MAP: Record<string, { hinglish: string; hindi: string }> = {
  new: { hinglish: 'New', hindi: 'नया' },
  qualified: { hinglish: 'Qualified', hindi: 'योग्य लीड' },
  interested: { hinglish: 'Interested', hindi: 'इच्छुक' },
  demo_sent: { hinglish: 'Demo Sent', hindi: 'डेमो भेजा गया' },
  trial_active: { hinglish: 'Trial Chalu', hindi: 'ट्रायल चालू' },
  converted: { hinglish: 'Converted', hindi: 'ग्राहक बना' },
  lost: { hinglish: 'Lost', hindi: 'बंद' },
  do_not_contact: { hinglish: 'Do Not Contact', hindi: 'संपर्क न करें' },
  unknown: { hinglish: 'Unknown', hindi: 'अज्ञात' },
  requested: { hinglish: 'Requested', hindi: 'अनुरोधित' },
  granted: { hinglish: 'Consent Mila', hindi: 'अनुमति मिली' },
  opted_out: { hinglish: 'Opted Out', hindi: 'मना किया' },
  onboarding: { hinglish: 'Onboarding', hindi: 'ऑनबोर्डिंग' },
  trial: { hinglish: '10-Day Trial', hindi: '10-दिन ट्रायल' },
  active_paid: { hinglish: 'Active Paid', hindi: 'सक्रिय पेड' },
  expired: { hinglish: 'Expired', hindi: 'समाप्त' },
  churned: { hinglish: 'Churned', hindi: 'बंद किया' },
  draft: { hinglish: 'Draft', hindi: 'ड्राफ्ट' },
  pending_approval: { hinglish: 'Approval Pending', hindi: 'अनुमोदन लंबित' },
  awaiting_approval: { hinglish: 'Approval Pending', hindi: 'अनुमोदन लंबित' },
  awaiting_verification: { hinglish: 'Verification Pending', hindi: 'सत्यापन लंबित' },
  approved: { hinglish: 'Approved', hindi: 'स्वीकृत' },
  rejected: { hinglish: 'Rejected', hindi: 'अस्वीकृत' },
  archived: { hinglish: 'Archived', hindi: 'संग्रहित' },
  active: { hinglish: 'Active', hindi: 'सक्रिय' },
  expiring_soon: { hinglish: 'Expiring Soon', hindi: 'जल्द समाप्त होगा' },
  renewal_pending: { hinglish: 'Renewal Pending', hindi: 'नवीनीकरण लंबित' },
  cancelled: { hinglish: 'Cancelled', hindi: 'रद्द' },
  pending: { hinglish: 'Pending', hindi: 'लंबित' },
  verified: { hinglish: 'Verified', hindi: 'सत्यापित' },
  refunded: { hinglish: 'Refunded', hindi: 'वापस किया गया' },
  not_required: { hinglish: 'Not Required', hindi: 'आवश्यक नहीं' },
  completed: { hinglish: 'Completed', hindi: 'पूर्ण' },
  in_progress: { hinglish: 'In Progress', hindi: 'प्रगति पर' },
  failed: { hinglish: 'Failed', hindi: 'असफल' },
  info: { hinglish: 'Info', hindi: 'जानकारी' },
  open: { hinglish: 'Open', hindi: 'खुला' },
  resolved: { hinglish: 'Resolved', hindi: 'हल हुआ' },
  closed: { hinglish: 'Closed', hindi: 'बंद' },
  low: { hinglish: 'Low', hindi: 'कम' },
  medium: { hinglish: 'Medium', hindi: 'मध्यम' },
  high: { hinglish: 'High', hindi: 'उच्च' },
  urgent: { hinglish: 'Urgent', hindi: 'अति आवश्यक' },
  apk_installed: { hinglish: 'APK Installed', hindi: 'APK इंस्टॉल हो गया' },
  guided_demo: { hinglish: 'Demo Done', hindi: 'डेमो दिया गया' },
  using_daily: { hinglish: 'Using Daily', hindi: 'रोज उपयोग हो रहा' },
  stalled: { hinglish: 'Stalled', hindi: 'रुका हुआ' },
  none: { hinglish: 'None', hindi: 'कोई नहीं' },
  day_3_draft: { hinglish: 'Day 3 Draft', hindi: 'दिन 3 ड्राफ्ट' },
  day_7_draft: { hinglish: 'Day 7 Draft', hindi: 'दिन 7 ड्राफ्ट' },
  expiry_draft: { hinglish: 'Expiry Draft', hindi: 'समाप्ति ड्राफ्ट' },
  manual_sent: { hinglish: 'Manual Sent', hindi: 'मैनुअल भेजा गया' },
  inbound: { hinglish: 'Customer Message', hindi: 'ग्राहक का संदेश' },
  outbound_draft: { hinglish: 'Reply Draft', hindi: 'जवाब ड्राफ्ट' },
  outbound_manual_sent: { hinglish: 'Manual Sent', hindi: 'मैनुअल भेजा गया' },
  instagram_reel: { hinglish: 'Instagram Reel Script', hindi: 'इंस्टाग्राम रील स्क्रिप्ट' },
  facebook_post: { hinglish: 'Facebook Post', hindi: 'फेसबुक पोस्ट' },
  whatsapp_message: { hinglish: 'WhatsApp Message', hindi: 'व्हाट्सएप संदेश' },
  demo_script: { hinglish: 'Product Demo Script', hindi: 'प्रोडक्ट डेमो स्क्रिप्ट' },
  headline: { hinglish: 'Promo Headlines', hindi: 'प्रचार हेडलाइन' },
  problem_solution: { hinglish: 'Problem / Solution', hindi: 'समस्या / समाधान' },
  whatsapp_manual: { hinglish: 'WhatsApp (Manual)', hindi: 'व्हाट्सएप (मैनुअल)' },
  email_manual: { hinglish: 'Email (Manual)', hindi: 'ईमेल (मैनुअल)' },
  sms_manual: { hinglish: 'SMS (Manual)', hindi: 'एसएमएस (मैनुअल)' },
  direct_link: { hinglish: 'Direct Link', hindi: 'डायरेक्ट लिंक' },
  in_person: { hinglish: 'Shop Visit', hindi: 'दुकान पर मिलकर' },
  whatsapp: { hinglish: 'WhatsApp', hindi: 'व्हाट्सएप' },
  phone_note: { hinglish: 'Phone Note', hindi: 'फ़ोन नोट' },
  facebook: { hinglish: 'Facebook', hindi: 'फेसबुक' },
  instagram: { hinglish: 'Instagram', hindi: 'इंस्टाग्राम' },
  email: { hinglish: 'Email', hindi: 'ईमेल' },
  installation: { hinglish: 'Installation', hindi: 'इंस्टॉलेशन' },
  trial_access: { hinglish: 'Trial Access', hindi: 'ट्रायल एक्सेस' },
  billing_upi: { hinglish: 'Billing / UPI', hindi: 'बिलिंग / UPI' },
  subscription_activation: { hinglish: 'Subscription Activation', hindi: 'सब्सक्रिप्शन एक्टिवेशन' },
  app_usage: { hinglish: 'App Usage', hindi: 'ऐप उपयोग' },
  bug_report: { hinglish: 'Bug Report', hindi: 'तकनीकी समस्या' },
  other: { hinglish: 'Other', hindi: 'अन्य' },
  english: { hinglish: 'English', hindi: 'अंग्रेज़ी' },
  hindi: { hinglish: 'Hindi (हिंदी)', hindi: 'हिंदी' },
  hinglish: { hinglish: 'Hinglish', hindi: 'हिंग्लिश' },
  admin: { hinglish: 'Admin', hindi: 'एडमिन' },
  super_admin: { hinglish: 'Super Admin', hindi: 'सुपर एडमिन' },
  reviewer: { hinglish: 'Reviewer', hindi: 'समीक्षक' },
  ai_manager: { hinglish: 'AI Manager', hindi: 'AI मैनेजर' },
  specialist_agent: { hinglish: 'Specialist Agent', hindi: 'स्पेशलिस्ट एजेंट' },
  market_research: { hinglish: 'Market Research', hindi: 'मार्केट रिसर्च' },
  lead_scoring: { hinglish: 'Lead Scoring', hindi: 'लीड स्कोरिंग' },
  marketing_content: { hinglish: 'Marketing Content', hindi: 'मार्केटिंग कंटेंट' },
  sales_assistant: { hinglish: 'Sales Assistant', hindi: 'सेल्स असिस्टेंट' },
  demo_onboarding: { hinglish: 'Demo Onboarding', hindi: 'डेमो ऑनबोर्डिंग' },
  trial_renewal: { hinglish: 'Trial & Renewal', hindi: 'ट्रायल और नवीनीकरण' },
  customer_support: { hinglish: 'Customer Support', hindi: 'कस्टमर सपोर्ट' },
  soft_locked: { hinglish: 'Soft-Locked (Data Safe)', hindi: 'सॉफ्ट-लॉक (डेटा सुरक्षित)' },
  clock_tamper: { hinglish: 'Clock Tamper Alert', hindi: 'समय बदलाव अलर्ट' },
  synced: { hinglish: 'Sheet Synced', hindi: 'शीट सिंक पूर्ण' },
  offline: { hinglish: 'Offline Code Mode', hindi: 'ऑफलाइन कोड मोड' },
  manual_check: { hinglish: 'Manual Check Pending', hindi: 'मैनुअल जांच लंबित' },
};

const NAV_MAP: Record<string, { hinglish: string; hindi: string }> = {
  dashboard: { hinglish: 'Dashboard', hindi: 'डैशबोर्ड' },
  ai_manager: { hinglish: 'AI Command Center', hindi: 'AI कमांड सेंटर' },
  leads: { hinglish: 'Lead CRM', hindi: 'लीड CRM' },
  shops: { hinglish: 'Customer Shops', hindi: 'ग्राहक दुकानें' },
  marketing: { hinglish: 'Reels & Ads Studio', hindi: 'रील्स और विज्ञापन' },
  sales: { hinglish: 'Sales Center', hindi: 'सेल्स सेंटर' },
  demo_apk: { hinglish: 'Demo APK', hindi: 'डेमो APK' },
  trials: { hinglish: '10-Day Trials', hindi: '10-दिन ट्रायल' },
  subscriptions: { hinglish: 'Payments & UPI', hindi: 'पेमेंट और UPI' },
  support: { hinglish: 'Support Tickets', hindi: 'सपोर्ट टिकट' },
  analytics: { hinglish: 'Analytics & Reports', hindi: 'रिपोर्ट और एनालिटिक्स' },
  logs: { hinglish: 'Activity Logs', hindi: 'गतिविधि लॉग' },
  team: { hinglish: 'Admin Team', hindi: 'एडमिन टीम' },
};

const NAV_GROUP_MAP: Record<NavGroupId, { hinglish: string; hindi: string }> = {
  central_ai: { hinglish: 'Central AI', hindi: 'सेंट्रल AI' },
  leads_crm: { hinglish: 'Leads & CRM', hindi: 'लीड्स और CRM' },
  reels_ads: { hinglish: 'Reels & Ads', hindi: 'रील्स और विज्ञापन' },
  sales_demo: { hinglish: 'Sales & Demo', hindi: 'सेल्स और डेमो' },
  trials: { hinglish: '10-Day Trials', hindi: '10-दिन ट्रायल' },
  payments: { hinglish: 'Payments & UPI', hindi: 'पेमेंट और UPI' },
  support: { hinglish: 'Support', hindi: 'सपोर्ट' },
  analytics: { hinglish: 'Analytics', hindi: 'एनालिटिक्स' },
  admin: { hinglish: 'Admin', hindi: 'एडमिन' },
};

const AGENTS_I18N: Record<
  AgentRole,
  Record<
    AppLang,
    {
      name: string;
      stage: string;
      responsibility: string;
      expectedInput: string;
      expectedOutput: string;
      approvalPolicy: string;
    }
  >
> = {
  ai_manager: {
    hinglish: {
      name: 'Central AI Manager',
      stage: 'Command Control',
      responsibility:
        'Laxmi AI Dealer ke 7 specialist AI agents ko coordinate karta hai, pipeline run karta hai aur har draft par Human Approval Gate enforce karta hai.',
      expectedInput: 'Business Goal + Live Firestore Data + Verified Product Sheet',
      expectedOutput: 'Scored Leads, Shop Pitches, Reel Script aur Approval Queue',
      approvalPolicy: 'Koi bhi message bhejne, price quote karne ya UPI verify karne se pehle admin approval zaroori hai.',
    },
    hindi: {
      name: 'सेंट्रल AI मैनेजर',
      stage: 'कमांड कंट्रोल',
      responsibility:
        'लक्ष्मी AI डीलर के सभी 7 विशेषज्ञ AI एजेंट्स का समन्वय करता है, पाइपलाइन चलाता है और हर ड्राफ्ट पर एडमिन मंजूरी गेट लागू करता है।',
      expectedInput: 'व्यापार लक्ष्य + लाइव Firestore डेटा + सत्यापित प्रोडक्ट शीट',
      expectedOutput: 'लीड स्कोर, शॉप पिच, रील स्क्रिप्ट और अनुमोदन कतार',
      approvalPolicy: 'किसी भी संदेश, कीमत या UPI सत्यापन से पहले एडमिन की मंजूरी अनिवार्य है।',
    },
  },
  market_research: {
    hinglish: {
      name: 'Market Research Agent',
      stage: '01. Research',
      responsibility:
        'City aur area ke hisaab se mobile retail aur repair shops dhoondhne ka sahi public research plan banata hai. Kabhi fake lead nahi banata.',
      expectedInput: 'City/Area, shop category aur public source criteria',
      expectedOutput: 'Research checklist, search ideas aur qualification rules',
      approvalPolicy: 'Import karne se pehle admin har shop record ko khud verify karega.',
    },
    hindi: {
      name: 'मार्केट रिसर्च एजेंट',
      stage: '01. रिसर्च',
      responsibility:
        'शहर और इलाके के हिसाब से मोबाइल दुकानों व रिपेयरिंग शॉप की सही रिसर्च योजना बनाता है। कभी फर्जी लीड नहीं बनाता।',
      expectedInput: 'शहर/इलाका, दुकान की श्रेणी और सार्वजनिक स्रोत नियम',
      expectedOutput: 'रिसर्च चेकलिस्ट, खोज सुझाव और योग्यता मानदंड',
      approvalPolicy: 'डेटा जोड़ने से पहले एडमिन स्वयं हर रिकॉर्ड की जांच करेगा।',
    },
  },
  lead_scoring: {
    hinglish: {
      name: 'Lead Scoring Agent',
      stage: '02. Scoring',
      responsibility:
        'Asli CRM leads ko 0 se 100 tak score deta hai (repairing, mobile selling, consent, source aur notes dekhkar).',
      expectedInput: 'Firestore CRM ki asli lead details',
      expectedOutput: 'Score (0–100), suggested status, reason aur pitch draft',
      approvalPolicy: 'Lead status badalne se pehle admin approval zaroori hai.',
    },
    hindi: {
      name: 'लीड स्कोरिंग एजेंट',
      stage: '02. स्कोरिंग',
      responsibility:
        'असली CRM लीड को 0 से 100 तक स्कोर देता है (रिपेयरिंग, मोबाइल बिक्री, सहमति, स्रोत और नोट्स के आधार पर)।',
      expectedInput: 'Firestore CRM का असली लीड रिकॉर्ड',
      expectedOutput: 'स्कोर (0–100), सुझाया गया स्टेटस, कारण और पिच ड्राफ्ट',
      approvalPolicy: 'स्टेटस बदलने से पहले एडमिन की मंजूरी जरूरी है।',
    },
  },
  marketing_content: {
    hinglish: {
      name: 'Marketing Content Agent',
      stage: '03. Reels & Ads',
      responsibility:
        'Instagram Reel script, Facebook post, WhatsApp message, demo script, headlines aur problem/solution content banata hai.',
      expectedInput: 'Content format, language (Hinglish/Hindi/English), audience aur verified specs',
      expectedOutput: 'Edit karne layak draft (Approval Pending)',
      approvalPolicy: 'Post ya send karne se pehle admin approval zaroori hai.',
    },
    hindi: {
      name: 'मार्केटिंग कंटेंट एजेंट',
      stage: '03. रील्स और विज्ञापन',
      responsibility:
        'इंस्टाग्राम रील स्क्रिप्ट, फेसबुक पोस्ट, व्हाट्सएप संदेश, डेमो स्क्रिप्ट, हेडलाइन और समस्या/समाधान सामग्री तैयार करता है।',
      expectedInput: 'फॉर्मेट, भाषा (हिंदी/हिंग्लिश/अंग्रेज़ी), ग्राहक वर्ग और सत्यापित जानकारी',
      expectedOutput: 'संपादन योग्य ड्राफ्ट (अनुमोदन लंबित)',
      approvalPolicy: 'पोस्ट या भेजने से पहले एडमिन की मंजूरी अनिवार्य है।',
    },
  },
  sales_assistant: {
    hinglish: {
      name: 'Sales Assistant Agent',
      stage: '04. Sales',
      responsibility:
        'Sirf verified Mobile Shop APK details use karke grahakon ke sawaalon aur objections ka reply draft banata hai.',
      expectedInput: 'Customer sawaal/objection + verified product sheet',
      expectedOutput: 'Safe aur clear reply draft',
      approvalPolicy: 'Grahak ko bhejne se pehle admin khud review karke approve karega.',
    },
    hindi: {
      name: 'सेल्स असिस्टेंट एजेंट',
      stage: '04. सेल्स',
      responsibility:
        'केवल सत्यापित मोबाइल शॉप ऐप जानकारी का उपयोग करके ग्राहकों के सवालों व आपत्तियों का जवाब तैयार करता है।',
      expectedInput: 'ग्राहक का सवाल/आपत्ति + सत्यापित प्रोडक्ट शीट',
      expectedOutput: 'सटीक और सुरक्षित जवाब ड्राफ्ट',
      approvalPolicy: 'ग्राहक को भेजने से पहले एडमिन की जांच और मंजूरी जरूरी है।',
    },
  },
  demo_onboarding: {
    hinglish: {
      name: 'Demo Onboarding Agent',
      stage: '05. Demo APK',
      responsibility:
        'Configured HTTPS Demo APK link ke saath installation guide, demo steps aur onboarding message draft taiyar karta hai.',
      expectedInput: 'APK version, HTTPS URL aur shop details',
      expectedOutput: 'Step-by-step installation guide aur share draft',
      approvalPolicy: 'Admin link manually bhejega; tabhi distribution log hoga.',
    },
    hindi: {
      name: 'डेमो ऑनबोर्डिंग एजेंट',
      stage: '05. डेमो APK',
      responsibility:
        'सेट किए गए HTTPS डेमो APK लिंक के साथ इंस्टॉलेशन गाइड, डेमो स्टेप्स और ऑनबोर्डिंग संदेश तैयार करता है।',
      expectedInput: 'APK वर्जन, HTTPS URL और दुकान का विवरण',
      expectedOutput: 'इंस्टॉलेशन गाइड और शेयर करने का ड्राफ्ट',
      approvalPolicy: 'एडमिन स्वयं लिंक भेजेगा; तभी वितरण दर्ज होगा।',
    },
  },
  trial_renewal: {
    hinglish: {
      name: 'Trial and Renewal Agent',
      stage: '06. 10-Day Trials',
      responsibility:
        'Existing APK ke 10-day free trial ke liye expiry alerts (<=2 days), Day-3, Day-7 aur renewal reminder message drafts banata hai.',
      expectedInput: 'Trial ya subscription tracking record',
      expectedOutput: 'Polite follow-up aur renewal reminder draft',
      approvalPolicy: 'Bulk message nahi bhejta aur payment ko apne aap verify nahi batata.',
    },
    hindi: {
      name: 'ट्रायल और नवीनीकरण एजेंट',
      stage: '06. 10-दिन ट्रायल',
      responsibility:
        'मौजूदा APK के 10-दिन ट्रायल के लिए समाप्ति अलर्ट (<=2 दिन), दिन-3, दिन-7 और रिन्यूअल रिमाइंडर ड्राफ्ट तैयार करता है।',
      expectedInput: 'ट्रायल या सब्सक्रिप्शन ट्रैकिंग रिकॉर्ड',
      expectedOutput: 'विनम्र फॉलो-अप और रिन्यूअल रिमाइंडर ड्राफ्ट',
      approvalPolicy: 'बल्क संदेश नहीं भेजता और न ही भुगतान सत्यापित होने का झूठा दावा करता है।',
    },
  },
  customer_support: {
    hinglish: {
      name: 'Customer Support Agent',
      stage: '07. Support',
      responsibility:
        'Support tickets (install, trial, UPI inquiry, app use) ko samajhkar troubleshooting steps aur resolution draft banata hai.',
      expectedInput: 'Ticket category, problem details aur customer info',
      expectedOutput: 'Solution checklist aur customer reply draft',
      approvalPolicy: 'UPI/UTR aur refund check sirf admin khud verify karega.',
    },
    hindi: {
      name: 'कस्टमर सपोर्ट एजेंट',
      stage: '07. सपोर्ट',
      responsibility:
        'सपोर्ट टिकट (इंस्टॉल, ट्रायल, UPI, ऐप उपयोग) समझकर समाधान चरण और उत्तर ड्राफ्ट तैयार करता है।',
      expectedInput: 'टिकट श्रेणी, समस्या का विवरण और ग्राहक जानकारी',
      expectedOutput: 'समाधान चेकलिस्ट और ग्राहक उत्तर ड्राफ्ट',
      approvalPolicy: 'UPI/UTR और रिफंड की पुष्टि केवल एडमिन करेगा।',
    },
  },
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLang>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'hindi' ? 'hindi' : 'hinglish';
    } catch {
      return 'hinglish';
    }
  });

  const setLang = (next: AppLang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang === 'hindi' ? 'hi' : 'hi-Latn';
  }, [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      t: (hinglish, hindi) => (lang === 'hindi' ? hindi : hinglish),
      statusText: (raw) => {
        const key = raw.toLowerCase();
        const found = STATUS_MAP[key];
        if (found) return lang === 'hindi' ? found.hindi : found.hinglish;
        return raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      },
      navLabel: (id) => {
        const found = NAV_MAP[id];
        if (found) return lang === 'hindi' ? found.hindi : found.hinglish;
        return id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      },
      navGroupLabel: (id) => {
        const found = NAV_GROUP_MAP[id];
        return lang === 'hindi' ? found.hindi : found.hinglish;
      },
      roleLabel: (role) => {
        const key = role.toLowerCase();
        const found = STATUS_MAP[key];
        if (found) return lang === 'hindi' ? found.hindi : found.hinglish;
        return role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      },
      agentInfo: (role) => AGENTS_I18N[role][lang],
    }),
    [lang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLanguage();
  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-navy-950 border border-slate-700/80 ${
        compact ? '' : 'shrink-0'
      }`}
    >
      <button
        type="button"
        onClick={() => setLang('hinglish')}
        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
          lang === 'hinglish'
            ? 'bg-gold-500 text-navy-950 font-semibold'
            : 'text-slate-300 hover:text-white'
        }`}
      >
        Hinglish
      </button>
      <button
        type="button"
        onClick={() => setLang('hindi')}
        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
          lang === 'hindi'
            ? 'bg-gold-500 text-navy-950 font-semibold'
            : 'text-slate-300 hover:text-white'
        }`}
      >
        हिंदी
      </button>
    </div>
  );
}
