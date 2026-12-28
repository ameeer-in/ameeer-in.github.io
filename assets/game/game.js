import { city, poster, playfield, victory } from './art.js';
import { newRun, step } from './run.js';

const find = selector => document.querySelector(selector);
const canvas = find('canvas');
const ctx = canvas.getContext('2d', {alpha: false});
ctx.imageSmoothingEnabled = false;
const start = find('#start');
const pause = find('#pause');
const sound = find('#sound');
const title = find('#message strong');
const detail = find('#message span');
const points = find('#points');
const lives = find('#lives');
const wave = find('#wave');
const hud = find('.hud');
const controls = [...document.querySelectorAll('[data-action]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const input = new Map();
let state, night, background, request, previous, audio, best = 0, tap = false;
let mode = 'intro', celebration = 0, muted = false, drag = null;

try {
  best = Number(localStorage.getItem('web-rush-best')) || 0;
} catch {}

function armSound() {
  if (muted || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch { /* Web Audio may be blocked inside a frame. */ }
}

// A short rising arcade chirp, created only after a gesture.
function cheer() {
  if (muted || !audio || audio.state !== 'running') return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(330, now);
  osc.frequency.exponentialRampToValueAtTime(1100, now+.17);
  osc.frequency.setValueAtTime(790, now+.18);
  osc.frequency.exponentialRampToValueAtTime(1480, now+.35);
  gain.gain.setValueAtTime(.001, now);
  gain.gain.linearRampToValueAtTime(.12, now+.03);
  gain.gain.exponentialRampToValueAtTime(.001, now+.48);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(now+.5);
}

function text(node, value) {
  if (node.textContent !== value) node.textContent = value;
}

function draw() {
  background(ctx, reduced.matches ? 0 : state?.t || 0);
  if (mode === 'intro') {
    poster(ctx, night);
    return;
  }
  playfield(ctx, state, night, reduced.matches);
  if (mode === 'playing') {
    text(lives, state.lives + ' lives');
    text(points, String(state.score).padStart(5, '0'));
    text(wave, state.boss ? 'Mothball' : state.t < 10 ? 'Dodge the stripes' : 'Rooftop rush');
  } else {
    ctx.fillStyle = '#101428c9';
    ctx.fillRect(0, 0, 320, 160);
    if (mode === 'won' && !reduced.matches && celebration < 3) victory(ctx, celebration);
  }
}

function theme(value) {
  document.documentElement.dataset.theme = value;
  night = value === 'dark';
  background = city(night);
  draw();
}
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== parent) return;
  const data = event.data;
  if (data?.type === 'interactive-theme' && ['light','dark'].includes(data.theme)) theme(data.theme);
});
theme(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

function clearInput() {
  input.clear();
  drag = null;
  tap = false;
  highlight();
}
function stop(reason) {
  if (mode !== 'playing') return;
  mode = reason;
  clearInput();
  cancelAnimationFrame(request);
  hud.hidden = true;
  pause.disabled = true;
  document.body.classList.remove('playing');
  start.hidden = false;
  if (reason === 'paused') {
    title.textContent = 'Paused';
    detail.textContent = 'Dodge stripes. Web the rest.';
    start.textContent = 'Resume';
  } else {
    if (state.score > best) {
      best = state.score;
      try { localStorage.setItem('web-rush-best', best); } catch {}
    }
    title.textContent = reason === 'won' ? 'City saved!' : 'Out of webs!';
    detail.textContent = 'Score ' + state.score + ' · Best ' + best;
    start.textContent = 'Try again';
    if (reason === 'won') {
      cheer();
      celebration = 0;
      if (!reduced.matches) request = requestAnimationFrame(tick);
    }
  }
  if (document.hasFocus()) start.focus({preventScroll: true});
  draw();
}
function play() {
  if (mode === 'playing') return;
  armSound();
  if (window.parent !== window) {
    window.parent.postMessage({type: 'arcade-started'}, location.origin);
  }
  cancelAnimationFrame(request);
  if (mode !== 'paused') state = newRun();
  mode = 'playing';
  title.textContent = detail.textContent = '';
  start.hidden = true;
  pause.disabled = false;
  hud.hidden = false;
  document.body.classList.add('playing');
  canvas.focus({preventScroll: true});
  draw();
  previous = performance.now();
  request = requestAnimationFrame(tick);
}

function held(action) {
  for (const value of input.values()) if (value === action) return true;
  return false;
}

function tick(now) {
  const elapsed = Math.max(0, Math.min((now-previous)/1000, .08));
  previous = now;
  if (mode === 'won') {
    celebration += elapsed;
    draw();
    if (celebration < 3 && !reduced.matches) request = requestAnimationFrame(tick);
    return;
  }
  if (mode !== 'playing') return;
  const direction = held('down') - held('up');
  const firing = held('fire') || tap || Boolean(drag);
  // Substep slow frames so bullets can't skip over moving targets.
  for (let left = elapsed; left > 0; left -= 1/60) {
    step(state, Math.min(left, 1/60), direction, firing, drag?.y);
  }
  if (elapsed > 0) tap = false;
  if (state.result) return stop(state.result);
  draw();
  request = requestAnimationFrame(tick);
}

start.addEventListener('click', play);
pause.addEventListener('click', () => stop('paused'));
sound.addEventListener('click', () => {
  muted = !muted;
  sound.classList.toggle('mute', muted);
  sound.title = muted ? 'Enable sound' : 'Mute sound';
  sound.setAttribute('aria-label', sound.title);
  if (!muted) armSound();
  if (mode === 'playing') canvas.focus({preventScroll: true});
});
window.addEventListener('blur', () => stop('paused'));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop('paused');
});
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) stop('paused');
}).observe(canvas);

function highlight() {
  for (const control of controls) {
    control.classList.toggle('active', held(control.dataset.action));
  }
}

const keys = {ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'fire'};
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.code === 'KeyP' || event.code === 'Escape') {
    if (event.repeat) return;
    if (mode === 'playing') stop('paused');
    else if (mode === 'paused' && event.code === 'KeyP') play();
    return;
  }
  const action = keys[event.code];
  if (!action || mode !== 'playing' || (event.code === 'Space' && event.target.matches?.('button'))) return;
  event.preventDefault();
  if (event.repeat) return;
  input.set(event.code, action);
  if (action === 'fire') tap = true;
  highlight();
});
window.addEventListener('keyup', event => {
  if (input.delete(event.code)) highlight();
});

for (const control of controls) {
  control.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    play();
    control.setPointerCapture(event.pointerId);
    input.set(event.pointerId, control.dataset.action);
    if (control.dataset.action === 'fire') tap = true;
    highlight();
  });
  control.addEventListener('lostpointercapture', event => {
    input.delete(event.pointerId);
    highlight();
  });
  control.addEventListener('contextmenu', event => event.preventDefault());
  control.addEventListener('click', event => {
    if (event.detail !== 0) return;
    play();
    if (control.dataset.action === 'fire') tap = true;
    else state.y = Math.min(149, Math.max(26, state.y+(control.dataset.action === 'up' ? -15 : 15)));
  });
}

function aim(event) {
  const bounds = canvas.getBoundingClientRect();
  drag = {id: event.pointerId, y: (event.clientY - bounds.top)*160/bounds.height};
}
canvas.addEventListener('pointerdown', event => {
  if (mode !== 'playing' || event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  aim(event);
  tap = true;
});
canvas.addEventListener('pointermove', event => {
  if (drag?.id === event.pointerId) aim(event);
});
canvas.addEventListener('lostpointercapture', event => {
  if (drag?.id === event.pointerId) drag = null;
});
