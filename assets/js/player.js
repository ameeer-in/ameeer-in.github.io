(() => {
  const player = document.querySelector(".player");
  const frame = player.querySelector("iframe");
  if (frame) {
    // The native embed handles all playback. Its status only decorates the sleeve.
    const origin = new URL(frame.src).origin;
    window.addEventListener("message", event => {
      if (event.origin !== origin || event.source !== frame.contentWindow) return;
      const {type, payload} = event.data ?? {};
      if (type === "ready") {
        player.classList.remove("playing");
        frame.contentWindow.postMessage({command: "load_complete_ack"}, origin);
      } else if (type === "playback_started") {
        player.classList.add("playing");
      } else if (type === "playback_update") {
        player.classList.toggle("playing", payload?.isPaused === false && !payload.isBuffering);
      } else if (type === "error") {
        player.classList.remove("playing");
      }
    });
    return;
  }

  // Only the optional local preview includes an audio element.
  const audio = player.querySelector("audio");
  const play = player.querySelector(".discButton");
  const seek = player.querySelector("input");
  const [elapsed, total] = player.querySelectorAll("time");
  const clock = value => Math.floor(value / 60) + ":" + String(Math.floor(value % 60)).padStart(2, "0");
  function refresh(seconds) {
    elapsed.textContent = clock(seconds);
    seek.value = seconds;
    seek.setAttribute("aria-valuetext", clock(seconds));
  }
  function jump(value) {
    audio.currentTime = value;
    refresh(value);
  }
  player.querySelector(".transport button").addEventListener("click", () => jump(0));
  seek.addEventListener("input", () => jump(Number(seek.value)));
  refresh(0);
  function playback() {
    play.setAttribute("aria-label", audio.paused ? "Play" : "Pause");
    player.classList.toggle("playing", !audio.paused);
  }
  function fallback() {
    player.classList.remove("playing");
    player.querySelector(".feedback").textContent = "Couldn’t play the local audio file.";
  }
  audio.addEventListener("error", fallback);
  audio.addEventListener("loadedmetadata", () => {
    seek.max = Math.floor(audio.duration);
    total.textContent = clock(audio.duration);
  });
  audio.addEventListener("timeupdate", () => refresh(audio.currentTime));
  audio.addEventListener("play", playback);
  audio.addEventListener("pause", playback);
  audio.addEventListener("ended", () => jump(0));
  play.addEventListener("click", () => {
    if (audio.paused) audio.play().catch(e => { if (e.name !== "AbortError") fallback(); });
    else audio.pause();
  });
})();
