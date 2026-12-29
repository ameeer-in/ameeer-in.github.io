(() => {
  const root = document.documentElement;
  const theme = document.querySelector(".theme");
  const menu = document.querySelector(".mast button.menu");
  const nav = document.querySelector("#nav");
  const frames = document.querySelectorAll('iframe[src^="/assets/"]');

  function syncTheme() {
    const current = root.dataset.theme;
    theme.setAttribute("aria-label", "Switch to " + (current === "dark" ? "light" : "dark") + " mode");
    frames.forEach(frame => {
      frame.contentWindow?.postMessage({ type: "interactive-theme", theme: current }, location.origin);
    });
  }
  theme.hidden = menu.hidden = false;
  theme.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch {}
    syncTheme();
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", event => {
    try { if (localStorage.getItem("theme")) return; } catch {}
    root.dataset.theme = event.matches ? "dark" : "light";
    syncTheme();
  });
  window.addEventListener("message", event => {
    if (event.origin !== location.origin) return;
    if (event.data?.type === "arcade-in-view") {
      const game = document.querySelector("#arcade iframe");
      if (!game || event.source !== game.contentWindow) return;
      const bounds = game.getBoundingClientRect();
      if (bounds.top < 0 || bounds.bottom > innerHeight) {
        game.scrollIntoView({block: "center"});
      }
      return;
    }
    if (event.data?.type !== "interactive-resize") return;
    const height = event.data.height;
    if (!Number.isFinite(height) || height < 1 || height > 5000) return;
    frames.forEach(frame => {
      if (frame.classList.contains("interactive-frame") && frame.contentWindow === event.source) {
        frame.style.height = Math.ceil(height) + "px";
      }
    });
  });
  frames.forEach(frame => frame.addEventListener("load", syncTheme));
  syncTheme();

  function openMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("visible", open);
  }
  menu.addEventListener("click", event => {
    const open = !nav.classList.contains("visible");
    openMenu(open);
    if (open && !event.detail) nav.querySelector("a").focus();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && nav.classList.contains("visible")) {
      openMenu(false);
      menu.focus();
    }
  });
  document.addEventListener("click", e => {
    if (!menu.contains(e.target)) openMenu(false);
  });
  document.addEventListener("focusin", e => {
    if (!e.target.closest(".mast")) openMenu(false);
  });

  const shuffle = document.querySelector(".shuffle-notes");
  const notes = document.querySelector(".thoughts");
  if (shuffle && notes && notes.querySelectorAll("figure:not([data-pinned])").length > 1) {
    shuffle.hidden = false;
    shuffle.addEventListener("click", () => {
      const cards = Array.from(notes.querySelectorAll("figure:not([data-pinned])"));
      // Always bring a different note to the front, keeping the pin in place.
      for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * i);
        [cards[i], cards[j]] = [cards[j], cards[i]];
      }
      notes.append(...cards);
    });
  }

  const lists = document.querySelector(".collection");
  if (lists) {
    const choices = lists.querySelectorAll("nav a");
    function select() {
      const chosen = Array.from(choices).find(a => a.hash === location.hash) || choices[0];
      choices.forEach(choice => {
        choice.setAttribute("aria-current", String(choice === chosen));
        document.getElementById(choice.hash.slice(1)).hidden = choice !== chosen;
      });
      lists.classList.add("filtered");
    }
    choices.forEach(choice => choice.addEventListener("click", e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (choice.hash !== location.hash) history.pushState(null, "", choice.hash);
      select();
    }));
    window.addEventListener("hashchange", select);
    select();
  }
})();
