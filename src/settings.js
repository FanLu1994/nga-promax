const NgaPromaxSettings = (() => {
  const DEFAULTS = {
    enabled: true,
    collapseImages: true,
    hideAllImages: false,
    autoload: true,
    simpleReply: true,
    blockEnabled: true,
    keywordEnabled: true,
    darkMode: false,
    blockedUsers: [],
    keywords: [],
  };

  async function load() {
    const stored = await chrome.storage.local.get(Object.keys(DEFAULTS));
    const merged = { ...DEFAULTS, ...stored };
    if (!Array.isArray(merged.blockedUsers)) merged.blockedUsers = [];
    if (!Array.isArray(merged.keywords)) merged.keywords = [];
    merged.keywords = merged.keywords
      .map((k) => String(k || "").trim())
      .filter(Boolean);
    merged.blockedUsers = merged.blockedUsers
      .filter((u) => u && (u.uid || u.name))
      .map((u) => ({
        uid: String(u.uid || "").trim(),
        name: String(u.name || "").trim(),
      }));
    return merged;
  }

  async function save(partial) {
    await chrome.storage.local.set(partial);
  }

  function isBlockedUser(settings, uid, name) {
    if (!settings.blockEnabled) return false;
    const uidS = String(uid || "").trim();
    const nameS = String(name || "").trim();
    return settings.blockedUsers.some((u) => {
      if (uidS && u.uid && u.uid === uidS) return true;
      if (!uidS && nameS && u.name && u.name === nameS) return true;
      return false;
    });
  }

  function hitKeyword(settings, text) {
    if (!settings.keywordEnabled) return false;
    const hay = String(text || "");
    if (!hay) return false;
    return settings.keywords.some((k) => k && hay.includes(k));
  }

  return { DEFAULTS, load, save, isBlockedUser, hitKeyword };
})();
