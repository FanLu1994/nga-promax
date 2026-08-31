const NgaPromaxOverlay = (() => {
  const SVG_DOC = `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M3.5 1.5A1.5 1.5 0 0 0 2 3v10a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 14 13V6.2L9.8 2H3.5Zm6.1.9 3 3H10a.5.5 0 0 1-.5-.5V2.4Z"/></svg>`;
  const SVG_MARK = `<svg viewBox="0 0 36 29" width="22" height="18" aria-hidden="true"><path fill="#00D6B9" d="m18.43 15.043.088-.087q.086-.087.177-.174l.122-.117.36-.356.495-.481.42-.417.395-.39.412-.408.378-.373.53-.52q.15-.15.307-.291.288-.26.59-.508a13 13 0 0 1 1.414-.976q.425-.247.868-.469a12 12 0 0 1 1.345-.55q.123-.042.252-.083A20.8 20.8 0 0 0 22.648.947a1.9 1.9 0 0 0-1.48-.707H5.962a.286.286 0 0 0-.17.516 44.4 44.4 0 0 1 12.604 14.326l.035-.04z"/><path fill="#3370FF" d="M12.386 28.427c7.853 0 14.695-4.334 18.261-10.738q.189-.337.364-.681a8.4 8.4 0 0 1-.837 1.31 9 9 0 0 1-.581.677 7.5 7.5 0 0 1-.911.815 7 7 0 0 1-.412.295 8 8 0 0 1-.555.343 8 8 0 0 1-1.754.72 8 8 0 0 1-.932.2c-.226.035-.46.06-.69.078q-.365.024-.738.022a9 9 0 0 1-.824-.052 10 10 0 0 1-.612-.087 8 8 0 0 1-.533-.113c-.096-.022-.187-.048-.282-.074a57 57 0 0 1-.781-.217c-.13-.039-.26-.073-.386-.112a22 22 0 0 1-.578-.178q-.234-.073-.468-.152c-.148-.048-.3-.096-.447-.148l-.304-.104-.368-.13-.26-.095a19 19 0 0 1-.517-.191c-.1-.04-.2-.074-.3-.113l-.398-.156-.421-.17-.274-.112-.338-.14-.26-.107-.27-.118-.234-.104-.212-.095-.217-.1-.221-.104-.282-.13-.295-.14-.313-.151-.264-.13A43.9 43.9 0 0 1 .495 8.665.287.287 0 0 0 0 8.86l.009 13.42v1.089c0 .633.312 1.223.837 1.575a20.7 20.7 0 0 0 11.54 3.484z"/><path fill="#133C9A" d="M35.463 9.511a12 12 0 0 0-8.88-.672q-.124.038-.252.082a12.4 12.4 0 0 0-2.213 1.015q-.434.255-.842.547a11 11 0 0 0-1.163.937c-.104.096-.203.191-.308.29l-.529.521-.377.374-.412.407-.395.39-.421.417-.49.486-.36.356-.122.117a7 7 0 0 1-.178.174l-.087.087-.134.125-.152.14a21 21 0 0 1-4.33 3.066l.282.13.222.105.217.1.212.095.234.104.27.117.26.109.338.139.273.112.421.17q.196.078.4.156c.1.039.199.073.299.113.173.065.347.125.516.19l.26.096q.181.065.37.13l.303.104c.147.048.295.1.447.148l.468.152.577.177a52 52 0 0 0 1.167.33c.096.026.187.048.282.074q.267.063.534.113.306.053.612.086a8.3 8.3 0 0 0 2.252-.048q.469-.073.932-.199a7.6 7.6 0 0 0 1.15-.416 8 8 0 0 0 .89-.473c.095-.057.181-.117.268-.174.139-.095.278-.19.412-.295q.176-.13.339-.273a8.3 8.3 0 0 0 1.15-1.22 9.3 9.3 0 0 0 .833-1.302l.203-.402 1.814-3.614.021-.044a11.9 11.9 0 0 1 2.417-3.449"/></svg>`;
  const AVATAR_COLORS = ["#3370ff", "#14c0ff", "#34c724", "#ff8800", "#f54a45", "#8b5cf6"];

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") node.className = v;
      else if (k === "html") node.innerHTML = v;
      else if (k.startsWith("on") && typeof v === "function") {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (v === false || v == null) continue;
      else if (v === true) node.setAttribute(k, "");
      else node.setAttribute(k, String(v));
    }
    for (const child of children.flat()) {
      if (child == null || child === false) continue;
      node.append(child.nodeType ? child : document.createTextNode(String(child)));
    }
    return node;
  }

  let titleWatch = null;

  function disguiseTitle(name) {
    const html = document.documentElement;
    const cur = document.title || "";
    if (!html.dataset.ngaPromaxOrigTitle && cur && !/飞书云文档$/.test(cur)) {
      html.dataset.ngaPromaxOrigTitle = cur;
    }
    const label = String(name || "").trim();
    const next = label ? `${label} - 飞书云文档` : "飞书云文档";
    html.dataset.ngaPromaxTitle = next;
    document.title = next;
    if (titleWatch) return;
    titleWatch = new MutationObserver(() => {
      const want = html.dataset.ngaPromaxTitle;
      if (want && document.title !== want) document.title = want;
    });
    const titleEl = document.querySelector("title");
    if (titleEl) {
      titleWatch.observe(titleEl, { childList: true, characterData: true, subtree: true });
    } else {
      titleWatch.observe(document.head || html, { childList: true, subtree: true });
    }
    window.NgaPromaxFavicon?.lock?.();
  }

  function restoreTitle() {
    titleWatch?.disconnect();
    titleWatch = null;
    const html = document.documentElement;
    const orig = html.dataset.ngaPromaxOrigTitle;
    delete html.dataset.ngaPromaxTitle;
    delete html.dataset.ngaPromaxOrigTitle;
    if (orig) document.title = orig;
    window.NgaPromaxFavicon?.restore?.();
  }

  function applyTheme(settings) {
    document.documentElement.dataset.ngaPromaxTheme = settings.darkMode
      ? "dark"
      : "light";
  }

  function createRoot(settings) {
    const old = document.getElementById("nga-promax-root");
    if (old) old.remove();
    const root = el("div", { id: "nga-promax-root" });
    applyTheme(settings);
    return root;
  }

  function attachRoot(root) {
    document.body.appendChild(root);
    document.documentElement.classList.add("nga-promax-active");
  }

  function brand(href) {
    const node = href
      ? el("a", { class: "np-brand", href })
      : el("div", { class: "np-brand" });
    node.append(
      el("span", { class: "np-brand-mark", html: SVG_MARK }),
      el("span", { class: "np-brand-name" }, "NGA 文档")
    );
    return node;
  }

  function settingsBtn() {
    return el(
      "button",
      {
        type: "button",
        class: "np-aside-gear",
        title: "设置",
        onClick: () => chrome.runtime.sendMessage({ type: "openOptions" }),
      },
      "设置"
    );
  }

  function asideFoot() {
    return el("div", { class: "np-aside-foot" }, settingsBtn());
  }

  function avatar(name, uid) {
    const label = String(name || "?").trim() || "?";
    const key = String(uid || name || "");
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    const color = AVATAR_COLORS[h % AVATAR_COLORS.length];
    const node = el("span", { class: "np-avatar" }, label.slice(0, 1));
    node.style.background = color;
    return node;
  }

  function outlineLabel(floor, fallbackTitle) {
    if (floor.floor === 0) return fallbackTitle || floor.subject || "正文";
    const s = String(floor.subject || floor.contentText || "")
      .replace(/\s+/g, " ")
      .trim();
    if (s) return s.length > 22 ? s.slice(0, 22) + "…" : s;
    return `#${floor.floor}`;
  }

  function fillForumNav(host, groups, currentFid) {
    host.replaceChildren();
    const items = (groups || []).flatMap((g) => g.items || []);
    const filtered = items.filter(
      (it) => !currentFid || String(it.fid) !== String(currentFid)
    );
    if (!filtered.length) {
      host.appendChild(el("p", { class: "np-aside-empty" }, "未找到分区"));
      return;
    }
    for (const item of filtered) {
      host.appendChild(
        el(
          "a",
          { class: "np-aside-item", href: item.href },
          el("span", { class: "np-aside-dot" }),
          el("span", { class: "np-aside-text" }, item.name)
        )
      );
    }
  }

  function headerBar(settings, crumbs, extra, modifiedText) {
    const bar = el("header", { class: "np-top" });
    const left = el("div", { class: "np-top-left" });
    crumbs.forEach((c, i) => {
      if (i) left.appendChild(el("span", { class: "np-sep" }, "/"));
      if (c.href) left.appendChild(el("a", { class: "np-crumb", href: c.href }, c.text));
      else left.appendChild(el("span", { class: "np-crumb is-current" }, c.text));
    });
    if (modifiedText) {
      left.appendChild(el("span", { class: "np-modified" }, modifiedText));
    }
    const right = el("div", { class: "np-top-right" }, extra || []);
    right.appendChild(themeBtn(settings));
    bar.append(left, right);
    return bar;
  }

  function themeBtn(settings) {
    const btn = el("button", {
      type: "button",
      class: "np-text-btn",
      title: "切换浅色/深色",
    });
    const paint = () => {
      btn.textContent = settings.darkMode ? "浅色" : "深色";
    };
    btn.addEventListener("click", async () => {
      settings.darkMode = !settings.darkMode;
      await NgaPromaxSettings.save({ darkMode: settings.darkMode });
      applyTheme(settings);
      paint();
    });
    paint();
    return btn;
  }

  function hideBtn(settings, onToggle) {
    return el(
      "button",
      {
        type: "button",
        class: "np-text-btn",
        title: "一键全局藏图",
        onClick: async () => {
          settings.hideAllImages = !settings.hideAllImages;
          await NgaPromaxSettings.save({ hideAllImages: settings.hideAllImages });
          onToggle();
        },
      },
      settings.hideAllImages ? "显示图" : "藏图"
    );
  }

  let viewer = null;

  function closeViewer() {
    if (!viewer) return;
    viewer.hidden = true;
    const pic = viewer.querySelector(".np-viewer-img");
    if (pic) pic.removeAttribute("src");
  }

  function openViewer(src) {
    if (!src) return;
    const root = document.getElementById("nga-promax-root");
    if (!viewer || !viewer.isConnected) {
      viewer = el("div", { class: "np-viewer", hidden: true });
      const pic = el("img", { class: "np-viewer-img" });
      pic.addEventListener("click", (e) => e.stopPropagation());
      viewer.appendChild(pic);
      viewer.addEventListener("click", closeViewer);
      (root || document.body).appendChild(viewer);
    }
    viewer.querySelector(".np-viewer-img").src = src;
    viewer.hidden = false;
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeViewer();
  });

  function bindImageViewer(contentEl) {
    const imgs = [...contentEl.querySelectorAll("img")].filter(
      (img) => !NgaPromaxParser.isSmile(img) && NgaPromaxParser.imageSrc(img)
    );
    for (const img of imgs) {
      if (img.classList.contains("np-img-zoom")) continue;
      img.classList.add("np-img-zoom");
      img.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        openViewer(
          NgaPromaxParser.fullImageSrc(img) || NgaPromaxParser.imageSrc(img)
        );
      });
    }
  }

  function foldImages(contentEl, settings) {
    try {
      const imgs = [...contentEl.querySelectorAll("img")].filter(
        (img) => !NgaPromaxParser.isSmile(img) && NgaPromaxParser.imageSrc(img)
      );
      if (settings.hideAllImages) {
        imgs.forEach((img) => img.remove());
        return;
      }
      if (settings.collapseImages && imgs.length && !contentEl.querySelector(".np-img-fold")) {
        const first = imgs[0];
        const host = first.parentNode;
        if (host && host.nodeType === Node.ELEMENT_NODE) {
          const btn = el("button", { type: "button", class: "np-img-fold" }, `${imgs.length} 张图`);
          const pack = el("div", { class: "np-img-pack" });
          pack.hidden = true;
          btn.addEventListener("click", () => {
            pack.hidden = !pack.hidden;
            btn.classList.toggle("is-open", !pack.hidden);
            if (!pack.hidden) {
              for (const img of pack.querySelectorAll("img")) {
                NgaPromaxParser.applyImageSrc(img);
              }
            }
          });
          host.insertBefore(btn, first);
          host.insertBefore(pack, btn.nextSibling);
          for (const img of imgs) {
            if (img.contains(pack) || img.contains(btn)) continue;
            pack.appendChild(img);
          }
        }
      }
      bindImageViewer(contentEl);
    } catch (err) {
      console.error("[NGA文档壳] foldImages", err);
    }
  }

  function authorMenu(settings, uid, name, onBlock) {
    if (!settings.blockEnabled || !uid) return null;
    if (NgaPromaxSettings.isBlockedUser(settings, uid, name)) return null;
    return el(
      "button",
      {
        type: "button",
        class: "np-mini-btn",
        onClick: async (e) => {
          e.preventDefault();
          e.stopPropagation();
          const next = [
            ...settings.blockedUsers.filter((u) => u.uid !== String(uid)),
            { uid: String(uid), name: name || "" },
          ];
          settings.blockedUsers = next;
          await NgaPromaxSettings.save({ blockedUsers: next });
          onBlock();
        },
      },
      "拉黑"
    );
  }

  function matchTopic(settings, topic) {
    if (NgaPromaxSettings.isBlockedUser(settings, topic.uid, topic.author)) return "user";
    if (NgaPromaxSettings.hitKeyword(settings, topic.title)) return "keyword";
    return "";
  }

  function matchFloor(settings, floor) {
    if (NgaPromaxSettings.isBlockedUser(settings, floor.uid, floor.author)) return "user";
    if (NgaPromaxSettings.hitKeyword(settings, floor.contentText)) return "keyword";
    if (NgaPromaxSettings.hitKeyword(settings, floor.subject || "")) return "keyword";
    return "";
  }

  function renderFloor(floor, settings, ctx) {
    const reason = matchFloor(settings, floor);
    const isOp = floor.floor === 0;
    const article = el("article", {
      class: "np-floor" + (isOp ? " is-op" : ""),
      "data-floor": String(floor.floor),
    });

    const actions = el("div", { class: "np-floor-actions" });
    if (settings.simpleReply && !reason) {
      actions.appendChild(
        el(
          "button",
          {
            type: "button",
            class: "np-mini-btn",
            onClick: () => ctx.quote(floor),
          },
          "引用"
        )
      );
    }
    const blockBtn = authorMenu(settings, floor.uid, floor.author, ctx.refresh);
    if (blockBtn) actions.appendChild(blockBtn);

    const body = el("div", { class: "np-floor-body" });
    if (isOp) {
      body.appendChild(
        el("h1", { class: "np-doc-title" }, floor.subject || ctx.title || "帖子")
      );
      const callout = el("div", { class: "np-callout" });
      if (floor.author) {
        callout.append(
          avatar(floor.author, floor.uid),
          el("span", { class: "np-author" }, floor.author)
        );
      }
      if (floor.time) callout.appendChild(el("span", { class: "np-time" }, floor.time));
      callout.appendChild(actions);
      body.appendChild(callout);
    } else {
      const meta = el("div", { class: "np-floor-meta" });
      meta.appendChild(el("span", { class: "np-floor-no" }, `#${floor.floor}`));
      if (floor.author) meta.appendChild(el("span", { class: "np-author" }, floor.author));
      if (floor.time) meta.appendChild(el("span", { class: "np-time" }, floor.time));
      meta.appendChild(actions);
      article.appendChild(meta);
      if (floor.subject) {
        body.appendChild(el("h2", { class: "np-floor-heading" }, floor.subject));
      }
    }

    const content = floor.content;
    foldImages(content, settings);
    body.appendChild(content);

    if (reason) {
      const inner = el("div", { class: "np-blocked-body" });
      inner.hidden = true;
      inner.appendChild(body);
      const reveal = el(
        "button",
        {
          type: "button",
          class: "np-blocked",
          onClick: () => {
            inner.hidden = !inner.hidden;
            reveal.classList.toggle("is-open", !inner.hidden);
          },
        },
        `已屏蔽${floor.author ? " · " + floor.author : ""}`
      );
      article.append(reveal, inner);
    } else {
      article.appendChild(body);
    }
    return article;
  }

  function mountList(settings) {
    const data = NgaPromaxParser.parseList();
    if (!data.topics.length) return false;
    const root = createRoot(settings);
    disguiseTitle(data.title || "主页");
    let menuCache = null;
    const currentFid = data.stid
      ? "s" + data.stid
      : data.fid || NgaPromaxParser.findFid();

    const render = () => {
      root.replaceChildren();
      const extra = [hideBtn(settings, render)];

      const aside = el("aside", { class: "np-aside" });
      const asideBody = el("div", { class: "np-aside-body" });
      asideBody.appendChild(brand());
      asideBody.appendChild(
        el(
          "a",
          { class: "np-aside-item is-active", href: location.href },
          el("span", { class: "np-aside-ico", html: SVG_DOC }),
          el("span", { class: "np-aside-text" }, data.title || "版面")
        )
      );
      const recentTitle = el("h2", { class: "np-aside-label" }, "最近");
      const recent = el("div", { class: "np-aside-recent" });
      recent.appendChild(el("p", { class: "np-aside-empty" }, "读取分区…"));
      asideBody.append(recentTitle, recent);
      aside.append(asideBody, asideFoot());

      const shell = el("div", { class: "np-shell" });
      shell.appendChild(headerBar(settings, [], extra));

      const main = el("main", { class: "np-main np-list" });
      main.appendChild(el("h1", { class: "np-page-title" }, data.title || "版面"));

      const stickies = data.topics.filter((t) => t.sticky && !matchTopic(settings, t));
      const normals = data.topics.filter((t) => !t.sticky && !matchTopic(settings, t));

      const table = (label, items) => {
        if (!items.length) return;
        if (label) main.appendChild(el("h2", { class: "np-section-title" }, label));
        const wrap = el("div", { class: "np-table" });
        wrap.appendChild(
          el(
            "div",
            { class: "np-thead" },
            el("span", { class: "np-col-title" }, "标题"),
            el("span", { class: "np-col-owner" }, "所有者"),
            el("span", { class: "np-col-time" }, "最近更新")
          )
        );
        for (const topic of items) {
          const row = el("div", { class: "np-trow" });
          const a = el("a", { class: "np-trow-main", href: topic.href });
          a.append(
            el("span", { class: "np-col-title" },
              el("span", { class: "np-doc-icon", html: SVG_DOC }),
              el("span", { class: "np-doc-name" }, topic.title),
              topic.replies
                ? el("span", { class: "np-doc-replies" }, String(topic.replies))
                : null
            ),
            el("span", { class: "np-col-owner" },
              topic.author
                ? [avatar(topic.author, topic.uid), el("span", { class: "np-owner-name" }, topic.author)]
                : el("span", { class: "np-owner-name is-empty" }, "—")
            ),
            el("span", { class: "np-col-time" }, topic.updated || "—")
          );
          row.appendChild(a);
          const blk = authorMenu(settings, topic.uid, topic.author, render);
          if (blk) {
            blk.classList.add("np-row-more");
            row.appendChild(blk);
          }
          wrap.appendChild(row);
        }
        main.appendChild(wrap);
      };

      table("置顶", stickies);
      table(stickies.length ? "全部" : "", normals);
      if (!stickies.length && !normals.length) {
        main.appendChild(el("p", { class: "np-empty" }, "当前页条目均已屏蔽"));
      }
      if (data.pager.length) {
        const pager = el("nav", { class: "np-pager" });
        for (const p of data.pager) {
          pager.appendChild(el("a", { href: p.href }, p.label));
        }
        main.appendChild(pager);
      }

      shell.appendChild(main);
      root.append(aside, shell);

      const paintMenu = (groups) => fillForumNav(recent, groups, currentFid);
      if (menuCache) {
        paintMenu(menuCache);
      } else {
        NgaPromaxParser.loadForumMenu()
          .then((groups) => {
            menuCache = groups;
            if (recent.isConnected) paintMenu(groups);
          })
          .catch((err) => {
            console.error("[NGA文档壳] 分区菜单", err);
            if (recent.isConnected) {
              recent.replaceChildren(el("p", { class: "np-aside-empty" }, "读取分区失败"));
            }
          });
      }
    };

    render();
    attachRoot(root);
    return true;
  }

  function mountThread(settings) {
    const data = NgaPromaxParser.parseThread();
    if (!data.floors.length) return false;
    const root = createRoot(settings);
    disguiseTitle(data.title || data.forumTitle || "文档");
    const state = {
      floors: [...data.floors],
      page: data.page,
      maxPage: data.maxPage,
      loading: false,
      paused: false,
      quoteFloor: null,
    };

    const stream = el("div", { class: "np-stream" });
    const status = el("div", { class: "np-load-status" });
    const replyBox = el("div", { class: "np-reply" });
    const outlineNav = el("nav", { class: "np-outline" });
    const paper = el("div", { class: "np-paper" });
    let floorSpy = null;

    const backHref = data.fid
      ? NgaPromaxParser.absUrl(`/thread.php?fid=${encodeURIComponent(data.fid)}`)
      : "";

    function quote(floor) {
      state.quoteFloor = floor;
      drawReply();
      replyBox.querySelector("textarea")?.focus();
    }

    function refresh() {
      drawStream();
    }

    const ctx = { quote, refresh, title: data.title };

    function drawOutline() {
      outlineNav.replaceChildren();
      const seen = new Set();
      for (const floor of state.floors) {
        const key = `${floor.floor}-${floor.pid}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const item = el(
          "a",
          {
            class: "np-outline-item" + (floor.floor === 0 ? " is-root" : ""),
            href: `#floor-${floor.floor}`,
            "data-outline-floor": String(floor.floor),
          },
          outlineLabel(floor, data.title)
        );
        item.addEventListener("click", (e) => {
          e.preventDefault();
          paper
            .querySelector(`[data-floor="${floor.floor}"]`)
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        outlineNav.appendChild(item);
      }
    }

    function setActiveOutline(floorNo) {
      for (const item of outlineNav.querySelectorAll(".np-outline-item")) {
        item.classList.toggle(
          "is-active",
          item.getAttribute("data-outline-floor") === String(floorNo)
        );
      }
    }

    function drawStream() {
      stream.replaceChildren();
      const seen = new Set();
      for (const floor of state.floors) {
        const key = `${floor.floor}-${floor.pid}`;
        if (seen.has(key)) continue;
        seen.add(key);
        stream.appendChild(renderFloor(floor, settings, ctx));
      }
      drawOutline();
      if (floorSpy) {
        floorSpy.disconnect();
        for (const node of stream.querySelectorAll(".np-floor")) floorSpy.observe(node);
      }
    }

    function drawReply() {
      replyBox.replaceChildren();
      if (!settings.simpleReply) return;
      if (state.quoteFloor) {
        const chip = el("div", { class: "np-quote-chip" });
        chip.append(
          `引用 #${state.quoteFloor.floor} ${state.quoteFloor.author || ""}`,
          el(
            "button",
            {
              type: "button",
              class: "np-mini-btn",
              onClick: () => {
                state.quoteFloor = null;
                drawReply();
              },
            },
            "取消"
          )
        );
        replyBox.appendChild(chip);
      }
      const area = el("textarea", {
        class: "np-reply-input",
        rows: "3",
        placeholder: state.quoteFloor ? "写下回复（纯文本）" : "写一条回复",
      });
      const send = el("button", { type: "button", class: "np-send" }, "发送");
      const hint = el("div", { class: "np-reply-hint" });
      send.addEventListener("click", async () => {
        const text = area.value.trim();
        if (!text) return;
        send.disabled = true;
        hint.textContent = "发送中…";
        let content = text;
        if (state.quoteFloor) {
          content = NgaPromaxReply.quoteBlock(state.quoteFloor, data) + text;
        }
        const result = await NgaPromaxReply.submit({
          tid: data.tid,
          fid: data.fid,
          content,
        });
        send.disabled = false;
        if (!result.ok) {
          hint.textContent = result.message || "发送失败";
          return;
        }
        hint.textContent = "";
        area.value = "";
        const fake = document.createElement("div");
        fake.className = "nga-promax-ubb";
        fake.textContent = text;
        const lastFloor = state.floors.reduce((m, f) => Math.max(m, f.floor), 0);
        state.floors.push({
          floor: lastFloor + 1,
          pid: "",
          author: "我",
          uid: "",
          time: "刚刚",
          subject: "",
          content: fake,
          contentText: text,
        });
        state.quoteFloor = null;
        drawReply();
        drawStream();
        stream.lastElementChild?.scrollIntoView({ behavior: "smooth", block: "end" });
      });
      replyBox.append(area, el("div", { class: "np-reply-bar" }, hint, send));
    }

    async function loadNext() {
      if (!settings.autoload || state.paused || state.loading) return;
      if (state.page >= state.maxPage) {
        status.textContent = "已到末页";
        return;
      }
      state.loading = true;
      status.textContent = "加载下一页…";
      const next = state.page + 1;
      const url = new URL(location.href);
      url.searchParams.set("tid", data.tid);
      url.searchParams.set("page", String(next));
      try {
        await new Promise((r) => setTimeout(r, 1000));
        const doc = await NgaPromaxParser.fetchDocument(url.href);
        const floors = NgaPromaxParser.parseFloors(doc);
        const max = NgaPromaxParser.maxPageFrom(doc, next);
        if (max > state.maxPage) state.maxPage = max;
        if (!floors.length) {
          status.textContent = "没有更多楼层";
          state.page = next;
          return;
        }
        const have = new Set(state.floors.map((f) => f.floor));
        for (const f of floors) {
          if (!have.has(f.floor)) state.floors.push(f);
        }
        state.page = next;
        drawStream();
        status.textContent =
          state.page >= state.maxPage ? "已到末页" : "继续下滚加载";
      } catch (e) {
        state.paused = true;
        status.textContent = "加载失败，已暂停（可能触发限流）";
        drawPause();
      } finally {
        state.loading = false;
      }
    }

    const pauseBtn = el("button", { type: "button", class: "np-text-btn" });
    function drawPause() {
      pauseBtn.textContent = state.paused ? "继续连载" : "暂停连载";
    }
    pauseBtn.addEventListener("click", () => {
      state.paused = !state.paused;
      drawPause();
      if (!state.paused) loadNext();
    });
    drawPause();

    const extra = [];
    extra.push(hideBtn(settings, () => drawStream()));
    if (settings.autoload) extra.push(pauseBtn);

    const op = state.floors.find((f) => f.floor === 0) || state.floors[0];
    const modified = op?.time ? `最后修改：${op.time}` : "";

    const aside = el("aside", { class: "np-aside" });
    const asideBody = el("div", { class: "np-aside-body" });
    asideBody.append(brand(backHref || false), outlineNav);
    aside.append(asideBody, asideFoot());

    const shell = el("div", { class: "np-shell" });
    shell.appendChild(
      headerBar(
        settings,
        [
          backHref
            ? { text: data.forumTitle || "版面", href: backHref }
            : { text: data.forumTitle || "文档" },
          { text: data.title || "帖子" },
        ],
        extra,
        modified
      )
    );

    const main = el("main", { class: "np-main np-thread" });
    paper.appendChild(stream);
    let sentinel = null;
    if (settings.autoload) {
      sentinel = el("div", { class: "np-sentinel" });
      paper.append(status, sentinel);
    }
    drawStream();
    drawReply();
    main.appendChild(paper);
    if (settings.simpleReply) main.appendChild(replyBox);
    shell.appendChild(main);
    root.append(aside, shell);
    attachRoot(root);

    if (sentinel) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) loadNext();
        },
        { root: main, rootMargin: "240px" }
      );
      io.observe(sentinel);
    }

    floorSpy = new IntersectionObserver(
      (entries) => {
        const vis = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const floorNo = vis?.target?.getAttribute("data-floor");
        if (floorNo != null) setActiveOutline(floorNo);
      },
      { root: main, threshold: [0.15, 0.4], rootMargin: "-10% 0px -60% 0px" }
    );
    for (const node of stream.querySelectorAll(".np-floor")) floorSpy.observe(node);
    setActiveOutline(0);

    status.textContent =
      settings.autoload && state.page < state.maxPage ? "下滚加载下一页" : "";
    return true;
  }

  return { mountList, mountThread, restoreTitle };
})();
