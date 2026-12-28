// Optional gameplay checks. Inputs go through the same step as the browser.
import assert from 'node:assert/strict';
import {levels, newRun, nextRun, step} from '../assets/game/run.js';

// A player sweeping the screen, collecting stars and leading each boss by
// roughly the flight time of a web. Reassess aim only every 150 ms.
function steer(run) {
  const {level, t, threats, y, boss} = run;
  if (boss?.beam && Math.abs(boss.beamY - y) < 22) {
    return boss.beamY + (boss.beamY > 84 ? -40 : 40);
  }
  const danger = threats.some(item => {
    if (item.kind !== 'armor' && item.kind !== 'rocket') return false;
    const time = (item.x - 43) / item.speed;
    return item.x > 31 && time < .25 && Math.abs(y - item.y - item.dy*time) < 16;
  });
  if (danger) return y + (y > 84 ? -36 : 36);
  if (boss) {
    const a = t - run.duration + .66;
    if (level === 2) return 88 + 39*Math.sin(a*1.8) + 9*Math.sin(a*3.6);
    if (level === 1) return 88 + 43*Math.sin(a*1.48);
    return 88 + 40*Math.sin(a*1.25);
  }
  const star = threats.find(item => item.kind === 'star' && item.x < 175);
  if (star) return star.y;
  return 82 + 48*Math.sin(t * (level === 2 ? 1.2 : 1.5));
}

for (const fps of [30, 60, 120]) {
  let run = newRun();
  for (let i = 0; i < levels.length; i++) {
    assert.equal(run.level, i);
    // Neither standing still nor holding fire alone can clear a level.
    for (const fire of [false, true]) {
      const idle = newRun(i, run.entryScore);
      while (!idle.result && idle.t < 65) step(idle, 1/fps, 0, fire);
      assert.equal(idle.result, 'lost');
      assert.deepEqual(nextRun(idle), newRun(i, run.entryScore));
    }

    let target, nextInput = 0;
    while (!run.result && run.t < 90) {
      if (run.t >= nextInput) {
        nextInput = run.t + .15;
        target = steer(run);
      }
      step(run, 1/fps, 0, true, target);
      assert(run.y >= 26 && run.y <= 149);
      assert(run.threats.length < 32 && run.shots.length < 10 && run.sparks.length < 100);
    }
    assert.equal(run.result, i === 2 ? 'won' : 'cleared');
    assert(run.progress >= run.mission.goal);
    assert.equal(run.boss.hp, 0);
    assert(run.lives > 0 && run.score > run.entryScore);
    console.log(fps + ' fps, ' + run.mission.name + ' - ' + run.result + ' in ' + run.t.toFixed(1) + 's');
    const next = nextRun(run);
    assert.equal(next.score, i === 2 ? 0 : run.score);
    assert.equal(next.entryScore, next.score);
    run = next;
  }
  assert.deepEqual(run, newRun());
}

// Surviving without meeting a goal fails, with only previously banked points.
for (const level of [1, 2]) {
  const run = newRun(level, 1600);
  run.progress = run.mission.goal - 1;
  run.score += 250;
  run.t = run.duration;
  step(run, 1/60, 0, false);
  assert(run.missedGoal && run.lives > 0);
  assert.equal(run.result, 'lost');
  assert.equal(run.boss, null);
  assert.deepEqual(nextRun(run), newRun(level, 1600));
  assert.deepEqual(nextRun(null), newRun());
}

// Nightfang gives a visible, fixed target warning before the beam can hurt.
for (const move of [0, 1]) {
  const run = newRun(2);
  run.t = run.duration + 2.2;
  run.progress = run.mission.goal;
  step(run, 1/60, 0, false);
  assert.equal(run.boss.beam, 'warning');
  const row = run.y;
  for (let i = 0; i < 60; i++) {
    step(run, 1/60, move, false);
    assert.equal(run.boss.beamY, row);
    if (i < 40) assert.equal(run.lives, 4);
  }
  assert.equal(run.boss.beam, 'live');
  assert.equal(run.lives, move ? 4 : 3);
}
