// Fixed 60 Hz. All positions are measured in tiles. A player's origin is at their feet.
const Physics = (() => {
  const HALF = 0.41, HEIGHT = 1.1, GRACE = 6;
  const overlaps = (x, p) => x + HALF > p.x && x - HALF < p.x + p.w;
  const approach = (x, goal, change) => x + Math.max(-change, Math.min(change, goal - x));

  function create(level) {
    const platforms = level.platforms.map(p => ({ ...p, timer: 0, gone: false }));
    const { x, y } = level.start;
    return {
      level, x, y, vx: 0, vy: 0, tick: 0, facing: platforms[0].x === 0 ? 1 : -1,
      platforms, platform: platforms.findIndex(p => p.y === y && overlaps(x, p)),
      grounded: true, gliding: false, inWind: false, stamp: false, won: false, dead: false,
      grace: GRACE, buffer: 0, held: false, canGlide: false, springLaunch: false,
      lastWind: null, events: []
    };
  }

  function movePlatforms(s) {
    s.platforms.forEach((p, i) => {
      if (p.type === 'ferry') {
        const prev = p.x;
        p.x = s.level.platforms[i].x + p.travel * Math.sin(s.tick * Math.PI / 150);
        if (i === s.platform) s.x += p.x - prev;
      } else if (p.type === 'fragile') {
        if (p.timer || i === s.platform) p.timer++;
        if (p.timer === 72) {
          p.gone = true;
          if (i === s.platform) s.events.push('break');
        } else if (p.timer >= 192) {
          p.timer = 0;
          p.gone = false;
        }
      }
    });
  }

  function step(s, { dir = 0, jump = false }) {
    s.events.length = 0;
    if (s.dead || s.won) return;
    s.tick++;
    movePlatforms(s);
    if (jump && !s.held) s.buffer = GRACE;
    s.held = jump;
    if (dir) s.facing = dir;
    // Accelerate in a few frames, and let go to brake precisely on short ledges.
    s.vx = approach(s.vx, dir * 8, dir ? 1.25 : 1.75);
    if (s.buffer && s.grace) {
      s.vy = -12;
      s.buffer = s.grace = 0;
      s.canGlide = true;
      s.events.push('jump');
    }
    if (s.buffer) s.buffer--;
    if (s.grace) s.grace--;

    s.x = Math.max(HALF, Math.min(40 - HALF, s.x + s.vx / 60));
    // Buildings are solid. All fabric and suspended platforms are one-way.
    for (const p of s.platforms) {
      if (p.type !== 'roof' || s.y <= p.y || !overlaps(s.x, p)) continue;
      s.x = s.x < p.x + p.w / 2 ? p.x - HALF : p.x + p.w + HALF;
      s.vx = 0;
    }

    const wasGliding = s.gliding;
    // Bounces launch automatically. A player has until the peak to choose a glide.
    if (s.springLaunch && s.vy < 0 && jump) s.canGlide = true;
    if (!jump) s.canGlide = false;
    const wind = jump && s.level.winds.find(w =>
      s.x >= w.x && s.x <= w.x + w.w && s.y >= w.y && s.y <= w.y + w.h);
    s.inWind = Boolean(wind);
    if (wind) {
      if (wind !== s.lastWind) s.events.push('wind');
      s.lastWind = wind;
      s.canGlide = true;
      s.vy = Math.min(s.vy, -6.5);
    } else {
      s.vy = Math.min(s.vy + 36 / 60, 24);
    }
    // Keep the wings open while coasting upward out of the current.
    s.gliding = s.canGlide && (wasGliding || s.vy >= 0 || s.inWind);
    if (s.gliding) s.vy = Math.min(s.vy, 2.5);
    if (s.gliding && !wasGliding && !s.inWind) s.events.push('glide');

    const oldY = s.y;
    s.y += s.vy / 60;
    if (s.y < 5) {
      s.y = 5;
      s.vy = 0;
    }
    const wasGrounded = s.grounded;
    s.platform = -1;
    for (let i = 0; i < s.platforms.length; i++) {
      const p = s.platforms[i];
      if (!p.gone && oldY <= p.y && s.y >= p.y && overlaps(s.x, p)) {
        s.platform = i;
        s.y = p.y;
      }
    }
    s.grounded = s.platform >= 0;
    if (s.grounded) {
      s.gliding = s.canGlide = false;
      s.lastWind = null;
      s.springLaunch = s.platforms[s.platform].type === 'spring';
      if (s.springLaunch) {
        s.vy = -19.5;
        s.grace = s.buffer = 0;
        s.grounded = false;
        s.platform = -1;
        s.canGlide = true;
        s.events.push('spring');
      } else {
        s.vy = 0;
        s.grace = GRACE;
        if (!wasGrounded) s.events.push('land');
      }
    }
    const { goal, stamp, spikes } = s.level;
    if (s.y > 23.5 || spikes.some(h =>
      s.x + HALF > h.x + 0.13 && s.x - HALF < h.x + h.w - 0.13 &&
      s.y > h.y - 0.55 && s.y - HEIGHT < h.y)) {
      s.dead = true;
      s.events.push('die');
      return;
    }
    if (!s.stamp && Math.abs(s.x - stamp.x) < 0.95 && Math.abs(s.y - HEIGHT / 2 - stamp.y) < 1.05) {
      s.stamp = true;
      s.events.push('stamp');
    }
    if (s.grounded && s.y === goal.y && Math.abs(s.x - goal.x) < 1) {
      s.won = true;
      s.events.push('win');
    }
  }
  return { create, step };
})();
if (typeof module !== 'undefined') module.exports = Physics;
