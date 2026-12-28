// The rope stretches from a fixed anchor. Move the rider as a rigid figure.
(() => {
  const link = document.querySelector(".slinger");
  const arcade = document.querySelector("#arcade");
  const rider = link.querySelector(".web-rider");
  const lines = link.querySelectorAll(".web-line");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let x = 0, y = 0, scale, left, right, bottom, anchor;
  let drag, frame, suppressClick = false;

  function measure() {
    const box = link.getBoundingClientRect();
    scale = box.width / 100;
    // Clear the menu button on narrow phones. The web stays taut to this point.
    const top = window.innerWidth <= 730 ? 54 : 0;
    anchor = (top - box.top - window.scrollY) / scale;
    left = -box.left + 4;
    right = Math.max(1, document.documentElement.clientWidth - box.right - 2);
    bottom = Math.max(90, Math.min(320, innerHeight - box.bottom - 12));
  }

  function paint(dx, dy) {
    // Positions are in CSS pixels. The drawing's centre is (50,170) in SVG units.
    // Ease into the short side of the swing, so overshoot never sticks
    // to the edge of a phone or folds the web over its anchor.
    x = dx > 0 ? right * Math.tanh(dx / right) : Math.max(left, dx);
    const slack = 90 * scale;
    y = dy < 0 ? slack * Math.tanh(dy / slack) : Math.min(bottom, dy);
    const u = x / scale, v = y / scale;
    const angle = Math.atan2(-u, 170 + v - anchor) * .75;
    rider.setAttribute("transform", "translate(" + u + " " + v + ") rotate(" + angle * 180 / Math.PI + " 50 170)");
    const endX = 50 + u + 69 * Math.sin(angle);
    const endY = 170 + v - 69 * Math.cos(angle);
    for (const line of lines) line.setAttribute("d", "M50 " + anchor + "L" + endX + " " + endY);
  }

  function rest() {
    cancelAnimationFrame(frame);
    if (drag && link.hasPointerCapture(drag.id)) link.releasePointerCapture(drag.id);
    drag = null;
    x = y = 0;
    rider.removeAttribute("transform");
    for (const line of lines) line.setAttribute("d", "M50 " + anchor + "L50 101");
    link.classList.remove("moving", "ready");
  }

  // Closed-form damped spring. A slower sideways swing than vertical bounce
  // lets a diagonal pull trace an arc, even at irregular frame rates.
  function spring(vx, vy) {
    if (reduced.matches) return rest();
    const start = performance.now(), startX = x, startY = y;
    function tick(now) {
      const t = Math.max(0, (now - start) / 1000);
      if (t > 1.35) return rest();
      const decay = Math.exp(-5.5 * t);
      const offset = (position, velocity, frequency) => decay * (
        position * Math.cos(frequency * t) +
        (velocity + 5.5 * position) / frequency * Math.sin(frequency * t)
      );
      paint(offset(startX, vx, 12), offset(startY, vy, 17));
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  link.addEventListener("pointerdown", e => {
    if (e.button !== 0 || !e.isPrimary || drag) return;
    cancelAnimationFrame(frame);
    measure();
    suppressClick = false;
    const threshold = Math.max(40, Math.min(60, innerHeight * .06));
    drag = {id: e.pointerId, px: e.clientX, py: e.clientY, x, y, time: e.timeStamp, vx: 0, vy: 0, threshold};
    link.setPointerCapture(e.pointerId);
  });

  link.addEventListener("pointermove", e => {
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX - drag.px, dy = e.clientY - drag.py;
    if (!suppressClick && Math.hypot(dx, dy) < 6) return;
    suppressClick = true;
    link.classList.add("moving");
    link.classList.toggle("ready", dy >= drag.threshold && dy >= Math.abs(dx) / 2);
    const lastX = x, lastY = y;
    paint(drag.x + dx, drag.y + dy);
    const dt = Math.max(8, e.timeStamp - drag.time) / 1000;
    drag.vx = Math.max(-900, Math.min(900, (x - lastX) / dt));
    drag.vy = Math.max(-900, Math.min(900, (y - lastY) / dt));
    drag.time = e.timeStamp;
  });

  function release(e) {
    if (e.pointerId !== drag?.id) return;
    const {vx, vy, time} = drag;
    drag = null;
    const visit = e.type === "pointerup" && link.classList.contains("ready");
    link.classList.remove("ready");
    if (!suppressClick && !x && !y) return;
    const flick = e.type === "pointerup" && e.timeStamp - time < 65;
    spring(flick ? vx : 0, flick ? vy : 0);
    if (visit) {
      // A second pull should still scroll after a manual return to the top.
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      arcade.focus({preventScroll: true});
      arcade.querySelector(".console").scrollIntoView({
        behavior: reduced.matches ? "instant" : "smooth", block: "center"
      });
    }
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    link.addEventListener(type, release);
  }
  link.addEventListener("click", e => {
    if (suppressClick && e.detail !== 0) e.preventDefault();
  });
  link.addEventListener("keydown", e => {
    if (e.code === "Escape") rest();
    if (e.code !== "Space" || drag) return;
    e.preventDefault();
    if (e.repeat) return;
    measure();
    cancelAnimationFrame(frame);
    link.classList.add("moving");
    paint(-36, 100);
    spring(0, 0);
  });
  function resize() {
    measure();
    rest();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("blur", rest);
  reduced.addEventListener("change", e => { if (e.matches) rest(); });
})();
