(() => {
  const ids = [
    "enabled",
    "collapseImages",
    "hideAllImages",
    "autoload",
    "simpleReply",
    "blockEnabled",
    "keywordEnabled",
    "darkMode",
  ];

  const status = document.getElementById("status");
  let timer = 0;

  function flash() {
    status.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => {
      status.hidden = true;
    }, 800);
  }

  async function persist() {
    const settings = await NgaPromaxSettings.load();
    const partial = {};
    for (const id of ids) {
      partial[id] = document.getElementById(id).checked;
    }
    partial.keywords = document
      .getElementById("keywords")
      .value.split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    partial.blockedUsers = settings.blockedUsers;
    await NgaPromaxSettings.save(partial);
    flash();
  }

  function drawBlocked(settings) {
    const ul = document.getElementById("blocked");
    const empty = document.getElementById("blockedEmpty");
    ul.replaceChildren();
    empty.hidden = settings.blockedUsers.length > 0;
    for (const user of settings.blockedUsers) {
      const li = document.createElement("li");
      li.textContent = user.name
        ? `${user.name} (${user.uid || "无 uid"})`
        : user.uid;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "移除";
      btn.addEventListener("click", async () => {
        const next = settings.blockedUsers.filter(
          (u) => u.uid !== user.uid || u.name !== user.name
        );
        settings.blockedUsers = next;
        await NgaPromaxSettings.save({ blockedUsers: next });
        drawBlocked(settings);
        flash();
      });
      li.appendChild(btn);
      ul.appendChild(li);
    }
  }

  async function init() {
    const settings = await NgaPromaxSettings.load();
    for (const id of ids) {
      document.getElementById(id).checked = Boolean(settings[id]);
      document.getElementById(id).addEventListener("change", persist);
    }
    const kw = document.getElementById("keywords");
    kw.value = settings.keywords.join("\n");
    kw.addEventListener("change", persist);
    drawBlocked(settings);
  }

  init();
})();
