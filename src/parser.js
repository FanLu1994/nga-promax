const NgaPromaxParser = (() => {
  const SMILE_RE = /smile|smiley|acniang|ngabbs\/post\/smile|mon_\d+\/\d+\/.*\.gif/i;

  function qs(root, sel) {
    return (root || document).querySelector(sel);
  }

  function qsa(root, sel) {
    return [...(root || document).querySelectorAll(sel)];
  }

  function absUrl(href) {
    if (!href) return "";
    try {
      return new URL(href, location.href).href;
    } catch {
      return href;
    }
  }

  function param(name, url = location.href) {
    try {
      return new URL(url, location.href).searchParams.get(name);
    } catch {
      return null;
    }
  }

  function isBoardList() {
    if (!/thread\.php/i.test(location.pathname)) return false;
    const p = new URLSearchParams(location.search);
    if (!p.has("fid") && !p.has("stid")) return false;
    if (p.has("key")) return false;
    if (p.get("favor")) return false;
    if (p.has("authorid") && !p.has("fid") && !p.has("stid")) return false;
    return true;
  }

  function isThread() {
    return /read\.php/i.test(location.pathname) && Boolean(param("tid"));
  }

  function extractUid(href) {
    if (!href) return "";
    const m = String(href).match(/[?&]uid=(-?\d+)/i);
    return m ? m[1] : "";
  }

  function text(el) {
    return (el?.textContent || "").replace(/\u200b/g, "").trim();
  }

  function isForumNavName(name) {
    if (!name || name.length > 40) return false;
    if (isPagerName(name)) return false;
    return !/^(返回|版面|合集|本页|NGA|论坛|只看作者|收藏本帖)$/.test(name);
  }

  function forumTitleFromNav() {
    const fid = findFid();
    const stid = findStid();
    const want = stid ? "s" + stid : fid ? String(fid) : "";
    const thread = threadTitle();
    let fallback = "";
    for (const a of qsa(document, "a[href*='thread.php']")) {
      if (a.closest("#nga-promax-root, #nga-promax-boot, .postcontent, [id^='postcontent']")) {
        continue;
      }
      const href = absUrl(a.getAttribute("href"));
      const aFid = param("fid", href);
      const aStid = param("stid", href);
      if (!aFid && !aStid) continue;
      const name = text(a).replace(/\s+/g, " ");
      if (!isForumNavName(name) || name === thread) continue;
      const key = aStid ? "s" + aStid : String(aFid);
      if (want && key === want) return name;
      if (!fallback) fallback = name;
    }
    return fallback;
  }

  function forumNameFromHistory() {
    const fid = findFid();
    const stid = findStid();
    const key = stid ? "s" + stid : fid ? String(fid) : "";
    if (!key) return "";
    for (const g of parseForumViewHisFromStorage()) {
      for (const it of g.items || []) {
        if (String(it.fid) === key) return it.name;
      }
    }
    return "";
  }

  function forumTitle() {
    if (isBoardList()) {
      const el = qs(
        document,
        "#toptitle, #m_threads h2, #m_threads .forumbox h2, h1, #m_pbtntop h2"
      );
      let t = text(el);
      if (t) return t.replace(/\s+/g, " ");
      const title = document.title || "";
      return title
        .replace(/\s*[-_].*(NGA玩家社区|艾泽拉斯国家地理论坛).*$/, "")
        .trim();
    }
    const fromNav = forumTitleFromNav();
    if (fromNav) return fromNav;
    const fromHis = forumNameFromHistory();
    if (fromHis) return fromHis;
    return "";
  }

  function threadTitle() {
    const el = qs(document, "h3#postsubject0, #postsubject0, .postsubject");
    if (el && text(el)) return text(el);
    const title = document.title || "";
    return title
      .replace(/\s*[-_].*(NGA玩家社区|艾泽拉斯国家地理论坛).*$/, "")
      .trim();
  }

  function findStid() {
    return param("stid") || "";
  }

  function findFid() {
    const fromUrl = param("fid");
    if (fromUrl) return fromUrl;
    const input = qs(document, 'input[name="fid"]');
    if (input?.value) return input.value;
    for (const a of qsa(document, 'a[href*="fid="]')) {
      const fid = param("fid", absUrl(a.getAttribute("href")));
      if (fid) return fid;
    }
    return "";
  }

  function findTid() {
    return param("tid") || "";
  }

  function currentPage() {
    const n = parseInt(param("page") || "1", 10);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  function maxPageFrom(root = document, fallbackPage = currentPage()) {
    let max = fallbackPage;
    const last = qs(
      root,
      "a[title*='最后页'], a[title*='末页'], a[title*='尾页']"
    );
    if (last) {
      const n = parseInt(param("page", absUrl(last.getAttribute("href"))) || "", 10);
      if (Number.isFinite(n)) max = Math.max(max, n);
    }
    for (const a of qsa(root, 'a[href*="page="]')) {
      const n = parseInt(param("page", absUrl(a.getAttribute("href"))) || "", 10);
      if (Number.isFinite(n)) max = Math.max(max, n);
    }
    return max;
  }

  function pagerLinks(root = document) {
    const box = qs(root, "#m_pbtntop, #m_pbtnbtm, .pager, #pagebtop");
    if (!box) return [];
    const seen = new Set();
    const links = [];
    for (const a of qsa(box, "a[href]")) {
      const href = absUrl(a.getAttribute("href"));
      const label = text(a);
      if (!href || !label || seen.has(href + label)) continue;
      seen.add(href + label);
      links.push({ href, label });
    }
    return links;
  }

  function isStickyRow(tr) {
    if (tr.classList.contains("topped")) return true;
    if (tr.querySelector(".topped")) return true;
    if (/\[置顶\]/.test(tr.textContent || "")) return true;
    for (const img of qsa(tr, "img")) {
      const bag = `${img.alt || ""}${img.title || ""}${img.src || ""}`;
      if (/top|sticky|pin|置顶/i.test(bag)) return true;
    }
    const table = tr.closest("table");
    if (table?.id === "topicrows") return false;
    const head = table?.querySelector("th, caption");
    if (head && /置顶/.test(text(head)) && !/普通/.test(text(head))) return true;
    if (table && qs(document, "#topicrows") && table.id !== "topicrows") {
      if (table.closest("#m_threads")) return true;
    }
    return false;
  }

  function parseTopicRow(tr) {
    const td2 = tr.querySelector("td.c2");
    if (!td2) return null;
    let link = td2.querySelector("a.topic");
    if (link) {
      const full = absUrl(link.getAttribute("href"));
      if (!/read\.php\?tid=\d+/.test(full)) link = null;
    }
    if (!link) {
      for (const a of qsa(td2, 'a[href*="read.php?tid="]')) {
        const txt = text(a);
        const cls = a.getAttribute("class") || "";
        if (txt === "版面" || txt === "合集") continue;
        if (/\bvertmod\b/.test(cls)) continue;
        link = a;
        break;
      }
    }
    if (!link) return null;
    const href = absUrl(link.getAttribute("href"));
    const tid = param("tid", href);
    if (!tid) return null;
    const title = text(link);
    if (!title || title === "版面" || title === "合集") return null;

    let replies = 0;
    const ra = tr.querySelector("td.c1 a.replies, td.c1 .replies");
    if (ra) {
      const n = parseInt(text(ra), 10);
      if (Number.isFinite(n)) replies = n;
    }

    const authorA = tr.querySelector(
      'td.c3 a.author, td.c3 a[href*="uid="], td.c3 a[href*="func=ucp"]'
    );
    const author = text(authorA);
    const uid = extractUid(authorA?.getAttribute("href"));

    const postDateEl = tr.querySelector("td.c3 .postdate");
    const postDate = (
      postDateEl?.getAttribute("title") ||
      text(postDateEl) ||
      ""
    ).trim();
    const replyDateEl = tr.querySelector("td.c4 .replydate");
    const lastReply = (
      replyDateEl?.getAttribute("title") ||
      text(replyDateEl) ||
      ""
    ).trim();

    return {
      tid,
      href,
      title,
      replies,
      author,
      uid,
      updated: lastReply || postDate,
      sticky: isStickyRow(tr),
    };
  }

  function parseTopicFromLink(a) {
    const href = absUrl(a.getAttribute("href"));
    if (!/read\.php\?.*tid=\d+/i.test(href)) return null;
    const title = text(a);
    if (!title || title === "版面" || title === "合集") return null;
    const row = a.closest("tr");
    if (row) {
      const parsed = parseTopicRow(row);
      if (parsed) return parsed;
    }
    return {
      tid: param("tid", href),
      href,
      title,
      replies: 0,
      author: "",
      uid: "",
      updated: "",
      sticky: row ? isStickyRow(row) : false,
    };
  }

  function parseList(root = document) {
    const rows = qsa(
      root,
      "#m_threads tr.topicrow, table#topicrows tr.topicrow, #topicrows tr.topicrow, tr.topicrow, #m_threads tr[class*='topicrow']"
    );
    const seen = new Set();
    const topics = [];
    for (const tr of rows) {
      const item = parseTopicRow(tr);
      if (!item || seen.has(item.tid)) continue;
      seen.add(item.tid);
      topics.push(item);
    }
    if (!topics.length) {
      const scope = qs(root, "#m_threads, #topicrows, #mc") || root;
      for (const a of qsa(scope, 'a.topic, a[href*="read.php?tid="]')) {
        const item = parseTopicFromLink(a);
        if (!item || seen.has(item.tid)) continue;
        seen.add(item.tid);
        topics.push(item);
      }
    }
    return {
      fid: findFid(),
      stid: findStid(),
      title: forumTitle(),
      topics,
      pager: pagerLinks(root),
    };
  }

  const ATTACH_BASE = "https://img.nga.178.com/attachments";
  const PLACEHOLDER_SRC =
    /^(?:about:blank|$)|data:image\/gif;base64,R0lGOD|ngawz\.png|attach_nopreview/i;

  function isSmile(img) {
    const bag = `${img.className || ""} ${img.src || ""} ${img.getAttribute("orgsrc") || ""} ${img.getAttribute("data-srcorg") || ""}`;
    return SMILE_RE.test(bag) || img.classList.contains("smile");
  }

  function isPlaceholderSrc(src) {
    return !src || PLACEHOLDER_SRC.test(String(src).trim());
  }

  function fixAttachUrl(src) {
    if (!src) return "";
    let s = String(src).trim();
    if (!s || isPlaceholderSrc(s)) return "";
    if (s.startsWith("//")) s = "https:" + s;
    const rel = s.match(/^\.(\d+)?\/(.*)$/);
    if (rel) s = `${ATTACH_BASE}/${rel[2]}`;
    else if (/^mon_\d+\//.test(s)) s = `${ATTACH_BASE}/${s}`;
    const wrongHost = s.match(
      /^https?:\/\/(?:bbs\.|nga\.|ngabbs\.|g\.)[^/]+\/(mon_\d+\/.+)$/i
    );
    if (wrongHost) s = `${ATTACH_BASE}/${wrongHost[1]}`;
    s = s.replace(
      /^http:\/\/(img\d*\.nga\.178\.com|img\d*\.ngacn\.cc)\//i,
      "https://$1/"
    );
    if (/^https?:\/\//i.test(s)) return s;
    return absUrl(s);
  }

  function srcFromHandler(img) {
    const bag = `${img.getAttribute("onerror") || ""} ${img.getAttribute("onload") || ""} ${img.getAttribute("onclick") || ""}`;
    const m =
      bag.match(/album\.imgLoad\s*\(\s*this\s*,\s*["']([^"']+)["']/i) ||
      bag.match(/["'](\.\/mon_[^"']+)["']/i) ||
      bag.match(/["'](https?:\/\/[^"']+\.(?:jpe?g|png|gif|webp|bmp)[^"']*)["']/i);
    return m ? m[1] : "";
  }

  function imageSrc(img) {
    const raws = [
      img.getAttribute("data-srcorg"),
      img.getAttribute("orgsrc"),
      img.getAttribute("data-orgsrc"),
      img.getAttribute("data-srclazy"),
      img.getAttribute("data-src"),
      img.getAttribute("data-original"),
      srcFromHandler(img),
      img.getAttribute("src"),
    ];
    for (const raw of raws) {
      const url = fixAttachUrl(raw);
      if (url) return url;
    }
    return "";
  }

  function fullImageSrc(img) {
    const src = imageSrc(img);
    if (!src) return "";
    return src.replace(/\.(?:thumb|thumb_s|thumb_ss|medium)\.[a-zA-Z0-9]+$/i, "");
  }

  function revealNgaMedia(el) {
    if (!el?.querySelectorAll) return;
    const sel =
      "button[onclick*='manualLoadCache'], a.thumblink[onclick*='manualLoadCache'], button[name='collapseSwitchButton']";
    for (let round = 0; round < 3; round++) {
      const btns = [...el.querySelectorAll(sel)].filter((btn) => {
        if (btn.style.display === "none") return false;
        if (btn.getAttribute("name") === "collapseSwitchButton" && btn.textContent === "\u2212") {
          return false;
        }
        return true;
      });
      if (!btns.length) break;
      for (const btn of btns) {
        try {
          btn.click();
        } catch {
          /* 原站脚本未就绪时忽略 */
        }
      }
    }
  }

  function applyImageSrc(img) {
    const src = imageSrc(img);
    if (!src) return "";
    img.src = src;
    img.removeAttribute("hidden");
    if (img.style.display === "none") img.style.display = "";
    return src;
  }

  function sanitize(el) {
    el.querySelectorAll("script, iframe, object, embed, form, style").forEach((n) =>
      n.remove()
    );
    el.querySelectorAll(".sign, [id^='postsign'], .posterinfo, .tail").forEach((n) =>
      n.remove()
    );
    el.querySelectorAll("*").forEach((n) => {
      [...n.attributes].forEach((a) => {
        const name = a.name.toLowerCase();
        if (name.startsWith("on")) n.removeAttribute(a.name);
        if (
          (name === "href" || name === "src") &&
          /^\s*javascript:/i.test(a.value)
        ) {
          n.removeAttribute(a.name);
        }
      });
    });
    return el;
  }

  function adoptContent(srcEl) {
    if (!srcEl) return document.createElement("div");
    revealNgaMedia(srcEl);
    const wrap = document.createElement("div");
    wrap.className = "nga-promax-ubb";
    for (const child of [...srcEl.childNodes]) {
      wrap.appendChild(child.cloneNode(true));
    }
    wrap.querySelectorAll("img").forEach((img) => applyImageSrc(img));
    sanitize(wrap);
    wrap.querySelectorAll("a[href]").forEach((a) => {
      const href = a.getAttribute("href");
      if (href) a.setAttribute("href", absUrl(href));
    });
    return wrap;
  }

  function parseFloor(box, indexHint = 0) {
    if (!box || !box.querySelector) return null;
    const contentEl =
      box.querySelector("[id^='postcontent']") ||
      box.querySelector(".postcontent");
    if (!contentEl) return null;

    let floor = indexHint;
    const id = contentEl.getAttribute("id") || "";
    const mFloor = id.match(/postcontent(?:andsubject)?(\d+)/);
    if (mFloor) floor = parseInt(mFloor[1], 10);
    if (!Number.isFinite(floor)) {
      const nameAnchor = box.querySelector('a[name^="l"]');
      const mL = (nameAnchor?.getAttribute("name") || "").match(/^l(\d+)$/);
      if (mL) floor = parseInt(mL[1], 10);
    }
    if (!Number.isFinite(floor)) floor = indexHint;

    let pid = "";
    const pidA = box.querySelector("a[id^='pid'][id$='Anchor']");
    if (pidA) {
      const mPid = (pidA.getAttribute("id") || "").match(/^pid(\d+)Anchor$/);
      if (mPid) pid = mPid[1];
    }

    const authorEl =
      box.querySelector(`#postauthor${floor}`) ||
      box.querySelector(".posterinfo a[href*='uid='], .posterinfo a[href*='func=ucp']") ||
      box.querySelector("a.author, a[id^='postauthor'], td.c1 a[href*='uid=']");
    const author = text(authorEl);
    const uid = extractUid(authorEl?.getAttribute("href"));

    let time = text(box.querySelector(`#postdate${floor}`));
    if (!time) {
      time = text(box.querySelector(".postInfo > span, .postInfo .postdatec, .postdate"));
    }

    const content = adoptContent(contentEl);
    const subjectEl = box.querySelector(`#postsubject${floor}, h3#postsubject${floor}`);

    return {
      floor,
      pid: pid || (floor === 0 ? "0" : ""),
      author,
      uid,
      time,
      subject: text(subjectEl),
      content,
      contentText: text(content),
    };
  }

  function parseFloors(root = document) {
    const floors = [];
    const seen = new Set();
    const push = (node, i) => {
      const item = parseFloor(node, i);
      if (!item) return;
      const key = `${item.floor}-${item.pid}`;
      if (seen.has(key)) return;
      seen.add(key);
      floors.push(item);
    };

    const mposts = qs(root, "#m_posts_c");
    const tables = mposts
      ? [...mposts.children].filter((n) => n.tagName === "TABLE")
      : [];
    if (tables.length) {
      tables.forEach((table, i) => push(table, i));
    }
    if (!floors.length && mposts) {
      qsa(mposts, "table").forEach((table, i) => {
        if (table.querySelector(".postcontent, [id^='postcontent']")) push(table, i);
      });
    }
    if (!floors.length) {
      qsa(
        root,
        "table.forumbox.postbox, [id^='post1strow'], [id^='postrow'], tr.postrow"
      ).forEach((node, i) => push(node, i));
    }
    if (!floors.length) {
      qsa(root, ".postcontent[id^='postcontent'], [id^='postcontent']").forEach(
        (el, i) => {
          push(el.closest("table") || el.parentElement || el, i);
        }
      );
    }
    floors.sort((a, b) => a.floor - b.floor);
    return floors;
  }

  function parseThread(root = document) {
    return {
      tid: findTid(),
      fid: findFid(),
      title: threadTitle(),
      forumTitle: forumTitle(),
      page: currentPage(),
      maxPage: maxPageFrom(root),
      floors: parseFloors(root),
    };
  }

  function loadViaIframe(url) {
    return new Promise((resolve, reject) => {
      const iframe = document.createElement("iframe");
      iframe.style.cssText =
        "position:absolute;width:0;height:0;border:0;opacity:0;pointer-events:none";
      const timer = setTimeout(() => {
        iframe.remove();
        reject(new Error("iframe timeout"));
      }, 20000);
      iframe.addEventListener("load", () => {
        clearTimeout(timer);
        try {
          const doc = iframe.contentDocument;
          if (!doc || !doc.documentElement) throw new Error("empty iframe");
          const html = doc.documentElement.outerHTML;
          iframe.remove();
          resolve(new DOMParser().parseFromString(html, "text/html"));
        } catch (err) {
          iframe.remove();
          reject(err);
        }
      });
      iframe.addEventListener("error", () => {
        clearTimeout(timer);
        iframe.remove();
        reject(new Error("iframe error"));
      });
      const root = document.getElementById("nga-promax-root") || document.body;
      root.appendChild(iframe);
      iframe.src = url;
    });
  }

  async function fetchDocument(url) {
    try {
      return await loadViaIframe(url);
    } catch {
      /* 原站若禁止嵌套，再退回 fetch */
    }
    const res = await fetch(url, { credentials: "include" });
    const buf = await res.arrayBuffer();
    const headUtf8 = new TextDecoder("utf-8").decode(buf.slice(0, 800));
    const header = res.headers.get("content-type") || "";
    let charset = "gbk";
    const m = (header + " " + headUtf8).match(/charset\s*=\s*["']?([\w-]+)/i);
    if (m) charset = m[1].toLowerCase();
    let textContent;
    try {
      textContent = new TextDecoder(charset).decode(buf);
    } catch {
      textContent = new TextDecoder("utf-8").decode(buf);
    }
    return new DOMParser().parseFromString(textContent, "text/html");
  }

  function countContentImages(el) {
    if (!el) return 0;
    return qsa(el, "img").filter((img) => !isSmile(img) && imageSrc(img)).length;
  }

  function isPagerName(name) {
    return /^(后页|前页|末页|首页|论坛首页|收藏|发表回复|更多|>|<|…|\d+)$/.test(name);
  }

  function isThreadListScope(el) {
    return Boolean(
      el?.closest?.(
        "#m_threads, #topicrows, #m_posts, #m_posts_c, #m_pbtntop, #m_pbtnbtm, #pagebtop, #pagebbot, .pager, #nga-promax-root, #nga-promax-boot"
      )
    );
  }

  function isHugeContainer(el) {
    return Boolean(el?.querySelector?.("#m_threads, #topicrows, #m_posts_c, #m_posts"));
  }

  function tabLabel(el) {
    let s = "";
    for (const n of el.childNodes) {
      if (n.nodeType === Node.TEXT_NODE) s += n.textContent;
    }
    return s.replace(/\s+/g, " ").trim();
  }

  function forumLinkOf(a) {
    const href = absUrl(a.getAttribute("href"));
    if (!/thread\.php/i.test(href)) return null;
    const fid = param("fid", href);
    const stid = param("stid", href);
    if (!fid && !stid) return null;
    const name = text(a).replace(/\s+/g, " ");
    if (!name || isPagerName(name) || name.length > 40) return null;
    if (param("page", href) && /^\d+$/.test(name)) return null;
    if (isThreadListScope(a)) return null;
    return { name, href, fid: fid || "s" + stid, sub: "" };
  }

  function collectForumLinks(scope) {
    if (!scope || isHugeContainer(scope)) return [];
    const items = [];
    const seen = new Set();
    for (const a of qsa(scope, "a[href*='thread.php']")) {
      const item = forumLinkOf(a);
      if (!item || seen.has(item.fid + ":" + item.name)) continue;
      seen.add(item.fid + ":" + item.name);
      items.push(item);
    }
    return items;
  }

  function countMenuItems(groups) {
    return (groups || []).reduce((n, g) => n + (g.items?.length || 0), 0);
  }

  function asMenu(items) {
    const list = (items || []).filter((it) => it.name && it.name !== "NGA");
    return list.length ? [{ title: "", items: list }] : [];
  }

  function decodeNgaJson(txt) {
    if (!txt) return null;
    try {
      return JSON.parse(txt);
    } catch {
      /* NGA json_encode 数字键不带引号 */
    }
    try {
      return JSON.parse(String(txt).replace(/([{,]\s*)(\d+)\s*:/g, '$1"$2":'));
    } catch {
      return null;
    }
  }

  function parseForumViewHisFromStorage() {
    let storage;
    try {
      storage = localStorage;
    } catch {
      return [];
    }
    const now = Math.floor(Date.now() / 1000);
    const items = [];
    const seen = new Set();
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key || !/ForumViewHis$/.test(key)) continue;
      const raw = storage.getItem(key);
      if (!raw || raw.length < 11) continue;
      const exp = parseInt(raw.slice(0, 10), 10);
      if (!Number.isFinite(exp) || exp <= now) continue;
      const data = decodeNgaJson(raw.slice(10));
      if (!data || typeof data !== "object") continue;
      const keys = Object.keys(data)
        .map((k) => parseInt(k, 10))
        .filter((n) => Number.isFinite(n))
        .sort((a, b) => b - a);
      const dup = {};
      for (const k of keys) {
        const row = data[k];
        if (!row || typeof row !== "object") continue;
        const fid = Number(row[0] ?? row["0"]) || 0;
        const stid = Number(row[5] ?? row["5"]) || 0;
        const mark = fid + "_" + stid;
        dup[mark] = (dup[mark] || 0) + 1;
        if (dup[mark] >= 2) continue;
        const stidName = String(row[6] ?? row["6"] ?? "").trim();
        const fidName = String(row[1] ?? row["1"] ?? "").trim();
        if (stid && stidName && !seen.has("s" + stid)) {
          if (!isPagerName(stidName) && stidName.length <= 40) {
            seen.add("s" + stid);
            items.push({
              name: stidName,
              href: absUrl(`/thread.php?stid=${stid}`),
              fid: "s" + stid,
              sub: "",
            });
          }
        } else if (fid && fidName && !seen.has(String(fid))) {
          if (isPagerName(fidName) || fidName.length > 40) continue;
          seen.add(String(fid));
          items.push({
            name: fidName,
            href: absUrl(`/thread.php?fid=${fid}`),
            fid: String(fid),
            sub: "",
          });
        }
      }
    }
    return asMenu(items);
  }

  function findNgaHoverTabs(root = document) {
    const tabs = [];
    const push = (el) => {
      if (!el || el.closest("#nga-promax-root, #nga-promax-boot")) return;
      if (!tabs.includes(el)) tabs.push(el);
    };
    for (const el of qsa(root, ".nav_root_c, a.nav_root")) push(el);
    for (const el of qsa(root, "a, span, li, td, div, button")) {
      if (tabLabel(el) === "NGA" || text(el) === "NGA") push(el);
    }
    return tabs;
  }

  function parseFloatingForumMenu(root = document) {
    let best = [];
    for (const el of qsa(root, "div, span, ul, td")) {
      if (el.closest("#nga-promax-root, #nga-promax-boot")) continue;
      if (isHugeContainer(el) || isThreadListScope(el)) continue;
      const pos = el.style?.position || "";
      if (pos !== "absolute" && pos !== "fixed") continue;
      const items = collectForumLinks(el).filter((it) => it.name !== "NGA");
      if (items.length > best.length && items.length <= 40) best = items;
    }
    return asMenu(best);
  }

  function fireHover(el) {
    const opts = { bubbles: true, cancelable: true, view: window };
    el.dispatchEvent(new MouseEvent("mouseenter", opts));
    el.dispatchEvent(new MouseEvent("mouseover", opts));
  }

  function fireLeave(el) {
    const opts = { bubbles: true, cancelable: true, view: window };
    el.dispatchEvent(new MouseEvent("mouseout", opts));
    el.dispatchEvent(new MouseEvent("mouseleave", opts));
  }

  function parseForumMenu(root = document) {
    const floating = parseFloatingForumMenu(root);
    if (countMenuItems(floating) >= 3) return floating;

    for (const tab of findNgaHoverTabs(root)) {
      const scopes = [
        tab.nextElementSibling,
        tab.parentElement && [...tab.parentElement.children].find((c) => c !== tab),
        tab.closest("li, span.block, td, .block, .nav, #m_nav, #mainmenu"),
        tab.parentElement,
        tab.parentElement && tab.parentElement.parentElement,
      ].filter(Boolean);
      for (const scope of scopes) {
        if (isHugeContainer(scope)) continue;
        const items = collectForumLinks(scope).filter((it) => it.name !== "NGA");
        if (items.length >= 3 && items.length <= 40) return asMenu(items);
      }
    }

    for (const sel of ["#startmenu", "#mainmenu", "#navv", "#b_nav", "#forummenu", "#m_nav"]) {
      const menu = qs(root, sel);
      if (!menu) continue;
      const items = collectForumLinks(menu);
      if (items.length >= 3 && items.length <= 40) return asMenu(items);
    }
    return [];
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function expandAndParseNgaMenu() {
    const tabs = findNgaHoverTabs(document);
    if (!tabs.length) return [];
    for (const tab of tabs) {
      fireHover(tab);
      if (tab.parentElement) fireHover(tab.parentElement);
    }
    await delay(80);
    let menu = parseFloatingForumMenu(document);
    if (countMenuItems(menu) < 3) {
      await delay(220);
      menu = parseForumMenu(document);
    }
    if (countMenuItems(menu) < 3) menu = parseFloatingForumMenu(document);
    for (const tab of tabs) {
      fireLeave(tab);
      if (tab.parentElement) fireLeave(tab.parentElement);
    }
    return menu;
  }

  async function loadForumMenu() {
    const fromHis = parseForumViewHisFromStorage();
    if (countMenuItems(fromHis) >= 1) {
      chrome.storage.local.set({ ngaTabMenu: fromHis });
      return fromHis;
    }
    let pageMenu = parseForumMenu(document);
    if (countMenuItems(pageMenu) >= 3) {
      chrome.storage.local.set({ ngaTabMenu: pageMenu });
      return pageMenu;
    }
    try {
      pageMenu = await expandAndParseNgaMenu();
    } catch (err) {
      console.error("[NGA文档壳] 展开原站下拉", err);
    }
    if (countMenuItems(pageMenu) >= 3) {
      chrome.storage.local.set({ ngaTabMenu: pageMenu });
      return pageMenu;
    }
    const stored = await chrome.storage.local.get("ngaTabMenu");
    const cached = Array.isArray(stored.ngaTabMenu) ? stored.ngaTabMenu : [];
    if (countMenuItems(cached) >= 1) return cached;
    return pageMenu;
  }

  return {
    isBoardList,
    isThread,
    parseList,
    parseThread,
    parseFloors,
    parseForumMenu,
    loadForumMenu,
    fetchDocument,
    absUrl,
    param,
    findFid,
    findStid,
    findTid,
    currentPage,
    isSmile,
    countContentImages,
    imageSrc,
    fullImageSrc,
    applyImageSrc,
    maxPageFrom,
  };
})();
