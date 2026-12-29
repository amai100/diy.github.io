(() => {
  "use strict";

  /* ------------------------------------------------------------------ *
   * First-visit language routing
   * Chinese browsers stay on the Chinese page; other browsers landing on a
   * language-neutral URL (e.g. a shared /articles/... link) are sent to the
   * /en/ version. A manual switch stores a preference and always wins.
   * ------------------------------------------------------------------ */
  const LANG_KEY = "workshop_lang";
  try {
    const queryLang = new URLSearchParams(window.location.search).get("lang");
    if (queryLang === "zh" || queryLang === "en") {
      window.localStorage.setItem(LANG_KEY, queryLang);
    }
    const savedLang = window.localStorage.getItem(LANG_KEY);
    const path = window.location.pathname;
    const isEnPath = path === "/en" || path.startsWith("/en/");
    const isNeutralPath = !isEnPath && (path === "/articles" || path === "/articles/" || path === "/contact" || path === "/contact/" || /^\/articles\/[^/]+\/?$/.test(path));
    const preferred = (Array.isArray(navigator.languages) && navigator.languages[0]) || navigator.language || "zh";
    const browserZh = String(preferred).toLowerCase().startsWith("zh");
    if (!savedLang && isNeutralPath && !browserZh) {
      window.location.replace(`/en${path}${window.location.search}${window.location.hash}`);
      return;
    }
  } catch {
    /* localStorage may be disabled; fall through to the server-selected page */
  }

  let page = { lang: "zh", type: "page" };
  try {
    const raw = document.getElementById("page-data")?.textContent || "{}";
    page = JSON.parse(raw);
  } catch {
    page = { lang: "zh", type: "page" };
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const lang = page.lang === "en" ? "en" : "zh";

  /* ------------------------------------------------------------------ *
   * Toast
   * ------------------------------------------------------------------ */
  let toastTimer = 0;
  function toast(message, ms = 2400) {
    const node = $("[data-toast]");
    if (!node || !message) return;
    node.textContent = message;
    node.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => node.classList.remove("is-visible"), ms);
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
      area.style.opacity = "0";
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
   * Mobile navigation + header state
   * ------------------------------------------------------------------ */
  const header = $("[data-site-header]");
  const navToggle = $("[data-nav-toggle]");
  const nav = $("#site-nav");

  function setNav(open) {
    if (!nav || !navToggle) return;
    nav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? (lang === "en" ? "Close navigation" : "合上导航") : lang === "en" ? "Open navigation" : "打开导航");
  }

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      setNav(!nav.classList.contains("is-open"));
    });
    nav.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("a")) setNav(false);
    });
    document.addEventListener("click", (event) => {
      if (!nav.classList.contains("is-open")) return;
      if (header && event.target instanceof Node && !header.contains(event.target)) setNav(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setNav(false);
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 880) setNav(false);
    });
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      ticking = false;
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 16);
      const bar = $("[data-reading-progress]");
      const body = $("[data-article-body]");
      if (bar && body) {
        const rect = body.getBoundingClientRect();
        const viewport = window.innerHeight || document.documentElement.clientHeight;
        const total = Math.max(1, rect.height - viewport * 0.35);
        const passed = Math.min(Math.max(-rect.top + viewport * 0.18, 0), total);
        bar.style.width = `${Math.round((passed / total) * 100)}%`;
      }
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ------------------------------------------------------------------ *
   * Lightbox for article images
   * ------------------------------------------------------------------ */
  const lightbox = $("[data-lightbox]");
  const lightboxImg = $("[data-lightbox-img]");
  const lightboxCaption = $("[data-lightbox-caption]");
  let lightboxTrigger = null;

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove("is-lightbox-open");
    if (lightboxTrigger && lightboxTrigger.isConnected) lightboxTrigger.focus({ preventScroll: true });
    lightboxTrigger = null;
  }

  function openLightbox(image) {
    if (!lightbox || !lightboxImg) return;
    lightboxTrigger = image;
    lightboxImg.src = image.currentSrc || image.src;
    lightboxImg.alt = image.alt || "";
    if (lightboxCaption) lightboxCaption.textContent = image.alt || "";
    lightbox.hidden = false;
    document.body.classList.add("is-lightbox-open");
    $(".lightbox__close", lightbox)?.focus({ preventScroll: true });
  }

  if (lightbox) {
    $$("[data-lightbox-close]", lightbox).forEach((node) => node.addEventListener("click", closeLightbox));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeLightbox();
    });
  }

  // Remember the visitor's manual choice when using the header language links.
  document.querySelectorAll(".lang-switch a[lang]").forEach((link) => {
    link.addEventListener("click", () => {
      try {
        window.localStorage.setItem(LANG_KEY, String(link.getAttribute("lang") || "").toLowerCase().startsWith("en") ? "en" : "zh");
      } catch {
        /* ignore */
      }
    });
  });

  $$("[data-article-body] img").forEach((image) => {
    image.setAttribute("tabindex", "0");
    image.setAttribute("role", "button");
    image.addEventListener("click", () => openLightbox(image));
    image.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openLightbox(image);
      }
    });
  });

  /* ------------------------------------------------------------------ *
   * Copy buttons
   * ------------------------------------------------------------------ */
  $$("[data-copy-link]").forEach((button) => {
    button.addEventListener("click", async () => {
      const original = button.textContent;
      const ok = await copyText(window.location.href.split("#")[0]);
      if (ok) {
        button.textContent = button.dataset.labelCopied || (lang === "en" ? "Link copied" : "链接已复制");
        toast(button.textContent);
        window.setTimeout(() => {
          button.textContent = original;
        }, 2200);
      } else {
        toast(lang === "en" ? "Copy failed — select the address bar manually." : "复制失败，可以手动复制地址栏链接。");
      }
    });
  });

  $$("[data-copy-email]").forEach((button) => {
    button.addEventListener("click", async () => {
      const email = button.dataset.email || "";
      const ok = await copyText(email);
      if (ok) {
        button.textContent = button.dataset.labelCopied || (lang === "en" ? "Email copied" : "邮箱已复制");
        toast(button.textContent);
        window.setTimeout(() => {
          button.textContent = lang === "en" ? "Copy email" : "复制邮箱";
        }, 2200);
      } else {
        toast(button.dataset.labelFailed || (lang === "en" ? "Copy failed." : "复制失败。"));
      }
    });
  });

  /* ------------------------------------------------------------------ *
   * Contact form
   * ------------------------------------------------------------------ */
  const form = $("#note-form");
  if (form) {
    const alertBox = $("[data-form-alert]", form);
    const nameInput = $("#note-name");
    const contactInput = $("#note-contact");
    const kindInput = $("#note-kind");
    const contentInput = $("#note-content");
    const consentInput = $("#note-consent");
    const hpInput = $("#company");
    const submitButton = $("[data-submit-button]", form);
    const submitLabel = $("[data-submit-label]", form);
    const countNode = $("[data-char-count]", form);
    const successBox = $("[data-note-success]");
    const card = $(".note-form-card");
    const errors = page.errors || {};
    const strings = page.strings || {};
    const minContent = Number(page.minContent || 5);
    const maxContent = Number(page.maxContent || 2000);

    function setCount() {
      if (countNode && contentInput) countNode.textContent = String(contentInput.value.length);
    }
    setCount();

    function clearError(field) {
      const node = $(`[data-error-for="${field}"]`, form);
      if (node) node.textContent = "";
      const input = { name: nameInput, contact: contactInput, kind: kindInput, content: contentInput, consent: consentInput }[field];
      if (input) input.removeAttribute("aria-invalid");
    }

    function setError(field, message) {
      const node = $(`[data-error-for="${field}"]`, form);
      if (node) node.textContent = message;
      const input = { name: nameInput, contact: contactInput, kind: kindInput, content: contentInput, consent: consentInput }[field];
      if (input) input.setAttribute("aria-invalid", "true");
    }

    function showAlert(message) {
      if (!alertBox) return;
      if (!message) {
        alertBox.hidden = true;
        alertBox.textContent = "";
        return;
      }
      alertBox.textContent = message;
      alertBox.hidden = false;
    }

    function validate() {
      const problems = [];
      ["name", "contact", "kind", "content", "consent"].forEach(clearError);
      showAlert("");
      const name = nameInput.value.trim();
      const contact = contactInput.value.trim();
      const kind = kindInput.value;
      const content = contentInput.value.trim();
      const kinds = Array.isArray(page.kindValues) ? page.kindValues : [];

      if (!name) problems.push(["name", errors.nameRequired || "Required"]);
      else if (name.length > 40) problems.push(["name", errors.nameTooLong || "Too long"]);
      if (contact.length > 120) problems.push(["contact", errors.contactTooLong || "Too long"]);
      if (!kind || (kinds.length && !kinds.includes(kind))) problems.push(["kind", errors.kindInvalid || "Choose one"]);
      if (!content) problems.push(["content", errors.contentShort || "Required"]);
      else if (content.length < minContent) problems.push(["content", errors.contentShort || "Too short"]);
      else if (content.length > maxContent) problems.push(["content", errors.contentLong || "Too long"]);
      if (!consentInput.checked) problems.push(["consent", errors.consentRequired || "Required"]);

      problems.forEach(([field, message]) => setError(field, message));
      if (problems.length) {
        const first = problems[0];
        showAlert(`${strings.errorTitle || "Error"} · ${first[1]}`);
        const field = first[0];
        const map = { name: nameInput, contact: contactInput, kind: kindInput, content: contentInput, consent: consentInput };
        map[field]?.focus({ preventScroll: false });
        return false;
      }
      return true;
    }

    [
      [nameInput, "name"],
      [contactInput, "contact"],
      [kindInput, "kind"],
      [contentInput, "content"],
      [consentInput, "consent"],
    ].forEach(([input, field]) => {
      input?.addEventListener("input", () => {
        clearError(field);
        if (field === "content") setCount();
      });
      input?.addEventListener("change", () => clearError(field));
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (submitButton?.disabled) return;
      if (!validate()) return;

      const originalLabel = submitLabel?.textContent || "";
      if (submitButton) submitButton.disabled = true;
      if (submitLabel) submitLabel.textContent = strings.submitting || "…";
      showAlert("");

      let source = page.source || window.location.pathname;
      try {
        if (document.referrer) {
          const ref = new URL(document.referrer);
          if (ref.origin === window.location.origin && /\/articles\//.test(ref.pathname)) source = ref.pathname;
        }
      } catch {
        /* ignore */
      }

      const payload = {
        name: nameInput.value.trim(),
        contact: contactInput.value.trim(),
        kind: kindInput.value,
        content: contentInput.value.trim(),
        consent: consentInput.checked,
        locale: lang,
        source,
        company: hpInput ? hpInput.value : "",
      };

      try {
        const response = await fetch("/api/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        });
        let data = null;
        try {
          data = await response.json();
        } catch {
          data = null;
        }
        if (!response.ok || !data?.ok) {
          const message = data?.error || strings.generic || "Error";
          showAlert(message);
          if (data?.field) setError(data.field, message);
          toast(message, 3200);
          return;
        }

        const refNode = $("[data-success-ref]", successBox);
        if (refNode) refNode.textContent = data.ref || "—";
        form.hidden = true;
        if (successBox) successBox.hidden = false;
        card?.scrollIntoView({ behavior: "smooth", block: "start" });
        $("[data-success-title]", successBox)?.focus({ preventScroll: true });
      } catch {
        const message = strings.generic || "Error";
        showAlert(message);
        toast(message, 3200);
      } finally {
        if (submitButton) submitButton.disabled = false;
        if (submitLabel) submitLabel.textContent = originalLabel;
      }
    });

    const againButton = $("[data-note-again]");
    if (againButton && successBox) {
      againButton.addEventListener("click", () => {
        form.reset();
        setCount();
        ["name", "contact", "kind", "content", "consent"].forEach(clearError);
        showAlert("");
        successBox.hidden = true;
        form.hidden = false;
        nameInput?.focus({ preventScroll: false });
      });
    }
  }

  /* ------------------------------------------------------------------ *
   * Nice-to-have: keyboard users can close the mobile nav with Escape.
   * ------------------------------------------------------------------ */
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && successBoxOpen()) {
      /* no-op: success remains visible until user acts */
    }
  });

  function successBoxOpen() {
    const box = $("[data-note-success]");
    return Boolean(box && !box.hidden);
  }

  /* ------------------------------------------------------------------ *
   * Code blocks: one-click copy at the top-right corner
   * ------------------------------------------------------------------ */
  const codeCopyIdleLabel = lang === "en" ? "Copy" : "复制";
  const codeCopyDoneLabel = lang === "en" ? "Copied" : "已复制";
  const codeCopyFailLabel = lang === "en" ? "Copy failed" : "复制失败";

  function syncCodeCopyLabels() {
    $$("[data-copy-code]").forEach((button) => {
      button.textContent = codeCopyIdleLabel;
      button.setAttribute("aria-label", lang === "en" ? "Copy code" : "复制代码");
      button.setAttribute("title", lang === "en" ? "Copy code" : "复制代码");
    });
  }

  syncCodeCopyLabels();

  document.addEventListener("click", async (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-copy-code]") : null;
    if (!button) return;
    const block = button.closest(".code-block");
    const code = block?.querySelector("pre code") || block?.querySelector("pre");
    if (!code) return;
    event.preventDefault();
    const text = code.innerText || code.textContent || "";
    const ok = await copyText(text);
    window.clearTimeout(button._codeCopyTimer);
    button.textContent = ok ? codeCopyDoneLabel : codeCopyFailLabel;
    button.classList.toggle("is-copied", ok);
    toast(ok ? (lang === "en" ? "Code copied." : "代码已复制。") : lang === "en" ? "Could not copy. Please select the code manually." : "复制失败，请手动选择代码复制。", 2000);
    button._codeCopyTimer = window.setTimeout(() => {
      button.textContent = codeCopyIdleLabel;
      button.classList.remove("is-copied");
    }, 1800);
  });
})();
