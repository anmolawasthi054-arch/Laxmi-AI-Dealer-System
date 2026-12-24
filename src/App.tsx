import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  LayoutDashboard,
  Cpu,
  Users,
  Store,
  Film,
  MessageSquare,
  Download,
  Clock,
  CreditCard,
  LifeBuoy,
  BarChart3,
  History,
  LogOut,
  Menu,
  X,
  UserCog,
  PanelLeftClose,
  PanelLeftOpen,
  Globe,
} from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import { DEFAULT_PRODUCT_SETTINGS } from './lib/agents';
import { loadDealerDataset, verifyAndBootstrapAdmin } from './lib/firestoreService';
import { LanguageProvider, LanguageSwitcher, useLanguage, type NavGroupId } from './lib/i18n';
import type { AdminRecord, DealerDataset, NavSection } from './types';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { LaxmiEmblem } from './components/ui/LaxmiEmblem';
import { TricolorRibbon } from './components/ui/OfficialTrustBar';
import { CinemaProvider } from './components/CinemaBackdrop3D';
import { GlobalMissionSlideBar } from './components/GlobalMissionSlideBar';
import { LoginScreen } from './components/LoginScreen';
import { PublicShowcasePage } from './components/PublicShowcasePage';
import { DashboardView } from './components/views/DashboardView';
import { AiManagerView } from './components/views/AiManagerView';
import { LeadsView } from './components/views/LeadsView';
import { ShopsView } from './components/views/ShopsView';
import { MarketingView } from './components/views/MarketingView';
import { SalesView } from './components/views/SalesView';
import { DemoApkView } from './components/views/DemoApkView';
import { TrialsView } from './components/views/TrialsView';
import { SubscriptionsView } from './components/views/SubscriptionsView';
import { SupportView } from './components/views/SupportView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { ActivityLogsView } from './components/views/ActivityLogsView';
import { TeamView } from './components/views/TeamView';

const SIDEBAR_STORAGE_KEY = 'laxmi_sidebar_collapsed';

const EMPTY_DATASET: DealerDataset = {
  leads: [],
  shops: [],
  campaigns: [],
  demoApks: [],
  apkDistributions: [],
  trials: [],
  subscriptions: [],
  payments: [],
  conversations: [],
  tasks: [],
  supportTickets: [],
  activityLogs: [],
  agentRuns: [],
  productSettings: DEFAULT_PRODUCT_SETTINGS,
};

interface NavGroupConfig {
  id: NavGroupId;
  items: Array<{ id: NavSection; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'central_ai',
    items: [
      { id: 'dashboard', icon: LayoutDashboard },
      { id: 'ai_manager', icon: Cpu },
    ],
  },
  {
    id: 'leads_crm',
    items: [
      { id: 'leads', icon: Users },
      { id: 'shops', icon: Store },
    ],
  },
  {
    id: 'reels_ads',
    items: [{ id: 'marketing', icon: Film }],
  },
  {
    id: 'sales_demo',
    items: [
      { id: 'sales', icon: MessageSquare },
      { id: 'demo_apk', icon: Download },
    ],
  },
  {
    id: 'trials',
    items: [{ id: 'trials', icon: Clock }],
  },
  {
    id: 'payments',
    items: [{ id: 'subscriptions', icon: CreditCard }],
  },
  {
    id: 'support',
    items: [{ id: 'support', icon: LifeBuoy }],
  },
  {
    id: 'analytics',
    items: [
      { id: 'analytics', icon: BarChart3 },
      { id: 'logs', icon: History },
    ],
  },
  {
    id: 'admin',
    items: [{ id: 'team', icon: UserCog }],
  },
];

function DealerAppShell() {
  const { t, navLabel, navGroupLabel } = useLanguage();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [admin, setAdmin] = useState<AdminRecord | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [unauthorizedEmail, setUnauthorizedEmail] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [previewPublic, setPreviewPublic] = useState(false);

  const [section, setSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [dataset, setDataset] = useState<DealerDataset>(EMPTY_DATASET);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const refreshDataset = useCallback(async () => {
    if (!auth.currentUser) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const next = await loadDealerDataset();
      setDataset(next);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load records from Firestore.';
      setDataError(msg);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (current) => {
      setUser(current);
      setUnauthorizedEmail(null);
      setAuthError(null);
      if (!current) {
        setAdmin(null);
        setDataset(EMPTY_DATASET);
        setAuthReady(true);
        return;
      }
      try {
        const verifiedAdmin = await verifyAndBootstrapAdmin();
        if (!verifiedAdmin) {
          setAdmin(null);
          setUnauthorizedEmail(current.email ?? 'Unknown account');
        } else {
          setAdmin(verifiedAdmin);
          await refreshDataset();
        }
      } catch (err) {
        const rawMsg = err instanceof Error ? err.message : 'Failed to verify administrator access.';
        if (rawMsg.includes('permission-denied') || rawMsg.includes('Missing or insufficient permissions')) {
          setAuthError(
            t(
              `Firestore permission error (${current.email ?? ''}).\nCheck karein ki sahi Gmail (anmolawasthi054@gmail.com) se login hai aur Firestore Rules deployed hain.`,
              `Firestore अनुमति त्रुटि (${current.email ?? ''})।\nजांचें कि सही Gmail (anmolawasthi054@gmail.com) से लॉगिन है और Firestore नियम डिप्लॉय हैं।`
            )
          );
        } else if (rawMsg.includes('offline') || rawMsg.includes('unavailable')) {
          setAuthError(
            t(
              'Firestore server se connection nahi ban paya. Internet check karein aur page refresh karke dobara login karein.',
              'Firestore सर्वर से कनेक्शन नहीं बन पाया। इंटरनेट जांचें और पेज रिफ्रेश करके दोबारा लॉगिन करें।'
            )
          );
        } else {
          setAuthError(rawMsg);
        }
        setAdmin(null);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [refreshDataset, t]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    setUnauthorizedEmail(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user && !cred.user.emailVerified) {
        await cred.user.reload().catch(() => undefined);
      }
      if (cred.user && !cred.user.emailVerified) {
        setAuthError(
          t(
            'Aapka Google email verified nahi hai. Kripya verified Google admin account se sign in karein.',
            'आपका Google ईमेल सत्यापित नहीं है। कृपया सत्यापित Google एडमिन खाते से साइन इन करें।'
          )
        );
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      let message: string;
      if (code === 'auth/unauthorized-domain') {
        message = t(
          `Domain Authorized Nahi Hai (${code}).\nFirebase Console → Authentication → Settings → Authorized domains mein yeh hostname add karein:\n${host}`,
          `यह डोमेन अधिकृत नहीं है (${code})।\nFirebase Console → Authentication → Settings → Authorized domains में यह hostname जोड़ें:\n${host}`
        );
      } else if (code === 'auth/popup-blocked') {
        message = t(
          `Browser ne Google Sign-In popup block kar diya (${code}).\nAddress bar ke popup icon se popups "Allow" karein ya app ko naye tab mein kholkar login karein.`,
          `ब्राउज़र ने Google साइन-इन पॉपअप ब्लॉक कर दिया (${code})।\nएड्रेस बार के पॉपअप आइकन से पॉपअप "Allow" करें या ऐप को नए टैब में खोलकर लॉगिन करें।`
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        message = t(
          `Google Sign-In popup poora hone se pehle band ho gaya (${code}). Dobara "Google Se Continue Karein" dabayein.`,
          `Google साइन-इन पॉपअप पूरा होने से पहले बंद हो गया (${code})। कृपया दोबारा "Google से आगे बढ़ें" दबाएं।`
        );
      } else if (code === 'auth/operation-not-allowed') {
        message = t(
          `Firebase Console mein Google Sign-In enabled nahi hai (${code}). Authentication → Sign-in method → Google ON karein.`,
          `Firebase Console में Google साइन-इन चालू नहीं है (${code})। Authentication → Sign-in method → Google चालू करें।`
        );
      } else if (code === 'auth/network-request-failed') {
        message = t(
          `Internet ya browser extension ne Google login request rok di (${code}). Connection check karein aur dobara koshish karein.`,
          `इंटरनेट या ब्राउज़र एक्सटेंशन ने Google लॉगिन अनुरोध रोक दिया (${code})। कनेक्शन जांचें और पुनः प्रयास करें।`
        );
      } else {
        message = err instanceof Error ? err.message : t('Google sign-in fail ho gaya.', 'Google साइन-इन विफल हो गया।');
      }
      setAuthError(message);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-obsidian/55 backdrop-blur-sm flex flex-col items-center justify-center gap-4 p-6">
        <LaxmiEmblem size={48} />
        <div className="text-sm text-slate-200 font-medium">
          {t('Laxmi AI Dealer khul raha hai...', 'लक्ष्मी AI डीलर खुल रहा है...')}
        </div>
      </div>
    );
  }

  if (previewPublic) {
    return (
      <PublicShowcasePage
        onOpenAdminLogin={() => setPreviewPublic(false)}
      />
    );
  }

  if (!user || !admin) {
    if (!showAdminLogin) {
      return (
        <PublicShowcasePage
          onOpenAdminLogin={() => setShowAdminLogin(true)}
        />
      );
    }
    return (
      <LoginScreen
        loading={signingIn}
        error={authError}
        unauthorizedEmail={unauthorizedEmail}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onBackToPublic={() => setShowAdminLogin(false)}
      />
    );
  }

  const activeNavLabel = navLabel(section);
  const pendingApprovalCount =
    dataset.campaigns.filter((c) => c.approvalStatus === 'pending_approval').length +
    dataset.conversations.filter((c) => c.approvalStatus === 'pending_approval').length +
    dataset.agentRuns.filter((r) => r.approvalStatus === 'pending').length;

  const selectSection = (next: NavSection) => {
    setSection(next);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-100 flex">
      {/* Fixed Collapsible Desktop Sidebar — translucent so 3D movie backdrop shines softly through */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:h-screen lg:overflow-hidden z-40 bg-navy-950/90 backdrop-blur-md border-r border-slate-800/90 transition-[width] duration-200 print:hidden ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-64'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 px-4 border-b border-slate-800/80 flex items-center shrink-0 ${
            sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => selectSection('dashboard')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
          >
            <LaxmiEmblem size={32} />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="font-display text-sm font-semibold tracking-tight text-slate-50 truncate">
                  {t('Laxmi AI Dealer', 'लक्ष्मी AI डीलर')}
                </div>
                <div className="text-[11px] text-gold-400 truncate">
                  {t('Laxmi Mobile Shop APK', 'लक्ष्मी मोबाइल शॉप APK')}
                </div>
              </div>
            )}
          </button>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={t('Sidebar chhota karein', 'साइडबार छोटा करें')}
              title={t('Sidebar chhota karein', 'साइडबार छोटा करें')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-gold-300 hover:bg-navy-800 transition-colors cursor-pointer shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="px-2 pt-3 flex justify-center">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={t('Sidebar kholein', 'साइडबार खोलें')}
              title={t('Sidebar kholein', 'साइडबार खोलें')}
              className="p-2 rounded-lg text-slate-400 hover:text-gold-300 hover:bg-navy-800 transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Grouped Navigation */}
        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-pt-4 px-3 pt-4 pb-5 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.id} className="space-y-1">
              {!sidebarCollapsed && (
                <div className="px-2.5 pb-1 text-[11px] font-medium text-slate-400 whitespace-nowrap truncate">
                  {navGroupLabel(group.id)}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                const label = navLabel(item.id);
                const showQueueCount = item.id === 'ai_manager' && pendingApprovalCount > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    title={sidebarCollapsed ? label : undefined}
                    className={`w-full flex items-center gap-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      sidebarCollapsed ? 'justify-center px-2 py-2.5' : 'px-2.5 py-2'
                    } ${
                      active
                        ? 'bg-gold-500/15 text-gold-300 border border-gold-500/35'
                        : 'text-slate-300 border border-transparent hover:bg-navy-800/80 hover:text-white'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-gold-400' : 'text-slate-400'}`} />
                    {!sidebarCollapsed && (
                      <>
                        <span className="truncate flex-1 text-left">{label}</span>
                        {showQueueCount && (
                          <span className="text-[11px] font-mono tabular-nums font-semibold text-gold-300 shrink-0">
                            {pendingApprovalCount}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Admin Profile Footer */}
        <div className="px-3 py-3 border-t border-slate-800/80 shrink-0">
          {!sidebarCollapsed ? (
            <>
              <div className="px-1 text-xs font-medium text-slate-100 truncate">{admin.displayName}</div>
              <div className="px-1 text-[11px] text-slate-400 truncate font-mono">{admin.email}</div>
              <button
                type="button"
                onClick={handleSignOut}
                className="mt-2.5 w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-navy-800 hover:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t('Sign Out', 'साइन आउट')}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleSignOut}
              title={t('Sign Out', 'साइन आउट')}
              aria-label={t('Sign Out', 'साइन आउट')}
              className="w-full flex items-center justify-center p-2 rounded-lg border border-slate-700/80 text-slate-300 hover:bg-navy-800 hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Clean Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div
            className="fixed inset-0 bg-obsidian/80 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[84vw] bg-navy-950 border-r border-slate-800 text-slate-100 flex flex-col h-full overflow-hidden z-10">
            <div className="px-4 h-16 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <LaxmiEmblem size={32} />
                <div className="min-w-0">
                  <div className="font-display text-sm font-semibold text-slate-50 truncate">
                    {t('Laxmi AI Dealer', 'लक्ष्मी AI डीलर')}
                  </div>
                  <div className="text-[11px] text-gold-400 truncate">
                    {t('Laxmi Mobile Shop APK', 'लक्ष्मी मोबाइल शॉप APK')}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 cursor-pointer"
                aria-label={t('Menu band karein', 'मेनू बंद करें')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-pt-4 px-3 pt-4 pb-5 space-y-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.id} className="space-y-1">
                  <div className="px-2.5 pb-1 text-[11px] font-medium text-slate-400">
                    {navGroupLabel(group.id)}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.id;
                    const showQueueCount = item.id === 'ai_manager' && pendingApprovalCount > 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectSection(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-gold-500/15 text-gold-300 border border-gold-500/35'
                            : 'text-slate-200 border border-transparent hover:bg-navy-800'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-gold-400' : 'text-slate-400'}`} />
                        <span className="flex-1 text-left truncate">{navLabel(item.id)}</span>
                        {showQueueCount && (
                          <span className="text-xs font-mono tabular-nums font-semibold text-gold-300">
                            {pendingApprovalCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
            <div className="px-4 py-4 border-t border-slate-800 shrink-0">
              <div className="text-xs font-medium text-slate-100 truncate">{admin.displayName}</div>
              <div className="text-[11px] text-slate-400 truncate font-mono">{admin.email}</div>
              <button
                type="button"
                onClick={handleSignOut}
                className="mt-3 w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-navy-800 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t('Sign Out', 'साइन आउट')}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area — Offset matches collapsed/expanded fixed sidebar cleanly */}
      <div
        className={`flex-1 min-w-0 flex flex-col transition-[padding] duration-200 print:pl-0 ${
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        }`}
      >
        <div className="sticky top-0 z-30 bg-[#050c1a]/95 backdrop-blur-md border-b border-slate-800/90 print:hidden">
          <TricolorRibbon />
          <header className="h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label={t('Menu kholein', 'मेनू खोलें')}
                className="lg:hidden p-2 -ml-2 rounded-lg text-slate-200 hover:bg-navy-800 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-sm font-medium text-slate-200 truncate whitespace-nowrap">
                <span className="text-gold-400 font-semibold">{t('Laxmi AI Dealer', 'लक्ष्मी AI डीलर')}</span>
                <span className="text-slate-600 mx-2">/</span>
                <span>{activeNavLabel}</span>
              </span>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setPreviewPublic(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700/80 text-slate-200 hover:text-gold-300 hover:border-gold-500/40 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{t('Public Page', 'पब्लिक पेज')}</span>
              </button>
              <LanguageSwitcher />
            </div>
          </header>
        </div>

        {/* Global Top 3D Mission Slide Bar — runs on EVERY Admin page (same on Android & Desktop) */}
        <GlobalMissionSlideBar compact />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {dataError && (
            <div className="mb-5 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-xs text-rose-200">
              {dataError}
            </div>
          )}

          {section === 'dashboard' && (
            <DashboardView
              data={dataset}
              loading={loadingData}
              onRefresh={refreshDataset}
              onNavigate={selectSection}
            />
          )}
          {section === 'ai_manager' && (
            <AiManagerView
              data={dataset}
              onChanged={refreshDataset}
              onNavigate={selectSection}
            />
          )}
          {section === 'leads' && <LeadsView data={dataset} onChanged={refreshDataset} />}
          {section === 'shops' && <ShopsView data={dataset} onChanged={refreshDataset} />}
          {section === 'marketing' && (
            <MarketingView data={dataset} onChanged={refreshDataset} />
          )}
          {section === 'sales' && <SalesView data={dataset} onChanged={refreshDataset} />}
          {section === 'demo_apk' && <DemoApkView data={dataset} onChanged={refreshDataset} />}
          {section === 'trials' && <TrialsView data={dataset} onChanged={refreshDataset} />}
          {section === 'subscriptions' && (
            <SubscriptionsView data={dataset} onChanged={refreshDataset} />
          )}
          {section === 'support' && <SupportView data={dataset} onChanged={refreshDataset} />}
          {section === 'analytics' && <AnalyticsView data={dataset} />}
          {section === 'logs' && <ActivityLogsView data={dataset} />}
          {section === 'team' && <TeamView currentAdmin={admin} />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <CinemaProvider>
          <DealerAppShell />
        </CinemaProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
