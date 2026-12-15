// Sets the theme before the first paint, so a dark-mode user never sees a white flash. It is a file, not an
// inline script, because the CSP allows scripts from the app's own origin only. Mirrors src/lib/theme.ts.
(function () {
  try {
    var stored = localStorage.getItem("cm.theme");
    var dark =
      stored === "dark" ||
      (stored !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    var lang = localStorage.getItem("cm.lang");
    if (lang === "pl" || lang === "en") document.documentElement.lang = lang;
  } catch {
    document.documentElement.dataset.theme = "light";
  }
})();
