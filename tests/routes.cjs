// Run with node tests/routes.cjs. The pilot only presses left, right and jump.
// Explore successive landings, then replay a successful route from a new spawn.
const assert = require('node:assert/strict');
const Physics = require('../physics.js');
const Levels = require('../levels.js');

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const steer = (s, x) => {
  const offset = x - s.x - s.vx * Math.abs(s.vx) / 210;
  return Math.abs(offset) < 0.1 ? 0 : Math.sign(offset);
};

function leg(from, target, mode) {
  const s = { ...from, platforms: from.platforms.map(p => ({ ...p })), events: [] };
  const buttons = [];
  function press(dir, jump) {
    buttons.push({ dir, jump });
    Physics.step(s, { dir, jump });
  }
  const source = from.platforms[from.platform];
  if (source) {
    // Take a run-up, leaving room for error at both ends of the roof.
    const margin = mode === 'early' ? 1.4 : mode === 'late' ? 0.12 : 0.5;
    for (let i = 0; i < 200; ++i) {
      const p = s.platforms[from.platform];
      let x = clamp(target.x, p.x + margin, p.x + p.w - margin);
      for (const h of s.level.spikes) {
        if (h.y !== p.y) continue;
        if (from.x < h.x) x = Math.min(x, h.x - 1 - margin);
        if (from.x > h.x + h.w) x = Math.max(x, h.x + h.w + 1 + margin);
      }
      const dir = steer(s, x);
      // Leave at least 100 ms between releasing the button and jumping again.
      if (i >= 6 && (!dir || Math.abs(x - s.x) <= 0.24)) break;
      press(dir, false);
      if (s.dead || s.won || s.platform !== from.platform) break;
    }
  }
  let lifted = false;
  for (let i = 0; i < 240 && !s.dead && !s.won; i++) {
    let x = target.x;
    if (target.wind && s.y < target.wind.y) lifted = true;
    if (target.wind && !lifted) x = target.wind.x + target.wind.w / 2;
    const jump = mode === 'drop' ? false : mode !== 'tap' || i < 5;
    const dir = mode === 'drop' && s.grounded ? Math.sign(x - s.x) : steer(s, x);
    press(dir, jump);
    if (s.events.includes('spring') || s.events.includes('land')) {
      // Reject grazing contacts. The player's center must actually clear the gap.
      const p = landing(s);
      if (s.x < p.x || s.x > p.x + p.w) return null;
      break;
    }
    if (s.grounded && s.platform === from.platform && i > 90) break;
  }
  return { s, buttons };
}

function landing(s) {
  if (s.grounded) return s.platforms[s.platform];
  return s.platforms.find(p => p.type === 'spring' && p.y === s.y &&
    Math.abs(s.x - p.x - p.w / 2) < p.w / 2 + 0.5);
}

// Breadth-first search over landings. Each spike splits its roof into two
// reachable regions. A visit with a stamp and a visit without it are distinct.
function search(level, collect, wait) {
  const start = Physics.create(level);
  const initial = Array.from({ length: wait }, () => ({ dir: 0, jump: false }));
  for (const input of initial) Physics.step(start, input);
  const open = [{ s: start, route: initial }];
  const seen = new Set();
  while (open.length) {
    const { s, route } = open.shift();
    const spring = s.platform === -1;
    const p = landing(s);
    const current = s.platforms.indexOf(p);
    const side = s.x < p.x + p.w / 2;
    const region = level.spikes.filter(h => h.y === s.y && h.x < s.x).length;
    const key = [current, side, s.stamp, region].join('/');
    if (seen.has(key)) continue;
    seen.add(key);
    const targets = [level.goal];
    for (const h of level.spikes) {
      targets.push({ x: h.x - 1.3, y: h.y }, { x: h.x + h.w + 1.3, y: h.y });
    }
    if (collect && !s.stamp) targets.unshift(level.stamp);
    for (let i = s.platforms.length - 1; i >= 0; --i) {
      if (i === current) continue;
      const p = s.platforms[i];
      const near = s.x < p.x ? p.x + 0.8 : p.x + p.w - 0.8;
      targets.push({ x: p.x + p.w / 2, y: p.y }, { x: near, y: p.y });
    }
    for (const target of targets) {
      for (const wind of [null, ...level.winds]) {
        if (wind && Math.abs(wind.x - s.x) > 17) continue;
        if (!wind && target.y < s.y - (spring ? 8.6 : 5.5)) continue;
        for (const mode of wind ? ['glide'] : ['glide', 'tap', 'early', 'drop', 'late']) {
          const result = leg(s, { ...target, wind }, mode);
          if (!result) continue;
          const after = result.s;
          if (after.dead || (!collect && after.stamp)) continue;
          if (after.won) {
            if (after.stamp === collect) return route.concat(result.buttons);
            continue;
          }
          if (!after.grounded && !after.events.includes('spring')) continue;

          open.push({ s: after, route: route.concat(result.buttons) });
        }
      }
    }
  }
}

function solve(level, collect = false) {
  // A ferry completes one cycle in five seconds. Try different launch phases.
  const phases = level.platforms.some(p => p.type === 'ferry') ? [0, 60, 120, 180, 240] : [0];
  for (const wait of phases) {
    const route = search(level, collect, wait);
    if (route) return route;
  }
}

function advance(s, ticks, dir = 0, jump = false) {
  for (let i = 0; i < ticks; ++i) Physics.step(s, { dir, jump });
}

// Check the promise made by the opening rooms, including the cost of missing.
function opening(levelIndex, hold) {
  const s = Physics.create(Levels[levelIndex]);
  advance(s, 60, 1);
  advance(s, hold, 1, true);
  advance(s, 80 - hold, 1);
  return s;
}
module.exports = { solve };

if (require.main === module) {
  const caught = opening(0, 1);
  assert(caught.grounded && caught.platforms[caught.platform].type === 'awning');
  advance(caught, 60, 1, true);
  assert(caught.grounded && caught.x > 20, 'A missed hop must be recoverable');
  assert(opening(1, 1).dead, 'The second crossing needs a glide');
  for (const i of [0, 1]) {
    const clear = opening(i, 80);
    assert(clear.grounded && clear.x > 20 && clear.y === 16);
  }

  const grace = Physics.create(Levels[1]);
  advance(grace, 77, 1);
  assert(!grace.grounded && grace.vy > 0);
  advance(grace, 1, 1, true);
  assert(grace.events.includes('jump'), 'Late jump ignored');
  advance(grace, 25, 1, true);
  assert(grace.gliding);
  advance(grace, 1, 1, false);
  advance(grace, 1, 1, true);
  assert(!grace.gliding, 'Released wings should stay folded until landing');

  const buffer = Physics.create(Levels[1]);
  advance(buffer, 1, 0, true);
  advance(buffer, 35);
  advance(buffer, 1, 0, true);
  advance(buffer, 4);
  assert(buffer.events.includes('jump'), 'Pre-landing tap ignored');
  const spikeRun = Physics.create(Levels[60]);
  advance(spikeRun, 80, 1);
  assert(spikeRun.dead, 'Walking through the first spikes should trigger a restart');

  assert.equal(Levels.length, 100);
  assert.equal(new Set(Levels.map(l => l.name)).size, 100);
  assert.equal(new Set(Levels.map(l => JSON.stringify(l.platforms))).size, 100);
  const only = process.argv.slice(2).map(Number);
  let runs = 0;
  for (const [index, level] of Levels.entries()) {
    if (only.length && !only.includes(index + 1)) continue;
    const label = (index + 1) + '. ' + level.name;
    const spawn = Physics.create(level);
    assert(spawn.platform >= 0, label);
    advance(spawn, 300);
    assert(!spawn.dead && spawn.grounded && spawn.x === level.start.x && spawn.y === level.start.y, label);
    for (const p of level.platforms) {
      const reach = Math.abs(p.travel || 0);
      assert(p.x >= reach && p.x + p.w + reach <= 40 && p.y >= 5 && p.y <= 22, label);
      for (const q of level.platforms) {
        if (q.type !== 'roof' || q.y >= p.y) continue;
        assert(p.x + p.w + reach <= q.x || q.x + q.w <= p.x - reach, label + ' blocked by a building');
      }
    }
    for (const collect of [false, true]) {
      const message = label + (collect ? ' with stamp' : ' without stamp');
      const inputs = solve(level, collect);
      assert(inputs, 'No route found for ' + message);
      const replay = Physics.create(level);
      for (const buttons of inputs) Physics.step(replay, buttons);
      assert(replay.won && !replay.dead && replay.stamp === collect, message);
      if (only.length) console.log(message, (inputs.length / 60).toFixed(1) + 's');
      runs++;
    }
  }
  assert(runs > 0, 'Specify level numbers from 1 to 100');
  console.log('Movement checks passed. Replayed ' + runs + ' deliveries across ' + runs / 2 + ' levels.');
}
