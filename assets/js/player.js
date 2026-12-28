(() => {
  const player = document.querySelector(".player");
  const audio = player.querySelector("audio");
  const external = player.querySelector("a.discButton");
  const play = player.querySelector("button.discButton");
  const link = player.querySelector(".listen");
  const seek = player.querySelector("input");
  const [elapsed, total] = player.querySelectorAll("time");
  const clock = value => Math.floor(value / 60) + ":" + String(Math.floor(value % 60)).padStart(2, "0");
  const url = new URL(link.href);
  function refresh(seconds) {
    elapsed.textContent = clock(seconds);
    seek.value = seconds;
    seek.setAttribute("aria-valuetext", clock(seconds));
    url.searchParams.set("t", Math.floor(seconds) + "s");
    link.href = external.href = url.href;
    external.title = "Play on YouTube at " + clock(seconds);
  }
  // The supplied embed stays inert until a listener chooses Spotify.
  const spotify = player.querySelector("#spotify");
  const toggle = player.querySelector(".providers button");
  const record = player.querySelector("#record");
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    const opening = spotify.hidden;
    if (opening) {
      audio?.pause();
      const template = player.querySelector("#spotify-template");
      spotify.append(template.content.cloneNode(true));
    } else {
      spotify.replaceChildren();
    }
    spotify.hidden = !opening;
    record.hidden = opening;
    if (opening) spotify.scrollIntoView({block: "nearest"});
    toggle.setAttribute("aria-expanded", String(opening));
    toggle.textContent = opening ? "Close Spotify" : "Spotify player";
  });

  let local = Boolean(audio);
  function jump(value) {
    if (local) audio.currentTime = value;
    refresh(value);
  }
  player.querySelector(".transport").hidden = false;
  player.querySelector(".transport button").addEventListener("click", () => jump(0));
  seek.addEventListener("input", () => jump(Number(seek.value)));
  refresh(0);
  if (!local) return;
  external.hidden = true;
  play.hidden = false;
  seek.setAttribute("aria-label", "Seek in Am I Dreaming");
  function playback() {
    play.setAttribute("aria-label", audio.paused ? "Play" : "Pause");
    player.classList.toggle("playing", !audio.paused);
  }
  function fallback() {
    local = false;
    play.hidden = true;
    external.hidden = false;
    player.classList.remove("playing");
    player.querySelector(".feedback").textContent = "Audio unavailable. Play on YouTube instead.";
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
