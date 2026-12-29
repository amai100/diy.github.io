(() => {
  "use strict";

  const app = document.getElementById("app");
  const modalRoot = document.getElementById("modal-root");
  const SIDEBAR_KEY = "workshop_admin_sidebar_collapsed";
  const DESKTOP_SIDEBAR_QUERY = "(min-width: 981px)";

  /* ------------------------------------------------------------------ *
   * Icons
   * ------------------------------------------------------------------ */
  const ICONS = {
    dashboard:
      '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="11" y="3" width="6" height="6" rx="1"/><rect x="3" y="11" width="6" height="6" rx="1"/><rect x="11" y="11" width="6" height="6" rx="1"/>',
    file: '<path d="M5 2.5h6l4 4V17.5H5z"/><path d="M11 2.5v4h4"/><path d="M7.5 10h5M7.5 13h5"/>',
    mail: '<rect x="2.5" y="4.5" width="15" height="11" rx="1"/><path d="M3 5.5l7 5.5 7-5.5"/>',
    user: '<circle cx="10" cy="7" r="3"/><path d="M3.8 17c.6-3 3-4.5 6.2-4.5s5.6 1.5 6.2 4.5"/>',
    logout: '<path d="M8 3H4v14h4"/><path d="M12 6.5L15.5 10 12 13.5"/><path d="M15.5 10H8"/>',
    external: '<path d="M8 4H4v12h12v-4"/><path d="M11 3h6v6"/><path d="M17 3l-8 8"/>',
    plus: '<path d="M10 4v12M4 10h12"/>',
    search: '<circle cx="8.7" cy="8.7" r="5.2"/><path d="M12.6 12.6L17 17"/>',
    edit: '<path d="M3.5 16.5l1-4L14 3l3 3L7.5 15.5z"/><path d="M11.5 4.5l3 3"/>',
    trash:
      '<path d="M4 6h12"/><path d="M7 6V4h6v2"/><path d="M5.5 6l.7 10h7.6l.7-10"/><path d="M8.5 9v4.5M11.5 9v4.5"/>',
    image:
      '<rect x="3" y="4" width="14" height="12" rx="1"/><circle cx="7.2" cy="8.2" r="1.4"/><path d="M3.5 14l4-4 3.3 3.1 2.2-2.1 3.5 3.5"/>',
    eye: '<path d="M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5z"/><circle cx="10" cy="10" r="2.2"/>',
    check: '<path d="M4 10.5l4 4 8-9"/>',
    close: '<path d="M5 5l10 10M15 5L5 15"/>',
    menu: '<path d="M3 5.5h14M3 10h14M3 14.5h14"/>',
    copy: '<rect x="7" y="7" width="9.5" height="9.5" rx="1"/><path d="M12.8 7V4.6a1.1 1.1 0 00-1.1-1.1H4.6a1.1 1.1 0 00-1.1 1.1v7.1a1.1 1.1 0 001.1 1.1H7"/>',
    archive: '<rect x="3" y="4" width="14" height="4" rx="1"/><path d="M4.5 8v7.5h11V8"/><path d="M8 11h4"/>',
    inbox:
      '<path d="M3 11l2-6h10l2 6"/><path d="M3 11v4h14v-4"/><path d="M3 11h4l1 2h4l1-2h4"/>',
    save: '<path d="M4 3.5h10l2 2v11H4z"/><path d="M7 3.5v5h6v-5"/><path d="M7 16.5v-5h6v5"/>',
    back: '<path d="M16 10H4"/><path d="M9 5l-5 5 5 5"/>',
    clock: '<circle cx="10" cy="10" r="7"/><path d="M10 6v4.5l3 1.8"/>',
    spark:
      '<path d="M10 2.8l1.7 4.7 4.8 1.8-4.8 1.7L10 15.8l-1.7-4.8L3.5 9.3l4.8-1.8z"/>',
    lock: '<rect x="4.5" y="9" width="11" height="8" rx="1"/><path d="M7 9V6.5a3 3 0 016 0V9"/>',
    restore: '<path d="M4 10a6 6 0 1 0 1.8-4.3"/><path d="M4 4v4h4"/>',
    history: '<path d="M4 10a6 6 0 1 0 1.8-4.3"/><path d="M4 4v4h4"/><path d="M10 6.6V10l2.4 1.4"/>',
    layout: '<rect x="3" y="3" width="14" height="14" rx="1"/><path d="M3 8h14"/><path d="M8 8v9"/>',
    };

  function icon(name, className = "") {
    return `<svg class="icon${className ? ` ${className}` : ""}" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ""}</svg>`;
  }

  /* ------------------------------------------------------------------ *
   * Helpers
   * ------------------------------------------------------------------ */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function esc(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function fmtDate(iso, { full = false } = {}) {
    if (!iso) return "—";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "—";
    const fmt = new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const parts = Object.fromEntries(fmt.formatToParts(date).map((part) => [part.type, part.value]));
    const md = `${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
    return full ? `${parts.year}-${md}` : md;
  }

  function greeting() {
    const hour = Number(
      new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Shanghai", hour: "2-digit", hourCycle: "h23" }).format(new Date()),
    );
    if (hour < 6) return "夜深了";
    if (hour < 12) return "早上好";
    if (hour < 18) return "下午好";
    return "晚上好";
  }

  function avatarChar(name) {
    const first = Array.from(String(name || "访").trim())[0] || "访";
    return first.toUpperCase();
  }

  function stripMarkdown(markdown, limit = 140) {
    const text = String(markdown || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[#>*_`~|\-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return text.length > limit ? `${text.slice(0, limit)}…` : text;
  }

  function articleTitle(article) {
    return (article.title_zh || "").trim() || (article.title_en || "").trim() || "未命名文章";
  }

  function articleExcerpt(article) {
    const chosen = (article.excerpt_zh || "").trim() || (article.excerpt_en || "").trim();
    if (chosen) return chosen;
    return stripMarkdown((article.body_zh || "").trim() || (article.body_en || "").trim());
  }

  function hasZh(article) {
    return Boolean((article.title_zh || "").trim() || (article.body_zh || "").trim());
  }

  function hasEn(article) {
    return Boolean((article.title_en || "").trim() || (article.body_en || "").trim());
  }

  function publicArticleUrl(article) {
    const slug = encodeURIComponent(article.slug || "");
    return hasZh(article) || !hasEn(article) ? `/articles/${slug}` : `/en/articles/${slug}`;
  }

  function tagsText(tags) {
    return Array.isArray(tags) ? tags.join(", ") : "";
  }

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, "");
    const parts = raw.split("/").filter(Boolean);
    if (!parts.length || parts[0] === "dashboard") return { name: "dashboard", id: null };
    if (parts[0] === "articles") {
      if (parts[1] === "new") return { name: "editor", id: null };
      if (parts[1] && parts[2] === "edit") {
        const id = Number(parts[1]);
        if (Number.isInteger(id) && id > 0) return { name: "editor", id };
      }
      return { name: "articles", id: null };
    }
    if (parts[0] === "messages") {
      const id = parts[1] ? Number(parts[1]) : null;
      return { name: "messages", id: id && Number.isInteger(id) && id > 0 ? id : null };
    }
    if (parts[0] === "site") return { name: "site", id: null };
    if (parts[0] === "collections") return { name: "collections", id: null };
    if (parts[0] === "account") return { name: "account", id: null };
    return { name: "dashboard", id: null };
  }

  /* ------------------------------------------------------------------ *
   * State + API
   * ------------------------------------------------------------------ */
  const state = {
    user: null,
    unreadCount: 0,
    currentRoute: null,
    editor: null,
    articles: [],
    trashArticles: [],
    collections: [],
    articleFilter: { mode: "active", status: "all", q: "", collection: "all", page: 1 },
    collectionEditor: null,
    siteReleasedVisible: 4,
    siteWipVisible: 4,
    siteShowEnglish: false,
    siteContent: null,
    messages: [],
    messageKinds: { request: "需求", feedback: "建议", collab: "合作", other: "其他" },
    messageFilter: { status: "all", q: "" },
    activeMessageId: null,
    viewAbort: null,
    collectionAbort: null,
  };

  class ApiError extends Error {
    constructor(message, status = 0) {
      super(message);
      this.name = "ApiError";
      this.status = status;
    }
  }

  async function api(path, { method = "GET", body, skipUnauthorized = false } = {}) {
    const options = { method, credentials: "same-origin", headers: { Accept: "application/json" } };
    if (body instanceof FormData) {
      options.body = body;
    } else if (body !== undefined) {
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }
    let response;
    try {
      response = await fetch(path, options);
    } catch {
      throw new ApiError("网络连不上，请确认本地服务仍在运行。", 0);
    }
    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    if (response.status === 401 && !skipUnauthorized) {
      handleUnauthorized();
      throw new ApiError((data && data.error) || "登录已过期，请重新登录。", 401);
    }
    if (!response.ok || (data && data.ok === false)) {
      throw new ApiError((data && data.error) || "请求没有成功，请稍后再试。", response.status);
    }
    return data || { ok: true };
  }

  /* ------------------------------------------------------------------ *
   * Toast
   * ------------------------------------------------------------------ */
  let toastTimer = 0;
  function showToast(message, type = "ok") {
    const node = $("[data-admin-toast]");
    if (!node || !message) return;
    node.textContent = message;
    node.classList.toggle("is-error", type === "error");
    node.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => node.classList.remove("is-visible"), type === "error" ? 3600 : 2400);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      /* fall through */
    }
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      document.body.append(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }

  /* ------------------------------------------------------------------ *
   * Modals
   * ------------------------------------------------------------------ */
  function cleanupModal() {
    if (!modalRoot) return;
    modalRoot.innerHTML = "";
    document.body.classList.remove("modal-open");
  }

  function showConfirm({ title, message, confirmText = "确认", cancelText = "取消", danger = false }) {
    return new Promise((resolve) => {
      if (!modalRoot) return resolve(false);
      modalRoot.innerHTML = `<div class="modal-backdrop" data-modal-backdrop>
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal__head">
            <h2 class="modal__title" id="modal-title">${esc(title)}</h2>
            <button type="button" class="modal__close" data-modal-close aria-label="关闭">×</button>
          </div>
          <div class="modal__body"><p>${esc(message)}</p></div>
          <div class="modal__actions">
            <button type="button" class="a-btn a-btn--ghost" data-modal-cancel>${esc(cancelText)}</button>
            <button type="button" class="a-btn ${danger ? "a-btn--danger" : "a-btn--primary"}" data-modal-confirm>${esc(confirmText)}</button>
          </div>
        </div>
      </div>`;
      document.body.classList.add("modal-open");
      const backdrop = $("[data-modal-backdrop]", modalRoot);
      const finish = (value) => {
        document.removeEventListener("keydown", onKey);
        cleanupModal();
        resolve(value);
      };
      const onKey = (event) => {
        if (event.key === "Escape") finish(false);
      };
      document.addEventListener("keydown", onKey);
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) finish(false);
      });
      $("[data-modal-close]", backdrop)?.addEventListener("click", () => finish(false));
      $("[data-modal-cancel]", backdrop)?.addEventListener("click", () => finish(false));
      $("[data-modal-confirm]", backdrop)?.addEventListener("click", () => finish(true));
      ($("[data-modal-cancel]", backdrop) || $("[data-modal-confirm]", backdrop))?.focus({ preventScroll: true });
    });
  }

  function showPromptModal({ title, hint = "", label = "链接", placeholder = "", value = "", confirmText = "确定", validate = null }) {
    return new Promise((resolve) => {
      if (!modalRoot) return resolve(null);
      modalRoot.innerHTML = `<div class="modal-backdrop" data-modal-backdrop>
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal__head">
            <h2 class="modal__title" id="modal-title">${esc(title)}</h2>
            <button type="button" class="modal__close" data-modal-close aria-label="关闭">×</button>
          </div>
          <form class="modal__form" novalidate>
            <div class="modal__body">
              ${hint ? `<p class="modal__hint">${hint}</p>` : ""}
              <label class="a-field">
                <span class="a-label">${esc(label)}</span>
                <input class="a-input" type="text" data-modal-input value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off" spellcheck="false">
              </label>
              <p class="modal__error" data-modal-error></p>
            </div>
            <div class="modal__actions">
              <button type="button" class="a-btn a-btn--ghost" data-modal-cancel>取消</button>
              <button type="submit" class="a-btn a-btn--primary">${esc(confirmText)}</button>
            </div>
          </form>
        </div>
      </div>`;
      document.body.classList.add("modal-open");
      const backdrop = $("[data-modal-backdrop]", modalRoot);
      const input = $("[data-modal-input]", backdrop);
      const errorNode = $("[data-modal-error]", backdrop);
      const finish = (result) => {
        document.removeEventListener("keydown", onKey);
        cleanupModal();
        resolve(result);
      };
      const onKey = (event) => {
        if (event.key === "Escape") finish(null);
      };
      document.addEventListener("keydown", onKey);
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) finish(null);
      });
      $("[data-modal-close]", backdrop)?.addEventListener("click", () => finish(null));
      $("[data-modal-cancel]", backdrop)?.addEventListener("click", () => finish(null));
      $("form", backdrop)?.addEventListener("submit", (event) => {
        event.preventDefault();
        const raw = input.value.trim();
        const message = validate ? validate(raw) : !raw ? "请填写内容。" : "";
        if (message) {
          errorNode.textContent = message;
          input.focus();
          return;
        }
        finish(raw);
      });
      window.setTimeout(() => {
        input.focus();
        if (value) input.select();
      }, 30);
    });
  }

  /* ------------------------------------------------------------------ *
   * Unauthorized + boot/login
   * ------------------------------------------------------------------ */
  function handleUnauthorized(message = "") {
    if (!state.user) return;
    state.user = null;
    state.currentRoute = null;
    state.editor = null;
    state.messages = [];
    state.articles = [];
    state.activeMessageId = null;
    renderLogin(message || "登录已过期，请重新登录。");
  }

  function renderLogin(message = "", tone = "error") {
    state.viewAbort?.abort();
    state.viewAbort = null;
    state.user = null;
    state.editor = null;
    document.title = "登录 · 工房后台";
    if (app) app.dataset.state = "login";
    app.innerHTML = `<div class="login-page">
      <aside class="login-art" aria-label="DIY机器人工房">
        <a class="login-brand" href="/">
          <img src="/assets/img/logo-mark-192.webp" alt="" width="48" height="48">
          <span><span class="login-brand__name">DIY机器人工房</span></span>
        </a>
        <div class="login-quote">
          <p class="login-quote__title">把文章、图片和留言，<br>收进同一间工房。</p>
          <p class="login-quote__text">写 Markdown、传图片、贴视频链接；留言只有登录后才会出现。访客看不到，搜索引擎也进不来。</p>
        </div>
      </aside>
      <main class="login-main">
        <div class="login-main__inner">
          <a class="login-mobile-brand" href="/">
            <img src="/assets/img/logo-mark-192.webp" alt="" width="38" height="38">
            <span><span class="login-brand__name">DIY机器人工房</span></span>
          </a>
          <a class="login-back" href="/"><span aria-hidden="true">←</span> 回网站</a>
          <section class="login-card" aria-labelledby="login-title">
            <h1 id="login-title">进入工房后台</h1>
            <p class="login-card__lead">用管理员账号登录。这里可以管理文章、上传图片、查看只有你能看到的留言。</p>
            <div class="login-error${tone === "success" ? " login-error--success" : ""}" data-login-error role="alert" ${message ? "" : "hidden"}>${esc(message)}</div>
            <form class="login-form" id="login-form" novalidate>
              <label class="a-field" for="login-username">
                <span class="a-label">账号</span>
                <input class="a-input" id="login-username" name="username" type="text" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="管理员账号" required autofocus>
              </label>
              <label class="a-field" for="login-password">
                <span class="a-label">密码</span>
                <span class="password-wrap">
                  <input class="a-input" id="login-password" name="password" type="password" autocomplete="current-password" placeholder="登录密码" required>
                  <button class="password-toggle" type="button" data-toggle-password aria-label="显示密码">显示</button>
                </span>
              </label>
              <div class="login-forgot">
                <button class="login-link" type="button" data-forgot-password>忘记密码？用密保找回</button>
              </div>
              <p class="login-error" data-login-form-error role="alert" hidden></p>
              <button class="login-submit" type="submit" data-login-submit>进入后台 <span aria-hidden="true">→</span></button>
            </form>
            <div class="login-card__foot">
              <span>没有公开注册入口 · 只有站长能登录</span>
              <a href="/">回网站</a>
            </div>
          </section>
        </div>
      </main>
    </div>`;
    bindLoginView();
  }

  function renderRecovery() {
    state.viewAbort?.abort();
    state.viewAbort = null;
    state.user = null;
    state.editor = null;
    document.title = "找回密码 · 工房后台";
    if (app) app.dataset.state = "login";
    app.innerHTML = `<div class="login-page">
      <aside class="login-art" aria-label="DIY机器人工房">
        <a class="login-brand" href="/">
          <img src="/assets/img/logo-mark-192.webp" alt="" width="48" height="48">
          <span><span class="login-brand__name">DIY机器人工房</span></span>
        </a>
        <div class="login-quote">
          <p class="login-quote__title">忘了密码，<br>也能自己回到工房。</p>
          <p class="login-quote__text">回答你事先设好的密保问题，就可以重设登录密码。重设后，所有旧登录状态都会失效。</p>
        </div>
      </aside>
      <main class="login-main">
        <div class="login-main__inner">
          <a class="login-mobile-brand" href="/">
            <img src="/assets/img/logo-mark-192.webp" alt="" width="38" height="38">
            <span><span class="login-brand__name">DIY机器人工房</span></span>
          </a>
          <a class="login-back" href="/"><span aria-hidden="true">←</span> 回网站</a>
          <section class="login-card" aria-labelledby="recovery-title">
            <h1 id="recovery-title">找回密码</h1>
            <p class="login-card__lead">先输入管理员账号，回答密保问题后就能设置新密码。没设置过密保的话，需要先登录后台在「账号与安全」里设置。</p>
            <div class="login-error" data-recovery-error role="alert" hidden></div>
            <form class="login-form" id="recovery-form" novalidate>
              <label class="a-field" for="recovery-username">
                <span class="a-label">账号</span>
                <input class="a-input" id="recovery-username" name="username" type="text" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="管理员账号" required>
              </label>
              <div data-recovery-step-one>
                <button class="login-submit" type="submit" data-recovery-next>下一步：查看密保问题 <span aria-hidden="true">→</span></button>
              </div>
              <div class="recovery-step" data-recovery-step-two hidden>
                <div class="recovery-question">
                  <span class="a-label">密保问题</span>
                  <p data-recovery-question></p>
                </div>
                <label class="a-field" for="recovery-answer">
                  <span class="a-label">密保答案</span>
                  <input class="a-input" id="recovery-answer" name="answer" type="text" autocomplete="off" spellcheck="false" placeholder="填写你设置密保时的答案" required>
                </label>
                <label class="a-field" for="recovery-new-password">
                  <span class="a-label">新密码 <span class="a-label__hint">至少 8 位</span></span>
                  <input class="a-input" id="recovery-new-password" name="newPassword" type="password" autocomplete="new-password" minlength="8" placeholder="设置新的登录密码" required>
                </label>
                <label class="a-field" for="recovery-confirm-password">
                  <span class="a-label">再输一次新密码</span>
                  <input class="a-input" id="recovery-confirm-password" name="confirmPassword" type="password" autocomplete="new-password" minlength="8" placeholder="确认新密码" required>
                </label>
                <button class="login-submit" type="submit" data-recovery-submit>重置密码 <span aria-hidden="true">→</span></button>
              </div>
            </form>
            <div class="login-card__foot">
              <button class="login-link" type="button" data-recovery-back>← 返回登录</button>
              <a href="/">回网站</a>
            </div>
          </section>
        </div>
      </main>
    </div>`;
    bindRecoveryView();
  }

  function bindRecoveryView() {
    const form = $("#recovery-form");
    if (!form) return;
    const usernameInput = $("#recovery-username");
    const stepOne = $("[data-recovery-step-one]");
    const stepTwo = $("[data-recovery-step-two]");
    const questionNode = $("[data-recovery-question]");
    const answerInput = $("#recovery-answer");
    const newInput = $("#recovery-new-password");
    const confirmInput = $("#recovery-confirm-password");
    const errorBox = $("[data-recovery-error]");
    const nextButton = $("[data-recovery-next]");
    const submitButton = $("[data-recovery-submit]");
    let questionLoaded = false;
    const showError = (text) => {
      errorBox.textContent = text;
      errorBox.hidden = !text;
    };
    $("[data-recovery-back]")?.addEventListener("click", () => renderLogin());
    usernameInput.addEventListener("input", () => {
      if (!stepTwo.hidden) {
        stepTwo.hidden = true;
        stepOne.hidden = false;
        questionLoaded = false;
        usernameInput.readOnly = false;
      }
      showError("");
    });
    async function loadQuestion() {
      const username = usernameInput.value.trim();
      if (!username) {
        showError("请输入管理员账号。");
        usernameInput.focus();
        return;
      }
      showError("");
      nextButton.disabled = true;
      nextButton.textContent = "正在查找密保问题…";
      try {
        const data = await api(`/api/auth/recovery?username=${encodeURIComponent(username)}`, {
          skipUnauthorized: true,
        });
        questionNode.textContent = data.question || "";
        stepOne.hidden = true;
        stepTwo.hidden = false;
        usernameInput.readOnly = true;
        questionLoaded = true;
        answerInput.focus();
      } catch (error) {
        showError(error.message || "没有找到这个账号的密保问题。");
      } finally {
        nextButton.disabled = false;
        nextButton.innerHTML = '下一步：查看密保问题 <span aria-hidden="true">→</span>';
      }
    }
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!questionLoaded) {
        await loadQuestion();
        return;
      }
      showError("");
      if (!answerInput.value.trim()) {
        showError("请填写密保答案。");
        answerInput.focus();
        return;
      }
      if (newInput.value.length < 8) {
        showError("新密码至少 8 位。");
        newInput.focus();
        return;
      }
      if (newInput.value !== confirmInput.value) {
        showError("两次输入的新密码不一致。");
        confirmInput.focus();
        return;
      }
      submitButton.disabled = true;
      submitButton.textContent = "正在重置密码…";
      try {
        await api("/api/auth/recovery", {
          method: "POST",
          body: { username: usernameInput.value.trim(), answer: answerInput.value.trim(), newPassword: newInput.value },
          skipUnauthorized: true,
        });
        renderLogin("密码已重置，请用新密码登录。", "success");
        showToast("密码已重置，请用新密码登录。");
      } catch (error) {
        showError(error.message || "重置失败，请稍后再试。");
        answerInput.select();
      } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = '重置密码 <span aria-hidden="true">→</span>';
      }
    });
  }

  function bindLoginView() {
    const form = $("#login-form");
    if (!form) return;
    const usernameInput = $("#login-username");
    const passwordInput = $("#login-password");
    const errorBox = $("[data-login-form-error]");
    const submit = $("[data-login-submit]");
    const toggle = $("[data-toggle-password]");
    $("[data-forgot-password]")?.addEventListener("click", () => renderRecovery());
    toggle?.addEventListener("click", () => {
      const show = passwordInput.type === "password";
      passwordInput.type = show ? "text" : "password";
      toggle.textContent = show ? "隐藏" : "显示";
      toggle.setAttribute("aria-label", show ? "隐藏密码" : "显示密码");
      passwordInput.focus({ preventScroll: true });
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      errorBox.hidden = true;
      errorBox.textContent = "";
      const username = usernameInput.value.trim();
      const password = passwordInput.value;
      if (!username || !password) {
        errorBox.textContent = "请输入账号和密码。";
        errorBox.hidden = false;
        (username ? passwordInput : usernameInput).focus();
        return;
      }
      submit.disabled = true;
      submit.textContent = "正在进入…";
      try {
        const data = await api("/api/auth/login", {
          method: "POST",
          body: { username, password },
          skipUnauthorized: true,
        });
        state.user = data.user;
        state.editor = null;
        state.currentRoute = null;
        if (!location.hash || location.hash === "#" || location.hash === "#/") {
          history.replaceState(null, "", "#/dashboard");
        }
        renderShell();
        showToast(`欢迎回来，${data.user.username}。`);
        await handleRoute(parseHash());
      } catch (error) {
        errorBox.textContent = error.message || "登录失败，请稍后再试。";
        errorBox.hidden = false;
        passwordInput.value = "";
        passwordInput.focus();
      } finally {
        submit.disabled = false;
        submit.textContent = "进入后台 →";
      }
    });
  }

  function renderShell() {
    if (!state.user) return;
    if (app) app.dataset.state = "shell";
    const username = state.user.username || "admin";
    app.innerHTML = `<div class="admin-shell">
      <aside class="admin-sidebar" id="admin-sidebar" aria-label="后台导航">
        <a class="admin-sidebar__brand" href="#/dashboard">
          <img src="/assets/img/logo-mark-192.webp" alt="" width="42" height="42">
          <span>
            <span class="admin-sidebar__brand-name">工房后台</span>
          </span>
        </a>
        <nav class="admin-nav" aria-label="后台功能">
          <a class="admin-nav__item" data-nav="dashboard" href="#/dashboard">${icon("dashboard")}<span>概览</span></a>
          <a class="admin-nav__item" data-nav="articles" href="#/articles">${icon("file")}<span>文章管理</span></a>
          <a class="admin-nav__item" data-nav="collections" href="#/collections">${icon("archive")}<span>合集管理</span></a>
          <a class="admin-nav__item" data-nav="messages" href="#/messages">${icon("mail")}<span>留言收件箱</span><span class="admin-nav__badge" data-unread-badge hidden>0</span></a>
          <a class="admin-nav__item" data-nav="site" href="#/site">${icon("layout")}<span>站点内容</span></a>
          <a class="admin-nav__item" data-nav="account" href="#/account">${icon("user")}<span>账号与安全</span></a>
        </nav>
        <div class="admin-sidebar__spacer"></div>
        <div class="admin-sidebar__foot">
          <a class="admin-site-link" href="/" target="_blank" rel="noopener">${icon("external")}<span>查看网站</span></a>
          <div class="admin-account">
            <span class="admin-account__avatar">${esc(avatarChar(username))}</span>
            <div>
              <span class="admin-account__name">${esc(username)}</span>
            </div>
            <button class="admin-account__logout" type="button" data-action="logout" aria-label="退出登录" title="退出登录">${icon("logout")}</button>
          </div>
        </div>
      </aside>
      <div class="admin-sidebar-backdrop" data-action="close-sidebar" aria-hidden="true"></div>
      <div class="admin-main">
        <button class="admin-menu-btn" type="button" data-action="toggle-sidebar" aria-label="收起侧边栏" aria-controls="admin-sidebar">${icon("menu")}</button>
        <main class="admin-view" id="view" tabindex="-1"></main>
      </div>
    </div>`;
    updateUnreadBadge();
    applySidebarState();
  }

  function sidebarIsDesktop() {
    return window.matchMedia(DESKTOP_SIDEBAR_QUERY).matches;
  }

  function readSidebarCollapsed() {
    try {
      return window.localStorage.getItem(SIDEBAR_KEY) === "1";
    } catch {
      return false;
    }
  }

  function writeSidebarCollapsed(collapsed) {
    try {
      window.localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0");
    } catch {
      /* private mode */
    }
  }

  function syncSidebarUI() {
    const shell = $(".admin-shell");
    const sidebar = $("#admin-sidebar");
    const toggle = $('[data-action="toggle-sidebar"]');
    if (!shell || !sidebar || !toggle) return;
    const desktop = sidebarIsDesktop();
    const open = desktop ? !shell.classList.contains("is-sidebar-collapsed") : shell.classList.contains("is-sidebar-open");
    sidebar.toggleAttribute("inert", !open);
    sidebar.setAttribute("aria-hidden", String(!open));
    toggle.setAttribute("aria-expanded", String(open));
    const label = desktop ? (open ? "收起侧边栏" : "展开侧边栏") : open ? "关闭导航" : "打开导航";
    toggle.setAttribute("aria-label", label);
    toggle.setAttribute("title", label);
  }

  function applySidebarState() {
    const shell = $(".admin-shell");
    if (!shell) return;
    if (sidebarIsDesktop()) {
      shell.classList.remove("is-sidebar-open");
      shell.classList.toggle("is-sidebar-collapsed", readSidebarCollapsed());
    } else {
      shell.classList.remove("is-sidebar-collapsed");
    }
    syncSidebarUI();
  }

  function openSidebar() {
    const shell = $(".admin-shell");
    if (!shell) return;
    if (sidebarIsDesktop()) {
      shell.classList.remove("is-sidebar-collapsed");
      writeSidebarCollapsed(false);
    } else {
      shell.classList.add("is-sidebar-open");
    }
    syncSidebarUI();
  }

  function closeSidebar() {
    const shell = $(".admin-shell");
    if (!shell) return;
    if (!sidebarIsDesktop() && shell.classList.contains("is-sidebar-open")) {
      const sidebar = $("#admin-sidebar");
      const hadFocus = Boolean(sidebar?.contains(document.activeElement));
      shell.classList.remove("is-sidebar-open");
      if (hadFocus) $('[data-action="toggle-sidebar"]')?.focus({ preventScroll: true });
    }
    syncSidebarUI();
  }

  function toggleSidebar() {
    const shell = $(".admin-shell");
    if (!shell) return;
    if (sidebarIsDesktop()) {
      const collapsed = shell.classList.toggle("is-sidebar-collapsed");
      writeSidebarCollapsed(collapsed);
      if (collapsed && $("#admin-sidebar")?.contains(document.activeElement)) {
        $('[data-action="toggle-sidebar"]')?.focus({ preventScroll: true });
      }
    } else {
      const opened = shell.classList.toggle("is-sidebar-open");
      if (!opened && $("#admin-sidebar")?.contains(document.activeElement)) {
        $('[data-action="toggle-sidebar"]')?.focus({ preventScroll: true });
      }
    }
    syncSidebarUI();
  }

  function updateUnreadBadge() {
    const badge = $("[data-unread-badge]");
    if (!badge) return;
    const count = Number(state.unreadCount || 0);
    badge.textContent = String(count);
    badge.hidden = count <= 0;
  }

  function setNav(route) {
    const key = route.name === "editor" || route.name === "articles" ? "articles" : route.name;
    $$(".admin-nav__item").forEach((item) => item.classList.toggle("is-active", item.dataset.nav === key));
  }

  function loadingMarkup(text = "正在整理工房…") {
    return `<div class="loading-state" role="status" aria-live="polite"><span class="loading-state__dots" aria-hidden="true"><i></i><i></i><i></i></span><span>${esc(text)}</span></div>`;
  }

  function errorMarkup(message) {
    return `<div class="error-state"><h3>这一页没有打开</h3><p>${esc(message || "请稍后再试。")}</p><button class="a-btn a-btn--ghost" type="button" data-action="retry-route">重新加载</button></div>`;
  }

  function emptyMarkup({ iconName = "inbox", title, text, action = "" }) {
    return `<div class="empty-state">${icon(iconName)}<h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;
  }

  /* ------------------------------------------------------------------ *
   * Routing
   * ------------------------------------------------------------------ */
  async function handleRoute(route = parseHash()) {
    if (!state.user) return;
    state.currentRoute = route;
    closeSidebar();
    const view = $("#view");
    if (!view) return;
    state.viewAbort?.abort();
    state.viewAbort = new AbortController();
    state.collectionAbort?.abort();
    state.collectionAbort = null;
    const titles = {
      dashboard: "概览",
      articles: "文章管理",
      editor: route.id ? "编辑文章" : "新建文章",
      messages: "留言收件箱",
      site: "站点内容",
      collections: "合集管理",
      account: "账号与密码",
    };
    const pageTitle = titles[route.name] || "后台";
    setNav(route);
    document.title = `${pageTitle} · 工房后台`;
    view.innerHTML = loadingMarkup();
    try {
      if (route.name === "dashboard") await loadDashboard();
      else if (route.name === "articles") await loadArticles();
      else if (route.name === "editor") await loadEditor(route.id);
      else if (route.name === "messages") await loadMessages(route.id);
      else if (route.name === "site") await loadSiteContent();
      else if (route.name === "collections") await loadCollections();
      else if (route.name === "account") renderAccountView();
    } catch (error) {
      if (error?.status === 401) return;
      view.innerHTML = errorMarkup(error?.message || "加载失败，请稍后再试。");
    }
  }

  async function onHashChange() {
    if (!state.user) return;
    const next = parseHash();
    const current = state.currentRoute;
    const inEditor = current?.name === "editor";
    const sameEditor = next.name === "editor" && next.id === current?.id;
    if (inEditor && state.editor?.dirty && !sameEditor) {
      const requested = location.hash;
      const restore = current.id ? `#/articles/${current.id}/edit` : "#/articles/new";
      history.replaceState(null, "", restore);
      const leave = await showConfirm({
        title: "还没保存",
        message: "这篇文章还有未保存的修改。离开会丢掉这些修改。",
        confirmText: "离开并丢弃修改",
        cancelText: "继续编辑",
        danger: true,
      });
      if (leave) {
        state.editor.dirty = false;
        location.hash = requested;
      }
      return;
    }
    await handleRoute(next);
  }

  async function doLogout() {
    try {
      await api("/api/auth/logout", { method: "POST", skipUnauthorized: true });
    } catch {
      /* local state is cleared regardless */
    }
    state.user = null;
    state.editor = null;
    state.currentRoute = null;
    state.articles = [];
    state.messages = [];
    state.activeMessageId = null;
    state.unreadCount = 0;
    history.replaceState(null, "", "#/dashboard");
    renderLogin();
    showToast("已退出登录。");
  }

  function bindGlobalEvents() {
    document.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const navItem = target.closest(".admin-nav__item");
      if (navItem) {
        closeSidebar();
        return;
      }
      const copyCodeBtn = target.closest("[data-copy-code]");
      if (copyCodeBtn) {
        event.preventDefault();
        const block = copyCodeBtn.closest(".code-block");
        const code = block?.querySelector("pre code") || block?.querySelector("pre");
        if (!code) return;
        window.clearTimeout(copyCodeBtn._codeCopyTimer);
        void copyText(code.innerText || code.textContent || "").then((ok) => {
          copyCodeBtn.textContent = ok ? "已复制" : "复制失败";
          copyCodeBtn.classList.toggle("is-copied", ok);
          showToast(ok ? "代码已复制。" : "复制失败，请手动选择代码复制。");
          copyCodeBtn._codeCopyTimer = window.setTimeout(() => {
            copyCodeBtn.textContent = "复制";
            copyCodeBtn.classList.remove("is-copied");
          }, 1800);
        });
        return;
      }
      const actionEl = target.closest("[data-action]");
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      if (action === "toggle-sidebar") {
        event.preventDefault();
        toggleSidebar();
      } else if (action === "close-sidebar") {
        closeSidebar();
      } else if (action === "logout") {
        event.preventDefault();
        void doLogout();
      } else if (action === "retry-route") {
        event.preventDefault();
        void handleRoute(state.currentRoute || parseHash());
      }
    });
    window.addEventListener("hashchange", () => {
      void onHashChange();
    });
    window.addEventListener("beforeunload", (event) => {
      if (state.editor?.dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeSidebar();
    });
    const sidebarMedia = window.matchMedia(DESKTOP_SIDEBAR_QUERY);
    const onSidebarMediaChange = () => {
      const shell = $(".admin-shell");
      if (!shell) return;
      if (sidebarIsDesktop()) {
        shell.classList.remove("is-sidebar-open");
        shell.classList.toggle("is-sidebar-collapsed", readSidebarCollapsed());
      } else {
        shell.classList.remove("is-sidebar-collapsed");
        shell.classList.remove("is-sidebar-open");
      }
      syncSidebarUI();
    };
    if (sidebarMedia.addEventListener) sidebarMedia.addEventListener("change", onSidebarMediaChange);
    else if (sidebarMedia.addListener) sidebarMedia.addListener(onSidebarMediaChange);
  }

  /* ------------------------------------------------------------------ *
   * Dashboard
   * ------------------------------------------------------------------ */
  async function loadDashboard() {
    const data = await api("/api/admin/overview");
    state.unreadCount = data.stats.unread;
    updateUnreadBadge();
    const view = $("#view");
    if (!view) return;
    const recentMessages = data.recentMessages?.length
      ? data.recentMessages
          .map(
            (m) => `<a class="recent-note${m.status === "unread" ? " recent-note--unread" : ""}" href="#/messages/${m.id}">
              <span class="recent-note__avatar">${esc(avatarChar(m.name))}</span>
              <span class="recent-note__main">
                <span class="recent-note__title-line">
                  <span class="recent-note__title">${esc(m.name)}</span>
                  <span class="pill pill--kind">${esc(state.messageKinds[m.kind] || "其他")}</span>
                  ${m.status === "unread" ? '<span class="pill pill--unread">未读</span>' : ""}
                  <span class="recent-note__time">${esc(fmtDate(m.created_at))}</span>
                </span>
                <span class="recent-note__excerpt">${esc(stripMarkdown(m.content, 120))}</span>
              </span>
            </a>`,
          )
          .join("")
      : `<div class="recent-note__excerpt" style="padding:14px 0">还没有留言。把 /contact 发给朋友，第一条就会出现在这里。</div>`;

    const recentArticles = data.recentArticles?.length
      ? data.recentArticles
          .map(
            (a) => `<a class="recent-article" href="#/articles/${a.id}/edit">
              <span class="recent-article__thumb">${a.cover ? `<img src="${esc(a.cover)}" alt="" loading="lazy">` : icon("file")}</span>
              <span class="recent-article__main">
                <span class="recent-article__title">${esc(articleTitle(a))}</span>
                <span class="recent-article__meta">
                  <span class="pill ${a.status === "published" ? "pill--published" : "pill--draft"}">${a.status === "published" ? "已发布" : "草稿"}</span>
                  <span>更新于 ${esc(fmtDate(a.updated_at))}</span>
                </span>
              </span>
            </a>`,
          )
          .join("")
      : `<div class="recent-note__excerpt" style="padding:14px 0">还没有文章。点右上角「写新文章」，第一篇会出现在这里。</div>`;

    view.innerHTML = `<div class="view-head">
        <div>
          <h1 class="view-title">${esc(greeting())}，工房主人。</h1>
          <p class="view-sub">文章、图片和留言都在这里。访客的纸条只有登录后才能看见，今天先处理哪一件？</p>
        </div>
        <div class="view-head__actions">
          <a class="a-btn a-btn--ghost" href="/" target="_blank" rel="noopener">${icon("external")}查看网站</a>
          <a class="a-btn a-btn--primary" href="#/articles/new">${icon("plus")}写新文章</a>
        </div>
      </div>
      <div class="stats-grid">
        <a class="stat-card stat-card--teal" href="#/articles">
          <div class="stat-card__top"><span class="stat-card__label">已发布文章</span><span class="stat-card__icon">${icon("file")}</span></div>
          <span class="stat-card__value">${Number(data.stats.published || 0)}</span>
          <span class="stat-card__meta">公开在工房日志里</span>
        </a>
        <a class="stat-card stat-card--amber" href="#/articles">
          <div class="stat-card__top"><span class="stat-card__label">草稿</span><span class="stat-card__icon">${icon("edit")}</span></div>
          <span class="stat-card__value">${Number(data.stats.drafts || 0)}</span>
          <span class="stat-card__meta">只有后台看得到</span>
        </a>
        <a class="stat-card stat-card--orange" href="#/messages">
          <div class="stat-card__top"><span class="stat-card__label">未读留言</span><span class="stat-card__icon">${icon("mail")}</span></div>
          <span class="stat-card__value">${Number(data.stats.unread || 0)}</span>
          <span class="stat-card__meta">等你打开收件箱</span>
        </a>
        <a class="stat-card" href="#/messages">
          <div class="stat-card__top"><span class="stat-card__label">全部留言</span><span class="stat-card__icon">${icon("archive")}</span></div>
          <span class="stat-card__value">${Number(data.stats.messages || 0)}</span>
          <span class="stat-card__meta">仅站长可见，从不公开</span>
        </a>
      </div>
      <div class="dashboard-columns">
        <div class="dashboard-col">
          <div class="a-panel">
            <div class="a-panel__head">
              <h2 class="a-panel__title">最近的留言</h2>
              <a class="a-panel__link" href="#/messages">全部留言 →</a>
            </div>
            <div class="a-panel__body">${recentMessages}</div>
          </div>
          <div class="tip-card">
            <span class="tip-card__mark" aria-hidden="true">i</span>
            <div><strong>留言是私密的。</strong>访客不用登录；提交后只会拿到一个回执编号，内容不会出现在公开页面、不会出现在页面源码或接口里，只有这里看得到。</div>
          </div>
        </div>
        <div class="dashboard-col dashboard-side">
          <div class="a-panel">
            <div class="a-panel__head">
              <h2 class="a-panel__title">最近的文章</h2>
              <a class="a-panel__link" href="#/articles">全部文章 →</a>
            </div>
            <div class="a-panel__body">${recentArticles}</div>
          </div>
          <div class="a-panel">
            <div class="a-panel__head"><h2 class="a-panel__title">快捷操作</h2></div>
            <div class="quick-actions">
              <a class="quick-action" href="#/articles/new">${icon("plus")}写新文章</a>
              <a class="quick-action" href="#/messages">${icon("mail")}查看留言</a>
              <a class="quick-action" href="/contact" target="_blank" rel="noopener">${icon("external")}打开留言页</a>
              <a class="quick-action" href="/articles" target="_blank" rel="noopener">${icon("file")}看工房日志</a>
            </div>
          </div>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------ *
   * Articles list
   * ------------------------------------------------------------------ */
  async function loadArticles() {
    const [data, collectionData] = await Promise.all([api("/api/admin/articles"), api("/api/admin/collections")]);
    state.articles = data.articles || [];
    state.trashArticles = data.trash || [];
    state.collections = collectionData.collections || [];
    state.articleFilter = { mode: "active", status: "all", q: "", collection: "all", page: 1 };
    renderArticlesView();
  }

  function articleDataset() {
    return state.articleFilter.mode === "trash" ? state.trashArticles : state.articles;
  }

  function filteredArticles() {
    const { mode, status, q, collection } = state.articleFilter;
    const needle = q.trim().toLowerCase();
    const collectionNames = new Map((state.collections || []).map((item) => [Number(item.id), collectionName(item)]));
    return articleDataset().filter((article) => {
      if (mode === "active" && status !== "all" && article.status !== status) return false;
      if (mode === "active" && collection !== "all" && Number(article.collection_id || 0) !== Number(collection)) return false;
      if (!needle) return true;
      return [
        article.title_zh,
        article.title_en,
        article.slug,
        article.excerpt_zh,
        article.excerpt_en,
        article.body_zh,
        article.body_en,
        collectionNames.get(Number(article.collection_id)) || "",
        ...(article.tags || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }

  function collectionName(item) {
    return (item?.name_zh || "").trim() || (item?.name_en || "").trim() || item?.slug || "未命名合集";
  }

  function articleRowMarkup(article) {
    const zh = hasZh(article);
    const en = hasEn(article);
    const title = articleTitle(article);
    const excerpt = articleExcerpt(article);
    const published = article.status === "published";
    const trashed = Boolean(article.deleted_at);
    const zhBadge = zh
      ? '<span class="pill">中文</span>'
      : en
        ? '<span class="pill pill--auto">中文 · 自动</span>'
        : '<span class="pill pill--draft">中文待补</span>';
    const enBadge = en
      ? '<span class="pill pill--en">EN</span>'
      : zh
        ? '<span class="pill pill--auto">EN · 自动</span>'
        : '<span class="pill pill--draft">EN 待补</span>';
    const statusBadge = trashed
      ? `<span class="pill pill--trash pill--dot">回收站</span><span class="pill">${published ? "原已发布" : "原草稿"}</span>`
      : `<span class="pill ${published ? "pill--published pill--dot" : "pill--draft pill--dot"}">${published ? "已发布" : "草稿"}</span>`;
    const collection = (state.collections || []).find((item) => Number(item.id) === Number(article.collection_id));
    const collectionBadge = collection ? `<span class="pill">${esc(collectionName(collection))}</span>` : "";
    const titleHtml = trashed
      ? `<span>${esc(title)}</span>`
      : `<a href="#/articles/${article.id}/edit">${esc(title)}</a>`;
    const subHtml = trashed
      ? `<span>/${esc(article.slug)}</span><span>删除于 ${esc(fmtDate(article.deleted_at, { full: true }))}</span>`
      : `<span>/${esc(article.slug)}</span><span>更新于 ${esc(fmtDate(article.updated_at, { full: true }))}</span>${article.published_at ? `<span>发布于 ${esc(fmtDate(article.published_at, { full: true }))}</span>` : ""}`;
    const actionsHtml = trashed
      ? `<button class="a-btn a-btn--primary a-btn--sm" type="button" data-restore-article="${article.id}">${icon("restore")}恢复</button>
         <button class="a-btn a-btn--danger a-btn--sm" type="button" data-purge-article="${article.id}">${icon("trash")}彻底删除</button>`
      : `<a class="a-btn a-btn--ghost a-btn--sm" href="#/articles/${article.id}/edit">${icon("edit")}编辑</a>
         ${published ? `<a class="a-btn a-btn--soft a-btn--sm" href="${esc(publicArticleUrl(article))}" target="_blank" rel="noopener">${icon("eye")}公开页</a>` : ""}
         <button class="a-btn a-btn--danger a-btn--sm" type="button" data-delete-article="${article.id}">${icon("trash")}移到回收站</button>`;
    return `<article class="article-row" data-article-id="${article.id}">
      <div class="article-row__thumb">${article.cover ? `<img src="${esc(article.cover)}" alt="" loading="lazy">` : icon("file")}</div>
      <div class="article-row__main">
        <div class="article-row__badges">
          ${statusBadge}
          ${zhBadge}
          ${enBadge}
          ${collectionBadge}
          ${article.tags?.length ? `<span class="pill">${esc(article.tags.slice(0, 2).join(" · "))}</span>` : ""}
        </div>
        <h3 class="article-row__title">${titleHtml}</h3>
        <p class="article-row__excerpt">${esc(excerpt || "还没有摘要，点开写两句。")}</p>
        <div class="article-row__sub">
          ${subHtml}
        </div>
      </div>
      <div class="article-row__actions">
        ${actionsHtml}
      </div>
    </article>`;
  }

  function updateArticleCounts() {
    const active = $("[data-active-count]");
    const trash = $("[data-trash-count]");
    if (active) active.textContent = String(state.articles.length);
    if (trash) trash.textContent = String(state.trashArticles.length);
  }

  function renderArticleRows() {
    const list = $("#article-list");
    if (!list) return;
    const items = filteredArticles();
    const mode = state.articleFilter.mode;
    const total = articleDataset().length;
    const pageSize = 10;
    const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
    const page = Math.min(Math.max(1, Number(state.articleFilter.page) || 1), pageCount);
    state.articleFilter.page = page;
    const pageItems = items.slice((page - 1) * pageSize, page * pageSize);
    updateArticleCounts();
    const count = $("[data-article-count]");
    if (count) {
      count.textContent = items.length === total ? `${mode === "trash" ? "回收站 " : ""}共 ${total} 篇` : `显示 ${items.length} / ${total} 篇`;
    }
    if (!items.length) {
      const filtering =
        (mode === "active" && (state.articleFilter.status !== "all" || state.articleFilter.collection !== "all")) ||
        Boolean(state.articleFilter.q.trim());
      list.innerHTML = filtering
        ? emptyMarkup({
            iconName: "search",
            title: "没有匹配的文章",
            text: "换个关键词或筛选条件试试。",
            action: '<button class="a-btn a-btn--ghost a-btn--sm" type="button" data-clear-article-filter>清除筛选</button>',
          })
        : mode === "trash"
          ? emptyMarkup({
              iconName: "trash",
              title: "回收站是空的",
              text: "移到回收站的文章会出现在这里，可以恢复或彻底删除。",
            })
          : emptyMarkup({
              iconName: "file",
              title: "还没有文章",
              text: "写第一篇工房日志，把最近折腾的东西记下来。",
              action: '<a class="a-btn a-btn--primary a-btn--sm" href="#/articles/new">写新文章</a>',
            });
      return;
    }
    const pagination =
      pageCount > 1
        ? `<nav class="article-pagination" aria-label="文章分页">
            <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-article-page="${page - 1}" ${page <= 1 ? "disabled" : ""}>← 上一页</button>
            <span class="article-pagination__status">第 ${page} / ${pageCount} 页 · 每页 ${pageSize} 篇</span>
            <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-article-page="${page + 1}" ${page >= pageCount ? "disabled" : ""}>下一页 →</button>
          </nav>`
        : "";
    list.innerHTML = `<div class="article-list">${pageItems.map(articleRowMarkup).join("")}</div>${pagination}`;
  }

  function renderArticlesView() {
    const view = $("#view");
    if (!view) return;
    const mode = state.articleFilter.mode;
    const isTrash = mode === "trash";
    view.innerHTML = `<div class="view-head">
        <div>
          <h1 class="view-title">文章管理</h1>
          <p class="view-sub">用 Markdown 写文章、传图片、贴视频链接；误删先进回收站，改错可回历史版本。只写一种语言也可以，前台会自动翻译另一种。</p>
        </div>
        <div class="view-head__actions">
          ${
            isTrash && state.trashArticles.length
              ? `<button class="a-btn a-btn--danger" type="button" data-empty-trash>${icon("trash")}清空回收站</button>`
              : ""
          }
          <a class="a-btn a-btn--primary" href="#/articles/new">${icon("plus")}新建文章</a>
        </div>
      </div>
      <div class="article-tabs" role="tablist" aria-label="文章视图">
        <button class="article-tab${isTrash ? "" : " is-active"}" type="button" role="tab" aria-selected="${!isTrash}" data-article-mode="active">文章 <span class="article-tab__count" data-active-count>${state.articles.length}</span></button>
        <button class="article-tab${isTrash ? " is-active" : ""}" type="button" role="tab" aria-selected="${isTrash}" data-article-mode="trash">${icon("trash")}回收站 <span class="article-tab__count" data-trash-count>${state.trashArticles.length}</span></button>
      </div>
      <div class="toolbar">
        <div class="search-box">${icon("search")}<input id="article-search" type="search" placeholder="搜索标题、摘要、正文、标签、slug 或合集…" autocomplete="off"></div>
        ${isTrash ? "" : `<select class="filter-select" id="article-status-filter" aria-label="按状态筛选">
          <option value="all">全部状态</option>
          <option value="published">已发布</option>
          <option value="draft">草稿</option>
        </select>`}
        ${
          isTrash
            ? ""
            : `<select class="filter-select" id="article-collection-filter" aria-label="按合集筛选">
          <option value="all">全部合集</option>
          ${(state.collections || [])
            .map((item) => `<option value="${item.id}">${esc(collectionName(item))}（${item.article_count}）</option>`)
            .join("")}
        </select>`
        }
        ${isTrash ? '<span class="toolbar__hint">删除的文章会一直保留在这里，直到你点「彻底删除」；彻底删除后无法恢复。</span>' : ""}
        <span class="toolbar__count" data-article-count></span>
      </div>
      <div id="article-list"></div>`;
    renderArticleRows();
    const search = $("#article-search");
    const status = $("#article-status-filter");
    const collectionFilter = $("#article-collection-filter");
    search?.addEventListener("input", () => {
      state.articleFilter.q = search.value;
      state.articleFilter.page = 1;
      renderArticleRows();
    });
    status?.addEventListener("change", () => {
      state.articleFilter.status = status.value;
      state.articleFilter.page = 1;
      renderArticleRows();
    });
    collectionFilter?.addEventListener("change", () => {
      state.articleFilter.collection = collectionFilter.value;
      state.articleFilter.page = 1;
      renderArticleRows();
    });
    view.addEventListener("click", async (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const modeBtn = target.closest("[data-article-mode]");
      if (modeBtn) {
        state.articleFilter = { mode: modeBtn.dataset.articleMode === "trash" ? "trash" : "active", status: "all", q: "", collection: "all", page: 1 };
        renderArticlesView();
        return;
      }
      const pageBtn = target.closest("[data-article-page]");
      if (pageBtn && !pageBtn.disabled) {
        state.articleFilter.page = Number(pageBtn.dataset.articlePage) || 1;
        renderArticleRows();
        $("#article-list")?.scrollIntoView({ block: "start", behavior: "smooth" });
        return;
      }
      if (target.closest("[data-clear-article-filter]")) {
        state.articleFilter = { ...state.articleFilter, status: "all", q: "", collection: "all", page: 1 };
        if (search) search.value = "";
        if (status) status.value = "all";
        if (collectionFilter) collectionFilter.value = "all";
        renderArticleRows();
        return;
      }
      const emptyTrashBtn = target.closest("[data-empty-trash]");
      if (emptyTrashBtn) {
        if (emptyTrashBtn.dataset.busy) return;
        const count = state.trashArticles.length;
        if (!count) return;
        const confirmed = await showConfirm({
          title: "清空回收站？",
          message: `回收站里的 ${count} 篇文章会被永久删除，历史版本也会一起清掉，无法恢复。回收站外的文章不受影响。`,
          confirmText: "全部永久删除",
          cancelText: "先留着",
          danger: true,
        });
        if (!confirmed) return;
        emptyTrashBtn.dataset.busy = "1";
        emptyTrashBtn.disabled = true;
        try {
          const data = await api("/api/admin/trash", { method: "DELETE" });
          state.trashArticles = [];
          renderArticlesView();
          showToast(`回收站已清空，永久删除 ${data.deleted ?? count} 篇文章。`);
        } catch (error) {
          emptyTrashBtn.dataset.busy = "";
          emptyTrashBtn.disabled = false;
          if (error?.status !== 401) showToast(error.message || "清空回收站失败，请稍后再试。", "error");
        }
        return;
      }
      const deleteBtn = target.closest("[data-delete-article]");
      if (deleteBtn) {
        const id = Number(deleteBtn.dataset.deleteArticle);
        const article = state.articles.find((item) => item.id === id);
        if (!article) return;
        const confirmed = await showConfirm({
          title: "移到回收站？",
          message: `「${articleTitle(article)}」会立即从前台隐藏，并放进回收站；之后可以在「文章管理 → 回收站」恢复，不会立刻永久删除。`,
          confirmText: "移到回收站",
          cancelText: "先留着",
        });
        if (!confirmed) return;
        try {
          const data = await api(`/api/admin/articles/${id}`, { method: "DELETE" });
          state.articles = state.articles.filter((item) => item.id !== id);
          if (data.article) state.trashArticles = [data.article, ...state.trashArticles.filter((item) => item.id !== id)];
          renderArticleRows();
          showToast("已移到回收站，可以随时恢复。");
        } catch (error) {
          if (error?.status !== 401) showToast(error.message || "操作没有成功，请稍后再试。", "error");
        }
        return;
      }
      const restoreBtn = target.closest("[data-restore-article]");
      if (restoreBtn) {
        const id = Number(restoreBtn.dataset.restoreArticle);
        try {
          const data = await api(`/api/admin/articles/${id}/restore`, { method: "POST" });
          state.trashArticles = state.trashArticles.filter((item) => item.id !== id);
          if (data.article) state.articles = [data.article, ...state.articles.filter((item) => item.id !== id)];
          renderArticleRows();
          showToast(data.article?.status === "published" ? "已恢复，原已发布的文章已重新上线。" : "已恢复为草稿。");
        } catch (error) {
          if (error?.status !== 401) showToast(error.message || "恢复失败，请稍后再试。", "error");
        }
        return;
      }
      const purgeBtn = target.closest("[data-purge-article]");
      if (purgeBtn) {
        const id = Number(purgeBtn.dataset.purgeArticle);
        const article = state.trashArticles.find((item) => item.id === id);
        if (!article) return;
        const confirmed = await showConfirm({
          title: "彻底删除这篇文章？",
          message: `「${articleTitle(article)}」会被永久删除，历史版本也会一起清掉，无法恢复。建议确认不再需要后再操作。`,
          confirmText: "彻底删除",
          cancelText: "先留着",
          danger: true,
        });
        if (!confirmed) return;
        try {
          await api(`/api/admin/articles/${id}`, { method: "DELETE" });
          state.trashArticles = state.trashArticles.filter((item) => item.id !== id);
          renderArticleRows();
          showToast("文章已彻底删除。");
        } catch (error) {
          if (error?.status !== 401) showToast(error.message || "彻底删除失败，请稍后再试。", "error");
        }
      }
    }, { signal: state.viewAbort?.signal });
  }

  /* ------------------------------------------------------------------ *
   * Collections
   * ------------------------------------------------------------------ */
  async function loadCollections() {
    const data = await api("/api/admin/collections");
    state.collections = data.collections || [];
    renderCollectionsView();
  }

  function collectionEditorMarkup() {
    const editor = state.collectionEditor;
    if (!editor) return "";
    const isEdit = Boolean(editor.id);
    return `<section class="a-card collection-editor" aria-labelledby="collection-editor-title">
      <div class="a-card__head">
        <div>
          <h2 id="collection-editor-title">${isEdit ? "编辑合集" : "新建合集"}</h2>
          <p>一个合集可以收纳多篇文章；每篇文章只能属于一个合集。删掉合集不会删文章，只会把文章移出合集。</p>
        </div>
      </div>
      <form id="collection-form" class="collection-form" novalidate>
        <div class="site-two-col">
          <label class="a-field" for="collection-name-zh">
            <span class="a-label">中文名称 <span class="a-label__hint">中英至少填一个</span></span>
            <input class="a-input" id="collection-name-zh" name="name_zh" type="text" maxlength="80" value="${esc(editor.name_zh || "")}" placeholder="例如：工房搭建笔记" autocomplete="off">
          </label>
          <label class="a-field" for="collection-name-en">
            <span class="a-label">English name</span>
            <input class="a-input" id="collection-name-en" name="name_en" type="text" maxlength="80" value="${esc(editor.name_en || "")}" placeholder="e.g. Workshop build notes" autocomplete="off">
          </label>
          <label class="a-field" for="collection-slug">
            <span class="a-label">链接别名 <span class="a-label__hint">小写字母、数字、连字符；留空自动生成</span></span>
            <input class="a-input" id="collection-slug" name="slug" type="text" maxlength="80" value="${esc(editor.slug || "")}" placeholder="workshop-build-notes" autocomplete="off" spellcheck="false">
          </label>
          <label class="a-field" for="collection-sort">
            <span class="a-label">排序 <span class="a-label__hint">数字小的排前面</span></span>
            <input class="a-input" id="collection-sort" name="sort_order" type="number" step="1" value="${esc(editor.sort_order ?? 0)}" placeholder="0">
          </label>
          <label class="a-field" for="collection-desc-zh">
            <span class="a-label">中文说明（选填）</span>
            <textarea class="a-textarea" id="collection-desc-zh" name="description_zh" rows="2" maxlength="400" placeholder="这个合集收录什么内容？">${esc(editor.description_zh || "")}</textarea>
          </label>
          <label class="a-field" for="collection-desc-en">
            <span class="a-label">English description (optional)</span>
            <textarea class="a-textarea" id="collection-desc-en" name="description_en" rows="2" maxlength="400" placeholder="What belongs in this collection?">${esc(editor.description_en || "")}</textarea>
          </label>
        </div>
        <p class="a-error" data-collection-error role="alert"></p>
        <div class="a-actions">
          <button class="a-btn a-btn--primary" type="submit">${icon("save")}${isEdit ? "保存修改" : "创建合集"}</button>
          <button class="a-btn a-btn--ghost" type="button" data-collection-cancel>取消</button>
        </div>
      </form>
    </section>`;
  }

  function renderCollectionsView() {
    const view = $("#view");
    if (!view) return;
    state.collectionAbort?.abort();
    state.collectionAbort = new AbortController();
    const items = state.collections || [];
    view.innerHTML = `<div class="view-head">
        <div>
          <h1 class="view-title">合集管理</h1>
          <p class="view-sub">把文章按系列归到一起，例如「工房搭建」「定位器」。前台日志页会显示合集筛选，读者点一下就能只看某个合集；文章多了也更好找。</p>
        </div>
        <div class="view-head__actions">
          <button class="a-btn a-btn--primary" type="button" data-collection-new>${icon("plus")}新建合集</button>
        </div>
      </div>
      ${collectionEditorMarkup()}
      ${
        items.length
          ? `<div class="collection-list">${items
              .map(
                (item) => `<article class="collection-row" data-collection-id="${item.id}">
                  <div class="collection-row__main">
                    <div class="collection-row__title-line">
                      <h2>${esc(collectionName(item))}</h2>
                      ${item.name_en && item.name_zh ? `<span class="collection-row__en">${esc(item.name_en)}</span>` : ""}
                      <span class="pill">${item.article_count} 篇文章</span>
                    </div>
                    <p class="collection-row__meta">链接别名：<code>${esc(item.slug)}</code> · 排序：${esc(item.sort_order)}</p>
                    ${item.description_zh || item.description_en ? `<p class="collection-row__desc">${esc(item.description_zh || item.description_en)}</p>` : ""}
                  </div>
                  <div class="collection-row__actions">
                    <a class="a-btn a-btn--soft a-btn--sm" href="/articles?collection=${encodeURIComponent(item.slug)}" target="_blank" rel="noopener">${icon("eye")}看前台</a>
                    <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-collection-edit="${item.id}">${icon("edit")}编辑</button>
                    <button class="a-btn a-btn--danger a-btn--sm" type="button" data-collection-delete="${item.id}">${icon("trash")}删除</button>
                  </div>
                </article>`,
              )
              .join("")}</div>`
          : emptyMarkup({
              iconName: "archive",
              title: "还没有合集",
              text: "点右上角「新建合集」建立第一个系列；也可以先去文章管理，把已有文章归进来。",
              action: '<button class="a-btn a-btn--primary a-btn--sm" type="button" data-collection-new>新建合集</button>',
            })
      }`;
    const signal = state.collectionAbort.signal;
    view.addEventListener(
      "click",
      async (event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;
        if (target.closest("[data-collection-new]")) {
          state.collectionEditor = {
            id: null,
            name_zh: "",
            name_en: "",
            slug: "",
            description_zh: "",
            description_en: "",
            sort_order: (items.reduce((max, item) => Math.max(max, Number(item.sort_order) || 0), 0) || 0) + 1,
          };
          renderCollectionsView();
          $("#collection-name-zh")?.focus();
          return;
        }
        if (target.closest("[data-collection-cancel]")) {
          state.collectionEditor = null;
          renderCollectionsView();
          return;
        }
        const editBtn = target.closest("[data-collection-edit]");
        if (editBtn) {
          const item = items.find((entry) => entry.id === Number(editBtn.dataset.collectionEdit));
          if (!item) return;
          state.collectionEditor = { ...item };
          renderCollectionsView();
          $("#collection-name-zh")?.focus();
          $("#collection-editor-title")?.scrollIntoView({ block: "start", behavior: "smooth" });
          return;
        }
        const deleteBtn = target.closest("[data-collection-delete]");
        if (deleteBtn) {
          const item = items.find((entry) => entry.id === Number(deleteBtn.dataset.collectionDelete));
          if (!item) return;
          const confirmed = await showConfirm({
            title: "删除这个合集？",
            message: `「${collectionName(item)}」会被删除；其中的 ${item.article_count} 篇文章不会被删掉，只会变成「不放入合集」。`,
            confirmText: "删除合集",
            cancelText: "先留着",
            danger: true,
          });
          if (!confirmed) return;
          try {
            await api(`/api/admin/collections/${item.id}`, { method: "DELETE" });
            showToast("合集已删除，文章仍保留。");
            await loadCollections();
          } catch (error) {
            if (error?.status !== 401) showToast(error.message || "删除失败，请稍后再试。", "error");
          }
        }
      },
      { signal },
    );
    view.addEventListener(
      "submit",
      async (event) => {
        if (!(event.target instanceof HTMLFormElement) || event.target.id !== "collection-form") return;
        event.preventDefault();
        const form = event.target;
        const errorBox = $("[data-collection-error]", form);
        const get = (name) => form.querySelector(`[name="${name}"]`)?.value.trim() ?? "";
        const payload = {
          name_zh: get("name_zh"),
          name_en: get("name_en"),
          slug: get("slug").toLowerCase(),
          sort_order: get("sort_order") === "" ? 0 : Number(get("sort_order")),
          description_zh: get("description_zh"),
          description_en: get("description_en"),
        };
        if (!payload.name_zh && !payload.name_en) {
          errorBox.textContent = "至少填写一种语言的合集名称。";
          $("#collection-name-zh")?.focus();
          return;
        }
        if (payload.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug)) {
          errorBox.textContent = "链接别名只能使用小写英文字母、数字和连字符。";
          $("#collection-slug")?.focus();
          return;
        }
        if (!Number.isFinite(payload.sort_order)) {
          errorBox.textContent = "排序必须是数字。";
          $("#collection-sort")?.focus();
          return;
        }
        const button = $('button[type="submit"]', form);
        button.disabled = true;
        try {
          const editingId = state.collectionEditor?.id;
          if (editingId) {
            await api(`/api/admin/collections/${editingId}`, { method: "PUT", body: payload });
            showToast("合集已更新。");
          } else {
            await api("/api/admin/collections", { method: "POST", body: payload });
            showToast("合集已创建。");
          }
          state.collectionEditor = null;
          await loadCollections();
        } catch (error) {
          if (error?.status !== 401) {
            errorBox.textContent = error.message || "保存失败，请稍后再试。";
          }
        } finally {
          button.disabled = false;
        }
      },
      { signal },
    );
  }

  /* ------------------------------------------------------------------ *
   * Editor
   * ------------------------------------------------------------------ */
  function blankArticle() {
    return {
      id: null,
      slug: "",
      status: "draft",
      title_zh: "",
      title_en: "",
      excerpt_zh: "",
      excerpt_en: "",
      body_zh: "",
      body_en: "",
      cover: "",
      tags: [],
      collection_id: null,
      published_at: null,
      created_at: null,
      updated_at: null,
    };
  }

  function newEditorState(article = null) {
    const data = article ? { ...article, tags: Array.isArray(article.tags) ? article.tags : [] } : blankArticle();
    let lang = "zh";
    if (!hasZh(data) && hasEn(data)) lang = "en";
    return {
      id: data.id || null,
      data,
      lang,
      mode: "edit",
      dirty: false,
      saving: false,
      previewToken: 0,
      pendingInsert: null,
    };
  }

  async function loadEditor(id) {
    const collectionsPromise = api("/api/admin/collections")
      .then((data) => {
        state.collections = data.collections || [];
      })
      .catch(() => {});
    if (id) {
      try {
        const [data] = await Promise.all([api(`/api/admin/articles/${id}`), collectionsPromise]);
        state.editor = newEditorState(data.article);
      } catch (error) {
        if (error?.status === 404) {
          showToast("这篇文章不存在，已回到文章列表。", "error");
          location.hash = "#/articles";
          return;
        }
        throw error;
      }
    } else {
      await collectionsPromise;
      state.editor = newEditorState(null);
    }
    renderEditorView();
  }

  function saveLabelFor(editor, status) {
    if (status === "published") return editor.id ? "更新已发布文章" : "发布文章";
    return "保存草稿";
  }

  function markdownToolbarMarkup() {
    return `<div class="md-toolbar" role="toolbar" aria-label="Markdown 工具栏">
        <button class="md-tool" type="button" data-md-action="bold" title="加粗" aria-label="加粗"><span class="md-tool--strong">B</span></button>
        <button class="md-tool" type="button" data-md-action="italic" title="斜体" aria-label="斜体"><span class="md-tool--italic">I</span></button>
        <span class="md-tool--sep" aria-hidden="true"></span>
        <button class="md-tool" type="button" data-md-action="h2" title="二级标题" aria-label="二级标题"><span class="md-tool--strong">H2</span></button>
        <button class="md-tool" type="button" data-md-action="h3" title="三级标题" aria-label="三级标题"><span class="md-tool--strong">H3</span></button>
        <button class="md-tool" type="button" data-md-action="quote" title="引用" aria-label="引用">${icon("edit")}引用</button>
        <button class="md-tool" type="button" data-md-action="code" title="代码块" aria-label="代码块">&lt;/&gt;</button>
        <span class="md-tool--sep" aria-hidden="true"></span>
        <button class="md-tool" type="button" data-md-action="link" title="插入链接" aria-label="插入链接">链接</button>
        <button class="md-tool" type="button" data-md-action="image" title="上传并插入图片" aria-label="插入图片">${icon("image")}图片</button>
        <button class="md-tool" type="button" data-md-action="video" title="插入 B 站或 MP4 视频" aria-label="插入视频">▶ 视频</button>
        <span class="md-toolbar__spacer"></span>
      </div>`;
  }

  function editorPanelMarkup(langKey, ed) {
    const isZh = langKey === "zh";
    const d = ed.data;
    const title = isZh ? d.title_zh : d.title_en;
    const excerpt = isZh ? d.excerpt_zh : d.excerpt_en;
    const body = isZh ? d.body_zh : d.body_en;
    return `<div class="editor-panel" data-lang-panel="${langKey}" role="tabpanel" ${ed.lang === langKey ? "" : "hidden"}>
      ${!isZh ? `<div class="editor-auto-note">${icon("spark")}<span>英文可以留空：发布后英文页会自动翻译标题、摘要、正文和标签，不需要手动填写。这里只用于你想亲自校对或润色英文；填了的手写内容会优先于自动翻译。</span></div>` : ""}
      <label class="a-label" for="title-${langKey}">标题 <span class="a-label__hint">${isZh ? "中文标题会显示在中文页面" : "English title for the English page"}</span></label>
      <input class="editor-title-input" id="title-${langKey}" name="title_${langKey}" type="text" maxlength="160" value="${esc(title)}" placeholder="${isZh ? "写个标题…" : "Title for the English version…"}" autocomplete="off">
      <label class="a-label" for="excerpt-${langKey}" style="margin-top:16px">摘要 <span class="a-label__hint">留空则自动从正文截取</span></label>
      <textarea class="a-textarea editor-excerpt" id="excerpt-${langKey}" name="excerpt_${langKey}" rows="2" maxlength="600" placeholder="${isZh ? "列表和分享卡片里显示的一两句话…" : "One or two lines for lists and share cards…"}">${esc(excerpt)}</textarea>
      <div class="editor-body-head">
        <span class="editor-body-head__label">正文 <span>Markdown</span></span>
        <div class="view-toggle" role="group" aria-label="编辑或预览">
          <button type="button" data-editor-mode="edit" class="${ed.mode === "edit" ? "is-active" : ""}">${icon("edit")}编辑</button>
          <button type="button" data-editor-mode="preview" class="${ed.mode === "preview" ? "is-active" : ""}">${icon("eye")}预览</button>
        </div>
      </div>
      ${markdownToolbarMarkup()}
      <textarea class="editor-textarea" name="body_${langKey}" data-body-input data-body-lang="${langKey}" spellcheck="false" ${ed.mode === "preview" ? "hidden" : ""} placeholder="${isZh ? "在这里写 Markdown…\n\n把 B 站视频链接或 MP4 / WebM 直链单独放一行，就会变成站内播放器。" : "Write Markdown here…\n\nPut a Bilibili link or a direct MP4 / WebM link on its own line to embed a player."}">${esc(body)}</textarea>
      <div class="editor-preview" data-preview="${langKey}" ${ed.mode === "edit" ? "hidden" : ""}></div>
      <p class="editor-hint">${isZh ? "支持 Markdown 常用语法；图片点「图片」上传，会自动插入 /uploads/… 站内地址（部署后自动指向你的域名，不用改成公网地址）；视频贴 B 站链接或站内 MP4 地址。英文版留空也可以，前台切换 EN 时会自动翻译；填写了英文则优先用你写的英文。" : "Supports Markdown, image upload and inline video links. Uploaded images use a site path such as /uploads/… which keeps working after deployment. You can leave this empty: English pages will auto-translate the Chinese version. Anything you write here takes priority."}</p>
    </div>`;
  }

  function renderEditorView({ keepScroll = false } = {}) {
    const ed = state.editor;
    const view = $("#view");
    if (!ed || !view) return;
    const d = ed.data;
    const isNew = !ed.id;
    const published = d.status === "published";
    const scrollTop = window.scrollY;
    const langFilled = (langKey) => Boolean((langKey === "zh" ? d.title_zh : d.title_en).trim() || (langKey === "zh" ? d.body_zh : d.body_en).trim());

    view.innerHTML = `<div class="editor-head">
        <div class="editor-head__left">
          <a class="editor-back" href="#/articles"><span aria-hidden="true">←</span> 返回文章管理</a>
          <div class="editor-head__title-row">
            <h1 class="editor-head__title">${isNew ? "新建文章" : "编辑文章"}</h1>
            <span class="pill ${published ? "pill--published" : "pill--draft"} pill--dot" data-editor-status-pill>${published ? "已发布" : "草稿"}</span>
            <span class="pill pill--draft" data-dirty-indicator ${ed.dirty ? "" : "hidden"}>未保存</span>
            ${ed.id ? `<span class="pill">#${ed.id}</span>` : ""}
          </div>
        </div>
        <div class="editor-head__actions">
          ${ed.id ? `<button class="a-btn a-btn--ghost" type="button" data-editor-action="history">${icon("history")}历史版本</button>` : ""}
          ${ed.id && published ? `<a class="a-btn a-btn--ghost" href="${esc(publicArticleUrl(d))}" target="_blank" rel="noopener">${icon("eye")}查看公开页</a>` : ""}
          <button class="a-btn a-btn--primary" type="submit" form="editor-form" data-save-button>${icon("save")}<span data-save-label>${esc(saveLabelFor(ed, d.status))}</span></button>
        </div>
      </div>
      <form class="editor-layout" id="editor-form" novalidate>
        <div class="editor-main">
          <div class="editor-card">
            <div class="lang-tabs" role="tablist" aria-label="文章语言">
              <button class="lang-tab${ed.lang === "zh" ? " is-active" : ""}" type="button" role="tab" aria-selected="${ed.lang === "zh"}" data-lang-tab="zh">
                中文内容 <i class="lang-tab__state${langFilled("zh") ? " is-filled" : ""}" data-lang-state="zh"></i> <span class="lang-tab__en">ZH</span>
              </button>
              <button class="lang-tab${ed.lang === "en" ? " is-active" : ""}" type="button" role="tab" aria-selected="${ed.lang === "en"}" data-lang-tab="en">
                英文（可选） <i class="lang-tab__state${langFilled("en") ? " is-filled" : ""}" data-lang-state="en"></i> <span class="lang-tab__en">EN · 自动</span>
              </button>
            </div>
            <div class="editor-i18n-hint">${icon("spark")}<span>只写中文就行：发布后英文页会自动翻译标题、摘要、正文和标签，不需要手写英文。「英文（可选）」只用于你想亲自校对英文时填写；留空完全不影响发布和显示。</span></div>
            ${editorPanelMarkup("zh", ed)}
            ${editorPanelMarkup("en", ed)}
          </div>
        </div>
        <aside class="editor-side">
          <section class="side-card">
            <div class="side-card__head"><h2 class="side-card__title">发布设置</h2></div>
            <label class="a-field" for="article-status">
              <span class="a-label">状态</span>
              <select class="a-select" id="article-status" name="status">
                <option value="draft" ${d.status === "draft" ? "selected" : ""}>草稿（只有后台可见）</option>
                <option value="published" ${d.status === "published" ? "selected" : ""}>已发布（公开在工房日志）</option>
              </select>
            </label>
            <label class="a-field" for="article-slug">
              <span class="a-label">链接别名 <span class="a-label__hint">slug</span></span>
              <input class="a-input" id="article-slug" name="slug" type="text" value="${esc(d.slug)}" placeholder="留空自动生成" autocomplete="off" spellcheck="false" maxlength="80">
              <span class="a-hint">只能用小写字母、数字、连字符；发布后尽量别再改。</span>
            </label>
            <label class="a-field" for="article-tags">
              <span class="a-label">标签 <span class="a-label__hint">逗号分隔</span></span>
              <input class="a-input" id="article-tags" name="tags" type="text" value="${esc(tagsText(d.tags))}" placeholder="例如：工房日志, 3D 打印" autocomplete="off">
            </label>
            <label class="a-field" for="article-collection">
              <span class="a-label">合集 <span class="a-label__hint">可选；前台可按合集筛选</span></span>
              <select class="a-select" id="article-collection" name="collection_id">
                <option value="">不放入合集</option>
                ${(state.collections || [])
                  .map(
                    (item) =>
                      `<option value="${item.id}" ${Number(d.collection_id) === Number(item.id) ? "selected" : ""}>${esc(collectionName(item))}${item.name_en && item.name_zh ? ` / ${esc(item.name_en)}` : ""}</option>`,
                  )
                  .join("")}
              </select>
              <span class="a-hint">还没有合集？到左侧「合集管理」新建，再回来选择。</span>
            </label>
          </section>
          <section class="side-card">
            <div class="side-card__head"><h2 class="side-card__title">封面图</h2></div>
            <div class="cover-preview" data-cover-preview></div>
            <div class="cover-actions">
              <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-editor-action="upload-cover">${icon("image")}上传封面</button>
              <button class="a-btn a-btn--soft a-btn--sm" type="button" data-editor-action="remove-cover">移除</button>
            </div>
            <label class="a-label" for="article-cover">图片地址</label>
            <input class="a-input" id="article-cover" name="cover" type="text" value="${esc(d.cover)}" placeholder="/uploads/... 或 https://..." autocomplete="off" spellcheck="false">
            <input class="hidden-input" type="file" accept="image/jpeg,image/png,image/webp" data-cover-input>
            <p class="a-hint">建议横向图。上传后自动压缩成 WebP 并插入站内地址（/uploads/…）；部署到服务器后仍是同一个地址，会自动指向你的域名，不需要手动把本地路径改成公网链接。</p>
          </section>
          <div class="side-actions">
            <button class="a-btn a-btn--primary" type="submit" form="editor-form" data-save-button>${icon("save")}<span data-save-label>${esc(saveLabelFor(ed, d.status))}</span></button>
            ${ed.id ? `<button class="a-btn a-btn--danger" type="button" data-editor-action="delete-article">${icon("trash")}移到回收站</button>` : ""}
          </div>
          <p class="side-note">中文是必填，英文不用写：英文页会自动翻译，手写英文只在你想亲自润色时才会覆盖自动翻译。机器翻译措辞可能不够准确，重要文章可以之后顺手检查一下英文页。</p>
          <input class="hidden-input" type="file" accept="image/jpeg,image/png,image/webp" data-inline-image-input>
        </aside>
      </form>`;

    bindEditorView();
    updateCoverPreview();
    if (ed.mode === "preview") void refreshPreview();
    if (keepScroll) window.scrollTo(0, scrollTop);
  }

  function bodyInput(langKey) {
    return $(`[data-body-input][data-body-lang="${langKey}"]`);
  }

  function activeBodyInput() {
    return bodyInput(state.editor?.lang || "zh");
  }

  function editorMarkDirty() {
    const ed = state.editor;
    if (!ed || ed.dirty) return;
    ed.dirty = true;
    const indicator = $("[data-dirty-indicator]");
    if (indicator) indicator.hidden = false;
  }

  function updateLangIndicators() {
    const ed = state.editor;
    if (!ed) return;
    for (const key of ["zh", "en"]) {
      const filled = Boolean(
        ($(`[name="title_${key}"]`)?.value || "").trim() || ($(`[data-body-input][data-body-lang="${key}"]`)?.value || "").trim(),
      );
      const dot = $(`[data-lang-state="${key}"]`);
      if (dot) dot.classList.toggle("is-filled", filled);
    }
  }

  function updateSaveControls() {
    const ed = state.editor;
    if (!ed) return;
    const status = $("#article-status")?.value || ed.data.status || "draft";
    const published = status === "published";
    const pill = $("[data-editor-status-pill]");
    if (pill) {
      pill.textContent = published ? "已发布" : "草稿";
      pill.classList.toggle("pill--published", published);
      pill.classList.toggle("pill--draft", !published);
    }
    $$("[data-save-label]").forEach((label) => {
      label.textContent = saveLabelFor(ed, status);
    });
  }

  function updateCoverPreview() {
    const box = $("[data-cover-preview]");
    const input = $("[name=\"cover\"]");
    if (!box || !input) return;
    const url = input.value.trim();
    box.innerHTML = "";
    if (!url) {
      box.textContent = "还没有封面图";
      return;
    }
    const img = document.createElement("img");
    img.alt = "封面预览";
    img.loading = "lazy";
    img.src = url;
    img.addEventListener("error", () => {
      box.innerHTML = "";
      box.textContent = "图片加载失败，请检查地址";
    });
    box.append(img);
  }

  function applyEditorMode() {
    const ed = state.editor;
    if (!ed) return;
    const previewMode = ed.mode === "preview";
    $$("[data-editor-mode]").forEach((btn) => btn.classList.toggle("is-active", btn.dataset.editorMode === ed.mode));
    $$("[data-lang-panel]").forEach((panel) => {
      const langKey = panel.dataset.langPanel;
      const textarea = $("[data-body-input]", panel);
      const preview = $("[data-preview]", panel);
      if (textarea) textarea.hidden = previewMode;
      if (preview) preview.hidden = !previewMode || langKey !== ed.lang;
    });
    if (previewMode) {
      $$("[data-preview]").forEach((box) => {
        if (box.dataset.preview !== ed.lang) box.innerHTML = "";
      });
      void refreshPreview();
    }
  }

  async function refreshPreview() {
    const ed = state.editor;
    if (!ed) return;
    const langKey = ed.lang;
    const box = $(`[data-preview="${langKey}"]`);
    if (!box) return;
    const body = (bodyInput(langKey)?.value || "").trim();
    if (!body) {
      box.innerHTML = `<div class="editor-preview__empty">${langKey === "en" ? "英文正文为空。发布后，英文页面会暂时显示中文原文；填好这里就会切换成英文。" : "正文还是空的。先写点什么，再来看预览。"}</div>`;
      return;
    }
    const token = (ed.previewToken += 1);
    box.innerHTML = `<div class="editor-preview__empty">正在生成预览…</div>`;
    try {
      const data = await api("/api/admin/preview", { method: "POST", body: { markdown: body, lang: langKey } });
      if (!state.editor || state.editor !== ed || ed.previewToken !== token) return;
      box.innerHTML = `<article class="article-body">${data.html}</article>`;
    } catch (error) {
      if (ed.previewToken !== token) return;
      box.innerHTML = `<div class="editor-preview__empty">${esc(error.message || "预览生成失败，请稍后再试。")}</div>`;
    }
  }

  function setEditorLang(langKey) {
    const ed = state.editor;
    if (!ed || !["zh", "en"].includes(langKey)) return;
    ed.lang = langKey;
    $$("[data-lang-tab]").forEach((tab) => {
      const active = tab.dataset.langTab === langKey;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    $$("[data-lang-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.langPanel !== langKey;
    });
    if (ed.mode === "preview") applyEditorMode();
  }

  function setEditorMode(mode) {
    const ed = state.editor;
    if (!ed || !["edit", "preview"].includes(mode)) return;
    ed.mode = mode;
    applyEditorMode();
    if (mode === "edit") activeBodyInput()?.focus({ preventScroll: true });
  }

  function saveSelection() {
    const ta = activeBodyInput();
    if (!ta || !state.editor) return;
    state.editor.pendingInsert = {
      lang: ta.dataset.bodyLang,
      start: ta.selectionStart ?? ta.value.length,
      end: ta.selectionEnd ?? ta.value.length,
    };
  }

  function insertRange(langKey, start, end, text, { selectStart = null, selectEnd = null } = {}) {
    const ed = state.editor;
    if (!ed) return;
    if (ed.lang !== langKey) setEditorLang(langKey);
    if (ed.mode !== "edit") setEditorMode("edit");
    const ta = bodyInput(langKey);
    if (!ta) return;
    const value = ta.value;
    const safeStart = Math.max(0, Math.min(Number(start) || 0, value.length));
    const safeEnd = Math.max(safeStart, Math.min(Number(end) || safeStart, value.length));
    ta.value = value.slice(0, safeStart) + text + value.slice(safeEnd);
    const pos = selectStart !== null ? safeStart + selectStart : safeStart + text.length;
    const posEnd = selectEnd !== null ? safeStart + selectEnd : pos;
    ta.focus();
    ta.setSelectionRange(pos, posEnd);
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    state.editor.pendingInsert = null;
  }

  function wrapSelection(prefix, suffix, placeholder) {
    const ed = state.editor;
    if (!ed) return;
    if (ed.mode !== "edit") setEditorMode("edit");
    const ta = activeBodyInput();
    if (!ta) return;
    const start = ta.selectionStart ?? 0;
    const end = ta.selectionEnd ?? 0;
    const selected = ta.value.slice(start, end) || placeholder;
    insertRange(ed.lang, start, end, `${prefix}${selected}${suffix}`, {
      selectStart: prefix.length,
      selectEnd: prefix.length + selected.length,
    });
  }

  function insertBlockAt(langKey, start, end, text) {
    const ta = bodyInput(langKey);
    if (!ta) return;
    const value = ta.value;
    const safeStart = Math.max(0, Math.min(Number(start) || 0, value.length));
    const safeEnd = Math.max(safeStart, Math.min(Number(end) || safeStart, value.length));
    const before = value.slice(0, safeStart);
    const after = value.slice(safeEnd);
    const pre = before.length === 0 ? "" : before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    const post = after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
    insertRange(langKey, safeStart, safeEnd, `${pre}${text}${post}`);
  }

  function prefixSelectedLines(prefix) {
    const ed = state.editor;
    if (!ed) return;
    if (ed.mode !== "edit") setEditorMode("edit");
    const ta = activeBodyInput();
    if (!ta) return;
    const start = ta.selectionStart ?? 0;
    const end = ta.selectionEnd ?? 0;
    const selected = ta.value.slice(start, end);
    if (!selected) {
      insertBlockAt(ed.lang, start, end, `${prefix}引用一句话`);
      return;
    }
    const text = selected
      .split("\n")
      .map((line) => `${prefix}${line}`)
      .join("\n");
    insertRange(ed.lang, start, end, text);
  }

  function validateVideoUrl(url) {
    const bili = /^https?:\/\/(?:www\.|m\.)?bilibili\.com\/video\/(?:BV[0-9A-Za-z]+|av\d+)/i;
    const direct = /^(?:https?:\/\/\S+\.(?:mp4|webm|ogv)(?:\?\S*)?|\/uploads\/\S+\.(?:mp4|webm|ogv)(?:\?\S*)?)$/i;
    if (!url) return "请粘贴视频链接。";
    if (bili.test(url) || direct.test(url)) return "";
    return "目前支持完整的 B 站视频链接（bilibili.com/video/BV…）或 MP4 / WebM 直链。";
  }

  function validateLinkUrl(url) {
    if (!url) return "请粘贴链接地址。";
    if (/^(https?:\/\/|\/|mailto:|tel:)/i.test(url)) return "";
    return "请填写以 http(s):// 或 / 开头的链接。";
  }

  async function handleMarkdownAction(action) {
    const ed = state.editor;
    if (!ed) return;
    if (ed.mode !== "edit") setEditorMode("edit");
    if (action === "bold") {
      wrapSelection("**", "**", "重点");
    } else if (action === "italic") {
      wrapSelection("*", "*", "强调");
    } else if (action === "h2" || action === "h3") {
      const ta = activeBodyInput();
      insertBlockAt(ed.lang, ta?.selectionStart ?? 0, ta?.selectionEnd ?? 0, action === "h3" ? "### 三级标题" : "## 二级标题");
    } else if (action === "quote") {
      prefixSelectedLines("> ");
    } else if (action === "code") {
      const ta = activeBodyInput();
      const start = ta?.selectionStart ?? 0;
      const end = ta?.selectionEnd ?? 0;
      const selected = ta?.value.slice(start, end) || "在这里写代码";
      insertBlockAt(ed.lang, start, end, `\`\`\`\n${selected}\n\`\`\``);
    } else if (action === "link") {
      saveSelection();
      const pending = ed.pendingInsert;
      const value = await showPromptModal({
        title: "插入链接",
        label: "链接地址",
        placeholder: "https://example.com",
        confirmText: "插入链接",
        validate: validateLinkUrl,
      });
      if (value === null) {
        ed.pendingInsert = null;
        return;
      }
      const ta = bodyInput(pending.lang);
      const selected = ta?.value.slice(pending.start, pending.end) || "链接文字";
      insertRange(pending.lang, pending.start, pending.end, `[${selected}](${value})`);
    } else if (action === "image") {
      saveSelection();
      $("[data-inline-image-input]")?.click();
    } else if (action === "video") {
      saveSelection();
      const pending = ed.pendingInsert;
      const value = await showPromptModal({
        title: "插入视频",
        label: "视频链接",
        placeholder: "https://www.bilibili.com/video/BV… 或 https://…/movie.mp4",
        confirmText: "插入视频",
        hint: "把视频链接<b>单独放一行</b>，发布后就会变成站内播放器。支持完整 B 站视频链接（<code>bilibili.com/video/BV…</code>）和 MP4 / WebM 直链，也可以粘贴 <code>/uploads/…mp4</code>。",
        validate: validateVideoUrl,
      });
      if (value === null) {
        ed.pendingInsert = null;
        return;
      }
      insertBlockAt(pending.lang, pending.start, pending.end, `[video](${value})`);
    }
  }

  async function uploadImageFile(file) {
    if (!file) return null;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showToast("只支持 JPG、PNG、WebP 图片。", "error");
      return null;
    }
    if (file.size > 12 * 1024 * 1024) {
      showToast("图片超过 12MB，请先压缩一下再上传。", "error");
      return null;
    }
    const formData = new FormData();
    formData.append("image", file);
    try {
      const data = await api("/api/admin/uploads", { method: "POST", body: formData });
      return data;
    } catch (error) {
      if (error?.status !== 401) showToast(error.message || "图片上传失败。", "error");
      return null;
    }
  }

  async function handleInlineImage(file) {
    const ed = state.editor;
    if (!ed || !file) return;
    const pending = ed.pendingInsert || (() => {
      const ta = activeBodyInput();
      return { lang: ed.lang, start: ta?.selectionStart ?? 0, end: ta?.selectionEnd ?? 0 };
    })();
    showToast("正在上传图片…");
    const data = await uploadImageFile(file);
    if (!data?.url) return;
    const alt = (file.name || "图片").replace(/\.[^.]+$/, "").slice(0, 40) || "图片";
    insertRange(pending.lang, pending.start, pending.end, `![${alt}](${data.url})`);
    showToast("图片已插入正文。");
  }

  async function handleCoverFile(file) {
    if (!file) return;
    showToast("正在上传封面…");
    const data = await uploadImageFile(file);
    if (!data?.url) return;
    const input = $("[name=\"cover\"]");
    if (input) {
      input.value = data.url;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    updateCoverPreview();
    showToast("封面已更新。");
  }

  function collectEditorData(form) {
    const get = (name) => form.querySelector(`[name="${name}"]`)?.value ?? "";
    const tags = get("tags")
      .split(/[,，]/)
      .map((tag) => tag.trim())
      .filter(Boolean);
    return {
      title_zh: get("title_zh").trim(),
      title_en: get("title_en").trim(),
      excerpt_zh: get("excerpt_zh").trim(),
      excerpt_en: get("excerpt_en").trim(),
      body_zh: get("body_zh"),
      body_en: get("body_en"),
      slug: get("slug").trim(),
      status: get("status") === "published" ? "published" : "draft",
      cover: get("cover").trim(),
      tags,
      collection_id: get("collection_id") ? Number(get("collection_id")) : null,
    };
  }

  function setSavingUI(saving) {
    const ed = state.editor;
    const status = $("#article-status")?.value || ed?.data?.status || "draft";
    $$("[data-save-button]").forEach((button) => {
      button.disabled = saving;
      const label = $("[data-save-label]", button);
      if (label) label.textContent = saving ? "保存中…" : saveLabelFor(ed || { id: null }, status);
    });
  }

  async function saveArticle() {
    const ed = state.editor;
    if (!ed || ed.saving) return;
    const form = $("#editor-form");
    if (!form) return;
    const payload = collectEditorData(form);
    if (!payload.title_zh && !payload.title_en) {
      showToast("至少写一个标题。", "error");
      (payload.title_en ? $("[name=\"title_en\"]") : $("[name=\"title_zh\"]"))?.focus();
      return;
    }
    if (!payload.body_zh.trim() && !payload.body_en.trim()) {
      showToast("至少写一种语言的正文。", "error");
      bodyInput(payload.body_en.trim() ? "en" : "zh")?.focus();
      return;
    }
    ed.saving = true;
    setSavingUI(true);
    const scrollTop = window.scrollY;
    try {
      const data = ed.id
        ? await api(`/api/admin/articles/${ed.id}`, { method: "PUT", body: payload })
        : await api("/api/admin/articles", { method: "POST", body: payload });
      const article = data.article;
      const wasNew = !ed.id;
      const savedLang = ed.lang;
      const savedMode = ed.mode;
      state.editor = newEditorState(article);
      state.editor.lang = savedLang;
      state.editor.mode = savedMode;
      state.editor.dirty = false;
      state.currentRoute = { name: "editor", id: article.id };
      history.replaceState(null, "", `#/articles/${article.id}/edit`);
      document.title = "编辑文章 · 工房后台";
      renderEditorView({ keepScroll: true });
      window.scrollTo(0, scrollTop);
      const autoEn =
        !(article.title_en || "").trim() &&
        !(article.body_en || "").trim() &&
        Boolean((article.title_zh || "").trim() || (article.body_zh || "").trim());
      showToast(
        wasNew
          ? autoEn
            ? "文章已保存；英文页会自动翻译，无需填写英文。"
            : "文章已保存。"
          : autoEn
            ? "修改已保存；英文页会自动翻译。"
            : "修改已保存。",
      );
    } catch (error) {
      if (error?.status !== 401) showToast(error.message || "保存失败，请稍后再试。", "error");
      ed.saving = false;
      setSavingUI(false);
    }
  }

  /* ------------------------------------------------------------------ *
   * Revision history
   * ------------------------------------------------------------------ */
  function historyRevisionTitle(revision) {
    return (revision.title_zh || "").trim() || (revision.title_en || "").trim() || "（无标题）";
  }

  function historyBodySnapshot(revision) {
    const lang = state.editor?.lang === "en" ? "en" : "zh";
    const same = ((lang === "zh" ? revision.body_zh : revision.body_en) || "").trim();
    if (same) return { lang, body: same };
    const otherLang = lang === "zh" ? "en" : "zh";
    const other = ((otherLang === "zh" ? revision.body_zh : revision.body_en) || "").trim();
    return { lang: otherLang, body: other };
  }

  async function openHistoryModal(articleId) {
    if (!articleId || !modalRoot) return;
    if ($(".history-modal", modalRoot)) return;
    let payload;
    try {
      payload = await api(`/api/admin/articles/${articleId}/revisions`);
    } catch (error) {
      if (error?.status !== 401) showToast(error.message || "读取历史版本失败，请稍后再试。", "error");
      return;
    }
    const revisions = Array.isArray(payload.revisions) ? payload.revisions : [];
    const cards = revisions
      .map((revision, index) => {
        const title = historyRevisionTitle(revision);
        const snapshot = historyBodySnapshot(revision);
        const excerptSource =
          (snapshot.lang === "zh" ? revision.excerpt_zh : revision.excerpt_en) ||
          (snapshot.lang === "zh" ? revision.excerpt_en : revision.excerpt_zh) ||
          snapshot.body;
        const excerpt = stripMarkdown(excerptSource, 170);
        const tags =
          Array.isArray(revision.tags) && revision.tags.length
            ? `<div class="history-item__tags">${revision.tags.map((tag) => `<span class="pill">${esc(tag)}</span>`).join("")}</div>`
            : "";
        const languageLabel = snapshot.lang === "zh" ? "中文" : "English";
        return `<article class="history-item" data-history-item="${revision.id}">
          <div class="history-item__head">
            <div class="history-item__meta">
              <span class="pill pill--auto">${esc(revision.reason || "历史快照")}${index === revisions.length - 1 ? " · 最早" : ""}</span>
              <span class="pill ${revision.status === "published" ? "pill--published" : "pill--draft"}">${revision.status === "published" ? "当时已发布" : "当时是草稿"}</span>
              <time class="history-item__time" datetime="${esc(revision.created_at)}">${esc(fmtDate(revision.created_at, { full: true }))}</time>
            </div>
            <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-history-restore="${revision.id}">${icon("restore")}恢复到此版本</button>
          </div>
          <h3 class="history-item__title">${esc(title)}</h3>
          <p class="history-item__excerpt">${esc(excerpt || "（这个版本没有正文）")}</p>
          ${tags}
          <details class="history-item__details">
            <summary>查看${languageLabel}正文快照</summary>
            <pre class="history-item__body">${esc(snapshot.body || "（这个版本没有这一种语言的正文）")}</pre>
          </details>
        </article>`;
      })
      .join("");
    modalRoot.innerHTML = `<div class="modal-backdrop" data-modal-backdrop>
      <div class="modal modal--wide history-modal" role="dialog" aria-modal="true" aria-labelledby="history-title">
        <div class="modal__head">
          <div>
            <h2 class="modal__title" id="history-title">历史版本</h2>
            <p class="history-modal__sub">每次保存修改前会自动备份上一版，最多保留最近 ${Number(payload.max_revisions) || 30} 个版本。恢复某个版本前，也会先备份当前内容，所以恢复本身也可以撤销。</p>
          </div>
          <button type="button" class="modal__close" data-modal-close aria-label="关闭">×</button>
        </div>
        <div class="modal__body history-list" data-history-list>
          ${
            cards ||
            `<div class="history-empty">${icon("history")}<h3>还没有历史版本</h3><p>下次修改并保存这篇文章前，系统会自动备份当前内容；之后就能在这里找回。现在可以先保存一次修改试试。</p></div>`
          }
        </div>
        <div class="modal__actions">
          <button type="button" class="a-btn a-btn--ghost" data-modal-close>关闭</button>
        </div>
      </div>
    </div>`;
    document.body.classList.add("modal-open");
    const backdrop = $("[data-modal-backdrop]", modalRoot);
    const finish = () => {
      document.removeEventListener("keydown", onKey);
      cleanupModal();
    };
    const onKey = (event) => {
      if (event.key === "Escape") finish();
    };
    document.addEventListener("keydown", onKey);
    backdrop.addEventListener("click", async (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (target === backdrop || target.closest("[data-modal-close]")) {
        finish();
        return;
      }
      const restoreBtn = target.closest("[data-history-restore]");
      if (!restoreBtn) return;
      const revisionId = Number(restoreBtn.dataset.historyRestore);
      const revision = revisions.find((item) => item.id === revisionId);
      if (!revision) return;
      finish();
      const ed = state.editor;
      const dirtyNote = ed?.dirty ? "你当前有尚未保存的修改，恢复后会丢失。" : "";
      const confirmed = await showConfirm({
        title: "恢复到这个历史版本？",
        message: `将把「${historyRevisionTitle(revision)}」恢复为 ${fmtDate(revision.created_at, { full: true })} 备份的版本。${dirtyNote}恢复前系统会先自动备份你现在的内容；发布状态和链接别名（slug）保持不变。`,
        confirmText: "恢复此版本",
        cancelText: "先不恢复",
      });
      if (!confirmed) {
        await openHistoryModal(articleId);
        return;
      }
      try {
        const data = await api(`/api/admin/articles/${articleId}/revisions/${revisionId}/restore`, { method: "POST" });
        const savedLang = ed?.lang || "zh";
        const savedMode = ed?.mode || "edit";
        state.editor = newEditorState(data.article);
        state.editor.lang = savedLang;
        state.editor.mode = savedMode;
        state.editor.dirty = false;
        state.currentRoute = { name: "editor", id: data.article.id };
        history.replaceState(null, "", `#/articles/${data.article.id}/edit`);
        document.title = "编辑文章 · 工房后台";
        renderEditorView();
        showToast("已恢复到该历史版本；恢复前的内容也已自动备份。");
      } catch (error) {
        if (error?.status !== 401) showToast(error.message || "恢复历史版本失败，请稍后再试。", "error");
      }
    });
    $("[data-modal-close]", backdrop)?.focus({ preventScroll: true });
  }

  function bindEditorView() {
    const form = $("#editor-form");
    const view = $("#view");
    if (!form || !view) return;
    const coverInput = $("[data-cover-input]", form);
    const inlineImageInput = $("[data-inline-image-input]", form);

    // The history button sits in the editor header, outside the form element.
    $('[data-editor-action="history"]', view)?.addEventListener("click", (event) => {
      event.preventDefault();
      void openHistoryModal(state.editor?.id);
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void saveArticle();
    });

    form.addEventListener("input", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.matches("[data-cover-input], [data-inline-image-input]")) return;
      if (target.matches("[data-body-input], [name=\"title_zh\"], [name=\"title_en\"]")) updateLangIndicators();
      if (target.matches("[data-body-input]")) {
        // Typing returns the active panel to edit mode only if it was already visible.
        const panel = target.closest("[data-lang-panel]");
        if (panel?.hidden) return;
      }
      if (target.matches("#article-cover")) updateCoverPreview();
      editorMarkDirty();
    });

    form.addEventListener("change", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target === coverInput || target === inlineImageInput) return;
      if (target.matches("#article-status")) updateSaveControls();
      if (target.matches("#article-cover")) updateCoverPreview();
      editorMarkDirty();
    });

    form.addEventListener("click", async (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const langTab = target.closest("[data-lang-tab]");
      if (langTab) {
        setEditorLang(langTab.dataset.langTab);
        return;
      }
      const modeBtn = target.closest("[data-editor-mode]");
      if (modeBtn) {
        setEditorMode(modeBtn.dataset.editorMode);
        return;
      }
      const mdBtn = target.closest("[data-md-action]");
      if (mdBtn) {
        event.preventDefault();
        await handleMarkdownAction(mdBtn.dataset.mdAction);
        return;
      }
      const actionBtn = target.closest("[data-editor-action]");
      if (actionBtn) {
        event.preventDefault();
        const action = actionBtn.dataset.editorAction;
        if (action === "upload-cover") {
          coverInput?.click();
        } else if (action === "remove-cover") {
          const input = $("[name=\"cover\"]");
          if (input) {
            input.value = "";
            input.dispatchEvent(new Event("input", { bubbles: true }));
          }
          updateCoverPreview();
        } else if (action === "history") {
          void openHistoryModal(state.editor?.id);
        } else if (action === "delete-article") {
          const ed = state.editor;
          if (!ed?.id) return;
          const confirmed = await showConfirm({
            title: "移到回收站？",
            message: `「${articleTitle(ed.data)}」会立即从前台隐藏，并放进回收站；之后可以在「文章管理 → 回收站」恢复，不会立刻永久删除。`,
            confirmText: "移到回收站",
            cancelText: "先留着",
            danger: true,
          });
          if (!confirmed) return;
          try {
            await api(`/api/admin/articles/${ed.id}`, { method: "DELETE" });
            ed.dirty = false;
            showToast("已移到回收站，可以随时恢复。");
            location.hash = "#/articles";
          } catch (error) {
            if (error?.status !== 401) showToast(error.message || "移到回收站失败，请稍后再试。", "error");
          }
        }
      }
    });

    form.addEventListener("paste", (event) => {
      const ta = event.target instanceof Element ? event.target.closest("[data-body-input]") : null;
      if (!ta) return;
      const items = Array.from(event.clipboardData?.items || []);
      const imageItem = items.find((item) => item.kind === "file" && item.type.startsWith("image/"));
      if (!imageItem) return;
      event.preventDefault();
      saveSelection();
      void handleInlineImage(imageItem.getAsFile());
    });

    inlineImageInput?.addEventListener("change", () => {
      const file = inlineImageInput.files?.[0];
      inlineImageInput.value = "";
      if (file) void handleInlineImage(file);
    });

    coverInput?.addEventListener("change", () => {
      const file = coverInput.files?.[0];
      coverInput.value = "";
      if (file) void handleCoverFile(file);
    });
  }

  /* ------------------------------------------------------------------ *
   * Messages inbox
   * ------------------------------------------------------------------ */
  function countUnread() {
    return state.messages.filter((message) => message.status === "unread").length;
  }

  function filteredMessages() {
    const { status, q } = state.messageFilter;
    const needle = q.trim().toLowerCase();
    return state.messages.filter((message) => {
      if (status !== "all" && message.status !== status) return false;
      if (!needle) return true;
      return [message.name, message.contact, message.content, message.ref, message.source]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }

  function messageFilterActive() {
    return state.messageFilter.status !== "all" || Boolean(state.messageFilter.q.trim());
  }

  function messageItemMarkup(message) {
    const active = state.activeMessageId === message.id;
    const unread = message.status === "unread";
    return `<div class="message-row">
      <button class="message-item${active ? " is-active" : ""}${unread ? " is-unread" : ""}" type="button" data-open-message="${message.id}">
        <span class="message-item__avatar">${esc(avatarChar(message.name))}</span>
        <span class="message-item__body">
          <span class="message-item__top">
            <span class="message-item__name">${esc(message.name)}</span>
            <span class="message-item__time">${esc(fmtDate(message.created_at))}</span>
          </span>
          <span class="message-item__excerpt">${esc(stripMarkdown(message.content, 100))}</span>
          <span class="message-item__tags">
            <span class="pill pill--kind">${esc(state.messageKinds[message.kind] || "其他")}</span>
            <span class="pill">${message.locale === "en" ? "English" : "中文"}</span>
            ${message.status === "archived" ? '<span class="pill pill--archived">已归档</span>' : ""}
          </span>
        </span>
      </button>
      <button class="message-quick-delete" type="button" data-delete-message="${message.id}" aria-label="删除来自 ${esc(message.name)} 的留言" title="删除这封留言">${icon("trash")}</button>
    </div>`;
  }

  function messageListMarkup() {
    const items = filteredMessages();
    if (!items.length) {
      return messageFilterActive()
        ? emptyMarkup({
            iconName: "search",
            title: "没有匹配的留言",
            text: "换个关键词或筛选条件看看。",
            action: '<button class="a-btn a-btn--ghost a-btn--sm" type="button" data-clear-message-filters>清除筛选</button>',
          })
        : emptyMarkup({
            iconName: "inbox",
            title: "收件箱是空的",
            text: "访客在留言页写下的内容，只会出现在这里。",
          });
    }
    return items.map(messageItemMarkup).join("");
  }

  function messageDetailMarkup(message) {
    if (!message) {
      return `<div class="inbox__placeholder">${icon("mail")}<span>选择左边的留言，查看内容和联系方式。</span></div>`;
    }
    const statusText = { unread: "未读", read: "已读", archived: "已归档" }[message.status] || "已读";
    const statusClass = message.status === "unread" ? "pill--unread" : message.status === "archived" ? "pill--archived" : "pill--read";
    const contact = (message.contact || "").trim();
    const source = (message.source || "").trim();
    const sourceMarkup = source
      ? source.startsWith("/") && !source.startsWith("//")
        ? `<a href="${esc(source)}" target="_blank" rel="noopener">${esc(source)}</a>`
        : esc(source)
      : "未记录";
    return `<div class="message-detail">
      <button class="a-btn a-btn--ghost a-btn--sm message-detail__back" type="button" data-message-action="back"><span aria-hidden="true">←</span> 返回列表</button>
      <div class="message-detail__top">
        <span class="message-detail__avatar">${esc(avatarChar(message.name))}</span>
        <div class="message-detail__identity">
          <div class="message-detail__name-row">
            <h2 class="message-detail__name">${esc(message.name)}</h2>
            <span class="pill pill--kind">${esc(state.messageKinds[message.kind] || "其他")}</span>
            <span class="pill ${statusClass}">${statusText}</span>
            <span class="pill">${message.locale === "en" ? "English" : "中文"}</span>
          </div>
          <div class="message-detail__contact">
            ${contact ? `<span>${esc(contact)}</span><button class="a-btn a-btn--soft a-btn--sm" type="button" data-copy-contact="${esc(contact)}">${icon("copy")}复制联系方式</button>` : '<span class="message-detail__contact-empty">未留联系方式</span>'}
          </div>
        </div>
      </div>
      <div class="message-detail__meta">
        <span>回执 ${esc(message.ref)}</span>
        <span>收到 ${esc(fmtDate(message.created_at, { full: true }))}</span>
        <span>来源 ${sourceMarkup}</span>
      </div>
      <div class="message-detail__content">${esc(message.content)}</div>
      <label class="message-detail__note-label" for="admin-note">我的备注 <span>只有后台可见 · 用于记录跟进进度</span></label>
      <textarea class="a-textarea message-detail__note" id="admin-note" maxlength="2000" placeholder="例如：已回复邮件、资料已发送…">${esc(message.admin_note || "")}</textarea>
      <div class="message-detail__actions">
        <button class="a-btn a-btn--primary a-btn--sm" type="button" data-message-action="save-note">${icon("save")}保存备注</button>
        ${message.status === "unread" ? `<button class="a-btn a-btn--ghost a-btn--sm" type="button" data-message-action="read">${icon("check")}标为已读</button>` : `<button class="a-btn a-btn--ghost a-btn--sm" type="button" data-message-action="unread">标为未读</button>`}
        ${message.status === "archived" ? `<button class="a-btn a-btn--ghost a-btn--sm" type="button" data-message-action="unarchive">${icon("inbox")}移回收件箱</button>` : `<button class="a-btn a-btn--ghost a-btn--sm" type="button" data-message-action="archive">${icon("archive")}归档</button>`}
        <button class="a-btn a-btn--danger a-btn--sm push-right" type="button" data-message-action="delete">${icon("trash")}删除</button>
      </div>
    </div>`;
  }

  function renderMessagesView() {
    const view = $("#view");
    if (!view) return;
    const active = state.messages.find((message) => message.id === state.activeMessageId) || null;
    if (!active) state.activeMessageId = null;
    view.innerHTML = `<div class="view-head">
        <div>
          <h1 class="view-title">留言收件箱</h1>
          <p class="view-sub">访客不用登录就能写，提交后只有这里看得到。未读留言会自动标成已读；可以把处理进度写在备注里。</p>
        </div>
        <div class="view-head__actions">
          <button class="a-btn a-btn--ghost" type="button" data-mark-all-read ${state.unreadCount === 0 ? "disabled" : ""}>${icon("check")}全部标为已读</button>
        </div>
      </div>
      <div class="inbox-toolbar">
        <div class="search-box">${icon("search")}<input id="message-search" type="search" placeholder="搜索称呼、联系方式或留言内容…" autocomplete="off" value="${esc(state.messageFilter.q)}"></div>
        <select class="filter-select" id="message-status-filter" aria-label="按状态筛选">
          <option value="all" ${state.messageFilter.status === "all" ? "selected" : ""}>全部留言</option>
          <option value="unread" ${state.messageFilter.status === "unread" ? "selected" : ""}>未读</option>
          <option value="read" ${state.messageFilter.status === "read" ? "selected" : ""}>已读</option>
          <option value="archived" ${state.messageFilter.status === "archived" ? "selected" : ""}>已归档</option>
        </select>
        <span class="toolbar__count" data-message-count></span>
      </div>
      <div class="inbox${active ? " has-selection" : ""}" id="inbox">
        <div class="inbox__list" id="message-list"></div>
        <div class="inbox__detail" id="message-detail"></div>
      </div>`;
    updateMessageListUI();
    updateMessageDetailUI();
    bindMessagesView();
  }

  function updateMessageListUI() {
    const list = $("#message-list");
    if (!list) return;
    list.innerHTML = messageListMarkup();
    const items = filteredMessages();
    const total = state.messages.length;
    const count = $("[data-message-count]");
    if (count) count.textContent = items.length === total ? `共 ${total} 封` : `显示 ${items.length} / ${total} 封`;
    state.unreadCount = countUnread();
    updateUnreadBadge();
    const markAll = $("[data-mark-all-read]");
    if (markAll) markAll.disabled = state.unreadCount === 0;
  }

  function updateMessageDetailUI() {
    const detail = $("#message-detail");
    const inbox = $("#inbox");
    if (!detail || !inbox) return;
    const active = state.messages.find((message) => message.id === state.activeMessageId) || null;
    if (!active) state.activeMessageId = null;
    inbox.classList.toggle("has-selection", Boolean(active));
    detail.classList.toggle("is-empty", !active);
    detail.innerHTML = messageDetailMarkup(active);
  }

  function replaceMessage(updated) {
    const index = state.messages.findIndex((message) => message.id === updated.id);
    if (index >= 0) state.messages[index] = updated;
    state.unreadCount = countUnread();
  }

  async function selectMessage(id) {
    const message = state.messages.find((item) => item.id === Number(id));
    if (!message) return;
    state.activeMessageId = message.id;
    if (message.status === "unread") {
      try {
        const data = await api(`/api/admin/messages/${message.id}`, { method: "PATCH", body: { status: "read" } });
        replaceMessage(data.message);
      } catch (error) {
        if (error?.status === 401) return;
        showToast(error.message || "标记已读失败。", "error");
      }
    }
    updateMessageListUI();
    updateMessageDetailUI();
    if (window.matchMedia("(max-width: 820px)").matches) {
      $("#message-detail")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  async function handleMessageAction(action) {
    const message = state.messages.find((item) => item.id === state.activeMessageId);
    if (action === "back") {
      state.activeMessageId = null;
      updateMessageListUI();
      updateMessageDetailUI();
      return;
    }
    if (!message) return;
    try {
      if (action === "save-note") {
        const note = $("#admin-note")?.value || "";
        const data = await api(`/api/admin/messages/${message.id}`, { method: "PATCH", body: { admin_note: note } });
        replaceMessage(data.message);
        updateMessageListUI();
        updateMessageDetailUI();
        showToast("备注已保存。");
      } else if (action === "unread") {
        const data = await api(`/api/admin/messages/${message.id}`, { method: "PATCH", body: { status: "unread" } });
        replaceMessage(data.message);
        updateMessageListUI();
        updateMessageDetailUI();
        showToast("已标为未读。");
      } else if (action === "read") {
        const data = await api(`/api/admin/messages/${message.id}`, { method: "PATCH", body: { status: "read" } });
        replaceMessage(data.message);
        updateMessageListUI();
        updateMessageDetailUI();
      } else if (action === "archive") {
        const data = await api(`/api/admin/messages/${message.id}`, { method: "PATCH", body: { status: "archived" } });
        replaceMessage(data.message);
        updateMessageListUI();
        updateMessageDetailUI();
        showToast("已归档。");
      } else if (action === "unarchive") {
        const data = await api(`/api/admin/messages/${message.id}`, { method: "PATCH", body: { status: "read" } });
        replaceMessage(data.message);
        updateMessageListUI();
        updateMessageDetailUI();
        showToast("已移回收件箱。");
      } else if (action === "delete") {
        const confirmed = await showConfirm({
          title: "删除这封留言？",
          message: `来自「${message.name}」的留言会被永久删除，备注也会一起消失，无法恢复。`,
          confirmText: "删除留言",
          cancelText: "先留着",
          danger: true,
        });
        if (!confirmed) return;
        await api(`/api/admin/messages/${message.id}`, { method: "DELETE" });
        state.messages = state.messages.filter((item) => item.id !== message.id);
        state.activeMessageId = null;
        state.unreadCount = countUnread();
        updateMessageListUI();
        updateMessageDetailUI();
        showToast("留言已删除。");
      }
    } catch (error) {
      if (error?.status !== 401) showToast(error.message || "操作没有成功。", "error");
    }
  }

  async function markAllMessagesRead() {
    try {
      await api("/api/admin/messages/read-all", { method: "POST" });
      state.messages = state.messages.map((message) => (message.status === "unread" ? { ...message, status: "read" } : message));
      state.unreadCount = 0;
      updateMessageListUI();
      updateMessageDetailUI();
      showToast("全部标为已读。");
    } catch (error) {
      if (error?.status !== 401) showToast(error.message || "操作没有成功。", "error");
    }
  }

  function bindMessagesView() {
    const view = $("#view");
    if (!view) return;
    const search = $("#message-search");
    const status = $("#message-status-filter");
    search?.addEventListener("input", () => {
      state.messageFilter.q = search.value;
      updateMessageListUI();
    });
    status?.addEventListener("change", () => {
      state.messageFilter.status = status.value;
      updateMessageListUI();
    });
    view.addEventListener("click", async (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const open = target.closest("[data-open-message]");
      if (open) {
        void selectMessage(Number(open.dataset.openMessage));
        return;
      }
      const quickDelete = target.closest("[data-delete-message]");
      if (quickDelete) {
        if (quickDelete.dataset.busy) return;
        const message = state.messages.find((item) => item.id === Number(quickDelete.dataset.deleteMessage));
        if (!message) return;
        const confirmed = await showConfirm({
          title: "删除这封留言？",
          message: `来自「${message.name}」的留言会被永久删除，备注也会一起消失，无法恢复。`,
          confirmText: "删除留言",
          cancelText: "先留着",
          danger: true,
        });
        if (!confirmed) return;
        quickDelete.dataset.busy = "1";
        quickDelete.disabled = true;
        try {
          await api(`/api/admin/messages/${message.id}`, { method: "DELETE" });
          state.messages = state.messages.filter((item) => item.id !== message.id);
          if (state.activeMessageId === message.id) state.activeMessageId = null;
          state.unreadCount = countUnread();
          updateMessageListUI();
          updateMessageDetailUI();
          showToast("留言已删除。");
        } catch (error) {
          quickDelete.dataset.busy = "";
          quickDelete.disabled = false;
          if (error?.status !== 401) showToast(error.message || "删除留言失败，请稍后再试。", "error");
        }
        return;
      }
      const actionBtn = target.closest("[data-message-action]");
      if (actionBtn) {
        event.preventDefault();
        await handleMessageAction(actionBtn.dataset.messageAction);
        return;
      }
      const copyBtn = target.closest("[data-copy-contact]");
      if (copyBtn) {
        const ok = await copyText(copyBtn.dataset.copyContact || "");
        showToast(ok ? "联系方式已复制。" : "复制失败，请手动选中。", ok ? "ok" : "error");
        return;
      }
      if (target.closest("[data-mark-all-read]")) {
        await markAllMessagesRead();
        return;
      }
      if (target.closest("[data-clear-message-filters]")) {
        state.messageFilter = { status: "all", q: "" };
        if (search) search.value = "";
        if (status) status.value = "all";
        updateMessageListUI();
      }
    }, { signal: state.viewAbort?.signal });
  }

  async function loadMessages(initialId = null) {
    const data = await api("/api/admin/messages");
    state.messages = data.messages || [];
    state.messageKinds = data.kinds || state.messageKinds;
    state.messageFilter = { status: "all", q: "" };
    state.activeMessageId = initialId && state.messages.some((message) => message.id === Number(initialId)) ? Number(initialId) : null;
    state.unreadCount = countUnread();
    renderMessagesView();
    if (state.activeMessageId) {
      await selectMessage(state.activeMessageId);
    } else {
      updateUnreadBadge();
    }
  }

  /* ------------------------------------------------------------------ *
   * Account
   * ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------ *
   * Site content (brand, nav labels, WIP projects, legal footer)
   * ------------------------------------------------------------------ */
  const SITE_NAV_FIELDS = [
    ["workbench", "工房（房间 01）"],
    ["archive", "作品（房间 02）"],
    ["launcher", "发球机（房间 03）"],
    ["resources", "资料（房间 04）"],
    ["contact", "联络（房间 05）"],
    ["journal", "工房日志"],
    ["note", "写留言"],
  ];

  const SITE_COPY_CARDS = [
    {
      group: "hero",
      title: "首屏导语与提示",
      hint: "写 3D 首屏的导语、手写提示和操作提示；大标题、高亮词和品牌标语在上面的「品牌文案」里。保存后刷新 3D 首页生效；英文留空会先用中文。",
      fields: [
        ["leadZh", "首屏导语（中文）", { textarea: true, rows: 3, max: 600 }],
        ["leadEn", "Hero lead (English)", { textarea: true, rows: 3, max: 900 }],
        ["annotationZh", "手写提示（中文）", { max: 60, placeholder: "灯还亮着，进来看看。" }],
        ["annotationEn", "Handwritten note (English)", { max: 100 }],
        ["hintZh", "操作提示（中文）", { max: 80 }],
        ["hintEn", "Interaction hint (English)", { max: 140 }],
      ],
    },
    {
      group: "about",
      title: "关于工房",
      hint: "对应 3D「工作台」面板里的标题、导语、手记金句、正文和状态小注。正文每个自然段占一行，不用空行；英文留空会先用中文。能力/原则/方向卡片仍在代码里维护。",
      fields: [
        ["titleZh", "页面标题（中文）", { max: 60 }],
        ["titleEn", "Page title (English)", { max: 100 }],
        ["leadZh", "导语（中文）", { textarea: true, rows: 2, max: 300 }],
        ["leadEn", "Lead (English)", { textarea: true, rows: 2, max: 500 }],
        ["statementZh", "手记金句（中文）", { max: 100 }],
        ["statementEn", "Pull quote (English)", { max: 160 }],
        ["paragraphsZh", "正文（中文）", { textarea: true, rows: 7, max: 6000, hint: "每行一段" }],
        ["paragraphsEn", "Body (English)", { textarea: true, rows: 7, max: 9000, hint: "one paragraph per line" }],
        ["statusNoteZh", "状态小注（中文）", { max: 220 }],
        ["statusNoteEn", "Status note (English)", { max: 320 }],
      ],
    },
    {
      group: "resources",
      title: "资料页与社群文案",
      hint: "对应 3D「资料墙」和「联络」里的资料页标题、导语，以及社群标题、社群说明和二维码提示。资料卡片、平台名称与链接仍在代码里。",
      fields: [
        ["titleZh", "资料页标题（中文）", { max: 100 }],
        ["titleEn", "Resources title (English)", { max: 140 }],
        ["leadZh", "资料页导语（中文）", { textarea: true, rows: 2, max: 400 }],
        ["leadEn", "Resources lead (English)", { textarea: true, rows: 2, max: 600 }],
        ["communityTitleZh", "社群标题（中文）", { group: "channels", max: 100 }],
        ["communityTitleEn", "Community title (English)", { group: "channels", max: 160 }],
        ["communityDescriptionZh", "社群说明（中文）", { group: "channels", textarea: true, rows: 2, max: 400 }],
        ["communityDescriptionEn", "Community description (English)", { group: "channels", textarea: true, rows: 2, max: 600 }],
        ["communityHintZh", "二维码提示（中文）", { group: "channels", max: 100 }],
        ["communityHintEn", "QR hint (English)", { group: "channels", max: 160 }],
      ],
    },
    {
      group: "channels",
      title: "「在别处更新」文案",
      hint: "对应 3D「资料墙 / 联络」里「在别处更新」这一段的小标题和导语；各平台名称、标签、说明和链接仍在代码里。",
      fields: [
        ["titleZh", "小标题（中文）", { max: 80 }],
        ["titleEn", "Section title (English)", { max: 120 }],
        ["leadZh", "导语（中文）", { textarea: true, rows: 2, max: 300 }],
        ["leadEn", "Lead (English)", { textarea: true, rows: 2, max: 500 }],
      ],
    },
    {
      group: "contact",
      title: "联络页文案",
      hint: "对应 3D「联络」面板里的标题、导语和「接下来」那段文字；邮箱、社群二维码和平台列表仍在代码里。",
      fields: [
        ["titleZh", "页面标题（中文）", { max: 100 }],
        ["titleEn", "Page title (English)", { max: 140 }],
        ["leadZh", "导语（中文）", { textarea: true, rows: 2, max: 400 }],
        ["leadEn", "Lead (English)", { textarea: true, rows: 2, max: 600 }],
        ["futurePlanZh", "「接下来」文案（中文）", { textarea: true, rows: 2, max: 400 }],
        ["futurePlanEn", "“Next on the bench” copy (English)", { textarea: true, rows: 2, max: 600 }],
      ],
    },
  ];

  async function loadSiteContent() {
    const data = await api("/api/admin/site-content");
    state.siteContent = data.settings;
    renderSiteContentView();
  }

  function collectSiteForm() {
    const current = state.siteContent || {};
    const next = {
      brand: { ...(current.brand || {}) },
      nav: { zh: { ...(current.nav?.zh || {}) }, en: { ...(current.nav?.en || {}) } },
      pages: Object.fromEntries(
        SITE_COPY_CARDS.map((card) => [card.group, { ...(current.pages?.[card.group] || {}) }]),
      ),
      wip: [],
      released: [],
      legal: { ...(current.legal || {}) },
    };
    $$("[data-site-field]").forEach((input) => {
      next.brand[input.dataset.siteField] = input.value;
    });
    $$("[data-nav-field]").forEach((input) => {
      const lang = input.dataset.navLang === "en" ? "en" : "zh";
      next.nav[lang][input.dataset.navField] = input.value;
    });
    $$("[data-legal-field]").forEach((input) => {
      next.legal[input.dataset.legalField] = input.value;
    });
    $$("[data-copy-field]").forEach((input) => {
      const [group, key] = input.dataset.copyField.split(".");
      if (!next.pages[group]) next.pages[group] = {};
      next.pages[group][key] = input.value;
    });
    $$("[data-wip-card]").forEach((card) => {
      const item = { id: card.dataset.wipId || "" };
      $$("[data-wip-field]", card).forEach((input) => {
        item[input.dataset.wipField] = input.value;
      });
      next.wip.push(item);
    });
    $$("[data-released-card]").forEach((card) => {
      const item = {
        id: card.dataset.releasedId || "",
        featured: Boolean($("[data-released-featured]", card)?.checked),
        specs: [],
        links: [],
      };
      $$("[data-released-field]", card).forEach((input) => {
        item[input.dataset.releasedField] = input.value;
      });
      $$("[data-spec-row]", card).forEach((row) => {
        const spec = {};
        $$("[data-spec-field]", row).forEach((input) => {
          spec[input.dataset.specField] = input.value;
        });
        if (
          ((spec.labelZh || "").trim() || (spec.labelEn || "").trim()) &&
          ((spec.valueZh || "").trim() || (spec.valueEn || "").trim())
        ) {
          item.specs.push(spec);
        }
      });
      $$("[data-link-row]", card).forEach((row) => {
        const link = {};
        $$("[data-link-field]", row).forEach((input) => {
          link[input.dataset.linkField] = input.type === "checkbox" ? input.checked : input.value;
        });
        if ((link.href || "").trim() && ((link.labelZh || "").trim() || (link.labelEn || "").trim())) {
          item.links.push(link);
        }
      });
      next.released.push(item);
    });
    state.siteContent = next;
    return next;
  }

  function nextWipIndex(wip) {
    let max = 2;
    for (const item of wip) {
      const digits = String(item.index || "").replace(/\D/g, "");
      const n = Number.parseInt(digits, 10);
      if (Number.isFinite(n) && n > max) max = n;
    }
    return String(max + 1).padStart(3, "0");
  }

  function nextReleasedIndex(released) {
    let max = 0;
    for (const item of released) {
      const digits = String(item.index || "").replace(/\D/g, "");
      const n = Number.parseInt(digits, 10);
      if (Number.isFinite(n) && n > max) max = n;
    }
    return String(max + 1).padStart(3, "0");
  }

  function wipFieldMarkup(item, key, label, opts = {}) {
    const value = esc(item[key] || "");
    const max = opts.max || 120;
    const placeholder = opts.placeholder ? ` placeholder="${esc(opts.placeholder)}"` : "";
    const control = opts.textarea
      ? `<textarea class="a-textarea" rows="${opts.rows || 3}" maxlength="${max}" data-wip-field="${key}"${placeholder}>${value}</textarea>`
      : `<input class="a-input" type="text" maxlength="${max}" data-wip-field="${key}" value="${value}" autocomplete="off"${placeholder}>`;
    return `<label class="site-wip__field"><span class="a-label">${esc(label)}</span>${control}</label>`;
  }

  function wipCardMarkup(item, index) {
    const no = (item.index || "").trim() || String(3 + index).padStart(3, "0");
    const title = (item.titleZh || "").trim() || (item.titleEn || "").trim() || "未命名在研项目";
    return `<article class="site-wip" data-wip-card data-wip-id="${esc(item.id || "")}">
      <header class="site-wip__head">
        <div>
          <span class="site-wip__no">在研 ${esc(no)}</span>
          <h3 class="site-wip__title">${esc(title)}</h3>
        </div>
        <button class="a-btn a-btn--danger a-btn--sm" type="button" data-wip-remove>${icon("trash")}移除</button>
      </header>
      <div class="site-wip__meta">
        ${wipFieldMarkup(item, "index", "编号", { max: 8, placeholder: "003" })}
        ${wipFieldMarkup(item, "year", "年份", { max: 12, placeholder: "2026" })}
      </div>
      <div class="site-two-col">
        <div class="site-lang-col">
          <span class="site-lang-col__label">中文</span>
          ${wipFieldMarkup(item, "titleZh", "标题", { max: 120 })}
          ${wipFieldMarkup(item, "categoryZh", "分类", { max: 80 })}
          ${wipFieldMarkup(item, "statusZh", "状态", { max: 40 })}
          ${wipFieldMarkup(item, "summaryZh", "摘要", { textarea: true, rows: 3, max: 400 })}
          ${wipFieldMarkup(item, "tagsZh", "标签（逗号分隔）", { max: 240 })}
        </div>
        <div class="site-lang-col site-en-only">
          <span class="site-lang-col__label">English</span>
          ${wipFieldMarkup(item, "titleEn", "Title", { max: 160 })}
          ${wipFieldMarkup(item, "categoryEn", "Category", { max: 100 })}
          ${wipFieldMarkup(item, "statusEn", "Status", { max: 60 })}
          ${wipFieldMarkup(item, "summaryEn", "Summary", { textarea: true, rows: 3, max: 500 })}
          ${wipFieldMarkup(item, "tagsEn", "Tags (comma separated)", { max: 240 })}
        </div>
      </div>
    </article>`;
  }

  function releasedFieldMarkup(item, key, label, opts = {}) {
    const value = esc(item[key] || "");
    const max = opts.max || 160;
    const placeholder = opts.placeholder ? ` placeholder="${esc(opts.placeholder)}"` : "";
    const control = opts.textarea
      ? `<textarea class="a-textarea" rows="${opts.rows || 3}" maxlength="${max}" data-released-field="${key}"${placeholder}>${value}</textarea>`
      : `<input class="a-input" type="text" maxlength="${max}" data-released-field="${key}" value="${value}" autocomplete="off"${placeholder}>`;
    return `<label class="site-wip__field"><span class="a-label">${esc(label)}</span>${control}</label>`;
  }

  function specRowMarkup(spec = {}) {
    return `<div class="site-spec-row" data-spec-row>
      <input class="a-input" type="text" data-spec-field="labelZh" maxlength="60" value="${esc(spec.labelZh || "")}" placeholder="名称（中）" aria-label="参数名称（中文）">
      <input class="a-input" type="text" data-spec-field="labelEn" maxlength="80" value="${esc(spec.labelEn || "")}" placeholder="Label (EN)" aria-label="Parameter label (English)">
      <input class="a-input" type="text" data-spec-field="valueZh" maxlength="160" value="${esc(spec.valueZh || "")}" placeholder="值（中）" aria-label="参数值（中文）">
      <input class="a-input" type="text" data-spec-field="valueEn" maxlength="220" value="${esc(spec.valueEn || "")}" placeholder="Value (EN)" aria-label="Parameter value (English)">
      <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-spec-remove aria-label="删除这条参数">×</button>
    </div>`;
  }

  function linkRowMarkup(link = {}) {
    return `<div class="site-link-row" data-link-row>
      <input class="a-input" type="text" data-link-field="labelZh" maxlength="60" value="${esc(link.labelZh || "")}" placeholder="按钮文字（中）" aria-label="链接文字（中文）">
      <input class="a-input" type="text" data-link-field="labelEn" maxlength="80" value="${esc(link.labelEn || "")}" placeholder="Label (EN)" aria-label="Link label (English)">
      <input class="a-input" type="text" data-link-field="href" maxlength="300" value="${esc(link.href || "")}" placeholder="https://…" aria-label="链接地址" spellcheck="false">
      <label class="site-check"><input type="checkbox" data-link-field="primary" ${link.primary ? "checked" : ""}> 主按钮</label>
      <label class="site-check"><input type="checkbox" data-link-field="external" ${link.external !== false ? "checked" : ""}> 外链</label>
      <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-link-remove aria-label="删除这条链接">×</button>
    </div>`;
  }

  function releasedCardMarkup(item, index) {
    const no = (item.index || "").trim() || String(index + 1).padStart(3, "0");
    const title = (item.titleZh || "").trim() || (item.titleEn || "").trim() || "未命名已发布项目";
    const specs = Array.isArray(item.specs) ? item.specs : [];
    const links = Array.isArray(item.links) ? item.links : [];
    return `<article class="site-wip site-released" data-released-card data-released-id="${esc(item.id || "")}">
      <header class="site-wip__head">
        <div>
          <span class="site-wip__no">已发布 ${esc(no)}</span>
          <h3 class="site-wip__title">${esc(title)}</h3>
        </div>
        <div class="site-wip__tools">
          <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-released-move="up" aria-label="上移">↑ 上移</button>
          <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-released-move="down" aria-label="下移">↓ 下移</button>
          <button class="a-btn a-btn--danger a-btn--sm" type="button" data-released-remove>${icon("trash")}移除</button>
        </div>
      </header>
      <div class="site-wip__meta">
        ${releasedFieldMarkup(item, "index", "编号", { max: 8, placeholder: "001" })}
        ${releasedFieldMarkup(item, "year", "年份", { max: 12, placeholder: "2026" })}
        ${releasedFieldMarkup(item, "id", "项目 ID（选填，字母数字和连字符）", { max: 60, placeholder: "my-project" })}
        <label class="site-check site-check--featured"><input type="checkbox" data-released-featured ${item.featured ? "checked" : ""}> 绑定 3D 发球机项目（只保留一个）</label>
      </div>
      <div class="site-two-col">
        <div class="site-lang-col">
          <span class="site-lang-col__label">中文</span>
          ${releasedFieldMarkup(item, "titleZh", "标题", { max: 160 })}
          ${releasedFieldMarkup(item, "categoryZh", "分类", { max: 80 })}
          ${releasedFieldMarkup(item, "statusZh", "状态", { max: 40 })}
          ${releasedFieldMarkup(item, "summaryZh", "摘要", { textarea: true, rows: 3, max: 400 })}
          ${releasedFieldMarkup(item, "tagsZh", "标签（逗号分隔）", { max: 240 })}
          ${releasedFieldMarkup(item, "cover", "封面地址（/uploads/… 或 https://…）", { max: 300, placeholder: "/uploads/…" })}
          ${releasedFieldMarkup(item, "coverAltZh", "封面说明（中文）", { max: 240 })}
        </div>
        <div class="site-lang-col site-en-only">
          <span class="site-lang-col__label">English</span>
          ${releasedFieldMarkup(item, "titleEn", "Title", { max: 160 })}
          ${releasedFieldMarkup(item, "categoryEn", "Category", { max: 100 })}
          ${releasedFieldMarkup(item, "statusEn", "Status", { max: 60 })}
          ${releasedFieldMarkup(item, "summaryEn", "Summary", { textarea: true, rows: 3, max: 500 })}
          ${releasedFieldMarkup(item, "tagsEn", "Tags (comma separated)", { max: 240 })}
          ${releasedFieldMarkup(item, "coverAltEn", "Cover alt (English)", { max: 320 })}
        </div>
      </div>
      <details class="site-more">
        <summary>完整说明、技术参数、按钮链接与备注（选填）</summary>
        <div class="site-two-col">
          <div class="site-lang-col">
            <span class="site-lang-col__label">中文</span>
            ${releasedFieldMarkup(item, "descriptionZh", "完整说明", { textarea: true, rows: 4, max: 6000 })}
            ${releasedFieldMarkup(item, "noteZh", "备注", { textarea: true, rows: 2, max: 800 })}
            ${releasedFieldMarkup(item, "stationNoteZh", "3D 试验台提示", { textarea: true, rows: 2, max: 400 })}
          </div>
          <div class="site-lang-col site-en-only">
            <span class="site-lang-col__label">English</span>
            ${releasedFieldMarkup(item, "descriptionEn", "Full description", { textarea: true, rows: 4, max: 9000 })}
            ${releasedFieldMarkup(item, "noteEn", "Note", { textarea: true, rows: 2, max: 1200 })}
            ${releasedFieldMarkup(item, "stationNoteEn", "3D station note", { textarea: true, rows: 2, max: 600 })}
          </div>
        </div>
        <div class="site-subsection">
          <div class="site-subsection__head">
            <h4>技术参数</h4>
            <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-spec-add>${icon("plus")}添加参数</button>
          </div>
          <div class="site-spec-list" data-spec-list>${specs.map(specRowMarkup).join("")}</div>
        </div>
        <div class="site-subsection">
          <div class="site-subsection__head">
            <h4>按钮链接</h4>
            <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-link-add>${icon("plus")}添加链接</button>
          </div>
          <div class="site-link-list" data-link-list>${links.map(linkRowMarkup).join("")}</div>
        </div>
      </details>
    </article>`;
  }

  function copyFieldMarkup(group, key, label, opts = {}) {
    const value = state.siteContent?.pages?.[group]?.[key] || "";
    const max = opts.max || 300;
    const hint = opts.hint ? `<span class="a-label__hint">${esc(opts.hint)}</span>` : "";
    const placeholder = opts.placeholder ? ` placeholder="${esc(opts.placeholder)}"` : "";
    const control = opts.textarea
      ? `<textarea class="a-textarea" rows="${opts.rows || 3}" maxlength="${max}" data-copy-field="${group}.${key}"${placeholder}>${esc(value)}</textarea>`
      : `<input class="a-input" type="text" maxlength="${max}" data-copy-field="${group}.${key}" value="${esc(value)}" autocomplete="off"${placeholder}>`;
    return `<label class="a-field${key.endsWith("En") ? " site-en-only" : ""}"><span class="a-label">${esc(label)}${hint}</span>${control}</label>`;
  }

  function renderSiteContentView() {
    const view = $("#view");
    if (!view) return;
    const settings = state.siteContent;
    if (!settings) {
      view.innerHTML = loadingMarkup();
      return;
    }
    const nav = settings.nav || {};
    const wip = Array.isArray(settings.wip) ? settings.wip : [];
    const released = Array.isArray(settings.released) ? settings.released : [];
    view.innerHTML = `<div class="view-head">
        <div>
          <h1 class="view-title">站点内容</h1>
          <p class="view-sub">在这里改首页品牌、首屏、页面正文、顶部导航、已发布项目、在研项目和页脚备案信息；不用改代码，<strong>默认只显示中文，只写中文即可</strong>。英文内容是可选的手动校对，点右上角「英文内容（可选）」才会显示；日志文章请到「文章管理」里改。</p>
        </div>
        <div class="view-head__actions">
          <button class="a-btn a-btn--ghost" type="button" data-toggle-site-en aria-controls="site-form" aria-expanded="${state.siteShowEnglish ? "true" : "false"}">${state.siteShowEnglish ? "隐藏英文内容" : "英文内容（可选）"}</button>
          <button class="a-btn a-btn--primary" type="submit" form="site-form" data-site-save>${icon("save")}保存站点内容</button>
        </div>
      </div>
      <form id="site-form" class="site-editor${state.siteShowEnglish ? "" : " hide-en"}" novalidate>
        <section class="site-card">
          <div class="site-card__head">
            <h2 class="site-card__title">品牌文案</h2>
            <p class="site-card__hint">品牌名显示在 3D 顶部、页面标题和页脚；首屏大标题用 <code>|</code> 分行，高亮词会加上琥珀色手绘下划线（需出现在大标题里，留空则不加）；品牌标语用于浏览器标题等。页脚现在只保留精简的版权和备案行。建议中文每行不超过 10 个字、英文每行不超过 16 个字符。</p>
          </div>
          <div class="site-two-col">
            <label class="a-field"><span class="a-label">品牌名（中文）</span><input class="a-input" type="text" data-site-field="zh" value="${esc(settings.brand?.zh || "")}" maxlength="60" autocomplete="off"></label>
            <label class="a-field site-en-only"><span class="a-label">Brand name (English)</span><input class="a-input" type="text" data-site-field="en" value="${esc(settings.brand?.en || "")}" maxlength="80" autocomplete="off"></label>
            <label class="a-field"><span class="a-label">首屏大标题（中文）<span class="a-label__hint">用 | 分行</span></span><input class="a-input" type="text" data-site-field="heroZh" value="${esc(settings.brand?.heroZh || "")}" maxlength="60" autocomplete="off"></label>
            <label class="a-field site-en-only"><span class="a-label">Hero headline (English)<span class="a-label__hint">separate lines with |</span></span><input class="a-input" type="text" data-site-field="heroEn" value="${esc(settings.brand?.heroEn || "")}" maxlength="100" autocomplete="off"></label>
            <label class="a-field"><span class="a-label">高亮词（中文）<span class="a-label__hint">留空则不加下划线</span></span><input class="a-input" type="text" data-site-field="highlightZh" value="${esc(settings.brand?.highlightZh || "")}" maxlength="30" autocomplete="off"></label>
            <label class="a-field site-en-only"><span class="a-label">Highlight word (English)<span class="a-label__hint">leave empty for no underline</span></span><input class="a-input" type="text" data-site-field="highlightEn" value="${esc(settings.brand?.highlightEn || "")}" maxlength="40" autocomplete="off"></label>
            <label class="a-field"><span class="a-label">品牌标语（中文）</span><input class="a-input" type="text" data-site-field="taglineZh" value="${esc(settings.brand?.taglineZh || "")}" maxlength="160" autocomplete="off"></label>
            <label class="a-field site-en-only"><span class="a-label">Tagline (English)</span><input class="a-input" type="text" data-site-field="taglineEn" value="${esc(settings.brand?.taglineEn || "")}" maxlength="180" autocomplete="off"></label>
          </div>
        </section>
        ${SITE_COPY_CARDS.map(
          (card) => `<section class="site-card" data-copy-card="${esc(card.group)}">
          <div class="site-card__head">
            <h2 class="site-card__title">${esc(card.title)}</h2>
            <p class="site-card__hint">${esc(card.hint)}</p>
          </div>
          <div class="site-two-col">
            ${card.fields
              .map(([key, label, opts = {}]) => copyFieldMarkup(opts.group || card.group, key, label, opts))
              .join("")}
          </div>
        </section>`,
        ).join("")}
        <section class="site-card">
          <div class="site-card__head">
            <h2 class="site-card__title">顶部导航名称</h2>
            <p class="site-card__hint">3D 首页顶部「工房 / 作品 / 发球机 / 资料 / 联络 / 日志 / 写留言」以及普通页面导航都会跟着变。这里改的是短名称，房间里的完整标题不变。</p>
          </div>
          <div class="site-nav-grid" role="group" aria-label="顶部导航名称">
            <span class="site-nav-grid__head">入口</span><span class="site-nav-grid__head">中文</span><span class="site-nav-grid__head site-en-only">English</span>
            ${SITE_NAV_FIELDS.map(
              ([key, label]) => `<span class="site-nav-grid__label">${esc(label)}</span>
                <input class="a-input" type="text" data-nav-lang="zh" data-nav-field="${key}" aria-label="${esc(label)} 中文" value="${esc(nav.zh?.[key] || "")}" maxlength="24" autocomplete="off">
                <input class="a-input site-en-only" type="text" data-nav-lang="en" data-nav-field="${key}" aria-label="${esc(label)} English" value="${esc(nav.en?.[key] || "")}" maxlength="24" autocomplete="off">`,
            ).join("")}
          </div>
        </section>
        <section class="site-card">
          <div class="site-card__head site-card__head--row">
            <div>
              <h2 class="site-card__title">已发布项目</h2>
              <p class="site-card__hint">显示在 3D「作品档案」的已发布列表里，也可以翻阅完整档案、看演示链接。<strong>默认只填中文即可</strong>，英文为可选内容（点右上角「英文内容（可选）」才会显示，留空时会先用中文顶上）；封面、技术参数、按钮链接和完整说明都在下面的折叠区里。项目超过 4 个时，3D 档案会先显示 4 个，再用「查看全部」展开。</p>
            </div>
            <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-released-add>${icon("plus")}添加已发布项目</button>
          </div>
          <div class="site-wip-list" data-released-list>
            ${
              released.length
                ? released
                    .map(
                      (item, i) =>
                        `<div class="site-release-slot" ${i >= state.siteReleasedVisible ? "hidden" : ""}>${releasedCardMarkup(item, i)}</div>`,
                    )
                    .join("")
                : '<p class="site-empty">还没有已发布项目，点右上角「添加已发布项目」。</p>'
            }
          </div>
          ${
            released.length > state.siteReleasedVisible
              ? `<div class="site-more-row"><button class="a-btn a-btn--ghost a-btn--sm" type="button" data-released-more>显示更多项目（还有 ${released.length - state.siteReleasedVisible} 个）</button></div>`
              : ""
          }
        </section>
        <section class="site-card">
          <div class="site-card__head site-card__head--row">
            <div>
              <h2 class="site-card__title">在研项目</h2>
              <p class="site-card__hint">显示在 3D「作品档案」的在研列表里。<strong>默认只填中文即可</strong>，英文为可选内容（点右上角「英文内容（可选）」才会显示，留空时会先用中文顶上）。项目超过 4 个时，后台先显示 4 个，点下方「显示更多」继续编辑；3D 前台会先显示 6 个，再按需展开。</p>
            </div>
            <button class="a-btn a-btn--ghost a-btn--sm" type="button" data-wip-add>${icon("plus")}添加在研项目</button>
          </div>
          <div class="site-wip-list" data-wip-list>
            ${
              wip
                .map(
                  (item, i) =>
                    `<div class="site-release-slot" ${i >= state.siteWipVisible ? "hidden" : ""}>${wipCardMarkup(item, i)}</div>`,
                )
                .join("") || '<p class="site-empty">还没有在研项目，点右上角「添加在研项目」。</p>'
            }
          </div>
          ${
            wip.length > state.siteWipVisible
              ? `<div class="site-more-row"><button class="a-btn a-btn--ghost a-btn--sm" type="button" data-wip-more>显示更多在研项目（还有 ${wip.length - state.siteWipVisible} 个）</button></div>`
              : ""
          }
        </section>
        <section class="site-card">
          <div class="site-card__head">
            <h2 class="site-card__title">页脚备案 / 版权</h2>
            <p class="site-card__hint">会显示在 3D 首页底部一条很轻的细条，以及文章/留言页页脚。备案号下来后把「粤ICP备XXXXXXXX号（示例占位）」替换成真实编号；留空则不显示该项。链接只支持 http/https。</p>
          </div>
          <div class="site-two-col">
            <label class="a-field"><span class="a-label">ICP 备案号</span><input class="a-input" type="text" data-legal-field="icp" value="${esc(settings.legal?.icp || "")}" maxlength="120" autocomplete="off"></label>
            <label class="a-field"><span class="a-label">ICP 查询链接</span><input class="a-input" type="text" data-legal-field="icpHref" value="${esc(settings.legal?.icpHref || "")}" maxlength="300" autocomplete="off"></label>
            <label class="a-field"><span class="a-label">公安备案号（选填）</span><input class="a-input" type="text" data-legal-field="police" value="${esc(settings.legal?.police || "")}" maxlength="120" placeholder="例如：粤公网安备 XXXXXXXXXXXXXX 号" autocomplete="off"></label>
            <label class="a-field"><span class="a-label">公安备案链接</span><input class="a-input" type="text" data-legal-field="policeHref" value="${esc(settings.legal?.policeHref || "")}" maxlength="300" autocomplete="off"></label>
            <label class="a-field"><span class="a-label">版权文案（中文）</span><input class="a-input" type="text" data-legal-field="copyrightZh" value="${esc(settings.legal?.copyrightZh || "")}" maxlength="120" autocomplete="off"></label>
            <label class="a-field"><span class="a-label">Copyright (English)</span><input class="a-input" type="text" data-legal-field="copyrightEn" value="${esc(settings.legal?.copyrightEn || "")}" maxlength="140" autocomplete="off"></label>
            <label class="a-field"><span class="a-label">页脚小字（中文）</span><input class="a-input" type="text" data-legal-field="builtWithZh" value="${esc(settings.legal?.builtWithZh || "")}" maxlength="80" autocomplete="off"></label>
            <label class="a-field"><span class="a-label">Footer note (English)</span><input class="a-input" type="text" data-legal-field="builtWithEn" value="${esc(settings.legal?.builtWithEn || "")}" maxlength="100" autocomplete="off"></label>
          </div>
        </section>
        <div class="site-editor__actions">
          <button class="a-btn a-btn--primary" type="submit" data-site-save>${icon("save")}保存站点内容</button>
          <span class="site-editor__status">保存后：3D 首页刷新即可看到；文章/留言页立即生效。</span>
        </div>
      </form>`;
    bindSiteForm();
    $("[data-toggle-site-en]")?.addEventListener("click", (event) => {
      const button = event.currentTarget;
      state.siteShowEnglish = !state.siteShowEnglish;
      $("#site-form")?.classList.toggle("hide-en", !state.siteShowEnglish);
      if (button instanceof HTMLElement) {
        button.textContent = state.siteShowEnglish ? "隐藏英文内容" : "英文内容（可选）";
        button.setAttribute("aria-expanded", String(state.siteShowEnglish));
      }
      if (state.siteShowEnglish) {
        $(".site-en-only", $("#site-form"))?.scrollIntoView({ block: "nearest" });
      }
    });
  }

  async function saveSiteContent() {
    const next = collectSiteForm();
    const badReleased = next.released.findIndex((item) => !(item.titleZh || "").trim() && !(item.titleEn || "").trim());
    if (badReleased >= 0) {
      showToast(`第 ${badReleased + 1} 个已发布项目至少填一个标题（中文或英文）。`, "error");
      if (badReleased >= state.siteReleasedVisible) {
        state.siteReleasedVisible = badReleased + 1;
        state.siteContent = next;
        renderSiteContentView();
      }
      const cards = $$("[data-released-card]");
      cards[badReleased]?.scrollIntoView({ block: "center" });
      cards[badReleased]?.querySelector('[data-released-field="titleZh"]')?.focus();
      return;
    }
    const bad = next.wip.findIndex((item) => !(item.titleZh || "").trim() && !(item.titleEn || "").trim());
    if (bad >= 0) {
      showToast(`第 ${bad + 1} 个在研项目至少填一个标题（中文或英文）。`, "error");
      if (bad >= state.siteWipVisible) {
        state.siteWipVisible = bad + 1;
        state.siteContent = next;
        renderSiteContentView();
      }
      const cards = $$("[data-wip-card]");
      cards[bad]?.querySelector('[data-wip-field="titleZh"]')?.focus();
      return;
    }
    const buttons = $$("[data-site-save]");
    buttons.forEach((button) => (button.disabled = true));
    try {
      const data = await api("/api/admin/site-content", { method: "PUT", body: next });
      state.siteContent = data.settings;
      showToast("站点内容已保存：3D 首页刷新后生效，文章/留言页立即生效。");
    } catch (error) {
      if (error?.status !== 401) showToast(error.message || "保存失败，请稍后再试。", "error");
    } finally {
      buttons.forEach((button) => (button.disabled = false));
    }
  }

  function bindSiteForm() {
    const form = $("#site-form");
    if (!form) return;
    form.addEventListener("input", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.matches("[data-released-featured]") && target.checked) {
        $$("[data-released-featured]").forEach((box) => {
          if (box !== target) box.checked = false;
        });
      }
      if (
        target.matches(
          "[data-site-field], [data-nav-field], [data-legal-field], [data-copy-field], [data-wip-field], [data-released-field], [data-released-featured], [data-spec-field], [data-link-field]",
        )
      ) {
        collectSiteForm();
        if (target.matches("[data-released-field]")) {
          const card = target.closest("[data-released-card]");
          if (card) {
            const index = $$("[data-released-card]").indexOf(card);
            const item = collectSiteForm().released[index] || {};
            const no = (item.index || "").trim() || "—";
            const title = (item.titleZh || "").trim() || (item.titleEn || "").trim() || "未命名已发布项目";
            const noEl = $(".site-wip__no", card);
            const titleEl = $(".site-wip__title", card);
            if (noEl) noEl.textContent = `已发布 ${no}`;
            if (titleEl) titleEl.textContent = title;
          }
        }
        if (target.matches('[data-wip-field="titleZh"], [data-wip-field="titleEn"], [data-wip-field="index"]')) {
          const card = target.closest("[data-wip-card]");
          if (card) {
            const item = collectSiteForm().wip[$$("[data-wip-card]").indexOf(card)] || {};
            const no = (item.index || "").trim() || "—";
            const title = (item.titleZh || "").trim() || (item.titleEn || "").trim() || "未命名在研项目";
            const noEl = $(".site-wip__no", card);
            const titleEl = $(".site-wip__title", card);
            if (noEl) noEl.textContent = `在研 ${no}`;
            if (titleEl) titleEl.textContent = title;
          }
        }
      }
    });
    form.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (target.closest("[data-released-more]")) {
        const next = collectSiteForm();
        state.siteContent = next;
        state.siteReleasedVisible = Math.max(state.siteReleasedVisible + 4, 4);
        const scrollY = window.scrollY;
        renderSiteContentView();
        window.scrollTo(0, scrollY);
        return;
      }
      if (target.closest("[data-wip-more]")) {
        const next = collectSiteForm();
        state.siteContent = next;
        state.siteWipVisible = Math.max(state.siteWipVisible + 4, 4);
        const scrollY = window.scrollY;
        renderSiteContentView();
        window.scrollTo(0, scrollY);
        return;
      }
      if (target.closest("[data-released-add]")) {
        const next = collectSiteForm();
        next.released.push({
          id: `project-${Date.now().toString(36)}`,
          index: nextReleasedIndex(next.released),
          year: "2026",
          featured: false,
          titleZh: "",
          titleEn: "",
          categoryZh: "",
          categoryEn: "",
          statusZh: "",
          statusEn: "",
          summaryZh: "",
          summaryEn: "",
          descriptionZh: "",
          descriptionEn: "",
          tagsZh: "",
          tagsEn: "",
          cover: "",
          coverAltZh: "",
          coverAltEn: "",
          specs: [],
          links: [],
          noteZh: "",
          noteEn: "",
          stationNoteZh: "",
          stationNoteEn: "",
        });
        state.siteContent = next;
        state.siteReleasedVisible = next.released.length;
        const scrollY = window.scrollY;
        renderSiteContentView();
        window.scrollTo(0, scrollY);
        const cards = $$("[data-released-card]");
        const last = cards[cards.length - 1];
        last?.scrollIntoView({ block: "nearest" });
        last?.querySelector('[data-released-field="titleZh"]')?.focus();
        return;
      }
      const releasedRemove = target.closest("[data-released-remove]");
      if (releasedRemove) {
        const card = releasedRemove.closest("[data-released-card]");
        if (!card) return;
        const next = collectSiteForm();
        const idx = $$("[data-released-card]").indexOf(card);
        next.released.splice(idx, 1);
        state.siteContent = next;
        const scrollY = window.scrollY;
        renderSiteContentView();
        window.scrollTo(0, scrollY);
        showToast("已从草稿中移除已发布项目，点「保存站点内容」后生效。");
        return;
      }
      const releasedMove = target.closest("[data-released-move]");
      if (releasedMove) {
        const card = releasedMove.closest("[data-released-card]");
        if (!card) return;
        const next = collectSiteForm();
        const idx = $$("[data-released-card]").indexOf(card);
        const targetIdx = releasedMove.dataset.releasedMove === "up" ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= next.released.length) return;
        [next.released[idx], next.released[targetIdx]] = [next.released[targetIdx], next.released[idx]];
        state.siteContent = next;
        const scrollY = window.scrollY;
        renderSiteContentView();
        window.scrollTo(0, scrollY);
        showToast("顺序已调整，点「保存站点内容」后生效。");
        return;
      }
      const specAdd = target.closest("[data-spec-add]");
      if (specAdd) {
        const card = specAdd.closest("[data-released-card]");
        const list = card ? $("[data-spec-list]", card) : null;
        if (list) {
          list.insertAdjacentHTML("beforeend", specRowMarkup({}));
          const row = list.lastElementChild;
          collectSiteForm();
          row?.querySelector("input")?.focus();
        }
        return;
      }
      const linkAdd = target.closest("[data-link-add]");
      if (linkAdd) {
        const card = linkAdd.closest("[data-released-card]");
        const list = card ? $("[data-link-list]", card) : null;
        if (list) {
          list.insertAdjacentHTML("beforeend", linkRowMarkup({ external: true }));
          const row = list.lastElementChild;
          collectSiteForm();
          row?.querySelector("input")?.focus();
        }
        return;
      }
      const specRemove = target.closest("[data-spec-remove]");
      if (specRemove) {
        specRemove.closest("[data-spec-row]")?.remove();
        collectSiteForm();
        return;
      }
      const linkRemove = target.closest("[data-link-remove]");
      if (linkRemove) {
        linkRemove.closest("[data-link-row]")?.remove();
        collectSiteForm();
        return;
      }
      if (target.closest("[data-wip-add]")) {
        const next = collectSiteForm();
        next.wip.push({
          id: `wip-${Date.now()}`,
          index: nextWipIndex(next.wip),
          year: "2026",
          titleZh: "",
          titleEn: "",
          categoryZh: "",
          categoryEn: "",
          statusZh: "",
          statusEn: "",
          summaryZh: "",
          summaryEn: "",
          tagsZh: "",
          tagsEn: "",
        });
        state.siteContent = next;
        state.siteWipVisible = next.wip.length;
        const scrollY = window.scrollY;
        renderSiteContentView();
        window.scrollTo(0, scrollY);
        const cards = $$("[data-wip-card]");
        const last = cards[cards.length - 1];
        last?.scrollIntoView({ block: "nearest" });
        last?.querySelector('[data-wip-field="titleZh"]')?.focus();
        return;
      }
      const removeBtn = target.closest("[data-wip-remove]");
      if (removeBtn) {
        const card = removeBtn.closest("[data-wip-card]");
        if (!card) return;
        const next = collectSiteForm();
        const idx = $$("[data-wip-card]").indexOf(card);
        next.wip.splice(idx, 1);
        state.siteContent = next;
        const scrollY = window.scrollY;
        renderSiteContentView();
        window.scrollTo(0, scrollY);
        showToast("已从草稿中移除，点「保存站点内容」后生效。");
      }
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void saveSiteContent();
    });
  }

  function renderAccountView() {
    const view = $("#view");
    if (!view) return;
    view.innerHTML = `<div class="view-head">
        <div>
          <h1 class="view-title">账号与安全</h1>
          <p class="view-sub">后台只有你这一个管理员账号，没有公开注册入口。演示环境请先用演示账号登录，再在这里改掉默认账号名、密码，并设置密保问题。</p>
        </div>
      </div>
      <div class="account-grid">
        <section class="account-card">
          <h2>修改登录账号</h2>
          <p class="account-card__lead">当前账号：<strong data-account-name>${esc(state.user.username)}</strong>。默认的 admin 太容易被猜到，建议改成只有你知道的名字；修改后下次请用新账号名登录，当前登录状态会保持。</p>
          <form class="password-form" id="username-form" novalidate>
            <label class="a-field" for="account-username">
              <span class="a-label">新账号名 <span class="a-label__hint">3–32 位，字母、数字、点、下划线或短横线</span></span>
              <input class="a-input" id="account-username" name="username" type="text" autocomplete="username" autocapitalize="off" spellcheck="false" value="${esc(state.user.username)}" maxlength="32" required>
            </label>
            <label class="a-field" for="account-current-password">
              <span class="a-label">当前密码 <span class="a-label__hint">确认是你本人操作</span></span>
              <input class="a-input" id="account-current-password" name="currentPassword" type="password" autocomplete="current-password" required>
            </label>
            <p class="a-error" data-username-error role="alert"></p>
            <button class="a-btn a-btn--primary" type="submit">${icon("user")}更新账号名</button>
          </form>
          <div class="account-divider" aria-hidden="true"></div>
          <h2>修改登录密码</h2>
          <p class="account-card__lead">当前账号：<strong data-account-name>${esc(state.user.username)}</strong>。修改后，下次登录请使用新密码；当前登录状态会保持。</p>
          <form class="password-form" id="password-form" novalidate>
            <label class="a-field" for="pw-current">
              <span class="a-label">当前密码</span>
              <input class="a-input" id="pw-current" name="currentPassword" type="password" autocomplete="current-password" required>
            </label>
            <label class="a-field" for="pw-new">
              <span class="a-label">新密码 <span class="a-label__hint">至少 8 位</span></span>
              <input class="a-input" id="pw-new" name="newPassword" type="password" autocomplete="new-password" minlength="8" required>
            </label>
            <label class="a-field" for="pw-confirm">
              <span class="a-label">再输一次新密码</span>
              <input class="a-input" id="pw-confirm" name="confirmPassword" type="password" autocomplete="new-password" minlength="8" required>
            </label>
            <p class="a-error" data-pw-error role="alert"></p>
            <button class="a-btn a-btn--primary" type="submit">${icon("lock")}更新密码</button>
          </form>
          <div class="account-divider" aria-hidden="true"></div>
          <h2>密保问题</h2>
          <p class="account-card__lead" data-security-status>正在读取密保设置…</p>
          <form class="password-form" id="security-form" novalidate>
            <label class="a-field" for="security-question">
              <span class="a-label">密保问题 <span class="a-label__hint">4–120 个字符，忘记密码时用来验证身份</span></span>
              <input class="a-input" id="security-question" name="question" type="text" autocomplete="off" maxlength="120" placeholder="例如：我的第一台机器人叫什么？" required>
            </label>
            <label class="a-field" for="security-answer">
              <span class="a-label">密保答案 <span class="a-label__hint">2–80 个字符，只有你知道；保存后会加密，不会显示</span></span>
              <input class="a-input" id="security-answer" name="answer" type="text" autocomplete="off" spellcheck="false" maxlength="80" placeholder="设置一个不容易忘、别人猜不到的答案" required>
            </label>
            <label class="a-field" for="security-current-password">
              <span class="a-label">当前密码 <span class="a-label__hint">确认是你本人操作</span></span>
              <input class="a-input" id="security-current-password" name="currentPassword" type="password" autocomplete="current-password" required>
            </label>
            <p class="a-error" data-security-error role="alert"></p>
            <div class="a-actions">
              <button class="a-btn a-btn--primary" type="submit">${icon("lock")}保存密保</button>
              <button class="a-btn a-btn--ghost" type="button" data-security-clear>清除密保</button>
            </div>
          </form>
        </section>
        <aside class="account-side">
          <h3>关于这个账号</h3>
          <p>只有站长可以登录后台。访客不用注册，也不能看到后台或留言。</p>
          <p>登录状态默认保持 7 天；在公共电脑上使用后，请点左下角的退出登录。</p>
          <p>上线前记得：改掉默认账号名、换成强密码、设置密保问题并启用 HTTPS。</p>
          <p>忘记密码时，在登录页点「忘记密码？用密保找回」，答对密保问题即可重设密码；重设后所有旧登录状态都会失效。</p>
          <p>演示账号只在首次启动时按 <code>ADMIN_USERNAME</code> / <code>ADMIN_PASSWORD</code> 创建一次；之后请以本页改过的账号名和密码为准，重启或更新代码不会把账号改回默认。</p>
        </aside>
      </div>`;
    const usernameForm = $("#username-form");
    const usernameError = $("[data-username-error]");
    usernameForm?.addEventListener("submit", async (event) => {
      event.preventDefault();
      usernameError.textContent = "";
      const input = $("#account-username");
      const passwordInput = $("#account-current-password");
      const nextUsername = input.value.trim();
      if (nextUsername === state.user.username) {
        usernameError.textContent = "新账号名和当前账号一样，没有需要保存的修改。";
        input.focus();
        return;
      }
      if (!/^[A-Za-z0-9._-]{3,32}$/.test(nextUsername)) {
        usernameError.textContent = "账号名需为 3–32 位字母、数字、点、下划线或短横线。";
        input.focus();
        return;
      }
      if (!passwordInput.value) {
        usernameError.textContent = "请输入当前密码确认。";
        passwordInput.focus();
        return;
      }
      const button = $("button[type=\"submit\"]", usernameForm);
      button.disabled = true;
      try {
        const data = await api("/api/auth/username", {
          method: "POST",
          body: { username: nextUsername, currentPassword: passwordInput.value },
        });
        state.user.username = data.user?.username || nextUsername;
        usernameForm.reset();
        input.value = state.user.username;
        $$("[data-account-name]").forEach((node) => {
          node.textContent = state.user.username;
        });
        $$(".admin-account__name").forEach((node) => {
          node.textContent = state.user.username;
        });
        const avatar = $(".admin-account__avatar");
        if (avatar) avatar.textContent = avatarChar(state.user.username);
        showToast("账号名已更新。下次请用新账号名登录。");
      } catch (error) {
        if (error?.status !== 401) {
          usernameError.textContent = error.message || "修改账号名失败，请稍后再试。";
          showToast(error.message || "修改账号名失败。", "error");
        }
      } finally {
        button.disabled = false;
      }
    });
    const form = $("#password-form");
    const errorBox = $("[data-pw-error]");
    form?.addEventListener("submit", async (event) => {
      event.preventDefault();
      errorBox.textContent = "";
      const current = $("#pw-current").value;
      const next = $("#pw-new").value;
      const confirm = $("#pw-confirm").value;
      if (!current) {
        errorBox.textContent = "请输入当前密码。";
        $("#pw-current").focus();
        return;
      }
      if (next.length < 8) {
        errorBox.textContent = "新密码至少 8 位。";
        $("#pw-new").focus();
        return;
      }
      if (next !== confirm) {
        errorBox.textContent = "两次输入的新密码不一致。";
        $("#pw-confirm").focus();
        return;
      }
      const button = $("button[type=\"submit\"]", form);
      button.disabled = true;
      try {
        await api("/api/auth/password", { method: "POST", body: { currentPassword: current, newPassword: next } });
        form.reset();
        showToast("密码已更新。下次请用新密码登录。");
      } catch (error) {
        if (error?.status !== 401) {
          errorBox.textContent = error.message || "修改失败，请稍后再试。";
          showToast(error.message || "修改失败。", "error");
        }
      } finally {
        button.disabled = false;
      }
    });

    // Security question: load current status, then allow set/update/clear.
    const securityForm = $("#security-form");
    const securityStatus = $("[data-security-status]");
    const securityError = $("[data-security-error]");
    const securityQuestion = $("#security-question");
    const securityAnswer = $("#security-answer");
    const securityCurrent = $("#security-current-password");
    const clearButton = $("[data-security-clear]");
    let securityConfigured = false;
    async function loadSecurityQuestion() {
      try {
        const data = await api("/api/admin/security-question");
        securityConfigured = Boolean(data.configured);
        securityQuestion.value = data.question || "";
        securityStatus.textContent = securityConfigured
          ? "已设置密保问题。忘记密码时，可以在登录页通过它重设密码；修改问题或答案需要输入当前密码。"
          : "还没有设置密保问题。设置后，万一忘记密码，可以在登录页自助重设密码。";
        clearButton.hidden = !securityConfigured;
      } catch (error) {
        if (error?.status !== 401) {
          securityStatus.textContent = "密保设置读取失败，请刷新页面后重试。";
        }
      }
    }
    void loadSecurityQuestion();
    securityForm?.addEventListener("submit", async (event) => {
      event.preventDefault();
      securityError.textContent = "";
      const question = securityQuestion.value.trim();
      const answer = securityAnswer.value.trim();
      const current = securityCurrent.value;
      if (!question || !answer) {
        securityError.textContent = "请同时填写密保问题和答案。";
        (question ? securityAnswer : securityQuestion).focus();
        return;
      }
      if (question.length < 4) {
        securityError.textContent = "密保问题至少 4 个字符。";
        securityQuestion.focus();
        return;
      }
      if (answer.length < 2) {
        securityError.textContent = "密保答案至少 2 个字符。";
        securityAnswer.focus();
        return;
      }
      if (!current) {
        securityError.textContent = "请输入当前密码确认。";
        securityCurrent.focus();
        return;
      }
      const button = $('button[type="submit"]', securityForm);
      button.disabled = true;
      try {
        const data = await api("/api/admin/security-question", {
          method: "PUT",
          body: { currentPassword: current, question, answer },
        });
        securityConfigured = Boolean(data.configured);
        securityQuestion.value = data.question || "";
        securityAnswer.value = "";
        securityCurrent.value = "";
        clearButton.hidden = !securityConfigured;
        securityStatus.textContent = securityConfigured
          ? "已设置密保问题。忘记密码时，可以在登录页通过它重设密码；修改问题或答案需要输入当前密码。"
          : "还没有设置密保问题。设置后，万一忘记密码，可以在登录页自助重设密码。";
        showToast(securityConfigured ? "密保问题已保存。" : "密保问题已清除。");
      } catch (error) {
        if (error?.status !== 401) {
          securityError.textContent = error.message || "保存失败，请稍后再试。";
          showToast(error.message || "保存失败。", "error");
        }
      } finally {
        button.disabled = false;
      }
    });
    clearButton?.addEventListener("click", async () => {
      securityError.textContent = "";
      const current = securityCurrent.value;
      if (!current) {
        securityError.textContent = "清除密保前，请先填写当前密码。";
        securityCurrent.focus();
        return;
      }
      const confirmed = await showConfirm({
        title: "清除密保问题？",
        message: "清除后，忘记密码时将无法通过密保自助找回。需要时可以在本页重新设置。",
        confirmText: "清除密保",
        danger: true,
      });
      if (!confirmed) return;
      clearButton.disabled = true;
      try {
        await api("/api/admin/security-question", {
          method: "PUT",
          body: { currentPassword: current, question: "", answer: "" },
        });
        securityConfigured = false;
        securityQuestion.value = "";
        securityAnswer.value = "";
        securityCurrent.value = "";
        clearButton.hidden = true;
        securityStatus.textContent = "还没有设置密保问题。设置后，万一忘记密码，可以在登录页自助重设密码。";
        showToast("密保问题已清除。");
      } catch (error) {
        if (error?.status !== 401) {
          securityError.textContent = error.message || "清除失败，请稍后再试。";
          showToast(error.message || "清除失败。", "error");
        }
      } finally {
        clearButton.disabled = false;
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * Boot
   * ------------------------------------------------------------------ */
  async function boot() {
    bindGlobalEvents();
    try {
      const data = await api("/api/auth/me", { skipUnauthorized: true });
      if (!data.user) {
        renderLogin();
        return;
      }
      state.user = data.user;
      if (!location.hash || location.hash === "#" || location.hash === "#/") {
        history.replaceState(null, "", "#/dashboard");
      }
      renderShell();
      await handleRoute(parseHash());
    } catch {
      renderLogin();
    }
  }

  void boot();
})();
