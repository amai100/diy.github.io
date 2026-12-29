/* Localises the loading veil immediately (before the main module bundle runs).
   Kept as a classic external script so it works under the strict CSP. */
(function () {
  "use strict";
  try {
    var params = new URLSearchParams(window.location.search);
    var query = params.get("lang");
    var stored = null;
    try {
      if (query === "en" || query === "zh") {
        window.localStorage.setItem("workshop_lang", query);
      } else {
        stored = window.localStorage.getItem("workshop_lang");
      }
    } catch (error) {
      /* private mode */
    }
    var browser = ((Array.isArray(navigator.languages) && navigator.languages[0]) || navigator.language || "zh").toLowerCase();
    var lang = query === "en" || query === "zh" ? query : stored === "en" || stored === "zh" ? stored : browser.indexOf("zh") === 0 ? "zh" : "en";
    if (lang !== "en") return;
    var title = document.querySelector(".loader__title");
    var sub = document.querySelector(".loader__sub");
    var loader = document.getElementById("loader");
    if (title) title.textContent = "Lighting the workshop";
      if (sub) sub.textContent = "One moment…";
    if (loader) loader.setAttribute("aria-label", "Lighting the workshop");
    document.documentElement.lang = "en";
  } catch (error) {
    /* never block the loading veil */
  }
})();
