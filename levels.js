// A route is listed from its launch roof to its mailbox. Each piece uses
// (left edge, top, width) in tiles. Fabric, springs and suspended ledges
// allow jumping up through them when the route turns back on itself.
const Levels = (() => {
  const levels = [];
  const piece = type => (x, y, w) => ({ x, y, w, type });
  const roof = piece('roof');
  const cloth = piece('awning');
  const spring = piece('spring');
  const glass = piece('fragile');
  const ferry = (x, y, w, travel = 1.5) => ({ x, y, w, travel, type: 'ferry' });
  const wind = (x, y, w, bottom = 22.5) => ({ x, y, w, h: bottom - y });
  const spikes = (x, y, w) => ({ x, y, w });
  function add(name, sx, sy, platforms, { hint, winds = [], hazards = [] } = {}) {
    const first = platforms[0], last = platforms[platforms.length - 1];
    const startX = first.x === 0 ? Math.min(first.w / 2, 4) : 40 - Math.min(first.w / 2, 4);
    const goalX = last.x === 0 ? Math.min(last.w / 2, 3) : 40 - Math.min(last.w / 2, 3);
    levels.push({
      name, hint, platforms, winds, spikes: hazards,
      start: { x: startX, y: first.y }, goal: { x: goalX, y: last.y }, stamp: { x: sx, y: sy }
    });
  }

  // 01–10 · Bell Square. Repeat the crossing, then choose a shorter flight.
  add('First Flight', 25, 13.7, [
    roof(0,16,13), cloth(13,17.5,7), roof(20,16,20)
  ], { hint: 'Hold jump to glide' });
  add('Open Air', 25, 13, [
    roof(0,16,13), roof(20,16,20)
  ], { hint: 'Run close to the edge before jumping.' });
  add('The Courtyard', 14, 18, [
    roof(0,16,12), cloth(12,19,4), cloth(16,17.5,3), roof(19,16,21)
  ], { hint: 'Fold early to drop toward the stamp.' });
  add('Two Bells', 19, 12.5, [
    roof(0,16,10), roof(16,15.5,7), roof(30,16,10)
  ]);
  add('Blue Shutters', 16, 16, [
    roof(0,14,9), cloth(12,17,7), roof(21,16,5), roof(31,15,9)
  ]);
  add('Chimney Pots', 24, 13, [
    roof(0,18,8), roof(12,17,5), roof(22,16,6), roof(32,15,8)
  ]);
  add('Return Address', 11, 12, [
    roof(31,17,9), cloth(19,16,7), cloth(10,15,5), roof(0,14,6)
  ], { hint: 'Follow the mailbox, even when it points left.' });
  add('The Alley', 17, 18, [
    roof(0,15,9), cloth(15,15,5), cloth(12,19,8), cloth(20,17.5,4), roof(26,16,14)
  ]);
  add('Steeple Steps', 19, 11.5, [
    roof(0,17,9), cloth(12,16,6), cloth(18,14.5,4), cloth(24,13,5), roof(33,12,7)
  ]);
  add('Bell Tower', 34, 13, [
    roof(0,19,8), cloth(12,18,5), cloth(21,17,6), roof(31,16,9),
    cloth(25,14.5,4), cloth(16,13.5,6), cloth(9,12,5), cloth(0,11,6)
  ]);

  // 11–20 · Old Market. Stacked stalls and routes that change direction.
  add('Market Day', 7, 12.5, [
    roof(0,18,7), cloth(11,17,6), cloth(6,15.5,4), cloth(19,15.5,5), roof(29,15,11)
  ]);
  add('Basket Run', 20, 14.5, [
    roof(30,16,10), roof(19,17,4), cloth(11,16,3), roof(0,15,6)
  ]);
  add('Over the Stalls', 7, 12, [
    roof(0,18,8), cloth(11,17,5), cloth(5,15.5,4), cloth(12,14,5),
    cloth(22,13,6), roof(32,12,8)
  ]);
  add('Pocket Change', 29, 17.5, [
    roof(0,14,8), cloth(15,14,4), cloth(22,15.5,4), cloth(27,18.5,5),
    cloth(31,17,3), roof(34,15.5,6)
  ]);
  add('Silk Street', 14, 10.5, [
    roof(32,19,8), cloth(22,18,6), cloth(15,16.5,4), cloth(20,15,4),
    cloth(11,14,6), roof(0,13,6)
  ]);
  add('Double Back', 28, 15, [
    roof(0,19,7), roof(13,18.5,6), cloth(25,18,6), cloth(20,16.5,4),
    cloth(14,15,4), cloth(7,14,4), cloth(0,12.5,5)
  ]);
  add('Spice Lane', 17, 16.5, [
    roof(0,14,8), cloth(14,14,4), cloth(14,17.5,6), cloth(22,16,4),
    cloth(25,13,4), roof(31,15,9)
  ]);
  add('Above the Arcade', 12, 10, [
    roof(32,18,8), cloth(24,17,4), cloth(17,15.5,4), cloth(22,14,4),
    cloth(11,13.5,6), roof(0,13,6)
  ]);
  add('Bargain Hunt', 4, 12, [
    roof(0,19,7), cloth(11,18,4), cloth(17,16.5,4), cloth(9,15.5,5),
    cloth(2,14,5), cloth(16,14,6), cloth(25,12.5,4), roof(33,11.5,7)
  ]);
  add('Closing Time', 34, 14, [
    roof(31,19,9), cloth(20,18,6), cloth(10,17,6), roof(0,16,6),
    cloth(8,14.5,4), cloth(16,13.5,4), cloth(25,13,5), cloth(34,12,6)
  ]);

  // 21–30 · Glass Gardens. Spring fabric gives an automatic second launch.
  add('Spring Bud', 13, 12, [
    roof(0,17,8), spring(11,17,6), cloth(20,13,7), roof(32,13,8)
  ], { hint: 'Bounce on a spring. Hold jump to glide from it.' });
  add('Tall Poppies', 26, 11, [
    roof(0,19,7), cloth(12,18,4), spring(18,18,4), cloth(24,14,5), roof(33,13,7)
  ]);
  add('Lily Pond', 18, 18, [
    roof(31,15,9), spring(23,17,5), cloth(16,19,5), spring(10,18,5), roof(0,14,7)
  ]);
  add('Vine Swing', 28, 13, [
    roof(0,19,7), roof(11,18,6), spring(21,18,5), cloth(27,14,5),
    cloth(18,13,5), cloth(9,12,5), cloth(0,11,5)
  ]);
  add('Tea Rose', 20, 10, [
    roof(0,18,7), spring(11,18,4), cloth(17,14,6), spring(26,13,4), roof(34,9,6)
  ]);
  add('Window Box', 36, 14, [
    roof(31,19,9), spring(23,19,4), cloth(30,15,8), cloth(20,15.5,5),
    spring(12,14.5,4), roof(0,11,7)
  ]);
  add('Daisy Chain', 25, 14, [
    roof(0,19,8), spring(13,18,4), spring(20,14,4), cloth(24,15,4),
    spring(27,12,4), roof(34,8,6)
  ]);
  add('The Beehive', 7, 13, [
    roof(0,19,7), spring(11,18,5), cloth(4,14,5), cloth(17,14,4),
    spring(25,14,4), cloth(18,10,5), cloth(8,10,5), cloth(0,9,5)
  ]);
  add('Fern Fronds', 22, 18, [
    roof(32,16,8), cloth(23,15,4), cloth(20,19,6), spring(14,17.5,4),
    cloth(7,13,4), roof(0,12,4)
  ]);
  add('Hothouse', 35, 11, [
    roof(0,19,7), cloth(12,18,4), spring(20,18,4), spring(28,15,5),
    cloth(34,12,6), cloth(21,11,5), cloth(12,10,5), cloth(0,10,6)
  ]);

  // 31–40 · Harbour Row. Ride a current upward, then drift out of its side.
  add('Sea Breeze', 14, 8, [
    roof(0,18,9), cloth(10,20,8), cloth(20,13,7), roof(32,13,8)
  ], { winds: [wind(11,9,6)], hint: 'Hold jump in the wind to rise.' });
  add('High Tide', 26, 11, [
    roof(0,19,9.5), cloth(14,18,5), cloth(24,14,4), roof(33,13,7)
  ], { winds: [wind(19,10,4)] });
  add('Signal Flag', 36, 11, [
    roof(32,18,8), cloth(33,12,6), cloth(21,12,5), cloth(13,11,4), roof(0,11,7)
  ], { winds: [wind(26,9,5)] });
  add('Driftwood', 24, 18, [
    roof(0,15,8), cloth(12,16,4), cloth(21,19,6), cloth(21,12,5), roof(32,12,8)
  ], { winds: [wind(16,10,4)] });
  add('Crosswind', 34, 16, [
    roof(0,19,6), roof(11,18,6), cloth(21,17,4), cloth(31,17,7),
    cloth(21,11,5), cloth(12,10,5), cloth(0,10,6)
  ], { winds: [wind(26,8,4)] });
  add('Distant Shore', 19, 13, [
    roof(0,19,6), cloth(17,16,5), roof(34,10,6)
  ], { winds: [wind(10,12,4), wind(25,8,4)] });
  add('Crows Nest', 27, 7, [
    roof(32,18,8), cloth(22,17,5), cloth(15,13,4), cloth(24,10,6),
    cloth(11,10,5), roof(0,9,7)
  ], { winds: [wind(18,8,4)] });
  add('The Breakwater', 4, 12, [
    roof(0,19,6), cloth(2,13,5), cloth(15,14,4), roof(25,15,4), roof(34,10,6)
  ], { winds: [wind(10,10,4), wind(29,8,4)] });
  add('Mooring Lines', 27, 13, [
    roof(32,18,8), spring(24,18,5), cloth(14,14,6), cloth(20,10,6), roof(0,9,7)
  ], { winds: [wind(9,8,4)] });
  add('Lighthouse', 18, 9, [
    roof(0,19,7), cloth(12,18,4), spring(20,17,4), cloth(27,13,4), roof(35,12,5),
    cloth(21,8,6), cloth(14,10,5), cloth(0,8,7)
  ], { winds: [wind(31,7,4), wind(8,7,4,14)] });

  // 41–50 · Windmill Hill. Start with a forgiving moving target, then ride it.
  add('First Ferry', 20, 13, [
    roof(0,16,12), ferry(17,16,6), roof(28,16,12)
  ], { hint: 'Ride a moving platform to shorten a gap.' });
  add('The Wheel', 28, 13.5, [
    roof(0,17,7), ferry(12,17,5,2), cloth(23,16.5,6), roof(33,15.5,7)
  ]);
  add('Turning Sails', 13, 14, [
    roof(31,16,9), ferry(20,16,5,2), cloth(10,17,5), roof(0,16,6)
  ]);
  add('Wheat Fields', 32, 14, [
    roof(0,18,6), cloth(11,17,4), ferry(19,16,5,1), ferry(29,16,4,-1.5), roof(36,15,4)
  ]);
  add('Milling About', 6, 14, [
    roof(0,19,8), ferry(13,18.5,5), spring(22,18,4), cloth(13,14,5),
    cloth(2,15,7), cloth(18,13,5), cloth(27,12,4), roof(35,11,5)
  ]);
  add('The Grain Loft', 23, 9, [
    roof(32,19,8), ferry(21,18,6), cloth(13,17,4), spring(6,16,4),
    cloth(12,12,5), ferry(22,12,5,-2), cloth(33,12,7)
  ]);
  add('Weather Vane', 18, 17, [
    roof(0,15,8), ferry(13,15,4,-2), cloth(16,18,6), cloth(26,13,5), roof(35,12,5)
  ], { winds: [wind(22,10,4)] });
  add('Rolling Hills', 12, 8, [
    roof(31,17,9), cloth(22,16,5), ferry(12,16,5,2.5), spring(5,15,4),
    cloth(10,11,4), ferry(19,10,5,-1), cloth(29,10,4), cloth(35,9,5)
  ]);
  add('The Turntable', 36, 13, [
    roof(0,19,7), ferry(11,19,5,-1.5), cloth(19,18,6), spring(31,18,5),
    ferry(22,14,5), ferry(12,13.5,5,-1.5), cloth(0,13,7)
  ]);
  add('Windmill Hill', 4, 11, [
    roof(0,19,8), ferry(11,18,6), spring(21,17,4), cloth(28,13,5),
    ferry(17,12,6,-1), cloth(2,12,5), cloth(14,8,4), ferry(23,8,5), roof(34,8,6)
  ], { winds: [wind(8,7,5,14)] });

  // 51–60 · Fairground. Cracked ledges return, so a miss never locks a route.
  add('Thin Ice', 26, 13, [
    roof(0,16,10), glass(15,16,6), cloth(25,16,5), roof(34,16,6)
  ], { hint: 'Cracked ledges fall away. Keep moving!' });
  add('Paper Tickets', 15, 13, [
    roof(0,17,8), glass(13,16,6), glass(25,16,4), roof(34,15,6)
  ]);
  add('Prize Booth', 9, 14, [
    roof(32,16,8), glass(22,16,4), glass(13,16,4), cloth(6,17,6), roof(0,15.5,5)
  ]);
  add('Hopscotch', 23, 11.5, [
    roof(0,19,7), glass(11,18,4), glass(18,16.5,4), glass(24,15,4), roof(32,14,8)
  ]);
  add('Paper Carousel', 32, 13, [
    roof(0,19,6), ferry(11,19,5), glass(20,18,4), spring(28,18,4),
    cloth(19,14,5), glass(11,13,4), cloth(0,13,5)
  ]);
  add('Ticket Stubs', 30, 12, [
    roof(32,18,8), glass(23,17,5), cloth(16,16,4), glass(21,14.5,4),
    cloth(28,13,5), glass(12,14,4), roof(0,13.5,7)
  ]);
  add('Sky Swing', 5, 14, [
    roof(0,19,6), glass(11,18,5), spring(18,17,4), glass(12,13,4),
    cloth(3,15,5), glass(24,13,4), roof(34,12.5,6)
  ]);
  add('Candy Floss', 22, 15, [
    roof(0,17,6), glass(12,17,4), glass(20,16,5), glass(27,12,4), roof(35,11,5)
  ], { winds: [wind(16,9,4), wind(24,9,3.5)] });
  add('Ribbon Dance', 13, 9, [
    roof(31,18,9), glass(22,17,4), ferry(13,16.5,5,-1.5), spring(5,16,4),
    glass(10,12,5), glass(19,11,4), cloth(27,10,4), cloth(35,9,5)
  ]);
  add('Big Top', 28, 8, [
    roof(0,19,6), glass(11,18,4), ferry(20,17.5,5,1.5), glass(28,16.5,4),
    spring(34,15,5), glass(25,11,5), glass(16,10,5), ferry(8,9,4,-1), cloth(0,8,5)
  ]);

  // 61–70 · Grand Station. Show each new hazard on a broad, static roof.
  add('Mind the Gap', 26, 13.5, [
    roof(0,17,18), roof(24,16.5,16)
  ], { hazards: [spikes(9,17,2)], hint: 'Glide over spikes. Give yourself a run-up.' });
  add('Red Signal', 14, 14, [
    roof(0,18,7), roof(12,17,16), roof(33,16.5,7)
  ], { hazards: [spikes(19,17,3)] });
  add('Platform Three', 36, 13, [
    roof(25,16,15), cloth(13,15.5,6), roof(0,15,9)
  ], { hazards: [spikes(29,16,2), spikes(6,15,2)] });
  add('Night Train', 22, 15.5, [
    roof(0,16,12), spring(17,17,5), cloth(23,13,6), roof(32,12,8)
  ], { hazards: [spikes(8,16,2)] });
  add('Parcel Chute', 15, 18, [
    roof(0,14,7), roof(12,19,16), cloth(14,14,5), cloth(25,15,5),
    cloth(28,17.5,4), roof(34,16,6)
  ], { hazards: [spikes(19,19,3), spikes(27,15,1)] });
  add('Freight Lift', 35, 10, [
    roof(31,18,9), roof(13,17,14), cloth(32,11,6), glass(15,11,5), roof(0,11,8)
  ], { hazards: [spikes(18,17,4)], winds: [wind(27,8,4)] });
  add('Switch Points', 24, 15, [
    roof(0,18,15), glass(20,18,5), spring(28,17,5), cloth(21,13,5),
    cloth(9,12,8), cloth(0,12,5)
  ], { hazards: [spikes(7,18,3), spikes(12,12,1.5)] });
  add('Last Express', 26, 13, [
    roof(0,17,10), ferry(15,17,5), roof(24,16,16)
  ], { hazards: [spikes(5.5,17,2), spikes(29,16,3)] });
  add('Concourse', 23, 10, [
    roof(0,19,7), roof(11,18,15), spring(30,17,4), glass(21,13,5),
    cloth(9,13,7), cloth(0,12,5)
  ], { hazards: [spikes(17,18,3), spikes(12,13,1.5)] });
  add('Grand Central', 33, 13, [
    roof(28,19,12), ferry(18,18,5,-1), spring(9,17,5), cloth(0,13,7),
    glass(12,13,5), cloth(22,12,10), cloth(35,11,5)
  ], { hazards: [spikes(32,19,1.5), spikes(26,12,2)] });

  // 71–80 · Moonlit Canal. Separate high and low routes along the water.
  add('Moon Bridge', 20, 18, [
    roof(0,14,7), glass(13,14,4), glass(23,14,5), ferry(17,19,6),
    spring(26,18,4), roof(33,14,7)
  ]);
  add('Slow Current', 9, 14, [
    roof(0,19,7), cloth(5,15,6), ferry(18,13,5), glass(27,12,4), roof(35,11,5)
  ], { winds: [wind(12,11,4)] });
  add('Mirror Image', 6, 16.5, [
    roof(0,19,9), cloth(13,18,4), spring(21,17,4), glass(29,13,4),
    spring(33,12,5), cloth(22,10,6), ferry(12,10,5,1), cloth(0,10,7)
  ], { hazards: [spikes(24,10,2)] });
  add('The Lock', 32, 16, [
    roof(31,19,9), glass(21,18,5), spring(12,17,5), cloth(4,13,6),
    glass(15,12,5), ferry(23,11,5,1), cloth(32,10,8)
  ], { hazards: [spikes(7,13,1.5)] });
  add('Paper Boats', 14, 17, [
    roof(31,15,9), ferry(22,15,4,-1), glass(13,14,4), cloth(12,18,6),
    spring(6,17,4), roof(0,13,5)
  ], { hazards: [spikes(32.5,15,1.5)] });
  add('Lantern Parade', 26, 6, [
    roof(0,19,7), glass(11,18,4), cloth(21,13,9), glass(34,12,5),
    cloth(21,9,7), glass(12,9,5), cloth(0,8,7)
  ], { winds: [wind(15,10,5), wind(30,7,4)], hazards: [spikes(24,13,1.5)] });
  add('Toll House', 28, 15, [
    roof(0,16,8), roof(13,15,10), glass(26,18,6), cloth(32,16.5,3),
    cloth(26,12,5), roof(35,15,5)
  ], { winds: [wind(22,9,4)], hazards: [spikes(17,15,3)] });
  add('Gondola', 15, 12, [
    roof(29,19,11), ferry(23,18,4,1), spring(14,17,5), glass(8,13,4),
    ferry(18,12,5,-1), spring(26,11,4), cloth(34,8,6)
  ], { hazards: [spikes(33,19,1)] });
  add('Silver Ripples', 14, 10, [
    roof(0,19,7), spring(11,18,5), glass(20,14,4), cloth(10,13,7),
    glass(26,12.5,4), spring(32,11,4), cloth(21,8,7), glass(11,8,5), cloth(0,8,7)
  ], { winds: [wind(16,7,4,12)], hazards: [spikes(12,13,1.5)] });
  add('Under the Moon', 35, 14, [
    roof(0,19,6), ferry(11,19,5), glass(20,18,4), roof(28,17,12),
    glass(24,12,4), ferry(13,11,6,-1), cloth(0,10,9)
  ], { winds: [wind(28,8,4)], hazards: [spikes(33,17,1.5)] });

  // 81–90 · Observatory. Three tiers of telescopes, lenses and launch pads.
  add('Starlight', 2, 8, [
    roof(0,20,7), glass(11,19,4), spring(17,18,4), cloth(8,14,8),
    spring(1,13,6), glass(10,9,7), ferry(22,9,5), roof(32,9,8)
  ], { hazards: [spikes(11,14,1)] });
  add('Lens Flare', 22, 13, [
    roof(31,18,9), glass(21,17,5), ferry(12,16,5,-1), cloth(1,16,5),
    cloth(13,10,8), spring(25,10,4), cloth(33,8,7)
  ], { winds: [wind(7,8,4)], hazards: [spikes(16,10,2)] });
  add('Telescope', 31, 14, [
    roof(0,19,8), ferry(12,18,5), roof(21,17,12), spring(35,16,4),
    glass(26,12,5), glass(18,11,4), glass(11,10,4), cloth(0,9,7)
  ], { hazards: [spikes(25,17,2)] });
  add('Blue Planet', 27, 7, [
    roof(32,19,8), glass(23,18,5), spring(16,17,4), glass(23,13,4),
    cloth(30,12,7), ferry(17,9,6,1), glass(10,9,4), roof(0,8,6)
  ], { winds: [wind(27,7,4,14)], hazards: [spikes(33,12,2)] });
  add('Star Chart', 3, 12, [
    roof(0,19,7), spring(11,18,4), cloth(0,13.5,6), glass(17,14,4),
    ferry(25,14,5), spring(34,13,4), glass(26,9,5), glass(17,8,5),
    cloth(9,8,4), cloth(0,8,4)
  ]);
  add('Night Watch', 36, 9, [
    roof(0,18,12), glass(16,17,5), cloth(28,12,10), glass(18,11,5),
    ferry(10,10,4), cloth(0,9,6)
  ], { winds: [wind(22,9,5)], hazards: [spikes(7,18,2), spikes(32,12,2)] });
  add('Comet Tail', 37, 12, [
    roof(33,20,7), glass(23,19.5,4), ferry(14,19,5), spring(4,18,5),
    glass(12,14,4), cloth(20,13,10), cloth(34,13,6), glass(20,8,6),
    ferry(11,8,4), cloth(0,8,6)
  ], { winds: [wind(30,7,4,15)], hazards: [spikes(24,13,2)] });
  add('Solar Wind', 15, 11, [
    roof(0,19,8), glass(17,14,5), cloth(11,12.5,4), glass(24,12.5,4),
    spring(34,13,4), ferry(23,9,6,-1), glass(12,8,5), cloth(0,8,7)
  ], { winds: [wind(12,10,4), wind(17,7,4,11)] });
  add('Meteor Shower', 27, 6, [
    roof(31,19,9), roof(15,18,12), spring(7,17,4), cloth(14,13,10),
    glass(27,12,4), spring(34,12,4), glass(23,8,6), ferry(13,8,5,-2), roof(0,8,6)
  ], { hazards: [spikes(19,18,3), spikes(18,13,1)] });
  add('Planetarium', 32, 12, [
    roof(0,20,8), glass(12,19,4), ferry(20,18,5), spring(29,17,5),
    cloth(33,13,6), cloth(18,14,9), glass(10,13,4), glass(12,8,4),
    ferry(21,8,5), cloth(32,8,8)
  ], { winds: [wind(5,7,5,15)], hazards: [spikes(22,14,1.5)] });

  // 91–100 · Sunrise Heights. Wide sweeps alternate with tight folded landings.
  add('First Light', 20, 19, [
    roof(0,15,7), glass(12,14,4), ferry(21,14,5,-1.5), spring(30,13,4),
    glass(16,20,7), spring(9,19,4), glass(21,9,5), cloth(11,9,5), cloth(0,8,7)
  ]);
  add('Wake Up Call', 29, 8, [
    roof(32,19,8), glass(24,18,4), roof(10,18,9), spring(2,17,4),
    ferry(11,13,5,1), glass(20,12,4), cloth(28,11,12)
  ], { hazards: [spikes(13,18,2), spikes(32,11,2)] });
  add('Golden Hour', 26, 18, [
    roof(0,19,7), ferry(11,19,4), glass(19,18,4), cloth(24,19,6),
    cloth(32,14,7), ferry(22,13,6,-1), spring(14,12,5), cloth(0,9,7)
  ], { winds: [wind(28,10,4)], hazards: [spikes(35,14,1.5)] });
  add('Paper Trails', 32, 9, [
    roof(33,20,7), glass(24,19,5), glass(15,18,5), spring(6,17,5),
    glass(12,13,4), glass(22,13,5), cloth(29,12,6), spring(36,12,4),
    glass(25,8,6), glass(15,8,5), cloth(0,8,9)
  ]);
  add('Cloud Ladder', 3, 13, [
    roof(0,20,7), spring(11,19,4), cloth(0,15,8), glass(18,15,5),
    ferry(26,14,4), spring(34,13,4), glass(25,9,5), cloth(14,9,8),
    cloth(0,8,9)
  ], { hazards: [spikes(5,15,1), spikes(17,9,2)] });
  add('Express Post', 37, 12, [
    roof(0,19,14), ferry(18,18,5,1), spring(28,17,4), cloth(19,13,8),
    glass(10,13,4), glass(11,8,5), ferry(21,8,5,-1.5), cloth(33,13,7), cloth(31,8,9)
  ], { winds: [wind(5,7,5,14)], hazards: [spikes(7,19,3), spikes(22,13,1)] });
  add('Air Mail', 28, 16, [
    roof(32,20,8), ferry(22,19,6,1), glass(14,18,4), spring(5,17,5),
    cloth(14,13,9), glass(26,12,5), glass(21,8,6), ferry(12,8,4), cloth(0,8,7)
  ], { winds: [wind(31,7,5,14)], hazards: [spikes(17,13,2)] });
  add('Sun Catcher', 6, 11, [
    roof(0,19,8), glass(12,18,4), spring(21,18,4), glass(27,14,5),
    ferry(15,14,6,1), cloth(3,13,7), glass(13,8,5), glass(23,8,4), roof(33,8,7)
  ], { winds: [wind(8,7,5,15)], hazards: [spikes(5,13,1.5)] });
  add('Special Delivery', 12, 10, [
    roof(33,20,7), roof(17,19,12), ferry(9,18,4,-1), spring(1,17,5),
    glass(11,13,5), cloth(20,13,9), spring(33,12,5), ferry(23,8,6,-1),
    glass(14,8,5), cloth(0,8,8)
  ], { hazards: [spikes(21,19,3), spikes(24,13,1.5)] });
  add('Home at Last', 37, 12, [
    roof(0,20,7), glass(11,19,5), ferry(20,18,5,1), spring(29,17,5),
    cloth(34,13,6), glass(23,13,4), cloth(9,13,10), glass(10,8,6),
    ferry(21,8,5,1), cloth(33,8,7)
  ], { winds: [wind(3,7,5,15)], hazards: [spikes(13,13,2)] });
  return levels;
})();
if (typeof module !== 'undefined') module.exports = Levels;
