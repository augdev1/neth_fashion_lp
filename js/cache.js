(function () {
  const CACHE_NAME = "neth-fashion-v1";
  const STORAGE_KEY = "neth_fashion_cache_meta_v1";
  const TTL_MS = 1000 * 60 * 60 * 24; // 24h

  function getCacheMeta() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setCacheMeta(urls) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          updatedAt: Date.now(),
          count: urls.length
        })
      );
    } catch {
      // Ignore storage quota errors silently
    }
  }

  async function warmSilentCache() {
    if (!("caches" in window)) return;

    const meta = getCacheMeta();
    if (meta && Date.now() - meta.updatedAt < TTL_MS) {
      return;
    }

    const localAssets = [
      "./",
      "./index.html",
      "./catalogo.html",
      "./css/styles.css",
      "./js/data.js",
      "./js/app.js",
      "./assets/logo.svg"
    ];

    const externalAssets = [];
    if (window.NETH_CONFIG) {
      (window.NETH_CONFIG.heroImages || []).forEach((item) => {
        if (item && item.url) externalAssets.push(item.url);
      });
      (window.NETH_CONFIG.products || []).forEach((prod) => {
        if (prod && prod.image) externalAssets.push(prod.image);
      });
    }

    try {
      const cache = await caches.open(CACHE_NAME);

      await Promise.allSettled(
        localAssets.map(async (url) => {
          try {
            const res = await fetch(url, { cache: "no-cache" });
            if (res && res.ok) {
              await cache.put(url, res);
            }
          } catch {
            // Silent fail
          }
        })
      );

      await Promise.allSettled(
        externalAssets.map(async (url) => {
          try {
            const req = new Request(url, { mode: "no-cors" });
            const res = await fetch(req);
            if (res) {
              await cache.put(req, res);
            }
          } catch {
            // Silent fail
          }
        })
      );

      setCacheMeta([...localAssets, ...externalAssets]);
    } catch {
      // Silent fail
    }
  }

  if (document.readyState === "complete") {
    warmSilentCache();
  } else {
    window.addEventListener("load", warmSilentCache, { once: true });
  }
})();
