// Gameplay uses seconds and a 320 × 160 world, independent of display size.
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const levels = [
  {name: 'Rooftops', boss: 'Mothball', hp: 21, duration: 20, goal: 0,
   objective: 'Survive the rooftops', hint: 'Web red missiles. Dodge stripes.'},
  {name: 'Star Chase', boss: 'Voltwing', hp: 28, duration: 24, goal: 5,
   objective: 'Collect 5 gold stars', hint: 'Fly through 5 gold stars.'},
  {name: 'Blackout', boss: 'Nightfang', hp: 36, duration: 26, goal: 42,
   objective: 'Web 42 red missiles', hint: 'Web 42 reds. Dodge stripes.'},
];

export function newRun(level = 0, score = 0) {
  const mission = levels[level];
  return {
    level, mission, t: 0, duration: mission.duration, progress: 0,
    entryScore: score, score, y: 84, lives: 4, hurt: 0, reload: 0,
    shots: [], threats: [], sparks: [], boss: null,
    nextVolley: .35, volley: 0, nextHeart: 10, nextStar: .6, stars: 0,
    result: null, missedGoal: false,
  };
}

// Only a cleared level banks its points. Retrying rebuilds one fresh level.
export function nextRun(previous) {
  if (previous?.result === 'lost') return newRun(previous.level, previous.entryScore);
  if (previous?.result === 'cleared') return newRun(previous.level + 1, previous.score);
  return newRun();
}

function launch(state, kind, x, y, speed, dy = 0) {
  state.threats.push({kind, x, y, speed, dy});
}

const starRoute = [53, 116, 74, 131, 38, 90, 49, 120];
function waves(state) {
  const {level, t, y} = state;
  if (level === 1 && t >= state.nextStar && state.stars < starRoute.length) {
    launch(state, 'star', 330, starRoute[state.stars++], 106);
    state.nextStar += 2.8;
  }
  if (t < state.nextVolley) return;
  const n = state.volley++;
  const fast = t > 10;
  const speed = (fast ? 142 : 112) + 14*level;
  const sign = y < 84 ? 1 : -1;
  if (level === 2) {
    // A red target to line up with, then a striped missile to dodge.
    launch(state, 'rocket', 330, y, speed);
    launch(state, 'rocket', 353, y + sign*39, speed);
    if (n % 2 === 0) launch(state, 'armor', 385, y, speed);
    if (fast && n % 3 === 2) launch(state, 'rocket', 345, 34+n*41%104, speed);
    state.nextVolley = t + (fast ? .66 : .82);
    return;
  }
  // Star Chase already asks players to leave safe lanes for stars.
  // Increase speed and frequency, keeping the familiar striped-shot rhythm.
  launch(state, n % 4 === 2 ? 'armor' : 'rocket', 330, y, speed);
  if (n > 2) {
    launch(state, 'rocket', 330, y + sign*39, speed);
    if (fast && n % 3 === 1) launch(state, 'rocket', 360, 36+n*37%100, speed);
  }
  state.nextVolley = t + (fast ? .75 : 1.15) - level*.1;
}

function bossFight(state) {
  const {level, mission, t, y} = state;
  const age = t - state.duration;
  if (!state.boss) {
    if (state.progress < mission.goal) {
      state.missedGoal = true;
      state.result = 'lost';
      return;
    }
    state.boss = {hp: mission.hp, max: mission.hp, flash: 0, next: 1.55,
      volley: 0, beamAt: 2.2, beamY: 0, beam: null};
  }
  const boss = state.boss;
  const angry = boss.hp <= boss.max / 2;
  boss.x = Math.max(267, 350 - 86*age);
  if (level === 0) {
    boss.y = 88 + 40*Math.sin(age*1.25);
  } else if (level === 1) {
    boss.y = 88 + 43*Math.sin(age*1.48);
    boss.x -= 24*Math.max(0, Math.sin(age*2));
  } else {
    boss.y = 88 + 39*Math.sin(age*1.8) + 9*Math.sin(age*3.6);
    // Lock the beam before firing. It never tracks a player who dodges.
    if (!boss.beam && age >= boss.beamAt) {
      boss.beam = 'warning';
      boss.beamY = y;
      boss.beamAt = age + (angry ? .7 : .95);
    } else if (boss.beam === 'warning' && age >= boss.beamAt) {
      boss.beam = 'live';
      boss.beamAt = age + .38;
    } else if (boss.beam === 'live' && age >= boss.beamAt) {
      boss.beam = null;
      boss.beamAt = age + (angry ? 1.2 : 1.7);
    }
  }
  if (age < boss.next) return;
  const n = boss.volley++;
  const speed = (angry ? 152 : 128) + 22*level;
  const x = boss.x - 22;
  const dy = (y - boss.y) * speed / (x - 43);
  const shoot = (kind, offset) => launch(state, kind, x, boss.y, speed, dy + offset);
  if (level === 0) {
    shoot(n % 2 ? 'rocket' : 'armor', 0);
    if (angry || n % 2) shoot('rocket', y < 84 ? 24 : -24);
    boss.next = age + (angry ? 1.1 : 1.6);
  } else if (level === 1) {
    // Voltwing mixes a split volley with a straight, armoured shot.
    if (n % 2) shoot('armor', 0);
    else {
      shoot('rocket', -26);
      shoot('rocket', 26);
      if (angry) shoot('rocket', 0);
    }
    boss.next = age + (angry ? .82 : 1.12);
  } else {
    shoot(n % 3 ? 'armor' : 'rocket', 0);
    shoot('rocket', n % 2 ? -35 : 35);
    if (angry || n % 3 === 0) shoot('rocket', n % 2 ? 35 : -35);
    boss.next = age + (angry ? .8 : 1.05);
  }
}

function burst(state, x, y, color) {
  for (let i = 0; i < 7; i++) {
    state.sparks.push({x, y, color, vx: Math.cos(i)*45, vy: Math.sin(i)*45, life: .24});
  }
}

function damage(state) {
  if (state.hurt > 0) return;
  state.hurt = state.level === 2 ? 1 : 1.35;
  burst(state, 43, state.y, '#ed3245');
  if (--state.lives === 0) state.result = 'lost';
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
  if (state.t >= state.nextHeart) {
    launch(state, 'heart', 330, clamp(state.y, 34, 138), 102);
    state.nextHeart += state.level === 2 ? 17 : 12;
  }
  if (state.t < state.duration) waves(state);
  else bossFight(state);
  if (state.result) return;
  const {shots, threats, sparks, y, boss} = state;
  if (boss) {
    boss.flash -= dt;
    if (boss.beam === 'live' && Math.abs(boss.beamY - y) < 12) damage(state);
    if (state.result) return;
  }
  for (let i = shots.length-1; i >= 0; i--) {
    const shot = shots[i];
    shot.x += dt * 273;
    const hit = threats.findIndex(item => item.kind === 'rocket'
      && Math.abs(item.x-shot.x) < 12 && Math.abs(item.y-shot.y) < 8);
    if (hit >= 0) {
      threats.splice(hit, 1);
      shots.splice(i, 1);
      burst(state, shot.x, shot.y, '#fffaf1');
      if (state.level === 2 && !boss) state.progress++;
      state.score += 25;
    } else if (boss && Math.abs(boss.x-shot.x) < 27 && Math.abs(boss.y-shot.y) < 17) {
      shots.splice(i, 1);
      burst(state, shot.x, shot.y, '#7ce7ff');
      state.score += 50;
      boss.flash = .09;
      if (--boss.hp === 0) {
        state.result = state.level === levels.length - 1 ? 'won' : 'cleared';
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
    if (Math.abs(item.x-43) > 12 || Math.abs(item.y-y) > (item.kind === 'star' ? 14 : 10)) continue;
    threats.splice(i, 1);
    if (item.kind === 'heart' || item.kind === 'star') {
      if (item.kind === 'heart') state.lives = Math.min(4, state.lives+1);
      else state.progress++;
      state.score += 100;
      burst(state, item.x, y, '#ffcb44');
    } else {
      damage(state);
      if (state.result) return;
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
