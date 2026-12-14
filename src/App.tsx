import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Compass,
  HeartHandshake,
  Languages,
  Megaphone,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import type {
  Language,
  MemberProfile,
  PayPalConfig,
  PlatformStats,
  SponsoredAd,
  ThemeMode,
} from './types';
import {
  checkIsAdmin,
  DEFAULT_PAYPAL_CONFIG,
  fetchActiveAdvertisements,
  firebaseInitError,
  getMyProfile,
  subscribeAuth,
  subscribePayPalConfig,
  subscribePlatformStats,
} from './firebase.js';
import { UI_TEXT } from './content/i18n';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LogoMark } from './components/LogoMark';
import { DiscoveryView } from './components/DiscoveryView';
import { SponsoredCardsView } from './components/SponsoredCardsView';
import { ProposalsCommitmentsView } from './components/ProposalsCommitmentsView';
import { GuideExplainerView } from './components/GuideExplainerView';
import { AccountSecurityView } from './components/AccountSecurityView';
import { AdminPanelView } from './components/AdminPanelView';
import { detectPayPalReturnParams } from './utils/paypal';

type AppTab = 'discover' | 'proposals' | 'sponsored' | 'guide' | 'account' | 'admin';

const DEFAULT_STATS: PlatformStats = {
  nextMaritalSeq: 1000,
  Total_Users: 0,
  Active_Users: 0,
  Total_Advertisements: 0,
  Active_Advertisements: 0,
  Total_Proposals: 0,
  Active_Commitments: 0,
};

function AppShell() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('af_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('af_lang');
    return saved === 'ar' ? 'ar' : 'en';
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('af_sidebar_collapsed') === 'true';
  });
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    return detectPayPalReturnParams().isPaidReturn ? 'sponsored' : 'discover';
  });

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUserProfile, setCurrentUserProfile] = useState<MemberProfile | null>(null);
  const [stats, setStats] = useState<PlatformStats>(DEFAULT_STATS);
  const [ads, setAds] = useState<SponsoredAd[]>([]);
  const [paypalConfig, setPaypalConfig] = useState<PayPalConfig>(DEFAULT_PAYPAL_CONFIG);
  const [preselectedSponsorTarget, setPreselectedSponsorTarget] =
    useState<MemberProfile | null>(null);

  const t = UI_TEXT[lang];

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('af_theme', theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('af_lang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('af_sidebar_collapsed', String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  const refreshProfile = useCallback(
    async (uid?: string | null) => {
      const targetUid = uid ?? authUser?.uid;
      if (!targetUid) {
        setCurrentUserProfile(null);
        return;
      }
      try {
        const profile = await getMyProfile(targetUid);
        setCurrentUserProfile(profile);
      } catch {
        setCurrentUserProfile(null);
      }
    },
    [authUser?.uid]
  );

  const refreshAds = useCallback(async () => {
    try {
      const res = await fetchActiveAdvertisements(100, null);
      setAds(res.items);
    } catch {
      // handled gracefully
    }
  }, []);

  useEffect(() => {
    const unsubAuth = subscribeAuth(async (user: any) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        const [adm] = await Promise.all([checkIsAdmin(), refreshProfile(user.uid)]);
        setIsAdmin(adm);
      } else {
        setIsAdmin(false);
        setCurrentUserProfile(null);
        setActiveTab((prev) => (prev === 'admin' ? 'discover' : prev));
      }
    });

    const unsubStats = subscribePlatformStats((nextStats: PlatformStats) => {
      setStats(nextStats);
    });

    const unsubPayPal = subscribePayPalConfig((nextCfg: PayPalConfig) => {
      setPaypalConfig(nextCfg);
    });

    refreshAds();

    return () => {
      unsubAuth();
      unsubStats();
      unsubPayPal();
    };
  }, [refreshProfile, refreshAds]);

  const navItems: { id: AppTab; label: string; mobileLabel: string; icon: typeof Compass }[] = [
    {
      id: 'discover',
      label: t.navDiscover,
      mobileLabel: lang === 'ar' ? 'بحث' : 'Match',
      icon: Compass,
    },
    {
      id: 'proposals',
      label: t.navProposals,
      mobileLabel: lang === 'ar' ? 'الطلبات' : 'Requests',
      icon: HeartHandshake,
    },
    {
      id: 'sponsored',
      label: t.navSponsored,
      mobileLabel: lang === 'ar' ? 'الرعاية' : 'Sponsor',
      icon: Megaphone,
    },
    {
      id: 'guide',
      label: t.navGuide,
      mobileLabel: lang === 'ar' ? 'الدليل' : 'Guide',
      icon: BookOpen,
    },
    {
      id: 'account',
      label: t.navAccount,
      mobileLabel: lang === 'ar' ? 'الملف' : 'Profile',
      icon: UserCheck,
    },
  ];

  if (isAdmin) {
    navItems.push({
      id: 'admin',
      label: t.navAdmin,
      mobileLabel: lang === 'ar' ? 'الإدارة' : 'Admin',
      icon: ShieldCheck,
    });
  }

  const handleAdRemoved = (adId: string) => {
    setAds((prev) => prev.filter((a) => a.adId !== adId));
  };

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] dark:bg-[#0D0E11] dark:text-[#F4F1EA] flex flex-col md:flex-row">
      {/* Collapsible Desktop & Tablet Sidebar */}
      <aside
        className={`hidden md:flex md:flex-col md:shrink-0 md:sticky md:top-0 md:h-screen z-40 border-e border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] justify-between transition-[width] duration-200 ${
          sidebarCollapsed ? 'md:w-20 p-4 items-center' : 'md:w-68 p-6'
        }`}
      >
        <div className={`space-y-7 ${sidebarCollapsed ? 'w-full flex flex-col items-center' : 'w-full'}`}>
          <div className={`flex items-center ${sidebarCollapsed ? 'flex-col gap-3' : 'justify-between gap-2'}`}>
            <button
              type="button"
              onClick={() => handleSelectTab('discover')}
              title={t.brandName}
              className="flex items-center gap-3 text-start min-w-0"
            >
              <LogoMark className="w-9 h-9 shrink-0" />
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <div className="font-display text-lg font-semibold tracking-wide whitespace-nowrap">
                    {t.brandName}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-zinc-400">{t.brandDomain}</div>
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-2 rounded-lg border border-stone-200 dark:border-zinc-800 text-stone-500 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900 transition-colors shrink-0"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          <nav className="space-y-1.5 w-full" aria-label="Primary navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center ${
                    sidebarCollapsed ? 'justify-center px-2.5' : 'gap-3 px-3.5'
                  } py-2.5 text-sm rounded-lg transition-colors text-start ${
                    active
                      ? 'bg-[#F4F0E8] dark:bg-[#1B1E25] text-[#1C1917] dark:text-[#E7D8B9] font-medium'
                      : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-5 border-t border-stone-200 dark:border-zinc-800 w-full">
          {!sidebarCollapsed && authReady && (
            <div className="text-xs text-stone-500 dark:text-zinc-400 truncate">
              {currentUserProfile
                ? `${currentUserProfile.Full_Name} · ${currentUserProfile.Marital_Status_ID}`
                : authUser
                ? `${authUser.email}${isAdmin ? ' · Admin' : ''}`
                : lang === 'ar'
                ? 'وضع التصفح العام'
                : 'Guest Browsing'}
            </div>
          )}

          <div className={`grid ${sidebarCollapsed ? 'grid-cols-1' : 'grid-cols-2'} gap-2`}>
            <button
              type="button"
              title={theme === 'dark' ? t.themeLight : t.themeDark}
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {!sidebarCollapsed && <span>{theme === 'dark' ? 'White' : 'Dark'}</span>}
            </button>

            <button
              type="button"
              title={t.langSwitch}
              onClick={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
            >
              <Languages className="w-3.5 h-3.5" />
              {!sidebarCollapsed && <span>{t.langSwitch}</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Top Header */}
      <header className="md:hidden sticky top-0 z-40 h-14 px-4 border-b border-stone-200 dark:border-zinc-800 bg-white/95 dark:bg-[#14161B]/95 backdrop-blur-xs flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleSelectTab('discover')}
          className="flex items-center gap-2.5 shrink-0"
        >
          <LogoMark className="w-7 h-7" />
          <span className="font-display text-base font-semibold tracking-wide whitespace-nowrap">
            {t.brandName}
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            aria-label="Toggle theme"
            className="p-2 rounded-lg border border-stone-200 dark:border-zinc-700"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 whitespace-nowrap"
          >
            {t.langSwitch}
          </button>
        </div>
      </header>

      {/* Main Content Area with Persistent In-Page Navigation Bar */}
      <div className="flex-1 min-w-0 flex flex-col">
        <nav
          aria-label="Platform section bar"
          className="sticky top-14 md:top-0 z-30 border-b border-stone-200 dark:border-zinc-800 bg-[#FBF9F5]/95 dark:bg-[#0D0E11]/95 backdrop-blur-xs px-4 sm:px-8 lg:px-10"
        >
          <div className="max-w-[1200px] flex items-center gap-1 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`flex items-center gap-2 px-3 py-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#8B5E2A] dark:border-[#D8B882] text-[#1C1917] dark:text-[#E7D8B9]'
                      : 'border-transparent text-stone-500 dark:text-zinc-400 hover:text-[#1C1917] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <main className="relative z-10 flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-8 pb-24 md:pb-12 max-w-[1200px] w-full">
          {firebaseInitError && (
            <div className="mb-6 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
              {firebaseInitError}
            </div>
          )}
          {activeTab === 'discover' && (
            <DiscoveryView
              lang={lang}
              stats={stats}
              ads={ads}
              currentUserProfile={currentUserProfile}
              currentUid={authUser?.uid ?? null}
              onRequireSignIn={() => handleSelectTab('account')}
              onAdRemoved={handleAdRemoved}
              onProposalSent={() => {}}
              onSponsorMember={(member) => {
                setPreselectedSponsorTarget(member);
                handleSelectTab('sponsored');
              }}
            />
          )}

          {activeTab === 'proposals' && (
            <ProposalsCommitmentsView
              lang={lang}
              currentUid={authUser?.uid ?? null}
              currentUserProfile={currentUserProfile}
              onRequireSignIn={() => handleSelectTab('account')}
              onStateChanged={() => refreshProfile()}
            />
          )}

          {activeTab === 'sponsored' && (
            <SponsoredCardsView
              lang={lang}
              ads={ads}
              paypalConfig={paypalConfig}
              currentUserProfile={currentUserProfile}
              currentUid={authUser?.uid ?? null}
              preselectedTarget={preselectedSponsorTarget}
              onRequireSignIn={() => handleSelectTab('account')}
              onAdsChanged={refreshAds}
              onAdRemoved={handleAdRemoved}
            />
          )}

          {activeTab === 'guide' && <GuideExplainerView lang={lang} />}

          {activeTab === 'account' && (
            <AccountSecurityView
              lang={lang}
              authUser={authUser}
              currentUserProfile={currentUserProfile}
              onProfileUpdated={async () => {
                await refreshProfile();
                await refreshAds();
                const adm = await checkIsAdmin();
                setIsAdmin(adm);
              }}
            />
          )}

          {activeTab === 'admin' && isAdmin && (
            <AdminPanelView
              lang={lang}
              isAdmin={isAdmin}
              paypalConfig={paypalConfig}
              onDataUpdated={refreshAds}
            />
          )}
        </main>
      </div>

      {/* Cross-Platform Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 min-h-16 pb-[env(safe-area-inset-bottom)] border-t border-stone-200 dark:border-zinc-800 bg-white/95 dark:bg-[#14161B]/95 backdrop-blur-xs grid ${
          isAdmin ? 'grid-cols-6' : 'grid-cols-5'
        }`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] leading-none transition-colors min-h-[44px] ${
                active
                  ? 'text-[#8B5E2A] dark:text-[#D8B882] font-semibold'
                  : 'text-stone-500 dark:text-zinc-400'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full px-0.5">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
