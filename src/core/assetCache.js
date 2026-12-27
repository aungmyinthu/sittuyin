// Persistent Browser Cache (CacheStorage API) for Production / GitHub Pages Assets
// - Caches GLBs, PBR textures, HDRI, UI images, music & SFX permanently on local disk
// - Automatically invalidates old caches whenever config.json's `exportedAt` changes
// - Shared seamlessly between index.html and codex.html

const CACHE_PREFIX = 'sittuyin-prod-assets-';

function makeCacheName(versionTag) {
  const safe = String(versionTag || 'v1').replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${CACHE_PREFIX}${safe}`;
}

function resolveAssetUrl(relPath) {
  const clean = String(relPath || '').replace(/^\.\//, '');
  return new URL(`./${clean}`, window.location.href).href;
}

export async function syncAssetCacheVersion(versionTag) {
  if (typeof caches === 'undefined') return;
  const targetName = makeCacheName(versionTag);
  try {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith(CACHE_PREFIX) && k !== targetName)
        .map((k) => caches.delete(k))
    );
  } catch (err) {
    console.warn('Asset cache version cleanup skipped:', err);
  }
}

export async function fetchCachedAssetBuffer(relPath, versionTag) {
  const url = resolveAssetUrl(relPath);
  if (typeof caches !== 'undefined') {
    const cacheName = makeCacheName(versionTag);
    try {
      const cache = await caches.open(cacheName);
      const cached = await cache.match(url);
      if (cached && cached.ok) {
        return { buffer: await cached.arrayBuffer(), fromCache: true };
      }
      const resp = await fetch(url);
      if (!resp.ok) return { buffer: null, fromCache: false };
      try {
        await cache.put(url, resp.clone());
      } catch {
        // Storage quota full or opaque response — still return fetched buffer cleanly
      }
      return { buffer: await resp.arrayBuffer(), fromCache: false };
    } catch {
      // Fallback to plain fetch if CacheStorage is blocked (e.g. private browsing)
    }
  }

  const resp = await fetch(url);
  if (!resp.ok) return { buffer: null, fromCache: false };
  return { buffer: await resp.arrayBuffer(), fromCache: false };
}

export async function getAssetCacheStats(versionTag) {
  const cacheName = makeCacheName(versionTag);
  if (typeof caches === 'undefined') return { cacheName, cachedCount: 0 };
  try {
    const cache = await caches.open(cacheName);
    const reqs = await cache.keys();
    return { cacheName, cachedCount: reqs.length };
  } catch {
    return { cacheName, cachedCount: 0 };
  }
}
