(() => {
  if (window !== window.top) return;

  const path = location.pathname;
  const query = new URLSearchParams(location.search);
  const isList =
    /thread\.php/i.test(path) &&
    (query.has("fid") || query.has("stid")) &&
    !query.has("key") &&
    !query.get("favor");
  const isThread = /read\.php/i.test(path) && query.has("tid");
  if (!isList && !isThread) return;

  const html = document.documentElement;
  html.classList.add("nga-promax-pending");
  const origTitle = document.title || "";
  document.title = "飞书云文档";

  const FAVICON_ID = "nga-promax-favicon";
  let faviconWatch = null;
  let applyingFavicon = false;

  function faviconHref() {
    try {
      return chrome.runtime.getURL("icons/favicon.png");
    } catch {
      return "";
    }
  }

  function snapshotIcons() {
    let list = [];
    try {
      list = JSON.parse(html.dataset.ngaPromaxOrigIcons || "[]");
    } catch {
      list = [];
    }
    const known = new Set(list);
    document.querySelectorAll('link[rel*="icon"]').forEach((el) => {
      if (el.id === FAVICON_ID) return;
      const s = el.outerHTML;
      if (s && !known.has(s)) {
        known.add(s);
        list.push(s);
      }
    });
    html.dataset.ngaPromaxOrigIcons = JSON.stringify(list);
  }

  function applyFavicon() {
    if (applyingFavicon) return;
    const href = faviconHref();
    if (!href) return;
    const extras = [...document.querySelectorAll('link[rel*="icon"]')].filter(
      (el) => el.id !== FAVICON_ID
    );
    let ours = document.getElementById(FAVICON_ID);
    if (ours && ours.getAttribute("href") === href && extras.length === 0) return;
    applyingFavicon = true;
    snapshotIcons();
    extras.forEach((el) => el.remove());
    const parent = document.head || document.documentElement;
    if (!ours) {
      ours = document.createElement("link");
      ours.id = FAVICON_ID;
      ours.rel = "icon";
      ours.type = "image/png";
      parent.appendChild(ours);
    }
    ours.setAttribute("href", href);
    applyingFavicon = false;
  }

  function restoreFavicon() {
    faviconWatch?.disconnect();
    faviconWatch = null;
    document.getElementById(FAVICON_ID)?.remove();
    const raw = html.dataset.ngaPromaxOrigIcons;
    delete html.dataset.ngaPromaxOrigIcons;
    if (!raw) return;
    const parent = document.head || html;
    try {
      JSON.parse(raw).forEach((s) => parent.insertAdjacentHTML("beforeend", s));
    } catch {
      /* ignore */
    }
  }

  function lockFavicon() {
    applyFavicon();
    if (faviconWatch) return;
    const observe = (target) => {
      faviconWatch = new MutationObserver(applyFavicon);
      faviconWatch.observe(target, { childList: true, subtree: true });
    };
    if (document.head) {
      observe(document.head);
    } else {
      observe(html);
      const once = new MutationObserver(() => {
        if (!document.head) return;
        once.disconnect();
        faviconWatch?.disconnect();
        faviconWatch = null;
        observe(document.head);
        applyFavicon();
      });
      once.observe(html, { childList: true });
    }
  }

  window.NgaPromaxFavicon = { apply: applyFavicon, restore: restoreFavicon, lock: lockFavicon };
  lockFavicon();

  const boot = document.createElement("div");
  boot.id = "nga-promax-boot";
  boot.style.cssText =
    "position:fixed;inset:0;z-index:2147483646;display:flex;background:#fff";
  boot.innerHTML =
    '<div class="np-boot-aside"></div><div class="np-boot-main"><div class="np-boot-top"></div></div>';
  html.appendChild(boot);

  try {
    chrome.storage.local.get(["enabled", "darkMode"], (stored) => {
      if (stored.enabled === false) {
        html.classList.remove("nga-promax-pending");
        boot.remove();
        if (origTitle) document.title = origTitle;
        restoreFavicon();
        return;
      }
      if (stored.darkMode) html.dataset.ngaPromaxTheme = "dark";
    });
  } catch {
    /* 存储未就绪时保持遮罩，由主脚本收尾 */
  }
})();
