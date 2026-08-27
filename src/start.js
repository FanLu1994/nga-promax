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
        return;
      }
      if (stored.darkMode) html.dataset.ngaPromaxTheme = "dark";
    });
  } catch {
    /* 存储未就绪时保持遮罩，由主脚本收尾 */
  }
})();
