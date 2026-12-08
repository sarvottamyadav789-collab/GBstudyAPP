import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfig = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8')
);

const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

const PORT = 3000;
const HUB_TTL_MS = 25_000;
const POSTS_TTL_MS = 10_000;
const REACTION_EMOJIS = ['❤️', '🔥', '👏', '😢', '😮', '😁'];

interface CachedEntry<T> {
  data: T;
  etag: string;
  updatedAt: number;
}

let hubCache: CachedEntry<unknown> | null = null;
let hubInFlight: Promise<CachedEntry<unknown>> | null = null;

let postsCache: CachedEntry<unknown> | null = null;
let postsInFlight: Promise<CachedEntry<unknown>> | null = null;

function makeEtag(payload: unknown): string {
  const str = JSON.stringify(payload);
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `"gb-${(hash >>> 0).toString(36)}-${str.length}"`;
}

async function fetchHubFromFirestore(): Promise<CachedEntry<unknown>> {
  const [platSnap, bannerSnap, configSnap] = await Promise.all([
    getDocs(query(collection(db, 'custom_platforms'), orderBy('createdAt', 'desc'), limit(60))),
    getDocs(query(collection(db, 'carousel_banners'), orderBy('createdAt', 'desc'), limit(20))),
    getDoc(doc(db, 'app_config', 'main')),
  ]);

  const platforms = platSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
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
  });

  const banners = bannerSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      imageUrl: String(data.imageUrl || ''),
      title: data.title ? String(data.title) : undefined,
      linkUrl: data.linkUrl ? String(data.linkUrl) : undefined,
    };
  });

  const cfgData = configSnap.exists() ? configSnap.data() : null;
  const appConfig = cfgData
    ? {
        telegramTitle: String(cfgData.telegramTitle || 'Join @GBFreestudy'),
        telegramDescription: String(
          cfgData.telegramDescription ||
            'Get instant batch updates, new platform releases, and direct announcements on Telegram.'
        ),
        telegramUrl: String(cfgData.telegramUrl || 'https://t.me/GBFreestudy'),
        telegramPopupEnabled:
          typeof cfgData.telegramPopupEnabled === 'boolean' ? cfgData.telegramPopupEnabled : true,
        pinnedText: String(cfgData.pinnedText || 'THANKS FOR 1K ❤️🥰✨'),
        pinnedUrl: String(cfgData.pinnedUrl || 'https://t.me/GBFreestudy'),
        hubBadgeText: String(cfgData.hubBadgeText || 'ULTRA PLATFORM HUB'),
      }
    : null;

  const data = { platforms, banners, appConfig, syncedAt: Date.now() };
  return { data, etag: makeEtag(data), updatedAt: Date.now() };
}

async function fetchPostsFromFirestore(): Promise<CachedEntry<unknown>> {
  const postsSnap = await getDocs(
    query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(30))
  );

  const posts = postsSnap.docs.map((d) => {
    const data = d.data();
    const rawOptions = Array.isArray(data.options) ? data.options : [];
    const optionVotes = (data.optionVotes || {}) as Record<string, number>;
    const reactionCounts = (data.reactionCounts || {}) as Record<string, number>;

    return {
      id: d.id,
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
  });

  const data = { posts, syncedAt: Date.now() };
  return { data, etag: makeEtag(data), updatedAt: Date.now() };
}

async function getHubCached(forceRefresh = false): Promise<CachedEntry<unknown>> {
  const now = Date.now();
  if (!forceRefresh && hubCache && now - hubCache.updatedAt < HUB_TTL_MS) {
    return hubCache;
  }
  if (!hubInFlight) {
    hubInFlight = fetchHubFromFirestore()
      .then((entry) => {
        hubCache = entry;
        return entry;
      })
      .finally(() => {
        hubInFlight = null;
      });
  }
  return hubInFlight;
}

async function getPostsCached(forceRefresh = false): Promise<CachedEntry<unknown>> {
  const now = Date.now();
  if (!forceRefresh && postsCache && now - postsCache.updatedAt < POSTS_TTL_MS) {
    return postsCache;
  }
  if (!postsInFlight) {
    postsInFlight = fetchPostsFromFirestore()
      .then((entry) => {
        postsCache = entry;
        return entry;
      })
      .finally(() => {
        postsInFlight = null;
      });
  }
  return postsInFlight;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // High-scale shared RAM cache endpoint for 500K concurrent students
  app.get('/api/hub-data', async (req: Request, res: Response) => {
    try {
      const force = req.query.fresh === '1';
      const entry = await getHubCached(force);
      res.setHeader('ETag', entry.etag);
      res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
      if (req.headers['if-none-match'] === entry.etag) {
        res.status(304).end();
        return;
      }
      res.json(entry.data);
    } catch (err) {
      console.error('Failed /api/hub-data:', err);
      res.status(503).json({ error: 'Hub cache unavailable' });
    }
  });

  app.get('/api/posts', async (req: Request, res: Response) => {
    try {
      const force = req.query.fresh === '1';
      const entry = await getPostsCached(force);
      res.setHeader('ETag', entry.etag);
      res.setHeader('Cache-Control', 'public, max-age=8, stale-while-revalidate=30');
      if (req.headers['if-none-match'] === entry.etag) {
        res.status(304).end();
        return;
      }
      res.json(entry.data);
    } catch (err) {
      console.error('Failed /api/posts:', err);
      res.status(503).json({ error: 'Posts cache unavailable' });
    }
  });

  // Immediate cache invalidation triggered after Admin edits or student interactions
  app.post('/api/cache-bust', (req: Request, res: Response) => {
    const scope = typeof req.body?.scope === 'string' ? req.body.scope : 'all';
    if (scope === 'hub' || scope === 'all') {
      hubCache = null;
    }
    if (scope === 'posts' || scope === 'all') {
      postsCache = null;
    }
    res.json({ ok: true, scope });
  });

  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist'));

  if (!isProd) {
    // HMR is disabled in AI Studio; serve Vite's style/hot helpers without opening a failing WebSocket.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(`
const sheetsMap = new Map();
let lastInsertedStyle;

export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}

export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}

export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}

export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}

export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { maxAge: '1h' }));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GB STUDY server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
