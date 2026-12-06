/* Classic (non-module) script loaded in <head> so the saved theme applies before first paint. */
(function () {
  try {
    var mode = localStorage.getItem("theme");
    if (mode === "light" || mode === "dark") document.documentElement.dataset.theme = mode;
  } catch (e) { /* storage blocked: stay on "auto" */ }
})();
