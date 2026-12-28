(() => {
  const enabled = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)");
  const root = document.documentElement;
  const native = "input, textarea, select, [contenteditable], :disabled, iframe, video, audio, canvas";
  const targets = "a[href], button, summary, [role=button]";
  let listeners;

  function setup() {
    listeners?.abort();
    if (!enabled.matches) return;
    listeners = new AbortController();
    const {signal} = listeners;
    const buddy = document.createElement("span");
    buddy.className = "web-buddy";
    buddy.hidden = true;
    buddy.setAttribute("aria-hidden", "true");
    buddy.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="#151421">
        <circle cx="16" cy="16" r="12.6" stroke="#fffaf3" stroke-width="3"/>
        <g fill="none" stroke="#da313a" stroke-width=".7">
          <path d="M16 3.5V28.5 M8 6Q15 10 16 16Q19 23 24 26 M24 6Q17 10 16 16Q13 23 8 26 M4 16H28"/>
          <path d="M5 11Q10 11 10 7Q14 10 16 7Q18 10 22 7Q22 11 27 11
            M5 21Q10 21 10 25Q14 22 16 25Q18 22 22 25Q22 21 27 21
            M7 13Q12 15 12 11Q14 13 16 11Q18 13 20 11Q20 15 25 13
            M7 19Q12 17 12 21Q14 19 16 21Q18 19 20 21Q20 17 25 19"/>
        </g>
        <g class="lenses" fill="#fff1dc" stroke="#ed3342" stroke-width="1.2">
          <ellipse cx="9.9" cy="16" rx="4.9" ry="8.2" transform="rotate(13 9.9 16)"/>
          <ellipse cx="22.1" cy="16" rx="4.9" ry="8.2" transform="rotate(-13 22.1 16)"/>
        </g>
        <g class="gleam" fill="#110f19">
          <ellipse cx="9.9" cy="16" rx="4.6" ry="8.8" transform="rotate(13 9.9 16)"/>
          <ellipse cx="22.1" cy="16" rx="4.6" ry="8.8" transform="rotate(-13 22.1 16)"/>
          <g fill="#fff" transform="rotate(24 16 16)">
            <ellipse cx="8.7" cy="15.6" rx="2.5" ry="4.4"/>
            <ellipse cx="11.5" cy="21.6" rx="1.6" ry="2.1"/>
            <ellipse cx="19.2" cy="10.6" rx="2.3" ry="4.1"/>
            <ellipse cx="23" cy="16.7" rx="1.9" ry="2.9"/>
          </g>
        </g>
        <g class="happy" fill="#fff5df" stroke="#ee3948" stroke-width=".8">
          <path d="M5.2 19Q9 7 14.7 17.8Q10 14.7 5.2 19Z"/>
          <path d="M17.3 17.8Q23 7 26.8 19Q22 14.7 17.3 17.8Z"/>
        </g>
        <circle cx="16" cy="16" r="12.6" stroke="#110f19" stroke-width="1.4" fill="none"/>
        <path class="spark" d="M25 1Q25.5 5 29.5 6Q25.5 7 25 11Q24 7 20.5 6Q24 5 25 1
          M6 18Q7 23 11.5 24Q7 25 6 30Q5 25 1 24Q5 23 6 18" fill="#ffd24a" stroke="#110f19" stroke-linejoin="round"/>
      </svg>`;
    document.body.append(buddy);
    root.classList.add("web-pointer");

    // Only move the companion when the pointer moves. No persistent animation loop.
    let target, reactionTimer;
    function hide() {
      clearTimeout(reactionTimer);
      delete buddy.dataset.reaction;
      target = null;
      buddy.hidden = true;
    }
    function follow(event) {
      if (event.pointerType !== "mouse" || (event.buttons === 1 && !buddy.classList.contains("excited"))) {
        hide();
        return;
      }
      if (event.target !== target) {
        target = event.target;
        buddy.hidden = !!target.closest(native);
        buddy.classList.toggle("excited", !!target.closest(targets));
      }
      if (!buddy.hidden) buddy.style.transform = `translate3d(${event.clientX}px,${event.clientY}px,0)`;
    }
    // Leave the hardware tip and the normal context menu intact.
    document.addEventListener("pointerdown", event => {
      if (event.button === 2) follow(event);
      if (event.pointerType !== "mouse" || buddy.hidden || (event.button !== 0 && event.button !== 2)) return;
      clearTimeout(reactionTimer);
      buddy.dataset.reaction = event.button === 2 ? "wink" : "smile";
      reactionTimer = setTimeout(() => delete buddy.dataset.reaction, event.button === 2 ? 500 : 300);
    }, {signal, passive: true});
    document.addEventListener("pointermove", follow, {signal});
    document.addEventListener("pointerover", follow, {signal});
    document.addEventListener("pointerup", follow, {signal});
    root.addEventListener("pointerleave", hide, {signal});
    document.addEventListener("dragstart", hide, {signal});
    document.addEventListener("keydown", hide, {signal});
    window.addEventListener("blur", hide, {signal});
    signal.addEventListener("abort", () => {
      clearTimeout(reactionTimer);
      buddy.remove();
      root.classList.remove("web-pointer");
    });
  }
  enabled.addEventListener("change", setup);
  setup();
})();
