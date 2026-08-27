(() => {
  if (window !== window.top) return;

  function clearPending() {
    document.documentElement.classList.remove("nga-promax-pending");
    document.getElementById("nga-promax-boot")?.remove();
  }

  function teardown() {
    document.documentElement.classList.remove("nga-promax-active");
    document.getElementById("nga-promax-root")?.remove();
    NgaPromaxOverlay.restoreTitle?.();
    clearPending();
  }

  const boot = async () => {
    try {
      const settings = await NgaPromaxSettings.load();
      if (!settings.enabled) {
        teardown();
        return;
      }
      if (!NgaPromaxParser.isBoardList() && !NgaPromaxParser.isThread()) {
        clearPending();
        return;
      }

      const tryMount = () => {
        if (NgaPromaxParser.isBoardList() && NgaPromaxOverlay.mountList(settings)) {
          clearPending();
          return true;
        }
        if (NgaPromaxParser.isThread() && NgaPromaxOverlay.mountThread(settings)) {
          clearPending();
          return true;
        }
        return false;
      };

      if (tryMount()) return;

      const observer = new MutationObserver(() => {
        try {
          if (tryMount()) observer.disconnect();
        } catch (err) {
          console.error("[NGA文档壳]", err);
          observer.disconnect();
          teardown();
        }
      });
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
      });
      setTimeout(() => {
        observer.disconnect();
        if (!document.getElementById("nga-promax-root")) teardown();
      }, 8000);
    } catch (err) {
      console.error("[NGA文档壳]", err);
      teardown();
    }
  };

  boot();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.enabled) return;
    location.reload();
  });
})();
