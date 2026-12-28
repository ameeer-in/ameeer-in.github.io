// Decide before the first paint, even if site storage is unavailable.
(() => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  let saved;
  try { saved = localStorage.getItem("theme"); } catch {}
  const root = document.documentElement;
  root.dataset.theme = ["dark", "light"].includes(saved) ? saved : system.matches ? "dark" : "light";
  root.classList.add("js");
})();
