// Independent of drawing and wall-clock time, so the same timings work on
// a low-refresh phone or a high-refresh laptop. Units are pixels and seconds.
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function newRun() {
  return {
    t: 0, duration: 20, y: 84, score: 0, lives: 4, hurt: 0, reload: 0,
    shots: [], threats: [], sparks: [], boss: null,
    nextVolley: .35, volley: 0, nextHeart: 10, result: null,
  };
}

function launch(state, kind, x, y, speed, dy = 0) {
  state.threats.push({kind, x, y, speed, dy});
}

function enemies(state) {
  const {t, y} = state;
  if (t >= state.nextHeart) {
    launch(state, 'heart', 330, clamp(y, 34, 138), 102);
    state.nextHeart += 12;
  }
  if (t < state.duration) {
    if (t < state.nextVolley) return;
    const n = state.volley++;
    const fast = t > 10;
    const speed = fast ? 142 : 112;
    launch(state, n % 4 === 2 ? 'armor' : 'rocket', 330, y, speed);
    if (n > 2) {
      launch(state, 'rocket', 330, y + (y < 84 ? 39 : -39), speed);
      if (fast && n % 3 === 1) launch(state, 'rocket', 360, 36+(n*37 % 100), speed);
    }
    state.nextVolley = t + (fast ? .75 : 1.15);
    return;
  }
  const age = t - state.duration;
  if (!state.boss) {
    state.boss = {hp: 21, max: 21, flash: 0, next: 1.55, volley: 0};
  }
  const boss = state.boss;
  const angry = boss.hp <= 10;
  boss.x = Math.max(267, 350 - 86*age);
  boss.y = 88 + 40*Math.sin(age*1.25);
  if (age < boss.next) return;
  // Aimed rockets have a fixed heading. Sidestep after launch to evade.
  const armored = boss.volley++ % 2 === 0;
  const speed = angry ? 152 : 128;
  const dy = (y - boss.y) * speed / (boss.x - 22 - 43);
  launch(state, armored ? 'armor' : 'rocket', boss.x-22, boss.y, speed, dy);
  if (angry || !armored) {
    launch(state, 'rocket', boss.x-22, boss.y, speed, dy + (y < 84 ? 24 : -24));
  }
  boss.next = age + (angry ? 1.1 : 1.6);
}

function burst(state, x, y, color) {
  for (let i = 0; i < 7; i++) {
    state.sparks.push({x, y, color, vx: Math.cos(i)*45, vy: Math.sin(i)*45, life: .24});
  }
}

export function step(state, dt, direction, fire, targetY) {
  if (state.result) return;
  state.t += dt;
  const speed = dt * 120;
  const dy = targetY == null ? direction * speed : clamp(targetY - state.y, -speed, speed);
  state.y = clamp(state.y + dy, 26, 149);
  state.hurt = Math.max(0, state.hurt-dt);
  state.reload -= dt;
  if (fire && state.reload <= 0) {
    state.shots.push({x: 52, y: state.y + 2});
    state.reload = .165;
  }
  enemies(state);
  const {shots, threats, sparks, y, boss} = state;
  if (boss) boss.flash -= dt;
  for (let i = shots.length-1; i >= 0; i--) {
    const shot = shots[i];
    shot.x += dt * 273;
    const hit = threats.findIndex(item => item.kind === 'rocket'
      && Math.abs(item.x-shot.x) < 12 && Math.abs(item.y-shot.y) < 8);
    if (hit >= 0) {
      threats.splice(hit, 1);
      shots.splice(i, 1);
      burst(state, shot.x, shot.y, '#fffaf1');
      state.score += 25;
    } else if (boss && Math.abs(boss.x-shot.x) < 27 && Math.abs(boss.y-shot.y) < 17) {
      shots.splice(i, 1);
      burst(state, shot.x, shot.y, '#7ce7ff');
      state.score += 50;
      boss.flash = .09;
      if (--boss.hp === 0) {
        state.result = 'won';
        state.score += state.lives * 100;
        return;
      }
    } else if (shot.x > 324) {
      shots.splice(i, 1);
    }
  }
  for (let i = threats.length-1; i >= 0; i--) {
    const item = threats[i];
    item.x -= dt * item.speed;
    item.y += dt * item.dy;
    if (item.x < -12 || item.y < 10 || item.y > 166) {
      threats.splice(i, 1);
      continue;
    }
    if (Math.abs(item.x-43) > 12 || Math.abs(item.y-y) > 10) continue;
    threats.splice(i, 1);
    if (item.kind === 'heart') {
      state.lives = Math.min(4, state.lives+1);
      state.score += 100;
      burst(state, item.x, y, '#ffcb44');
    } else if (!state.hurt) {
      state.hurt = 1.35;
      burst(state, item.x, y, '#ed3245');
      if (--state.lives === 0) {
        state.result = 'lost';
        return;
      }
    }
  }
  for (let i = sparks.length-1; i >= 0; i--) {
    const p = sparks[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) sparks.splice(i, 1);
  }
}
