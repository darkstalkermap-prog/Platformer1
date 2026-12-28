// Paper Route's score and foley. Everything is synthesized locally on first input.
const AudioPost = (() => {
  const scale = [0, 2, 4, 5, 7, 9, 11];
  const pitch = (root, degree) => root + scale[degree % 7] + 12 * Math.floor(degree / 7);
  const hz = note => 440 * 2 ** ((note - 69) / 12);

  // One character per eighth note. Degrees start at 0 (tonic). Dots rest,
  // dashes tie, and each space separates a bar. The second pass opens with
  // a quieter four-bar answer before the last four bars of the theme return.
  function tune(key, bpm, swing, lead, roots, melody) {
    return { key, step: 30 / bpm, swing, lead, roots, notes: melody.replace(/ /g, '') };
  }

  const title = tune(60, 96, .12, 'bell', '03140534',
    '4.7-9-8. 7--.5.3. 5-8.7-5. 4---.1.2 4.7-9-8. 9-a--9.7 5-7.5.3. 4---.2.1');
  const districts = [
    // Bell Square
    tune(62, 108, .10, 'reed', '03251430',
      '4.7-8.9- a-9.7-5. 6.4-2.4- 5---.2.4 5.8-7.5- 4--.1.4. 3.5-7-8. 7---..2.'),
    // Old Market
    tune(58, 113, .20, 'pluck', '05140314',
      '.2.4-7.9 7-5..4.2 .3.5-8.7 6--.4.1. 2.4.7.9- a-7..5.3 1-3.5-3. 4---..1.'),
    // Glass Gardens
    tune(60, 98, .02, 'bell', '32051340',
      '7-5.3-5. 6--.4.2. 4-7.9-8. 7----... 8.5.3.5. 7--.a.9. 8-6-4.6. 7----...'),
    // Harbour Row
    tune(60, 103, .15, 'reed', '01405234',
      '2--4.7-4 3.5--3.1 4.6-8--6 7----.4. 5--7.9-7 6.4--2.4 5.7-5--3 4----.1.'),
    // Windmill Hill
    tune(57, 116, .03, 'pluck', '30251340',
      '3.5.7-5. 4.2.4-7. 6-4.2-4. 5---.4.2 3.5.8-5. 7.5.7-a. 8-6.4-6. 7---..4.'),
    // Fairground
    tune(59, 120, .23, 'reed', '03541034',
      '.4.2.4-7 a-7..5.3 .2.5.7-9 8-6..4.1 .3.5.8-5 4-2..4.7 a.9.7-5. 6--.4.1.'),
    // Grand Station
    tune(57, 122, .04, 'pluck', '53240134',
      '2.5-4.5. 7.5-3.5. 6-4.6-9. 8---..4. 7.4-2.4. 5.3-1.3. 5-7.a-9. 8---.6.4'),
    // Moonlit Canal
    tune(62, 90, .11, 'glass', '52301425',
      '5---.7.9 6--.4--- 3-5---7. 4---..2. 3--.5.8. 6---.4.1 2-4---6. 5----...'),
    // Observatory
    tune(58, 86, 0, 'bell', '15320413',
      '8--.5-3. 2---..5. 7-5.7--a 9----... 7--.4-2. 1---..4. 5-3.5--8 7----...'),
    // Sunrise Heights
    tune(60, 112, .08, 'reed', '03541430',
      '4.7-9.8- 7-5.7-a. 9.7-5.2- 4---.1.4 5.8-7.5- 6-4.6-8. a.9.7-5. 7----.4.')
  ];
  const replies = [
    ['5214', '9--.7.5. 4--.6-4. 3.5.8--- 6----.4.'],
    ['3104', '5-7.5-3. 1--.3.5. 4.2.4-7. 8---..6.'],
    ['5034', '2.5-7--- 4---..2. 3.5-a--- 8---..4.']
  ].map(([roots, notes]) => ({ roots, notes: notes.replace(/ /g, '') }));

  let ctx, effects, noise, waves, band, timer;
  let musicOn = true, effectsOn = true, mode = 'title', district = 0;
  let song = title, cursor = 0, next = 0;

  function bus(destination, volume) {
    const node = ctx.createGain();
    node.gain.value = volume;
    node.connect(destination);
    return node;
  }

  function pan(destination, position) {
    if (!ctx.createStereoPanner) return destination;
    const node = ctx.createStereoPanner();
    node.pan.value = position;
    node.connect(destination);
    return node;
  }

  function unlock() {
    if (typeof window === 'undefined' || document.hidden) return;
    if (!ctx) {
      const Engine = window.AudioContext || window.webkitAudioContext;
      if (!Engine) return;
      try {
        ctx = new Engine();
        effects = bus(ctx.destination, effectsOn ? .85 : 0);
        const wave = (...partials) => ctx.createPeriodicWave(
          new Float32Array(partials.length + 1), new Float32Array([0, ...partials])
        );
        waves = {
          reed: wave(1, .12, .24, .05, .07),
          pluck: wave(1, .38, .12, .07),
          bell: wave(1, .14, .06, .18, 0, .04),
          glass: wave(1, .05, .04, .015),
          bass: wave(1, .38, .17)
        };
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        document.addEventListener('visibilitychange', visibility);
      } catch {
        ctx?.close().catch(() => {});
        ctx = null;
        return;
      }
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    sync();
  }

  // Every source is finite. Muting a band retires its whole submix, including
  // any notes already in the look-ahead queue, with no ongoing oscillator.
  function voice(source, output, at, length, level, attack, sustain) {
    const envelope = bus(output, 0);
    source.connect(envelope);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + attack);
    envelope.gain.exponentialRampToValueAtTime(level * sustain, at + length * .65);
    envelope.gain.exponentialRampToValueAtTime(.00005, at + length);
    source.start(at);
    source.stop(at + length + .005);
  }

  function tone(output, at, wave, frequency, length, level, end = frequency) {
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(waves[wave]);
    osc.frequency.setValueAtTime(frequency, at);
    if (frequency !== end) osc.frequency.exponentialRampToValueAtTime(end, at + length * .78);
    const soft = wave === 'glass' || wave === 'reed';
    voice(osc, output, at, length, level, soft ? .012 : .004, soft ? .64 : .22);
  }

  // The same paper texture plays brushed percussion and envelope folds.
  function brush(output, at, length, level, from, to) {
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    filter.connect(output);
    voice(source, filter, at, length, level, .008, .28);
  }

  function score(tick, at) {
    const { key, step, swing, lead } = song;
    const beat = tick % 8, bar = Math.floor(tick / 8);
    const interlude = bar >= 8 && bar < 12;
    const line = interlude ? replies[district % replies.length] : song;
    const index = tick % 64, root = Number(line.roots[bar % 8]);
    const note = degree => hz(pitch(key, degree));
    const quiet = song === title || step > .32;
    if (beat % 2) at += swing * step;

    // A soft bass, then offbeat chord stabs with close voicings.
    if (beat === 0 || beat === 4 || (beat === 7 && bar % 2 && !quiet)) {
      const bass = pitch(key, root) - 24;
      const midi = bass < 35 ? bass + 12 : bass;
      tone(band.out, at, 'bass', hz(midi + (beat === 4 ? 7 : 0)), step * (beat === 7 ? 1 : 2.6), .082);
    }
    if (beat === 2 || (beat === 5 && !quiet)) {
      [2, 4, root === 0 ? 5 : 6].forEach((interval, i) => {
        const midi = pitch(key, root + interval);
        tone(band.keys, at + i * .012, 'glass', hz(midi > 67 ? midi - 12 : midi), step * (quiet ? 4 : 1.5), .021);
      });
    }
    if (beat === 0 || (beat === 4 && !quiet)) tone(band.out, at, 'bass', 132, .125, .058, 57);
    if (beat === 2 || beat === 6) brush(band.out, at, .105, quiet ? .026 : .052, 1850, 920);
    if ((!quiet && beat % 2) || beat === 3) brush(band.out, at, .065, .021, 6100, 4200);

    const degree = parseInt(line.notes[index], 16);
    if (!Number.isFinite(degree)) return;
    let duration = 1;
    while (line.notes[index + duration] === '-') duration++;
    const color = interlude ? (lead === 'bell' ? 'glass' : 'bell') : lead;
    tone(band.lead, at, color, note(degree), step * (duration + .2), beat % 2 ? .056 : .069);
    if (bar >= 12 && duration > 1) {
      tone(band.lead, at + step * .5, 'bell', note(degree) * 2, step * 1.7, .015);
    }
  }

  function schedule() {
    const now = ctx.currentTime;
    next = Math.max(now + .005, next);
    while (next < now + .18) {
      score(cursor, next);
      cursor = (cursor + 1) % 128;
      next += song.step;
    }
  }

  function sync() {
    if (!ctx) return;
    const wanted = musicOn && (mode === 'title' || mode === 'game');
    if (band && (!wanted || band.song !== song)) {
      band.out.gain.setTargetAtTime(0, ctx.currentTime, .023);
      band = null;
    }
    if (!wanted || document.hidden) {
      clearInterval(timer);
      timer = null;
      return;
    }
    if (!band) {
      const out = bus(ctx.destination, 0);
      const lead = bus(out, 1);
      const echo = ctx.createDelay();
      echo.delayTime.value = song.step * 1.5;
      lead.connect(echo);
      echo.connect(bus(pan(out, .39), .17));
      out.gain.setTargetAtTime(.61, ctx.currentTime, .04);
      band = { song, out, lead, keys: pan(out, -.24) };
      next = ctx.currentTime + .025;
      schedule();
    }
    if (!timer) timer = setInterval(schedule, 55);
  }

  function visibility() {
    if (document.hidden) {
      sync();
      ctx.suspend().catch(() => {});
    } else unlock();
  }

  function configure(music, sounds) {
    if (musicOn === music && effectsOn === sounds) return;
    musicOn = music;
    effectsOn = sounds;
    if (effects) effects.gain.setTargetAtTime(effectsOn ? .85 : 0, ctx.currentTime, .01);
    sync();
  }

  function scene(nextMode, area = district) {
    mode = nextMode;
    district = districts[area] ? area : 0;
    const track = mode === 'title' ? title : districts[district];
    if (track !== song) cursor = 0;
    song = track;
    sync();
  }

  function play(effect) {
    if (!ctx || !effectsOn || document.hidden) return;
    const now = ctx.currentTime + .003;
    const swoop = (from, to, length, level, wait = 0) =>
      tone(effects, now + wait, 'pluck', from, length, level, to);
    const paper = (from, to, length, level, wait = 0) =>
      brush(effects, now + wait, length, level, from, to);
    const chime = (degrees, pace, length = .3, level = .09) => {
      degrees.forEach((degree, i) =>
        tone(effects, now + i * pace, 'bell', hz(pitch(song.key, degree)), length, level));
    };

    switch (effect) {
      case 'select': chime([4, 7], .052, .14, .066); break;
      case 'back': chime([5, 2], .055, .13, .06); break;
      case 'start': chime([2, 4, 8, 9], .073, .24); break;
      case 'jump':
        swoop(276, 590, .137, .084);
        paper(750, 2900, .09, .07);
        break;
      case 'land':
        swoop(170, 80, .09, .073);
        paper(2400, 580, .084, .11);
        break;
      case 'glide':
        paper(880, 3600, .175, .113);
        paper(2600, 1000, .27, .084, .065);
        break;
      case 'wind':
        paper(490, 2200, .43, .13);
        swoop(410, 845, .34, .036);
        break;
      case 'fold':
        paper(3600, 740, .13, .135);
        paper(1800, 900, .08, .105, .06);
        break;
      case 'break':
        paper(2300, 440, .23, .21);
        swoop(250, 120, .13, .07);
        swoop(173, 96, .11, .058, .085);
        break;
      case 'stamp':
        swoop(190, 92, .092, .119);
        paper(3400, 990, .085, .15);
        chime([7, 11, 14], .064, .38, .09);
        break;
      case 'spring':
      case 'bounce':
        swoop(155, 740, .237, .127);
        swoop(415, 866, .137, .051, .086);
        break;
      case 'die':
      case 'fall':
        swoop(425, 140, .37, .102);
        paper(2500, 400, .34, .09);
        break;
      case 'checkpoint': chime([4, 9, 7], .083, .32); break;
      case 'unlock': chime([5, 7, 9, 12], .09, .41); break;
      case 'win':
        chime([4, 7, 8, 9, 11], .102, .42, .094);
        chime([0, 2, 4], .204, .6, .065);
        break;
      case 'finish':
        chime([2, 4, 7, 9, 12, 11, 9, 8, 11, 14], .127, .56, .09);
        chime([0, 3, 4, 7], .381, .73, .071);
        break;
    }
  }
  return { unlock, configure, scene, play };
})();
