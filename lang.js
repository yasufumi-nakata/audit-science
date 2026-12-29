// Runs in <head> before the page is drawn, so a saved choice shows without a flash.
// Text is in the page twice, in lang="en" and lang="ja" elements, and paper.css hides one of them.
// Options, titles and attributes cannot hold both, so their Japanese sits in data-ja attributes.
(() => {
  const root = document.documentElement;
  const key = "paper-audit-lang";
  const attributes = ["href", "placeholder", "aria-label"];
  const known = value => value === "ja" || value === "en" ? value : null;
  let saved = null;
  try { saved = localStorage.getItem(key); } catch { /* Storage can be blocked. */ }
  root.lang = known(new URLSearchParams(location.search).get("lang")) ?? known(saved) ?? "en";

  function swap() {
    const ja = root.lang === "ja";
    for (const el of document.querySelectorAll("[data-ja]")) {
      el.dataset.en ??= el.textContent;
      el.textContent = ja ? el.dataset.ja : el.dataset.en;
    }
    for (const name of attributes) {
      for (const el of document.querySelectorAll(`[data-ja-${name}]`)) {
        if (!el.hasAttribute(`data-en-${name}`)) el.setAttribute(`data-en-${name}`, el.getAttribute(name));
        el.setAttribute(name, el.getAttribute(`data-${ja ? "ja" : "en"}-${name}`));
      }
    }
    const button = document.getElementById("lang");
    button.textContent = ja ? "English" : "日本語";
    button.setAttribute("aria-label", ja ? "Show this site in English" : "日本語で表示");
    button.hidden = false;
  }

  document.addEventListener("DOMContentLoaded", () => {
    swap();
    document.getElementById("lang").addEventListener("click", () => {
      root.lang = root.lang === "ja" ? "en" : "ja";
      try { localStorage.setItem(key, root.lang); } catch { /* The choice lasts for this page. */ }
      const url = new URL(location.href);
      if (url.searchParams.has("lang")) {
        url.searchParams.set("lang", root.lang);
        history.replaceState(null, "", url);
      }
      swap();
      document.dispatchEvent(new Event("paper-audit-lang"));
    });
  });
})();
