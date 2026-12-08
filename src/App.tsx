import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  FieldPath,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { ArrowRight, Home, Layers, Search, User } from 'lucide-react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { CosmicBackground } from './components/CosmicBackground';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PlatformLogo } from './components/PlatformLogo';
import { PlatformViewer } from './components/PlatformViewer';
import { PostsFeed } from './components/PostsFeed';
import { ProfileModal } from './components/ProfileModal';
import { PromoBannerCarousel } from './components/PromoBannerCarousel';
import { SplashScreen } from './components/SplashScreen';
import { TelegramModal } from './components/TelegramModal';
import { WelcomeScreen } from './components/WelcomeScreen';
import {
  ADMIN_EMAIL,
  auth,
  bustServerCache,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  AppConfig,
  AppScreen,
  CarouselBannerItem,
  HubTab,
  PlatformItem,
  PostItem,
  UserProfile,
} from './types';

const STORAGE_USER_KEY = 'gb_study_user_v1';
const STORAGE_VOTES_KEY = 'gb_study_votes_v1';
const STORAGE_REACTIONS_KEY = 'gb_study_reactions_v1';
const STORAGE_HUB_CACHE_KEY = 'gb_study_hub_cache_v1';
const STORAGE_POSTS_CACHE_KEY = 'gb_study_posts_cache_v1';

const DEFAULT_APP_CONFIG: AppConfig = {
  telegramTitle: 'Join @GBFreestudy',
  telegramDescription:
    'Get instant batch updates, new platform releases, and direct announcements on Telegram.',
  telegramUrl: 'https://t.me/GBFreestudy',
  telegramPopupEnabled: true,
  pinnedText: 'THANKS FOR 1K ❤️🥰✨',
  pinnedUrl: 'https://t.me/GBFreestudy',
  hubBadgeText: 'ULTRA PLATFORM HUB',
};

const REACTION_EMOJIS = ['❤️', '🔥', '👏', '😢', '😮', '😁'];

interface HubLocalCache {
  platforms: PlatformItem[];
  banners: CarouselBannerItem[];
  appConfig: AppConfig;
}

function readLocalHubCache(): HubLocalCache | null {
  try {
    const raw = localStorage.getItem(STORAGE_HUB_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HubLocalCache>;
    return {
      platforms: Array.isArray(parsed.platforms) ? parsed.platforms : [],
      banners: Array.isArray(parsed.banners) ? parsed.banners : [],
      appConfig: parsed.appConfig ? { ...DEFAULT_APP_CONFIG, ...parsed.appConfig } : DEFAULT_APP_CONFIG,
    };
  } catch {
    return null;
  }
}

function readLocalPostsCache(): PostItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_POSTS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PostItem[]) : [];
  } catch {
    return [];
  }
}

function mapPlatformDoc(id: string, data: Record<string, unknown>): PlatformItem {
  return {
    id,
    name: String(data.name || ''),
    subtitle: data.subtitle ? String(data.subtitle) : undefined,
    category: 'Added by Admin',
    logoType: 'custom',
    accentColor: '#38bdf8',
    portalBrand: String(data.name || ''),
    batches: [],
    url: String(data.url || ''),
    iconUrl: String(data.iconUrl || ''),
    openMode: data.openMode === 'same_tab' ? 'same_tab' : 'in_app',
    isPermanentCustom: true,
  };
}

function mapBannerDoc(id: string, data: Record<string, unknown>): CarouselBannerItem {
  return {
    id,
    imageUrl: String(data.imageUrl || ''),
    title: data.title ? String(data.title) : undefined,
    linkUrl: data.linkUrl ? String(data.linkUrl) : undefined,
  };
}

function mapPostDoc(id: string, data: Record<string, unknown>): PostItem {
  const rawOptions = Array.isArray(data.options) ? data.options : [];
  const optionVotes = (data.optionVotes || {}) as Record<string, number>;
  const reactionCounts = (data.reactionCounts || {}) as Record<string, number>;

  return {
    id,
    time: String(data.timeLabel || ''),
    dateGroup: data.dateLabel ? String(data.dateLabel) : undefined,
    isPoll: Boolean(data.isPoll),
    isCloud: true,
    title: String(data.title || ''),
    body: data.body ? String(data.body) : undefined,
    options: rawOptions.map((opt: { id: string; label: string }) => ({
      id: String(opt.id),
      label: String(opt.label),
      votes: Number(optionVotes[opt.id] ?? 0),
    })),
    totalVotes: Number(data.totalVotes ?? 0),
    reactions: REACTION_EMOJIS.map((emoji) => ({
      emoji,
      count: Number(reactionCounts[emoji] ?? 0),
    })),
    comments: [],
  };
}

function mapAppConfigDoc(data: Record<string, unknown>): AppConfig {
  return {
    telegramTitle: String(data.telegramTitle || DEFAULT_APP_CONFIG.telegramTitle),
    telegramDescription: String(
      data.telegramDescription || DEFAULT_APP_CONFIG.telegramDescription
    ),
    telegramUrl: String(data.telegramUrl || DEFAULT_APP_CONFIG.telegramUrl),
    telegramPopupEnabled:
      typeof data.telegramPopupEnabled === 'boolean'
        ? data.telegramPopupEnabled
        : DEFAULT_APP_CONFIG.telegramPopupEnabled,
    pinnedText: String(data.pinnedText || DEFAULT_APP_CONFIG.pinnedText),
    pinnedUrl: String(data.pinnedUrl || DEFAULT_APP_CONFIG.pinnedUrl),
    hubBadgeText: String(data.hubBadgeText || DEFAULT_APP_CONFIG.hubBadgeText),
  };
}

function generateHandle(name: string): string {
  const clean =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 12) || 'student';
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 0xfffff;
  }
  const hex = (hash + 0x571ef).toString(16).slice(0, 5);
  return `@${clean}_${hex}`;
}

export default function App() {
  const initialHubCache = useMemo(() => readLocalHubCache(), []);

  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_USER_KEY);
      return saved ? (JSON.parse(saved) as UserProfile) : null;
    } catch {
      return null;
    }
  });

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [screen, setScreen] = useState<AppScreen>('splash');
  const [activeTab, setActiveTab] = useState<HubTab>('platforms');
  const [platformSearch, setPlatformSearch] = useState('');
  const [showTelegramPopup, setShowTelegramPopup] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(
    () => window.location.hash === '#admin' || window.location.search.includes('admin=1')
  );
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Instant hydrated + server-cached synced states
  const [customPlatforms, setCustomPlatforms] = useState<PlatformItem[]>(
    () => initialHubCache?.platforms ?? []
  );
  const [carouselBanners, setCarouselBanners] = useState<CarouselBannerItem[]>(
    () => initialHubCache?.banners ?? []
  );
  const [cloudPosts, setCloudPosts] = useState<PostItem[]>(() => readLocalPostsCache());
  const [appConfig, setAppConfig] = useState<AppConfig>(
    () => initialHubCache?.appConfig ?? DEFAULT_APP_CONFIG
  );

  const lastHubSyncRef = useRef<number>(0);
  const lastPostsSyncRef = useRef<number>(0);

  // Clear any legacy built-in local posts cache
  useEffect(() => {
    localStorage.removeItem('gb_study_posts_v1');
  }, []);

  const persistHubCache = useCallback(
    (platforms: PlatformItem[], banners: CarouselBannerItem[], config: AppConfig) => {
      try {
        localStorage.setItem(
          STORAGE_HUB_CACHE_KEY,
          JSON.stringify({ platforms, banners, appConfig: config })
        );
      } catch {
        // Ignore storage quota errors cleanly
      }
    },
    []
  );

  const persistPostsCache = useCallback((posts: PostItem[]) => {
    try {
      localStorage.setItem(STORAGE_POSTS_CACHE_KEY, JSON.stringify(posts));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, []);

  const [votedOptions, setVotedOptions] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_VOTES_KEY);
      return saved ? (JSON.parse(saved) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  const [userReactions, setUserReactions] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_REACTIONS_KEY);
      return saved ? (JSON.parse(saved) as Record<string, string[]>) : {};
    } catch {
      return {};
    }
  });

  const isAuthorizedAdmin =
    Boolean(firebaseUser) &&
    firebaseUser?.emailVerified === true &&
    firebaseUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  // 1. Firebase Auth Readiness Gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // 2. Scalable Shared Edge/RAM Cache Fetchers (500K Student Read Protection)
  const loadHubData = useCallback(
    async (force = false) => {
      try {
        const res = await fetch(force ? '/api/hub-data?fresh=1' : '/api/hub-data');
        if (res.ok) {
          const payload = (await res.json()) as {
            platforms?: PlatformItem[];
            banners?: CarouselBannerItem[];
            appConfig?: AppConfig | null;
          };
          const nextPlatforms = Array.isArray(payload.platforms) ? payload.platforms : [];
          const nextBanners = Array.isArray(payload.banners) ? payload.banners : [];
          const nextConfig = payload.appConfig
            ? { ...DEFAULT_APP_CONFIG, ...payload.appConfig }
            : DEFAULT_APP_CONFIG;

          setCustomPlatforms(nextPlatforms);
          setCarouselBanners(nextBanners);
          setAppConfig(nextConfig);
          persistHubCache(nextPlatforms, nextBanners, nextConfig);
          lastHubSyncRef.current = Date.now();
          return;
        }
      } catch {
        // Fallback directly to Firestore (uses local IndexedDB cache when available)
      }

      try {
        const [platSnap, bannerSnap, cfgSnap] = await Promise.all([
          getDocs(query(collection(db, 'custom_platforms'), orderBy('createdAt', 'desc'), limit(60))),
          getDocs(query(collection(db, 'carousel_banners'), orderBy('createdAt', 'desc'), limit(20))),
          getDoc(doc(db, 'app_config', 'main')),
        ]);
        const nextPlatforms = platSnap.docs.map((d) => mapPlatformDoc(d.id, d.data()));
        const nextBanners = bannerSnap.docs.map((d) => mapBannerDoc(d.id, d.data()));
        const nextConfig = cfgSnap.exists()
          ? mapAppConfigDoc(cfgSnap.data())
          : DEFAULT_APP_CONFIG;

        setCustomPlatforms(nextPlatforms);
        setCarouselBanners(nextBanners);
        setAppConfig(nextConfig);
        persistHubCache(nextPlatforms, nextBanners, nextConfig);
        lastHubSyncRef.current = Date.now();
      } catch (err) {
        console.error('Hub fallback sync error:', err);
      }
    },
    [persistHubCache]
  );

  const loadPostsData = useCallback(
    async (force = false) => {
      try {
        const res = await fetch(force ? '/api/posts?fresh=1' : '/api/posts');
        if (res.ok) {
          const payload = (await res.json()) as { posts?: PostItem[] };
          const nextPosts = Array.isArray(payload.posts) ? payload.posts : [];
          setCloudPosts(nextPosts);
          persistPostsCache(nextPosts);
          lastPostsSyncRef.current = Date.now();
          return;
        }
      } catch {
        // Fallback directly to Firestore
      }

      try {
        const snap = await getDocs(
          query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(30))
        );
        const nextPosts = snap.docs.map((d) => mapPostDoc(d.id, d.data()));
        setCloudPosts(nextPosts);
        persistPostsCache(nextPosts);
        lastPostsSyncRef.current = Date.now();
      } catch (err) {
        console.error('Posts fallback sync error:', err);
      }
    },
    [persistPostsCache]
  );

  // Initial Hub load + foreground revalidation (NO persistent WebSocket listeners for 500K students)
  useEffect(() => {
    if (isAuthorizedAdmin) return;
    void loadHubData(false);

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastHubSyncRef.current > 30_000) {
        void loadHubData(false);
      }
      if (activeTab === 'posts' && now - lastPostsSyncRef.current > 15_000) {
        void loadPostsData(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isAuthorizedAdmin, activeTab, loadHubData, loadPostsData]);

  // Lazy-load Posts ONLY when student opens Posts tab or Admin opens panel
  useEffect(() => {
    if (isAuthorizedAdmin) return;
    if (activeTab === 'posts' || showAdminPanel) {
      if (Date.now() - lastPostsSyncRef.current > 8_000) {
        void loadPostsData(false);
      }
    }
  }, [activeTab, showAdminPanel, isAuthorizedAdmin, loadPostsData]);

  // 3. Live Real-Time Listeners ONLY for Verified Admin Session (zero read amplification for 500K students)
  useEffect(() => {
    if (!authReady || !isAuthorizedAdmin) return;

    const unsubPlatforms = onSnapshot(
      query(collection(db, 'custom_platforms'), orderBy('createdAt', 'desc'), limit(60)),
      (snap) => {
        const items = snap.docs.map((d) => mapPlatformDoc(d.id, d.data()));
        setCustomPlatforms(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'custom_platforms');
      }
    );

    const unsubBanners = onSnapshot(
      query(collection(db, 'carousel_banners'), orderBy('createdAt', 'desc'), limit(20)),
      (snap) => {
        const items = snap.docs.map((d) => mapBannerDoc(d.id, d.data()));
        setCarouselBanners(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'carousel_banners');
      }
    );

    const unsubPosts = onSnapshot(
      query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(30)),
      (snap) => {
        const items = snap.docs.map((d) => mapPostDoc(d.id, d.data()));
        setCloudPosts(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'posts');
      }
    );

    const unsubConfig = onSnapshot(
      doc(db, 'app_config', 'main'),
      (snap) => {
        if (!snap.exists()) return;
        setAppConfig(mapAppConfigDoc(snap.data()));
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'app_config/main');
      }
    );

    return () => {
      unsubPlatforms();
      unsubBanners();
      unsubPosts();
      unsubConfig();
    };
  }, [authReady, isAuthorizedAdmin]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_USER_KEY);
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_VOTES_KEY, JSON.stringify(votedOptions));
  }, [votedOptions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_REACTIONS_KEY, JSON.stringify(userReactions));
  }, [userReactions]);

  useEffect(() => {
    if (screen !== 'hub' || !user) return;
    const interval = setInterval(() => {
      setUser((prev) => (prev ? { ...prev, studySeconds: prev.studySeconds + 15 } : prev));
    }, 15000);
    return () => clearInterval(interval);
  }, [screen, Boolean(user)]);

  const handleSplashComplete = useCallback(() => {
    if (user) {
      setScreen('hub');
      if (appConfig.telegramPopupEnabled) {
        setShowTelegramPopup(true);
      }
    } else {
      setScreen('welcome');
    }
  }, [user, appConfig.telegramPopupEnabled]);

  const handleWelcomeContinue = (name: string) => {
    const newUser: UserProfile = {
      name,
      handle: generateHandle(name),
      appsOpened: 0,
      studySeconds: 60,
    };
    setUser(newUser);
    setScreen('hub');
    if (appConfig.telegramPopupEnabled) {
      setShowTelegramPopup(true);
    }
  };

  const handleOpenPlatform = (platform: PlatformItem) => {
    setUser((prev) => (prev ? { ...prev, appsOpened: prev.appsOpened + 1 } : prev));
    if (platform.openMode === 'same_tab' && platform.url) {
      window.location.assign(platform.url);
      return;
    }
    setSelectedPlatform(platform);
  };

  const handleRefresh = async () => {
    setShowProfileModal(false);
    await Promise.all([loadHubData(true), loadPostsData(true)]);
    setToastMessage('Platforms & Banners synced');
    setTimeout(() => setToastMessage(null), 2200);
  };

  const handleLogout = () => {
    setShowProfileModal(false);
    setUser(null);
    setScreen('welcome');
  };

  const allPosts = cloudPosts;

  // Concurrent-safe atomic poll voting (no lost writes under 500K simultaneous users)
  const handleVote = async (postId: string, optionId: string) => {
    const prevVote = votedOptions[postId];
    if (prevVote === optionId) return;

    const targetPost = allPosts.find((p) => p.id === postId);
    if (!targetPost || !targetPost.options) return;

    const prevOptionCount = prevVote
      ? targetPost.options.find((o) => o.id === prevVote)?.votes ?? 0
      : 0;

    // Optimistic UI update + local cache
    setVotedOptions((prev) => ({ ...prev, [postId]: optionId }));
    setCloudPosts((prev) => {
      const updated = prev.map((post) => {
        if (post.id !== postId || !post.options) return post;
        return {
          ...post,
          totalVotes: prevVote ? post.totalVotes ?? 0 : (post.totalVotes ?? 0) + 1,
          options: post.options.map((opt) => {
            if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
            if (prevVote && opt.id === prevVote) {
              return { ...opt, votes: Math.max(0, opt.votes - 1) };
            }
            return opt;
          }),
        };
      });
      persistPostsCache(updated);
      return updated;
    });

    try {
      const updates: Record<string, unknown> = {
        [`optionVotes.${optionId}`]: increment(1),
      };
      if (prevVote) {
        if (prevOptionCount > 0) {
          updates[`optionVotes.${prevVote}`] = increment(-1);
        }
      } else {
        updates.totalVotes = increment(1);
      }

      await updateDoc(doc(db, 'posts', postId), updates);
      void bustServerCache('posts');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `posts/${postId}`);
    }
  };

  // Concurrent-safe atomic emoji reactions
  const handleReact = async (postId: string, emoji: string) => {
    const current = userReactions[postId] ?? [];
    const alreadyReacted = current.includes(emoji);
    const delta = alreadyReacted ? -1 : 1;

    const targetPost = allPosts.find((p) => p.id === postId);
    if (!targetPost) return;

    const existingCount = targetPost.reactions.find((r) => r.emoji === emoji)?.count ?? 0;

    setUserReactions((prev) => ({
      ...prev,
      [postId]: alreadyReacted ? current.filter((e) => e !== emoji) : [...current, emoji],
    }));

    setCloudPosts((prev) => {
      const updated = prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          reactions: post.reactions.map((r) =>
            r.emoji === emoji ? { ...r, count: Math.max(0, r.count + delta) } : r
          ),
        };
      });
      persistPostsCache(updated);
      return updated;
    });

    if (delta < 0 && existingCount <= 0) return;

    try {
      await updateDoc(
        doc(db, 'posts', postId),
        new FieldPath('reactionCounts', emoji),
        increment(delta)
      );
      void bustServerCache('posts');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `posts/${postId}`);
    }
  };

  const handleAddComment = async (postId: string, text: string) => {
    if (!user) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const targetPost = allPosts.find((p) => p.id === postId);
    if (!targetPost) return;

    try {
      await addDoc(collection(db, 'private_comments'), {
        postId,
        postTitle: targetPost.title.slice(0, 300),
        authorName: user.name.slice(0, 80),
        text: text.slice(0, 800),
        timeLabel: timeStr,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'private_comments');
    }
  };

  const combinedPlatforms = customPlatforms;

  const filteredPlatforms = useMemo(() => {
    const q = platformSearch.trim().toLowerCase();
    if (!q) return combinedPlatforms;
    return combinedPlatforms.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.subtitle?.toLowerCase().includes(q) ?? false)
    );
  }, [combinedPlatforms, platformSearch]);

  return (
    <div className="relative min-h-dvh w-full bg-[#060913] text-white">
      <CosmicBackground intenseGlow={screen !== 'hub'} />
      <OfflineIndicator />

      {/* Mobile App Shell */}
      <div className="relative z-10 mx-auto min-h-dvh w-full max-w-[440px] sm:border-x sm:border-white/[0.06]">
        {screen === 'splash' && <SplashScreen onComplete={handleSplashComplete} />}

        {screen === 'welcome' && <WelcomeScreen onContinue={handleWelcomeContinue} />}

        {screen === 'hub' && user && (
          <div className="flex min-h-dvh flex-col">
            {/* Top Sticky Header Bar — Shown on Platforms tab */}
            {activeTab === 'platforms' && (
              <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.06] bg-[#080d1a]/92 px-4 py-2.5 backdrop-blur-xl">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#060913] shadow">
                    <img
                      src="/gb-study-icon.png"
                      alt="GB STUDY"
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="min-w-0 leading-tight">
                    <div className="font-display text-[17px] font-extrabold tracking-tight truncate">
                      <span className="text-white">GB </span>
                      <span className="text-[#38bdf8]">STUDY</span>
                    </div>
                    <p className="text-[10px] font-bold tracking-[0.16em] text-slate-400 uppercase truncate">
                      GB FREE STUDY
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  aria-label="Open student profile"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#171e2e] text-slate-200 transition-colors hover:bg-white/[0.14] active:scale-95 cursor-pointer"
                >
                  <User className="h-4.5 w-4.5" />
                </button>
              </header>
            )}

            {/* Main Content */}
            <main className="flex-1">
              {activeTab === 'platforms' ? (
                <div className="space-y-5 px-4 pb-28 pt-3.5">
                  {/* Promotional / 16:9 Admin Banner Carousel */}
                  <PromoBannerCarousel
                    banners={carouselBanners}
                    telegramUrl={appConfig.telegramUrl}
                  />

                  {/* Ultra Platform Hub Heading */}
                  <div className="pt-0.5 text-center">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#0d1322] px-4 py-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#38bdf8]" />
                      <span className="text-[10px] font-bold tracking-[0.18em] text-slate-300 uppercase">
                        {appConfig.hubBadgeText}
                      </span>
                    </div>

                    <h1 className="mt-3 font-display text-[26px] font-extrabold tracking-tight text-white">
                      Choose Your{' '}
                      <span className="bg-gradient-to-r from-[#38bdf8] to-[#818cf8] bg-clip-text text-transparent">
                        Platform
                      </span>
                    </h1>
                  </div>

                  {/* Search Input */}
                  <div className="flex items-center gap-3 rounded-2xl border border-white/[0.09] bg-[#0d1322]/95 px-4 py-3.5 transition-colors focus-within:border-cyan-500/45">
                    <Search className="h-4.5 w-4.5 shrink-0 text-slate-400" />
                    <input
                      type="text"
                      value={platformSearch}
                      onChange={(e) => setPlatformSearch(e.target.value)}
                      placeholder="Search platforms, notes, features..."
                      className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
                    />
                  </div>

                  {/* Platform Cards List */}
                  <div className="space-y-3">
                    {filteredPlatforms.length === 0 ? (
                      <div className="rounded-3xl border border-white/10 bg-[#0e131e]/85 p-8 text-center">
                        <p className="text-sm font-medium text-slate-400">
                          {platformSearch.trim()
                            ? `No platforms match "${platformSearch}"`
                            : 'Abhi koi platform add nahi hua hai. Admin Panel se naye platforms add karein.'}
                        </p>
                      </div>
                    ) : (
                      filteredPlatforms.map((platform) => (
                        <button
                          key={platform.id}
                          type="button"
                          onClick={() => handleOpenPlatform(platform)}
                          className="flex min-h-[108px] w-full items-center justify-between gap-3.5 rounded-[22px] border border-white/[0.08] bg-[#0e131e]/95 px-4 py-5 text-left shadow-[0_6px_20px_rgba(0,0,0,0.35)] transition-all hover:border-cyan-500/35 active:scale-[0.985] cursor-pointer"
                        >
                          <div className="flex min-w-0 items-center gap-4">
                            <PlatformLogo
                              logoType={platform.logoType}
                              name={platform.name}
                              iconUrl={platform.iconUrl}
                              size="md"
                            />
                            <div className="min-w-0">
                              <h2 className="truncate font-display text-[16px] font-bold tracking-tight text-white">
                                {platform.name}
                              </h2>
                              {platform.subtitle && (
                                <p className="mt-1 truncate text-xs text-slate-400">
                                  {platform.subtitle}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cyan-500/20 bg-[#121c2c] text-[#38bdf8]">
                            <ArrowRight className="h-4.5 w-4.5" />
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <PostsFeed
                  posts={allPosts}
                  user={user}
                  appConfig={appConfig}
                  votedOptions={votedOptions}
                  userReactions={userReactions}
                  onVote={handleVote}
                  onReact={handleReact}
                  onAddComment={handleAddComment}
                  onRefresh={() => loadPostsData(true)}
                />
              )}
            </main>

            {/* Bottom Floating Pill Dock */}
            <nav
              aria-label="Primary Navigation"
              className="fixed bottom-3.5 left-3.5 right-3.5 z-30 mx-auto max-w-[412px] rounded-full border border-white/[0.1] bg-[#0c111d]/95 px-2 py-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.85)] backdrop-blur-xl"
            >
              <div className="grid grid-cols-2 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('platforms')}
                  className={`mx-auto flex w-full max-w-[156px] flex-col items-center justify-center rounded-full py-1.5 transition-colors cursor-pointer ${
                    activeTab === 'platforms'
                      ? 'bg-[#162238] text-[#38bdf8]'
                      : 'text-[#8a94a6] hover:text-slate-200'
                  }`}
                >
                  <Home className="h-[19px] w-[19px]" />
                  <span className="mt-0.5 text-[11px] font-semibold tracking-tight">Platforms</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('posts')}
                  className={`mx-auto flex w-full max-w-[156px] flex-col items-center justify-center rounded-full py-1.5 transition-colors cursor-pointer ${
                    activeTab === 'posts'
                      ? 'bg-[#162238] text-[#38bdf8]'
                      : 'text-[#8a94a6] hover:text-slate-200'
                  }`}
                >
                  <Layers className="h-[19px] w-[19px]" />
                  <span className="mt-0.5 text-[11px] font-semibold tracking-tight">Posts</span>
                </button>
              </div>
            </nav>

            {/* Modals & In-App Platform Viewer */}
            <TelegramModal
              isOpen={showTelegramPopup}
              onClose={() => setShowTelegramPopup(false)}
              appConfig={appConfig}
            />

            <ProfileModal
              isOpen={showProfileModal}
              user={user}
              telegramUrl={appConfig.telegramUrl}
              onClose={() => setShowProfileModal(false)}
              onRefresh={handleRefresh}
              onLogout={handleLogout}
              onOpenAdmin={() => {
                setShowProfileModal(false);
                setShowAdminPanel(true);
              }}
            />

            <PlatformViewer
              platform={selectedPlatform}
              onClose={() => setSelectedPlatform(null)}
            />

            {/* Toast Notification */}
            {toastMessage && (
              <div className="fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-cyan-400/30 bg-[#101c33]/95 px-4 py-2 text-xs font-semibold text-cyan-200 shadow-lg backdrop-blur-md">
                {toastMessage}
              </div>
            )}
          </div>
        )}

        {/* Admin Panel Modal (accessible from Profile Modal or #admin) */}
        <AdminPanelModal
          isOpen={showAdminPanel}
          onClose={() => setShowAdminPanel(false)}
          firebaseUser={firebaseUser}
          authReady={authReady}
          customPlatforms={customPlatforms}
          carouselBanners={carouselBanners}
          cloudPosts={cloudPosts}
          appConfig={appConfig}
        />
      </div>
    </div>
  );
}
