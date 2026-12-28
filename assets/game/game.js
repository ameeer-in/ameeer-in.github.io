import { city, poster, playfield, victory } from './art.js';
import { levels, nextRun, step } from './run.js';

const find = selector => document.querySelector(selector);
const canvas = find('canvas');
const ctx = canvas.getContext('2d', {alpha: false});
ctx.imageSmoothingEnabled = false;
const start = find('#start');
const reset = find('#reset');
const pause = find('#pause');
const sound = find('#sound');
const title = find('#message strong');
const detail = find('#score');
const tip = find('#tip');
const level = find('#level');
const name = find('#name');
const pad = find('.pad');
const points = find('#points');
const lives = find('#lives');
const wave = find('#wave');
const hud = find('.hud');
const controls = [...document.querySelectorAll('[data-action]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const input = new Map();
let state, night, background, scenery, request, previous, audio, best = 0, tap = false;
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
  const stage = state?.level ?? 0;
  if (scenery !== stage) {
    // Keep only the active skyline. A retry reuses its existing layers.
    scenery = stage;
    background = city(night, stage);
  }
  background(ctx, reduced.matches ? 0 : state?.t || 0);
  if (mode === 'intro') {
    poster(ctx, night);
    return;
  }
  playfield(ctx, state, night, reduced.matches);
  if (mode === 'playing') {
    text(lives, state.lives + ' lives');
    text(points, String(state.score).padStart(5, '0'));
    const {mission, boss, progress} = state;
    if (boss) {
      text(wave, boss.beam ? 'Dodge the beam!' : mission.boss);
    } else if (mission.goal) {
      const target = state.level === 1 ? 'Stars' : 'Reds';
      const goal = progress >= mission.goal ? 'Goal met' : target + ' ' + progress + '/' + mission.goal;
      text(wave, goal + ' · ' + Math.ceil(state.duration-state.t) + 's');
    } else {
      text(wave, 'Survive ' + Math.ceil(state.duration-state.t) + 's');
    }
  } else {
    ctx.fillStyle = '#101428c9';
    ctx.fillRect(0, 0, 320, 160);
    if (mode === 'won' && !reduced.matches && celebration < 3) victory(ctx, celebration);
  }
}

function theme(value) {
  document.documentElement.dataset.theme = value;
  if (night === (value === 'dark')) return;
  night = value === 'dark';
  scenery = undefined;
  draw();
}
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== parent) return;
  const data = event.data;
  if (data?.type === 'interactive-theme' && ['light','dark'].includes(data.theme)) theme(data.theme);
});
theme(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

function setPlaying(playing) {
  input.clear();
  drag = null;
  tap = false;
  start.hidden = playing;
  hud.hidden = !playing;
  pause.disabled = !playing;
  for (const control of controls) control.disabled = !playing;
  const canReset = mode === 'lost' && state.level > 0;
  pause.hidden = sound.hidden = canReset;
  reset.hidden = !canReset;
  document.body.classList.remove('intro');
  document.body.classList.toggle('playing', playing);
  highlight();
}
function stop(reason) {
  if (mode !== 'playing') return;
  mode = reason;
  setPlaying(false);
  cancelAnimationFrame(request);
  if (reason === 'paused') {
    title.textContent = 'Paused';
    detail.textContent = state.boss ? 'Defeat ' + state.mission.boss : state.mission.hint;
    start.textContent = 'Resume';
  } else {
    if (state.score > best) {
      best = state.score;
      try { localStorage.setItem('web-rush-best', best); } catch {}
    }
    title.textContent = reason === 'won' ? 'City saved!' : reason === 'cleared'
      ? state.mission.boss + ' defeated!' : state.missedGoal ? 'Goal missed!' : 'Game over';
    detail.textContent = 'Score ' + state.score + ' · Best ' + best;
    if (reason === 'cleared') {
      tip.textContent = 'Next · ' + levels[state.level+1].objective;
      start.textContent = 'Next level';
    } else {
      start.textContent = reason === 'lost' && state.level > 0 ? 'Retry level' : 'Play again';
      if (reason === 'lost') {
        tip.textContent = state.boss ? 'Aim ahead of ' + state.mission.boss + '.' : state.mission.hint;
      }
    }
    if (reason === 'won') {
      cheer();
      celebration = 0;
      if (!reduced.matches) request = requestAnimationFrame(tick);
    }
  }
  if (document.hasFocus()) start.focus({preventScroll: true});
  draw();
}
function keepGameInView() {
  if (window.parent !== window) {
    window.parent.postMessage({type: 'arcade-in-view'}, location.origin);
  }
}
function play(fromBeginning = false) {
  if (mode === 'playing') return;
  armSound();
  keepGameInView();
  cancelAnimationFrame(request);
  if (mode !== 'paused') state = nextRun(fromBeginning ? null : state);
  mode = 'playing';
  title.textContent = detail.textContent = tip.textContent = '';
  level.textContent = 'LV ' + (state.level + 1) + '/' + levels.length;
  name.textContent = state.mission.name;
  setPlaying(true);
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

// Only the menu can start a new run. Thumb controls never change game mode.
start.addEventListener('click', () => play());
reset.addEventListener('click', () => play(true));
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
// Switching from a bottom deck to side grips moves both thumb targets.
matchMedia('(min-aspect-ratio: 2/1)').addEventListener('change', () => {
  if (mode === 'playing') stop('paused');
  if (mode === 'paused' && document.hasFocus()) keepGameInView();
});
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
  // The menu takes focus on game over. Space must never activate its buttons.
  if (mode !== 'playing' && mode !== 'intro' && event.code === 'Space') {
    event.preventDefault();
    return;
  }
  if (event.key === 'Enter' && event.repeat) {
    event.preventDefault();
    return;
  }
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
  if (event.code === 'Space' && mode !== 'playing' && mode !== 'intro') event.preventDefault();
  if (input.delete(event.code)) highlight();
});

for (const control of controls) {
  control.addEventListener('pointerdown', event => {
    if (mode !== 'playing' || event.button !== 0) return;
    event.preventDefault();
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
    if (mode !== 'playing' || event.detail !== 0) return;
    if (control.dataset.action === 'fire') tap = true;
    else state.y = Math.min(149, Math.max(26, state.y+(control.dataset.action === 'up' ? -15 : 15)));
  });
}

// Slide the moving thumb between arrows while the other thumb holds Web.
pad.addEventListener('pointermove', event => {
  if (!input.has(event.pointerId)) return;
  const up = pad.firstElementChild.getBoundingClientRect();
  const down = pad.children[1].getBoundingClientRect();
  const offset = down.top > up.bottom
    ? event.clientY - (up.bottom + down.top)/2
    : event.clientX - (up.right + down.left)/2;
  if (Math.abs(offset) < 4) return;
  const direction = offset < 0 ? 'up' : 'down';
  if (input.get(event.pointerId) !== direction) {
    input.set(event.pointerId, direction);
    highlight();
  }
});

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
