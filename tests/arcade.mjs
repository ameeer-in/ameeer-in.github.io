// Optional deterministic gameplay check, independent of the canvas or browser.
import assert from 'node:assert/strict';
import {newRun, step} from '../assets/game/run.js';

for (const fps of [30, 60, 120]) {
  for (const strategy of ['idle', 'shoot', 'move and shoot']) {
    const run = newRun();
    while (!run.result && run.t < 65) {
      const target = run.boss?.y ?? 80 + 45 * Math.sin(run.t * 1.4);
      const direction = strategy === 'move and shoot' && Math.abs(target - run.y) > 3
        ? Math.sign(target - run.y) : 0;
      step(run, 1 / fps, direction, strategy !== 'idle');
      assert(run.y >= 26 && run.y <= 149);
    }
    if (strategy === 'move and shoot') {
      assert.equal(run.result, 'won');
      assert.equal(run.boss.hp, 0);
      assert(run.t > run.duration && run.lives > 0);
    } else {
      assert.equal(run.result, 'lost');
    }
    console.log(fps + ' fps, ' + strategy + ' — ' + run.result + ' in ' + run.t.toFixed(1) + 's');
  }
}
