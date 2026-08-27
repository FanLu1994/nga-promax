const NgaPromaxReply = (() => {
  function fillHidden(form, name, value) {
    let input = form.querySelector(`[name="${name}"]`);
    if (!input) {
      input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      form.appendChild(input);
    }
    input.value = value == null ? "" : String(value);
  }

  function quoteBlock(floor, body) {
    const excerpt = String(floor.contentText || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
    const pid = floor.pid || "0";
    const tid = body.tid;
    const uid = floor.uid || "0";
    const name = floor.author || "匿名";
    const time = floor.time || "";
    return `[quote][pid=${pid},${tid},1]Reply[/pid] [b]Post by [uid=${uid}]${name}[/uid]${
      time ? ` (${time})` : ""
    }:[/b]\n${excerpt}\n[/quote]\n`;
  }

  function readIframeResult(iframe) {
    try {
      const href = iframe.contentWindow?.location?.href || "";
      const doc = iframe.contentDocument;
      const html = doc?.documentElement?.innerText || doc?.body?.innerText || "";
      if (/发贴完毕|发帖完毕/.test(html)) return { ok: true, message: "发贴完毕" };
      if (/read\.php/i.test(href) && !/ERROR[:：]/.test(html) && !/未登录|请先登录/.test(html)) {
        return { ok: true, message: "发贴完毕" };
      }
      const err = html.match(/ERROR[:：]\s*([^\n]+)/);
      if (err) return { ok: false, message: err[1].trim() };
      if (/未登录|请先登录/.test(html)) return { ok: false, message: "需要登录后才能回复" };
      if (html.trim()) return { ok: false, message: html.trim().slice(0, 160) };
    } catch (e) {
      return { ok: false, message: "无法读取回帖结果" };
    }
    return { ok: false, message: "回帖无响应" };
  }

  function submit(fields) {
    return new Promise((resolve) => {
      const iframe = document.createElement("iframe");
      const name = "nga-promax-post-" + Date.now();
      iframe.name = name;
      iframe.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
      const form = document.createElement("form");
      form.method = "POST";
      form.action = NgaPromaxParser.absUrl("/post.php");
      form.target = name;
      form.acceptCharset = "GBK";
      form.style.display = "none";
      fillHidden(form, "step", "2");
      fillHidden(form, "action", "reply");
      fillHidden(form, "tid", fields.tid);
      fillHidden(form, "fid", fields.fid || "");
      fillHidden(form, "post_content", fields.content);
      fillHidden(form, "nojump", "1");
      fillHidden(form, "lite", "js");

      let done = false;
      const finish = (result) => {
        if (done) return;
        done = true;
        iframe.remove();
        form.remove();
        resolve(result);
      };

      iframe.addEventListener("load", () => {
        const href = iframe.contentWindow?.location?.href || "";
        if (!href || href === "about:blank") return;
        finish(readIframeResult(iframe));
      });
      setTimeout(() => finish({ ok: false, message: "回帖超时" }), 15000);

      const root = document.getElementById("nga-promax-root") || document.body;
      root.appendChild(iframe);
      root.appendChild(form);
      form.submit();
    });
  }

  return { quoteBlock, submit };
})();
